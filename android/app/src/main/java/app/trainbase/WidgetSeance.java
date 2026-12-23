package app.trainbase;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextPaint;
import android.text.TextUtils;
import android.text.format.DateFormat;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import java.io.File;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Le widget de l'écran d'accueil : la séance qui attend et la semaine. Il dessine `Apercu`, il ne décide rien. */
public class WidgetSeance extends AppWidgetProvider {
    private static final long PANNE_VISIBLE_MS = 60 * 60_000L;   // deux lectures ratées : l'âge se dit
    private static final Pattern NOMBRE = Pattern.compile("^([0-9][0-9\\s\\u00a0\\u202f,]*)(.*)$");

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        WidgetTravail.programmer(c);   // Android oublie les tâches au redémarrage du téléphone, et rappelle ici
        peindre(c);
        WidgetTravail.maintenant(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        m.updateAppWidget(id, dessin(c, options));
    }

    @Override
    public void onDisabled(Context c) {
        WidgetTravail.arreter(c);
    }

    /** À l'ouverture de l'app : un arrêt forcé efface les tâches de l'app, et Android ne rappelle pas toujours le widget ensuite (essai du 23/12, Android 14). */
    static void reveiller(Context c) {
        if (AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, WidgetSeance.class)).length == 0) return;
        WidgetTravail.programmer(c);
        WidgetTravail.maintenant(c);
    }

    static void peindre(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, WidgetSeance.class))) m.updateAppWidget(id, dessin(c, m.getAppWidgetOptions(id)));
    }

    /** Un dessin par taille que l'écran d'accueil peut donner (portrait, paysage) ; avant Android 12, celle du portrait. */
    private static RemoteViews dessin(Context c, Bundle options) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            ArrayList<SizeF> tailles = options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (tailles != null && !tailles.isEmpty()) {
                Map<SizeF, RemoteViews> tous = new HashMap<>();
                for (SizeF t : tailles) tous.put(t, dessin(c, Math.round(t.getWidth()), Math.round(t.getHeight())));
                return new RemoteViews(tous);
            }
        }
        int l = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), h = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        return dessin(c, l > 0 ? l : 110, h > 0 ? h : 110);
    }

    // ── Un dessin, pour une largeur et une hauteur en dp ──

    static RemoteViews dessin(Context c, int largeur, int hauteur) {
        StockWidget stock = new StockWidget(c);
        Apercu a = Apercu.lire(stock.json(), Calendar.getInstance());
        if (a == null) return aRelier(c, stock);
        boolean petit = largeur < 230, grand = !petit && hauteur >= 300;
        RemoteViews v = new RemoteViews(c.getPackageName(), petit ? R.layout.widget_petit : grand ? R.layout.widget_grand : R.layout.widget_large);
        v.setOnClickPendingIntent(android.R.id.background, ouvrir(c, ""));

        if (a.routine == null && a.nom == null) {
            v.setTextViewText(R.id.titre, c.getString(R.string.widget_sans_seance));
            v.setViewVisibility(R.id.heros, View.GONE);
            v.setViewVisibility(R.id.exercice, View.GONE);
            v.setViewVisibility(R.id.image, View.GONE);
        } else {
            v.setTextViewText(R.id.titre, petit ? a.routine : c.getString(R.string.widget_titre,
                    a.prevueAujourdhui ? c.getResources().getStringArray(R.array.jours)[a.aujourdhui] : c.getString(R.string.widget_prochaine), a.routine));
            boolean image = poserImage(c, v, a);
            int place = largeur - 32 - (petit || !image ? 0 : 158);
            String heros = a.charge != null ? a.charge : a.nom;
            v.setImageViewBitmap(R.id.heros, heros(c, heros, place, petit ? 26 : 34));
            v.setContentDescription(R.id.heros, heros);
            v.setTextViewText(R.id.exercice, a.charge == null ? a.series : petit ? a.nom : c.getString(R.string.widget_titre, a.nom, a.series));
        }

        // Ce qui ne tient pas dans la hauteur s'efface, le moins utile d'abord : le bouton double le toucher du widget.
        boolean bouton = hauteur >= (petit ? 150 : 190);
        v.setViewVisibility(R.id.bouton, bouton ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.bouton, c.getString(a.routine == null ? R.string.widget_ouvrir : R.string.widget_demarrer));
        v.setOnClickPendingIntent(R.id.bouton, ouvrir(c, a.routine == null ? "" : "?lancer=demarrer"));
        if (!petit) {
            v.setViewVisibility(R.id.semaine, hauteur >= 145 ? View.VISIBLE : View.GONE);
            semaine(c, v, a);
        }
        if (grand) liste(c, v, a, stock, (hauteur - 290) / 36);
        return v;
    }

    private static void semaine(Context c, RemoteViews v, Apercu a) {
        String[] lettres = c.getResources().getStringArray(R.array.jours_lettres);
        String[] noms = c.getResources().getStringArray(R.array.jours);
        v.removeAllViews(R.id.semaine);
        for (int i = 0; i < 7; i++) {
            RemoteViews j = new RemoteViews(c.getPackageName(), R.layout.widget_jour);
            Apercu.Jour etat = a.semaine[i];
            j.setImageViewResource(R.id.rond, etat == Apercu.Jour.FAIT ? R.drawable.widget_fait : etat == Apercu.Jour.AUJOURDHUI ? R.drawable.widget_aujourdhui
                    : etat == Apercu.Jour.PREVU ? R.drawable.widget_prevu : R.drawable.widget_repos);
            j.setContentDescription(R.id.rond, etat == Apercu.Jour.FAIT ? c.getString(R.string.widget_jour_fait, noms[i]) : noms[i]);
            j.setTextViewText(R.id.lettre, lettres[i]);
            j.setTextColor(R.id.lettre, c.getColor(i == a.aujourdhui ? R.color.widget_texte : R.color.widget_texte2));
            v.addView(R.id.semaine, j);
        }
    }

    private static void liste(Context c, RemoteViews v, Apercu a, StockWidget stock, int place) {
        String fait = stock.enPanne() && System.currentTimeMillis() - stock.luLe() > PANNE_VISIBLE_MS
                ? c.getString(R.string.widget_hors_ligne, DateFormat.getTimeFormat(c).format(new Date(stock.luLe())))
                : a.faites > 0 ? c.getResources().getQuantityString(R.plurals.widget_seances, a.faites, a.faites) : null;
        v.setViewVisibility(R.id.fait, fait == null ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.fait, fait);
        v.removeAllViews(R.id.liste);
        List<Apercu.Exercice> exos = a.exercices;
        int montres = a.nbExercices <= place ? exos.size() : Math.min(exos.size(), Math.max(0, place - 1));
        for (int i = 0; i < montres; i++) v.addView(R.id.liste, ligne(c, exos.get(i).nom, exos.get(i).resume, i == 0));
        int reste = a.nbExercices - montres;
        if (reste > 0 && place > 0) v.addView(R.id.liste, ligne(c, c.getResources().getQuantityString(R.plurals.widget_autres, reste, reste), null, false));
    }

    private static RemoteViews ligne(Context c, String nom, String resume, boolean premier) {
        RemoteViews l = new RemoteViews(c.getPackageName(), R.layout.widget_ligne);
        l.setTextViewText(R.id.nom, nom);
        l.setTextColor(R.id.nom, c.getColor(premier ? R.color.accent : R.color.widget_texte));
        l.setTextViewText(R.id.resume, resume);
        return l;
    }

    private static RemoteViews aRelier(Context c, StockWidget stock) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_relier);
        v.setTextViewText(R.id.titre, c.getString(stock.jeton() != null ? (stock.enPanne() ? R.string.widget_sans_reseau : R.string.widget_lecture)
                : stock.retire() ? R.string.widget_retire : R.string.widget_relier));
        v.setOnClickPendingIntent(android.R.id.background, ouvrir(c, ""));
        return v;
    }

    /** L'image de l'exercice, sinon l'objet de son matériel, sinon rien : le texte prend la place. */
    private static boolean poserImage(Context c, RemoteViews v, Apercu a) {
        File f = WidgetTravail.fichier(c, a.slug);
        Bitmap b = f != null && f.exists() ? BitmapFactory.decodeFile(f.getPath()) : null;
        int objet = b != null ? 0 : objet(a.equipement);
        if (b != null) v.setImageViewBitmap(R.id.image, b);
        else if (objet != 0) v.setImageViewResource(R.id.image, objet);
        v.setViewVisibility(R.id.image, b != null || objet != 0 ? View.VISIBLE : View.GONE);
        return b != null || objet != 0;
    }

    private static int objet(String equipement) {
        if (equipement == null) return 0;
        switch (equipement) {   // les valeurs de `exercises.equipement`
            case "barre": return R.drawable.widget_barre;
            case "haltere": return R.drawable.widget_haltere;
            case "kettlebell": return R.drawable.widget_kettlebell;
            case "disque": return R.drawable.widget_disque;
            default: return 0;
        }
    }

    /** Le grand texte, dans la police de l'app : un widget n'a pas le droit d'utiliser une police à lui, il reçoit donc une image. */
    private static Bitmap heros(Context c, String texte, int largeurDp, int tailleDp) {
        float dp = c.getResources().getDisplayMetrics().density;
        float max = Math.max(40, largeurDp) * dp;
        TextPaint fort = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        fort.setTypeface(Typeface.createFromAsset(c.getAssets(), "archivo-800.ttf"));
        fort.setColor(c.getColor(R.color.widget_texte));
        fort.setTextSize(tailleDp * dp);
        TextPaint doux = new TextPaint(fort);
        doux.setColor(c.getColor(R.color.widget_texte2));
        Matcher m = NOMBRE.matcher(texte);
        String nombre = m.matches() ? m.group(1) : texte, suite = m.matches() ? m.group(2) : "";
        doux.setTextSize(fort.getTextSize() * .55f);
        float l = fort.measureText(nombre) + doux.measureText(suite);
        if (l > max) {
            float k = Math.max(.6f, max / l);
            fort.setTextSize(fort.getTextSize() * k);
            doux.setTextSize(doux.getTextSize() * k);
            if (suite.isEmpty()) nombre = TextUtils.ellipsize(nombre, fort, max, TextUtils.TruncateAt.END).toString();
        }
        float haut = -fort.ascent();
        Bitmap b = Bitmap.createBitmap((int) Math.ceil(Math.min(max, fort.measureText(nombre) + doux.measureText(suite))) + 1,
                (int) Math.ceil(haut + fort.descent()), Bitmap.Config.ARGB_8888);
        b.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        Canvas t = new Canvas(b);
        t.drawText(nombre, 0, haut, fort);
        t.drawText(suite, fort.measureText(nombre), haut, doux);
        return b;
    }

    private static PendingIntent ouvrir(Context c, String quoi) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(c.getString(R.string.launch_url) + quoi), c, LauncherActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
