package app.trainbase;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Le point d'entrée de l'app. Son NOM est à nous : Android le retient dans les raccourcis de l'écran d'accueil, le changer plus tard les casserait.
 *
 * Il ajoute à l'adresse ouverte ce que CETTE enveloppe sait faire (`enveloppe=3` : 2 = le repos sur l'écran verrouillé, 3 = le widget en plus). Le site l'ignore
 * partout ailleurs : une ancienne version, un navigateur ou un iPhone gardent leur minuteur (v2/js/repos-natif.js).
 */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    static final String ENVELOPPE = "3";

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        WidgetSeance.reveiller(this);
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

    private static Uri annoncer(Uri adresse) {
        if (adresse == null || !"https".equalsIgnoreCase(adresse.getScheme()) || adresse.getQueryParameter("enveloppe") != null) return adresse;
        return adresse.buildUpon().appendQueryParameter("enveloppe", ENVELOPPE).build();
    }
}
