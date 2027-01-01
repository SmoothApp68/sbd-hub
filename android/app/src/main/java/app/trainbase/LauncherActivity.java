package app.trainbase;

import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

import androidx.browser.customtabs.CustomTabsCallback;

import com.google.androidbrowserhelper.trusted.TwaLauncher;

/**
 * Le point d'entrée de l'app. Son NOM est à nous : Android le retient dans les raccourcis de l'écran d'accueil, le changer plus tard les casserait.
 *
 * Il ajoute à l'adresse ouverte ce que CETTE enveloppe sait faire (`enveloppe=8` : 2 = le repos sur l'écran verrouillé, 3 = le widget en plus,
 * 4 = la série à faire et le partage d'un fichier, 5 = la montre, 6 = le repos par la conversation directe,
 * 7 = la carte « L'affiche », qui lit la série et le début du repos à part, 8 = les notifications reçues directement de Google ; le même chiffre dans `share_target`, strings.xml). Le site l'ignore
 * partout ailleurs : une ancienne version, un navigateur ou un iPhone gardent leur minuteur (v2/js/repos-natif.js).
 */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    static final String ENVELOPPE = "8";

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        WidgetSeance.reveiller(this);
    }

    /**
     * L'icône touchée alors que l'app est déjà là (`launchMode="singleTask"` : Android passe ici à chaque fois). La conversation tient toujours : on
     * s'efface, la page reste telle quelle. Android a coupé l'app ou Chrome entre-temps : il rendrait la page SANS conversation (ni montre, ni repos,
     * ni réglage des notifications, vu sur émulateur 14 et 16 le 01/01/2027) ; on repart d'une tâche neuve.
     */
    @Override
    protected boolean shouldLaunchImmediately() {
        if (isTaskRoot() || !Intent.ACTION_MAIN.equals(getIntent().getAction())) return true;
        String v = android.provider.Settings.Global.getString(getContentResolver(), "essai_voie");
        android.util.Log.i("VOIE", v + " lancee=" + Canal.de(this).lancee() + " tache=" + getTaskId());
        if (Canal.de(this).lancee()) { finish(); return false; }
        if ("D".equals(v)) return true;
        if ("C".equals(v)) { android.content.Context c = getApplicationContext(); finishAndRemoveTask(); c.startActivity(icone(c)); return false; }
        startActivity(icone(this).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK));
        if (!"B".equals(v)) finish();
        return false;
    }

    // La conversation avec la page (la montre) : `Lanceur` donne la session à `Canal`, qui la garde. Cet écran-ci se ferme dès que Chrome
    // est lancé : rien de la conversation ne se relâche à sa fermeture.
    @Override
    protected TwaLauncher createTwaLauncher() {
        return new Lanceur(this, getMetadata());
    }

    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        return Canal.de(this);
    }

    @Override
    protected Uri getUrlForIntent(Intent intent) {
        // Ici aussi : la bibliothèque compare les deux adresses, elles doivent rester égales.
        return annoncer(super.getUrlForIntent(intent));
    }

    @Override
    protected Uri getLaunchingUrl() {
        return annoncer(super.getLaunchingUrl());
    }

    /** Toucher une carte ramène l'app telle qu'elle est : la même intention que l'icône, Android ne relance rien si elle est ouverte. */
    static PendingIntent revenir(Context contexte) {
        return PendingIntent.getActivity(contexte, 0, icone(contexte), PendingIntent.FLAG_IMMUTABLE);
    }

    static Intent icone(Context contexte) {
        return Intent.makeMainActivity(new ComponentName(contexte, LauncherActivity.class))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
    }

    private static Uri annoncer(Uri adresse) {
        if (adresse == null || !"https".equalsIgnoreCase(adresse.getScheme()) || adresse.getQueryParameter("enveloppe") != null) return adresse;
        return adresse.buildUpon().appendQueryParameter("enveloppe", ENVELOPPE).build();
    }
}
