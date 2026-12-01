#!/usr/bin/env node
// v2-atelier/animations/outils/familles.js — les animations en 4 lots équilibrés pour 4 relecteurs, par famille de geste,
// les plus faites en tête.   node v2-atelier/animations/outils/familles.js [sortie]  (défaut /home/claude/anim/familles.json)
'use strict';
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'../../..');const M=require(path.join(R,'v2/js/mouvement.js'));
const SORTIE=process.argv[2]||'/home/claude/anim/familles.json';
const slugs=Object.keys(M.CATALOGUE);
const versions=fs.readdirSync(path.join(R,'v2/mouvements')).filter(f=>f.includes('--'));
const r=(re)=>s=>re.test(s);
const ISO=r(/^(curl|extension_triceps|extension_des_triceps|extensions?_triceps|skullcrusher|kickback_triceps|reverse_grip_triceps|elevation_laterale|elevation_frontale|elevation_disque|extension_poignets|extension_mollets|descente_excentrique_mollet|presse_mollets|abduction_hanche|adduction_hanche)/);
const CORE=r(/^(crunch|planche|gainage|releve|rotation_russe|battements|dead_bug|hollow|l_sit|v_up|v_sit|poirier|abdos|abdominaux|chandelle|toucher_orteils|sit_up|flexion_laterale|etirement|pike_flexion|burpee|suspension|tapis_roulant|escaliers)/);
const JAMBES=r(/(squat|fente|step_up|presse_a_cuisses|presse_cuisses|extension_jambes|leg_extension|extensions_une_jambe|leg_curl|hip_thrust|pont_fessier|souleve|good_morning|flexion_buste|hyperextension|extension_dos|jefferson|swing|kickback_fessier|kickbacks_poulie|rear_kick|chaise_murale|hack_squat|tirage_entre_jambes|epaule_jete)/);
const POUSSE=r(/(developpe|presse_au_sol|presse_epaules|pompes|dips|chest_press|ecarte(?!_inverse)|ecartes|spoto)/);
const TIRE=r(/(traction|rowing|tirage|pull_over|shrug|oiseau|face_pull|ecarte_inverse|muscle_up|seal_row|elevation_y)/);
const lots={jambes:[],poussees:[],tirages:[],autres:[]};
for(const s of slugs){let l= CORE(s)?'autres': ISO(s)?'autres': JAMBES(s)?'jambes': POUSSE(s)?'poussees': TIRE(s)?'tirages':'autres';lots[l].push(s);}
// rééquilibrage : l'isolation des bras qui pousse (triceps, élévations d'épaule) va aux poussées ; les suspensions aux tirages
const TRI=r(/^(extension_triceps|extension_des_triceps|skullcrusher|kickback_triceps|reverse_grip_triceps|elevation_laterale|elevation_frontale|elevation_disque)/);
const SUSP=r(/^suspension/);
lots.autres=lots.autres.filter(s=>{if(TRI(s)){lots.poussees.push(s);return false;}if(SUSP(s)){lots.tirages.push(s);return false;}return true;});
const TOP=['squat_barre','developpe_couche_barre','souleve_de_terre_barre','developpe_militaire_barre','tractions','rowing_penche_barre','planche','pompes','shrug_haltere'];
const noms={jambes:'Jambes et hanches',poussees:'Poussées',tirages:'Tirages',autres:'Abdos, gainage, figures, mobilité, isolation'};
const out={genere:new Date().toISOString(),source:'v2/js/mouvement.js (CATALOGUE) + v2/mouvements/*--*.json (versions)',
 regle:'4 lots par famille de geste ; en tête de chaque lot, les exercices les plus faits (usage connu), puis l’ordre du CATALOGUE ; une version <slug>--<v>.json suit son slug.',
 plusFaits:TOP,lots:[]};
let total=0;
for(const k of ['jambes','poussees','tirages','autres']){let L=lots[k];const tete=TOP.filter(s=>L.includes(s));L=tete.concat(L.filter(s=>!tete.includes(s)));
 const avecV=[];L.forEach(s=>{avecV.push(s);versions.filter(v=>v.startsWith(s+'--')).forEach(v=>avecV.push(v));});
 total+=avecV.length;out.lots.push({famille:noms[k],nombre:avecV.length,plusFaitsEnTete:tete,slugs:avecV});}
out.total=total;
fs.writeFileSync(SORTIE,JSON.stringify(out,null,1));
console.log(out.lots.map(l=>l.famille+' '+l.nombre+' tête '+l.plusFaitsEnTete.join(',')).join('\n'),'\ntotal',total);
