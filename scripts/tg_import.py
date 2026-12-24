#!/usr/bin/env python3
"""tg_import.py — забирает посты публичного канала с t.me/s/<канал> в blog/posts.json, фото и видео в blog/media/.

Запуск: python3 scripts/tg_import.py [канал]. Новые посты дописываются; у старых обновляются
реакции и текст (правка в канале, например добавленный тег #статья, доезжает до сайта). Видео остаются в Телеграме (на сайте кадр и ссылка).
Бот не нужен: канал публичный.
"""
import html, json, os, re, sys, urllib.request
from html.parser import HTMLParser

CH = sys.argv[1] if len(sys.argv) > 1 else 'themeschc'
ROOT = os.path.join(os.path.dirname(__file__), '..', 'blog')
MEDIA = os.path.join(ROOT, 'media')
DB = os.path.join(ROOT, 'posts.json')
UA = {'User-Agent': 'Mozilla/5.0 (site importer)'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()

# ---------- разбор одной страницы ----------
def block(s, start):
    """Содержимое <div ...> начиная с позиции открывающего тега, с учётом вложенных div."""
    i = s.index('>', start) + 1; depth = 1; j = i
    for m in re.finditer(r'<(/?)div\b', s[i:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            j = i + m.start(); break
    return s[i:j]

ALLOWED = {'b', 'strong', 'i', 'em', 'u', 's', 'a', 'br', 'code', 'pre', 'blockquote'}
class Clean(HTMLParser):
    """Оставляет только безопасную разметку текста поста, эмодзи Telegram превращает в символы."""
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out = []; self.skip = 0
    def handle_starttag(self, t, a):
        a = dict(a)
        if t == 'i' and 'emoji' in (a.get('class') or ''): self.skip += 1; return
        if self.skip: return
        if t == 'a' and a.get('href', '').startswith(('http://', 'https://')):
            self.out.append(f'<a href="{html.escape(a["href"])}" target="_blank" rel="noopener">')
        elif t in ALLOWED and t != 'a':
            self.out.append('<br>' if t == 'br' else f'<{t}>')
    def handle_endtag(self, t):
        if t == 'i' and self.skip: self.skip -= 1; return
        if self.skip: return
        if t in ALLOWED and t != 'br': self.out.append(f'</{t}>')
    def handle_data(self, d):
        self.out.append(html.escape(d))

def clean(fragment):
    # эмодзи: <tg-emoji><i class="emoji"><b>▶️</b></i></tg-emoji> → ▶️
    fragment = re.sub(r'<i class="emoji"[^>]*><b>(.*?)</b></i>', r'\1', fragment)
    fragment = re.sub(r'</?tg-emoji[^>]*>', '', fragment)
    p = Clean(); p.feed(fragment); return ''.join(p.out).strip()

def parse(page):
    posts = []
    for m in re.finditer(r'<div class="tgme_widget_message [^"]*" data-post="[^/]+/(\d+)"', page):
        if 'service_message' in m.group(0): continue
        pid = int(m.group(1)); body = block(page, m.start())
        t = re.search(r'<div class="tgme_widget_message_text js-message_text[^"]*"[^>]*>', body)  # у ответа выше стоит цитата с js-message_reply_text: это чужой текст
        text = clean(block(body, t.start())) if t else ''
        date = re.search(r'<time datetime="([^"]+)"', body)
        photos = re.findall(r"tgme_widget_message_photo_wrap[^>]*background-image:url\('([^']+)'\)", body)
        videos = re.findall(r'<video[^>]*src="([^"]+)"', body)
        thumbs = re.findall(r"tgme_widget_message_video_thumb\"[^>]*background-image:url\('([^']+)'\)", body)
        reply = 'js-message_reply_text' in body
        if not (text or photos or videos or reply): continue
        r = re.search(r'tgme_widget_message_reactions.*?</div>', body, re.S)
        reacts = sum(int(n) for n in re.findall(r'(\d+)</span>', r.group(0))) if r else 0
        fwd = 'forwarded_from' in body  # репост из чужого канала: не мой текст
        posts.append({'id': pid, 'date': date.group(1) if date else None, 'html': text, 'reactions': reacts, 'fwd': fwd, 'reply': reply,
                      'photos': photos, 'videos': videos, 'thumbs': thumbs})
    return posts

# ---------- скачивание медиа ----------
def save_image(url, name):
    path = os.path.join(MEDIA, name + '.webp')
    if os.path.exists(path): return 'blog/media/' + name + '.webp'
    data = get(url)
    try:
        from io import BytesIO
        from PIL import Image
        im = Image.open(BytesIO(data)).convert('RGB'); im.thumbnail((1400, 1400))
        im.save(path, 'WEBP', quality=82)
    except ImportError:  # без Pillow кладём как есть
        path = os.path.join(MEDIA, name + '.jpg'); open(path, 'wb').write(data)
    return 'blog/media/' + os.path.basename(path)

def title_of(h):
    first = re.split(r'<br>', h, maxsplit=1)[0]
    plain = re.sub(r'<[^>]+>', '', first).strip()
    t = html.unescape(plain)
    if len(t) <= 90: return t
    cut = re.split(r'(?<=[.!?…])\s', t[:90])[0]  # по концу предложения, иначе по слову
    return cut if len(cut) > 30 and cut[-1] in '.!?…' else t[:90].rsplit(' ', 1)[0].rstrip(' ,—-:;') + '…'

def main():
    os.makedirs(MEDIA, exist_ok=True)
    db = json.load(open(DB)) if os.path.exists(DB) else []
    have = {p['id'] for p in db}
    found, before = [], None
    while True:
        url = f'https://t.me/s/{CH}' + (f'?before={before}' if before else '')
        batch = parse(get(url).decode('utf-8'))
        if not batch: break
        found += [p for p in batch if p['id'] not in have and (p['html'] or p['photos'] or p['videos'])]
        for p in batch:  # реакции и правки текста меняются, обновляем у всех
            if p['id'] in have:
                x = next(x for x in db if x['id'] == p['id'])
                x['reactions'] = p['reactions']
                if (p['html'] or p['reply']) and p['html'] != x['html']:
                    x['html'], x['title'] = p['html'], title_of(p['html'])
                if p['fwd']: x['fwd'] = True
        oldest = min(p['id'] for p in batch)
        if before and oldest >= before: break
        before = oldest
    for p in found:
        media = []
        for k, u in enumerate(p['photos']):
            media.append({'type': 'image', 'src': save_image(u, f"{p['id']}-{k}")})
        for k, u in enumerate(p['videos']):
            # видео не тащим в репозиторий (сотни мегабайт): кадр-обложка + ссылка на пост
            poster = save_image(p['thumbs'][k], f"{p['id']}-v{k}") if k < len(p['thumbs']) else None
            if poster: media.append({'type': 'video', 'src': poster})
        db.append({'id': p['id'], 'date': p['date'], 'title': title_of(p['html']), 'html': p['html'], 'reactions': p['reactions'],
                   **({'fwd': True} if p['fwd'] else {}), 'media': media, 'link': f'https://t.me/{CH}/{p["id"]}'})
    db.sort(key=lambda p: p['id'], reverse=True)
    json.dump(db, open(DB, 'w'), ensure_ascii=False, indent=1)
    print(f'новых постов: {len(found)}, всего: {len(db)}')

if __name__ == '__main__':
    main()
