#!/bin/bash
# leaf.sh N WIDTH -> leaf-NNNN-W.jpg in $OUT (or here), from the 1910 scan via archive.org's IIIF service
n=$(printf %04d $1); w=${2:-1400}
B="https://iiif.archive.org/image/iiif/3/BhagavadGitaBhashyaAdiSankara2%2FBhagavad%20Gita%20Bhashya%20Adi%20Sankara%202_jp2.zip%2FBhagavad%20Gita%20Bhashya%20Adi%20Sankara%202_jp2%2FBhagavad%20Gita%20Bhashya%20Adi%20Sankara%202_${n}.jp2"
out=${OUT:-.}/leaf-$n-$w.jpg
[ -s $out ] || curl -s -A "generic-research-client/1.0" -o $out "$B/full/$w,/0/default.jpg"
echo $out
