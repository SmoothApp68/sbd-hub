package app.trainbase;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.BluetoothStatusCodes;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * La montre, tenue par Android pendant une séance (23/12/2026). Le navigateur, lui, recommence toute sa recherche à chaque fois, ne retient
 * aucune montre, et ne voit pas celle qui est déjà reliée au téléphone : reliée, une montre ne se signale plus.
 *
 * Trois chemins partent ensemble, le premier qui donne un pouls gagne : la montre déjà reliée au téléphone, la montre de la dernière fois,
 * l'écoute de celles qui se signalent. Une montre INCONNUE n'est jamais prise d'office : en salle, il y en a d'autres. La personne choisit.
 *
 * Le pouls est une donnée de santé : il ne va que vers la page ({@link Canal}), qui le range sur ce téléphone. Rien ne part ailleurs. Tout
 * s'exécute sur le fil principal. Le contrat avec la page est dans v2/js/montre-native.js. Android 12 et plus : avant, chercher une montre
 * demanderait la position de la personne ; la page garde alors le Bluetooth du navigateur.
 */
@SuppressLint({"MissingPermission", "NewApi"})   // permise() et possible() gardent chaque entrée
final class Montre {
    private static final String TAG = "Montre";
    private static final UUID SERVICE = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb");
    private static final UUID MESURE = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb");
    private static final UUID ABONNEMENT = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private static final long REESSAI_MS = 5_000L;          // une montre déjà reliée peut ouvrir sa diffusion plus tard
    private static final long ECOUTE_VIVE_MS = 60_000L;     // ensuite l'écoute continue, en ménageant la batterie
    private static final long SILENCE_MS = 30_000L;         // reliée mais muette : on recommence
    private static final long DUREE_MAX_MS = 5 * 3_600_000L; // une séance oubliée n'écoute pas toute la nuit
    private static final String[] PERMISSIONS = {Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT};

    @SuppressLint("StaticFieldLeak")   // le contexte de l'application, qui vit autant que lui
    private static Montre seule;

    static synchronized Montre de(Context contexte) {
        if (seule == null) seule = new Montre(contexte.getApplicationContext());
        return seule;
    }

    private final Context contexte;
    private final SharedPreferences memoire;
    private final BluetoothManager bluetooth;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final Runnable reessai = this::essayer;
    private final Runnable ecouteCalme = () -> ecouter(ScanSettings.SCAN_MODE_LOW_POWER);
    private final Runnable muette = this::perdre;
    private final Runnable tropLong = () -> arreter("");

    private final Map<String, Lien> liens = new HashMap<>();              // les essais en cours, par adresse
    private final Map<String, BluetoothDevice> inconnues = new HashMap<>(); // celles que la personne doit choisir
    private final List<long[]> points = new ArrayList<>();                 // { seconde, pouls } que la page n'a pas encore rangés
    private String seance;      // null : éteinte
    private String attente;     // la séance demandée, qui attend une réponse à la question d'Android (permission, Bluetooth éteint)
    private String etat = "eteint";
    private String raison = "";
    private String nom = "";
    private boolean vue;        // elle a déjà donné un pouls pendant cette séance
    private Lien gagnant;
    private ScanCallback ecoute;
    private MontreService service;

    private Montre(Context contexte) {
        this.contexte = contexte;
        memoire = contexte.getSharedPreferences("montre", Context.MODE_PRIVATE);
        bluetooth = contexte.getSystemService(BluetoothManager.class);
    }

