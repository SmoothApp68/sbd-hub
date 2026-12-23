package app.trainbase;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Ce que le widget montre UN JOUR donné, lu dans l'aperçu que l'app a écrit (v2/js/widget.js). Il ne calcule aucune charge et n'écrit
 * aucune consigne : il choisit la séance du jour dans la liste reçue et range les jours de la semaine. Pur : le jour est passé.
 */
final class Apercu {
    enum Jour {FAIT, AUJOURDHUI, PREVU, REPOS}

    /** Les noms de jours de l'aperçu, dans l'ordre (THModele.JOURS_DEPUIS_LUNDI). */
    static final String[] JOURS = {"lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"};

    static final class Exercice {
        final String nom;
        final String resume;

        Exercice(String nom, String resume) {
            this.nom = nom;
            this.resume = resume;
        }
    }

    final String routine;       // null : aucune séance à proposer
    final String nom;           // le premier exercice
    final String slug;
    final String equipement;
    final String charge;        // « 135 kg × 4 », ou null
    final String series;        // « 4 séries »
    final int nbExercices;
    final List<Exercice> exercices;
    final Jour[] semaine = new Jour[7];
    final int aujourdhui;       // 0 = lundi
    final int faites;           // les jours faits de CETTE semaine
    final boolean prevueAujourdhui;

    private Apercu(JSONObject tout, Calendar jour) {
        String date = date(jour);
        JSONObject s = tout;
        JSONArray suite = tout.optJSONArray("suite");
        for (int i = 0; suite != null && i < suite.length(); i++) {   // rangée par date : la dernière déjà commencée
            JSONObject x = suite.optJSONObject(i);
            if (x != null && texte(x, "le") != null && x.optString("le").compareTo(date) <= 0) s = x;
        }
        JSONObject premier = s.optJSONObject("premier");
        routine = premier == null ? null : texte(s, "routine");
        nom = premier == null ? null : texte(premier, "nom");
        slug = premier == null ? null : texte(premier, "slug");
        equipement = premier == null ? null : texte(premier, "equipement");
        charge = premier == null ? null : texte(premier, "dit");
        series = premier == null ? null : texte(premier, "seriesDites");
        List<Exercice> liste = new ArrayList<>();
        JSONArray exos = s.optJSONArray("exercices");
        for (int i = 0; exos != null && i < exos.length(); i++) {
            JSONObject x = exos.optJSONObject(i);
            if (x != null && texte(x, "nom") != null) liste.add(new Exercice(texte(x, "nom"), texte(x, "resume")));
        }
        exercices = Collections.unmodifiableList(liste);
        nbExercices = Math.max(s.optInt("nbExercices"), liste.size());

        JSONObject sem = tout.optJSONObject("semaine");
        Set<String> faits = ensemble(sem, "faits");
        Set<String> prevus = ensemble(sem, "prevus");
        aujourdhui = (jour.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        Calendar c = (Calendar) jour.clone();
        c.add(Calendar.DAY_OF_MONTH, -aujourdhui);
        int n = 0;
        for (int i = 0; i < 7; i++) {
            if (faits.contains(date(c))) {
                semaine[i] = Jour.FAIT;
                n++;
            } else if (i == aujourdhui) semaine[i] = Jour.AUJOURDHUI;
            else semaine[i] = prevus.contains(JOURS[i]) ? Jour.PREVU : Jour.REPOS;
            c.add(Calendar.DAY_OF_MONTH, 1);
        }
        faites = n;
        prevueAujourdhui = semaine[aujourdhui] == Jour.AUJOURDHUI && prevus.contains(JOURS[aujourdhui]);
    }

    /** null : ce n'est pas un aperçu lisible. */
    static Apercu lire(String json, Calendar jour) {
        if (json == null) return null;
        try {
            JSONObject tout = new JSONObject(json);
            return tout.optJSONObject("semaine") == null ? null : new Apercu(tout, jour);
        } catch (JSONException e) {
            return null;
        }
    }

    private static String date(Calendar c) {
        return String.format(Locale.ROOT, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static String texte(JSONObject o, String cle) {
        String t = o.isNull(cle) ? "" : o.optString(cle, "");
        return t.isEmpty() ? null : t;
    }

    private static Set<String> ensemble(JSONObject o, String cle) {
        Set<String> s = new HashSet<>();
        JSONArray a = o == null ? null : o.optJSONArray(cle);
        for (int i = 0; a != null && i < a.length(); i++) s.add(a.optString(i));
        return s;
    }
}
