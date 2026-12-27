/* The turning of a leaf, for book.js.

   A leaf is real paper: it bends as it is lifted, carries one page on its front and the next
   on its back, catches the light and throws a shadow. To bend a page it is cut into upright
   strips, each at its own angle; and to have the page on every strip without laying its
   text out again and again, the page is first read off the screen as a list of words with
   their places (`picture`), of which each strip gets the few that fall on it.

   It can be heard, too: `sound`.

   window.leaf = { picture, turn, clear, keep, kept, sound }. Without this script the pages change at once. */
(function () {
    'use strict';
    var here = document.currentScript.src;
    var root = document.documentElement;
    var make = function (cls) { var el = document.createElement('div'); el.className = cls; return el; };

    /* ---- Reading a page off the screen ------------------------------------------------ */

    var LOOK = ['font-style', 'font-weight', 'font-size', 'font-family', 'font-variant-ligatures', 'font-variant-caps', 'font-variant-numeric', 'font-feature-settings', 'letter-spacing', 'text-transform', 'color', 'text-decoration-line', 'text-decoration-color', 'text-decoration-thickness', 'text-underline-offset', 'opacity'];

    /** The page as plain data: { w, h, looks, words: [text, look, lang, x, y, w, h], boxes }. */
    function picture(pg) {
        var home = pg.getBoundingClientRect(), pic = { w: home.width, h: home.height, looks: [], words: [], boxes: [] };
        var looks = new Map(), grounds = new Map(), range = document.createRange();
        [].forEach.call(pg.children, function (part) {
            var frame = part.getBoundingClientRect();
            var texts = part.classList.contains('win') ? [].slice.call(part.children).filter(function (f) { return !f.hidden; }) : [part];
            // of a chapter, only the verses that are on this page
            texts.forEach(function (text) {
                if (text === part) { read(text, frame); return; }
                [].forEach.call(text.children, function (el) { if (seen(el.getBoundingClientRect(), frame)) read(el, frame); });
            });
        });
        return pic;

        function look(el) {
            if (!looks.has(el)) {
                var s = getComputedStyle(el), a = el.closest('a'), css = LOOK.map(function (k) { return k + ':' + s.getPropertyValue(k); });
                if (a && a !== el) { s = getComputedStyle(a); css.push('text-decoration-line:' + s.textDecorationLine, 'text-decoration-color:' + s.textDecorationColor); }
                css = css.join(';');
                var i = pic.looks.indexOf(css);
                looks.set(el, i < 0 ? pic.looks.push(css) - 1 : i);
            }
            return looks.get(el);
        }

        function read(text, frame) {
            // coloured grounds and rules, under the words
            [text].concat([].slice.call(text.getElementsByTagName('*'))).forEach(function (el) {
                var css = ground(el);
                if (css && !folded(el)) [].forEach.call(el.getClientRects(), function (r) { if (seen(r, frame)) pic.boxes.push([css, r.left - home.left, r.top - home.top, r.width, r.height]); });
            });
            var walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), node;
            while ((node = walk.nextNode())) {
                if (!node.data.trim() || folded(node.parentElement)) continue;
                range.selectNodeContents(node);
                var all = range.getBoundingClientRect();
                if (!all.width || !seen(all, frame)) continue;
                var long = all.width > frame.width + 1; // it runs over several pages
                words(node, long ? edge(node, frame.left) : 0, long ? edge(node, frame.right) : node.length, frame);
            }
        }

        // most kinds of element have neither, so each kind is looked at once
        function ground(el) {
            if (el.tagName === 'IMG') return el.complete && el.naturalWidth ? 'background:url("' + el.currentSrc + '") 0 0/100% 100%;box-shadow:' + getComputedStyle(el).boxShadow : '';
            var kind = el.tagName + '.' + el.className;
            if (!grounds.has(kind)) {
                var s = getComputedStyle(el), bare = /^rgba\(.*, 0\)$|^transparent$/.test(s.backgroundColor) && s.backgroundImage === 'none' && s.boxShadow === 'none' && (s.borderStyle === 'none' || !parseFloat(s.borderTopWidth) && !parseFloat(s.borderRightWidth) && !parseFloat(s.borderBottomWidth) && !parseFloat(s.borderLeftWidth));
                grounds.set(kind, bare ? '' : 'background:' + s.backgroundColor + ' ' + s.backgroundImage + ' ' + s.backgroundPosition + '/' + s.backgroundSize + ' ' + s.backgroundRepeat + ';box-shadow:' + s.boxShadow + ';border-radius:' + s.borderRadius + ';border-style:' + s.borderStyle + ';border-width:' + s.borderWidth + ';border-color:' + s.borderColor);
            }
            return grounds.get(kind);
        }
        function folded(el) { return !!el.closest('details:not([open]) > :not(summary)'); }

        function seen(r, frame) { return r.right > frame.left + 0.5 && r.left < frame.right - 0.5 && r.bottom > frame.top && r.top < frame.bottom; }

        // where in a long text the page begins or ends: columns only go to the right
        function edge(node, x) {
            var a = 0, b = node.length;
            while (a < b) {
                var m = (a + b) >> 1, r = box(node, m, Math.min(node.length, m + 1));
                if (r && r.left < x - 1) a = m + 1; else b = m;
            }
            return a;
        }
        function box(node, a, b) {
            range.setStart(node, a);
            range.setEnd(node, b);
            var r = range.getClientRects();
            return r.length ? r[r.length - 1] : null;
        }

        function words(node, from, to, frame) {
            // a daṇḍa goes with the word before it, or it may be drawn from another font
            var find = /\S+(?: +[।॥०-९]+)*/g, el = node.parentElement, lang = (el.closest('[lang]') || root).lang, m;
            find.lastIndex = from;
            while ((m = find.exec(node.data)) && m.index < to) {
                range.setStart(node, m.index);
                range.setEnd(node, m.index + m[0].length);
                var rects = range.getClientRects();
                if (rects.length === 1) put(m[0], rects[0]);
                else if (rects.length) { // broken at the end of a line
                    var start = m.index, end = start + m[0].length, was = box(node, start, start + 1);
                    for (var i = start + 1; i <= end; i++) {
                        var r = i < end ? box(node, i, i + 1) : null;
                        if (i < end && (!r || !was || Math.abs(r.top - was.top) < 4 && Math.abs(r.left - was.left) < frame.width)) continue;
                        range.setStart(node, start);
                        range.setEnd(node, i);
                        var bit = node.data.slice(start, i), hyphen = i < end && /[a-zÀ-ɏḀ-ỿ]$/i.test(bit) && getComputedStyle(el).hyphens === 'auto';
                        put(bit + (hyphen ? '‐' : ''), widest(range.getClientRects()));
                        start = i;
                        was = r;
                    }
                }
            }
            // (a part that begins a line also has an empty box at the end of the one before)
            function widest(list) { return [].reduce.call(list, function (a, b) { return b.width > a.width ? b : a; }); }
            function put(word, r) {
                if (seen(r, frame)) pic.words.push([word, look(el), lang, r.left - home.left, r.top - home.top, r.width, r.height]);
            }
        }
    }

    /** What of a picture falls between two uprights, on paper: a face of a strip, or a whole page. */
    function sheet(pic, side, from, to) {
        var face = make('face'), page = make('sheet sheet-' + side);
        face.appendChild(page);
        if (!pic) { page.classList.add('blank'); return face; }
        page.style.cssText = 'width:' + pic.w + 'px;left:' + -from + 'px';
        var over = function (x, w) { return x < to + 4 && x + w > from - 4; };
        pic.boxes.forEach(function (b) {
            if (!over(b[1], b[3])) return;
            var el = document.createElement('i');
            el.style.cssText = b[0] + ';left:' + b[1] + 'px;top:' + b[2] + 'px;width:' + b[3] + 'px;height:' + b[4] + 'px';
            page.appendChild(el);
        });
        pic.words.forEach(function (w) {
            if (!over(w[3], w[5])) return;
            var el = document.createElement('span');
            el.textContent = w[0];
            el.lang = w[2];
            el.style.cssText = pic.looks[w[1]] + (/ /.test(w[0]) ? ';width:' + w[5] + 'px;text-align-last:justify' : '') + ';left:' + w[3] + 'px;top:' + w[4] + 'px;line-height:' + w[6] + 'px';
            page.appendChild(el);
        });
        return face;
    }

    /* ---- Paper ------------------------------------------------------------------------ */

    var LAP = 1.2; // each strip goes a little under the next, so that no light comes between
    var PI = Math.PI, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

    /** The angle of the paper at `s` (0 at the spine, 1 at the free edge) when it is `e` of the
     *  way over: the hand lifts the edge first, and in the air the edge trails behind. */
    function angle(s, e) {
        var bend = Math.sin(PI * e) * 2.5 * Math.cos(PI * clamp(e / 0.8, 0, 1));
        return clamp(PI * e + bend * (Math.pow(s, 1.2) - 0.45), 0, PI);
    }

    var LIGHT = [-0.42, 0.907]; // from over the left shoulder
    function shade(a, back) {
        var b = (-Math.sin(a) * LIGHT[0] + Math.cos(a) * LIGHT[1]) * (back ? -1 : 1) / LIGHT[1];
        return b >= 1 ? 0 : clamp((1 - b) * 0.42, 0, 0.5);
    }

    var stack = null; // the leaves in the air, all going the same way, and what they lie on

    function clear() {
        if (!stack) return;
        cancelAnimationFrame(stack.frame);
        stack.el.remove();
        var end = stack.end;
        stack = null;
        end.forEach(function (f) { f(); });
    }

    /** Turns a leaf. `was` and `now` are the pictures of the pages before and after, { l, r },
     *  with no `l` where there is one page; `way` is 'next' or 'prev'. The page itself must
     *  already show `now`. With `held`, the leaf waits for `move` and `drop`. */
    function turn(book, way, was, now, end, held) {
        if (stack && (stack.way !== way || stack.held || stack.leaves.length > 3)) clear();
        var next = way === 'next', two = !!now.l, right = book.querySelector('.pg-r'), left = book.querySelector('.pg-l');
        var W = right.offsetWidth, H = right.offsetHeight, X = right.offsetLeft, Y = right.offsetTop;
        if (!stack) {
            var el = make('turning'), halves = {};
            el.setAttribute('aria-hidden', 'true');
            // each page as it was, until the leaf has come down on it; and the shadow on it
            [['l', left, two], ['r', right, true]].forEach(function (h) {
                if (!h[2]) return;
                var half = halves[h[0]] = make('half');
                half.style.cssText = 'left:' + h[1].offsetLeft + 'px;top:' + Y + 'px;width:' + h[1].offsetWidth + 'px;height:' + H + 'px';
                if (h[0] === (next ? 'l' : 'r')) half.appendChild(sheet(was[h[0]], h[0], 0, W));
                half.shadow = make('shadow shadow-' + h[0]);
                half.appendChild(half.shadow);
                el.appendChild(half);
            });
            var air = make('air');
            air.style.cssText = 'left:' + X + 'px;top:' + Y + 'px;height:' + H + 'px;perspective-origin:' + (two ? 0 : W * 0.5) + 'px ' + H * 0.42 + 'px;perspective:' + Math.round(Math.max(1500, W * 4.6)) + 'px';
            var room = make('room');
            air.appendChild(room);
            el.appendChild(air);
            book.appendChild(el);
            stack = { el: el, room: room, halves: halves, way: way, leaves: [], end: [], held: held };
        }
        var mine = stack, front = next ? was.r : now.r, back = next ? now.l : was.l;
        var n = Math.round(clamp(W / 42, 9, 15)), sw = W / n, strips = [];
        for (var i = 0; i < n; i++) {
            var strip = make('strip'), a = i * sw, b = (i + 1) * sw, faces = [sheet(front, 'r', a, b), sheet(two ? back : null, 'l', W - b - LAP, W - a)];
            strip.style.width = sw + LAP + 'px';
            faces[1].classList.add('back');
            strip.lit = faces.map(function (f, k) {
                // an even shade, and over it one that grows to the darker side, so that strip runs
                // into strip; a back is seen from behind, so its sides are the other way about
                var pair = [make('dark'), make('dark slope')];
                pair.forEach(function (d) { f.appendChild(d); });
                strip.appendChild(f);
                return pair;
            });
            mine.room.appendChild(strip);
            strips.push(strip);
        }
        var leaf = { e: 0, at: function (e) {
            leaf.e = e;
            var x = 0, z = 0, depth = mine.leaves.indexOf(leaf) * 0.4, last = angleAt(0);
            leaf.x = 0; leaf.z = 0;
            for (var i = 0; i < n; i++) {
                var a = angleAt((i + 0.5) / n), here = angleAt((i + 1) / n);
                strips[i].style.transform = 'translate3d(' + (x + Math.sin(a) * depth).toFixed(2) + 'px,0,' + (z - Math.cos(a) * depth).toFixed(2) + 'px) rotateY(' + (-a * 180 / PI).toFixed(2) + 'deg)';
                for (var k = 0; k < 2; k++) {
                    var d0 = shade(last, k), d1 = shade(here, k), low = Math.min(d0, d1), pair = strips[i].lit[k];
                    pair[0].style.opacity = low.toFixed(3);
                    pair[1].style.opacity = ((Math.max(d0, d1) - low) / (1 - low)).toFixed(3);
                    pair[1].style.transform = d1 > d0 === !k ? '' : 'scaleX(-1)';
                }
                x += Math.cos(a) * sw;
                z += Math.sin(a) * sw;
                last = here;
            }
            leaf.x = x;
            leaf.z = z;
        } };
        // with one page, the leaf is out of sight once it is past the edge of the screen
        function angleAt(s) { var a = angle(s, two ? leaf.e : next ? leaf.e * 0.6 : 0.4 + leaf.e * 0.6); return next ? a : PI - a; }
        function reach(e) { var x = 0, was = leaf.e; leaf.e = e; for (var i = 0; i < n; i++) x += Math.cos(angleAt((i + 0.5) / n)) * sw; leaf.e = was; return x; }
        mine.leaves.push(leaf);
        mine.end.push(end);
        leaf.at(0);
        shadows();

        // where the free edges are, the leaf's shadow falls just beyond them
        function shadows() {
            var r = 0, l = 0, high = 0;
            mine.leaves.forEach(function (f) { if (f.e > 0 && f.e < 1) { r = Math.max(r, f.x); l = Math.max(l, -f.x); high = Math.max(high, f.z); } });
            var lift = clamp(high / W, 0, 1);
            [['r', r, 1], ['l', l, -1]].forEach(function (s) {
                var half = mine.halves[s[0]];
                if (!half) return;
                half.shadow.style.transform = 'translateX(' + s[2] * s[1] + 'px) scaleX(' + (0.12 + lift * 0.75) + ')';
                half.shadow.style.opacity = (Math.min(1, lift * 4) * (0.75 - lift * 0.35) * (s[2] < 0 ? clamp(l / W * 3, 0, 1) : two ? 1 : clamp((next ? 1 - leaf.e : leaf.e) * 3, 0, 1))).toFixed(3);
            });
        }

        var TIME = two ? 820 : 620;
        function fly(from, to, time) {
            var began = null;
            leaf.fly = function (now) {
                if (began === null) began = now;
                var t = clamp((now - began) / time, 0, 1);
                // it is lifted slowly, falls over, and is laid down gently
                var soft = from ? 1 - Math.pow(1 - t, 2.2) : t < 0.5 ? 2.6 * Math.pow(t, 2.38) : 1 - Math.pow(2 - 2 * t, 2.1) / 2;
                leaf.at(from + (to - from) * clamp(soft, 0, 1));
                if (t === 1) leaf.fly = null;
                return t < 1;
            };
            if (!mine.frame) mine.frame = requestAnimationFrame(tick);
        }
        function tick(now) {
            var busy = false;
            mine.leaves.forEach(function (f) { if (f.fly && f.fly(now)) busy = true; });
            shadows();
            mine.frame = busy ? requestAnimationFrame(tick) : 0;
            if (!busy && stack === mine) clear();
        }
        if (!held) { fly(0, 1, TIME); rustle(way, two, 0); }
        return {
            /** Brings the free edge `px` along from where it lay. Returns how far over the leaf is. */
            move: function (px) {
                if (stack !== mine) return 0;
                var a = 0, b = 0.97, home = reach(0);
                for (var i = 0; i < 12; i++) { var m = (a + b) / 2; if (Math.abs(reach(m) - home) < px) a = m; else b = m; }
                leaf.at(px > 0 ? a : 0);
                shadows();
                return leaf.e;
            },
            drop: function (on, then) {
                if (then) mine.end.push(then);
                if (stack !== mine) return;
                if (on) rustle(way, two, leaf.e);
                fly(leaf.e, on ? 1 : 0, Math.max(160, TIME * 0.75 * (on ? 1 - leaf.e : leaf.e)));
            }
        };
    }

    /* ---- Its sound ----------------------------------------------------------------------
       Leaves of a real book, recorded (tools/sound/): TAKES of them in one small file, SLOT seconds
       apart, of which each leaf that goes over gets one. The file is fetched when the page is
       there to be read, and what plays it is made then too, for that takes a moment. Browsers let a
       page be heard only once it has been touched, so the leaf that brings in a new chapter may be silent. */

    var TAKES = 6, SLOT = 1.2, SOFT = 0.4, REST = 5000, Ear = window.AudioContext || window.webkitAudioContext;
    var on = false, takes = null, asked = false, ear = null, open = false, last = -1, began = -1e3, playing = [], rest = 0;

    /** Whether the leaves are heard. With `soon`, a leaf is in the air already. */
    function sound(yes, soon) {
        on = yes && !!Ear;
        if (!on) { playing.forEach(fade); return; }
        if (asked) return;
        asked = true;
        var get = function () {
            fetch(new URL('library/pages.mp3', here)).then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(); }).then(function (file) {
                if (!ear) {
                    if (navigator.audioSession) try { navigator.audioSession.type = 'ambient'; } catch (e) { /* the music you have on goes on, if it can */ }
                    ear = new Ear();
                    ear.suspend();
                }
                return new Promise(function (done, no) { var too = ear.decodeAudioData(file, done, no); if (too) too.catch(no); }); // (an old Safari has only the callbacks)
            }).then(function (sounds) { takes = sounds; if (late) late(); }).catch(function () { asked = false; /* they are silent, then */ });
        };
        var wait = function () { (window.requestIdleCallback || setTimeout)(get); };
        if (soon) get(); else if (document.readyState === 'complete') wait(); else window.addEventListener('load', wait);
    }

    /** Has it play, if the browser lets it, and rest again when no leaf has turned for a few seconds. */
    function wake() {
        clearTimeout(rest);
        rest = setTimeout(function () { ear.suspend(); }, REST);
        return ear.resume().then(function () { open = true; });
    }
    // Safari lets it begin only while it deals with a press or a key, and neither the wheel nor a swipe is one: the first on the page will do
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (type) { window.addEventListener(type, function () { if (on && ear && !open) wake().catch(function () { /* not yet, then */ }); }, true); });
    // what is still heard as you leave is not to go on when you come back
    window.addEventListener('pagehide', function () { playing.forEach(function (one) { one.source.stop(); }); });

    var late = null; // a leaf that went before its sound was there

    function rustle(way, two, from) {
        var asks = performance.now(), quick = asks - began < 110;
        if (!on || quick || document.hidden) return;
        late = takes ? null : function () { late = null; if (on && performance.now() - asks < 300) play(); };
        if (takes) play();

        function play() {
            var runs = ear.state === 'running', woken = wake();
            if (runs) start(); else woken.then(function () { if (performance.now() - asks < 700) start(); }, function () { /* not yet touched */ });
        }
        function start() {
            var take, now = ear.currentTime, source = ear.createBufferSource(), level = ear.createGain(), out = level;
            // it begins where the leaf is: one that was let go is over in part, and some headphones take their time to wake
            var gone = Math.min(SLOT - 0.3, from * 0.6 + Math.max(0, (performance.now() - asks) / 1000 - 0.15));
            do take = Math.floor(Math.random() * TAKES); while (take === last);
            last = take;
            began = asks;
            while (playing.length > 2) fade(playing.shift());
            source.buffer = takes;
            source.playbackRate.value = (two ? 1 : 1.18) * (0.96 + Math.random() * 0.08); // one page alone is turned faster
            level.gain.setValueAtTime(0, now);
            level.gain.linearRampToValueAtTime(SOFT * (0.85 + Math.random() * 0.15), now + 0.012);
            source.connect(level);
            if (two && ear.createStereoPanner) { // it goes over from the one side to the other
                var side = way === 'next' ? 0.35 : -0.35;
                out = ear.createStereoPanner();
                out.pan.setValueAtTime(side, now);
                out.pan.linearRampToValueAtTime(-side, now + 0.8);
                level.connect(out);
            }
            out.connect(ear.destination);
            var one = { source: source, level: level };
            playing.push(one);
            source.onended = function () { playing = playing.filter(function (p) { return p !== one; }); };
            source.start(now, take * SLOT + gone, SLOT - 0.05 - gone);
        }
    }
    function fade(one) {
        var now = ear.currentTime;
        one.level.gain.cancelScheduledValues(now);
        one.level.gain.setTargetAtTime(0, now, 0.03);
        one.source.stop(now + 0.2);
    }

    var pages = function (book, two) { return { l: two ? picture(book.querySelector('.pg-l')) : null, r: picture(book.querySelector('.pg-r')) }; };

    /* ---- From one chapter's file to the next: the page left behind is carried over ------ */

    function keep(book, two) {
        try { sessionStorage.leaf = JSON.stringify(pages(book, two)); } catch (e) { /* then it changes at once */ }
        window.addEventListener('pageswap', function (e) { if (e.viewTransition) e.viewTransition.skipTransition(); }, { once: true });
    }
    function kept(book, two) {
        var was = null;
        try { was = JSON.parse(sessionStorage.leaf || 'null'); sessionStorage.removeItem('leaf'); } catch (e) { return null; }
        var r = book.querySelector('.pg-r').getBoundingClientRect();
        return was && !was.l === !two && Math.abs(was.r.w - r.width) < 1 && Math.abs(was.r.h - r.height) < 1 ? was : null;
    }

    window.leaf = { picture: pages, turn: turn, clear: clear, keep: keep, kept: kept, sound: sound };
})();
