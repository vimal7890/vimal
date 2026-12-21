/* The Bhāgavata reader: remembers what is shown, opens the choices on wide
   screens, fills the book, chapter and verse menus, and steps from chapter to
   chapter with the arrow keys. Without it the page still reads, with every text
   shown. */
(function () {
    var KEY = 'vamsha-bhagavata-show';
    var form = document.querySelector('.show-form');
    if (form) {
        var boxes = [].slice.call(form.querySelectorAll('input[type="checkbox"]'));
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
        if (saved) boxes.forEach(function (b) { if (b.id in saved) b.checked = !!saved[b.id]; });
        form.addEventListener('change', function () {
            var state = {};
            boxes.forEach(function (b) { state[b.id] = b.checked; });
            try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: not remembered */ }
        });
        var details = form.closest('details');
        if (details && window.matchMedia('(min-width: 900px)').matches) details.open = true;
    }

    var jump = document.querySelector('.jump');
    if (jump) {
        var books = jump.getAttribute('data-books').split(',').map(Number);
        var book = +jump.getAttribute('data-book'), chapter = +jump.getAttribute('data-chapter');
        var verses = jump.getAttribute('data-verses').split(' ').map(function (s) { return s.split(':'); });
        var bSel = jump.querySelector('select[name="b"]'), cSel = jump.querySelector('select[name="c"]'), vSel = jump.querySelector('select[name="v"]');
        books.forEach(function (n, i) { bSel.add(new Option(String(i + 1), String(i + 1), false, i + 1 === book)); });
        for (var c = 1; c <= books[book - 1]; c++) cSel.add(new Option(String(c), String(c), false, c === chapter));
        var seen = {};
        vSel.add(new Option('–', '', true, true));
        verses.forEach(function (p) {
            // a number GRETIL gives twice is listed twice, the second marked
            var label = seen[p[1]] ? p[1] + ' (again)' : p[1];
            seen[p[1]] = 1;
            vSel.add(new Option(label, p[0]));
        });
        bSel.addEventListener('change', function () { location.href = '../' + bSel.value + '/1.html'; });
        cSel.addEventListener('change', function () { location.href = cSel.value + '.html'; });
        vSel.addEventListener('change', function () { if (vSel.value) location.hash = vSel.value; });
        jump.hidden = false;
    }

    // One player, or one for each part when the recording is in several files.
    var players = [].slice.call(document.querySelectorAll('.listen audio[data-verse-audio]'));
    players.forEach(function (verseAudio, part) {
        document.body.classList.add('hears');
        var status = document.querySelector('.listen .audio-status');
        var verseList = document.querySelector('.bverses');
        var timedVerses = [].slice.call(document.querySelectorAll('.bv[data-times]')).filter(function (node) {
            return (+node.getAttribute('data-part') || 0) === part;
        }).map(function (node) {
            return {
                node: node,
                starts: JSON.parse(node.getAttribute('data-times')),
                end: +node.getAttribute('data-end'),
                words: [].slice.call(node.querySelectorAll('.chant-word'))
            };
        });
        var pendingSeek = null, stopAt = null, frame = 0, activeVerse = null;

        function clearVerse(verse) {
            verse.node.classList.remove('playing');
            verse.words.forEach(function (word) { word.classList.remove('on'); });
        }

        function clearAll() {
            timedVerses.forEach(clearVerse);
            activeVerse = null;
        }

        function wordAt(starts, time) {
            var low = 0, high = starts.length;
            while (low < high) {
                var middle = (low + high) >> 1;
                if (starts[middle] <= time) low = middle + 1;
                else high = middle;
            }
            return low - 1;
        }

        function finishVerse(time) {
            if (stopAt === null || time < stopAt) return false;
            // Well past the end means the listener moved the slider: play on.
            if (time > stopAt + 1.5) { stopAt = null; return false; }
            verseAudio.pause();
            verseAudio.currentTime = stopAt;
            stopAt = null;
            clearAll();
            return true;
        }

        function follow() {
            if (verseAudio.paused) { frame = 0; return; }
            var time = verseAudio.currentTime;
            if (finishVerse(time)) return;
            var current = null, i;
            for (i = 0; i < timedVerses.length; i++) {
                if (time >= timedVerses[i].starts[0] && time < timedVerses[i].end) {
                    current = timedVerses[i];
                    break;
                }
            }
            if (activeVerse !== current) {
                if (activeVerse) clearVerse(activeVerse);
                activeVerse = current;
                if (activeVerse) activeVerse.node.classList.add('playing');
            }
            if (current) {
                var index = wordAt(current.starts, time);
                current.words.forEach(function (word) {
                    var from = +word.getAttribute('data-from');
                    var to = +word.getAttribute('data-to');
                    word.classList.toggle('on', index >= from && index <= to);
                });
            }
            frame = requestAnimationFrame(follow);
        }

        function update() {
            if (finishVerse(verseAudio.currentTime)) return;
            if (!verseAudio.paused && !frame) frame = requestAnimationFrame(follow);
        }

        function seek(time) {
            try {
                verseAudio.currentTime = time;
                return true;
            } catch (error) {
                if (status) status.textContent = 'Could not seek to that word: ' + error.message;
                pendingSeek = null;
                stopAt = null;
                verseAudio.muted = false;
                verseAudio.pause();
                return false;
            }
        }

        verseAudio.addEventListener('loadedmetadata', function () {
            if (pendingSeek) seek(pendingSeek.time);
        });
        verseAudio.addEventListener('seeked', function () {
            if (!pendingSeek) return;
            pendingSeek = null;
            verseAudio.muted = false;
        });
        verseAudio.addEventListener('play', function () {
            players.forEach(function (other) { if (other !== verseAudio) other.pause(); });
            [].forEach.call(document.querySelectorAll('.chant-word.on'), function (word) { word.classList.remove('on'); });
            update();
        });
        verseAudio.addEventListener('timeupdate', update);
        verseAudio.addEventListener('pause', function () {
            cancelAnimationFrame(frame);
            frame = 0;
            if (activeVerse) activeVerse.node.classList.remove('playing');
            activeVerse = null;
        });
        verseAudio.addEventListener('ended', function () {
            clearAll();
            stopAt = null;
            frame = 0;
        });
        verseAudio.addEventListener('error', function () {
            if (status) status.textContent = 'The recording could not be loaded. See its Internet Archive link below.';
        });
        if (verseList) verseList.addEventListener('click', function (event) {
            var word = event.target.closest('.chant-word');
            if (!word) return;
            var verse = word.closest('.bv');
            var entry = timedVerses.find(function (item) { return item.node === verse; });
            var index = +word.getAttribute('data-from');
            if (!entry || !Number.isInteger(index) || index < 0 || index >= entry.starts.length) return;
            var start = entry.starts[index];
            stopAt = entry.end;
            pendingSeek = { time: start };
            if (status) status.textContent = '';
            if (verseAudio.readyState >= 1) {
                if (!seek(start)) return;
                pendingSeek = null;
                verseAudio.muted = false;
            } else {
                verseAudio.muted = true;
                if (verseAudio.networkState === 0) verseAudio.load();
            }
            var playback = verseAudio.play();
            if (playback && playback.catch) playback.catch(function (error) {
                if (status) status.textContent = 'Playback could not start: ' + error.message;
                verseAudio.muted = false;
                pendingSeek = null;
                stopAt = null;
            });
        });
        verseAudio.addEventListener('seeked', update);
    });

    document.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        var t = event.target;
        if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA|BUTTON|AUDIO)$/.test(t.tagName))) return;
        var rel = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
        var link = rel && document.querySelector('.verse-head a[rel="' + rel + '"], .pager a[rel="' + rel + '"]');
        if (link) location.href = link.href;
    });
})();
