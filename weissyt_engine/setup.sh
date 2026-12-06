#!/bin/bash
# Stellt die WeissYT Engine exakt an den Originalpfaden wieder her.
set -e
D=$(cd "$(dirname "$0")" && pwd)
mkdir -p /home/claude /root/.fonts /tmp/esr
cp -r $D/code/weissyt /home/claude/; cp -r $D/code/jesus /home/claude/; cp -r $D/code/hebraeisch /home/claude/
cat $D/lib_parts/lib.tar.part_* | tar xf - -C /home/claude/weissyt
cp $D/fonts/*.ttf /root/.fonts/ && fc-cache -f >/dev/null
cp $D/general_x4v3.pth /tmp/esr/
pip install --break-system-packages -q cairosvg opencv-python-headless scipy soundfile fonttools 2>/dev/null || true
pip install --break-system-packages -q spandrel torch --index-url https://download.pytorch.org/whl/cpu 2>/dev/null || pip install --break-system-packages -q spandrel || true
ls /usr/share/fonts/truetype/freefont/FreeSerif.ttf >/dev/null 2>&1 || (apt-get install -y -q fonts-freefont-ttf >/dev/null 2>&1 || true)
echo "WeissYT Engine bereit: /home/claude/weissyt, Vorlage in $D/vorlage"
