package app.trainbase;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Les trois boutons de la notification de repos, et l'alerte de fin balayée (récepteur interne, jamais exporté). */
public class ReposActions extends BroadcastReceiver {
    @Override
    public void onReceive(Context contexte, Intent intent) {
        Repos.de(contexte).geste(intent.getAction());
    }
}
