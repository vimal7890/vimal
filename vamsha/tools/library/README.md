# The pictures of the bookcase

The home page's bookcase is a 3D scene, rendered once into the pictures in `library/`; no 3D runs in
the browser. There are three of it, for a wide screen (`desk`), a tablet (`tablet`, up to 1080px wide)
and a phone (`phone`, up to 600px), each with its own shelves. A tall case is cut into strips, so that
the shelves you see first come first, and `data/library.json` says where every book, plate and lamp is
in the pictures: the links on the home page are laid over them from there.

Make them again when a book is added to `BOOKS` in `scripts/book.mjs`, or its title, size or cloth
changes. The build stops for a book that is not in the pictures. It needs Blender's Python
(`pip install bpy pillow numpy`), Playwright for the lettering, 6 to 7 GB of memory for each run (more, if
`gap:all` is made in one go: do it in parts), and patience: the times at the right are those of four
cores without a graphics card, for 45 books. In 16 GB run no more than two at once, and no browser tests
beside them: where the memory gives out, a run is stopped and its work is lost.

```bash
export LIBRARY_WORK=/some/empty/folder NODE_PATH=$(npm root -g)
mkdir -p $LIBRARY_WORK/font $LIBRARY_WORK/out
(cd $LIBRARY_WORK/font && npm pack @fontsource/tiro-devanagari-sanskrit && tar xzf *.tgz)
python3 -I fetch.py                                # models and textures from Poly Haven (CC0)
node foil.mjs                                      # the gold on each spine and front board
python3 scene.py desk scene 2560 44                # each bookcase:   29 min
python3 scene.py tablet scene 1600 44              #                  22 min
python3 scene.py phone scene 1170 40               #                  22 min
python3 scene.py desk hover:all 1920 32            # every book drawn half out of the wide one: 17 min
python3 scene.py desk gap:all 1600 20              # every book's empty place, for when it is out: 25 min
python3 scene.py tablet gap:all 1000 20            #                                               18 min
python3 scene.py phone gap:all 780 20              #                                               21 min
python3 scene.py desk front:all 880 28             # the front boards: about 1.3 min each
python3 pack.py                                    # writes library/*.webp and data/library.json
```

Then run the build, and the tests `shelf` and `book`.

- **One new book** needs the three bookcases, `hover:` and `gap:` for the books of the shelf it moves, and
  one front: `hover:gita+rigveda`, `gap:gita+rigveda` and `front:gita` do only those. Then
  `LIBRARY_KEEP=1 python3 pack.py`, which leaves everything as it is that this run did not make.
  (With `scene.py` it skips what is in the working folder already, to go on after a run that was cut
  short: leave it out where that has older pictures of the same books.)
- **Books taken away** stay in the pictures until they are made again. Go through `ROWS` (below) and, if a
  case has fewer shelves, `SIZES` in `pack.py`; make everything but the fronts, and run `pack.py` without
  `LIBRARY_KEEP`, so that the pictures of the books that went go too. Where only one shelf has changed, it
  is enough to render that (`crop:`) and to set it into the picture of the whole case, along the planks
  (`under` in the case's `.json`). In the same way a whole case can be made in parts that overlap a little.
- **Which books stand on which shelf** is said in the middle of `scene.py` (`ROWS`), once for each of the
  three; a brass plate goes under the books of each group. `flat_([…], 'pot')` is a pile of books lying
  flat, from the top down, with something on it. No more than four to a pile, so that a finger can still
  find each one on a phone.
- **When a book is out**, the page lays `gap-<case>-<id>` over its place. If it lies in a pile, what is on it
  is not in that picture: the page moves it down by the book's thickness, cut out of the bookcase itself
  along the outline in `over-<case>-<id>`.
- **Try it first**: `scene.py desk places 700 16` only writes where everything is, in a few seconds;
  `scene.py desk scene 700 16` is a trial in under a minute; `scene.py desk crop:0.2:0.5:0.6:0.9 2560 44`
  renders one part at full size (left, right, bottom, top, from 0 to 1).
- `foil.mjs` sets a title as large as its spine allows, on one line, or on two where the book says so
  (`spine`), so look at a long title before rendering anything.
