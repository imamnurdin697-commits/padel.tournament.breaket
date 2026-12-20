

/* Teks otomatis: gelap di latar terang, putih di latar gelap (kontras minimal 4.5). Hanya mengganti warna yang kurang kontras. */
(function(){
  const SKIP = "script,style,svg,canvas,video,img,noscript";
  function parse(c){
    if(!c) return null;
    let m = c.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/);
    if(m) return [m[1]*255, m[2]*255, m[3]*255, m[4]===undefined?1:+m[4]];
    m = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,\/]+([\d.]+%?))?\s*\)/);
    if(!m) return null;
    let a = m[4]===undefined ? 1 : (m[4].endsWith("%") ? parseFloat(m[4])/100 : +m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  function lin(v){ v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }
  function lum(c){ return 0.2126*lin(c[0]) + 0.7152*lin(c[1]) + 0.0722*lin(c[2]); }
  function ratio(a,b){ const x=lum(a), y=lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
  function blend(fg, bg){ const a=fg[3]; return [0,1,2].map(i => fg[i]*a + bg[i]*(1-a)).concat([1]); }
  function bgOf(el){
    // Kumpulkan lapisan latar dari elemen ke atas sampai ketemu latar opaque.
    const layers=[];
    for(let e=el; e && e!==document.documentElement; e=e.parentElement){
      const cs=getComputedStyle(e);
      if(cs.backgroundImage && cs.backgroundImage!=="none") return null; // foto/gambar: jangan diubah
      const c=parse(cs.backgroundColor);
      if(c && c[3]>0){ layers.push(c); if(c[3]>=0.98) break; }
    }
    const dark = document.documentElement.dataset.theme === "dark";
    let base = dark ? [4,12,31,1] : [242,246,245,1];
    for(let i=layers.length-1;i>=0;i--) base = blend(layers[i], base);
    return base;
  }
  let timer=0, running=false;
  function run(){
    if(running) return; running=true;
    try{
      const dark = document.documentElement.dataset.theme === "dark";
      const els = document.body.querySelectorAll("*");
      for(const el of els){
        if(el.matches(SKIP) || el.closest(SKIP)) continue;
        if(el.dataset.ac){ el.style.removeProperty("color"); delete el.dataset.ac; }
        let hasText=false;
        for(const n of el.childNodes){ if(n.nodeType===3 && n.textContent.trim()){ hasText=true; break; } }
        if(!hasText) continue;
        const cs=getComputedStyle(el);
        if(cs.display==="none" || cs.visibility==="hidden") continue;
        if(el.closest(".art-bg,.gate-art,.wl-hero,.wl-photo,.hero,.clock,#footerText") || (dark && el.closest(".scrim .dialog"))) continue;
        const bg=bgOf(el); if(!bg) continue;
        const fg=parse(cs.color); if(!fg) continue;
        const fgB = blend(fg, bg);
        if(ratio(fgB,bg) >= 4.5) continue;
        const light = lum(bg) < 0.18;
        el.style.setProperty("color", light ? "#FFFFFF" : "#0B1F1C", "important");
        el.dataset.ac="1";
      }
    } finally { running=false; }
  }
  function schedule(){ clearTimeout(timer); timer=setTimeout(run, 60); }
  window.padelAutoInk = schedule;
  new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true, characterData:true});
  new MutationObserver(schedule).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme","class"]});
  document.addEventListener("click", () => setTimeout(schedule, 80), true);
  document.addEventListener("input", schedule, true);
  window.addEventListener("resize", schedule);
  schedule();
})();

