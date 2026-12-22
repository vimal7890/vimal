# The pictures of the bookcase

The home page's bookcase is a 3D scene, rendered once into the pictures in `library/`; no
3D runs in the browser. To change it (a new book in `BOOKS`, another shelf), make them
again. It needs Blender's Python (`pip install bpy pillow numpy`), Playwright for the
lettering, and about 40 minutes on four cores.

```bash
export LIBRARY_WORK=/some/empty/folder NODE_PATH=$(npm root -g)
mkdir -p $LIBRARY_WORK/font $LIBRARY_WORK/out
(cd $LIBRARY_WORK/font && npm pack @fontsource/tiro-devanagari-sanskrit && tar xzf *.tgz)
python3 -I fetch.py                                # models and textures from Poly Haven
node foil.mjs                                      # the gold on each spine and front board
python3 scene.py desk scene 2560 44                # each bookcase
python3 scene.py desk hover:all 1920 32            # every book drawn half out of the wide one
python3 scene.py tablet scene 1600 44
python3 scene.py phone scene 1170 40
python3 scene.py desk front:all 880 28             # the front boards
python3 pack.py                                    # writes library/*.webp and data/library.json
```

Then run the build. `scene.py` says at its `row(…)` calls which books stand on which shelf.
A trial at 700 wide and 16 samples takes under a minute.
