#!/usr/bin/env bash
# Install Blender LTS (CPU) and the reel's assets on a GitHub runner.
set -e
sudo apt-get update -qq
sudo apt-get install -y -qq librsvg2-bin libxi6 libxkbcommon0 libsm6 libgl1 libxrender1 libxfixes3 libegl1 fonts-jetbrains-mono ffmpeg >/dev/null
if ! command -v blender >/dev/null; then
  # Many parallel jobs hit the mirror at once, so stagger and retry.
  sleep $((RANDOM % 40))
  for i in 1 2 3 4 5 6; do
    FILE=$(curl -sf https://download.blender.org/release/Blender4.5/ | grep -o 'blender-4\.5\.[0-9]*-linux-x64\.tar\.xz' | sort -uV | tail -1) || true
    if [ -n "$FILE" ] && curl -sfL --retry 3 "https://download.blender.org/release/Blender4.5/$FILE" -o /tmp/bl.tar.xz; then break; fi
    echo "download attempt $i failed"; sleep $((20 * i + RANDOM % 20))
  done
  mkdir -p "$HOME/bl" && tar -xJf /tmp/bl.tar.xz -C "$HOME/bl"
  sudo ln -sf "$HOME/bl/${FILE%.tar.xz}/blender" /usr/local/bin/blender
fi
mkdir -p /tmp/hr/glyph /tmp/si /tmp/fonts /tmp/hdri
cp blender/hero-reel/*.py /tmp/hr/
(cd /tmp/si && npm pack simple-icons --silent >/dev/null && tar -xzf simple-icons-*.tgz)
for s in claude googlegemini opencode n8n github vercel figma blender supabase huggingface neon postgresql prisma python nextdotjs typescript make zapier; do
  if [ -f /tmp/si/package/icons/$s.svg ]; then
    sed 's/<path /<path fill="#FFFFFF" /' /tmp/si/package/icons/$s.svg > /tmp/$s.svg
    rsvg-convert -w 256 -h 256 /tmp/$s.svg -o /tmp/hr/glyph/$s.png
  else echo "no icon: $s (text tile)"; fi
done
# Fonts: fontsource WOFF files, saved under the names the scripts expect (FreeType reads WOFF).
(cd /tmp && npm pack @fontsource/instrument-sans @fontsource/instrument-serif --silent >/dev/null)
for p in /tmp/fontsource-instrument-*.tgz; do mkdir -p /tmp/fs && tar -xzf "$p" -C /tmp/fs && cp /tmp/fs/package/files/*latin-*.woff /tmp/fonts/ ; done
for f in /tmp/fonts/*.woff; do cp "$f" "${f%.woff}.ttf"; done
ls /tmp/fonts | head -20
curl -sfL https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr -o /tmp/hdri/studio.hdr || echo "HDRI download failed"
