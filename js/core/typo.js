// typo.js — правило Кирилла из lab/mind: висячие предлоги и союзы склеиваем со следующим словом
// неразрывным пробелом, тире не оставляем в начале строки
const SHORT = 'в|во|к|ко|с|со|у|о|об|от|до|из|за|на|по|не|ни|и|а|но|да|или|для|над|под|при|про|без|как|что';
const AFTER_SHORT = new RegExp(`(?<![\\p{L}\\p{N}-])(${SHORT})[ \\t]+(?=\\S)`, 'giu');
const BEFORE_DASH = /[ \t]+(?=[—–])/g;
const NBSP = ' ';

export const typo = (s) => (s ? String(s).replace(AFTER_SHORT, `$1${NBSP}`).replace(BEFORE_DASH, NBSP) : s);

export function typoDom(root = document.body) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('script, style, input, .tree') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  while (walk.nextNode()) walk.currentNode.textContent = typo(walk.currentNode.textContent);
}
