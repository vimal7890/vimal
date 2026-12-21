# python3 -I omissions.py OCR_TEXT : the item's full-text file from the Internet Archive; flags OCR lines of the 1910 scan (chapter 18) with no close match in the transcription
import glob, os, re, sys
ocr = open(sys.argv[1], encoding='utf-8').read().split('\n')
lines = ocr[5619:7965]                      # chapter 18 in the OCR
tr = ''.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'transcription/part[0-9].txt'))))
keep = lambda s: re.sub(r'[^\u0900-\u097F]|[।॥०-९़्ंँः]', '', s)   # consonant/vowel skeleton: OCR confuses the rest
T = keep(tr)
grams = lambda s, n=4: {s[i:i+n] for i in range(len(s) - n + 1)}
TG = grams(T)
bad = []
for i, l in enumerate(lines):
    k = keep(l)
    if len(k) < 25 or re.match(r'^\s*(अष्टादश|श्रीमद्भगवद्गीताभाष्य)', l): continue
    g = grams(k)
    hit = len(g & TG) / len(g)
    if hit < 0.55: bad.append((round(hit, 2), 5620 + i, l.strip()[:90]))
print(len(bad), 'OCR lines with little match')
for b in bad: print(*b)
