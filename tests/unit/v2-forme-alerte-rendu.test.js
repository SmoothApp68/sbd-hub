/** @jest-environment jsdom */
// 02/12/2026 (SEC-18, choix d'Aurélien) — la phrase d'alerte de « Ta semaine » en Forme est TOUJOURS visible : une petite ligne grise
// de la carte, hors du dépli « Pourquoi ces chiffres ? ».
global.self = global;
['modele', 'palier', 'profil', 'semaine', 'periode', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js'));
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;

function rendre() {
  const c = document.createElement('div');
  const vue = { forme: { renforcement: { libelle: 'Renforcement', texte: '2 séances' }, cardio: { libelle: 'Cardio', texte: '90 min', reste: '60 min encore' },
    pourquoi: 'Les repères de l’OMS.', alerte: 'ALERTE-TEST', surMasquer: () => {} } };
  Rendu.rendreSemaineForme(c, vue.forme);
  return c;
}

test('la phrase d’alerte est dans la carte, hors du dépli', () => {
  const c = rendre();
  const p = c.querySelector('[data-forme-semaine] .forme-alerte');
  expect(p).not.toBeNull();
  expect(p.textContent).toBe('ALERTE-TEST');
  expect(p.closest('details')).toBeNull();
});

test('témoin : le « pourquoi » reste dans le dépli', () => {
  const c = rendre();
  const d = c.querySelector('[data-forme-semaine] details.forme-pourquoi');
  expect(d).not.toBeNull();
  expect(d.textContent).toMatch(/Les repères de l’OMS/);
});

test('ce qu’elle vient d’ajouter se lit dans CETTE carte, avec « Annuler », juste avant le lien', () => {
  const c = document.createElement('div'), annuler = jest.fn();
  Rendu.rendreSemaineForme(c, { renforcement: { libelle: 'Renforcement', texte: '2 séances' },
    cardio: { libelle: 'Cardio', texte: '90 min', reste: '60 min encore', ajout: { libelle: 'Ajouter 10 min de vélo ›', surClic: () => {} } },
    fait: { texte: 'Ajouté : 10 min de vélo.', surAnnuler: annuler }, pourquoi: '…', alerte: '…', surMasquer: () => {} });
  const texte = c.querySelector('[data-forme-semaine]').textContent;
  expect(texte.indexOf('Ajouté : 10 min de vélo.')).toBeGreaterThan(-1);
  expect(texte.indexOf('Ajouté : 10 min de vélo.')).toBeLessThan(texte.indexOf('Ajouter 10 min de vélo'));
  [...c.querySelectorAll('button')].find((b) => b.textContent === 'Annuler').click();
  expect(annuler).toHaveBeenCalledTimes(1);
});

test('sans rien de fait, aucune ligne de plus', () => {
  expect(rendre().querySelector('.coach-pose')).toBeNull();
});
