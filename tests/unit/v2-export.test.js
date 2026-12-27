// 207 — « Exporter mes données » : le module pur (JSON complet, CSV des séries).
const fs = require('fs'), path = require('path');
const E = require('../../v2/js/export.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../', f), 'utf8');

describe('THExport — CSV des séries', () => {
  const seances = [
    { id: 's2', debut: '2026-10-02T17:00:00Z', titre: 'Haut, "lourd"' },
    { id: 's1', debut: '2026-10-01T17:00:00Z', titre: 'Bas' }
  ];
  const series = [
    { id: 'b', session_id: 's2', exercise_slug: 'dc', rang: 1, charge_kg: 100, reps: 5, type_serie: 'travail', rpe: 8, note: 'a,b\nc' },
    { id: 'a', session_id: 's1', exercise_slug: 'sq', rang: 2, charge_kg: 60.5, reps: 8, type_serie: 'echauffement', rpe: null, note: null },
    { id: 'c', session_id: 's1', exercise_slug: 'sq', rang: 1, charge_kg: null, reps: 10, type_serie: 'travail', rpe: 9.5 },
    { id: 'd', session_id: 'absente', exercise_slug: 'inconnu', rang: 1 }
  ];
  const noms = { dc: 'Développé couché', sq: 'Squat' };
  const csv = E.csvSeances(seances, series, noms);

  test('BOM, CRLF, en-tête', () => {
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
    expect(csv.slice(1).split('\r\n')[0]).toBe('date,seance,exercice,charge_kg,reps,type_serie,reserve,note,duree_s,distance_m,denivele_m,etages,elastique');
    expect(csv.endsWith('\r\n')).toBe(true);
  });
  test('une ligne par série, triée (date puis rang), noms du catalogue', () => {
    const l = csv.slice(1).split('\r\n');
    expect(l.length).toBe(1 + 4 + 1);
    expect(l[1]).toBe(',,inconnu,,,,,,,,,,');
    expect(l[2]).toBe('2026-10-01T17:00:00Z,Bas,Squat,,10,travail,0.5,,,,,,');
    expect(l[3]).toBe('2026-10-01T17:00:00Z,Bas,Squat,60.5,8,echauffement,,,,,,,');
  });
  test('champs à virgule, guillemet, saut de ligne', () => {
    expect(csv).toContain('"Haut, ""lourd"""');
    expect(csv).toContain('"a,b\nc"');
    expect(csv).toContain(',100,5,travail,2,');
  });
  test('rien en entrée : l’en-tête seul', () => {
    expect(E.csvSeances([], [], {})).toBe(E.BOM + E.COLONNES_CSV.join(',') + '\r\n');
  });
});

describe('THExport — JSON et nom de fichier', () => {
  test('enveloppe fidèle, tables intactes', () => {
    const t = { sessions: [{ id: 1, titre: 'é' }], sets: [] };
    const o = JSON.parse(E.jsonComplet(t, Date.UTC(2026, 10, 1)));
    expect(o).toEqual({ app: 'TrainBase', version: 1, exporte_le: '2026-11-01T00:00:00.000Z', tables: t });
  });
  test('noms', () => {
    const d = Date.UTC(2026, 10, 1, 12);
    expect(E.nomDeFichier('csv', d)).toBe('trainbase-seances-2026-11-01.csv');
    expect(E.nomDeFichier('json', d)).toBe('trainbase-donnees-2026-11-01.json');
  });
});

describe('XSS-5 — un texte ne devient jamais une formule dans un tableur', () => {
  const ligne = (seance, serie, nom) => E.csvSeances([{ id: 's', debut: 'd', titre: seance }],
    [Object.assign({ session_id: 's', exercise_slug: 'x', rang: 1 }, serie)], { x: nom }).split('\r\n')[1];
  test.each(['=1+1', '+33', '-lourd', '@SOMME(A1)', '\tx'])('DISCRIMINANT — « %s » en titre, en nom et en note', (t) => {
    expect(ligne(t, { note: t }, t)).toBe("d,'" + t + ",'" + t + ",,,,,'" + t + ',,,,,');
  });
  test('un nombre négatif reste un nombre, un texte ordinaire ne change pas', () => {
    expect(ligne('Haut - A', { denivele_m: -12, charge_kg: -20 }, 'Dips')).toBe('d,Haut - A,Dips,-20,,,,,,,-12,,');
  });
});

