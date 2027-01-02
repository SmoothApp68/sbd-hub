package app.essai.expediteur;
import android.app.Activity; import android.content.Intent; import android.net.Uri; import android.os.Bundle;
/** Une autre app qui partage un export Hevy : une autre identité, et un fichier que seule l'autorisation du partage ouvre. */
public class Envoi extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Uri u = Uri.parse("content://app.essai.expediteur.fichier/workouts.csv");
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/csv").setClassName("app.trainbase", "app.trainbase.LauncherActivity")
                .putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(android.content.ClipData.newRawUri("", u));
        startActivity(i); finish();
    }
}
