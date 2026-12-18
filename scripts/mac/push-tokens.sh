#!/bin/bash
# Ночная выгрузка токенов Claude Code с мака Кирилла → assets/tokens.json в main.
# Запускает launchd в 03:00 (копия этого файла лежит на маке в «Код/me/scripts/push-tokens.sh»).
# Рабочую папку не трогает и git pull не делает: берёт свежий main с GitHub, вписывает
# новые дни во временный индекс и пушит один коммит поверх. Старые дни не теряются:
# Claude Code со временем удаляет журналы, поэтому по каждому дню берётся большее из
# старого и нового значения. Облачные сессии ccusage не видит — их добавляем вручную раз в месяц.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
export CCUSAGE_TELEMETRY_DISABLED=1
cd "/Users/kir/Проекты/Моё/Код/me"
NEW=$(mktemp); OUT=$(mktemp); IDX=$(mktemp -u); trap 'rm -f "$NEW" "$OUT" "$IDX"' EXIT
npx -y ccusage@latest claude daily --json 2>/dev/null > "$NEW"

for try in 1 2 3; do
  git fetch -q origin main
  git show origin/main:assets/tokens.json | node -e '
    const fs=require("fs"), old=JSON.parse(fs.readFileSync(0,"utf8"));
    const add=JSON.parse(fs.readFileSync(process.argv[1],"utf8")).daily||[];
    const m=new Map(old.map(x=>[x.d,x.t]));
    for (const x of add) m.set(x.date, Math.max(m.get(x.date)||0, x.totalTokens||0));
    const out=[...m].filter(([,t])=>t>0).sort(([a],[b])=>a.localeCompare(b)).map(([d,t])=>({d,t}));
    fs.writeFileSync(process.argv[2], JSON.stringify(out)+"\n");' "$NEW" "$OUT"
  if git show origin/main:assets/tokens.json | cmp -s - "$OUT"; then echo "без изменений"; break; fi
  BLOB=$(git hash-object -w "$OUT")
  GIT_INDEX_FILE="$IDX" git read-tree origin/main
  GIT_INDEX_FILE="$IDX" git update-index --cacheinfo 100644,"$BLOB",assets/tokens.json
  TREE=$(GIT_INDEX_FILE="$IDX" git write-tree)
  C=$(git commit-tree "$TREE" -p origin/main -m "Токены Claude Code за день")
  git push -q origin "$C":refs/heads/main && { echo "выложено"; break; }
  sleep 20  # main успел уйти вперёд — берём свежий и пробуем ещё
done

# Подтянуть локальную копию сайта, если это можно сделать без конфликтов
git merge -q --ff-only origin/main 2>/dev/null || echo "локальная копия не обновлена: есть свои правки"
