/*
 * Subtle background particles that drift and gently react to the mouse.
 * - Pointer: particles are softly drawn toward the cursor, but kept at a small
 *   distance (they orbit rather than pile up), and faint lines link nearby dots.
 * - Respects prefers-reduced-motion (draws one static frame, no animation).
 * - Pauses when the tab is hidden. Fewer particles on small screens.
 * Tweak the CONFIG block to taste.
 */
(function () {
  'use strict';

  var CONFIG = {
    color: '87, 6, 140',     // accent (NYU violet) as "r, g, b"
    density: 17000,          // one particle per N square pixels
    maxParticles: 85,
    dotAlpha: 0.32,
    linkDistance: 115,       // px
    linkAlpha: 0.10,
    mouseRadius: 170,        // px: how far the pointer is felt
    mouseKeepAway: 55,       // px: particles settle around this distance
    mouseForce: 0.012,
    mouseLinkAlpha: 0.16,
    speed: 0.22,             // base drift speed
    maxSpeed: 0.9
  };

  var canvas = document.getElementById('bg-particles');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, DPR = 1, pts = [], raf = null;
  var mouse = { x: 0, y: 0, active: false };

  function spawn() {
    var a = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: Math.cos(a) * CONFIG.speed * (0.4 + Math.random()),
      vy: Math.sin(a) * CONFIG.speed * (0.4 + Math.random()),
      r: 0.7 + Math.random() * 1.3
    };
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var target = Math.min(CONFIG.maxParticles, Math.round((W * H) / CONFIG.density));
    if (W < 700) target = Math.round(target * 0.6);
    while (pts.length < target) pts.push(spawn());
    pts.length = target;
    if (reduceMotion) draw();
  }

  function update() {
    var R = CONFIG.mouseRadius, K = CONFIG.mouseKeepAway;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (mouse.active) {
        var dx = mouse.x - p.x, dy = mouse.y - p.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < R * R && d2 > 0.01) {
          var d = Math.sqrt(d2);
          // attract when far, repel when too close -> soft halo around cursor
          var f = (d > K ? (1 - d / R) : -(1 - d / K) * 2.5) * CONFIG.mouseForce;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }
      // a little Brownian jitter (it is a "Stochastic" site after all)
      p.vx += (Math.random() - 0.5) * 0.02;
      p.vy += (Math.random() - 0.5) * 0.02;
      // ease back toward base drift speed
      var s = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
      var targetS = s > CONFIG.speed ? Math.max(CONFIG.speed, s * 0.985) : s;
      if (targetS > CONFIG.maxSpeed) targetS = CONFIG.maxSpeed;
      p.vx = (p.vx / s) * targetS;
      p.vy = (p.vy / s) * targetS;

      p.x += p.vx;
      p.y += p.vy;
      // wrap around edges
      if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var L = CONFIG.linkDistance, L2 = L * L, i, j, p, q, dx, dy, d2;

    ctx.lineWidth = 1;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      for (j = i + 1; j < pts.length; j++) {
        q = pts[j];
        dx = p.x - q.x; dy = p.y - q.y; d2 = dx * dx + dy * dy;
        if (d2 < L2) {
          ctx.strokeStyle = 'rgba(' + CONFIG.color + ',' + (CONFIG.linkAlpha * (1 - Math.sqrt(d2) / L)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      if (mouse.active) {
        dx = p.x - mouse.x; dy = p.y - mouse.y; d2 = dx * dx + dy * dy;
        var MR = CONFIG.mouseRadius;
        if (d2 < MR * MR) {
          ctx.strokeStyle = 'rgba(' + CONFIG.color + ',' + (CONFIG.mouseLinkAlpha * (1 - Math.sqrt(d2) / MR)).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }

    ctx.fillStyle = 'rgba(' + CONFIG.color + ',' + CONFIG.dotAlpha + ')';
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function loop() {
    update();
    draw();
    raf = window.requestAnimationFrame(loop);
  }

  function start() { if (!raf && !reduceMotion) raf = window.requestAnimationFrame(loop); }
  function stop() { if (raf) { window.cancelAnimationFrame(raf); raf = null; } }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
  }, { passive: true });
  document.addEventListener('mouseleave', function () { mouse.active = false; });
  window.addEventListener('blur', function () { mouse.active = false; });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

  resize();
  if (reduceMotion) draw(); else start();
})();
