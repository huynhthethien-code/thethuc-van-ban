#!/bin/bash
# Cài add-in "Kiểm tra thể thức văn bản" vào WPS Office (macOS / Linux)
# Chạy: bash install.sh      Gỡ: bash install.sh --uninstall
set -e
NAME=thethuc; VER=1.0.0; DIR="${NAME}_${VER}"
HERE="$(cd "$(dirname "$0")" && pwd)"
if [ "$(uname)" = "Darwin" ]; then
  ROOT="$HOME/Library/Containers/com.kingsoft.wpsoffice.mac/Data/.kingsoft/wps/jsaddons"
else
  ROOT="$HOME/.local/share/Kingsoft/wps/jsaddons"
fi
PUB="$ROOT/publish.xml"
if pgrep -if "wpsoffice|wps office" >/dev/null 2>&1; then echo "Hãy thoát hẳn WPS rồi chạy lại."; exit 1; fi
mkdir -p "$ROOT"
[ -f "$PUB" ] && cp "$PUB" "$PUB.bak" || printf '<?xml version="1.0" encoding="UTF-8"?>\n<jsplugins>\n</jsplugins>\n' > "$PUB"
grep -q "</jsplugins>" "$PUB" || printf '<?xml version="1.0" encoding="UTF-8"?>\n<jsplugins>\n</jsplugins>\n' > "$PUB"
perl -0pi -e 's/<jsplugin(online)?\s[^>]*name="'"$NAME"'"[^>]*\/>\s*//g' "$PUB"
rm -rf "$ROOT/${NAME}_"*
if [ "$1" = "--uninstall" ]; then echo "Đã gỡ add-in Kiểm tra thể thức."; exit 0; fi
[ -d "$HERE/$DIR" ] || { echo "Không thấy thư mục $DIR cạnh file cài."; exit 1; }
cp -R "$HERE/$DIR" "$ROOT/$DIR"
LINE='<jsplugin name="'"$NAME"'" type="wps" url="'"$DIR"'" version="'"$VER"'" enable="enable_dev" install="null" customDomain=""/>'
perl -0pi -e 's#</jsplugins>#  '"$LINE"'\n</jsplugins>#' "$PUB"
echo "Đã cài xong. Mở WPS Writer, sẽ thấy tab \"Thể thức VB\"."
