# The letters

Everything on the site is set in Tiro, by Tiro Typeworks (SIL Open Font License, `fonts/OFL.txt`):
Tiro Devanagari Sanskrit for the Devanagari, the roman and the italic, and Tiro Tamil for the few Tamil
words. The four files in `fonts/` are made from the faces as published, by `make.py`, which

- gives the Ṛgveda's accents over and under the roman letters their places, and draws the upright stroke
  of the svarita, which the faces have not;
- leaves out the letters, and the joinings of letters, that no page needs, so that the four come to about 160 KB;
- packs them as woff2.

It reads every page of the site to see which letters are needed. **Make them again when a text brings
new ones**: a letter that is missing is shown in another face, which is easy to overlook.

```bash
python3 -m venv venv && ./venv/bin/pip install fonttools brotli uharfbuzz
./venv/bin/python vamsha/tools/fonts/make.py TiroDevanagariSanskrit-Regular.ttf TiroDevanagariSanskrit-Italic.ttf TiroTamil-Regular.ttf
```

It takes about half a minute. At the end it sets every Devanagari word of the site in the whole face and in
the one it has made, and stops if one is not the same: a joining is made by way of half letters, which must be
kept too. The faces (version 1.52) are in Google's collection, under
<https://github.com/google/fonts/tree/main/ofl/tirodevanagarisanskrit> and `…/ofl/tirotamil`; their makers'
own place is <https://github.com/TiroTypeworks/Indigo>. They have no ć, ɏ, π, ⅔, ‐ (U+2010), ⌘, ⚭ or
arrows: write around them.
