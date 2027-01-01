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
        if (etat == null && pagePerdue()) {
            // Sans NEW_TASK, la bibliothèque se relance elle-même (`restartInNewTask`), dans la tâche qu'on lui fait vider. Elle ferme aussitôt un
            // second écran d'ouverture SANS adresse, tant que le premier n'est pas détruit : l'icône reçoit donc la sienne, celle de l'accueil.
            Intent ouverture = getIntent();
            ouverture.setFlags(ouverture.getFlags() & ~Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            if (Intent.ACTION_MAIN.equals(ouverture.getAction())) ouverture.setAction(Intent.ACTION_VIEW).setData(Uri.parse(getString(R.string.launch_url)));
        }
        super.onCreate(etat);
        WidgetSeance.reveiller(this);
    }

    /**
     * Une page est là, mais Android a coupé l'app ou Chrome depuis : Chrome la garderait SANS conversation (ni montre, ni repos, ni réglage des
     * notifications), même en y ouvrant une autre adresse. On vide la tâche et on l'ouvre à neuf (vu sur émulateur 14 et 16 le 01/01/2027).
     */
    private boolean pagePerdue() {
        return !isTaskRoot() && !Canal.de(this).lancee() && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_CLEAR_TASK) == 0;
    }

    /**
     * L'icône touchée alors que l'app est déjà là (`launchMode="singleTask"` : Android passe ici à chaque fois) et que la conversation tient : on
     * s'efface, la page reste telle quelle.
     */
    @Override
    protected boolean shouldLaunchImmediately() {
        if (isTaskRoot() || !Intent.ACTION_MAIN.equals(getIntent().getAction()) || !Canal.de(this).lancee()) return true;
        finish();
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
