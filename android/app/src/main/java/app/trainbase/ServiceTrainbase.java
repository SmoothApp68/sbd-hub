package app.trainbase;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationManager;

import com.google.androidbrowserhelper.trusted.DelegationService;

/**
 * Les notifications du site passent par ici (Chrome les confie à l'app). Toutes suivent leur chemin ordinaire, sauf le repos, que l'app
 * remplace par un vrai minuteur Android, et la série à faire ({@link Repos}). La bibliothèque vérifie que l'appelant est bien le navigateur de l'app.
 */
public class ServiceTrainbase extends DelegationService {

    @SuppressLint("MissingPermission")   // vérifiée par areNotificationsEnabled
    @Override
    public boolean onNotifyNotificationWithChannel(String etiquette, int id, Notification notification, String canal) {
        boolean serie = Repos.estUneSerie(etiquette);
        if (!serie && !Repos.estUnRepos(etiquette)) return super.onNotifyNotificationWithChannel(etiquette, id, notification, canal);
        if (!getSystemService(NotificationManager.class).areNotificationsEnabled()) return false;
        if (serie) Repos.de(this).poserLaSerie(notification);
        else Repos.de(this).poser(etiquette, notification);
        return true;
    }

    @Override
    public void onCancelNotification(String etiquette, int id) {
        if (Repos.estUneSerie(etiquette)) Repos.de(this).retirerLaSerie();
        else if (Repos.estUnRepos(etiquette)) Repos.de(this).retirer(etiquette);
        else super.onCancelNotification(etiquette, id);
    }
}
