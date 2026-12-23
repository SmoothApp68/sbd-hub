// Le menu « Partager » d'Android poste un fichier sur `/partage` : c'est le service worker de l'app qui le reçoit, sur le téléphone.
// Ici n'arrive que le cas où il n'est pas encore installé. Le fichier n'est ni lu ni gardé : on ouvre l'app, qui le redemande.
export function onRequestPost({ request }) {
  const enveloppe = /^\d{1,3}$/.exec(new URL(request.url).searchParams.get('enveloppe') || '');
  return new Response(null, { status: 303, headers: { Location: '/?lancer=partage' + (enveloppe ? '&enveloppe=' + enveloppe[0] : ''), 'Cache-Control': 'no-store' } });
}
