

/* Dok kategori menu: klik satu kategori untuk menampilkan hanya bagian itu. Klik lagi untuk menampilkan semua. */
(function(){
  const drawer = document.getElementById("drawer");
  const dock = document.getElementById("drawerDock");
  if (!drawer || !dock) return;
  const secs = [...drawer.querySelectorAll(".drawer-sec[data-ic]")];
  const btns = [...dock.querySelectorAll(".dk")];
  let current = -1;
  function stagger(){
    if (!drawer.classList.contains("open")) { drawer.classList.remove("pop-go"); return; }
    drawer.classList.remove("pop-go");
    const sec = secs.find(x => !x.hidden); if (!sec) return;
    let n = 0;
    sec.querySelectorAll("h3, label, button, input, select, .sw").forEach(el => {
      if (el.closest(".drawer-head")) return;
      el.classList.add("stg"); el.style.setProperty("--i", n++);
    });
    drawer.style.setProperty("--grow", Math.min(1.1, 0.3 + n * 0.055) + "s");
    void drawer.offsetWidth;
    drawer.classList.add("pop-go");
    mo.takeRecords();
  }
  new MutationObserver(() => { if (!drawer.classList.contains("open")) btns.forEach(b => b.setAttribute("aria-pressed", "false")); }).observe(drawer, { attributes: true, attributeFilter: ["class"] });
  let wasOpen = false;
  const mo = new MutationObserver(() => { const o = drawer.classList.contains("open"); if (o === wasOpen) return; wasOpen = o; stagger(); });
  mo.observe(drawer, { attributes: true, attributeFilter: ["class"] });
  function apply(i){
    current = i;
    secs.forEach((sec, k) => { sec.hidden = (i !== -1 && k !== i); });
    btns.forEach((b, k) => b.setAttribute("aria-pressed", k === i ? "true" : "false"));
    drawer.scrollTop = 0;
    stagger();
  }
  // Klik kategori: panel terbuka dan menampilkan bagian itu. Klik kategori yang sama saat terbuka: panel ditutup.
  // Klik berikutnya membuka panel lagi.
  btns.forEach((b, i) => b.addEventListener("click", () => {
    if (b.id === "musicOne") return; // tombol musik punya penanganan sendiri
    if (b.id === "dkShortcut") { const cs0 = document.getElementById("chatScrim"); if (cs0 && !cs0.hidden) { cs0.hidden = true; return; } window.padelCloseOthers && window.padelCloseOthers("chat"); const fc = document.getElementById("fdChat"); fc && fc.click(); return; }
    window.padelCloseOthers && window.padelCloseOthers("menu");
    const isOpen = drawer.classList.contains("open");
    if (isOpen && current === i) { const cm = document.getElementById("closeMenu"); cm && cm.click(); apply(-1); return; }
    if (!isOpen) { const mb = document.getElementById("menuBtn"); mb && mb.click(); }
    apply(i);
  }));

  // Dock tepi kanan: muncul saat kursor menyentuh tepi kanan layar, sembunyi lagi saat kursor menjauh.
  (function(){
    if (!(window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches)) return;
    const h = document.createElement("div"); h.id = "dockHandle"; h.setAttribute("aria-hidden", "true"); document.body.appendChild(h);
    let mx = -1, over = false, tmr = null;
    const anyOpen = () => !!(document.querySelector(".drawer.open") || document.querySelector("#musicBar.open") || (document.getElementById("chatScrim") && !document.getElementById("chatScrim").hidden));
    const set = on => { dock.classList.toggle("edge-on", on); document.body.classList.toggle("dock-out", on); };
    document.addEventListener("mousemove", e => {
      mx = e.clientX;
      if (mx >= innerWidth - 12) { clearTimeout(tmr); set(true); }
    }, { passive: true });
    document.addEventListener("mouseleave", () => { mx = -1; });
    setInterval(() => {
      if (!dock.classList.contains("edge-on")) return;
      if (dock.matches(":hover") || dock.matches(":focus-within") || anyOpen()) return;
      if (mx >= innerWidth - 90) return;
      set(false);
    }, 350);
  })();

  // HP: sembunyikan dock saat scroll turun, tampilkan saat scroll naik atau saat mengetuk garis di bawah.
  (function(){
    const peek = document.createElement("button"); peek.id = "dockPeek"; peek.type = "button"; peek.setAttribute("aria-label", "Tampilkan menu"); document.body.appendChild(peek);
    let last = window.scrollY, hid = false;
    const phone = () => !document.body.classList.contains("lay-wide");
    const anyOpen = () => !!(document.querySelector(".drawer.open") || document.querySelector("#musicBar.open") || (document.getElementById("chatScrim") && !document.getElementById("chatScrim").hidden));
    const setHide = h => { hid = h; dock.classList.toggle("dk-hide", h); document.body.classList.toggle("dock-hid", h); };
    window.addEventListener("scroll", () => {
      if (!phone()) { if (hid) setHide(false); last = window.scrollY; return; }
      const y = window.scrollY, dy = y - last; last = y;
      const atEnd = innerHeight + y >= document.documentElement.scrollHeight - 4;
      if (anyOpen()) { if (hid) setHide(false); return; }
      if (dy > 6 && y > 80 && !atEnd) { if (!hid) setHide(true); }
      else if (dy < -6 || atEnd || y <= 80) { if (hid) setHide(false); }
    }, { passive: true });
    peek.addEventListener("click", () => setHide(false));
    dock.addEventListener("click", () => { if (hid) setHide(false); });
  })();
  apply(-1);
  // Hover (kursor/mouse): popup dock muncul saat kursor berada di tombolnya, menutup saat kursor keluar. Klik = dikunci.
  if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let hoverOpen = false, synth = false, tm = null;
    const pops = () => [dock, drawer, document.getElementById("musicBar"), document.getElementById("chatScrim")].filter(Boolean);
    const isOpenNow = b => {
      if (b.id === "musicOne") return b.getAttribute("aria-expanded") === "true";
      if (b.id === "dkShortcut") { const cs = document.getElementById("chatScrim"); return !!cs && !cs.hidden; }
      return drawer.classList.contains("open") && b.getAttribute("aria-pressed") === "true";
    };
    dock.addEventListener("click", e => {
      if (synth) return;
      if (hoverOpen && !(e.target.closest && e.target.closest("#dkShortcut"))) { hoverOpen = false; e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    btns.forEach(b => b.addEventListener("mouseenter", () => {
      clearTimeout(tm);
      if (b.id === "dkShortcut") return; // Chat hanya dibuka dengan klik
      if (isOpenNow(b)) return;
      synth = true; b.click(); synth = false;
      hoverOpen = true;
    }));
    const armClose = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (!hoverOpen) return;
        if (pops().some(el => el.matches(":hover"))) return;
        hoverOpen = false;
        window.padelCloseOthers && window.padelCloseOthers("none");
        apply(-1);
      }, 350);
    };
    const keep = () => clearTimeout(tm);
    const wire = el => { el.addEventListener("mouseleave", armClose); el.addEventListener("mouseenter", keep); };
    pops().forEach(wire);
  }
})();

