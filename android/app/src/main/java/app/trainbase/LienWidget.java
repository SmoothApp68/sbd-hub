package app.trainbase;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

/**
 * « Mettre sur l'écran d'accueil » dans l'app : reçoit le lien du widget (`intent://widget?j=…;package=app.trainbase`, v2/js/widget.js),
 * le range, puis demande à Android de poser le widget s'il n'y en a pas encore. Sans écran à elle.
 */
public class LienWidget extends Activity {
    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        Uri adresse = getIntent().getData();
        String jeton = adresse != null && adresse.isHierarchical() ? adresse.getQueryParameter("j") : null;
        String deja = new StockWidget(this).jeton();
        if (jeton == null || !jeton.matches("[A-Za-z0-9_-]{43}")) finish();
        else if (deja == null || deja.equals(jeton)) relier(jeton);
        else new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    // N'importe quelle page web peut ouvrir ce lien : un widget déjà relié ne change pas sans le dire.
                    .setMessage(R.string.widget_remplacer)
                    .setPositiveButton(R.string.widget_remplacer_oui, (d, b) -> relier(jeton))
                    .setNegativeButton(android.R.string.cancel, (d, b) -> finish())
                    .setOnCancelListener(d -> finish())
                    .show();
    }

    private void relier(String jeton) {
        new StockWidget(this).relier(jeton);
        WidgetTravail.maintenant(this);
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        ComponentName nous = new ComponentName(this, WidgetSeance.class);
        if (m.getAppWidgetIds(nous).length > 0) dire(R.string.widget_relie);
        else if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !m.isRequestPinAppWidgetSupported() || !m.requestPinAppWidget(nous, null, null)) dire(R.string.widget_a_poser);
        finish();
    }

    private void dire(int texte) {
        Toast.makeText(this, texte, Toast.LENGTH_LONG).show();
    }
}
