/* Redo Buddy player: one animal, one face, any mix of cap, glasses and tie.
   Everything is drawn on one <canvas>, so what the Buddy wears moves with its head.

   const b = createBuddy(canvas, { animal:'dog', face:'warm', wear:['cap','tie'], base:'art/' });
   b.set({ face:'calm', wear:[] });   b.destroy();

   animal: dog | red-panda | penguin        wear: any of cap, glasses, tie
   face:   neutral | warm | calm | dependable | expressive | sensitive
   still:  true = no movement (use it when the phone asks for reduced motion, and for tiny pictures)
   headroom: true (default) keeps space above the head so the cap is never cut off
   onerror: called if a picture can't load, so the app can fall back to its old drawing
   files:   (added for Redo Buddy 5.3, optional) { 'still/dog-warm.webp': 'data:...' }: pictures by path, used instead of base + path
   Needs buddy-motion.js loaded first. */
(function () {
  var W = 400, H = 359, HEAD = 120, FPS = 12, N = 36, cache = {};
  function load(url) {
    if (!cache[url]) cache[url] = new Promise(function (ok, no) {
      var i = new Image(); i.onload = function () { ok(i); };
      i.onerror = function () { delete cache[url]; no(new Error('Could not load ' + url)); }; i.src = url;
    });
    return cache[url];
  }
  window.createBuddy = function (canvas, options) {
    var o = Object.assign({ animal: 'dog', face: 'neutral', wear: [], base: 'art/', still: false, headroom: true }, options);
    var turn = 0, raf = 0, dead = false;
    function draw(p, frame) {
      var top = o.headroom ? HEAD : 0, c = canvas.getContext('2d');
      if (canvas.width !== W * 2 || canvas.height !== (H + top) * 2) { canvas.width = W * 2; canvas.height = (H + top) * 2; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(2, 0, 0, 2, 0, top * 2);
      if (p.still) c.drawImage(p.body, 0, 0, W, H);
      else c.drawImage(p.body, (frame % 6) * W, Math.floor(frame / 6) * H, W, H, 0, 0, W, H);
      var m = BUDDY_MOTION[p.animal][p.face], fit = p.still ? m.still : m.frames[frame];
      ['tie', 'glasses', 'cap'].forEach(function (n) {          // this order keeps the cap on top
        if (!p.wear[n]) return; var a = fit[n], k = W * 2;
        c.setTransform(a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4] * k, a[5] * k + top * 2);
        c.drawImage(p.wear[n], 0, 0);
      });
    }
    function start() {
      var me = ++turn, names = o.wear.slice(), still = !!o.still, p = { animal: o.animal, face: o.face, still: still, wear: {} };
      var src = function (path) { return (o.files && o.files[path]) || o.base + path; };   // Redo Buddy 5.3: one-file phone version
      return Promise.all([load(src((still ? 'still/' : 'sheet/') + o.animal + '-' + o.face + '.webp'))]
        .concat(names.map(function (n) { return load(src('wear/' + n + '.webp')); }))).then(function (im) {
        if (dead || me !== turn) return;
        p.body = im[0]; names.forEach(function (n, i) { p.wear[n] = im[i + 1]; });
        cancelAnimationFrame(raf); draw(p, 0); if (still) return;
        var t0 = performance.now(), last = 0;
        (function tick(t) {
          if (dead || me !== turn) return;
          var f = Math.floor(Math.max(0, (t || t0) - t0) / 1000 * FPS) % N;
          if (f !== last) { draw(p, f); last = f; }
          raf = requestAnimationFrame(tick);
        })(t0);
      }).catch(function (e) { if (!dead && me === turn) { if (o.onerror) o.onerror(e); else console.error(e); } });
    }
    var ready = start();
    return { ready: ready, set: function (x) { Object.assign(o, x); return start(); },
      destroy: function () { dead = true; cancelAnimationFrame(raf); } };
  };
})();
