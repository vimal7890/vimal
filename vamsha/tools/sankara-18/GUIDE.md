# Transcribing Śaṅkara's commentary on Gītā chapter 18 from the 1910 Srirangam edition

The site (vimal.my/vamsha, non-commercial) has Śaṅkara's Gītābhāṣya from GRETIL for
chapters 1–17 only. Chapter 18 is being added from a public-domain printed edition:
*The Works of Sri Sankaracharya*, Sri Vani Vilas Press, Srirangam, 1910, scanned on
the Internet Archive (item BhagavadGitaBhashyaAdiSankara2, leaves 213–296 =
printed pages 488–572).

Your job is a faithful **diplomatic transcription** of the pages you are given: the
printed Devanagari, character for character. You are not editing the text.

## How

1. Fetch each leaf image: `vamsha/tools/sankara-18/leaf.sh N 1600`
   prints the path of the saved JPEG. Open it with the Read tool and read it closely.
   If a word is hard to make out, fetch a crop at higher resolution: the script's URL
   pattern accepts IIIF regions, e.g. `.../full/2400,/0/default.jpg`; or zoom by
   cropping the saved image with Python (PIL) and reading the crop.
2. Aid, not authority: the scan's machine OCR is at
   the item's full-text file on the Internet Archive (very noisy; find your
   pages by the running heads such as "अष्टादशोऽध्यायः । ४८९"). Use it only to help
   you read; **the page image decides**.
3. **Never supply text from memory** of the Gītābhāṣya or from any other edition.
   If something on the page cannot be read, write `[?]` in its place (or `[?अक्षर]`
   with your best reading). Do not correct the edition's spelling or sandhi; if the
   print has an evident misprint, transcribe it as printed and add `{sic}` after it.
4. Ignore running heads (page number and "श्रीमद्भगवद्गीताभाष्ये" /
   "अष्टादशोऽध्यायः ।"), ornaments, and anything that is not the text.

## Output

Write ONE UTF-8 text file, the path you are given, in this form:

    <<P 489>>
    ...the text on printed page 489...
    <<P 490>>
    ...

- Start each printed page with `<<P n>>` (n in Western digits).
- A Gītā verse printed in large type is a block:

      <<V 3>>
      त्याज्यं दोषवदित्येके कर्म प्राहुर्मनीषिणः ।
      यज्ञदानतपःकर्म न त्याज्यमिति चापरे ॥ ३ ॥
      <</V>>

  with the verse's printed number after `<<V`, and its half-lines as printed (join
  the indented continuation lines so each line is one pāda-pair ending in । or ॥).
  Speaker lines in large or small type ("अर्जुन उवाच—", "श्रीभगवानुवाच—") go on a
  line of their own, `<<S अर्जुन उवाच>>`, just before the verse.
- Commentary: one paragraph per printed paragraph (the print indents a new one);
  separate paragraphs with a blank line. Join lines within a paragraph with a space,
  and rejoin a word broken across lines with a hyphen ("विभ-" + "क्तिः" → "विभक्तिः").
  If a paragraph runs on to the next page, write `<<P n>>` and then `<<CONT>>` at
  the start of the continuation, and carry on: it will be joined.
- Keep the print's punctuation (। ॥ , ; : ? ! — ' ") and spacing between words as
  printed. Keep Devanagari digits in the text where printed (verse numbers inside ॥ ॥).

## Check

When done, re-open each image once more and compare it with what you wrote, line by
line. Then reply in under 120 words: pages done, any `[?]` left, and anything odd.

## Marks added when the parts were put together

- `<<SRC pune1929>>…<</SRC>>`: text the 1910 scan lacks (page 563 is missing, and
  pages 488–489 skip verse 2 and the words around it), transcribed in the same way
  from Hari Raghunath Bhagavat's edition (Poona, 1929), without its catchwords.
- `{unnumbered}`: the print gives the verse no number.
- `<<COLOPHON>>…<</COLOPHON>>`: the chapter's colophon, left out of the site's text as
  GRETIL leaves out the others.
- What the site shows instead of each word marked `{sic}` is in `corrections.json`.
