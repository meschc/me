#!/bin/zsh
# Поиск книг для библиотеки на маке. Один раз: скачивает две программы и включает помощника (сам стартует при входе).
# Убрать: zsh install.sh off
set -e
DIR="$HOME/Library/Application Support/kirmesch-books"
PL="$HOME/Library/LaunchAgents/ru.kirmesch.books.plist"
launchctl unload "$PL" 2>/dev/null || true
if [ "$1" = off ]; then mv -f "$PL" "$DIR/" 2>/dev/null || true; echo "Выключено"; exit 0; fi
NODE="$(command -v node)" || { echo "Нужен Node: https://nodejs.org"; exit 1; }
mkdir -p "$DIR" "$HOME/Library/LaunchAgents"
SRC="${SRC:-https://raw.githubusercontent.com/meschc/me/main/scripts/books}"
for f in find.mjs mac.mjs; do curl -fsSL "$SRC/$f" -o "$DIR/$f"; done
cat > "$PL" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>ru.kirmesch.books</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$DIR/mac.mjs</string></array>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>$DIR/log.txt</string>
</dict></plist>
PLIST
launchctl load "$PL"
sleep 1
curl -fsS -H 'Origin: https://kirmesch.ru' "http://localhost:4317/find?isbn=9785961435825" | head -c 160 && echo "\nГотово"
