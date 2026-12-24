package app.trainbase;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;

/**
 * « Autoriser les notifications ? », puis, si la personne l'a demandé et que la question ne se pose plus, les réglages d'Android. Sans écran à elle.
 *
 * Ouverte par la page, sur un toucher (`intent://repos`, v2/js/repos-natif.js), comme {@link PermissionMontre}. Une autre page web qui l'appelle
 * ne trouve aucune demande en attente, et rien ne se montre.
 */
public class PermissionRepos extends Activity {
    @SuppressLint("InlinedApi")   // demandée seulement à partir d'Android 13 (`peutDemander`)
    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        Repos repos = Repos.de(this);
        if (etat != null) return;
        if (!repos.attend()) finish();
        else if (repos.peutDemander()) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        else {
            Intent reglages = repos.reglages();
            if (reglages != null && !ouvrir(reglages)) ouvrir(repos.fiche());
            conclure();
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] reponses) {
        if (reponses.length > 0) Repos.de(this).questionPosee();   // vide : interrompue, elle se reposera
        conclure();
    }

    /** Un téléphone peut ne pas avoir l'écran demandé : l'app ne se ferme pas en plein repos pour cela. */
    private boolean ouvrir(Intent ecran) {
        try {
            startActivity(ecran);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            Log.w("Repos", "Écran de réglages absent", e);
            return false;
        }
    }

    private void conclure() {
        Repos.de(this).repondu();
        finish();
    }
}
