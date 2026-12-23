package app.trainbase;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * La lecture du widget : l'aperçu (`/api/widget`), l'image du premier exercice, puis le dessin. Toutes les 30 min (le rythme minimum
 * raisonnable d'Android), et quand le widget est posé, relié ou touché, ou que l'app s'ouvre. Sans contrainte de réseau, exprès : à minuit le jour change
 * même hors ligne, et un essai sans réseau garde la dernière réponse.
 */
public class WidgetTravail extends JobService {
    private static final int REGULIER = 7501;
    private static final int MAINTENANT = 7502;
    private static final long PERIODE_MS = 30 * 60_000L;
    private static final int ATTENTE_MS = 15_000;
    private static final int AUTRE_PAGE = -1;
    private static final int TAILLE_MAX = 1024 * 1024;
    private static final String TAG = "Widget";
    private static final ExecutorService FIL = Executors.newSingleThreadExecutor();

    static void programmer(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == REGULIER) return;
        js.schedule(new JobInfo.Builder(REGULIER, new ComponentName(c, WidgetTravail.class)).setPeriodic(PERIODE_MS).build());
    }

    static void maintenant(Context c) {
        c.getSystemService(JobScheduler.class)
                .schedule(new JobInfo.Builder(MAINTENANT, new ComponentName(c, WidgetTravail.class)).setOverrideDeadline(0).build());
    }

    static void arreter(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        js.cancel(REGULIER);
        js.cancel(MAINTENANT);
    }

    @Override
    public boolean onStartJob(JobParameters parametres) {
        FIL.execute(() -> {
            try {
                lire();
            } catch (RuntimeException e) {
                Log.w(TAG, "Lecture impossible : " + e.getClass().getSimpleName());
            }
            WidgetSeance.peindre(this);
            jobFinished(parametres, false);
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters parametres) {
        return false;   // le prochain passage relira
    }

    private void lire() {
        StockWidget stock = new StockWidget(this);
        String jeton = stock.jeton();
        if (jeton == null) return;
        String site = getString(R.string.launch_url);
        try {
            Reponse r = demander(site + "api/widget?j=" + jeton, "application/json");
            if (!jeton.equals(stock.jeton())) return;   // relié à un autre lien pendant la lecture
            if (r.statut == 404) {
                stock.oublier();
                return;
            }
            String json = r.statut == 200 ? new String(r.corps, StandardCharsets.UTF_8) : null;
            Apercu a = Apercu.lire(json, Calendar.getInstance());
            if (a == null) {
                stock.panne();
                return;
            }
            stock.lu(json, System.currentTimeMillis());
            image(site, a.slug);
        } catch (IOException e) {
            stock.panne();
            Log.w(TAG, "Sans réseau : " + e.getClass().getSimpleName());   // jamais l'adresse : elle porte le lien
        }
    }

    /** Une image par exercice, prise une fois sur le site. Pas d'image pour cet exercice : le dessin garde un objet, ou le texte seul. */
    private void image(String site, String slug) {
        File f = fichier(this, slug);
        if (f == null || f.exists()) return;
        try {
            Reponse r = demander(site + "widget/" + slug + ".webp", "image/webp");
            if (r.statut != 200) return;
            File dossier = f.getParentFile();
            if (dossier == null || (!dossier.isDirectory() && !dossier.mkdirs())) return;
            File essai = new File(dossier, slug + ".essai");
            try (FileOutputStream s = new FileOutputStream(essai)) {
                s.write(r.corps);
            }
            if (!essai.renameTo(f)) Log.w(TAG, "Image non rangée");
        } catch (IOException e) {
            Log.w(TAG, "Image remise à plus tard : " + e.getClass().getSimpleName());
        }
    }

    static File fichier(Context c, String slug) {
        if (slug == null || !slug.matches("[a-z0-9_-]{1,100}")) return null;
        return new File(new File(c.getCacheDir(), "widget"), slug + ".webp");
    }

    private static final class Reponse {
        final int statut;
        final byte[] corps;

        Reponse(int statut, byte[] corps) {
            this.statut = statut;
            this.corps = corps;
        }
    }

    /** `type` : une page d'erreur, d'un hôtel ou de repli n'est pas une réponse ; un 404 ne vaut « lien retiré » que s'il vient du pont. */
    private static Reponse demander(String adresse, String type) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(adresse).openConnection();
        try {
            h.setConnectTimeout(ATTENTE_MS);
            h.setReadTimeout(ATTENTE_MS);
            h.setInstanceFollowRedirects(false);
            h.setUseCaches(false);
            int statut = h.getResponseCode();
            String recu = h.getContentType();
            if (recu == null || !recu.startsWith(type)) return new Reponse(AUTRE_PAGE, null);
            if (statut != 200) return new Reponse(statut, null);
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] tampon = new byte[8192];
            try (InputStream s = h.getInputStream()) {
                int n;
                while ((n = s.read(tampon)) > 0) {
                    b.write(tampon, 0, n);
                    if (b.size() > TAILLE_MAX) throw new IOException("trop gros");
                }
            }
            return new Reponse(200, b.toByteArray());
        } finally {
            h.disconnect();
        }
    }
}