describe('APP4-7 — rien ne manque', () => {
  test('DISCRIMINANT — une course et une planche ne sortent plus vides', () => {
    const l = E.csvSeances([{ id: 's', debut: 'd', titre: 't' }], [
      { session_id: 's', exercise_slug: 'course', rang: 1, duree_s: 1800, distance_m: 5000, denivele_m: 40 },
      { session_id: 's', exercise_slug: 'traction', rang: 2, reps: 8, elastique: 'Vert' }], {}).split('\r\n');
    expect(l[1]).toBe('d,t,course,,,,,,1800,5000,40,,');
    expect(l[2]).toBe('d,t,traction,,8,,,,,,,,Vert');
  });

  // Une table NOUVELLE que l'app ou la base touche se classe ici : lue par l'app, rendue par la base, ou hors de l'export avec sa raison.
  const HORS_EXPORT = {
    exercise_alias: 'le catalogue, commun à tous', guildes: 'la guilde, pas la personne', guilde_defis: 'le défi de la guilde',
    groupes: 'le groupe, pas la personne', notifs_types: 'la liste des notifications, commune à tous',
    push_config: 'le secret du serveur, aucune personne', notifs_erreurs: 'les pannes du serveur, aucune personne',
    liste_attente: 'des personnes sans compte : retrait à l’écran ou sur demande'
  };
  const sql = lire('v2-atelier/migrations-proposees/v2_181_mes_autres_donnees.sql');
  const rendues = Array.from(sql.matchAll(/^ {6}'([a-z_]+)', \(SELECT/gm)).map((m) => m[1]);
  // 24/12/2026 — v2_193 AJOUTE ses trois tables à la même fonction (elle réécrit sa définition, sans la recopier), puis v2_194 la sienne.
  const ajoutees = Array.from(lire('v2-atelier/migrations-proposees/v2_193_annuaire_des_salles.sql')
    .matchAll(/''([a-z_]+)'', \(SELECT coalesce\(.* WHERE t\.(?:user_id|auteur) = moi\),/g))
    .concat(Array.from(lire('v2-atelier/migrations-proposees/v2_194_insolites.sql').matchAll(/^ {6}'([a-z_]+)', \(SELECT coalesce\(.* WHERE t\.user_id = moi\),/gm))).map((m) => m[1]);
  const donnees = lire('v2/js/donnees.js');
  const corps = donnees.slice(donnees.indexOf('async function exporterTout'), donnees.indexOf('LE PROFIL (chantier 46'));
  const lues = Array.from(corps.matchAll(/pose\('([a-z_]+)'/g)).map((m) => m[1]);

  test('DISCRIMINANT — toute table que l’app touche est dans l’export, ou écartée avec sa raison', () => {
    const touchees = new Set();
    fs.readdirSync(path.join(__dirname, '../../v2/js')).forEach((f) => {
      Array.from(lire('v2/js/' + f).matchAll(/client\(\)\s*\.from\('([a-z_]+)'\)/g)).forEach((m) => touchees.add(m[1]));
    });
    // Et toute table créée par une migration du dépôt, même si l'app ne la lit jamais (une file côté serveur, par exemple).
    fs.readdirSync(path.join(__dirname, '../../v2-atelier/migrations-proposees')).filter((f) => /\.sql$/.test(f)).forEach((f) => {
      Array.from(lire('v2-atelier/migrations-proposees/' + f).matchAll(/create table (?:if not exists )?public\.([a-z_]+)/gi)).forEach((m) => touchees.add(m[1]));
    });
    expect(touchees.size).toBeGreaterThan(15);
    expect(Array.from(touchees).filter((t) => !lues.includes(t) && !rendues.includes(t) && !ajoutees.includes(t) && !HORS_EXPORT[t])).toEqual([]);
  });
  test('aucune table deux fois, et chaque ligne de la base est bornée à la personne', () => {
    expect(rendues.length).toBe(26);
    expect(ajoutees).toEqual(['salles_perso', 'salles_ajoutees', 'salles_signalements', 'insolites']);
    expect(rendues.filter((t) => lues.includes(t))).toEqual([]);
    const lignes = sql.split('\n').filter((l) => /^ {6}'[a-z_]+', \(SELECT/.test(l));
    lignes.forEach((l) => expect(l).toMatch(/WHERE (t\.(user_id|auteur|bloqueur|destinataire) = moi|moi IN \()/));
  });
  test('les clés ne sortent pas : jeton d’invitation, de widget, clés d’envoi', () => {
    expect(sql).toMatch(/to_jsonb\(t\) - 'jeton' /);
    expect(sql).toMatch(/to_jsonb\(t\) - 'jeton_hash'/);
    expect(sql).toMatch(/- 'endpoint' - 'p256dh' - 'auth'/);
  });
});

describe('APP4-6 — le fichier se livre sur un toucher neuf', () => {
  const outils = (refus) => { const j = []; return { j, partager: () => { j.push('partage'); return refus ? Promise.reject(refus) : Promise.resolve(); },
    telecharger: () => j.push('telechargement') }; };
  test('partagé', async () => { const o = outils(); expect(await E.livrer(o)).toBe('partage'); expect(o.j).toEqual(['partage']); });
  test('la personne annule : rien ne se télécharge dans son dos', async () => {
    const o = outils({ name: 'AbortError' }); expect(await E.livrer(o)).toBe('annule'); expect(o.j).toEqual(['partage']);
  });
  test('DISCRIMINANT — le navigateur refuse (`NotAllowedError`) : ce n’est pas une annulation, le fichier se télécharge', async () => {
    const o = outils({ name: 'NotAllowedError' }); expect(await E.livrer(o)).toBe('telechargement'); expect(o.j).toEqual(['partage', 'telechargement']);
  });
  test('un appareil sans partage : téléchargement', async () => {
    const o = outils(); o.partager = null; expect(await E.livrer(o)).toBe('telechargement'); expect(o.j).toEqual(['telechargement']);
  });
  test('DISCRIMINANT — `app.js` n’appelle jamais le partage dans la foulée de la lecture', () => {
    const app = lire('v2/js/app.js');
    const lancer = app.slice(app.indexOf('async function lancerExport'), app.indexOf('function enregistrerLeFichier'));
    expect(lancer).toContain('preparerFichier(');
    expect(lancer).not.toMatch(/livrer\(|\.partager\(/);
  });
});
