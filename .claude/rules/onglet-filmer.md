---
paths:
  - "v2/filmer/**"
  - "tests/unit/v2-filmer.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-onglet-filmer.md"
---

# L'essai « Filmer »

`v2/filmer/` (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-onglet-filmer.md`) est une page À PART et un ESSAI, visible seulement sur le téléphone
où il est allumé. Elle seule ouvre la caméra et a `wasm-unsafe-eval` : ne jamais ouvrir l'un ou l'autre pour l'app. Rien n'en sort (ni réseau, ni
base, ni coach) ; elle dit des faits, jamais un jugement du geste. Un placement s'ajoute par mouvement et matériel, avec sa preuve. Test :
`tests/unit/v2-filmer.test.js`.
