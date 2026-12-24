// v2-atelier/outils/salles-officielles.js — la liste officielle des salles (`v2/salles/france.json`), fabriquée depuis le recensement des équipements sportifs.
//
//   node v2-atelier/outils/salles-officielles.js            télécharge et écrit
//   node v2-atelier/outils/salles-officielles.js export.json   relit un export déjà téléchargé
//
// Source : « Data ES », ministère chargé des Sports, Licence Ouverte 2.0 (Etalab) : la source et sa date se citent dans l'app. Type 802 = « Salle de
// musculation/cardiotraining ». Un lieu y a plusieurs équipements : on regroupe par `inst_numero`, sa référence stable.
// La sortie : `{ source, maj, salles: [[référence, nom, ville, latitude, longitude]] }`, positions au centième de degré (environ 1 km : assez pour trier).

const fs = require('fs');
const path = require('path');

const ADRESSE = 'https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es/exports/json';
const CHAMPS = 'inst_numero,inst_nom,equip_nom,inst_adresse,new_name,equip_coordonnees,inst_part_type_filter';
const SORTIE = path.join(__dirname, '..', '..', 'v2', 'salles', 'france.json');
const LIBELLE_MAX = 60;   // `sessions.salle`

const plier = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

// Des lieux où l'on n'entre pas librement : prison, école (des mineurs), caserne, hôpital.
const TYPES_FERMES = /scolaire|p[ée]nitentiaire|CREPS/i;
const NOMS_FERMES = /\b(maison d arret|penitentiaire|centre de detention|prison|ecole|college|lycee|caserne|pompiers?|gendarmerie|police|militaire|sdis|hopital|clinique|ehpad|readaptation|reeducation|crs)\b/;

// Le nom d'une enseigne, comme elle l'écrit : le recensement l'écrit de plusieurs façons, une recherche doit en trouver une.
const ENSEIGNES = { 'basic fit': 'Basic-Fit', 'basic fit ii': 'Basic-Fit', 'l orange bleue': 'L’Orange Bleue', 'orange bleue': 'L’Orange Bleue', 'fitness park': 'Fitness Park',
  'keep cool': 'Keep Cool', 'keepcool': 'Keep Cool', 'magic form': 'Magic Form', 'on air': 'On Air' };
const PETITS = /^(de|du|des|la|le|les|et|en|au|aux|sur|sous|a|à)$/;
function nomPropre(brut) {
  const nom = String(brut || '').replace(/['`´]/g, '’').replace(/\s+/g, ' ').trim();
  const enseigne = ENSEIGNES[plier(nom)];
  if (enseigne) return enseigne;
  const debut = /^(basic[ -]?fit(?: ii)?)\b\s*(.+)$/i.exec(nom);
  if (debut) return ENSEIGNES['basic fit'] + ' ' + nomPropre(debut[2]);
  if (nom !== nom.toUpperCase()) return nom.charAt(0).toUpperCase() + nom.slice(1);
  // Tout en capitales : une majuscule par mot ; un sigle (sans voyelle, un chiffre, ou des points) reste comme il est.
  return nom.toLowerCase().split(' ').map((m, i) => {
    if (!/[aeiouyàâäéèêëîïôöùûü]/.test(m) || /[\d.]/.test(m)) return m.toUpperCase();
    if (i && PETITS.test(m)) return m;
    return m.replace(/(^|[-’(/])([a-zà-ÿ])/g, (x, a, b) => a + b.toUpperCase());
  }).join(' ');
}
const ville = (v) => String(v || '').replace(/ Arrondissement$/, '').trim();
// La voie, pour départager deux salles du même nom dans la même ville : « rue de Pfastatt ».
function voie(a) {
  const v = String(a || '').replace(/\s+/g, ' ').replace(/^\s*[\d\s,/àet-]*(bis|ter)?\s*,?\s*/i, '').replace(/[\d,(].*$/, '').replace(/[\s-]+$/, '').trim();
  const w = v === v.toUpperCase() ? nomPropre(v) : v;
  return w.charAt(0).toLowerCase() + w.slice(1);
}

function fabriquer(lignes, jour) {
  const lieux = new Map();
  lignes.forEach((x) => {
    const nom = x.inst_nom || x.equip_nom;
    if (!x.inst_numero || !nom || !x.new_name || !x.equip_coordonnees) return;
    if (TYPES_FERMES.test((x.inst_part_type_filter || []).join(' ')) || NOMS_FERMES.test(plier(nom))) return;
    if (!lieux.has(x.inst_numero)) lieux.set(x.inst_numero, { ref: x.inst_numero, nom: nomPropre(nom), ville: ville(x.new_name), voie: voie(x.inst_adresse), lat: x.equip_coordonnees.lat, lon: x.equip_coordonnees.lon });
  });
  // Même nom, même ville : la même voie (ou aucune voie connue) est la même salle, déclarée deux fois ; une autre voie se dit dans le nom.
  const groupes = new Map();
  Array.from(lieux.values()).sort((a, b) => (a.ref < b.ref ? -1 : 1)).forEach((s) => {
    const cle = plier(s.nom) + '|' + plier(s.ville);
    if (!groupes.has(cle)) groupes.set(cle, []);
    const g = groupes.get(cle);
    if (!g.some((y) => plier(y.voie) === plier(s.voie))) g.push(s);
  });
  const salles = [], vus = new Set();
  groupes.forEach((g) => {
    const nommees = g.length > 1 ? g.filter((s) => s.voie) : g;
    nommees.forEach((s) => {
      const place = LIBELLE_MAX - s.ville.length - 2;
      let nom = nommees.length > 1 ? s.nom + ' ' + s.voie : s.nom;
      if (nom.length > place) nom = nom.slice(0, place - 1).trim() + '…';
      const cle = plier(nom + ' ' + s.ville);
      if (vus.has(cle)) return;
      vus.add(cle);
      salles.push([s.ref, nom, s.ville, Math.round(s.lat * 100) / 100, Math.round(s.lon * 100) / 100]);
    });
  });
  salles.sort((a, b) => a[2].localeCompare(b[2], 'fr') || a[1].localeCompare(b[1], 'fr'));
  return { source: 'Recensement des équipements sportifs, ministère chargé des Sports (Licence Ouverte 2.0)', maj: jour, salles };
}

async function lire(fichier) {
  if (fichier) return JSON.parse(fs.readFileSync(fichier, 'utf8'));
  const r = await fetch(ADRESSE + '?' + new URLSearchParams({ where: 'equip_type_code="802"', select: CHAMPS }));
  if (!r.ok) throw new Error('recensement : ' + r.status);
  return r.json();
}

module.exports = { fabriquer, nomPropre, voie, plier };

if (require.main === module) {
  lire(process.argv[2]).then((lignes) => {
    const f = fabriquer(lignes, new Date().toISOString().slice(0, 10));
    if (f.salles.length < 3000) throw new Error('trop peu de salles (' + f.salles.length + ') : le fichier n’est pas remplacé');
    fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
    fs.writeFileSync(SORTIE, '{"source":' + JSON.stringify(f.source) + ',"maj":"' + f.maj + '","salles":[\n' + f.salles.map((s) => JSON.stringify(s)).join(',\n') + '\n]}\n');
    console.log(f.salles.length + ' salles, ' + Math.round(fs.statSync(SORTIE).size / 1024) + ' Ko');
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
