"""Makes library/pages.mp3, the sound of a leaf turning, out of recordings of real ones:

    python3 pages.py FOLDER        (needs numpy, and ffmpeg with LAME)

FOLDER has pg2.wav, pg4.wav… from "Book sound effects" (CC0 1.0), archive.org/details/book-sound-effects.
Each is trimmed to the turning itself, freed of its rumble, made a little darker, as thick paper is,
and brought to the same loudness. They stand in one file, SLOT seconds apart: leaf.js, which plays one
at a time, has that number and how many there are."""
import os, subprocess, sys, tempfile, wave
import numpy as np

TAKES = ['pg2', 'pg4', 'pg6', 'pg14', 'pg16', 'pg19']  # alike in length and in tone, and without a snap in them
SR, SLOT, LEVEL = 44100, 1.2, .07


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def loud(x, ms=14):  # how loud it is from moment to moment
    n = int(SR * ms / 1000)
    return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same') + 1e-14)


def tone(x):  # nothing under 90 Hz, and from 4 kHz up less and less
    pad = 2000; f = np.fft.rfft(np.pad(x, (pad, pad))); hz = np.maximum(np.fft.rfftfreq(len(x) + 2 * pad, 1 / SR), 1e-9)
    f *= 1 / np.sqrt(1 + (90 / hz) ** 6) / np.sqrt(1 + (hz / 4500) ** 2) ** .8 / np.sqrt(1 + (hz / 13000) ** 8)
    return np.fft.irfft(f)[pad:pad + len(x)]


def soften(x, top):  # what stands far above the rest is brought down
    e = np.maximum.reduce([np.roll(np.abs(x), k) for k in range(-44, 45, 4)]); w = np.hanning(133)
    return x * np.convolve(np.minimum(1, top / np.maximum(e, 1e-9)), w / w.sum(), 'same')


def take(path):
    x = tone(load(path)); e = loud(x)
    on = np.where(e > np.percentile(e, 80) * .16)[0]
    x = x[max(0, on[0] - int(.012 * SR)):on[-1] + int(.05 * SR)]; e = loud(x)
    x = soften(x * LEVEL / np.sqrt(np.mean(x[e > e.max() * .12] ** 2)), .5)
    a, b = int(.01 * SR), int(.09 * SR)
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    assert len(x) < (SLOT - .1) * SR, path
    return x


if __name__ == '__main__':
    out = np.zeros(int(len(TAKES) * SLOT * SR))
    for k, name in enumerate(TAKES):
        x = take(os.path.join(sys.argv[1], name + '.wav')); i = int(k * SLOT * SR); out[i:i + len(x)] = x
        print(f'{name}: {len(x) / SR:.2f} s, peak {np.abs(x).max():.2f}')
    to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'library', 'pages.mp3')
    with tempfile.TemporaryDirectory() as d:
        with wave.open(f'{d}/a.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/a.wav', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '56k', to], check=True)
    print(os.path.relpath(to), os.path.getsize(to) // 1024, 'KB')
