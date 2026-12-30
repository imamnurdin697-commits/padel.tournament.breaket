/* Animasi parallax: tiap lapisan latar bergerak dengan kecepatan berbeda saat halaman digulir,
   dan mengikuti kursor di laptop. Mati otomatis bila perangkat meminta "kurangi gerakan",
   dan bisa dimatikan dari menu mata. */
(function(){
  const KEY = "padelMotion";
  const btn = document.getElementById("motionBtn");
  const calm = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  if (document.body.classList.contains("viewmode")) { if (btn) btn.hidden = true; return; }

  // Kedalaman lapisan. up: seberapa cepat ikut naik saat digulir (0 = diam, 1 = secepat isi halaman).
  // px dan py: jarak terjauh, dalam piksel, saat kursor ada di tepi layar.
  const LAYERS = {
    orb1:  { up: .12, px: -110, py: -70 },
    orb2:  { up: .20, px: 130, py: 80 },
    ghost: { up: .07, px: 16, py: 12 },
    band:  { up: 0,   px: 24, py: 0 },
    v2:    { up: 0,   px: 12, py: 0 },
    v1:    { up: 0,   px: 34, py: 0 },
    h3:    { up: .10, px: 0,  py: 8 },
    h2:    { up: .16, px: 0,  py: 16 },
    h1:    { up: .22, px: 0,  py: 22 },
    ring:  { up: .30, px: 46, py: 34 }
  };
  // Isi halaman yang ikut bergerak sedikit.
  const FRONT = [
    { sel: "#gateWelcome .wl-chip", up: -.10, max: 40, px: -16, py: -12 },
    { sel: "#gateWelcome .wl-copy", up: 0,    max: 0,  px: 7,   py: 5 },
    { sel: ".hero .hero-inner",     up: -.22, max: 70, px: 8,   py: 5 }
  ].map(f => ({ ...f, el: document.querySelector(f.sel) })).filter(f => f.el);
  const arts = [...document.querySelectorAll(".art-bg")].map(root => ({
    root, gate: root.closest(".gate"),
    parts: Object.keys(LAYERS).map(k => ({ k, el: root.querySelector("." + k), top: 0, h: 0 })).filter(p => p.el)
  }));
  if (!arts.length) return;

  let wanted = true;
  try { wanted = localStorage.getItem(KEY) !== "0"; } catch (e) {}
  const active = () => wanted && !calm.matches;
  let raf = 0, vh = 0, follow = true, slow = 0, last = 0;
  const goal = { x: 0, y: 0, s: 0 }, now = { x: 0, y: 0, s: 0 };

  const gateOpen = () => [...document.querySelectorAll(".gate")].find(g => !g.hidden) || null;
  const scrolled = () => { const g = gateOpen(); return g ? g.scrollTop : window.scrollY; };

  function measure(){
    vh = window.innerHeight;
    arts.forEach(a => a.parts.forEach(p => { p.top = p.el.offsetTop; p.h = p.el.offsetHeight; }));
  }
  // Lapisan yang keluar di atas layar muncul lagi dari bawah, jadi latar tidak pernah kosong di halaman panjang.
  function loop(p, move){
    const pad = 60, span = vh + p.h + pad * 2, at = p.top + move + p.h + pad;
    return ((at % span) + span) % span - p.h - pad - p.top;
  }
  function draw(){
    const g = gateOpen();
    arts.forEach(a => {
      if (a.gate !== g) return;
      a.parts.forEach(p => {
        const d = LAYERS[p.k], y = d.up ? loop(p, -now.s * d.up) : 0;
        p.el.style.translate = `${(now.x * d.px).toFixed(1)}px ${(y + now.y * d.py).toFixed(1)}px`;
      });
    });
    FRONT.forEach(f => {
      const y = Math.max(-f.max, Math.min(f.max, -now.s * f.up));
      f.el.style.translate = `${(now.x * f.px).toFixed(1)}px ${(y + now.y * f.py).toFixed(1)}px`;
    });
  }
  function frame(t){
    raf = 0;
    if (!active()) return;
    // Perangkat yang berat: gerakan mengikuti kursor dihentikan, gerakan saat menggulir tetap ada.
    if (last && follow){
      slow = t - last > 42 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 25){ follow = false; goal.x = goal.y = 0; }
    }
    const pace = last ? Math.min(4, (t - last) / 16.7) : 1; // kecepatan sama di layar 60 Hz maupun 120 Hz
    last = t;
    let rest = true;
    [["x", .08, .002], ["y", .08, .002], ["s", .16, .4]].forEach(([k, ease, end]) => {
      const gap = goal[k] - now[k];
      if (Math.abs(gap) > end){ now[k] += gap * (1 - Math.pow(1 - ease, pace)); rest = false; } else now[k] = goal[k];
    });
    draw();
    if (rest) last = 0; else raf = requestAnimationFrame(frame);
  }
  function wake(){ if (!raf && active() && !document.hidden) raf = requestAnimationFrame(frame); }
  function jump(){ goal.s = now.s = scrolled(); if (active()){ measure(); draw(); wake(); } }
  function clear(){
    cancelAnimationFrame(raf); raf = 0; last = 0;
    arts.forEach(a => a.parts.forEach(p => { p.el.style.translate = ""; }));
    FRONT.forEach(f => { f.el.style.translate = ""; });
  }

  document.addEventListener("scroll", e => {
    const t = e.target;
    if (t !== document && !(t.classList && t.classList.contains("gate"))) return;
    goal.s = scrolled(); wake();
  }, { passive: true, capture: true });
  window.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !follow) return;
    if (e.target.closest && e.target.closest(".scrim, #drawer, #chatScrim")) return; // dialog terbuka: latar diam
    goal.x = 1 - e.clientX / window.innerWidth * 2;
    goal.y = 1 - e.clientY / window.innerHeight * 2;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { goal.x = goal.y = 0; wake(); });
  window.addEventListener("resize", jump);
  document.addEventListener("visibilitychange", () => { last = 0; if (!document.hidden) wake(); });
  // Berpindah layar (awal, aturan, bagan): mulai dari posisi gulir layar itu.
  document.querySelectorAll(".gate").forEach(g => new MutationObserver(jump).observe(g, { attributes: true, attributeFilter: ["hidden"] }));

  function paint(){
    if (!btn) return;
    const en = document.documentElement.lang === "en", on = active();
    btn.textContent = calm.matches ? (en ? "Background motion: off (device setting)" : "Animasi latar: Off (setelan perangkat)")
      : (en ? "Background motion: " : "Animasi latar: ") + (on ? "On" : "Off");
    btn.setAttribute("aria-pressed", String(on));
    btn.disabled = calm.matches;
  }
  function apply(){ paint(); if (active()) jump(); else clear(); }
  if (btn) btn.addEventListener("click", () => {
    wanted = !wanted; follow = true; slow = 0;
    try { localStorage.setItem(KEY, wanted ? "1" : "0"); } catch (e) {}
    apply();
  });
  if (calm.addEventListener) calm.addEventListener("change", apply);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  apply();
})();
// Script terakhir: halaman lengkap, isinya boleh masuk.
window.padelPage && padelPage.arrive();
