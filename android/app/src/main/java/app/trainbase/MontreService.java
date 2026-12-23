package app.trainbase;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/**
 * Garde la montre reliée écran éteint, le temps de la séance. Tout le reste est dans {@link Montre}. Sa notification, qu'Android exige,
 * est discrète et absente de l'écran verrouillé : une seule carte à la fois là-bas, celle de la série ou du repos ({@link Repos}).
 */
@SuppressLint("NewApi")   // lancé seulement à partir d'Android 12
public class MontreService extends Service {
    private static final int ID = 7404;
    private static final String CANAL = "montre";

    @Override
    public int onStartCommand(Intent intent, int drapeaux, int numero) {
        startForeground(ID, notification());
        Montre.de(this).serviceDemarre(this);
        return START_NOT_STICKY;
    }

    private Notification notification() {
        NotificationChannel c = new NotificationChannel(CANAL, getString(R.string.canal_montre), NotificationManager.IMPORTANCE_LOW);
        c.setShowBadge(false);
        c.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
        getSystemService(NotificationManager.class).createNotificationChannel(c);
        return new Notification.Builder(this, CANAL)
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(getColor(R.color.accent))
                .setContentTitle(getString(R.string.montre_titre))
                .setContentText(getString(R.string.montre_texte))
                .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, LauncherActivity.class), PendingIntent.FLAG_IMMUTABLE))
                .setVisibility(Notification.VISIBILITY_SECRET)
                .setOngoing(true)
                .build();
    }

    void finir() {
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent racine) {
        Montre.de(this).appFermee();
    }

    @Override
    public void onDestroy() {
        Montre.de(this).serviceArrete();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
