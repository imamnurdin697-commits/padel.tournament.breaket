// Garis penyambung final gabungan, dan tombol zoom/geser untuk tab baru final gabungan.
(function(){
  function boxIn(el, row){
    let x = 0, y = 0, n = el;
    while (n && n !== row){ x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n && el.offsetWidth ? { l: x, r: x + el.offsetWidth, m: Math.round(y + el.offsetHeight / 2), b: y + el.offsetHeight } : null;
  }
  function wireRow(row){
      const cols = [...row.querySelectorAll(":scope > .round")].map(c => [...c.querySelectorAll(".match")].map(m => boxIn(m, row)));
      if (cols.length < 2 || cols.some(c => !c.length || c.some(b => !b))) return;
      let d = "";
      for (let i = 0; i + 1 < cols.length; i++){
        cols[i].forEach(a => cols[i + 1].forEach(b => {
          const mid = Math.round((a.r + b.l) / 2);
          d += Math.abs(a.m - b.m) < 2 ? `M${a.r} ${a.m}H${b.l}` : `M${a.r} ${a.m}H${mid}V${b.m}H${b.l}`;
        }));
      }
      let svg = row.querySelector(":scope > .final-wires");
      if (!svg){
        const NS = "http://www.w3.org/2000/svg";
        svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "final-wires");
        svg.setAttribute("aria-hidden", "true");
        svg.appendChild(document.createElementNS(NS, "path"));
        row.appendChild(svg);
      }
      const all = cols.flat(), w = Math.max(...all.map(b => b.r)), h = Math.max(...all.map(b => b.b));
      const p = svg.firstChild;
      if (p.getAttribute("d") !== d) p.setAttribute("d", d);
      if (svg.getAttribute("width") !== String(w)) svg.setAttribute("width", w);
      if (svg.getAttribute("height") !== String(h)) svg.setAttribute("height", h);
  }
  // Hanya berjalan di dalam tab baru final gabungan.
  function finalTab(draw){
    const box = document.getElementById("bracket"), pct = document.querySelector('[data-z="0"]');
    const row = () => box.querySelector(".am-final-row");
    let z = 1, auto = true, raf = 0, slide = null;
    function paint(){
      const r = row(), champ = box.querySelector(".am-final-champ");
      if (!r) return;
      const old = r.querySelector(":scope > .final-wires");
      if (old) old.remove();
      if (auto){
        r.style.zoom = "1";
        z = r.scrollWidth ? Math.min(1, Math.max(0.5, Math.floor(r.clientWidth / r.scrollWidth * 100) / 100)) : 1;
      }
      r.style.zoom = String(z);
      if (champ) champ.style.zoom = String(z);
      pct.textContent = Math.round(z * 100) + "%";
      document.querySelector('[data-z="-1"]').disabled = z <= 0.5;
      document.querySelector('[data-z="1"]').disabled = z >= 2;
      draw(r);
    }
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
    function step(d){
      auto = !d;
      if (d) z = Math.min(2, Math.max(0.5, Math.round((z + d * 0.1) * 10) / 10));
      paint();
    }
    document.addEventListener("click", e => { const b = e.target.closest("[data-z]"); if (b) step(Number(b.dataset.z)); });
    document.addEventListener("wheel", e => { if (e.ctrlKey){ e.preventDefault(); step(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    box.addEventListener("pointerdown", e => {
      const r = row();
      if (e.pointerType !== "mouse" || e.button !== 0 || !r || !r.contains(e.target) || e.target === r) return;
      slide = { x: e.clientX, left: r.scrollLeft };
      r.classList.add("sliding");
    });
    window.addEventListener("pointermove", e => { if (slide && row()) row().scrollLeft = slide.left - (e.clientX - slide.x) / z; });
    ["pointerup", "pointercancel"].forEach(n => window.addEventListener(n, () => { slide = null; if (row()) row().classList.remove("sliding"); }));
    window.padelPut = (html, theme, css) => {
      const left = row() ? row().scrollLeft : 0;
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.cssText = css;
      box.querySelector(":scope > .am-final").outerHTML = html;
      paint();
      if (row()) row().scrollLeft = left;
    };
    window.addEventListener("resize", queue);
    window.addEventListener("load", queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    paint();
  }
  window.padelWire = wireRow;
  if (document.documentElement.hasAttribute("data-final-tab")) finalTab(wireRow);
})();
