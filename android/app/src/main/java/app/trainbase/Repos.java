package app.trainbase;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Le repos en cours, tenu par Android : un compte à rebours sur l'écran verrouillé, puis une alerte à la fin.
 *
 * Entre deux repos, la série à faire (étiquette « serie ») prend la place : UNE SEULE carte à la fois, jamais un son.
 *
 * Il ne décide RIEN : la durée vient de la page, les gestes lui sont renvoyés. Deux chemins vers les MÊMES cartes (v2/js/repos-natif.js) :
 * la conversation directe ({@link Canal}, messages « repos »), qui ne dépend que d'Android ; et, en secours, la notification du site que Chrome
 * nous confie : étiquette « repos » (« repos-muet », sans son), heure de fin dans `when`, deux boutons, −15 s et +15 s, dans cet ordre.
 * Tout s'exécute sur le fil principal.
 */
final class Repos {
    static final int ID_DECOMPTE = 7401;
    private static final int ID_FIN = 7402;
    private static final int ID_SERIE = 7403;
    private static final long SERIE_VISIBLE_MS = 3 * 3_600_000L;   // une séance oubliée ne laisse pas sa carte toute la nuit
    // Android 16 : le décompte reste en haut de l'écran, à côté de l'heure. La clé est ignorée avant (Notification.EXTRA_REQUEST_PROMOTED_ONGOING).
    private static final String EN_HAUT_DE_L_ECRAN = "android.requestPromotedOngoing";
    private static final long PAS_MS = 15_000L;
    private static final long FIN_VISIBLE_MS = 10 * 60_000L;
    private static final String TAG = "Repos";
    private static final String CANAL_DECOMPTE = "repos_decompte";
    private static final String CANAL_SERIE = "serie_en_cours";
    private static final String CANAL_FIN = "repos_fin";
    private static final String CANAL_FIN_MUET = "repos_fin_muet";
    static final String MOINS = "app.trainbase.repos.MOINS";
    static final String PLUS = "app.trainbase.repos.PLUS";
    static final String PASSER = "app.trainbase.repos.PASSER";
    static final String VU = "app.trainbase.repos.VU";   // l'alerte de fin balayée
    // Un repos venu par la conversation directe : jamais une étiquette de Chrome, dont le retrait ne doit pas l'arrêter.
    private static final String DIRECT = "direct";
    private static final String DIRECT_MUET = "direct-muet";
    private static final long VERIFIER_MS = 1_500L;   // Android affiche une carte bien plus vite ; au-delà, il l'a refusée
    // La jauge avance par petits pas, jamais chaque seconde : chaque pas repose la carte, et une montre qui recopie les notifications peut vibrer.
    private static final int PAS_DE_JAUGE = 20;
    private static final long PAS_DE_JAUGE_MIN_MS = 5_000L;
    private static final long[] VIBRATION = {0, 200, 150, 200, 150, 200};   // la même que la page (VIBRATION_ECHEANCE)

    @SuppressLint("StaticFieldLeak")   // le contexte de l'application, qui vit autant que lui
    private static Repos seul;

    static synchronized Repos de(Context contexte) {
        if (seul == null) seul = new Repos(contexte.getApplicationContext());
        return seul;
    }

    /** L'étiquette que Chrome donne : `p#https://trainbase.dev/#1repos`. */
    static boolean estUnRepos(String etiquette) {
        return etiquette != null && (etiquette.endsWith("#1repos") || etiquette.endsWith("#1repos-muet"));
    }

    static boolean estUneSerie(String etiquette) {
        return etiquette != null && etiquette.endsWith("#1serie");
    }

