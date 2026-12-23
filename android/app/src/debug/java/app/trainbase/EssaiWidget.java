package app.trainbase;

import android.app.Activity;
import android.os.Bundle;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;

/** Essai seulement : le widget à ses tailles, avec l'aperçu passé dans l'intention. */
public class EssaiWidget extends Activity {
    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        String json = getIntent().getStringExtra("json");
        if (json != null) new StockWidget(this).lu(new String(android.util.Base64.decode(json, 0), java.nio.charset.StandardCharsets.UTF_8), System.currentTimeMillis());
        float dp = getResources().getDisplayMetrics().density;
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setBackgroundColor(0xFF6B7A8F);
        int[][] tailles = getIntent().getBooleanExtra("grand", false) ? new int[][]{{374, 419}, {330, 310}} : new int[][]{{179, 204}, {130, 115}, {374, 204}, {260, 125}};
        for (int[] t : tailles) {
            FrameLayout f = new FrameLayout(this);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams((int) (t[0] * dp), (int) (t[1] * dp));
            p.setMargins((int) (12 * dp), (int) (12 * dp), 0, 0);
            f.addView(WidgetSeance.dessin(this, t[0], t[1]).apply(this, f));
            col.addView(f, p);
        }
        ScrollView s = new ScrollView(this);
        s.setFitsSystemWindows(true);
        s.addView(col);
        setContentView(s);
    }
}
