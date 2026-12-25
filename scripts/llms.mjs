// llms.mjs — llms.txt для языковых моделей (формат llmstxt.org): /llms.txt и /llms-full.txt по-русски, /en/… по-английски.
// llms.txt — кто такой Кирилл и карта сайта ссылками; llms-full.txt — те же разделы с полными текстами страниц и кейсов.
// Своих текстов здесь нет: всё берётся из словаря (i18n), js/data.js, content/<язык>/*.md и блога. Запускает scripts/build.mjs.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export async function buildLlms({ ROOT, SITE, link, write }) {
  const i18n = await import('../js/i18n.js');
  const { t } = i18n;
  const { shown, liveHref, me, socials, cv } = await import('../js/data.js'), works = shown();
  const { experience } = await import('../js/views/parts.js');
  const blog = await import('../js/views/blog.js');

  // HTML из словаря и текстов → Markdown: ссылки становятся [текст](адрес), остальные теги убираются
  const abs = (href, l) => (/^https?:/.test(href) ? href : /^\/([\w-]+\/)?$/.test(href) ? link(href.replace(/\//g, ''), l) : `${SITE}/${href.replace(/^\//, '')}`);
  const text = (h, l) => String(h)
    .replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, href, txt) => `[${txt.replace(/<[^>]+>/g, '')}](${abs(href, l)})`)
    .replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const rows = (list, l) => list.map(([k, v]) => `- ${k}: ${text(v, l)}`).join('\n');

  // длинный текст страницы: content/<язык>/<имя>.md (нет перевода — русский), приведённый к чистому Markdown
  const page = (name, l) => {
    const own = join(ROOT, `content/${l}/${name}.md`), ruf = join(ROOT, `content/ru/${name}.md`);
    const f = existsSync(own) ? own : existsSync(ruf) ? ruf : null;
    if (!f) return '';
    return readFileSync(f, 'utf8').replace(/\r/g, '')
      .replace(/<!--[\s\S]*?-->\n*/g, '')
      .replace(/\{\{experience\}\}/g, experience(f === ruf))
      .split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b && !b.startsWith('> ')) // пометки-черновики на сайт не выводятся
      .map((b) => {
        if (/^<div class="facts/.test(b)) return [...b.matchAll(/<b>([\s\S]*?)<\/b><span>([\s\S]*?)<\/span>/g)].map(([, n, s]) => `- **${n}** ${s}`).join('\n');
        if (/^<div class="embed/.test(b)) return '';
        if (/^<figure/.test(b)) {
          const imgs = [...b.matchAll(/<img [^>]*src="([^"]+)"[^>]*alt="([^"]*)"/g)].map(([, src, alt]) => `![${alt}](${abs(src, l)})`);
          const cap = b.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1];
          return [...imgs, cap ? `*${text(cap, l)}*` : ''].filter(Boolean).join('\n');
        }
        if (b.startsWith(':::compare')) return [...[...b.matchAll(/^!\[([^\]]*)\]\((\S+)\s+(\S+)\)$/gm)].flatMap(([, alt, was, now]) => [`![${alt}: ${t('ui.before')}](${abs(was, l)})`, `![${alt}: ${t('ui.after')}](${abs(now, l)})`]), `*${b.split('\n')[0].slice(10).trim()}*`].join('\n');
        if (b.startsWith(':::review ')) { const [who, ...rest] = b.split('\n'); return `> ${rest.join(' ')}\n> — ${who.slice(10).trim()}`; }
        return text(b
          .replace(/^(#{2,3}\s+.+?)\s+\{[^}]*\}$/gm, '$1')
          .replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, img, txt, href) => `${href.endsWith('.mp4') ? '' : img}[${txt}](${abs(href, l)})`), l); // ролик — ссылкой, а не картинкой
      })
      .filter(Boolean).join('\n\n')
      // заголовки текста на уровень ниже: верхние уровни заняты разделами файла
      .replace(/^(#{2,3}) /gm, (m, h) => `##${h} `);
  };

  const posts = await blog.visible();
  const day = (d) => String(d || '').slice(0, 10);
  const extArts = existsSync(join(ROOT, 'blog/articles.json')) ? JSON.parse(readFileSync(join(ROOT, 'blog/articles.json'), 'utf8')) : [];

  for (const l of ['en', 'ru']) {
    await i18n.useLang(l);
    // статьи, как на /blog/: посты канала с тегом #статья и тексты на других площадках, новые сверху
    const arts = [...posts.filter((p) => p.html.includes('#статья')).map((p) => ({ title: p.title || t('ui.untitled'), date: p.date, url: link(`blog/${p.id}`), source: t('socials.Телеканал'), post: p })), ...extArts]
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const kinds = ['product', 'lab', 'client', 'archive'];
    const group = (k) => works.filter((w) => (w.archive ? 'archive' : w.kind) === k);
    const head = `# ${me.name}\n\n> ${t('ui.aboutSub', { role: me.role })}. ${me.about}\n\n${page('home', l)}`;
    const contacts = [`- ${t('ui.mail')}: ${me.email}`, ...socials.map((s) => `- [${s.title}](${s.href})`)].join('\n');
    const cvLinks = `- [${t('ui.cvTitle')}](${link('cv', l)}): ${text(t('ui.cvSub'), l)}\n- [${t('ui.cvDownload')}](${SITE}/${cv.pdf[l] || cv.pdf.ru})`;
    const blogLine = `- [${t('ui.blog')}](${link('blog', l)}): ${text(t('ui.blogSub'), l)}`;
    const other = l === 'ru' ? `- [English](${SITE}/en/llms.txt)` : `- [Русский](${SITE}/llms.txt)`;

    const index = [head,
      `## ${t('nav.works')}`,
      ...kinds.map((k) => `### ${t(`kinds.${k}`)}\n\n${group(k).map((w) => `- [${w.title}](${link(w.id, l)}): ${w.lead}`).join('\n')}`),
      `## ${t('nav.me')}\n\n- [${t('ui.aboutTitle')}](${link('about', l)}): ${t('ui.aboutSub', { role: me.role })}\n${cvLinks}\n- [${t('ui.room')}](${SITE}/homepage/)`,
      `## ${t('nav.contacts')}\n\n${t('ui.contactsSub')}.\n\n${contacts}`,
      `## ${t('nav.blog')}\n\n${blogLine}\n${arts.map((a) => `- [${a.title}](${a.url}): ${a.source}, ${day(a.date)}`).join('\n')}`,
      `## Optional\n\n- [llms-full.txt](${SITE}${l === 'en' ? '/en' : ''}/llms-full.txt)\n${other}`,
    ].join('\n\n') + '\n';

    // полная версия: каждая работа — шапка (описание и свойства) и текст кейса, если он есть
    const workFull = (w) => [`### ${w.title}`, link(w.id, l), `${w.lead}. ${text(w.desc || '', l)}`.trim(),
      [...(w.rows || []).map(([k, v]) => `- ${k}: ${text(v, l)}`), ...(w.href ? [`- ${t('ui.live')}: ${liveHref(w)}`] : [])].join('\n'), w.case ? page(w.id, l) : ''].filter(Boolean).join('\n\n');
    const cvFull = [`### ${t('cv.h.summary')}`, t('cv.summary'), `### ${t('cv.h.skills')}`, t('cv.skills').map((s) => `- ${s}`).join('\n'),
      `### ${t('cv.h.jobs')}`, ...t('cv.jobs').map((j) => `**${j.title}**, ${j.period}\n\n${j.items.map((i) => `- ${text(i, l)}`).join('\n')}`),
      `### ${t('cv.h.awards')}`, t('cv.awards').map((a) => `- ${a}`).join('\n'), `### ${t('cv.h.edu')}`, t('cv.edu')].join('\n\n');
    const artFull = (a) => a.post
      ? `### ${a.title}\n\n${a.url} · ${day(a.date)}\n\n${text(a.post.html, l).trim()}`
      : `### ${a.title}\n\n${a.url} · ${a.source}, ${day(a.date)}`;

    const full = [head,
      `## ${t('nav.about')}\n\n${link('about', l)}\n\n${page('about', l)}\n\n${rows(t('about.rows'), l)}`,
      `## ${t('nav.works')}`, ...works.map(workFull),
      `## ${t('nav.cv')}\n\n${cvLinks}\n\n${cvFull}`,
      `## ${t('nav.contacts')}\n\n${t('ui.contactsSub')}.\n\n${contacts}`,
      `## ${t('ui.sorts.articles')}\n\n${blogLine}`, ...arts.map(artFull),
    ].join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n') + '\n';

    const dir = l === 'en' ? 'en/' : '';
    write(`${dir}llms.txt`, index);
    write(`${dir}llms-full.txt`, full);
  }
  await i18n.useLang('ru');
}
