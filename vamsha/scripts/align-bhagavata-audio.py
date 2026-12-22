#!/usr/bin/env python3
"""Generate verse/word timings for the Bhāgavata's recordings.

Dr. M. V. R. Sharma's, marked public domain, where he has the chapter; otherwise
Mrs. Manda Kulkarni's (CC BY-NC-ND 3.0), which Vimal chose for the rest on
22 December 2026. Hers is only listened to: the file is streamed whole and unaltered,
and the times are kept apart from it.

Optional offline tooling; the site build does not need these Python packages.
Requires PyTorch, torchaudio, NeMo, huggingface_hub, imageio-ffmpeg and
indic_transliteration. The source recordings are streamed by the site and are
never copied into the repository.
"""

import argparse
import bisect
import json
import math
import re
import subprocess
import sys
import tarfile
import tempfile
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import torch
import torchaudio
from huggingface_hub import hf_hub_download
from indic_transliteration import sanscript
from indic_transliteration.sanscript import transliterate
from omegaconf import DictConfig, OmegaConf


ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "vamsha" / "data" / "bhagavata"
OUTPUT = DATA / "sync"
MODEL = "prathoshap/sushrota-sanskrit-asr"
CHECKPOINT = "sushrota_sanskrit_asr_v13b.nemo"
PDM = "https://creativecommons.org/publicdomain/mark/1.0/"
SOURCES = {
    1: ["sravanam01"],
    2: ["sravanam02"],
    4: ["skanda04"],
    6: ["sravanam06"],
    7: ["sravanam07"],
    8: ["sravanam08"],
    9: ["sravanam09"],
    10: ["sravananam10a", "skanda10b"],
}
# How the closing formula sounds in the transcript, and the share of a verse that must
# be heard for it to count as recited (chance likeness between verses is about 0.2).
COLOPHON = "इतिश्रीमद्भागवतेमहापुराणे"
NOT_RECITED = 0.35
DROP = re.compile(r"[\u0966-\u096f।॥ऽॐ\u0951-\u0954\u1cd0-\u1cff]")
KEEP = re.compile(r"[^\u0900-\u097f\s]")


def clean(text):
    text = unicodedata.normalize("NFC", text).replace("ॐ", "ओं")
    text = KEEP.sub(" ", DROP.sub(" ", text)).replace("म्", "ं")
    return re.sub(r"\s+", " ", text).strip()


def words(text):
    return [word for word in text.split() if word]


def devanagari(word):
    return transliterate(word, sanscript.IAST, sanscript.DEVANAGARI)


def chapter_words(chapter):
    result = []
    for verse in chapter["verses"]:
        verse_words = words(verse.get("sp", ""))
        for line in verse["l"]:
            verse_words.extend(words(line))
        result.append(verse_words)
    return result


def ctc_text(log_probs, tokenizer):
    """Collapse the greedy CTC path while retaining each character's frame."""
    labels = log_probs.argmax(dim=1).tolist()
    text = []
    frames = []
    previous = -1
    for frame, label in enumerate(labels):
        if label == previous or label == 0:
            previous = label
            continue
        previous = label
        piece = tokenizer.ids_to_tokens([int(label) - 1])[0].replace("▁", "")
        for char in clean(piece).replace(" ", ""):
            text.append(char)
            frames.append(frame)
    return "".join(text), frames


def find_subsequence(pattern, text):
    """Find a fuzzy transcript occurrence, permitting arbitrary leading audio."""
    if not pattern or not text:
        raise ValueError("The opening verse or recognized transcript is empty")
    previous = [0] * (len(text) + 1)
    starts = list(range(len(text) + 1))
    for i, char in enumerate(pattern, 1):
        current = [i] + [0] * len(text)
        current_starts = [0] * (len(text) + 1)
        for j, found in enumerate(text, 1):
            choices = (
                (previous[j] + 1, starts[j]),
                (current[j - 1] + 1, current_starts[j - 1]),
                (previous[j - 1] + (char != found), starts[j - 1]),
            )
            current[j], current_starts[j] = min(choices, key=lambda pair: pair[0])
        previous, starts = current, current_starts
    end = min(range(len(previous)), key=previous.__getitem__)
    return starts[end], previous[end] / len(pattern)


