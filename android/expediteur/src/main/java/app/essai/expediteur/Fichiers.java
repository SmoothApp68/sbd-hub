package app.essai.expediteur;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

public class Fichiers extends ContentProvider {
    static final String PETIT = "title,start_time,end_time\n\"Seance A\",\"3 mars 2024\"\n";
    static final String HEVY = "title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"
        + "\"Seance A\",\"3 mars 2024, 18:00\",\"3 mars 2024, 19:00\",\"\",\"Squat (Barre)\",,\"\",0,\"normal\",80,8,,,\n";
    private static byte[] octets(Uri u) { return ("hevy".equals(u.getPathSegments().get(0)) ? HEVY : PETIT).getBytes(StandardCharsets.UTF_8); }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return u.getQueryParameter("t"); }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        c.addRow(new Object[] { u.getLastPathSegment(), octets(u).length });
        return c;
    }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        File f = new File(getContext().getCacheDir(), u.getPathSegments().get(0) + ".csv");
        if (!f.exists()) try (FileOutputStream s = new FileOutputStream(f)) { s.write(octets(u)); } catch (java.io.IOException e) { throw new FileNotFoundException(e.toString()); }
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
