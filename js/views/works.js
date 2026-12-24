// works.js — страница всех работ /works/: тот же блок работ, что на главной (home.js worksSection), но с заголовком страницы
import { shown } from '../data.js';
import { t } from '../i18n.js';
import { worksSection } from './home.js';

export const title = () => t('nav.works');

export const html = () => worksSection({ title: t('nav.works'), sub: t('ui.worksSub', { n: shown().length }), h: 'h1', wide: true });
