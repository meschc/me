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

// версия сайта: растёт с каждым влитым PR; updated — дата последней выкладки
export const site = { version: '1.14', updated: '2026-12-13' };

export const socials = [
  { title: 'Telegram', href: 'https://kirillmeschc.t.me' },
  { title: 'Телеканал', href: 'https://themeschc.t.me' },
  { title: 'GitHub', href: 'https://github.com/meschc' },
  { title: 'X', href: 'https://x.com/kirillmeschc' },
  { title: 'Layers', href: 'https://layers.to/kirill' },
];

// kind — фильтр на главной; case — есть страница кейса; href — внешняя ссылка
export const works = [
  {
    id: 'uklad', title: 'Уклад', icon: 'warehouse', logo: 'img/logo-uklad.svg', logoTile: true, kind: 'product', case: true,
    lead: 'Система управления складом, которой можно пользоваться без обучения',
    desc: 'План стеллажей, задания, экран ТСД и кабинет продавца в одном продукте. Заказы с маркетплейсов сами приходят в задания.',
    rows: [['Роль', 'Продукт целиком'], ['Год', '2026, в работе'], ['Стек', 'Figma · React · Node']],
    updated: '2026-12-13', status: 'Актуален',
    img: 'img/uk-plan.webp', shots: ['img/uk-plan.webp', 'img/uk-tasks.webp', 'img/uk-goods.webp', 'img/uk-seller.webp'],
    href: 'https://u-klad.ru/app/', hrefLabel: 'u-klad.ru/app',
  },
  {
    id: 'mind', title: 'Мысль', icon: 'waypoints', logo: 'img/logo-mind.svg', kind: 'lab',
    lead: 'Генератор философских терминов с живыми схемами',
    desc: 'Каждое понятие рисуется своим движком: кривые, фракталы, клеточные автоматы, частицы. Карточку можно сохранить в 9:16.',
    rows: [['Роль', 'Идея, дизайн, код'], ['Год', '2026'], ['Схем', '124']],
    img: 'img/mind.webp', shots: ['img/mind.webp', 'img/mind-2.webp'], href: 'https://create.kirmesch.ru/mind/', hrefLabel: 'create.kirmesch.ru/mind',
  },
  {
    id: 'cover', title: 'Генератор обложек', icon: 'book-open', kind: 'lab',
    lead: 'Обложка книги из картинки или из названия и автора',
    desc: 'Загружаешь картинку или пишешь название и автора, генератор собирает обложку как в iBooks: корешок, блик, тень. Попробовать можно прямо здесь.',
    rows: [['Роль', 'Дизайн и код'], ['Год', '2025–2026']],
    embed: 'https://create.kirmesch.ru/cover.html',
    img: 'img/cover.webp', pos: 'center top', href: 'https://create.kirmesch.ru/cover.html', hrefLabel: 'create.kirmesch.ru/cover',
  },
  {
    id: 'marvel', title: 'Карта Marvel', icon: 'map', kind: 'lab',
    lead: 'Мультивселенная Marvel как граф',
    desc: '370 персонажей и 790 связей между ними. Можно найти героя и пройти по его связям.',
    rows: [['Роль', 'Данные, дизайн, код'], ['Год', '2026'], ['Связей', '790']],
    img: 'img/marvel.webp', shots: ['img/marvel.webp', 'img/marvel-2.webp'], href: 'https://marvel.kirmesch.ru/', hrefLabel: 'marvel.kirmesch.ru',
  },
  {
    id: 'books', title: 'Библиотека', icon: 'library', kind: 'lab',
    lead: 'Личная библиотека с оценками и метками',
    desc: 'Каталог моих книг: что прочитал, что прослушал и что ещё ждёт на полке. Фильтры по статусу, оценке, меткам и формату, данные живут в Google-таблице.',
    rows: [['Роль', 'Дизайн и код'], ['Год', '2025–2026'], ['Книг', '68 на декабрь 2026']],
    img: 'img/library.webp', shots: ['img/library.webp', 'img/library-2.webp'], href: 'https://kirmesch.ru/library', hrefLabel: 'kirmesch.ru/library',
  },
  {
    id: 'posters', title: 'Постеры', icon: 'images', kind: 'lab',
    lead: 'Серия праздничных постеров',
    desc: 'Один образ и короткая подпись на каждый праздник.',
    rows: [['Постеров', '6']],
    img: 'img/posters.webp',
    // [файл, праздник, дата: 'ММ-ДД', 'last-sun-11' (последнее воскресенье ноября) или null]
    posters: [['valentine', 'С Днём святого Валентина', '02-14'], ['women', 'С Международным женским днём', '03-08'], ['april', 'С 1 апреля', '04-01'],
      ['cosmos', 'С днём космонавтики', '04-12'], ['mother', 'С Днём матери', 'last-sun-11'], ['birthday', 'С днём рождения', null]],
  },
  {
    id: 'widgets', title: 'Виджеты', icon: 'layout-grid', kind: 'lab',
    lead: 'Челлендж «30 виджетов за 30 дней»: 15 лучших',
    desc: 'Челлендж <a class="ln" href="https://www.vovakrasilnikov.com/" target="_blank" rel="noopener">Вовы Красильникова</a> из Design30: каждый день новое задание, его придумывал ChatGPT. Тренировка на маленьком формате, где важна каждая деталь.',
    img: 'img/widgets.webp', shots: ['img/widgets.webp', 'img/widgets-2.webp'],
    gallery: [
      ['01', 'Погода. Первое задание челленджа', 'Начал челлендж Вовы Красильникова: 30 виджетов за 30 дней, задания придумывает ChatGPT. Это первое.', ['several', 'full']],
      ['03', 'Батарейки, по мотивам Nothing', 'Виджет батареек по мотивам Nothing. А следом 3.5/30: те же батарейки, но визуально максимально сложно, для любителей математики. Ответ: 45%.', ['several', 'alt', 'zoom2', 'full', 'full2']],
      ['04', 'Таймер-медитация: змейка по принципу помодоро', 'Задание: таймер с чем-то медитативным. Я сделал змейку, работает по принципу помодоро.', ['several', 'full']],
      ['05', 'Плеер: минимализм, Times New Roman и Arial', 'Музыкальный плеер. Выбрал минимализм, Times New Roman и Arial: очень люблю Times New Roman в проектах.', ['several', 'full']],
      ['07', 'Уровень громкости', 'Виджет уровня громкости вокруг.', ['several', 'full']],
      ['08', 'Траты: сколько можно потратить сегодня, чтобы дотянуть до даты', 'Указываешь сумму и дату, до которой её нужно растянуть, а виджет говорит, сколько можно тратить в день.', ['several', 'full']],
      ['09', 'Время в двух городах', 'Виджет времени: Москва и Нью-Йорк на одной шкале.', ['several', 'full']],
      ['10', 'Погода-камень: странное задание, решил через типографику', 'Погодный камень. Задание показалось очень странным, поэтому решил его через типографику.', ['several', 'full']],
      ['11', 'Таймер по мотивам TimeTimer', 'Таймер по мотивам TimeTimer.', ['several', 'full']],
      ['12', 'Шаги до дневной цели', 'Виджет шагов или любой другой активности: сколько осталось до цели.', []],
      ['13', 'Neuralink: подключение к телефону или ноутбуку', 'Устройство само по себе крутое, поэтому сделал простой виджет: подключиться к телефону или ноутбуку.', []],
      ['14', 'Браузер Arc', 'Виджет браузера Arc.', []],
      ['15', 'Разминка для глаз: сколько минут осталось', 'Разминка для глаз: напоминает, сколько минут осталось.', []],
      ['16', 'Экранное время по мотивам Duolingo', 'Экранное время по мотивам Duolingo.', []],
      ['17', 'Социальный рейтинг', 'Виджет социального рейтинга, в светлой и тёмной теме.', ['several', 'full']],
    ].map(([n, t, post, frames]) => ({ id: n, src: `img/w/w${n}.webp`, screen: `img/w/s/s${n}.webp`, n: +n, t, post, frames: frames.map((f) => `img/w/${n}/${f}.webp`) })),
    href: 'https://x.com/kirillmeschc', hrefLabel: 'посты в X',
    rows: [['Роль', 'Дизайн, моушн'], ['Виджетов', '15 из 30']],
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
  { id: 'blog', title: 'Блог', icon: 'newspaper', route: 'blog' },
  { id: 'me', title: 'Обо мне', folder: true, open: true, children: [
    { id: 'about', title: 'Кто я', icon: 'user', route: 'about' },
    { id: 'contacts', title: 'Контакты', icon: 'at-sign', route: 'contacts' },
    { id: 'cv', title: 'Резюме', icon: 'file-text', route: 'cv' },
  ] },
];

export const workById = (id) => works.find((w) => w.id === id);
