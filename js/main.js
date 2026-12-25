/* ==========================================================
   PAGE DETAILS
   1. Film ribbon    2. Media videos
========================================================== */
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- 1. film ribbon: punch holes along the teal ribbon, run it on scroll ---------- */
  var reels = [];
  document.querySelectorAll('.film-ribbon').forEach(function (svg) {
    var base = svg.querySelector('.ribbon-base');
    var width = +svg.dataset.width;
    var length = base.getTotalLength();
    var steps = 260, left = '', right = '';
    base.setAttribute('stroke-width', width);

    for (var i = 0; i <= steps; i++) {
      var at = length * i / steps;
      var p = base.getPointAtLength(at);
      var a = base.getPointAtLength(Math.max(0, at - 1));
      var b = base.getPointAtLength(Math.min(length, at + 1));
      var n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      var ox = -(b.y - a.y) / n * width * .4, oy = (b.x - a.x) / n * width * .4;
      left += (i ? 'L' : 'M') + (p.x + ox).toFixed(1) + ' ' + (p.y + oy).toFixed(1);
      right += (i ? 'L' : 'M') + (p.x - ox).toFixed(1) + ' ' + (p.y - oy).toFixed(1);
    }
    var add = function (d, w, on, off, cls) {
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', cls);
      path.setAttribute('stroke-width', width * w);
      path.setAttribute('stroke-dasharray', width * on + ' ' + width * off);
      svg.appendChild(path);
      return path;
    };
    var holes = [
      add(left, .1, .1, .12, 'ribbon-holes'),
      add(right, .1, .1, .12, 'ribbon-holes'),
      add(base.getAttribute('d'), .6, .022, 1.2, 'ribbon-bars')
    ];
    reels.push({ svg: svg, holes: holes, speed: width / 265, shift: 0 });

    if (!calm && svg.closest('.hero') && base.animate) {       // the film threads in once, on load
      base.style.strokeDasharray = length;
      base.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: 1500, easing: 'cubic-bezier(.6,0,.2,1)' })
        .onfinish = function () { base.style.strokeDasharray = ''; };
      holes.forEach(function (h) { h.animate([{ opacity: 0 }, { opacity: 0, offset: .75 }, { opacity: 1 }], 1900); });
    }
  });

  if (!calm) {
    var waiting = false;
    addEventListener('scroll', function () {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () {
        waiting = false;
        reels.forEach(function (r) {
          var box = r.svg.getBoundingClientRect();
          if (box.bottom < -400 || box.top > innerHeight + 400) return;
          r.holes.forEach(function (h) { h.style.strokeDashoffset = -scrollY * 1.1 * r.speed; });
        });
      });
    }, { passive: true });
  }

  /* ---------- 2. media videos: play in turn, only while on screen ---------- */
  var screenBox = document.getElementById('mediaScreen');
  if (screenBox && !calm) {                           // visitors who ask for less motion see the still picture
    var small = matchMedia('(max-width: 700px)').matches && screenBox.dataset.clipsSmall;
    var clips = (small || screenBox.dataset.clips).split(',').map(function (c) { return encodeURI(c.trim()); }).filter(Boolean);
    var players = [].slice.call(screenBox.querySelectorAll('video'));
    var now = 0, clip = 0, failed = 0, visible = false, loaded = false;

    players[0].loop = clips.length < 2;
    var load = function (player, index) { player.src = clips[index]; player.preload = 'auto'; player.load(); };
    var play = function () { var p = players[now].play(); if (p) p.catch(function () {}); };
    var update = function () {
      if (visible) {
        if (!loaded) { loaded = true; load(players[0], 0); if (clips.length > 1) load(players[1], 1); }
        play();
      } else players[now].pause();
    };
    var next = function () {
      now = 1 - now;                                  // the other player already holds the next clip
      clip = (clip + 1) % clips.length;
      if (visible) play();
    };
    players.forEach(function (player, i) {
      player.addEventListener('playing', function () {
        if (i !== now) return;
        failed = 0;
        if (player.classList.contains('is-on')) return;
        player.classList.add('is-on');                // swap only once the new clip has a picture
        players[1 - i].classList.remove('is-on');
        if (clips.length > 1) load(players[1 - i], (clip + 1) % clips.length);
      });
      player.addEventListener('ended', function () { if (i === now) next(); });
      player.addEventListener('error', function () { if (i === now && ++failed < clips.length) { clip = (clip + 1) % clips.length; load(player, clip); update(); } });
    });
    new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; update(); }, { threshold: .05 }).observe(screenBox);
  }

})();
