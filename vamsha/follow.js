/* Follows a text along with its recording: the verse being chanted is lit, and the
   word where words are timed. Pressing a word plays from it to the end of its verse;
   pressing a verse's number plays on from there. The verse is brought into view until
   the reader scrolls away. The times come from data/<text>/sync/, which the build puts
   on each verse (data-times, data-end, and data-part where the recording is in several
   files); the players carry data-sync. Without this script the page reads as before and
   the recording plays by itself. */
(function () {
    var players = [].slice.call(document.querySelectorAll('audio[data-sync]'));
    if (!players.length) return;
    document.body.classList.add('hears');
    var status = document.querySelector('.listen .audio-status');
    var say = function (text) { if (status) status.textContent = text; };
    var scrolled = false; // the reader has moved about since the playing began
    // as a book (book.js), the pages are turned to the verse instead, until the reader turns one
    var asBook = document.documentElement.classList.contains('book');
    window.addEventListener('bookturn', function () { scrolled = true; });
    if (!asBook) ['wheel', 'touchmove'].forEach(function (type) {
        window.addEventListener(type, function () { scrolled = true; }, { passive: true });
    });
    window.addEventListener('keydown', function (event) {
        if (!asBook && /^(Page|Arrow(Up|Down)$|Home$|End$| $)/.test(event.key)) scrolled = true;
    });

    var entries = [].slice.call(document.querySelectorAll('.bv[data-times]')).map(function (node) {
        return {
            node: node,
            part: +node.getAttribute('data-part') || 0,
            starts: JSON.parse(node.getAttribute('data-times')),
            end: +node.getAttribute('data-end'),
            words: [].slice.call(node.querySelectorAll('.chant-word')).map(function (word) {
                return { node: word, from: +word.getAttribute('data-from'), to: +word.getAttribute('data-to') };
            })
        };
    });

    var tracks = players.map(function (audio, part) {
        var verses = entries.filter(function (entry) { return entry.part === part; });
        var waiting = null, stopAt = null, frame = 0, lit = null, at = null;

        function light(verse, index) {
            if (lit && lit !== verse) {
                lit.node.classList.remove('playing');
                if (lit.node.twin) lit.node.twin.classList.remove('playing');
                lit.words.forEach(function (word) { word.node.classList.remove('on'); });
            }
            if (verse && lit !== verse) {
                verse.node.classList.add('playing');
                if (verse.node.twin) verse.node.twin.classList.add('playing');
                var box = verse.node.getBoundingClientRect();
                if (!asBook && !scrolled && (box.top < 60 || box.bottom > window.innerHeight)) {
                    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    verse.node.scrollIntoView({ block: box.height > window.innerHeight * 0.8 ? 'start' : 'center', behavior: calm ? 'auto' : 'smooth' });
                }
            }
            lit = verse;
            var now = null;
            if (verse) verse.words.forEach(function (word) {
                var on = index >= word.from && index <= word.to;
                if (on && !now && word.node.getClientRects().length) now = word.node;
                word.node.classList.toggle('on', on);
            });
            if (window.book && verse && !scrolled && now !== at) window.book.show(now || verse.node);
            at = now;
        }

        function atEnd(time) {
            if (stopAt === null || time < stopAt) return false;
            // Well past the end means the listener moved the slider: play on.
            if (time > stopAt + 1.5) { stopAt = null; return false; }
            audio.pause();
            audio.currentTime = stopAt;
            stopAt = null;
            light(null);
            return true;
        }

        function follow() {
            frame = 0;
            if (audio.paused) return;
            var time = audio.currentTime;
            if (atEnd(time)) return;
            var verse = null, index = -1;
            for (var i = 0; i < verses.length && !verse; i++) {
                if (time >= verses[i].starts[0] && time < verses[i].end) verse = verses[i];
            }
            if (verse) while (index + 1 < verse.starts.length && verse.starts[index + 1] <= time) index++;
            light(verse, index);
            frame = requestAnimationFrame(follow);
        }

        function update() {
            if (!atEnd(audio.currentTime) && !audio.paused && !frame) follow();
        }

        audio.addEventListener('loadedmetadata', function () {
            if (waiting !== null) audio.currentTime = waiting;
        });
        audio.addEventListener('seeked', function () {
            if (waiting !== null) { waiting = null; audio.muted = false; }
            update();
        });
        audio.addEventListener('play', function () {
            // one recording at a time, the plain one included
            [].forEach.call(document.querySelectorAll('audio'), function (other) { if (other !== audio) other.pause(); });
            scrolled = false;
            update();
        });
        audio.addEventListener('timeupdate', update);
        audio.addEventListener('pause', function () {
            cancelAnimationFrame(frame);
            frame = 0;
            light(null);
        });
        audio.addEventListener('ended', function () { stopAt = null; light(null); });
        audio.addEventListener('error', function () {
            waiting = null;
            audio.muted = false;
            say('The recording could not be loaded. It is linked below, at the Internet Archive.');
        });

        return {
            play: function (time, until) {
                var details = audio.closest('details');
                if (details && !asBook) details.open = true; // so that it can be paused
                say('');
                stopAt = until;
                if (audio.readyState >= 1) {
                    audio.currentTime = time;
                } else {
                    // silent until it has got to the place
                    waiting = time;
                    audio.muted = true;
                    if (audio.networkState === 0) audio.load();
                }
                var playing = audio.play();
                if (playing && playing.catch) playing.catch(function (error) {
                    if (error.name === 'AbortError') return; // paused, or another place chosen
                    waiting = stopAt = null;
                    audio.muted = false;
                    say('Playback could not start: ' + error.message);
                });
            }
        };
    });

    entries.forEach(function (entry) {
        entry.words.forEach(function (word) {
            word.node.addEventListener('click', function () {
                if (String(window.getSelection())) return; // selecting text is not pressing a word
                tracks[entry.part].play(entry.starts[word.from], entry.end);
            });
        });
        var number = entry.node.querySelector('.bv-n a');
        if (number) number.addEventListener('click', function (event) {
            if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            tracks[entry.part].play(entry.starts[0], null);
        });
    });

    // the plain recording pauses the followed one too
    [].forEach.call(document.querySelectorAll('audio:not([data-sync])'), function (audio) {
        audio.addEventListener('play', function () { players.forEach(function (other) { other.pause(); }); });
    });
})();