def edit_distance(a, b):
    row = list(range(len(b) + 1))
    for i, char in enumerate(a, 1):
        previous, row[0] = row[0], i
        for j, other in enumerate(b, 1):
            previous, row[j] = row[j], min(
                row[j] + 1, row[j - 1] + 1, previous + (char != other)
            )
    return row[-1]


def load_model():
    # Older Intel-Mac PyTorch wheels do not expose this module, but NeMo imports it.
    try:
        __import__("torch.nn.attention")
    except ImportError:
        sys.modules["torch.nn.attention"] = torch.backends.cuda
        torch.nn.attention = torch.backends.cuda

    import nemo.collections.asr as nemo_asr

    checkpoint = hf_hub_download(MODEL, CHECKPOINT)
    with tarfile.open(checkpoint) as archive:
        config = OmegaConf.create(
            archive.extractfile("./model_config.yaml").read().decode()
        )

    def remove_multilingual_fields(value):
        if not isinstance(value, DictConfig):
            return
        for key in list(value.keys()):
            if key in ("multisoftmax", "multilingual", "language_keys", "return_language_id"):
                del value[key]
            else:
                remove_multilingual_fields(value[key])

    remove_multilingual_fields(config)
    config.tokenizer.type = "agg"
    with tempfile.NamedTemporaryFile(mode="w", suffix=".yaml") as config_file:
        OmegaConf.save(config, config_file.name)
        model = nemo_asr.models.EncDecHybridRNNTCTCBPEModel.restore_from(
            checkpoint,
            map_location="cpu",
            override_config_path=config_file.name,
            strict=False,
        )
    return model.eval()


def archive_metadata(item, licence=PDM, creator="M.V.R.Sharma"):
    url = f"https://archive.org/metadata/{urllib.parse.quote(item)}"
    with urllib.request.urlopen(url, timeout=40) as response:
        metadata = json.load(response)
    details = metadata.get("metadata", {})
    license_url = str(details.get("licenseurl", "")).replace("http://", "https://")
    if license_url != licence:
        raise ValueError(f"{item} is not marked {licence}")
    if creator not in str(details.get("creator", "")):
        raise ValueError(f"{item} has an unexpected recording creator")
    return metadata


def infer_ctc_log_probs(model, waveform, sample_rate):
    channels = [5632] + list(range(4096, 4352))
    core_samples = 60 * sample_rate
    context_samples = 4 * sample_rate
    chunks = []
    for core_start in range(0, len(waveform), core_samples):
        core_end = min(core_start + core_samples, len(waveform))
        chunk_start = max(0, core_start - context_samples)
        chunk_end = min(len(waveform), core_end + context_samples)
        signal = torch.from_numpy(waveform[chunk_start:chunk_end])[None]
        with torch.no_grad():
            encoded, _ = model.forward(
                input_signal=signal,
                input_signal_length=torch.tensor([signal.shape[1]]),
            )
            output = model.ctc_decoder(encoder_output=encoded)[0][:, channels]

        chunk_frame_seconds = (
            (chunk_end - chunk_start) / sample_rate / len(output)
        )
        left = round((core_start - chunk_start) / sample_rate / chunk_frame_seconds)
        right = round((core_end - chunk_start) / sample_rate / chunk_frame_seconds)
        chunks.append(output[left:right].cpu())
        del encoded, output, signal

    log_probs = torch.cat(chunks, dim=0)
    return log_probs - torch.logsumexp(log_probs, dim=1, keepdim=True)


def load_waveform(item, filename, work_dir):
    url = (
        f"https://archive.org/download/{urllib.parse.quote(item)}/"
        + "/".join(urllib.parse.quote(part) for part in filename.split("/"))
    )
    audio_path = work_dir / "recording.mp3"
    wav_path = work_dir / "recording.wav"
    urllib.request.urlretrieve(url, audio_path)
    import imageio_ffmpeg

    subprocess.run(
        [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(audio_path),
            "-ac",
            "1",
            "-ar",
            "16000",
            "-f",
            "wav",
            str(wav_path),
        ],
        check=True,
    )

    waveform, sample_rate = torchaudio.load(str(wav_path))
    return waveform.mean(dim=0).numpy().astype(np.float32), sample_rate


