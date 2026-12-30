/**
 * 30/12/2026 (delta 2026-12-30-mon-exercice) — UN EXERCICE QUE LA PERSONNE AJOUTE : ce qu'il reprend de celui qui lui ressemble, ce qu'il ne reprend
 * jamais, où il part, qui lit son nom ; et la recherche qui retrouve d'abord (« Peut-être »).
 */
const fs = require('fs');
const path = require('path');
const V2 = path.join(__dirname, '../../v2/js/');
['modele', 'periode', 'profil', 'moteur', 'semaine', 'routines', 'seance', 'attente', 'social', 'config', 'assistant', 'parler'].forEach((m) => {
  try { require(V2 + m + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
});
const M = require(V2 + 'mon-exercice.js');
const Modele = global.THModele, Routines = global.THRoutines, Seance = global.THSeance, Attente = global.THAttente, Assistant = global.THAssistant;
const app = fs.readFileSync(V2 + 'app.js', 'utf8');

const fiche = (slug, nom, plus) => Object.assign({ slug, nom, mesure: 'charge_reps', charge: 'machine', equipement: 'machine', famille: 'f', mouvement: null, schema_mouvement: null,
  muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [], actif: true, proprietaire: null, champs_series: [] }, plus);
const CAT = [
  fiche('presse_epaules', 'Développé Épaules (Machine)', { mouvement: 'militaire', schema_mouvement: 'pousser_vertical', muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: ['triceps'], description: 'Étapes', parent: 'x', echelle: 'e' }),
  fiche('militaire_haltere', 'Développé Militaire (Haltères)', { mouvement: 'militaire', schema_mouvement: 'pousser_vertical', equipement: 'haltere', muscles_primaires: ['deltoide_anterieur'] }),
  fiche('leg_curl', 'Leg Curl Assis (Machine)', { mouvement: 'leg_curl', schema_mouvement: 'flexion_genou', muscles_primaires: ['ischios'] }),
  fiche('pompes', 'Pompes', { mouvement: 'pompe', schema_mouvement: 'pousser_horizontal', mesure: 'reps', charge: 'aucune', equipement: 'aucun', coef_pdc: 0.64, muscles_primaires: ['pectoraux'] })
];
const viking = M.construire({ slug: M.idDe('u1'), nom: '  Viking   press ', proprietaire: 'moi', voisin: CAT[0] });
const TOUS = CAT.concat([viking]), index = Modele.indexerExercices(TOUS);

describe('ce qu’il reprend, ce qu’il ne reprend pas', () => {
  test('muscles, matériel et façon de noter : oui ; mouvement, parent, échelle, description : jamais', () => {
    expect(viking).toMatchObject({ slug: 'perso_u1', nom: 'Viking press', proprietaire: 'moi', ressemble_a: 'presse_epaules', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['deltoide_anterieur'] });
    ['mouvement', 'parent', 'echelle', 'description'].forEach((c) => expect(viking).not.toHaveProperty(c));
    expect(viking.muscles_primaires).not.toBe(CAT[0].muscles_primaires);
  });
  test('⚠️ DISCRIMINANT — aucun frère : aucune charge ne passe entre lui et son voisin, et le coach ne le met pas d’office', () => {
    expect(Modele.freresDe(index, 'perso_u1')).toEqual([]);
    expect(Modele.freresDe(index, 'presse_epaules')).toEqual(['militaire_haltere']);
    expect(Modele.cousinsDe(index, 'pompes')).not.toContain('perso_u1');
    expect(Modele.pasDOffice('perso_u1', {}, viking, false)).toBeTruthy();
    expect(Modele.pasDOffice('perso_u1', {}, viking, true)).toBeNull();
  });
  test('la ligne en base : la source du matériel va avec le matériel', () => {
    expect(M.ligneEnBase(viking).equipement_source).toBe('manuel');
    expect(M.ligneEnBase(Object.assign({}, viking, { equipement: null })).equipement_source).toBeNull();
  });
  test('le nom : ni vide, ni trop long, ni déjà pris (accents et casse repliés) ; se garder soi-même passe', () => {
    expect(M.refusDuNom('  ', TOUS)).toMatch(/nom/);
    expect(M.refusDuNom('a'.repeat(61), TOUS)).toMatch(/60/);
    expect(M.refusDuNom('leg curl assis (machine)', TOUS)).toMatch(/déjà/);
    expect(M.refusDuNom('Viking Press', TOUS)).toMatch(/déjà/);
    expect(M.refusDuNom('Viking Press', TOUS, 'perso_u1')).toBeNull();
  });
  test('⚠️ DISCRIMINANT — avec des séries, on ne change de voisin que pour un exercice noté pareil', () => {
    expect(M.voisinsPossibles(TOUS).map((e) => e.slug)).toEqual(['presse_epaules', 'militaire_haltere', 'leg_curl', 'pompes']);
    expect(M.voisinsPossibles(TOUS, viking).map((e) => e.slug)).not.toContain('pompes');
  });
  test('ce qui est repris se dit', () => {
    expect(M.resume(CAT[0], global.THProfil.libelleEquipement)).toBe('Repris de lui\u00a0: avant de l’épaule, triceps. Matériel\u00a0: machine. Tu noteras des kilos et des reps.');
  });
});

describe('« Remplacer »', () => {
  test('le remplacer : son voisin, puis les frères du voisin ; et il est proposé pour eux', () => {
    expect(Modele.freresPourRemplacer(index, 'perso_u1')).toEqual(['presse_epaules', 'militaire_haltere']);
    expect(Seance.freresProposes('perso_u1', index, {}, []).map((f) => f.slug).sort()).toEqual(['militaire_haltere', 'presse_epaules']);
    expect(Modele.ajoutesQuiRessemblent(index, 'militaire_haltere')).toEqual(['perso_u1']);
    expect(Modele.ajoutesQuiRessemblent(index, 'leg_curl')).toEqual([]);
  });
});

describe('la file d’envoi', () => {
  const poser = (f, op) => Attente.poser(f, op);
  const exo = { table: 'exercises', op: 'upsert', id: 'perso_u1', donnees: M.ligneEnBase(viking) };
  const seance = { table: 'sessions', op: 'upsert', id: 's1', creation: true, donnees: { id: 's1' } };
  const series = { table: 'sets', op: Attente.REMPLACER, id: 's1', donnees: [{ id: 'a', exercise_slug: 'perso_u1' }] };
  test('⚠️ DISCRIMINANT — il part avant ses séries, même si elles attendaient déjà', () => {
    const f = [seance, series, exo].reduce(poser, []);
    expect(Attente.prochaine(f).table).toBe('exercises');
  });
  test('refusé, il ne retient que ce qui le cite', () => {
    let f = [seance, series, exo].reduce(poser, []);
    f = f.map((e) => (e.table === 'exercises' ? Object.assign({}, e, { bloquee: 'x' }) : e));
    expect(Attente.prochaine(f).table).toBe('sessions');
    f = f.filter((e) => e.table !== 'sessions');
    expect(Attente.prochaine(f)).toBeNull();
  });
  test('supprimé avant d’être parti, la suppression remplace l’ajout ; refusée parce qu’il a servi ailleurs, elle sort de la file', () => {
    const f = [exo, { table: 'exercises', op: Attente.SUPPRIMER, id: 'perso_u1', donnees: null }].reduce(poser, []);
    expect(f.map((e) => e.op)).toEqual([Attente.SUPPRIMER]);
    expect(Attente.apresEchec(f, f[0], { code: '23503' }, null, {})).toEqual({ file: [], suite: 'caduque' });
  });
  test('⚠️ DISCRIMINANT — une lecture de la base ne l’efface pas tant qu’il attend, et ne rend pas un exercice supprimé ici', () => {
    expect(M.fondre(CAT, TOUS, { perso_u1: 'upsert' }, Attente.SUPPRIMER).map((e) => e.slug)).toContain('perso_u1');
    expect(M.fondre(CAT, TOUS, {}, Attente.SUPPRIMER).map((e) => e.slug)).not.toContain('perso_u1');
    expect(M.fondre(TOUS, CAT, { perso_u1: Attente.SUPPRIMER }, Attente.SUPPRIMER).map((e) => e.slug)).not.toContain('perso_u1');
  });
});

describe('son nom ne sort pas de son compte', () => {
  test('sur un autre téléphone : « Exercice personnel », jamais son identifiant', () => {
    expect(Modele.nommer(Modele.indexerExercices(CAT), 'perso_u1')).toBe('Exercice personnel');
    expect(Modele.nommer(index, 'perso_u1')).toBe('Viking press');
    expect(Modele.nommer({}, 'slug_inconnu')).toBe('slug_inconnu');
  });
  test('⚠️ DISCRIMINANT — l’IA ne le reçoit pas : ni dans le nom, ni dans les phrases, ni son identifiant', () => {
    const x = { consigne: { etat: 'garde' }, pourquoi: { donc: 'Viking press : garde 50 kg.', etat: 'Ton viking press monte.' }, demande: { jaune: ['50 kg'] } };
    const c = Assistant.contexteDe({ nom: 'Viking press', x, groupes: [], prives: ['Viking press'] });
    expect(JSON.stringify(c)).not.toMatch(/viking/i);
    expect(c.exercice).toBe('cet exercice');
    expect(app).toMatch(/slug: Modele\.estPersonnel\(index\[slug\] \|\| \{ slug: slug \}\) \? null : slug, contexte/);
  });
  test('⚠️ DISCRIMINANT — l’IA ne le reçoit pas non plus quand il porte une ponctuation, ou qu’un autre nom commence pareil', () => {
    const lire = (nom, prives) => JSON.stringify(Assistant.contexteDe({ nom, groupes: [], prives,
      x: { consigne: { etat: 'garde' }, pourquoi: { donc: nom + ' : garde 50 kg.' }, demande: { jaune: ['50 kg'] } } }));
    expect(lire('Presse : zorglub', ['Presse : zorglub'])).not.toMatch(/presse|zorglub/i);
    expect(lire('Presse zorglub', ['Presse', 'Presse zorglub'])).not.toMatch(/presse|zorglub/i);
  });
  test('« Parler au coach » ne le connaît pas', () => {
    const e = global.THParler.epurer('mon viking press ne monte plus', index, []);
    expect(e ? JSON.stringify(e) : '').not.toMatch(/viking/i);
  });
});

describe('retrouver avant d’ajouter (« Peut-être »)', () => {
  test('un muscle et un matériel tapés trouvent l’exercice', () => {
    expect(Routines.chercher(CAT, 'machine ischios').length).toBe(0);
    expect(Routines.peutEtre(CAT, 'machine ischios').map((e) => e.slug)).toEqual(['leg_curl']);
  });
  test('les filtres tiennent, et un champ de mots vides ne rend rien', () => {
    expect(Routines.peutEtre(CAT, 'machine ischios', { filtres: { equipement: 'haltere' } }).map((e) => e.slug)).not.toContain('leg_curl');
    expect(Routines.peutEtre(CAT, 'mon exercice')).toEqual([]);
  });
});
