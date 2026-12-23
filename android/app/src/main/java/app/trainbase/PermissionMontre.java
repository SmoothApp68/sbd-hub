package app.trainbase;

import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;

/**
 * La question d'Android avant de chercher la montre : la permission, puis « Allumer le Bluetooth ? » s'il est éteint. Sans écran à elle.
 *
 * Ouverte par la page, sur un toucher (`intent://montre`, v2/js/montre-native.js) : une app sans écran ouvert n'a pas le droit de l'ouvrir
 * elle-même. Une autre page web qui l'appelle ne trouve aucune séance en attente, et rien ne se montre.
 */
public class PermissionMontre extends Activity {
    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || (etat == null && !Montre.de(this).attend())) finish();
        else if (etat == null) requestPermissions(Montre.permissions(), 1);   // déjà accordée : Android répond aussitôt, sans rien montrer
    }

    @Override
    @SuppressWarnings({"deprecation", "MissingPermission"})   // l'activité d'une app sans AppCompat ; la permission vient d'être accordée
    public void onRequestPermissionsResult(int code, String[] permissions, int[] reponses) {
        BluetoothAdapter a = getSystemService(BluetoothManager.class).getAdapter();
        boolean oui = reponses.length > 0;
        for (int r : reponses) oui &= r == android.content.pm.PackageManager.PERMISSION_GRANTED;
        if (oui && a != null && !a.isEnabled()) startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), 2);
        else conclure();
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int code, int reponse, Intent donnees) {
        super.onActivityResult(code, reponse, donnees);
        conclure();
    }

    private void conclure() {
        Montre.de(this).repondu();
        finish();
    }
}
