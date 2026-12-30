/* BBD home - "Gold & Ivory" interactions (plain JS, no dependencies) */
(function () {
    'use strict';

    var doc = document;
    var root = doc.querySelector('.gd');
    if (!root) { return; }
    root.classList.add('gd-js');

    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var hasIO = 'IntersectionObserver' in window;

    /* ---------- 1. Newton's cradle loader ---------- */
    var loader = doc.getElementById('gdLoader');
    var pctEl = doc.getElementById('gdLoadPct');
    var barEl = doc.getElementById('gdLoadBar');
    var seen = false;
    try {
        seen = window.sessionStorage.getItem('gdSeen') === '1';
        window.sessionStorage.setItem('gdSeen', '1');
    } catch (e) { /* storage blocked: ignore */ }

    var minShow = seen ? 500 : 2000;     /* first visit: let people enjoy the cradle */
    var t0 = Date.now();
    var progress = 0;
    var finished = false;
    var timer = null;

    function paint(v) {
        var n = Math.round(v);
        if (pctEl) { pctEl.textContent = n + '%'; }
        if (barEl) { barEl.style.width = n + '%'; }
    }

    function hideLoader() {
        if (finished) { return; }
        finished = true;
        if (timer) { clearInterval(timer); }
        paint(100);
        setTimeout(function () {
            if (loader) {
                loader.classList.add('out');
                setTimeout(function () {
                    if (loader && loader.parentNode) { loader.parentNode.removeChild(loader); }
                }, 1000);
            }
            root.classList.add('gd-ready');
        }, 380);
    }

    function whenReady() {
        var wait = Math.max(0, minShow - (Date.now() - t0));
        setTimeout(hideLoader, wait);
    }

    if (loader) {
        timer = setInterval(function () {
            if (progress < 90) {
                progress += Math.random() * 8 + 2;
                paint(Math.min(progress, 90));
            }
        }, 120);
        if (doc.readyState === 'complete') { whenReady(); }
        else { window.addEventListener('load', whenReady); }
        setTimeout(hideLoader, 6000);    /* safety net */
    } else {
        root.classList.add('gd-ready');
    }

    /* ---------- 2. Scroll reveal + jars filling + counters ---------- */
    function countUp(el) {
        var end = parseFloat(el.getAttribute('data-count') || '0');
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        var suffix = el.getAttribute('data-suffix') || '';
        var start = null;
        var dur = 1700;
        if (reduce) { el.textContent = (dec ? end.toFixed(dec) : String(end)) + suffix; return; }
        function step(ts) {
            if (start === null) { start = ts; }
            var p = Math.min(1, (ts - start) / dur);
            var v = end * (1 - Math.pow(1 - p, 3));
            el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-IN')) + suffix;
            if (p < 1) { window.requestAnimationFrame(step); }
        }
        window.requestAnimationFrame(step);
    }

    var targets = root.querySelectorAll('.gd-rv, .gd-io, [data-count]');
    if (!hasIO) {
        Array.prototype.forEach.call(targets, function (el) {
            el.classList.add('in');
            if (el.hasAttribute('data-count')) { countUp(el); }
        });
    } else {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) { return; }
                en.target.classList.add('in');
                if (en.target.hasAttribute('data-count')) { countUp(en.target); }
                io.unobserve(en.target);
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
        Array.prototype.forEach.call(targets, function (el) { io.observe(el); });
    }

    /* ---------- 3. Hero: flavour switch (+ gentle auto-rotate) ---------- */
    var stage = doc.getElementById('gdStage');
    var flavBtns = root.querySelectorAll('.gd-flav button');
    var auto = null;

    function setFlavor(f) {
        if (!stage) { return; }
        stage.setAttribute('data-flavor', f);
        Array.prototype.forEach.call(flavBtns, function (b) {
            b.classList.toggle('on', b.getAttribute('data-flavor') === f);
        });
    }
    function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }

    Array.prototype.forEach.call(flavBtns, function (b) {
        b.addEventListener('click', function () { stopAuto(); setFlavor(b.getAttribute('data-flavor')); });
    });
    if (stage) {
        Array.prototype.forEach.call(stage.querySelectorAll('.gd-pack'), function (p) {
            function pick() { stopAuto(); setFlavor(p.getAttribute('data-flavor')); }
            p.addEventListener('click', pick);
            p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        });
        if (!reduce) {
            auto = setInterval(function () {
                setFlavor(stage.getAttribute('data-flavor') === 'choco' ? 'classic' : 'choco');
            }, 5200);
        }
    }

    /* ---------- 4. Hero: mouse parallax ---------- */
    var hero = doc.getElementById('gdHero');
    if (hero && stage && !reduce && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
        var raf = null;
        hero.addEventListener('mousemove', function (e) {
            if (raf) { return; }
            raf = window.requestAnimationFrame(function () {
                var r = stage.getBoundingClientRect();
                var x = ((e.clientX - r.left) / r.width - 0.5) * 2;
                var y = ((e.clientY - r.top) / r.height - 0.5) * 2;
                stage.style.setProperty('--mx', Math.max(-1, Math.min(1, x)).toFixed(3));
                stage.style.setProperty('--my', Math.max(-1, Math.min(1, y)).toFixed(3));
                raf = null;
            });
        });
        hero.addEventListener('mouseleave', function () {
            stage.style.setProperty('--mx', '0');
            stage.style.setProperty('--my', '0');
        });
    }

    /* ---------- 5. Collection: expanding arches ---------- */
    var panels = root.querySelectorAll('.gd-panel');
    Array.prototype.forEach.call(panels, function (p) {
        function activate() {
            Array.prototype.forEach.call(panels, function (o) { o.classList.remove('on'); });
            p.classList.add('on');
        }
        p.addEventListener('mouseenter', activate);
        p.addEventListener('focus', activate);
        p.addEventListener('click', function (e) {
            /* on touch: first tap opens the panel, second tap follows the link */
            if (!p.classList.contains('on')) { e.preventDefault(); activate(); }
        });
    });
})();