def split_parts(result, verses, filenames, lengths):
    """Make each verse's times relative to the file (part) it is chanted in."""
    starts = [sum(lengths[:i]) for i in range(len(lengths))]
    for verse in verses:
        timing = result[verse["id"]]
        part = max(i for i, start in enumerate(starts) if timing["starts"][0] >= start)
        limit = starts[part] + lengths[part]
        if timing["starts"][-1] >= limit:
            raise ValueError(f"{verse['id']} runs across two audio files")
        end = min(timing["end"], limit - 0.01)
        timing["starts"] = [round(time - starts[part], 2) for time in timing["starts"]]
        timing["end"] = round(end - starts[part], 2)
        if part:
            timing["part"] = part
    return [
        {"file": name, "duration": round(length, 2)}
        for name, length in zip(filenames, lengths)
    ]


def heard_share(verse, timing, recognized, char_times):
    """How much of a verse, its speaker line aside, is heard between its bounds (0 to 1)."""
    all_words = chapter_words({"verses": [verse]})[0]
    speaker = len(words(verse.get("sp", "")))
    expected = "".join(clean(devanagari(word)).replace(" ", "") for word in all_words[speaker:])
    low = bisect.bisect_left(char_times, timing["starts"][speaker] - 0.25)
    high = bisect.bisect_left(char_times, timing["end"] + 0.25)
    heard = recognized[low:high]
    return 1 - edit_distance(heard, expected) / max(len(heard), len(expected), 1)


def extra_speech(verse, timing, recognized, char_times):
    """Stretches of time inside a verse's bounds where the reader chants something else.

    Now and then the recording has a verse the text does not, or a verse twice.
    """
    all_words = chapter_words({"verses": [verse]})[0]
    speaker = len(words(verse.get("sp", "")))
    expected = "".join(clean(devanagari(word)).replace(" ", "") for word in all_words[speaker:])
    low = bisect.bisect_left(char_times, timing["starts"][speaker] - 0.05)
    high = bisect.bisect_left(char_times, timing["end"])
    heard = recognized[low:high]
    if len(heard) < len(expected) + 10:
        return []
    first, match_error = find_subsequence(expected, heard)
    after, _ = find_subsequence(expected[::-1], heard[::-1])
    last = len(heard) - after
    if match_error > 0.35 or last <= first:
        return []
    found = []
    if first >= 10:
        found.append((timing["starts"][speaker] - 0.05, char_times[low + first] - 0.1))
    if len(heard) - last >= 10:
        found.append((char_times[low + last] - 0.05, timing["end"]))
    return found


def pace(verse, timing):
    """Seconds for each letter of a verse."""
    return (timing["end"] - timing["starts"][0]) / len("".join(verse["l"]))


def is_unclear(verse, timing, usual_pace, recognized, char_times):
    """Whether there is time for the verse but the model makes out little in it.

    Such a verse is chanted, only faintly; one that is left out has no time of its
    own, or has other words in its place.
    """
    low = bisect.bisect_left(char_times, timing["starts"][0])
    high = bisect.bisect_left(char_times, timing["end"])
    letters = len(clean(devanagari(" ".join(verse["l"]))).replace(" ", ""))
    return high - low < 0.5 * letters and pace(verse, timing) > 0.6 * usual_pace


def find_first_verse(verse, recognized, char_frames, frame_seconds):
    """The frame to start from: the first verse, with or without its speaker line."""
    best = None
    for speaker in {verse.get("sp", ""), ""}:
        verse_words = chapter_words({"verses": [{**verse, "sp": speaker}]})[0]
        text = "".join(clean(devanagari(word)).replace(" ", "") for word in verse_words)
        position, match_error = find_subsequence(text[:80], recognized)
        # Without the speaker line, leave room before the verse for a shortened one.
        margin = 2.5 if verse.get("sp") and not speaker else 0.18
        # The full opening wins unless leaving the speaker line out is clearly better.
        rank = match_error + (0.05 if margin > 1 else 0)
        if best is None or rank < best[0]:
            best = (rank, match_error, position, margin)
    _, match_error, position, margin = best
    if match_error > 0.30:
        raise ValueError(f"could not locate first verse (match error {match_error:.1%})")
    return max(0, char_frames[position] - math.ceil(margin / frame_seconds))


