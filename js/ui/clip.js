// clip.js — разметка ролика без звука: на карточке работы и в кейсе. Кто и когда играет, решает js/fx/video.js.
// Файл грузится, только когда ролик на экране; до этого и при «меньше движения» виден постер.
import { icon } from '../icons.js';
import { t } from '../i18n.js';

// ctl — кнопка паузы (в кейсе; на карточке ролик внутри ссылки, там кнопки нет)
export const clip = (src, poster, label, ctl = false) =>
  `<video data-clip data-src="${src}" poster="${poster}" aria-label="${label.replace(/"/g, '&quot;')}" muted loop playsinline preload="none" disablepictureinpicture></video>${ctl
    ? `<button class="icon-btn raised clip-b" data-clip-b aria-label="${t('ui.pause')}">${icon('pause')}</button>` : ''}`;
