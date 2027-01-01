#!/bin/bash
# bash trabajo.sh ruta: paints, compresses and stores one flight in the release "vuelos"; a flight already there is left alone unless REHACER=1
set -e; R=$1; cd "$(dirname "$0")"; W=$GITHUB_WORKSPACE; mkdir -p $W/t $W/f $W/w
if [ -z "$REHACER" ] && [ "$(gh release view vuelos --json assets -q ".assets[].name" | grep -c "^$R-[hv]0\?\.\(av1\.mp4\|h264\.mp4\|jpg\)$")" = 8 ]; then echo "$R ya esta"; exit 0; fi
if [ -n "$SOLO" ]; then python pinta.py $R $W/t $SOLO; for f in $W/t/*.jpg; do mv $f $W/w/; done; gh release upload vuelos-prueba $W/w/* --clobber; exit 0; fi
python pinta.py $R $W/t
PORTADA=$(python -c "import json;print(json.load(open('portadas.json'))['$R'])") bash monta.sh $R $W/t $W/f $W/w
ls -l $W/f $W/w; for n in 1 2 3 4 5; do gh release upload vuelos $W/f/* $W/w/* --clobber && exit 0; sleep $((n*20)); done; exit 1
