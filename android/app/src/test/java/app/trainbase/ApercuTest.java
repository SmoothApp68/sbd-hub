package app.trainbase;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.util.Calendar;
import java.util.GregorianCalendar;

public class ApercuTest {
    private static final String JSON = "{\"routine\":\"Jambes\",\"nbExercices\":2,\"premier\":{\"nom\":\"Squat\",\"slug\":\"squat_barre\",\"equipement\":\"barre\","
            + "\"dit\":\"130 kg × 4\",\"seriesDites\":\"3 séries\"},\"exercices\":[{\"nom\":\"Squat\",\"resume\":\"130 kg × 4 · 3 séries\"},{\"nom\":\"Planche\",\"resume\":null}],"
            + "\"semaine\":{\"faits\":[\"2026-12-21\"],\"prevus\":[\"lundi\",\"mercredi\",\"vendredi\"]},"
            + "\"suite\":[{\"le\":\"2026-12-25\",\"routine\":\"Haut\",\"nbExercices\":1,\"premier\":{\"nom\":\"Pompes\",\"slug\":\"pompes\",\"dit\":null,\"seriesDites\":\"1 série\"},\"exercices\":[]},"
            + "{\"le\":\"2026-12-26\"}]}";

    private static Calendar le(int jour) {
        return new GregorianCalendar(2026, Calendar.DECEMBER, jour, 23, 30);
    }

    @Test
    public void laSeanceDuJour() {
        Apercu a = Apercu.lire(JSON, le(23));
        assertEquals("Jambes", a.routine);
        assertEquals("130 kg × 4", a.charge);
        assertTrue(a.prevueAujourdhui);
        assertNull(a.exercices.get(1).resume);
        assertEquals("Jambes", Apercu.lire(JSON, le(24)).routine);
    }

    @Test
    public void leJourOuElleChange() {
        Apercu a = Apercu.lire(JSON, le(25));
        assertEquals("Haut", a.routine);
        assertNull(a.charge);
        assertEquals(1, a.nbExercices);
        assertNull(Apercu.lire(JSON, le(26)).routine);   // plus rien de prévu : aucune séance inventée
    }

    @Test
    public void laSemaine() {
        Apercu a = Apercu.lire(JSON, le(23));
        assertEquals(2, a.aujourdhui);
        assertEquals(Apercu.Jour.FAIT, a.semaine[0]);
        assertEquals(Apercu.Jour.REPOS, a.semaine[1]);
        assertEquals(Apercu.Jour.AUJOURDHUI, a.semaine[2]);
        assertEquals(Apercu.Jour.PREVU, a.semaine[4]);
        assertEquals(1, a.faites);
        Apercu apres = Apercu.lire(JSON, le(28));   // la semaine d'après : les jours faits d'avant ne comptent plus
        assertEquals(0, apres.faites);
        assertEquals(6, Apercu.lire(JSON, le(27)).aujourdhui);
    }

    @Test
    public void faitAujourdhui() {
        assertFalse(Apercu.lire(JSON, le(21)).prevueAujourdhui);
    }

    @Test
    public void illisible() {
        assertNull(Apercu.lire(null, le(23)));
        assertNull(Apercu.lire("<!DOCTYPE html>", le(23)));
        assertNull(Apercu.lire("{\"erreur\":\"introuvable\"}", le(23)));
    }
}