    private final Context contexte;
    private final NotificationManager notifications;
    private final AlarmManager alarmes;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final AlarmManager.OnAlarmListener echeance = this::finir;
    private final Runnable minuteur = this::finir;
    private final PowerManager ecran;
    private final PowerManager.WakeLock eveil;
    private final Runnable jauge = this::avancerLaJauge;
    private final BroadcastReceiver ecranAllume = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            avancerLaJauge();
        }
    };
    private boolean ecouteLEcran;

    private String etiquette;   // null : aucun repos
    private long debut;
    private long fin;
    private CharSequence texte;    // la phrase entière, pour une carte ordinaire d'Android
    private CharSequence valeur;   // « 110 kg × 3 », ou la phrase si la page ne la donne pas à part ; vide : rien ne suit
    private CharSequence nom;      // l'exercice, seulement quand il change
    private PendingIntent ouvrir;
    private PendingIntent versMoins;
    private PendingIntent versPlus;
    private PendingIntent versPasser;
    private Service service;
    private Notification serie;      // null : aucune série à montrer
    private boolean alerteVisible;   // « Repos terminé » dit déjà la série à faire
    private boolean simple;          // ce téléphone a retiré la carte dessinée : la suivante est une carte ordinaire d'Android
    private boolean absente;         // même ordinaire, elle n'est pas restée
    private boolean serviceRefuse;
    private boolean attente;         // la page a demandé la question d'Android
    private boolean parLaPersonne;   // elle vient de toucher « Régler » : les réglages peuvent s'ouvrir
    private final SharedPreferences memoire;
    private final Runnable verifier = this::verifier;

    private Repos(Context contexte) {
        this.contexte = contexte;
        notifications = contexte.getSystemService(NotificationManager.class);
        alarmes = contexte.getSystemService(AlarmManager.class);
        memoire = contexte.getSharedPreferences("repos", Context.MODE_PRIVATE);
        ecran = contexte.getSystemService(PowerManager.class);
        eveil = ecran.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "trainbase:repos");
        eveil.setReferenceCounted(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) creerLesCanaux();
    }

    // ── Ce que dit la page ──

    void poser(String nouvelle, Notification n) {
        fil.post(() -> {
            if (n.when <= System.currentTimeMillis()) return;
            ouvrir = n.contentIntent;
            versPasser = n.deleteIntent;
            versMoins = n.actions != null && n.actions.length > 0 ? n.actions[0].actionIntent : null;
            versPlus = n.actions != null && n.actions.length > 1 ? n.actions[1].actionIntent : null;
            // Elle ne dit pas quand le repos a commencé : redit en cours de route, il garde son début. Le titre est la série (« Repos » : aucune).
            CharSequence titre = n.extras.getCharSequence(Notification.EXTRA_TITLE);
            commencer(nouvelle, etiquette == null ? System.currentTimeMillis() : debut, n.when, n.extras.getCharSequence(Notification.EXTRA_TEXT),
                    contexte.getString(R.string.repos_en_cours).contentEquals(titre == null ? "" : titre) ? null : titre, null);
        });
    }

    private void commencer(String nouvelle, long depuis, long nouvelleFin, CharSequence suite, CharSequence serieSuivante, CharSequence exercice) {
        etiquette = nouvelle;
        fin = nouvelleFin;
        debut = depuis;
        texte = suite;
        valeur = TextUtils.isEmpty(serieSuivante) ? suite : serieSuivante;
        nom = exercice;
        retirerLAlerte();
        notifications.cancel(ID_SERIE);
        armer();
        montrer();   // la carte n'attend pas le service : certains téléphones le retardent ou le refusent sans le dire
        if (service == null) demarrerLeService();
    }

    void retirer(String laquelle) {
        fil.post(() -> {
            retirerLAlerte();
            if (laquelle.equals(etiquette)) arreter();   // couper le son change d'étiquette : l'ancienne ne doit pas arrêter la nouvelle
        });
    }

    // ── La série à faire ──

    void poserLaSerie(Notification n) {
        fil.post(() -> dessinerLaSerie(n.extras.getCharSequence(Notification.EXTRA_TITLE), n.extras.getCharSequence(Notification.EXTRA_TEXT), n.contentIntent));
    }

    private void dessinerLaSerie(CharSequence titre, CharSequence valeur, PendingIntent vers) {
        Notification.Builder b = constructeur(CANAL_SERIE)
                .setContentTitle(titre)
                .setContentText(valeur)
                .setContentIntent(vers)
                .setCategory(Notification.CATEGORY_STATUS)
                .setShowWhen(false)
                .setOnlyAlertOnce(true)
                .setOngoing(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) b.setTimeoutAfter(SERIE_VISIBLE_MS);
        serie = b.build();
        montrerLaSerie();
        avancerLaJauge();   // la page vient de se cacher : la carte du repos se regarde maintenant
    }

    void retirerLaSerie() {
        fil.post(() -> {
            serie = null;
            notifications.cancel(ID_SERIE);
        });
    }

    /** Une seule carte à la fois : jamais pendant un repos, ni sous son alerte de fin. */
    private void montrerLaSerie() {
        if (serie != null && etiquette == null && !alerteVisible) notifications.notify(ID_SERIE, serie);
    }

    private void retirerLAlerte() {
        alerteVisible = false;
        notifications.cancel(ID_FIN);
    }

    // ── La conversation directe (déjà sur le fil principal, {@link Canal}) ──

    void pagePrete() {
        dire(null);
    }

    void recevoir(JSONObject m) {
        String ordre = m.optString("repos");
        switch (ordre) {
            case "poser":
                if (m.optLong("fin") > System.currentTimeMillis()) {
                    ouvrir = LauncherActivity.revenir(contexte);
                    versMoins = versPlus = versPasser = null;
                    commencer(m.optBoolean("muet") ? DIRECT_MUET : DIRECT, m.optLong("debut", System.currentTimeMillis()), m.optLong("fin"),
                            m.optString("texte"), m.optString("valeur"), m.optString("nom"));
                }
                break;
            case "retirer":
                retirerLAlerte();
                if (etiquette != null) arreter();
                break;
            case "serie":
                dessinerLaSerie(m.optString("titre"), m.optString("texte"), LauncherActivity.revenir(contexte));
                break;
            case "sans-serie":
                retirerLaSerie();
                break;
            case "demander":
                attente = true;
                parLaPersonne = m.optBoolean("regler");
                break;
            case "etat":
                break;
            default:
                Log.w(TAG, "Ordre inconnu : " + ordre);
        }
        dire(null);   // toujours une réponse : sans elle, la page sait que l'app ne l'entend plus
    }

    /** `geste` : ce que la personne vient de toucher sur la carte, ou `null`. */
    private void dire(String geste) {
        try {
            JSONObject m = new JSONObject().put("raison", raison()).put("fin", etiquette == null ? 0 : fin)
                    .put("demandable", Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !memoire.contains("demandee"));
            if (geste != null) m.put("geste", geste);
            else if (attente) m.put("question", true);
            Canal.de(contexte).dire(new JSONObject().put("repos", m).toString());
        } catch (JSONException e) {
            Log.w(TAG, "Message non écrit", e);
        }
    }

    /** Pourquoi un repos ne se voit pas, ou vide. Les mots sont dans la page (`repos-natif.js`, `POURQUOI`). */
    private String raison() {
        if (!notifications.areNotificationsEnabled()) return "interdit";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel c = notifications.getNotificationChannel(CANAL_DECOMPTE);
            if (c != null && c.getImportance() == NotificationManager.IMPORTANCE_NONE) return "categorie";
        }
        return absente ? "absente" : serviceRefuse ? "service" : "";
    }

    /** Posée ne veut pas dire affichée : on regarde ce qu'Android a gardé. Une carte dessinée qu'il refuse est refaite en carte ordinaire. */
    private void verifier() {
        String bloque = raison();   // refusée par la personne, la carte ne dit rien de ce téléphone
        if (etiquette == null || "interdit".equals(bloque) || "categorie".equals(bloque)) return;
        boolean la = affichee();
        if (!la && !simple) {
            Log.w(TAG, "Carte dessinée absente, carte ordinaire");
            simple = true;
            montrer();
            return;
        }
        absente = !la;
        dire(null);
    }

    private boolean affichee() {
        for (StatusBarNotification n : notifications.getActiveNotifications()) if (n.getId() == ID_DECOMPTE) return true;
        return false;
    }

    // ── La question d'Android ({@link PermissionRepos}) ──

    /** Les notifications de Google ({@link Notifs}) posent la même question, sur un toucher. */
    void preparerLaQuestion() {
        attente = parLaPersonne = true;
    }

    boolean attend() {
        return attente;
    }

    boolean peutDemander() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !notifications.areNotificationsEnabled() && !memoire.contains("demandee");
    }

    /** L'écran d'Android à ouvrir quand la question ne suffit pas ; `null` si la personne ne l'a pas demandé. */
    Intent reglages() {
        if (!parLaPersonne) return null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !"service".equals(raison()))
            return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, contexte.getPackageName());
        return fiche();
    }

    /** La fiche de l'app dans les réglages : tout Android l'a. */
    Intent fiche() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", contexte.getPackageName(), null));
    }

    void questionPosee() {
        memoire.edit().putBoolean("demandee", true).apply();
    }

    void repondu() {
        attente = parLaPersonne = false;
        dire(null);
        Notifs.de(contexte).repondu();
    }

    // ── Les boutons ──

    void geste(String action) {
        if (VU.equals(action)) {
            alerteVisible = false;
            montrerLaSerie();
            return;
        }
        if (etiquette == null || action == null) return;
        if (PASSER.equals(action)) {
            relayer("passer", versPasser);
            arreter();
            return;
        }
        boolean moins = MOINS.equals(action);
        fin += moins ? -PAS_MS : PAS_MS;
        relayer("fin", moins ? versMoins : versPlus);
        if (fin <= System.currentTimeMillis()) {
            arreter();   // un repos raccourci jusqu'à zéro s'arrête sans sonner, comme dans la page
            return;
        }
        armer();
        montrer();
    }

    /** Par le chemin d'où vient ce repos. En direct, la page reçoit la nouvelle heure de fin, pas un écart : relue deux fois, elle reste juste. */
    private void relayer(String geste, PendingIntent vers) {
        if (etiquette.startsWith(DIRECT)) dire(geste);
        if (vers == null) return;
        try {
            vers.send();
        } catch (PendingIntent.CanceledException e) {
            Log.w(TAG, "La page n'est plus là pour recevoir le geste", e);
        }
    }

    // ── La fin ──

    private void armer() {
        desarmer();
        // Téléphone posé et écran éteint, Android peut entrer en veille profonde et retarder les alarmes (essai du 23/12/2026 : aucune
        // alerte). Le processeur reste donc éveillé le temps du repos, jamais au-delà : c'est permis à une app qui a un service au premier plan.
        long reste = Math.max(0, fin - System.currentTimeMillis());
        eveil.acquire(reste + 5_000L);
        fil.postDelayed(minuteur, reste);
        // Le filet, si le service a été refusé. Une alarme « à l'écoute » ne demande aucune permission ; elle tient tant que l'app vit.
        alarmes.setExact(AlarmManager.RTC_WAKEUP, fin, TAG, echeance, fil);
    }

    private void desarmer() {
        alarmes.cancel(echeance);
        fil.removeCallbacks(minuteur);
        fil.removeCallbacks(verifier);
        fil.removeCallbacks(jauge);
        if (eveil.isHeld()) eveil.release();
    }

    /** Appelée par le minuteur ou par l'alarme : la première arrivée finit le repos, l'autre ne trouve plus rien. */
    private void finir() {
        if (etiquette == null) return;
        boolean muet = etiquette.endsWith("-muet");
        Notification.Builder b = constructeur(muet ? CANAL_FIN_MUET : CANAL_FIN)
                .setContentTitle(contexte.getString(R.string.repos_fini))
                .setContentText(texte)
                .setContentIntent(ouvrir)
                .setDeleteIntent(versNous(VU))
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true);
        if (!simple && !TextUtils.isEmpty(valeur)) {
            RemoteViews grande = fini(R.layout.repos_fini);
            b.setCustomContentView(fini(R.layout.repos_fini_replie)).setCustomBigContentView(grande).setCustomHeadsUpContentView(grande)
                    .setStyle(new Notification.DecoratedCustomViewStyle());
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (serie == null) b.setTimeoutAfter(FIN_VISIBLE_MS);   // sinon elle dit la série à faire : elle reste jusqu'au retour dans l'app
        } else {
            sonnerSansCanal(b, muet);
        }
        alerteVisible = true;
        notifications.notify(ID_FIN, b.build());
        arreter();
    }

    @SuppressWarnings("deprecation")
    private static void sonnerSansCanal(Notification.Builder b, boolean muet) {
        b.setPriority(Notification.PRIORITY_HIGH).setVibrate(VIBRATION);
        if (!muet) b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
    }

    private void arreter() {
        etiquette = null;
        desarmer();
        if (ecouteLEcran) contexte.unregisterReceiver(ecranAllume);
        ecouteLEcran = false;
        if (service != null) {
            service.stopForeground(Service.STOP_FOREGROUND_REMOVE);
            service.stopSelf();
            service = null;   // il s'arrête déjà : un repos posé juste après doit demander le sien
        }
        notifications.cancel(ID_DECOMPTE);
        montrerLaSerie();
    }

    // ── Le service qui garde l'app en vie ──

    private void demarrerLeService() {
        try {
            Intent i = new Intent(contexte, ReposService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) contexte.startForegroundService(i);
            else contexte.startService(i);
        } catch (IllegalStateException | SecurityException e) {
            // Refusé par Android (économie de batterie « Restreint »…) : la carte est déjà là ; l'alarme sonne tant que l'app vit.
            Log.w(TAG, "Service refusé, décompte sans service", e);
            serviceRefuse = true;
        }
    }

    void serviceDemarre(Service s) {
        service = s;
        serviceRefuse = false;
        if (etiquette == null) arreter();   // « Passer » entre la demande et le démarrage
    }

    void serviceArrete(Service s) {
        if (service == s) service = null;
    }

    // ── La notification du décompte ──

    private void montrer() {
        notifications.notify(ID_DECOMPTE, decompte());
        fil.removeCallbacks(verifier);
        fil.postDelayed(verifier, VERIFIER_MS);
        if (!ecouteLEcran) contexte.registerReceiver(ecranAllume, new IntentFilter(Intent.ACTION_SCREEN_ON));
        ecouteLEcran = true;
        fil.removeCallbacks(jauge);
        fil.postDelayed(jauge, pasDeJauge());
    }

    private boolean dessinee() {
        return !simple && !enHautPermis();
    }

    private long pasDeJauge() {
        return Math.max(PAS_DE_JAUGE_MIN_MS, (fin - debut) / PAS_DE_JAUGE);
    }

    /**
     * Le temps, lui, est tenu par Android à la seconde. Rien n'est reposé quand personne ne peut voir la carte : écran éteint (elle se remet à
     * l'heure quand il s'allume), ou TrainBase devant (la page donne la série à faire en se cachant ; après la dernière série, elle n'en a pas).
     */
    private void avancerLaJauge() {
        fil.removeCallbacks(jauge);
        if (etiquette == null || !dessinee() || !ecran.isInteractive()) return;
        if ((serie != null || TextUtils.isEmpty(valeur)) && affichee()) notifications.notify(ID_DECOMPTE, decompte());   // balayée, elle ne revient pas seule
        fil.postDelayed(jauge, pasDeJauge());
    }

    /** Le compte à rebours est dessiné par Android : aucune mise à jour chaque seconde (une montre vibrerait à chacune). */
    Notification decompte() {
        boolean dessinee = dessinee();
        Notification.Builder b = constructeur(CANAL_DECOMPTE)
                .setContentTitle(contexte.getString(R.string.repos_en_cours))
                .setContentText(texte)
                .setContentIntent(ouvrir)
                .setCategory(Notification.CATEGORY_STOPWATCH)
                .setWhen(fin)
                .setShowWhen(!dessinee)   // la carte dessinée a son propre décompte : celui d'Android, à côté du nom, le répéterait
                .setUsesChronometer(!dessinee)
                .setChronometerCountDown(!dessinee)
                .setOnlyAlertOnce(true)
                .setOngoing(true)
                .addAction(bouton(MOINS, R.string.repos_moins))
                .addAction(bouton(PLUS, R.string.repos_plus))
                .addAction(bouton(PASSER, R.string.repos_passer));
        if (!simple) {
            Bundle enHaut = new Bundle();
            enHaut.putBoolean(EN_HAUT_DE_L_ECRAN, true);
            b.addExtras(enHaut);
        }
        if (dessinee) b.setCustomContentView(carte(R.layout.repos_replie)).setCustomBigContentView(carte(R.layout.repos_deplie)).setStyle(new Notification.DecoratedCustomViewStyle());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    /** Une carte tenue en haut de l'écran s'ouvre dépliée, boutons visibles, et Android y refuse un dessin de l'app. */
    private boolean enHautPermis() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA && notifications.canPostPromotedNotifications();
    }

    /**
     * « L'affiche » (choix d'Aurélien, 25/12/2026) : le temps, la jauge qui se vide, la série qui vient, rien d'autre à lire. Repliée, c'est aussi ce
     * que montre l'écran verrouillé, sans aucun bouton d'Android : « Passer » y est dessiné. Dépliée, les trois boutons sont ceux d'Android.
     */
    private RemoteViews carte(int dessin) {
        long maintenant = System.currentTimeMillis();
        RemoteViews v = new RemoteViews(contexte.getPackageName(), dessin);
        v.setChronometer(R.id.repos_decompte, SystemClock.elapsedRealtime() + fin - maintenant, null, true);
        v.setChronometerCountDown(R.id.repos_decompte, true);
        v.setProgressBar(R.id.repos_jauge, (int) Math.max(1, fin - debut), (int) Math.max(0, fin - maintenant), false);
        ecrire(v, R.id.repos_valeur, valeur);
        if (dessin == R.layout.repos_deplie) ecrire(v, R.id.repos_nom, nom);
        else v.setOnClickPendingIntent(R.id.repos_passer, versNous(PASSER));
        return v;
    }

    private RemoteViews fini(int dessin) {
        RemoteViews v = new RemoteViews(contexte.getPackageName(), dessin);
        ecrire(v, R.id.repos_nom, TextUtils.isEmpty(nom) ? contexte.getString(R.string.repos_fini) : contexte.getString(R.string.repos_fini_nom, nom));
        ecrire(v, R.id.repos_valeur, valeur);
        return v;
    }

    private static void ecrire(RemoteViews v, int ou, CharSequence mots) {
        v.setTextViewText(ou, mots);
        v.setViewVisibility(ou, TextUtils.isEmpty(mots) ? View.GONE : View.VISIBLE);
    }

    @SuppressWarnings("deprecation")
    private Notification.Builder constructeur(String canal) {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(contexte, canal) : new Notification.Builder(contexte);
        return b.setSmallIcon(R.drawable.ic_notification)
                .setColor(contexte.getColor(R.color.accent))
                .setVisibility(Notification.VISIBILITY_PUBLIC);
    }

    private Notification.Action bouton(String action, int libelle) {
        return new Notification.Action.Builder(Icon.createWithResource(contexte, R.drawable.ic_notification), contexte.getString(libelle), versNous(action)).build();
    }

    private PendingIntent versNous(String action) {
        return PendingIntent.getBroadcast(contexte, 0, new Intent(contexte, ReposActions.class).setAction(action), PendingIntent.FLAG_IMMUTABLE);
    }

    @SuppressLint("NewApi")   // appelée seulement à partir d'Android 8
    private void creerLesCanaux() {
        // Importance ordinaire mais sans son : une notification « silencieuse » est cachée de l'écran verrouillé sur certains téléphones.
        notifications.createNotificationChannel(canalSansBruit(CANAL_DECOMPTE, R.string.canal_decompte));
        notifications.createNotificationChannel(canalSansBruit(CANAL_SERIE, R.string.canal_serie));
        notifications.createNotificationChannel(canalDeFin(CANAL_FIN, R.string.canal_fin, true));
        notifications.createNotificationChannel(canalDeFin(CANAL_FIN_MUET, R.string.canal_fin_muet, false));
    }

    @SuppressLint("NewApi")
    private NotificationChannel canalSansBruit(String id, int nom) {
        NotificationChannel c = new NotificationChannel(id, contexte.getString(nom), NotificationManager.IMPORTANCE_DEFAULT);
        c.setSound(null, null);
        c.enableVibration(false);
        c.setShowBadge(false);
        c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        return c;
    }

    @SuppressLint("NewApi")
    private NotificationChannel canalDeFin(String id, int nom, boolean sonne) {
        NotificationChannel c = new NotificationChannel(id, contexte.getString(nom), NotificationManager.IMPORTANCE_HIGH);
        c.enableVibration(true);
        c.setVibrationPattern(VIBRATION);
        c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        if (sonne) {
            c.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        } else {
            c.setSound(null, null);
        }
        return c;
    }
}
