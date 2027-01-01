#!/bin/bash
# bash monta.sh ruta carpeta_de_trozos carpeta_vuelo carpeta_web: joins the parts, compresses for the web and takes the covers
set -e; R=$1; D=$(realpath $2); O=$3; W=$4
for s in h v; do
  L=$(mktemp); for f in $D/$R-${s}_??.mp4; do echo "file '$f'"; done > $L
  [ $s = h ] && Z=1280:720 || Z=720:1280
  ffmpeg -loglevel error -y -f concat -safe 0 -i $L -vf scale=$Z:flags=lanczos -c:v libx264 -preset slow -crf 26 -g 60 -pix_fmt yuv420p -movflags +faststart -an $O/$R-$s.h264.mp4
  SVT_LOG=1 ffmpeg -loglevel error -y -f concat -safe 0 -i $L -c:v libsvtav1 -preset 7 -crf 39 -g 90 -pix_fmt yuv420p -movflags +faststart -an $O/$R-$s.av1.mp4
  ffmpeg -loglevel error -y -f concat -safe 0 -i $L -vf "select=eq(n\,${PORTADA:-405})" -frames:v 1 -q:v 4 $W/$R-$s.jpg
  ffmpeg -loglevel error -y -f concat -safe 0 -i $L -frames:v 1 -q:v 5 $W/$R-${s}0.jpg
done
python3 -c "
from PIL import Image;import glob
for f in glob.glob('$W/$R-*.jpg'):i=Image.open(f);i.thumbnail((1600,1600));i.save(f,quality=74,progressive=True,optimize=True)"
