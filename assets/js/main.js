(function () {
    'use strict';

    var root = document.documentElement;

    /* ---------- Theme ---------- */
    var themeBtn = document.querySelector('.theme-toggle');

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        var dark = theme === 'dark';
        themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        themeBtn.querySelector('i').className = dark ? 'bx bx-sun' : 'bx bx-moon';
    }

    applyTheme(root.getAttribute('data-theme') || 'light');

    themeBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', next);
        applyTheme(next);
    });

    /* ---------- Mobile menu ---------- */
    var navBtn = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');

    function setMenu(open) {
        nav.classList.toggle('is-open', open);
        navBtn.setAttribute('aria-expanded', String(open));
        navBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        navBtn.querySelector('i').className = open ? 'bx bx-x' : 'bx bx-menu';
    }

    navBtn.addEventListener('click', function () {
        setMenu(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (e) {
        if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) {
            setMenu(false);
            navBtn.focus();
        }
    });

    /* ---------- Header border on scroll ---------- */
    var header = document.querySelector('.site-header');
    function onScroll() {
        header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- Active section in nav ---------- */
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                links.forEach(function (a) { a.classList.remove('is-active'); });
                var link = byId[entry.target.id];
                if (link) link.classList.add('is-active');
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        Object.keys(byId).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) io.observe(el);
        });
    }

    /* ---------- Contact form (Formspree, no page reload) ---------- */
    var form = document.querySelector('.contact-form');
    if (form && window.fetch) {
        var status = form.querySelector('.form-status');
        var submit = form.querySelector('button[type="submit"]');

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            submit.disabled = true;
            submit.textContent = 'Sending…';
            status.textContent = '';
            form.classList.remove('is-sent', 'is-error');

            fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            }).then(function (res) {
                if (res.ok) {
                    form.reset();
                    form.classList.remove('is-error');
                    form.classList.add('is-sent');
                    status.textContent = 'Message sent. I’ll reply by email.';
                    return;
                }
                // Formspree explains rejected fields (for example an invalid email)
                return res.json().catch(function () { return {}; }).then(function (data) {
                    var reasons = (data.errors || []).map(function (er) {
                        if (er.code === 'TYPE_EMAIL') return 'enter a valid email address';
                        return (er.field ? er.field + ' ' : '') + er.message;
                    }).join(', ');
                    throw new Error(reasons);
                });
            }).catch(function (err) {
                form.classList.remove('is-sent');
                form.classList.add('is-error');
                status.textContent = err && err.message
                    ? 'Your message wasn’t sent: ' + err.message + '.'
                    : 'Your message wasn’t sent. Check your connection and try again, or email me directly.';
            }).then(function () {
                submit.disabled = false;
                submit.textContent = 'Send message';
            });
        });
    }

    /* ---------- Screen galleries ---------- */
    document.querySelectorAll('.gallery').forEach(function (gallery) {
        var track = gallery.querySelector('.gallery-track');
        var slides = track.querySelectorAll('.gallery-slide');
        var caption = gallery.querySelector('.gallery-caption');
        var count = gallery.querySelector('.gallery-count');
        var prev = gallery.querySelector('[data-dir="-1"]');
        var next = gallery.querySelector('[data-dir="1"]');
        var current = -1;

        function update() {
            var i = Math.round(track.scrollLeft / track.clientWidth);
            i = Math.max(0, Math.min(slides.length - 1, i));
            if (i === current) return;
            current = i;
            caption.textContent = slides[i].querySelector('figcaption').textContent;
            count.textContent = (i + 1) + ' / ' + slides.length;
            prev.disabled = i === 0;
            next.disabled = i === slides.length - 1;
        }

        function go(i) {
            track.scrollTo({ left: i * track.clientWidth });
        }

        prev.addEventListener('click', function () { go(current - 1); });
        next.addEventListener('click', function () { go(current + 1); });
        track.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
        });

        var ticking = false;
        track.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(function () { ticking = false; update(); });
        }, { passive: true });
        window.addEventListener('resize', function () { go(current); });

        update();
    });

    /* ---------- Motion ---------- */
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Reading progress (cheap, so it runs even with reduced motion: it isn't animation)
    var progressBar = document.querySelector('.scroll-progress');
    var timeline = document.querySelector('.timeline');

    function onScrollMotion() {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        if (progressBar) progressBar.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
        if (timeline && !reduceMotion) {
            var r = timeline.getBoundingClientRect();
            var seen = (window.innerHeight * 0.7 - r.top) / r.height;
            timeline.style.setProperty('--tl', Math.max(0, Math.min(1, seen)).toFixed(4));
        }
    }

    var scrollTicking = false;
    window.addEventListener('scroll', function () {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(function () { scrollTicking = false; onScrollMotion(); });
    }, { passive: true });
    window.addEventListener('resize', onScrollMotion);
    onScrollMotion();

    if (!reduceMotion) {
        root.classList.add('motion');

        // Scroll reveals: [selector, stagger children of the same parent, variant]
        var groups = [
            ['.section-head, .split > .section-title', false],
            ['.facts dl > div', true],
            ['.prose > *', true],
            ['.tl-item', false],
            ['.group-title', false],
            ['.project-lg', true, 'scale'],
            ['.projects-grid .project', true],
            ['.event', false, 'scale'],
            ['.award', true, 'scale'],
            ['.badges li', true],
            ['.skills > div', true],
            ['.paper', false],
            ['.certs-title, .certs-more', false],
            ['.cert-group', true],
            ['.contact-text, .contact-form', true]
        ];

        var targets = [];
        groups.forEach(function (g) {
            document.querySelectorAll(g[0]).forEach(function (el) {
                if (el.hasAttribute('data-reveal') || el.closest('.hero')) return;
                el.setAttribute('data-reveal', g[2] || '');
                if (g[1]) {
                    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(g[0]); });
                    el.style.setProperty('--d', Math.min(sibs.indexOf(el), 6));
                }
                targets.push(el);
            });
        });

        if ('IntersectionObserver' in window) {
            var revealer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-in');
                    revealer.unobserve(entry.target);
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
            targets.forEach(function (el) { revealer.observe(el); });
        } else {
            targets.forEach(function (el) { el.classList.add('is-in'); });
        }

        // Hero parallax follows the pointer (mouse and trackpad only)
        var hero = document.querySelector('.hero');
        var portrait = document.querySelector('.hero-portrait');
        if (hero && portrait && window.matchMedia('(pointer: fine)').matches) {
            var px = 0, py = 0, raf = 0;
            hero.addEventListener('pointermove', function (e) {
                var r = hero.getBoundingClientRect();
                px = ((e.clientX - r.left) / r.width - 0.5) * 2;
                py = ((e.clientY - r.top) / r.height - 0.5) * 2;
                if (raf) return;
                raf = requestAnimationFrame(function () {
                    raf = 0;
                    portrait.style.setProperty('--px', px.toFixed(3));
                    portrait.style.setProperty('--py', py.toFixed(3));
                });
            });
            hero.addEventListener('pointerleave', function () {
                portrait.style.setProperty('--px', 0);
                portrait.style.setProperty('--py', 0);
            });
        }
    }

    /* ---------- Footer year ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
