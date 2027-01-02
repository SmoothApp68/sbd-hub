package app.essai.expediteur;
import android.content.*; import android.database.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import android.provider.OpenableColumns;
import java.io.*; import java.nio.charset.StandardCharsets;
public class Fichier extends ContentProvider {
    static final byte[] CSV = ("title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"
        + "\"Seance A\",\"3 Mar 2024, 10:00\",\"3 Mar 2024, 11:00\",\"\",\"Bench Press (Barbell)\",,\"\",0,\"normal\",80,8,,,\n").getBytes(StandardCharsets.UTF_8);
    public boolean onCreate() { return true; }
    public String getType(Uri u) { return "text/csv"; }
    public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        String[] c = p == null ? new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : p; MatrixCursor m = new MatrixCursor(c); Object[] l = new Object[c.length];
        for (int i = 0; i < c.length; i++) l[i] = OpenableColumns.DISPLAY_NAME.equals(c[i]) ? "workouts.csv" : OpenableColumns.SIZE.equals(c[i]) ? (Object) CSV.length : null;
        m.addRow(l); return m;
    }
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        try { File f = new File(getContext().getCacheDir(), "workouts.csv"); if (f.length() != CSV.length) synchronized (CSV) { if (f.length() != CSV.length) try (FileOutputStream o = new FileOutputStream(f)) { o.write(CSV); } } return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY); }
        catch (IOException e) { throw new FileNotFoundException(e.toString()); }
    }
    public Uri insert(Uri u, ContentValues v) { return null; } public int delete(Uri u, String s, String[] a) { return 0; } public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
