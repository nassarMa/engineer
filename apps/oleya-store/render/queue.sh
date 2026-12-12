#!/bin/bash
# final render queue: printer sequence, then products in the 4 catalog colours
cd "$(dirname "$0")"
mkdir -p out/seq out/products logs
"${PYTHON:-python3}" printer.py out/seq 0 119 32 900 1125 > logs/seq.log 2>&1
SLUGS="book-tower floating-bookshelf u-towel-rack arch-key-shelf toothbrush-box u-floating-shelf shower-shelf folding-hooks tilt-bath-box phone-pocket hook-rail sunglasses-rail door-frame-name calligraphy-keychain name-keychain"
for c in white sand taupe black; do
  for s in $SLUGS; do
    f=out/products/$s-$c.png
    [ -f "$f" ] || "${PYTHON:-python3}" shot.py $s $c $f 48 960 1200 >> logs/products.log 2>&1
  done
done
echo DONE > logs/done