    private boolean possible() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && bluetooth != null
                && contexte.getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE);
    }

    private boolean permise() {
        for (String p : PERMISSIONS) if (contexte.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }

    static String[] permissions() {
        return PERMISSIONS;
    }

    // ── La page ──

    void pagePrete() {
        dire(false);
    }

    void recevoir(String message) {
        try {
            JSONObject m = new JSONObject(message);
            String ordre = m.optString("montre");
            if (!possible() || ordre.isEmpty()) return;
            oublierJusqua(m.optLong("depuis", 0));
            switch (ordre) {
                case "demarrer":
                    demarrer(m.getString("seance"));
                    break;
                case "choisir":
                    choisir(m.getString("adresse"));
                    break;
                case "lire":
                    dire(true);
                    break;
                case "arreter":
                    dire(true);
                    arreter("");
                    break;
                case "oublier":   // « Déconnecter ma montre » : elle ne revient plus seule
                    memoire.edit().clear().apply();
                    arreter("");
                    break;
                default:
                    Log.w(TAG, "Ordre inconnu : " + ordre);
            }
        } catch (JSONException e) {
            Log.w(TAG, "Message illisible", e);
        }
    }

    private void dire(boolean avecPoints) {
        try {
            JSONObject m = new JSONObject().put("possible", possible()).put("etat", etat).put("raison", raison).put("nom", nom)
                    .put("connue", memoire.contains("adresse"));
            if (seance != null) m.put("seance", seance);
            if (attente != null) m.put("question", true);
            JSONArray liste = new JSONArray();
            for (BluetoothDevice d : inconnues.values()) liste.put(new JSONObject().put("adresse", d.getAddress()).put("nom", nomDe(d)));
            m.put("liste", liste);
            if (avecPoints) {
                JSONArray p = new JSONArray();
                for (long[] x : points) p.put(new JSONArray().put(x[0]).put(x[1]));
                m.put("points", p);
            }
            Canal.de(contexte).dire(new JSONObject().put("montre", m).toString());
        } catch (JSONException e) {
            Log.w(TAG, "Message non écrit", e);
        }
    }

    private void poser(String nouvel, String pourquoi) {
        if (!nouvel.equals(etat)) Log.i("Montre", nouvel + " " + pourquoi);
        etat = nouvel;
        raison = pourquoi;
        dire(false);
    }

    // ── La séance ──

    private void demarrer(String laquelle) {
        if (laquelle.equals(seance)) {
            dire(true);   // la page rechargée redemande : ce qui tourne continue
            return;
        }
        arreter("");
        if (!permise() || !allume()) {
            // L'app n'a plus d'écran à elle : Android (14 et plus) lui interdit d'en ouvrir un. C'est la page qui ouvre la question
            // ({@link PermissionMontre}), et seulement si la personne vient de toucher.
            attente = laquelle;
            poser("eteint", permise() ? "bluetooth" : "");
            return;
        }
        seance = laquelle;
        vue = false;
        relireCeQuiReste();
        fil.postDelayed(tropLong, DUREE_MAX_MS);
        commencer();
    }

    private boolean allume() {
        BluetoothAdapter a = bluetooth.getAdapter();
        return a != null && a.isEnabled();
    }

    boolean attend() {
        return attente != null;
    }

    void repondu() {
        String laquelle = attente;
        attente = null;
        if (laquelle == null) return;
        if (!permise()) poser("eteint", "permission");
        else if (!allume()) poser("eteint", "bluetooth");
        else demarrer(laquelle);
    }

    private void commencer() {
        if (service == null) {
            try {
                contexte.startForegroundService(new Intent(contexte, MontreService.class));
            } catch (IllegalStateException | SecurityException e) {
                // Le pouls arrive quand même tant que l'app est à l'écran ; écran éteint, Android peut alors le couper.
                Log.w(TAG, "Service refusé, écoute sans service", e);
            }
        }
        chercher();
    }

    void serviceDemarre(MontreService s) {
        service = s;
        if (seance == null) s.finir();
    }

    void serviceArrete() {
        service = null;
    }

    /** `pourquoi` : vide, « permission » ou « bluetooth ». */
    private void arreter(String pourquoi) {
        fil.removeCallbacks(reessai);
        fil.removeCallbacks(ecouteCalme);
        fil.removeCallbacks(muette);
        fil.removeCallbacks(tropLong);
        nePlusEcouter();
        fermerSauf(null);
        gagnant = null;
        inconnues.clear();
        points.clear();
        fichier().delete();
        seance = attente = null;
        nom = "";
        if (service != null) service.finir();
        if (!"eteint".equals(etat) || !pourquoi.isEmpty()) poser("eteint", pourquoi);
    }

    /** L'app fermée d'un glissement : on lâche la montre, et ce que la page n'a pas rangé l'attend ici jusqu'à sa réouverture. */
    void appFermee() {
        if (seance == null) return;
        String laquelle = seance;
        List<long[]> reste = new ArrayList<>(points);
        arreter("");
        if (reste.isEmpty()) return;
        try {
            JSONArray p = new JSONArray();
            for (long[] x : reste) p.put(new JSONArray().put(x[0]).put(x[1]));
            Files.write(fichier().toPath(), new JSONObject().put("seance", laquelle).put("points", p).toString().getBytes(StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Pouls non gardé", e);
        }
    }

    private File fichier() {
        return new File(contexte.getNoBackupFilesDir(), "pouls.json");
    }

    private void relireCeQuiReste() {
        File f = fichier();
        if (!f.exists()) return;
        try {
            JSONObject m = new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
            JSONArray p = m.getJSONArray("points");
            if (seance.equals(m.getString("seance"))) for (int i = 0; i < p.length(); i++) points.add(new long[]{p.getJSONArray(i).getLong(0), p.getJSONArray(i).getLong(1)});
        } catch (IOException | JSONException e) {
            Log.w(TAG, "Pouls gardé illisible", e);
        }
        f.delete();
    }

    // ── La recherche ──

    private void chercher() {
        poser(vue ? "coupe" : "recherche", "");
        essayer();
        ecouter(ScanSettings.SCAN_MODE_LOW_LATENCY);
        fil.removeCallbacks(ecouteCalme);
        fil.postDelayed(ecouteCalme, ECOUTE_VIVE_MS);
    }

    /** Les montres que ce téléphone connaît : celles déjà reliées (par Garmin Connect, par exemple), et celle de la dernière fois. */
    private void essayer() {
        fil.removeCallbacks(reessai);
        if (seance == null || gagnant != null) return;
        for (Lien l : liens.values()) l.relire();
        for (BluetoothDevice d : bluetooth.getConnectedDevices(BluetoothProfile.GATT)) relier(d, false);
        String connue = memoire.getString("adresse", null);
        if (connue != null) relier(bluetooth.getAdapter().getRemoteDevice(connue), true);
        fil.postDelayed(reessai, REESSAI_MS);
    }

    private void ecouter(int allure) {
        nePlusEcouter();
        BluetoothLeScanner s = bluetooth.getAdapter().getBluetoothLeScanner();
        if (s == null || seance == null || gagnant != null) return;
        ecoute = new ScanCallback() {
            @Override
            public void onScanResult(int type, ScanResult r) {
                fil.post(() -> {
                    if (ecoute == this) entendue(r.getDevice());
                });
            }

            @Override
            public void onScanFailed(int code) {
                Log.w(TAG, "Écoute refusée : " + code);
            }
        };
        s.startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SERVICE)).build()),
                new ScanSettings.Builder().setScanMode(allure).build(), ecoute);
    }

    private void nePlusEcouter() {
        if (ecoute == null) return;
        BluetoothAdapter a = bluetooth.getAdapter();
        BluetoothLeScanner s = a == null || !permise() ? null : a.getBluetoothLeScanner();
        if (s != null) s.stopScan(ecoute);
        ecoute = null;
    }

    /** Une montre se signale. La sienne (déjà choisie, ou jumelée à ce téléphone) se relie seule ; une autre attend son choix. */
    private void entendue(BluetoothDevice d) {
        if (gagnant != null) return;
        if (d.getBondState() == BluetoothDevice.BOND_BONDED || d.getAddress().equals(memoire.getString("adresse", null))) relier(d, false);
        else if (!liens.containsKey(d.getAddress()) && inconnues.put(d.getAddress(), d) == null) dire(false);
    }

    private void choisir(String adresse) {
        BluetoothDevice d = inconnues.get(adresse);
        if (d != null && seance != null) relier(d, false);
    }

    /** `patient` : Android la relie quand elle passe à portée, sans délai limite. Sinon tout de suite, et l'attente patiente laisse la place. */
    private void relier(BluetoothDevice d, boolean patient) {
        if (gagnant != null) return;
        Lien deja = liens.get(d.getAddress());
        if (deja != null) {
            if (patient || !deja.patient || deja.reliee) return;
            deja.fermer();
        }
        Lien l = new Lien(d, patient);
        liens.put(d.getAddress(), l);
        l.gatt = d.connectGatt(contexte, patient, l, BluetoothDevice.TRANSPORT_LE);
    }

    private void fermerSauf(Lien garde) {
        for (Lien l : new ArrayList<>(liens.values())) if (l != garde) l.fermer();
    }

    private String nomDe(BluetoothDevice d) {
        String n = d.getName();
        return n == null ? "" : n;
    }

    // ── Le pouls ──

    private void mesurer(Lien l, int bpm) {
        if (seance == null || liens.get(l.adresse) != l) return;
        if (gagnant == null) {
            gagnant = l;
            vue = true;
            fil.removeCallbacks(reessai);
            fil.removeCallbacks(ecouteCalme);
            nePlusEcouter();
            fermerSauf(l);
            inconnues.clear();
            nom = nomDe(l.appareil);
            memoire.edit().putString("adresse", l.adresse).apply();
            poser("direct", "");
        }
        if (gagnant != l) return;
        fil.removeCallbacks(muette);
        fil.postDelayed(muette, SILENCE_MS);
        long s = System.currentTimeMillis() / 1000;
        if (bpm > 0 && (points.isEmpty() || points.get(points.size() - 1)[0] < s)) points.add(new long[]{s, bpm});
    }

    private void oublierJusqua(long seconde) {
        points.removeIf(p -> p[0] <= seconde);
    }

    private void perdre() {
        fil.removeCallbacks(muette);
        gagnant = null;
        fermerSauf(null);
        if (seance != null) chercher();
    }

    /** Un essai de liaison. Ses réponses arrivent sur un autre fil : elles passent toutes par le fil principal. */
    private final class Lien extends BluetoothGattCallback {
        final BluetoothDevice appareil;
        final String adresse;
        final boolean patient;
        BluetoothGatt gatt;
        boolean reliee;
        boolean sansPouls;   // reliée, mais sa diffusion n'est pas ouverte : on garde la liaison, elle peut s'ouvrir

        Lien(BluetoothDevice appareil, boolean patient) {
            this.appareil = appareil;
            this.patient = patient;
            adresse = appareil.getAddress();
        }

        /** Toujours : une liaison laissée ouverte empêche la montre de se signaler la fois d'après. */
        void fermer() {
            if (liens.get(adresse) == this) liens.remove(adresse);
            if (gatt == null) return;
            gatt.disconnect();
            gatt.close();
            gatt = null;
        }

        void relire() {
            if (sansPouls && gatt != null) gatt.discoverServices();
        }

        private void finie() {
            if (gagnant == this) perdre();
            else fermer();
        }

        @Override
        public void onConnectionStateChange(BluetoothGatt g, int statut, int nouvel) {
            fil.post(() -> {
                if (gatt != g) return;
                if (nouvel == BluetoothProfile.STATE_CONNECTED && statut == BluetoothGatt.GATT_SUCCESS) {
                    reliee = true;
                    g.discoverServices();
                } else finie();
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int statut) {
            fil.post(() -> {
                if (gatt != g) return;
                BluetoothGattService s = g.getService(SERVICE);
                BluetoothGattCharacteristic c = s == null ? null : s.getCharacteristic(MESURE);
                BluetoothGattDescriptor d = c == null ? null : c.getDescriptor(ABONNEMENT);
                sansPouls = d == null;
                if (d != null && !(g.setCharacteristicNotification(c, true) && abonner(g, d))) finie();
            });
        }

        @SuppressWarnings("deprecation")
        private boolean abonner(BluetoothGatt g, BluetoothGattDescriptor d) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) return g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) == BluetoothStatusCodes.SUCCESS;
            d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
            return g.writeDescriptor(d);
        }

        @Override
        public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int statut) {
            if (statut != BluetoothGatt.GATT_SUCCESS) fil.post(() -> {
                if (gatt == g) finie();
            });
        }

        @Override
        public void onServiceChanged(BluetoothGatt g) {   // la diffusion vient de s'ouvrir sur une montre déjà reliée
            fil.post(() -> {
                if (gatt == g) g.discoverServices();
            });
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] octets) {
            byte[] copie = octets.clone();
            fil.post(() -> mesurer(this, Trame.lire(copie)));
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {   // Android 12
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) onCharacteristicChanged(g, c, c.getValue());
        }
    }
}
