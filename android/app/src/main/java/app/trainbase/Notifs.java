package app.trainbase;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Les notifications reçues DIRECTEMENT de Google, sans Chrome (1.4.0, 1er janvier 2027, v2/js/push-natif.js).
 *
 * L'app ne décide rien et ne garde aucun message. Elle tient UNE chose, le jeton : l'adresse où Google la joint. Il n'existe que si la personne a
 * allumé les notifications (`firebase_messaging_auto_init_enabled` est faux), il appartient au compte qui l'a demandé (`pour`), et il meurt quand
 * elle les éteint ou se déconnecte ; sans réseau, {@link NotifsTravail} finit le travail dès qu'il revient. C'est la page, connectée, qui le range
 * dans la base. L'affichage est fait par Google (`proxy: ALLOW`, functions/api/push.js), ou ici si l'app est devant.
 * Tout s'exécute sur le fil principal.
 */
final class Notifs {
    static final String CANAL = "social";   // le même nom dans functions/api/push.js (testé)
    private static final String TAG = "Notifs";
    private static final String INSCRIT = "inscrit";
    private static final String JETON = "jeton";
    private static final String CONFIRME = "confirme";   // le dernier jeton que la base connaît
    private static final String POUR = "pour";
    private static final String A_OUBLIER = "a_oublier";
    private static final String ESSAI = "essai";
    private static final long ESSAI_MS = 1_500L;

    @SuppressLint("StaticFieldLeak")   // le contexte de l'application, qui vit autant que lui
    private static Notifs seul;

    static synchronized Notifs de(Context contexte) {
        if (seul == null) seul = new Notifs(contexte.getApplicationContext());
        return seul;
    }

    private final Context contexte;
    private final NotificationManager notifications;
    private final SharedPreferences memoire;
    private final Handler fil = new Handler(Looper.getMainLooper());
    private int tour;        // chaque oubli en ouvre un : un jeton demandé avant lui ne s'installe plus
    private int question;    // la demande de la page qui attend la réponse à la question d'Android ; 0 : aucune

    private Notifs(Context contexte) {
        this.contexte = contexte;
        notifications = contexte.getSystemService(NotificationManager.class);
        memoire = contexte.getSharedPreferences("notifs", Context.MODE_PRIVATE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            // Importance haute : une bannière en haut de l'écran. La personne peut la baisser dans Android, l'app ne la remonte jamais.
            notifications.createNotificationChannel(new NotificationChannel(CANAL, contexte.getString(R.string.canal_social), NotificationManager.IMPORTANCE_HIGH));
        }
    }

    // ── La conversation avec la page ({@link Canal}) ──

    void pagePrete() {
        if (aOublier()) effacer(null);
        dire(0, null);
        if (!inscrit()) return;
        // Google change parfois le jeton : on le relit à chaque ouverture, et la page range le nouveau.
        FirebaseMessaging google = google();
        if (google == null) return;
        int ici = tour;
        google.getToken().addOnCompleteListener(t -> {
            if (ici == tour && t.isSuccessful()) nouveauJeton(t.getResult());
        });
    }

    void recevoir(JSONObject m) {
        int id = m.optInt("id");
        String ordre = m.optString("notifs");
        switch (ordre) {
            case "etat":
                dire(id, null);
                break;
            case "demander":
                if (permises()) {
                    dire(id, null);
                } else {
                    question = id;
                    Repos.de(contexte).preparerLaQuestion();
                    dire(id, plus("question", true));
                }
                break;
            case "inscrire":
                inscrire(id, m.optString("pour"));
                break;
            case "confirmer":
                memoire.edit().putString(CONFIRME, m.optString("jeton")).apply();
                dire(id, null);
                break;
            case "oublier":
                oublier(() -> dire(id, null));
                break;
            case "essayer":
                essayer(id, m.optString("texte"), m.optString("adresse"));
                break;
            default:
                Log.w(TAG, "Ordre inconnu : " + ordre);
        }
    }

    /** {@link PermissionRepos} a fini : la question a eu sa réponse, ou les réglages d'Android se sont ouverts. */
    void repondu() {
        if (question == 0) return;
        int id = question;
        question = 0;
        dire(id, null);
    }

    /** La page connectée qui reçoit cette adresse change d'écran elle-même ; `false` : personne n'écoute. */
    boolean ouvrir(String adresse) {
        try {
            return Canal.de(contexte).dire(new JSONObject().put("notifs", new JSONObject().put("ouvrir", adresse)).toString());
        } catch (JSONException e) {
            return false;
        }
    }

    private void dire(int id, JSONObject plus) {
        try {
            JSONObject m = plus == null ? new JSONObject() : plus;
            String jeton = memoire.getString(JETON, "");
            m.put("id", id).put("possible", google() != null).put("permise", permises()).put("demandable", Repos.de(contexte).peutDemander())
                    .put("inscrit", inscrit()).put("jeton", jeton).put("pour", memoire.getString(POUR, ""))
                    .put("change", inscrit() && !jeton.equals(memoire.getString(CONFIRME, "")));
            Canal.de(contexte).dire(new JSONObject().put("notifs", m).toString());
        } catch (JSONException e) {
            Log.w(TAG, "Message non écrit", e);
        }
    }

