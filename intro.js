/* Home page intro, "The Groove": the record groove inside the N and S draws in, the letters
   swell out around it, the crossfader cap slides to the middle, then the name reads across.
   About 2 seconds. Plays on every load. A tap, key or scroll skips it.
   Visitors with reduced motion just see the finished logo. Add ?intro to the address to force it.
   Loaded in <head> so the finished logo never flashes first. When it ends (or is skipped) the
   original logo markup goes back in, untouched. */
(function () {
  var root = document.documentElement, END = 2.1;
  var forced = /[?&]intro\b/.test(location.search);
  if (!forced && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!forced && location.hash) return;               // arriving at a section further down: no intro
  root.classList.add("intro-wait");                   // brand.css hides the logo while this is on
  var failsafe = setTimeout(show, 4000);
  function show() { root.classList.remove("intro-wait"); }

  function clamp(t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))); }
  function out(x) { return 1 - Math.pow(1 - x, 4); }
  function soft(x) { return (1 - Math.cos(Math.PI * x)) / 2; }

  function start() {
    var svg = document.querySelector(".hero-band svg.lockup");
    if (!svg || (!forced && window.scrollY > 40)) { clearTimeout(failsafe); show(); return; }
    var original = svg.innerHTML, NS = "http://www.w3.org/2000/svg";
    var kids = [].slice.call(svg.children);            // defs, N, S body, S groove, slot, arrow, arrow, cap, cap line, name, tag
    var n = kids[1].querySelectorAll("path"), sBody = kids[2], sGroove = kids[3], slot = kids[4],
        arrows = [kids[5], kids[6]], cap = [kids[7], kids[8]], name = kids[9], tag = kids[10];

    var clip = document.createElementNS(NS, "clipPath"), win = document.createElementNS(NS, "rect"), wrap = document.createElementNS(NS, "g");
    clip.id = "introName"; clip.appendChild(win); svg.appendChild(clip);
    win.setAttribute("x", -41); win.setAttribute("y", 124); win.setAttribute("height", 22);
    svg.insertBefore(wrap, name); wrap.appendChild(name); wrap.setAttribute("clip-path", "url(#introName)");

    // letter outlines with their ends pulled in to where the groove stops (e = 0) or full length (e = 3)
    function dN(e) { return "M31," + (38.5 + e) + " L31,6 L69,36 L69," + (3.5 - e); }
    function dS(e) { return "M69," + (78 + e) + " V72 H31 V81 L69,93 V102 H31 V" + (96 - e); }

    function letter(body, groove, d, t) {
      var drawn = soft(clamp(t, 0, .85)), grow = out(clamp(t, .8, 1.2));
      body.setAttribute("d", d(3 * grow));
      body.setAttribute("stroke-width", 2.4 + 8.6 * grow);
      if (drawn < 1) { body.setAttribute("pathLength", 1); body.setAttribute("stroke-dasharray", drawn + " 2"); }
      else { body.removeAttribute("pathLength"); body.removeAttribute("stroke-dasharray"); }
      body.style.visibility = drawn > 0 ? "" : "hidden";
      groove.setAttribute("stroke-width", 2.4 * grow);
      groove.style.visibility = grow > 0 ? "" : "hidden";
    }
    function render(t) {
      letter(n[0], n[1], dN, t); letter(sBody, sGroove, dS, t);
      var o = Math.max(.0001, out(clamp(t, .3, .8)));
      slot.setAttribute("transform", "translate(50,0) scale(" + o + ",1) translate(-50,0)");
      arrows.forEach(function (a) { a.style.opacity = clamp(t, .7, .85); });
      var x = -26.5 * (1 - out(clamp(t, .85, 1.3)));
      cap.forEach(function (c) { c.style.opacity = clamp(t, .85, .93); c.setAttribute("transform", "translate(" + x + ",0)"); });
      win.setAttribute("width", 182 * soft(clamp(t, 1.15, 1.75)));
      tag.style.opacity = clamp(t, 1.7, 2.05);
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
