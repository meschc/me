#!/usr/bin/env python3
# Хук Stop облачной сессии Claude Code: считает токены своей сессии по журналам
# ~/.claude/projects/**/*.jsonl (как ccusage: input + output + запись и чтение кэша,
# повтор одного ответа не считается дважды) и кладёт итог по дням в ветку claude-usage
# репозитория meschc/me: cloud/<хэш сессии>.json = [{d, t}]. Модель в этом не участвует.
# Сводит всё в assets/tokens.json workflow tokens.yml. Ставится скриптом настройки
# облачного окружения (см. scripts/claude-usage/README.md). Никогда не роняет сессию.
import base64, glob, hashlib, json, os, subprocess, sys, time
from datetime import datetime, timedelta, timezone

REPO, BRANCH = os.environ.get('USAGE_REPO', 'meschc/me'), 'claude-usage'
MSK = timezone(timedelta(hours=3))
STAMP = os.path.expanduser('~/.claude/usage-hook.last')
EVERY = 300  # не чаще раза в 5 минут

def totals():
    seen, days = set(), {}
    for path in glob.glob(os.path.expanduser('~/.claude/projects/**/*.jsonl'), recursive=True):
        with open(path, encoding='utf-8', errors='ignore') as f:
            for line in f:
                if '"usage"' not in line: continue
                try: e = json.loads(line)
                except ValueError: continue
                m = e.get('message') or {}
                u = m.get('usage')
                if not isinstance(u, dict) or not e.get('timestamp'): continue
                key = (m.get('id'), e.get('requestId'))
                if key[0] and key in seen: continue
                seen.add(key)
                t = sum(int(u.get(k) or 0) for k in ('input_tokens', 'output_tokens',
                        'cache_creation_input_tokens', 'cache_read_input_tokens'))
                d = datetime.fromisoformat(e['timestamp'].replace('Z', '+00:00')).astimezone(MSK).date().isoformat()
                days[d] = days.get(d, 0) + t
    return [{'d': d, 't': t} for d, t in sorted(days.items()) if t]

def gh(*args, body=None):
    return subprocess.run(['gh', 'api', *args], input=body, capture_output=True, text=True, timeout=20)

def main():
    try: hook = json.load(sys.stdin)
    except ValueError: hook = {}
    force = '--now' in sys.argv
    if not force and os.path.exists(STAMP) and time.time() - os.path.getmtime(STAMP) < EVERY: return
    sid = os.environ.get('CLAUDE_CODE_REMOTE_SESSION_ID') or hook.get('session_id')
    if not sid: return
    data = totals()
    if not data: return
    path = f"cloud/{hashlib.sha1(sid.encode()).hexdigest()[:12]}.json"
    content = json.dumps(data, separators=(',', ':')) + '\n'
    cur = gh(f'repos/{REPO}/contents/{path}?ref={BRANCH}')
    sha = json.loads(cur.stdout).get('sha') if cur.returncode == 0 else None
    if sha and base64.b64decode(json.loads(cur.stdout).get('content', '')).decode() == content:
        open(STAMP, 'w').close(); return
    body = {'message': f'Токены облачной сессии {path[6:18]}', 'branch': BRANCH,
            'content': base64.b64encode(content.encode()).decode()}
    if sha: body['sha'] = sha
    r = gh('-X', 'PUT', f'repos/{REPO}/contents/{path}', '--input', '-', body=json.dumps(body))
    if r.returncode == 0: open(STAMP, 'w').close()
    elif force: print(r.stderr, file=sys.stderr)

if __name__ == '__main__':
    try: main()
    except Exception as e:  # хук не должен мешать работе
        if '--now' in sys.argv: raise
