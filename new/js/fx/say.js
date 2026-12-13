// say.js — как звучит имя: запись голоса, если есть, иначе синтез речи браузера (ru / en)
import { $$ } from '../core/env.js';
import { me } from '../data.js';

const voice = (lang) => speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));

export function initSay(root) {
  const btns = $$('[data-say]', root);
  const can = 'speechSynthesis' in window;
  btns.forEach((b) => {
    const lang = b.dataset.say, file = me.say.audio[lang];
    if (!file && !can) { b.hidden = true; return; }
    b.addEventListener('click', () => {
      const done = () => b.classList.remove('speaking');
      b.classList.add('speaking');
      if (file) { const a = new Audio(file); a.onended = done; a.play().catch(done); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(me.say[lang]);
      u.lang = lang === 'ru' ? 'ru-RU' : 'en-US';
      u.voice = voice(lang) || null;
      u.rate = 0.9;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
    });
  });
}