    private static JSONObject plus(String cle, Object valeur) {
        try {
            return new JSONObject().put(cle, valeur);
        } catch (JSONException e) {
            return null;
        }
    }

    // ── Le jeton ──

    private boolean inscrit() {
        return memoire.getBoolean(INSCRIT, false);
    }

    private void inscrire(int id, String pour) {
        if (aOublier()) {   // l'ancien compte d'abord : son jeton doit mourir avant qu'un autre prenne sa place
            effacer(() -> {
                if (aOublier()) dire(id, plus("erreur", true));
                else inscrire(id, pour);
            });
            return;
        }
        FirebaseMessaging google = google();
        if (google == null || pour.isEmpty()) {
            dire(id, plus("erreur", true));
            return;
        }
        int ici = tour;
        google.getToken().addOnCompleteListener(t -> {
            boolean bon = t.isSuccessful() && ici == tour;
            if (bon) memoire.edit().putBoolean(INSCRIT, true).putString(POUR, pour).putString(JETON, t.getResult()).apply();
            else if (t.isSuccessful()) oublier(null);   // éteintes pendant l'attente : ce jeton-ci ne doit pas survivre
            else Log.w(TAG, "Jeton refusé", t.getException());
            dire(id, bon ? null : plus("erreur", true));
        });
    }

    /** Google en a donné un autre ({@link ReceptionNotifs}, ou la relecture de l'ouverture). */
    void nouveauJeton(String jeton) {
        fil.post(() -> {
            if (!inscrit() || jeton == null || jeton.equals(memoire.getString(JETON, ""))) return;
            memoire.edit().putString(JETON, jeton).apply();
            dire(0, null);
        });
    }

    private void oublier(Runnable suite) {
        tour++;
        memoire.edit().putBoolean(INSCRIT, false).remove(JETON).remove(CONFIRME).remove(POUR).putBoolean(A_OUBLIER, true).apply();
        effacer(suite);
    }

    private void effacer(Runnable suite) {
        finirLOubli(() -> {
            if (aOublier()) NotifsTravail.programmer(contexte);
            if (suite != null) suite.run();
        });
    }

    /** Le jeton meurt chez Google : même si la base n'a pas pu être prévenue, plus rien n'arrive sur ce téléphone pour l'ancien compte. */
    void finirLOubli(Runnable suite) {
        FirebaseMessaging google = google();
        if (google == null || !aOublier()) {
            suite.run();
            return;
        }
        google.deleteToken().addOnCompleteListener(t -> {
            if (t.isSuccessful()) memoire.edit().remove(A_OUBLIER).apply();
            suite.run();
        });
    }

    boolean aOublier() {
        return memoire.getBoolean(A_OUBLIER, false);
    }

    /** `null` : ce téléphone n'a pas les services de Google, ou l'app a été construite sans projet. La page garde alors les notifications du navigateur. */
    private static FirebaseMessaging google() {
        try {
            return FirebaseMessaging.getInstance();
        } catch (IllegalStateException e) {
            return null;
        }
    }

    // ── L'affichage ──

    private boolean permises() {
        if (!notifications.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationChannel c = notifications.getNotificationChannel(CANAL);
        return c == null || c.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** L'app est devant : Google nous laisse la montrer. Même étiquette, même numéro que lui : la suivante du même type la remplace. */
    void montrer(String titre, String texte, String etiquette, String adresse) {
        if (permises()) notifications.notify(etiquette, 0, dessiner(titre, texte, etiquette, adresse));
    }

    @SuppressWarnings("deprecation")   // avant Android 8, le son et l'importance se disent sur la notification
    private Notification dessiner(String titre, String texte, String etiquette, String adresse) {
        Intent vers = new Intent(contexte, OuvrirNotification.class).setAction(OuvrirNotification.ACTION).putExtra(OuvrirNotification.ADRESSE, adresse)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(contexte, CANAL)
                : new Notification.Builder(contexte).setPriority(Notification.PRIORITY_HIGH).setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
        return b.setSmallIcon(R.drawable.ic_notification)
                .setColor(contexte.getColor(R.color.accent))
                .setContentTitle(titre)
                .setContentText(texte)
                .setStyle(new Notification.BigTextStyle().bigText(texte))
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(contexte, String.valueOf(etiquette).hashCode(), vers, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                .build();
    }

    /** Posée ne veut pas dire affichée : on regarde ce qu'Android a gardé. */
    private void essayer(int id, String texte, String adresse) {
        montrer(contexte.getString(R.string.app_name), texte, ESSAI, adresse);
        fil.postDelayed(() -> {
            boolean la = false;
            for (StatusBarNotification n : notifications.getActiveNotifications()) la |= ESSAI.equals(n.getTag());
            dire(id, plus("essai", la ? "partie" : "bloquee"));
        }, ESSAI_MS);
    }
}
