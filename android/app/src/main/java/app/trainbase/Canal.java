package app.trainbase;

import android.annotation.SuppressLint;
import android.content.ComponentCallbacks;
import android.content.ComponentName;
import android.content.Context;
import android.content.res.Configuration;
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

import java.util.Random;

/**
 * La conversation entre la page et l'app (postMessage d'une Trusted Web Activity, Chrome 115 et plus) : la montre ({@link Montre}), le repos et la
 * série à faire ({@link Repos}), l'adresse où Google joint l'app ({@link Notifs}). Le reste passe par des notifications ou des adresses.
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

    private static final long[] REPRISES_MS = {1_500L, 6_000L};   // Chrome met un moment à refaire son écran ; la seconde fois, pour un téléphone lent

    private final Context contexte;
    private final Uri origine;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private CustomTabsServiceConnection liaison;
    private CustomTabsSession session;
    private boolean chargee;
    private boolean ouvert;
    private boolean lancee;
    private boolean dejaOuverte;
    private int numero;
    private final Runnable verifier = this::rouvrirSiMorte;

    private Canal(Context contexte) {
        this.contexte = contexte;
        contexte.registerComponentCallbacks(new Reglages());
        Uri site = Uri.parse(contexte.getString(R.string.launch_url));
        origine = new Uri.Builder().scheme(site.getScheme()).encodedAuthority(site.getEncodedAuthority()).build();
    }

    // ── La session ──

    /**
     * La page a été ouverte par CE processus, son navigateur vit encore, et la conversation, si elle s'est ouverte une fois, répond toujours. Vrai
     * aussi sans conversation possible (un navigateur qui n'en a pas) : le relancer à chaque toucher de l'icône ne lui donnerait rien.
     */
    boolean lancee() {
        return lancee && (!dejaOuverte || dire("{}"));
    }

    void auLancement() {
        lancee = true;
        dejaOuverte = false;
    }

    /**
     * Le numéro de la conversation : un par écran de Chrome. Le numéro de la tâche, que prend la bibliothèque, resservait après une coupure : en se
     * fermant, l'ancien écran emportait la conversation du neuf (vu sur émulateur 14 et 16 le 01/01/2027).
     */
    int numero(boolean ecranNeuf) {
        if (ecranNeuf || numero == 0) numero = 1 + new Random().nextInt(Integer.MAX_VALUE - 1);
        return numero;
    }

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
                lancee = false;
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
        // À chaque page chargée : un rechargement a emporté l'ancienne conversation.
        if (evenement == NAVIGATION_FINISHED) fil.post(() -> {
            chargee = true;
            ouvert = false;
            demander();
        });
        if (evenement == TAB_SHOWN) fil.post(verifier);
    }

    private void demander() {
        if (session == null || !chargee || ouvert) return;
        Log.i(TAG, "Conversation demandée : " + session.requestPostMessageChannel(origine, origine, new Bundle()));
    }

    /**
     * Quand le téléphone passe du clair au sombre (ou change la taille du texte), Chrome refait son écran : la page reste, la conversation meurt, et
     * personne ne le dit (vu sur émulateur Android 15 et 16, 25/12/2026). Un message vide, que la page ignore, dit si elle vit ; sinon on la redemande.
     */
    private void rouvrirSiMorte() {
        if (session == null || !chargee) return;
        if (ouvert && session.postMessage("{}", null) == CustomTabsService.RESULT_SUCCESS) return;
        ouvert = false;
        demander();
    }

    private final class Reglages implements ComponentCallbacks {
        @Override
        public void onConfigurationChanged(@NonNull Configuration nouvelle) {
            fil.removeCallbacks(verifier);
            for (long attente : REPRISES_MS) fil.postDelayed(verifier, attente);
        }

        @Override
        public void onLowMemory() {
        }
    }

    @Override
    public void onMessageChannelReady(@Nullable Bundle extras) {
        fil.post(() -> {
            ouvert = true;
            dejaOuverte = true;
            Log.i(TAG, "Conversation ouverte");
            fil.postDelayed(() -> Notifs.de(contexte).pagePrete(), 3000);
            Montre.de(contexte).pagePrete();
            Repos.de(contexte).pagePrete();
            Notifs.de(contexte).pagePrete();
        });
    }

    @Override
    public void onPostMessage(@NonNull String message, @Nullable Bundle extras) {
        Log.i(TAG, "reçu " + message.substring(0, Math.min(40, message.length())));
        fil.post(() -> {
            try {
                JSONObject m = new JSONObject(message);
                if (m.has("repos")) Repos.de(contexte).recevoir(m);
                else if (m.has("notifs")) Notifs.de(contexte).recevoir(m);
                else Montre.de(contexte).recevoir(m);
            } catch (JSONException e) {
                Log.w(TAG, "Message illisible", e);
            }
        });
    }

    /** Sans page à l'écoute, rien ne part et rien n'est perdu : la page redemande ce qui lui manque. Rend si le message est parti. */
    boolean dire(String message) {
        int r = session == null ? -99 : session.postMessage(message, null);
        Log.i(TAG, "dire ouvert=" + ouvert + " -> " + r + " " + message.substring(0, Math.min(28, message.length())));
        return session != null && ouvert && r == CustomTabsService.RESULT_SUCCESS;
    }
}