def align_verses(chapter, log_probs, frame_seconds, tokenizer, recognized, char_frames, duration):
    """Word starts and an end for every verse, from the first verse to the end of log_probs."""
    verse_words = chapter_words(chapter)
    devanagari_words = [
        [clean(devanagari(word)) for word in verse] for verse in verse_words
    ]
    expected = "".join(
        word.replace(" ", "") for verse in devanagari_words for word in verse
    )
    crop_frame = find_first_verse(chapter["verses"][0], recognized, char_frames, frame_seconds)
    crop_seconds = crop_frame * frame_seconds
    cropped = log_probs[crop_frame:]

    word_ids = [
        [tokenizer.text_to_ids(clean(word)) for word in verse]
        for verse in devanagari_words
    ]
    # Column 0 of the sliced CTC output is the blank, so Sanskrit token k is
    # column k + 1 (ctc_text reads it back as label - 1).
    flattened = [token + 1 for verse in word_ids for word in verse for token in word]
    if len(flattened) >= len(cropped):
        raise ValueError("fewer CTC frames than reference tokens")
    alignment, scores = torchaudio.functional.forced_align(
        cropped[None].contiguous(), torch.tensor([flattened]), blank=0
    )
    spans = torchaudio.functional.merge_tokens(alignment[0], scores[0].exp())
    if len(spans) != len(flattened):
        raise ValueError(
            f"alignment returned {len(spans)} spans for {len(flattened)} tokens"
        )

    result = {}
    offset = 0
    boundaries = []
    for verse, verse_word_ids in zip(chapter["verses"], word_ids):
        if not any(verse_word_ids):
            raise ValueError(f"{verse['id']} has no Sanskrit tokens")
        starts = []
        for index, ids in enumerate(verse_word_ids):
            if not ids and not any(verse_word_ids[index + 1:]):
                # A silent mark (a detached avagraha) ending the verse shares
                # the previous word's start.
                starts.append(starts[-1])
                continue
            # A silent mark elsewhere takes the start of the word after it.
            starts.append(
                round(crop_seconds + spans[offset].start * frame_seconds, 2)
            )
            offset += len(ids)
        last_word_end = crop_seconds + spans[offset - 1].end * frame_seconds
        boundaries.append((starts[0], last_word_end))
        result[verse["id"]] = {"starts": starts}

    for index, (start, spoken_end) in enumerate(boundaries):
        next_start = boundaries[index + 1][0] if index + 1 < len(boundaries) else None
        end = (
            min(spoken_end + 0.4, duration - 0.01)
            if next_start is None
            else min(spoken_end + 0.4, next_start - 0.08)
        )
        if end <= start:
            raise ValueError(f"{chapter['n']}: verse {index + 1} has invalid bounds")
        result[chapter["verses"][index]["id"]]["end"] = round(end, 2)
    if any(boundaries[i][0] >= boundaries[i + 1][0] for i in range(len(boundaries) - 1)):
        raise ValueError("verse starts are not strictly increasing")
    return result, crop_seconds, expected


