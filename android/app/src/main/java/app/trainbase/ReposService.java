package app.trainbase;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/** Ne fait qu'une chose : garder l'app en vie pendant le repos, pour que l'alarme de fin sonne écran éteint. Tout le reste est dans {@link Repos}. */
public class ReposService extends Service {

    @Override
    public int onStartCommand(Intent intent, int drapeaux, int numero) {
        Repos repos = Repos.de(this);
        // Toujours, même si le repos vient d'être arrêté : Android ferme l'app si un service démarré ainsi ne montre pas sa notification.
        startForeground(Repos.ID_DECOMPTE, repos.decompte());
        repos.serviceDemarre(this);
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        Repos.de(this).serviceArrete(this);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
