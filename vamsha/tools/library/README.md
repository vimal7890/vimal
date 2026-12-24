# The pictures of the bookcase

The home page's bookcase is a 3D scene, rendered once into the pictures in `library/`; no 3D runs in
the browser. There are three of it, for a wide screen (`desk`), a tablet (`tablet`, up to 1080px wide)
and a phone (`phone`, up to 600px), each with its own shelves. A tall case is cut into strips, so that
the shelves you see first come first, and `data/library.json` says where every book, plate and lamp is
in the pictures: the links on the home page are laid over them from there.

Make them again when a book is added to `BOOKS` in `scripts/book.mjs`, or its title, size or cloth
changes. The build stops for a book that is not in the pictures. It needs Blender's Python
(`pip install bpy pillow numpy`), Playwright for the lettering, and patience: on four cores without a
graphics card the times are those at the right.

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
python3 scene.py desk front:all 880 28             # the front boards: about 1.3 min each
python3 pack.py                                    # writes library/*.webp and data/library.json
```

Then run the build, and the tests `shelf` and `book`.

- **One new book** needs the three bookcases, `hover:` for the books of the shelf it moves, and one front:
  `hover:gita+ramayana` and `front:gita` do only those. Keep the pictures of the others with
  `LIBRARY_KEEP=1`, which skips what has been rendered already (`scene.py`) and leaves in `library/`
  what this run did not make (`pack.py`).
- **Which books stand on which shelf** is said near the end of `scene.py`, once for each of the three; a
  brass plate goes under the books of each group.
- **Try it first**: `scene.py desk places 700 16` only writes where everything is, in a few seconds;
  `scene.py desk scene 700 16` is a trial in under a minute; `scene.py desk crop:0.2:0.5:0.6:0.9 2560 44`
  renders one part at full size (left, right, bottom, top, from 0 to 1).
- `foil.mjs` sets a title as large as its spine allows, on one line, or on two where the book says so
  (`spine`), so look at a long title before rendering anything.
