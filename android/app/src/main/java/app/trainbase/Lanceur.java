package app.trainbase;

import android.app.Activity;
import android.content.Intent;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata;
import com.google.androidbrowserhelper.trusted.SharedPreferencesTokenStore;
import com.google.androidbrowserhelper.trusted.TwaLauncher;
import com.google.androidbrowserhelper.trusted.splashscreens.SplashScreenStrategy;

/**
 * Le lanceur de la bibliothèque, tel quel, qui confie en plus sa session à {@link Canal}. La bibliothèque ne la donne qu'à l'écran de
 * démarrage (« la page est prête à s'ouvrir ») : c'est là qu'on la prend, sans rien refaire du lancement.
 */
final class Lanceur extends TwaLauncher {
    private final Activity ecran;

    Lanceur(Activity ecran, LauncherActivityMetadata reglages) {
        super(ecran, reglages.launchingBrowser, Canal.de(ecran).numero(neuve(ecran)),
                new SharedPreferencesTokenStore(ecran), reglages.launchingBrowserToken);
        this.ecran = ecran;
    }

    /** Rien en dessous : Chrome ouvrira un écran neuf. Sinon il reprend celui qui porte le même numéro de conversation. */
    private static boolean neuve(Activity ecran) {
        return ecran.isTaskRoot() || (ecran.getIntent().getFlags() & Intent.FLAG_ACTIVITY_CLEAR_TASK) != 0;
    }

    @Override
    public void launch(TrustedWebActivityIntentBuilder page, CustomTabsCallback ecoute, @Nullable SplashScreenStrategy accueil,
                       @Nullable Runnable suite, @Nullable FallbackStrategy secours) {
        Canal.de(ecran).auLancement();
        super.launch(page, ecoute, new SplashScreenStrategy() {
            @Override
            public void onTwaLaunchInitiated(String paquet, TrustedWebActivityIntentBuilder p) {
                if (accueil != null) accueil.onTwaLaunchInitiated(paquet, p);
            }

            @Override
            public void configureTwaBuilder(TrustedWebActivityIntentBuilder p, @NonNull CustomTabsSession session, Runnable prete) {
                Canal.de(ecran).adopter(session, getProviderPackage());
                if (accueil != null) accueil.configureTwaBuilder(p, session, prete);
                else prete.run();
            }
        }, suite, secours);
    }
}
