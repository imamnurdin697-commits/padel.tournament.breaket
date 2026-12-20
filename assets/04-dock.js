

/* Dok melayang: tampil di halaman awal, aturan turnamen, dan bagan. Tab untuk tampil/sembunyi, seret untuk pindah. */
(function(){
  const dock = document.getElementById("floatDock");
  if (!dock) return;
  const $ = id => document.getElementById(id);
  
  const pages = () => { const w = !$("gateWelcome").hidden, r = !$("gateRules").hidden; return { home: w, rules: r, board: !w && !r }; };
  const tog = $("floatToggle");
  let visible = false;
  try { visible = localStorage.getItem("padelDockOff") === "0"; } catch (e) {}
  function setVisible(v){
    visible = v; try { localStorage.setItem("padelDockOff", v ? "0" : "1"); } catch (e) {}
    dock.classList.toggle("fd-off", !v);
    tog.setAttribute("aria-expanded", v ? "true" : "false");
    tog.setAttribute("aria-label", v ? "Tutup pintasan" : "Buka pintasan");
    refresh();
  }
  function refresh(){
    const p = pages();
    const onAny = p.home || p.rules || p.board;
    dock.hidden = !onAny;
    tog.hidden = !onAny;
    dock.classList.toggle("fd-off", !visible);
    $("fdTournament").classList.toggle("on", p.rules);
    $("fdBracket").classList.toggle("on", p.board);
    $("fdBracket").disabled = false;
  }
  // Pintasan memakai tombol yang sudah ada di halaman.
  // Pindah lewat tombol melayang tanpa loading.
  function noLoad(fn){ window.padelNoLoad = true; fn(); setTimeout(() => { window.padelNoLoad = false; }, 1500); }
  function goTournament(){
    const p = pages();
    if (p.rules) return;
    if (p.board) { noLoad(() => { $("homeBtn") && $("homeBtn").click(); let n = 0; const w = setInterval(() => { n++; if (!$("gateWelcome").hidden) { clearInterval(w); $("gateStart") && $("gateStart").click(); } if (n > 30) clearInterval(w); }, 100); }); return; }
    if (p.home) noLoad(() => { $("gateStart") && $("gateStart").click(); });
  }
  function goBracket(){
    const p = pages();
    if (p.board) return;
    if (p.rules) { noLoad(() => { $("rulesStart") && $("rulesStart").click(); }); return; }
    // Dari halaman awal: buka aturan dulu. Bagan terbuka setelah mode dipilih dan Mulai ditekan.
    if (p.home) noLoad(() => { $("gateStart") && $("gateStart").click(); });
  }
  $("fdTournament").addEventListener("click", goTournament);
  $("fdBracket").addEventListener("click", goBracket);
  $("fdMenu").addEventListener("click", () => { const open = $("drawer").classList.contains("open"); if (open) { $("closeMenu") && $("closeMenu").click(); } else { $("menuBtn") && $("menuBtn").click(); } });
  $("fdLogin").addEventListener("click", () => $("authBtn") && $("authBtn").click());

  // Tab: tampil/sembunyi dok (tidak mengganggu mengetik di kolom isian).
  document.addEventListener("keydown", e => {
    if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (tog.hidden) return;
    e.preventDefault();
    setVisible(!visible);
  });

  $("menuLogin") && $("menuLogin").addEventListener("click", () => { $("authBtn") && $("authBtn").click(); });
  // Pintasan dipindah ke menu Fitur. Tombol melayang disembunyikan, dock muncul dekat tombol Pintasan.
  // Hanya satu popup yang terbuka: tutup panel menu dan panel musik sebelum membuka yang lain.
  function closeMusicPop(){
    const bar = document.getElementById("musicBar"), one = document.getElementById("musicOne");
    if (bar) bar.classList.remove("open");
    if (one) one.setAttribute("aria-expanded", "false");
    const backdrop = document.getElementById("musicBackdrop");
    if (backdrop) backdrop.hidden = true;
  }
  function closeMenuPanel(){
    if (document.querySelector(".drawer.open")) { const cm = document.getElementById("closeMenu"); cm && cm.click(); }
  }
  window.padelCloseOthers = (keep) => {
    if (keep !== "music") closeMusicPop();
    if (keep !== "menu") closeMenuPanel();
    if (keep !== "shortcut" && window.padelHideShortcut) window.padelHideShortcut();
    if (keep !== "chat") { const cs = document.getElementById("chatScrim"); if (cs) cs.hidden = true; }
  };
  function toggleShortcut(sb){
    if (!visible) {
      const sr = sb.getBoundingClientRect();
      const dw = dock.offsetWidth || 300, dh = dock.offsetHeight || 60;
      let x = sr.left - dw - 10 < 8 ? sr.right + 10 : sr.left - dw - 10;
      let y = sr.top + sr.height / 2 - dh / 2;
      x = clamp(x, 8, innerWidth - dw - 8); y = clamp(y, 8, innerHeight - dh - 8);
      dock.style.left = x + "px"; dock.style.top = y + "px";
      dock.style.transformOrigin = "0 0";
    }
    setVisible(!visible);
  }
  window.padelToggleShortcut = toggleShortcut;
  window.padelHideShortcut = () => { if (visible) setVisible(false); };
  tog.addEventListener("click", () => {
    if (tog.dataset.justDragged === "1") { tog.dataset.justDragged = ""; return; }
    if (!visible) anchorDock();
    setVisible(!visible);
  });
  // Tombol melayang: bisa diseret. Dok muncul di sampingnya dan kembali masuk ke tombol saat ditutup.
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  function placeToggle(x, y){
    const w = tog.offsetWidth || 56, h = tog.offsetHeight || 56;
    tog.style.left = clamp(x, 0, innerWidth - w) + "px";
    tog.style.top = clamp(y, 0, innerHeight - h) + "px";
    tog.style.right = "auto"; tog.style.bottom = "auto";
  }
  function anchorDock(){
    const tr = tog.getBoundingClientRect();
    const dw = dock.offsetWidth || 300, dh = dock.offsetHeight || 60;
    const onLeft = tr.left > innerWidth / 2;
    let x = onLeft ? tr.left - dw - 10 : tr.right + 10;
    let y = tr.top + tr.height / 2 - dh / 2;
    x = clamp(x, 8, innerWidth - dw - 8); y = clamp(y, 8, innerHeight - dh - 8);
    dock.style.left = x + "px"; dock.style.top = y + "px";
    const ox = (tr.left + tr.width / 2) - x, oy = (tr.top + tr.height / 2) - y;
    dock.style.transformOrigin = ox + "px " + oy + "px";
  }
  try {
    const tp = JSON.parse(localStorage.getItem("padelToggPos") || "null");
    // Posisi awal: di bawah dock menu, bisa dipindahkan lagi.
    const dk = document.getElementById("drawerDock");
    const dkr = dk && dk.getBoundingClientRect();
    if (tp) placeToggle(tp.x, tp.y);
    else if (dkr && dkr.height) placeToggle(dkr.left, dkr.bottom + 12);
    else placeToggle(innerWidth - 72, innerHeight - 72);
  } catch (e) {}
  let tDrag = null, tMoved = false;
  tog.addEventListener("pointerdown", e => {
    const r = tog.getBoundingClientRect();
    tDrag = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY };
    tMoved = false;
    tog.setPointerCapture(e.pointerId);
  });
  tog.addEventListener("pointermove", e => {
    if (!tDrag) return;
    if (!tMoved && Math.hypot(e.clientX - tDrag.sx, e.clientY - tDrag.sy) < 5) return;
    tMoved = true;
    placeToggle(e.clientX - tDrag.dx, e.clientY - tDrag.dy);
    if (visible) anchorDock();
  });
  const tEnd = () => {
    if (!tDrag) return;
    const moved = tMoved; tDrag = null;
    if (moved) {
      const r = tog.getBoundingClientRect();
      try { localStorage.setItem("padelToggPos", JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (e) {}
      if (visible) anchorDock();
    }
    tog.dataset.justDragged = moved ? "1" : "";
  };
  tog.addEventListener("pointerup", tEnd);
  tog.addEventListener("pointercancel", tEnd);
  window.addEventListener("resize", () => { const r = tog.getBoundingClientRect(); placeToggle(r.left, r.top); if (visible) anchorDock(); });
  // Grip pada dok tidak dipakai lagi: posisi dok mengikuti tombol.
  const grip = $("fdGrip"); if (grip) grip.style.display = "none";

  dock.classList.toggle("fd-off", !visible);
  tog.setAttribute("aria-expanded", visible ? "true" : "false");
  setInterval(refresh, 400);
  refresh();
})();

