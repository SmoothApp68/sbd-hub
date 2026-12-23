package app.trainbase;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Ce que le widget garde : son lien et la dernière réponse. Dans le dossier privé de l'app (chiffré par Android, fermé aux autres apps),
 * jamais dans une sauvegarde (`allowBackup="false"`), jamais dans un journal.
 */
final class StockWidget {
    private final SharedPreferences p;

    StockWidget(Context contexte) {
        p = contexte.getApplicationContext().getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    String jeton() { return p.getString("jeton", null); }

    String json() { return p.getString("json", null); }

    long luLe() { return p.getLong("lu_le", 0); }

    boolean retire() { return p.getBoolean("retire", false); }

    boolean enPanne() { return p.getBoolean("panne", false); }

    void relier(String jeton) { p.edit().clear().putString("jeton", jeton).apply(); }

    /** Le lien ne marche plus : rien de l'ancien aperçu ne reste. */
    void oublier() { p.edit().clear().putBoolean("retire", true).apply(); }

    void lu(String json, long quand) { p.edit().putString("json", json).putLong("lu_le", quand).putBoolean("panne", false).apply(); }

    void panne() { p.edit().putBoolean("panne", true).apply(); }
}
