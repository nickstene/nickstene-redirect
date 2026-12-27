/* Home page intro, "The Groove". Fine record grooves run in through the open ends of the N and S.
   The crossfader then moves to the middle, and as it does the grooves close up into the solid
   letters. The name then fades up. About 4.6 seconds, plays on every load.
   A tap, key or scroll skips it. Visitors with reduced motion just see the finished logo.
   Add ?intro to the address to force it.
   Loaded in <head> so the finished logo never flashes first. When it ends (or is skipped) the
   original logo markup goes back in, untouched. */
(function () {
  var root = document.documentElement, END = 4.6;
  var forced = /[?&]intro\b/.test(location.search);
  if (!forced && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!forced && location.hash) return;               // arriving at a section further down: no intro
  root.classList.add("intro-wait");                   // brand.css hides the logo while this is on
  var late = false, failsafe = setTimeout(function () { late = true; show(); }, 4000);   // very slow connection: just show the logo
  function show() { root.classList.remove("intro-wait"); }

  function clamp(t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))); }
  function ease(x) { return x * x * x * (x * (6 * x - 15) + 10); }   // starts and stops at rest
  function sine(x) { return (1 - Math.cos(Math.PI * x)) / 2; }

  /* Three grooves on each side of the center one. Each pair is a cream stroke with a black stroke
     on top, all on the letter's own center line, so corners stay exact. w = open, to = closed
     (closed strokes overlap a little, so no hairline shows between them). */
  var PAIRS = [
    { w: [11, 9.6], to: [11, 8.5] },
    { w: [7.4, 6.0], to: [8.9, 4.9] },
    { w: [3.8, 2.4], to: [5.3, 2.4] }
  ];

  function start() {
    var svg = document.querySelector(".hero-band svg.lockup");
    if (!svg || late || (!forced && window.scrollY > 40)) { clearTimeout(failsafe); show(); return; }
    var original = svg.innerHTML, NS = "http://www.w3.org/2000/svg";
    var kids = [].slice.call(svg.children);            // defs, N body (clipped), N groove, S body, S groove, slot, arrow, arrow, cap, cap line, name, tag
    var fader = kids.slice(5, 8), cap = [kids[8], kids[9]], name = kids[10], tag = kids[11];
    function make(tag, attrs, parent, before) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      parent.insertBefore(e, before || null); return e;
    }

    function letter(holder, groove) {                 // only the cream lines are clipped, so no hairline is left at the open ends
      var body = holder.querySelector("path") || holder, trim = holder.getAttribute("clip-path"),
          d = [body.getAttribute("d"), groove.getAttribute("d")], lines = [];
      PAIRS.forEach(function (p) {
        [0, 1].forEach(function (i) {
          var e = make("path", { d: d[i], fill: "none", "stroke-width": p.w[i], "stroke-linejoin": "miter", "stroke-miterlimit": 3 }, svg, holder);
          if (i) e.setAttribute("class", "mk-g"); else { e.setAttribute("stroke", "currentColor"); if (trim) e.setAttribute("clip-path", trim); }
          e.len = e.getTotalLength(); lines.push(e);
        });
      });
      holder.remove(); groove.remove();
      return function (t, delay, close) {
        PAIRS.forEach(function (p, k) {
          var run = sine(clamp(t, delay + (2 - k) * .16, delay + (2 - k) * .16 + 2.1));   // the center groove leads
          [0, 1].forEach(function (i) {
            var e = lines[k * 2 + i];
            e.setAttribute("stroke-width", p.w[i] + (p.to[i] - p.w[i]) * close);
            // the black line starts 1 before the cream one and stays just ahead of it, so corners never fill in
            var len = lines[k * 2].len * run + (i ? 1.4 : 0);
            e.setAttribute("stroke-dasharray", run < 1 ? len + " " + (e.len + 9) : "none");
            e.style.visibility = run > 0 ? "" : "hidden";
          });
        });
      };
    }
    var drawN = letter(kids[1], kids[2]), drawS = letter(kids[3], kids[4]);

    // the whole crossfader fades up as one piece
    var mixer = make("g", {}, svg, name);
    fader.concat(cap).forEach(function (e) { mixer.appendChild(e); });

    function render(t) {
      var close = ease(clamp(t, 2.0, 3.5));             // one move: the crossfader and the letters together
      drawN(t, .1, close); drawS(t, .3, close);
      mixer.style.opacity = sine(clamp(t, .9, 1.9));
      cap.forEach(function (e) { e.setAttribute("transform", "translate(" + (-26.5 * (1 - close)) + ",0)"); });
      name.style.opacity = sine(clamp(t, 2.9, 4.0));
      tag.style.opacity = sine(clamp(t, 3.5, 4.6));
    }

    var raf = 0, last = 0, t = 0, done = false, skips = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); svg.innerHTML = original;
      skips.forEach(function (e) { removeEventListener(e, finish, true); });
    }
    function frame(now) {
      if (done) return;
      if (last) t += Math.min(50, now - last) / 1000;   // a slow frame never jumps the animation ahead
      last = now;
      if (t >= END) return finish();
      render(t); raf = requestAnimationFrame(frame);
    }
    render(0); clearTimeout(failsafe); show();
    skips.forEach(function (e) { addEventListener(e, finish, { capture: true, passive: true }); });
    raf = requestAnimationFrame(frame);
    window.__intro = { at: function (s) { cancelAnimationFrame(raf); render(s); }, skip: finish };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
