package app.trainbase;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;

/**
 * Le repos en cours, tenu par Android : un compte à rebours sur l'écran verrouillé, puis une alerte à la fin.
 *
 * Il ne décide RIEN : la durée vient de la page (l'heure de fin de sa notification), les gestes lui sont renvoyés par les intentions que
 * Chrome a posées sur cette notification. Le contrat avec v2/js/repos-natif.js : l'étiquette « repos » (« repos-muet », sans son),
 * l'heure de fin dans `when`, puis deux boutons, −15 s et +15 s, dans cet ordre. Tout s'exécute sur le fil principal.
 */
final class Repos {
    static final int ID_DECOMPTE = 7401;
    private static final int ID_FIN = 7402;
    private static final long PAS_MS = 15_000L;
    private static final long FIN_VISIBLE_MS = 10 * 60_000L;
    private static final String TAG = "Repos";
    private static final String CANAL_DECOMPTE = "repos_decompte";
    private static final String CANAL_FIN = "repos_fin";
    private static final String CANAL_FIN_MUET = "repos_fin_muet";
    static final String MOINS = "app.trainbase.repos.MOINS";
    static final String PLUS = "app.trainbase.repos.PLUS";
    static final String PASSER = "app.trainbase.repos.PASSER";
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

    private final Context contexte;
    private final NotificationManager notifications;
    private final AlarmManager alarmes;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private final AlarmManager.OnAlarmListener echeance = this::finir;
    private final Runnable minuteur = this::finir;
    private final PowerManager.WakeLock eveil;

    private String etiquette;   // null : aucun repos
    private long fin;
    private CharSequence texte;
    private PendingIntent ouvrir;
    private PendingIntent versMoins;
    private PendingIntent versPlus;
    private PendingIntent versPasser;
    private Service service;

    private Repos(Context contexte) {
        this.contexte = contexte;
        notifications = contexte.getSystemService(NotificationManager.class);
        alarmes = contexte.getSystemService(AlarmManager.class);
        eveil = contexte.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "trainbase:repos");
        eveil.setReferenceCounted(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) creerLesCanaux();
    }

    // ── Ce que dit la page ──

    void poser(String nouvelle, Notification n) {
        fil.post(() -> {
            if (n.when <= System.currentTimeMillis()) return;
            etiquette = nouvelle;
            fin = n.when;
            texte = n.extras.getCharSequence(Notification.EXTRA_TEXT);
            ouvrir = n.contentIntent;
            versPasser = n.deleteIntent;
            versMoins = n.actions != null && n.actions.length > 0 ? n.actions[0].actionIntent : null;
            versPlus = n.actions != null && n.actions.length > 1 ? n.actions[1].actionIntent : null;
            notifications.cancel(ID_FIN);
            armer();
            if (service != null) montrer();
            else demarrerLeService();
        });
    }

    void retirer(String laquelle) {
        fil.post(() -> {
            notifications.cancel(ID_FIN);
            if (laquelle.equals(etiquette)) arreter();   // couper le son change d'étiquette : l'ancienne ne doit pas arrêter la nouvelle
        });
    }

    // ── Les boutons ──

    void geste(String action) {
        if (etiquette == null || action == null) return;
        if (PASSER.equals(action)) {
            relayer(versPasser);
            arreter();
            return;
        }
        boolean moins = MOINS.equals(action);
        relayer(moins ? versMoins : versPlus);
        fin += moins ? -PAS_MS : PAS_MS;
        if (fin <= System.currentTimeMillis()) {
            arreter();   // un repos raccourci jusqu'à zéro s'arrête sans sonner, comme dans la page
            return;
        }
        armer();
        montrer();
    }

    private static void relayer(PendingIntent vers) {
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
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            b.setTimeoutAfter(FIN_VISIBLE_MS);
        } else {
            sonnerSansCanal(b, muet);
        }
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
        if (service != null) {
            service.stopForeground(Service.STOP_FOREGROUND_REMOVE);
            service.stopSelf();
        }
        notifications.cancel(ID_DECOMPTE);
    }

    // ── Le service qui garde l'app en vie ──

    private void demarrerLeService() {
        try {
            Intent i = new Intent(contexte, ReposService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) contexte.startForegroundService(i);
            else contexte.startService(i);
        } catch (IllegalStateException | SecurityException e) {
            // Refusé par Android (économie de batterie « Restreint »…) : le décompte s'affiche quand même ; l'alarme sonne tant que l'app vit.
            Log.w(TAG, "Service refusé, décompte sans service", e);
            montrer();
        }
    }

    void serviceDemarre(Service s) {
        service = s;
        if (etiquette == null) arreter();   // « Passer » entre la demande et le démarrage
    }

    void serviceArrete() {
        service = null;
    }

    // ── La notification du décompte ──

    private void montrer() {
        notifications.notify(ID_DECOMPTE, decompte());
    }

    /** Le compte à rebours est dessiné par Android : aucune mise à jour chaque seconde (une montre vibrerait à chacune). */
    Notification decompte() {
        Notification.Builder b = constructeur(CANAL_DECOMPTE)
                .setContentTitle(contexte.getString(R.string.repos_en_cours))
                .setContentText(texte)
                .setContentIntent(ouvrir)
                .setCategory(Notification.CATEGORY_STOPWATCH)
                .setWhen(fin)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setOnlyAlertOnce(true)
                .setOngoing(true)
                .addAction(bouton(MOINS, R.string.repos_moins))
                .addAction(bouton(PLUS, R.string.repos_plus))
                .addAction(bouton(PASSER, R.string.repos_passer));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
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
        PendingIntent i = PendingIntent.getBroadcast(contexte, 0, new Intent(contexte, ReposActions.class).setAction(action), PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Action.Builder(Icon.createWithResource(contexte, R.drawable.ic_notification), contexte.getString(libelle), i).build();
    }

    @SuppressLint("NewApi")   // appelée seulement à partir d'Android 8
    private void creerLesCanaux() {
        // Importance ordinaire mais sans son : une notification « silencieuse » est cachée de l'écran verrouillé sur certains téléphones.
        NotificationChannel decompte = new NotificationChannel(CANAL_DECOMPTE, contexte.getString(R.string.canal_decompte), NotificationManager.IMPORTANCE_DEFAULT);
        decompte.setSound(null, null);
        decompte.enableVibration(false);
        decompte.setShowBadge(false);
        decompte.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        notifications.createNotificationChannel(decompte);
        notifications.createNotificationChannel(canalDeFin(CANAL_FIN, R.string.canal_fin, true));
        notifications.createNotificationChannel(canalDeFin(CANAL_FIN_MUET, R.string.canal_fin_muet, false));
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
