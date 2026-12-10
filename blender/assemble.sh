#!/usr/bin/env bash
# Composite rendered frames (in ./art), encode the reel with the existing voice track, write public/hero.
set -e
bash blender/setup.sh
pip install -q pillow numpy
mkdir -p /tmp/hr/out && cp -r art/paper art/sky /tmp/hr/out/
echo "paper $(ls /tmp/hr/out/paper | wc -l) sky $(ls /tmp/hr/out/sky | wc -l)"
blender -b --python /tmp/hr/sky.py -- proj /tmp/hr/out/proj.json 2>&1 | tail -2
(cd /tmp/hr && python3 composite.py paper && python3 composite.py sky)
echo "final $(ls /tmp/hr/out/final | wc -l)"
git show HEAD:public/hero/reel.mp4 > /tmp/old.mp4 2>/dev/null || cp public/hero/reel.mp4 /tmp/old.mp4
ffmpeg -v error -y -i /tmp/old.mp4 -vn -c:a copy /tmp/voice.m4a
ffmpeg -v error -y -framerate 30 -i /tmp/hr/out/final/%04d.png -i /tmp/voice.m4a -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 96k -shortest public/hero/reel.mp4
ffmpeg -v error -y -framerate 30 -i /tmp/hr/out/final/%04d.png -i /tmp/voice.m4a -map 0:v -map 1:a \
  -c:v libvpx-vp9 -crf 45 -b:v 0 -row-mt 1 -c:a libopus -b:a 64k -shortest public/hero/reel.webm
ffmpeg -v error -y -i /tmp/hr/out/final/0430.png -q:v 4 public/hero/reel-poster.jpg
rm -rf render-preview && mkdir render-preview
for f in 0060 0200 0300 0430; do ffmpeg -v error -y -i /tmp/hr/out/final/$f.png -q:v 4 render-preview/final_$f.jpg; done
ls -la public/hero
