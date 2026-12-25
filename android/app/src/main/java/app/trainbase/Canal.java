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
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsService;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;

import com.google.androidbrowserhelper.trusted.QualityEnforcer;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * La conversation entre la page et l'app (postMessage d'une Trusted Web Activity, Chrome 115 et plus) : la montre ({@link Montre}), le repos et la
 * série à faire ({@link Repos}). Le reste passe par des notifications ou des adresses.
 *
 * La session est ouverte par {@link Lanceur}, puis gardée ici et non par l'écran d'ouverture : il se ferme aussitôt, la conversation reste.
 * Seule l'adresse de l'app est acceptée de l'autre côté : Chrome vérifie le lien entre le site et l'app (assetlinks.json, use_as_origin).
 */
final class Canal extends QualityEnforcer {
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
    private boolean chargee;
    private boolean ouvert;

    private Canal(Context contexte) {
        this.contexte = contexte;
        Uri site = Uri.parse(contexte.getString(R.string.launch_url));
        origine = new Uri.Builder().scheme(site.getScheme()).encodedAuthority(site.getEncodedAuthority()).build();
    }

    // ── La session ──

    /** Le lanceur, avec la session qu'il vient d'ouvrir. Ce lien-ci garde le navigateur joignable une fois l'écran d'ouverture fermé. */
    void adopter(CustomTabsSession laSienne, String paquet) {
        relacher();
        session = laSienne;
        liaison = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(@NonNull ComponentName nom, @NonNull CustomTabsClient client) {
                if (liaison != this) return;
                // La session est déjà là, mais Chrome refuse toute conversation tant qu'on ne l'a pas préchauffé (`warmup`), et le
                // lanceur ne le fait que pour les très vieux Chrome. La page a pu se charger avant : on redemande.
                client.warmup(0);
                demander();
            }

            @Override
            public void onServiceDisconnected(ComponentName nom) {
                if (liaison != this) return;
                session = null;
                ouvert = false;
            }
        };
        if (!CustomTabsClient.bindCustomTabsServicePreservePriority(contexte, paquet, liaison)) liaison = null;
    }

    private void relacher() {
        if (liaison != null) {
            try {
                contexte.unbindService(liaison);
            } catch (IllegalArgumentException e) {
                Log.w(TAG, "Navigateur déjà détaché", e);
            }
        }
        liaison = null;
        session = null;
        chargee = false;
        ouvert = false;
    }

    // ── La conversation ──

    @Override
    public void onNavigationEvent(int evenement, @Nullable Bundle extras) {
        super.onNavigationEvent(evenement, extras);
        // La page est de nouveau à l'écran. Chrome refait son écran quand le téléphone passe du clair au sombre, et la conversation meurt sans que
        // personne le dise : on parle, et si rien ne passe, on la redemande.
        if (evenement == TAB_SHOWN) fil.post(() -> {
            Log.i(TAG, "Page à l'écran, conversation " + ouvert);
            if (!ouvert || session == null) return;
            int passe = session.postMessage("{}", null);
            Log.i(TAG, "Essai : " + passe);
            if (passe == CustomTabsService.RESULT_SUCCESS) return;
            ouvert = false;
            demander();
        });
        else Log.i(TAG, "Événement " + evenement);
        // À chaque page chargée : un rechargement a emporté l'ancienne conversation.
        if (evenement == NAVIGATION_FINISHED) fil.post(() -> {
            chargee = true;
            ouvert = false;
            demander();
        });
    }

    private void demander() {
        if (session == null || !chargee || ouvert) return;
        Log.i(TAG, "Conversation demandée : " + session.requestPostMessageChannel(origine, origine, new Bundle()));
    }

    @Override
    public void onMessageChannelReady(@Nullable Bundle extras) {
        fil.post(() -> {
            ouvert = true;
            Log.i(TAG, "Conversation ouverte");
            Montre.de(contexte).pagePrete();
            Repos.de(contexte).pagePrete();
        });
    }

    @Override
    public void onPostMessage(@NonNull String message, @Nullable Bundle extras) {
        fil.post(() -> {
            try {
                JSONObject m = new JSONObject(message);
                if (m.has("repos")) Repos.de(contexte).recevoir(m);
                else Montre.de(contexte).recevoir(m);
            } catch (JSONException e) {
                Log.w(TAG, "Message illisible", e);
            }
        });
    }

    /** Sans page à l'écoute, rien ne part et rien n'est perdu : la page redemande ce qui lui manque. */
    void dire(String message) {
        if (session != null && ouvert) session.postMessage(message, null);
    }
}
