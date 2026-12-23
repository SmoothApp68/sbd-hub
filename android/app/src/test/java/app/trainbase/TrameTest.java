package app.trainbase;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Les mêmes trames que tests/unit/v2-pouls.test.js : l'app et la page lisent le même pouls. */
public class TrameTest {
    @Test
    public void lit_le_pouls_sur_huit_ou_seize_bits() {
        assertEquals(132, Trame.lire(new byte[]{0x00, (byte) 132}));
        assertEquals(200, Trame.lire(new byte[]{0x06, (byte) 200}));
        assertEquals(300, Trame.lire(new byte[]{0x01, 0x2C, 0x01}));
    }

    @Test
    public void rien_de_lisible_vaut_zero() {
        assertEquals(0, Trame.lire(null));
        assertEquals(0, Trame.lire(new byte[]{0x00}));
        assertEquals(0, Trame.lire(new byte[]{0x01, 0x2C}));
        assertEquals("la montre ne touche pas la peau", 0, Trame.lire(new byte[]{0x04, 80}));
    }
}
