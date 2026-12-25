/* ==========================================================
   HEADER
   The big Flowence in the hero shrinks into the header on scroll
========================================================== */
(function () {
  var header = document.getElementById('header');
  var mark = document.getElementById('dockMark');
  var start = document.getElementById('heroWord');
  var slot = document.getElementById('markSlot');

  if (mark && start) {
    var from, to, travel;
    document.documentElement.classList.add('has-dock');

    var draw = function () {
      var p = Math.min(1, Math.max(0, scrollY / travel));
      var h = from.h + (to.h - from.h) * p;
      var k = h / from.h;
      // the word always stands on the bottom edge of the hero until it reaches the header
      var bottom = from.bottom + (to.bottom - from.bottom) * p;
      var cx = from.cx + (to.cx - from.cx) * p;
      mark.style.transform = 'translate(' + (cx - from.w * k / 2) + 'px,' + (bottom - h) + 'px) scale(' + k + ')';
      header.classList.toggle('is-docked', scrollY >= travel - 4);
    };
    var refresh = function () {
      var a = start.getBoundingClientRect();
      var b = slot.querySelector('img').getBoundingClientRect();
      from = { w: a.width, h: a.height, cx: a.left + a.width / 2, bottom: a.bottom + scrollY };
      to = { h: b.height, cx: b.left + b.width / 2, bottom: b.bottom };
      travel = from.bottom - header.offsetHeight;
      mark.style.width = a.width + 'px';
      mark.style.height = a.height + 'px';
      draw();
    };
    var queued = false;
    addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; draw(); });
    }, { passive: true });
    addEventListener('resize', refresh);
    addEventListener('load', refresh);
    refresh();
  }
})();
