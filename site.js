// Small enhancements for every page: sections fade in as they scroll into
// view, and "Show more" buttons open and close their lists.
(function () {
  var root = document.documentElement;
  clearTimeout(window.__revealFailsafe);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- reveal on scroll ----
  var targets = Array.prototype.slice.call(
    document.querySelectorAll('main > section, main > article, .footer')
  );

  function showAll() {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Wait one frame so a page transition (if any) has had the chance to mark the page.
  requestAnimationFrame(function () {
    if (reduce || !('IntersectionObserver' in window)) return showAll();

    // Coming from another page of the site: what is already on screen appears at once,
    // under the cross-fade; the rest still fades in on scroll.
    if (root.classList.contains('no-intro')) {
      targets = targets.filter(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add('instant', 'is-in');
          return false;
        }
        return true;
      });
    }

    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--delay', 60 + n++ * 70 + 'ms');
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

    targets.forEach(function (el) { io.observe(el); });
  });

  // ---- small easter eggs ----
  var sr = root.lang.indexOf('sr') === 0;

  // the IPhO medal swings like a real pendulum: theta'' = -(g/l) sin(theta) - damping.
  // Click in rhythm and it gains enough energy to loop over the top.
  var medal = document.querySelector('.medal');
  if (medal) {
    var medalNote = medal.parentNode.querySelector('.medal-note');
    var th = 0;
    var om = 0;
    var swinging = false;
    var looped = false;
    var lastT = 0;
    var noteTimer = null;
    var G_L = 49;   // (g / l): a swing period of about 0.9 s
    var DAMP = 1.7;

    var showNote = function (kind, ms) { // 'eq': the pendulum equation, 'loop': over the top
      if (!medalNote) return;
      medalNote.dataset.show = kind;
      medalNote.classList.add('is-on');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { medalNote.classList.remove('is-on'); }, ms);
    };

    var swing = function (now) {
      var dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      for (var i = 0; i < 4; i++) {
        var h = dt / 4;
        om += (-G_L * Math.sin(th) - DAMP * om) * h;
        th += om * h;
      }
      if (!looped && Math.abs(th) > Math.PI) {
        looped = true;
        showNote('loop', 2200); // enough energy to go over the top: E > 2mgl
      }
      var energy = om * om / 2 + G_L * (1 - Math.cos(th));
      if (energy < 0.01) { // under about a degree: let it rest
        th = 0;
        om = 0;
        looped = false;
        swinging = false;
        medal.style.transform = '';
        return;
      }
      medal.style.transform = 'rotate(' + (th * 180 / Math.PI).toFixed(2) + 'deg)';
      requestAnimationFrame(swing);
    };

    medal.addEventListener('click', function () {
      showNote('eq', 2600);
      if (reduce) return;
      om += 7.5 * (om < 0 ? -1 : 1); // push the way it's already going, like pumping a swing
      if (!swinging) {
        swinging = true;
        lastT = performance.now();
        requestAnimationFrame(swing);
      }
    });
  }

  // "(lol)": a few music notes float up
  document.querySelectorAll('.lol').forEach(function (lol) {
    lol.addEventListener('click', function () {
      if (reduce || !lol.animate) return;
      var r = lol.getBoundingClientRect();
      ['♪', '♫', '♪'].forEach(function (sym, i) {
        var n = document.createElement('span');
        n.className = 'note-fly';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = sym;
        n.style.left = r.left + r.width * (0.3 + 0.2 * i) + 'px';
        n.style.top = r.top - 4 + 'px';
        document.body.appendChild(n);
        var drift = (i - 1) * 14 + (Math.random() - 0.5) * 8;
        n.animate([
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 0 },
          { transform: 'translate(' + drift * 0.3 + 'px, -14px) rotate(' + drift * 0.4 + 'deg)', opacity: 1, offset: 0.2 },
          { transform: 'translate(' + drift + 'px, -46px) rotate(' + drift + 'deg)', opacity: 0 }
        ], { duration: 1300, delay: i * 110, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' })
          .onfinish = function () { n.remove(); };
      });
    });
  });

  // the handouts' toys share the medal's way of showing a short equation
  var flashNote = function (note, ms) {
    if (!note) return;
    note.classList.add('is-on');
    clearTimeout(note._t);
    note._t = setTimeout(function () { note.classList.remove('is-on'); }, ms);
  };
  var fx = function (n) { return n.toFixed(2); };

  // Wave optics: N phasors chained head to tail. A click curls them into a closed loop
  // (resultant zero: a dark fringe) and unrolls them again (full brightness).
  var phasor = document.querySelector('.toy-phasor');
  if (phasor) {
    var chain = phasor.querySelector('.ph-chain');
    var res = phasor.querySelector('.ph-res');
    var pNote = phasor.parentNode.querySelector('.medal-note');
    chain.parentNode.insertBefore(res, chain); // the resultant sits underneath the chain
    var NPH = 6;
    var LEN = 3.6;
    var segs = [];
    for (var i = 0; i < NPH; i++) {
      var seg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      chain.appendChild(seg);
      segs.push(seg);
    }
    var drawPhasors = function (phi) {
      var x = 0;
      var y = 0;
      for (var k = 0; k < NPH; k++) {
        var a = -k * phi; // each phasor turned by phi more than the last (curling upwards)
        var nx = x + LEN * Math.cos(a);
        var ny = y + LEN * Math.sin(a);
        var h1x = nx - 1.1 * Math.cos(a - 0.5);
        var h1y = ny - 1.1 * Math.sin(a - 0.5);
        var h2x = nx - 1.1 * Math.cos(a + 0.5);
        var h2y = ny - 1.1 * Math.sin(a + 0.5);
        segs[k].setAttribute('d', 'M' + fx(x) + ' ' + fx(y) + 'L' + fx(nx) + ' ' + fx(ny) +
          'M' + fx(h1x) + ' ' + fx(h1y) + 'L' + fx(nx) + ' ' + fx(ny) + 'L' + fx(h2x) + ' ' + fx(h2y));
        x = nx;
        y = ny;
      }
      res.setAttribute('d', 'M0 0L' + fx(x) + ' ' + fx(y));
    };
    drawPhasors(0);
    res.style.opacity = '0';
    var curling = false;
    phasor.addEventListener('click', function () {
      flashNote(pNote, 3000);
      if (reduce || curling) return;
      curling = true;
      res.style.opacity = '0.85';
      var T = 2600;
      var t0 = performance.now();
      var curl = function (now) {
        var u = Math.min(1, (now - t0) / T);
        var s = Math.sin(Math.PI * u);
        drawPhasors((2 * Math.PI / NPH) * s * s); // 0 -> closed loop -> 0
        if (u < 1) requestAnimationFrame(curl);
        else { curling = false; res.style.opacity = '0'; }
      };
      requestAnimationFrame(curl);
    });
  }

  // Electrostatics: two pith balls on threads from one point. Each click adds charge,
  // they repel to a new equilibrium (tan(theta) = F / mg), and the charge slowly leaks away.
  var pith = document.querySelector('.toy-pith');
  if (pith) {
    var thread = pith.querySelector('.pb-thread');
    var balls = pith.querySelectorAll('.pb-ball');
    var plus = pith.querySelector('.pb-plus');
    var cNote = pith.parentNode.querySelector('.medal-note');
    var THREAD = 15;
    var RAD = 2.4;
    var TOUCH = Math.asin(RAD / THREAD); // uncharged, the balls just touch
    var PG = 49;      // g / l
    var PK = 16.3;    // repulsion strength: one click settles near 25 degrees
    var PDAMP = 2.4;
    var LEAK = 3.5;   // seconds for the charge to fade
    var tq = TOUCH;
    var wq = 0;
    var Q = 0;
    var repelling = false;
    var lastQ = 0;
    var drawPith = function () {
      var sx = THREAD * Math.sin(tq);
      var sy = THREAD * Math.cos(tq);
      thread.setAttribute('d', 'M0 0L' + fx(-sx) + ' ' + fx(sy) + 'M0 0L' + fx(sx) + ' ' + fx(sy));
      balls[0].setAttribute('cx', fx(-sx));
      balls[0].setAttribute('cy', fx(sy));
      balls[1].setAttribute('cx', fx(sx));
      balls[1].setAttribute('cy', fx(sy));
      var p = 1.1;
      plus.setAttribute('d',
        'M' + fx(-sx - p) + ' ' + fx(sy) + 'h' + 2 * p + 'M' + fx(-sx) + ' ' + fx(sy - p) + 'v' + 2 * p +
        'M' + fx(sx - p) + ' ' + fx(sy) + 'h' + 2 * p + 'M' + fx(sx) + ' ' + fx(sy - p) + 'v' + 2 * p);
      plus.style.opacity = Math.min(1, Q).toFixed(2);
    };
    var repel = function (now) {
      var dt = Math.min(0.033, (now - lastQ) / 1000);
      lastQ = now;
      Q *= Math.exp(-dt / LEAK);
      for (var j = 0; j < 4; j++) {
        var h = dt / 4;
        var sn = Math.sin(tq);
        var d = Math.max(2 * sn, 0.15);
        var acc = -PG * sn + (PK * Q * Q * Math.cos(tq)) / (d * d) - PDAMP * wq;
        wq += acc * h;
        tq += wq * h;
        if (tq < TOUCH) { tq = TOUCH; if (wq < 0) wq = -wq * 0.3; } // they bump together
        if (tq > 1.3) { tq = 1.3; wq = 0; }
      }
      drawPith();
      if (Q < 0.05 && Math.abs(wq) < 0.02 && tq - TOUCH < 0.004) {
        Q = 0; tq = TOUCH; wq = 0;
        drawPith();
        repelling = false;
        return;
      }
      requestAnimationFrame(repel);
    };
    drawPith();
    pith.addEventListener('click', function () {
      flashNote(cNote, 3000);
      if (reduce) return;
      Q = Math.min(3, Q + 1);
      if (!repelling) {
        repelling = true;
        lastQ = performance.now();
        requestAnimationFrame(repel);
      }
    });
  }

  // a hello for anyone who opens the developer console
  try {
    console.log(
      '%c' + (sr ? 'Zdravo, radoznali.' : 'Hi there, curious one.'),
      'font: 500 15px Georgia, serif; color: #2648b8;',
      '\n' + (sr ? 'Probaj da nahraniš moje ime sušijem.' : 'Try feeding my name some sushi.')
    );
  } catch (err) {}

  // ---- light/dark switch in the footer, after the copyright and language link ----
  // Follows the device until you click; picking the device's own theme again goes back to following it.
  var nav = document.querySelector('.footer > span');
  if (nav) {
    var srNav = root.lang.indexOf('sr') === 0;
    var dark = window.matchMedia('(prefers-color-scheme: dark)');
    var current = function () { return root.dataset.theme || (dark.matches ? 'dark' : 'light'); };
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle';
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor"/></svg>';
    var label = function () {
      var ruNav = root.lang.indexOf('ru') === 0;
      var next = current() === 'dark' ? (srNav ? 'svetlu' : ruNav ? 'светлую' : 'light') : (srNav ? 'tamnu' : ruNav ? 'тёмную' : 'dark');
      btn.setAttribute('aria-label', srNav ? 'Prebaci na ' + next + ' temu' : ruNav ? 'Включить ' + next + ' тему' : 'Switch to ' + next + ' theme');
      btn.title = btn.getAttribute('aria-label');
    };
    var apply = function (theme) {
      if (theme === (dark.matches ? 'dark' : 'light')) {
        delete root.dataset.theme;
        try { localStorage.removeItem('theme'); } catch (err) {}
      } else {
        root.dataset.theme = theme;
        try { localStorage.setItem('theme', theme); } catch (err) {}
      }
      label();
    };
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      if (reduce || !document.startViewTransition) return apply(next);
      root.classList.add('theme-switch');
      var done = function () { root.classList.remove('theme-switch'); };
      var vt = document.startViewTransition(function () { apply(next); });
      vt.ready.catch(function () {});
      vt.finished.then(done, done);
    });
    label();
    nav.appendChild(document.createTextNode(' · '));
    nav.appendChild(btn);
  }

  // ---- latest blog posts on the home page ----
  var latest = document.getElementById('latest-posts');
  if (latest) {
    var sr = root.lang.indexOf('sr') === 0;
    var fmt = new Intl.DateTimeFormat(sr ? 'sr-Latn' : 'en-GB', { year: 'numeric' });
    fetch(latest.dataset.posts + 'posts.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (posts) {
        if (!posts.length) return;
        posts.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
        posts.slice(0, 3).forEach(function (p, i) {
          var li = document.createElement('li');
          var head = document.createElement('div');
          head.className = 'entry-head';
          var a = document.createElement('a');
          a.className = 'entry-title';
          a.href = latest.dataset.link + 'post.html?p=' + encodeURIComponent(p.slug);
          a.textContent = p.title;
          var time = document.createElement('time');
          time.className = 'meta';
          time.dateTime = p.date;
          time.textContent = p.date.slice(0, 4);
          head.append(a, time);
          li.appendChild(head);
          li.style.animation = 'rise 0.7s var(--ease-out) both';
          li.style.animationDelay = i * 70 + 'ms';
          latest.appendChild(li);
        });
        latest.hidden = false;
        document.getElementById('blog-teaser').hidden = true;
      })
      .catch(function () {});
  }

  // ---- expandable entries (click a title to show its text) ----
  document.querySelectorAll('.expand-head').forEach(function (btn) {
    var body = document.getElementById(btn.getAttribute('aria-controls'));
    if (!body) return;
    // a topic marked aria-expanded="true" in the HTML starts open
    body.inert = btn.getAttribute('aria-expanded') !== 'true';
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      body.classList.toggle('is-open', open);
      body.inert = !open;
    });
  });

  // ---- video clip: swap the YouTube link for the player, playing only the chosen part ----
  document.querySelectorAll('.clip-play[data-yt]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt +
        '?start=' + a.dataset.start + '&end=' + a.dataset.end + '&autoplay=1&rel=0';
      f.title = a.getAttribute('aria-label');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      a.replaceWith(f);
      f.focus();
    });
  });

  // ---- "Show more" lists ----
  document.querySelectorAll('.more-toggle').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    var label = btn.querySelector('.more-label');
    panel.inert = true;
    panel.querySelectorAll('li').forEach(function (li, i) {
      li.style.setProperty('--i', i);
    });
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      panel.inert = !open;
      label.textContent = open ? btn.dataset.less : btn.dataset.more;
    });
  });

  // ---- "Some of my life": one random row of photos each visit, the rest behind "More photos" ----
  // Without JavaScript every photo shows.
  var photos = document.querySelector('.photos');
  if (photos) {
    var srP = root.lang.indexOf('sr') === 0;
    var items = [].slice.call(photos.children);
    for (var i = items.length - 1; i > 0; i--) {
      var r = Math.floor(Math.random() * (i + 1));
      var tmp = items[i]; items[i] = items[r]; items[r] = tmp;
    }
    items.forEach(function (el) { photos.appendChild(el); });
    // keep whatever lands on the first row (the photos' own shapes decide how many fit)
    // a <picture> is display: contents, so measure the image inside it
    var y = function (el) { return (el.tagName === 'PICTURE' ? el.querySelector('img') : el).offsetTop; };
    var top = y(items[0]);
    var rest = items.filter(function (el) { return y(el) > top; });
    if (rest.length) {
      rest.forEach(function (el) { el.hidden = true; });
      photos.classList.add('is-collapsed');
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'photos-more';
      more.textContent = srP ? 'Još fotografija' : root.lang.indexOf('ru') === 0 ? 'Ещё фото' : 'More photos';
      more.addEventListener('click', function () {
        rest.forEach(function (el) { el.hidden = false; });
        photos.classList.remove('is-collapsed');
        more.remove();
      });
      photos.after(more);
    }
  }
})();