def align_chapter(model, item, filename, chapter, work_dir, ends=None):
    """Align a chapter; filename is a list when the recording is in parts.

    ends is the last verse in full of a recording cut short (audio.json)."""
    filenames = [filename] if isinstance(filename, str) else filename
    loaded = [load_waveform(item, name, work_dir) for name in filenames]
    sample_rate = loaded[0][1]
    waveform = np.concatenate([part for part, _ in loaded])
    log_probs = infer_ctc_log_probs(model, waveform, sample_rate)
    frame_seconds = len(waveform) / sample_rate / len(log_probs)
    tokenizer = model.tokenizer.tokenizers_dict["sa"]

    recognized, char_frames = ctc_text(log_probs, tokenizer)

    # The reader closes with "iti śrīmad-bhāgavate mahāpurāṇe ..."; stop before it,
    # or the last verse is stretched over words that are not its own.
    end_frame = len(log_probs)
    tail = len(recognized) * 2 // 3
    position, match_error = find_subsequence(COLOPHON, recognized[tail:])
    if match_error <= 0.30:
        # Said twice, the first of them slurred: stop before the first.
        if position:
            first, first_error = find_subsequence(COLOPHON[:17], recognized[tail:tail + position])
            position = first if first_error <= 0.15 else position
        end_frame = max(1, char_frames[tail + position] - math.ceil(0.08 / frame_seconds))
    recited = chapter["verses"]
    if ends:
        stop = [verse["id"] for verse in recited].index(ends) + 1
        opening = clean(" ".join(devanagari(word) for word in words(recited[stop]["l"][0]))).replace(" ", "")
        position, match_error = find_subsequence(opening, recognized)
        if match_error > 0.30:
            raise ValueError(f"the verse after {ends}, where the recording stops, is not heard")
        end_frame = max(1, char_frames[position] - math.ceil(0.08 / frame_seconds))
        recited = recited[:stop]

    # Silence speech that is not in the text, and leave out, one at a time, any verse
    # the reader does not recite; align again after each change.
    verses, missing, silenced, onsets = list(recited), [], 0, {}
    while True:
        char_times = [frame * frame_seconds for frame in char_frames]
        result, crop_seconds, expected = align_verses(
            {**chapter, "verses": verses}, log_probs[:end_frame], frame_seconds,
            tokenizer, recognized, char_frames, end_frame * frame_seconds,
        )
        extras = []
        for verse in verses:
            timing = result[verse["id"]]
            for start, stop in extra_speech(verse, timing, recognized, char_times):
                extras.append((start, stop))
                if start < timing["starts"][len(words(verse.get("sp", "")))]:
                    onsets[verse["id"]] = stop
        if extras and silenced < 10:
            silenced += 1
            log_probs = log_probs.clone()
            for start, stop in extras:
                stretch = slice(max(0, round(start / frame_seconds)), round(stop / frame_seconds))
                log_probs[stretch] = -20.0
                log_probs[stretch, 0] = 0.0
            recognized, char_frames = ctc_text(log_probs, tokenizer)
            continue
        usual_pace = float(np.median([pace(verse, result[verse["id"]]) for verse in verses]))
        heard, worst = min(
            (heard_share(verse, result[verse["id"]], recognized, char_times), index)
            for index, verse in enumerate(verses)
            if not is_unclear(verse, result[verse["id"]], usual_pace, recognized, char_times)
        )
        if heard >= NOT_RECITED:
            break
        missing.append(verses.pop(worst)["id"])
        if len(missing) > max(2, len(recited) // 10):
            raise ValueError(f"too many verses are not heard: {', '.join(missing)}")
    start_frame = round(crop_seconds / frame_seconds)
    transcript, _ = ctc_text(log_probs[start_frame:end_frame], tokenizer)
    cer = edit_distance(expected, transcript) / max(1, len(expected))
    # A short first word can be left stranded before the speech that was silenced.
    for verse in verses:
        starts, speaker = result[verse["id"]]["starts"], len(words(verse.get("sp", "")))
        onset = onsets.get(verse["id"], 0)
        later = [time for time in starts[speaker:] if time >= onset]
        if onset and later:
            starts[speaker:] = [
                time if time >= onset else round(min(onset, later[0]), 2)
                for time in starts[speaker:]
            ]
    if cer > 0.22:
        raise ValueError(f"transcript error {cer:.1%} exceeds 22%")
    timed = {verse["id"] for verse in verses}
    missing = [verse["id"] for verse in chapter["verses"] if verse["id"] not in timed]
    duration = len(waveform) / sample_rate

    if len(filenames) == 1:
        source = {"file": filenames[0], "duration": round(duration, 2)}
    else:
        lengths = [len(part) / sample_rate for part, _ in loaded]
        source = {"parts": split_parts(result, verses, filenames, lengths)}
    return {
        "item": item,
        **source,
        "crop": round(crop_seconds, 2),
        "transcriptError": round(cer, 4),
        **({"missing": missing} if missing else {}),
        "verses": result,
    }


def selected_chapters(args):
    selection = []
    for book, items in SOURCES.items():
        if args.book is not None and args.book != book:
            continue
        text = json.loads((DATA / f"text-{book:02d}.json").read_text())
        chapters = {chapter["n"]: chapter for chapter in text["chapters"]}
        for item in items:
            metadata = archive_metadata(item)
            matched = {}
            for entry in metadata["files"]:
                name = Path(entry.get("name", "")).name
                match = re.match(rf"^{book:02d}-(\d{{2}})", name)
                if match and name.lower().endswith(".mp3"):
                    matched.setdefault(int(match.group(1)), []).append(name)
            for number, filenames in sorted(matched.items()):
                if args.chapter is not None and args.chapter != number:
                    continue
                if number not in chapters:
                    continue
                selection.append((
                    book, number, item,
                    filenames[0] if len(filenames) == 1 else sorted(filenames),
                    chapters[number],
                ))
    # the chapters Dr. Sharma's marked uploads lack
    whole = json.loads((DATA / "audio.json").read_text())
    covered = {(book, number) for book, number, *_ in selection}
    for book in range(1, 13):
        if args.book is not None and args.book != book:
            continue
        text = json.loads((DATA / f"text-{book:02d}.json").read_text())
        for chapter in text["chapters"]:
            number, recording = chapter["n"], whole["chapters"].get(f"{book}.{chapter['n']}")
            if args.chapter is not None and args.chapter != number:
                continue
            if recording and (book, number) not in covered:
                selection.append((book, number, whole["item"], recording["file"], chapter))
    if any(item == whole["item"] for _, _, item, *_ in selection):
        archive_metadata(whole["item"], whole["licenseurl"], "")
    return selection


def write_sync(key, timing, sizes):
    """Write data/bhagavata/sync/<key>.json: a line for each verse."""
    base = f"https://archive.org/download/{urllib.parse.quote(timing['item'])}/"
    parts = timing.get("parts") or [timing]
    files = [
        {
            "src": base + urllib.parse.quote(part["file"]),
            "bytes": sizes[part["file"]],
            "duration": part["duration"],
        }
        for part in parts
    ]
    head = {"item": timing["item"], **(files[0] if len(files) == 1 else {"parts": files})}
    head["error"] = timing["transcriptError"]
    if timing.get("missing"):
        head["missing"] = timing["missing"]
    later = {id_: verse["part"] for id_, verse in timing["verses"].items() if verse.get("part")}
    if later:
        head["part"] = later
    tables = {
        "verses": {id_: [v["starts"][0], v["end"]] for id_, v in timing["verses"].items()},
        "words": {id_: v["starts"] for id_, v in timing["verses"].items()},
    }
    lines = [f" {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in head.items()]
    for name, table in tables.items():
        rows = ",\n".join(f'  "{id_}": {json.dumps(times)}' for id_, times in table.items())
        lines.append(f' "{name}": {{\n{rows}\n }}')
    OUTPUT.mkdir(exist_ok=True)
    (OUTPUT / f"{key}.json").write_text("{\n" + ",\n".join(lines) + "\n}\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--book", type=int, help="only process one book")
    parser.add_argument("--chapter", type=int, help="only process one chapter number")
    parser.add_argument("--force", action="store_true", help="replace existing timings")
    args = parser.parse_args()
    if args.chapter is not None and args.book is None:
        parser.error("--chapter requires --book")

    selection = selected_chapters(args)
    if not selection:
        raise SystemExit("No eligible chapters found")

    model, sizes = load_model(), {}
    whole = json.loads((DATA / "audio.json").read_text())
    with tempfile.TemporaryDirectory(prefix="bhagavata-align-") as directory:
        work_dir = Path(directory)
        for book, number, item, filename, chapter in selection:
            key = f"{book}.{number}"
            if (OUTPUT / f"{key}.json").exists() and not args.force:
                print(f"SKIP {key}: timings already exist")
                continue
            try:
                ends = whole["chapters"][key].get("ends") if item == whole["item"] else None
                timing = align_chapter(model, item, filename, chapter, work_dir, ends)
            except Exception as error:
                print(f"SKIP {key}: {error}", file=sys.stderr)
                continue
            if item not in sizes:
                with urllib.request.urlopen(f"https://archive.org/metadata/{item}/files", timeout=40) as reply:
                    listed = json.load(reply)["result"]
                sizes[item] = {
                    entry["name"]: int(entry["size"]) for entry in listed if entry.get("size")
                }
            write_sync(key, timing, sizes[item])
            print(
                f"OK {key}: {len(chapter['verses'])} verses, "
                f"transcript error {timing['transcriptError']:.1%}"
            )


if __name__ == "__main__":
    main()
