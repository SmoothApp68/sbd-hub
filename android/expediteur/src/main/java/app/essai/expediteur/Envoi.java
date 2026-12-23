package app.essai.expediteur;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

public class Envoi extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        String type = getIntent().getStringExtra("type");
        Uri u = Uri.parse("content://app.essai.expediteur.fichiers/" + getIntent().getStringExtra("fichier") + "/workouts.csv?t=" + Uri.encode(type));
        Intent i = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u)
            .setClassName("app.trainbase", "app.trainbase.LauncherActivity").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", u));
        startActivity(i);
    }
}
