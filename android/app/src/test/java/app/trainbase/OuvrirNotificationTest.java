package app.trainbase;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class OuvrirNotificationTest {
    @Test
    public void un_chemin_de_l_app_passe() {
        assertEquals("/jeu/fil", OuvrirNotification.sure("/jeu/fil"));
        assertEquals("/", OuvrirNotification.sure("/"));
    }

    @Test
    public void tout_le_reste_ouvre_l_accueil() {
        for (String s : new String[]{null, "", "//autre.site", "/\\autre.site", "https://autre.site", "@autre.site", "javascript:alert(1)", "/a b", "/" + "x".repeat(300)})
            assertEquals(String.valueOf(s), "/", OuvrirNotification.sure(s));
    }
}
