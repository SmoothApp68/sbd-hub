'use strict';
// PR Z1 (11/12/2026, décision d'Aurélien) : la zone à ménager n'existe plus. La colonne `profiles.zones_a_menager` RESTE en base (aucun DROP
// sans l'accord d'Aurélien) mais plus aucun module de l'app ne la lit ni ne l'écrit : un compte qui en porte une reçoit le même programme.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');   // profil lit `THModele` à l'appel
const Profil = require('../../v2/js/profil.js');

const SRC = path.join(__dirname, '../../v2/js');
const lire = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

describe('la zone à ménager est retirée du produit', () => {
  test('⚠️ aucun module de v2/js ne nomme la colonne, hors le commentaire du Profil qui dit pourquoi elle reste', () => {
    fs.readdirSync(SRC).filter((f) => f.endsWith('.js')).forEach((f) => {
      const lignes = lire(f).split('\n').filter((l) => l.indexOf('zones_a_menager') >= 0 && !/^\s*\/\//.test(l));
      expect({ f, lignes }).toEqual({ f, lignes: [] });
    });
  });
  test('le Profil n’expose ni la liste, ni le geste, ni la validation des zones à ménager', () => {
    ['ZONES_A_MENAGER', 'zonesAMenagerValides', 'basculerZone', 'libelleDesZones', 'PHRASE_ZONES'].forEach((k) => expect(Profil[k]).toBeUndefined());
    expect(Profil.CHAMPS_ECRITS).not.toContain('zones_a_menager');
  });
  test('les zones RAIDES restent (une autre notion)', () => {
    expect(Profil.ZONES_RAIDES).toBeDefined();
    expect(typeof Profil.basculerZoneRaide).toBe('function');
  });
  test('⚠️ un profil qui porte encore une zone en base : `preparerChamps` ne l’écrit pas', () => {
    const champs = Profil.preparerChamps({ zones_a_menager: ['genou'] }, { zones_a_menager: ['genou'] }, '2026-12-12T10:00:00.000Z') || {};
    expect(Object.keys(champs)).not.toContain('zones_a_menager');
  });
});
