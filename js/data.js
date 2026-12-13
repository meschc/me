// data.js — всё содержимое сайта, которое меняется: работы, дерево, ссылки.
// Тексты пишет Кирилл; здесь только данные, без разметки.

export const me = {
  name: 'Кирилл Мещеряков',
  role: 'Дизайнер и разработчик',
  about: 'Проектирую интерфейсы и сам воплощаю их в коде, до рабочего продукта. Сейчас строю Уклад, систему управления складом.',
  telegram: 'https://kirillmeschc.t.me',
  email: 'kirillmeschc@gmail.com',
  // как звучит имя; если появятся записи голоса — положить в audio/ и указать здесь
  say: { ru: 'Кирилл Мещеряков', en: 'Kirill Meshcheryakov', hint: 'Ки-рилл Ме-ще-ря-ков', audio: { ru: null, en: null } },
};

export const socials = [
  { title: 'Telegram', href: 'https://kirillmeschc.t.me' },
  { title: 'Телеканал', href: 'https://themeschc.t.me' },
  { title: 'GitHub', href: 'https://github.com/meschc' },
  { title: 'X', href: 'https://x.com/kirillmeschc' },
];

// kind — фильтр на главной; case — есть страница кейса; href — внешняя ссылка
export const works = [
  {
    id: 'uklad', title: 'Уклад', icon: 'warehouse', logo: 'img/logo-uklad.svg', logoTile: true, kind: 'product', case: true,
    lead: 'Система управления складом, которой можно пользоваться без обучения',
    desc: 'План стеллажей, задания, экран ТСД и кабинет продавца в одном продукте. Заказы с маркетплейсов сами приходят в задания.',
    rows: [['Роль', 'Продукт целиком'], ['Период', '2026, в работе'], ['Стек', 'Figma · React · Node']],
    img: 'img/uk-plan.webp', shots: ['img/uk-plan.webp', 'img/uk-tasks.webp', 'img/uk-goods.webp', 'img/uk-seller.webp'],
    href: 'https://u-klad.ru/app/', hrefLabel: 'u-klad.ru/app',
  },
  {
    id: 'mind', title: 'Мысль', icon: 'waypoints', logo: 'img/logo-mind.svg', kind: 'lab',
    lead: 'Генератор философских терминов с живыми схемами',
    desc: 'Каждое понятие рисуется своим движком: кривые, фракталы, клеточные автоматы, частицы. Карточку можно сохранить в 9:16.',
    rows: [['Роль', 'Идея, дизайн, код'], ['Схем', '124']],
    img: 'img/mind.webp', shots: ['img/mind.webp', 'img/mind-2.webp'], href: 'https://create.kirmesch.ru/mind/', hrefLabel: 'create.kirmesch.ru/mind',
  },
  {
    id: 'cover', title: 'Генератор обложек', icon: 'book-open', kind: 'lab',
    lead: 'Реалистичные книжные обложки по ISBN',
    desc: 'Находит книгу по номеру и собирает обложку как в iBooks: корешок, блик, тень.',
    rows: [['Роль', 'Дизайн и код']],
    img: 'img/cover.webp', pos: 'center top', href: 'https://create.kirmesch.ru/cover.html', hrefLabel: 'create.kirmesch.ru/cover',
  },
  {
    id: 'marvel', title: 'Карта Marvel', icon: 'map', kind: 'lab',
    lead: 'Мультивселенная Marvel как граф',
    desc: '370 персонажей и 790 связей между ними. Можно найти героя и пройти по его связям.',
    rows: [['Роль', 'Данные, дизайн, код'], ['Связей', '790']],
    img: 'img/marvel.webp', shots: ['img/marvel.webp', 'img/marvel-2.webp'], href: 'https://marvel.kirmesch.ru/', hrefLabel: 'marvel.kirmesch.ru',
  },
  {
    id: 'widgets', title: 'Виджеты', icon: 'layout-grid', kind: 'lab',
    lead: 'Челлендж «30 виджетов за 30 дней», шестнадцать готовых',
    desc: 'Челлендж Вовы Краса из Design30: каждый день новое задание, его придумывал ChatGPT. Тренировка на маленьком формате, где важна каждая деталь. Описания из моих постов в X.',
    img: 'img/widgets.webp', shots: ['img/widgets.webp', 'img/widgets-2.webp'],
    gallery: [
      ['01', 'Погода. Первое задание челленджа'],
      ['02', 'Тамагочи. Задание не понравилось, но вышло мило'],
      ['03', 'Батарейки, по мотивам Nothing'],
      ['04', 'Таймер-медитация: змейка по принципу помодоро'],
      ['05', 'Плеер: минимализм, Times New Roman и Arial'],
      ['07', 'Уровень громкости'],
      ['08', 'Траты: сколько можно потратить сегодня, чтобы дотянуть до даты'],
      ['09', 'Время в двух городах'],
      ['10', 'Погода-камень: странное задание, решил через типографику'],
      ['11', 'Таймер по мотивам TimeTimer'],
      ['12', 'Шаги до дневной цели'],
      ['13', 'Neuralink: подключение к телефону или ноутбуку'],
      ['14', 'Браузер Arc'],
      ['15', 'Разминка: сколько минут осталось'],
      ['16', 'Экранное время по мотивам Duolingo'],
      ['17', 'Социальный рейтинг'],
    ].map(([n, t]) => ({ src: `img/w/w${n}.webp`, n: +n, t, big: { '01': 'big', '05': 'big r', '11': 'big end', '16': 'big end' }[n] })),
    href: 'https://x.com/kirillmeschc', hrefLabel: 'посты в X',
    rows: [['Роль', 'Дизайн, моушн'], ['Виджетов', '16']],
  },
];

export const kinds = [
  { id: 'all', title: 'Все' },
  { id: 'product', title: 'Продукт' },
  { id: 'lab', title: 'Эксперименты' },
];

// дерево слева: папки и файлы; route — куда ведёт, href — наружу
export const tree = [
  { id: 'home', title: 'Главная', icon: 'house', route: '' },
  { id: 'works', title: 'Работы', folder: true, open: true, children: works.map((w) => ({ id: w.id, title: w.title, icon: w.icon, route: w.id })) },
  { id: 'me', title: 'Обо мне', folder: true, open: true, children: [
    { id: 'about', title: 'Кто я', icon: 'user', route: 'about' },
    { id: 'contacts', title: 'Контакты', icon: 'at-sign', route: 'contacts' },
    { id: 'cv', title: 'Резюме', icon: 'file-text', href: 'cv.html' },
  ] },
];

export const workById = (id) => works.find((w) => w.id === id);
