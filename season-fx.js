/*
 * SEASON FX — hiệu ứng rơi nhẹ theo mùa cho Trainer OS.
 *   Xuân: cánh hoa đào · Hạ: cánh hoa phượng · Thu: lá vàng · Đông: tuyết.
 * Mùa do system-config.js xác định (window.KVSeason, html[data-season]); file này chỉ vẽ.
 *
 * Nguyên tắc: ít hạt, trong mờ, không chặn chuột (pointer-events:none), dừng khi tab bị ẩn,
 * không chạy nếu máy bật "giảm chuyển động" hoặc người dùng tắt hiệu ứng (nút ở menu trái).
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__kvSeasonFx) return;
  window.__kvSeasonFx = true;
  if (window.top !== window.self) return; // không chạy trong iframe
  const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (file === 'coderunner.html' || file === 'system-workflow.html') return; // trang làm việc tập trung / luôn tối

  const S = window.KVSeason;
  if (!S) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  const PAL = {
    // Bảng màu hợp mệnh Thủy: trắng, kem, bạc, xanh nước — không dùng đỏ/hồng/cam (Hỏa) hay vàng/nâu (Thổ)
    spring: { kind: 'petal', outline: true, colors: ['#FFFFFF', '#F4F8FB', '#E8F1F7', '#DDEBF4'], size: [6, 10], speed: [0.35, 0.8], max: 22 }, // hoa mơ trắng
    summer: { kind: 'drop', colors: ['#7FB2E8', '#99C3EF', '#6AA3DF', '#A9CDF2'], size: [7, 12], speed: [3.2, 5.2], max: 34 },          // mưa rào mùa hạ
    autumn: { kind: 'petal', outline: true, colors: ['#FBF8EF', '#F3EEDF', '#E8EDF2', '#FFFFFF'], size: [3.5, 5.5], speed: [0.3, 0.65], max: 30 }, // hoa sữa

    winter: { kind: 'snow', colors: ['#9DB6C6', '#B5C9D6', '#A9C1CF'], size: [1.3, 3], speed: [0.25, 0.7], max: 42 }
  };
  const rnd = (a, b) => a + Math.random() * (b - a);

  let canvas = null, ctx = null, parts = [], raf = 0, last = 0, cfg = null, W = 0, H = 0, dpr = 1;

  function make(initial) {
    const c = cfg;
    return {
      x: rnd(0, W), y: initial ? rnd(-H, H) : rnd(-60, -10),
      r: rnd(c.size[0], c.size[1]), vy: rnd(c.speed[0], c.speed[1]), vx: rnd(-0.15, 0.25),
      sway: rnd(0.4, 1.2), phase: rnd(0, Math.PI * 2), rot: rnd(0, Math.PI * 2), vr: rnd(-0.02, 0.02),
      flip: rnd(0, Math.PI * 2), color: c.colors[(Math.random() * c.colors.length) | 0],
      crystal: c.kind === 'snow' && Math.random() < 0.22, alpha: rnd(0.55, 0.9)
    };
  }

  function drawPetal(p, outline) {
    const s = p.r;
    ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.flip)))); // lật như cánh hoa bay
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.8, s * 0.8, s * 0.6, 0, s);
    ctx.bezierCurveTo(-s * 0.8, s * 0.6, -s * 0.9, -s * 0.8, -s * 0.15, -s * 0.85);
    ctx.lineTo(0, -s * 0.6); // khía nhỏ đầu cánh
    ctx.closePath();
    ctx.fill();
    if (outline) { ctx.strokeStyle = 'rgba(96,122,146,.38)'; ctx.lineWidth = 0.8; ctx.stroke(); } // viền bạc mảnh để hoa trắng nổi trên nền sáng
  }
  // Giọt mưa: vệt xanh nước mảnh, rơi nhanh, hơi nghiêng
  function drawDrop(p) {
    const g = ctx.createLinearGradient(0, -p.r * 1.6, 0, p.r * 1.6);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, p.color);
    ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -p.r * 1.6); ctx.lineTo(0, p.r * 1.6); ctx.stroke();
  }
  function drawLeaf(p) {
    const s = p.r;
    ctx.scale(1, Math.max(0.3, Math.abs(Math.cos(p.flip))));
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.75, -s * 0.2, 0, s);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.2, 0, -s);
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.strokeStyle = 'rgba(80,45,20,.6)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.85); ctx.lineTo(0, s * 1.25); ctx.stroke();
  }
  function drawSnow(p) {
    if (!p.crystal) { ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); return; }
    const s = p.r * 2.6;
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s);
      ctx.moveTo(0, s * 0.55); ctx.lineTo(s * 0.22, s * 0.75);
      ctx.moveTo(0, s * 0.55); ctx.lineTo(-s * 0.22, s * 0.75);
      ctx.stroke();
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(3, (t - (last || t)) / 16.67); last = t;
    ctx.clearRect(0, 0, W, H);
    const dark = document.documentElement.getAttribute('data-aurora') === 'dark';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.phase += 0.012 * dt; p.rot += p.vr * dt; p.flip += 0.03 * dt;
      p.y += p.vy * dt;
      if (cfg.kind === 'drop') { p.x += 0.45 * dt; p.rot = -0.12; } else p.x += (p.vx + Math.sin(p.phase) * p.sway * 0.35) * dt;
      if (p.y > H + 30 || p.x < -40 || p.x > W + 40) { parts[i] = make(false); continue; }
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha * (dark ? 0.7 : 1);
      ctx.fillStyle = cfg.kind === 'snow' && dark ? '#E8F0F5' : p.color;
      if (cfg.kind === 'snow') drawSnow(p); else if (cfg.kind === 'drop') drawDrop(p); else if (cfg.kind === 'leaf') drawLeaf(p); else drawPetal(p, !dark && cfg.outline);
      ctx.restore();
    }
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(cfg.max, Math.max(8, W * H / 60000 * (cfg.kind === 'snow' ? 1.6 : 1))));
    while (parts.length < want) parts.push(make(true));
    parts.length = want;
  }

  function stop() {
    cancelAnimationFrame(raf); raf = 0; last = 0;
    if (canvas) { canvas.remove(); canvas = null; ctx = null; }
    parts = [];
  }
  function start() {
    stop();
    if (!S.fxOn() || (reduce && reduce.matches) || !document.body) return;
    cfg = PAL[S.current()] || PAL.winter;
    canvas = document.createElement('canvas');
    canvas.id = 'kv-season-fx';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25;opacity:.85';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => { if (canvas) resize(); });
  document.addEventListener('visibilitychange', () => {
    if (!canvas) return;
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  });
  window.addEventListener('kv-season-changed', start);
  if (reduce && reduce.addEventListener) reduce.addEventListener('change', start);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
