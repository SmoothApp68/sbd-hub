package app.trainbase;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Déconnexion sans réseau : le jeton de l'ancien compte est effacé chez Google dès que le réseau revient, app fermée comprise. */
public class NotifsTravail extends JobService {
    private static final int OUBLI = 7503;   // 7501 et 7502 : WidgetTravail

    static void programmer(Context c) {
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(OUBLI, new ComponentName(c, NotifsTravail.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
    }

    @Override
    public boolean onStartJob(JobParameters parametres) {
        Notifs notifs = Notifs.de(this);
        notifs.finirLOubli(() -> jobFinished(parametres, notifs.aOublier()));   // raté : Android le relance plus tard
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters parametres) {
        return true;
    }
}
