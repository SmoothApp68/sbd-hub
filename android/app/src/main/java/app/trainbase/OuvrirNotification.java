package app.trainbase;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Le toucher d'une notification venue de Google. L'app déjà ouverte change d'écran ELLE-MÊME : la recharger couperait la montre et le repos en cours.
 * Sinon elle s'ouvre à la bonne adresse, comme par un raccourci. Sans écran à elle. Une autre app peut l'appeler : l'adresse reste dans la nôtre.
 */
public class OuvrirNotification extends Activity {
    static final String ACTION = "app.trainbase.OUVRIR";   // `click_action` de functions/api/push.js (testé)
    static final String ADRESSE = "ouvre";
    private static final int LONGUEUR_MAX = 200;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        if (etat == null) {
            String adresse = sure(getIntent().getStringExtra(ADRESSE));
            if (Notifs.de(this).ouvrir(adresse)) {
                startActivity(LauncherActivity.icone(this));
            } else {
                String site = getString(R.string.launch_url);
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(site.substring(0, site.length() - 1) + adresse), this, LauncherActivity.class)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
        }
        finish();
    }

    /** Un chemin de l'app, sinon l'accueil : la même règle que le service worker (`lireLaNotification`). */
    static String sure(String adresse) {
        return adresse != null && adresse.length() <= LONGUEUR_MAX && adresse.matches("/(?![/\\\\])\\S*") ? adresse : "/";
    }
}
