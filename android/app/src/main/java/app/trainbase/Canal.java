package app.trainbase;

import android.annotation.SuppressLint;
import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;

import com.google.androidbrowserhelper.trusted.QualityEnforcer;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

/**
 * La conversation entre la page et l'app (postMessage d'une Trusted Web Activity, Chrome 115 et plus). Elle ne sert qu'à la montre
 * ({@link Montre}) : tout le reste passe par des notifications ou des adresses.
 *
 * La session appartient à l'app et non à l'écran d'ouverture : Android peut détruire celui-ci pendant une séance, la conversation reste.
 * Seule l'adresse de l'app est acceptée de l'autre côté : Chrome vérifie le lien entre le site et l'app (assetlinks.json, use_as_origin).
 */
final class Canal extends QualityEnforcer implements TwaLauncher.SessionProvider {
    private static final String TAG = "Canal";

    @SuppressLint("StaticFieldLeak")   // le contexte de l'application, qui vit autant que lui
    private static Canal seul;

    static synchronized Canal de(Context contexte) {
        if (seul == null) seul = new Canal(contexte.getApplicationContext());
        return seul;
    }

    private final Context contexte;
    private final Uri origine;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private CustomTabsServiceConnection liaison;
    private CustomTabsSession session;
    private String navigateur;
    private int numero;
    private boolean ouvert;

    private Canal(Context contexte) {
        this.contexte = contexte;
        Uri site = Uri.parse(contexte.getString(R.string.launch_url));
        origine = new Uri.Builder().scheme(site.getScheme()).encodedAuthority(site.getEncodedAuthority()).build();
    }

    // ── La session ──

    @Override
    public void acquireSession(@NonNull String paquet, int id, @NonNull Uri adresse, @Nullable CustomTabsCallback ecoute, @NonNull TwaLauncher.SessionProvider.Callback suite) {
        if (session != null && paquet.equals(navigateur) && id == numero) {
            suite.onSessionCreated(session);
            return;
        }
        relacher();
        navigateur = paquet;
        numero = id;
        liaison = new CustomTabsServiceConnection() {
            private boolean repondu;

            @Override
            public void onCustomTabsServiceConnected(@NonNull ComponentName nom, @NonNull CustomTabsClient client) {
                if (liaison != this) return;
                client.warmup(0);
                session = client.newSession(Canal.this, numero);
                if (repondu) return;
                repondu = true;
                if (session == null) suite.onSessionCreationFailed();
                else suite.onSessionCreated(session);
            }

            @Override
            public void onServiceDisconnected(ComponentName nom) {
                if (liaison != this) return;
                session = null;
                ouvert = false;
            }
        };
        if (!CustomTabsClient.bindCustomTabsServicePreservePriority(contexte, paquet, liaison)) {
            relacher();
            suite.onSessionCreationFailed();
        }
    }

    void relacher() {
        if (liaison != null) {
            try {
                contexte.unbindService(liaison);
            } catch (IllegalArgumentException e) {
                Log.w(TAG, "Navigateur déjà détaché", e);
            }
        }
        liaison = null;
        session = null;
        ouvert = false;
    }

    // ── La conversation ──

    @Override
    public void onNavigationEvent(int evenement, @Nullable Bundle extras) {
        super.onNavigationEvent(evenement, extras);
        // À chaque page chargée : un rechargement a emporté l'ancienne conversation.
        if (evenement == NAVIGATION_FINISHED) fil.post(() -> {
            ouvert = false;
            if (session != null) session.requestPostMessageChannel(origine, origine, Bundle.EMPTY);
        });
    }

    @Override
    public void onMessageChannelReady(@Nullable Bundle extras) {
        fil.post(() -> {
            ouvert = true;
            Montre.de(contexte).pagePrete();
        });
    }

    @Override
    public void onPostMessage(@NonNull String message, @Nullable Bundle extras) {
        fil.post(() -> Montre.de(contexte).recevoir(message));
    }

    /** Sans page à l'écoute, rien ne part et rien n'est perdu : la page redemande ce qui lui manque. */
    void dire(String message) {
        if (session != null && ouvert) session.postMessage(message, null);
    }
}
