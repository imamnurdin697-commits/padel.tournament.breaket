// Pasang tema sebelum halaman digambar, supaya mode gelap tidak berkedip putih dulu.
(function(){ var t=null; try { t=localStorage.getItem("padelTheme"); } catch(e) {}
  if(t!=="light" && t!=="dark") t=window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme=t; })();
// Perpindahan antar halaman: isi lama memudar dulu, lalu isi baru masuk. Tiap panel kaca dipudarkan sendiri,
// karena memudarkan induknya membuat kaca kehilangan buram dan warnanya. Latar tidak ikut bergerak.
(function(){
  var root=document.documentElement, ORDER={home:0,rules:1,bracket:2}, shared=/[?&](s|view)=/.test(location.search);
  var here=shared || /\/bracket(\.html)?$/.test(location.pathname) ? "bracket" : /\/rules(\.html)?$/.test(location.pathname) ? "rules" : "home";
  var calm=window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : {matches:false};
  var OUT=170, running=[], pending=0;
  function parts(){
    var list=[], vh=innerHeight, gate=document.querySelector(".gate:not([hidden])");
    var top=gate ? [gate.querySelector(".gate-card")] : [].slice.call(document.querySelectorAll("body>.site-head,body>.hero,body>main.wrap"));
    function glass(e){ var c=getComputedStyle(e); return (c.backdropFilter||c.webkitBackdropFilter||"none")!=="none"; }
    function walk(e){
      var r=e.getBoundingClientRect(), c=getComputedStyle(e);
      if(!r.width || !r.height || r.bottom<-40 || r.top>vh+40 || c.visibility==="hidden" || +c.opacity===0) return;
      if(!glass(e) && [].some.call(e.querySelectorAll("*"),glass)) [].forEach.call(e.children,walk);
      else list.push({el:e,at:Math.max(0,Math.min(1,r.top/vh)),op:c.opacity});
    }
    top.forEach(function(e){ if(e) walk(e); });
    return list;
  }
  function stop(){ running.forEach(function(x){ x.a.cancel(); x.el.classList.remove("pg-part"); x.el.style.removeProperty("--bo"); }); running=[]; }
  function play(list,frames,opt){
    list.forEach(function(p){
      p.el.style.setProperty("--bo",p.op); p.el.classList.add("pg-part");
      var a=p.el.animate(frames,opt(p));
      running.push({a:a,el:p.el});
    });
  }
  // Isi halaman yang sekarang memudar keluar. Mengembalikan Promise yang selesai saat boleh berpindah.
  function leave(dir){
    if(calm.matches || !document.body.animate) return Promise.resolve();
    stop();
    play(parts(),[{"--do":1,translate:"0 0"},{"--do":0,translate:(-18*dir)+"px 0"}],
      function(){ return {duration:OUT,easing:"cubic-bezier(.4,0,1,1)",fill:"both"}; });
    return new Promise(function(done){ setTimeout(done,OUT+10); });
  }
  // Isi halaman baru masuk, dari atas ke bawah.
  function enter(dir){
    stop(); root.classList.remove("pg-wait");
    if(calm.matches || !document.body.animate) return;
    play(parts(),[{"--do":0,translate:(26*dir)+"px 0"},{"--do":1,translate:"0 0"}],
      function(p){ return {duration:420,delay:p.at*90,easing:"cubic-bezier(.16,.84,.3,1)",fill:"both"}; });
    root.classList.add("pg-move");
    var mine=running;
    setTimeout(function(){ if(running===mine) stop(); root.classList.remove("pg-move"); },560);
  }
  window.padelPage={leave:leave,enter:enter,ORDER:ORDER,arrive:function(){ if(pending){ var d=pending; pending=0; enter(d); } }};
  // Layar awal dan aturan langsung tampil, tanpa menunggu semua script selesai.
  if(here!=="bracket") root.dataset.entry=here;
  try{
    var from=JSON.parse(sessionStorage.getItem("padelFrom")||"null");
    if(from && from.p in ORDER && from.p!==here && Date.now()-from.t<8000){
      pending=ORDER[from.p]>ORDER[here]?-1:1;
      root.classList.add("pg-wait");
      setTimeout(function(){ root.classList.remove("pg-wait"); },3000);
    }
  }catch(e){}
  addEventListener("pagehide",function(){ try{ sessionStorage.setItem("padelFrom",JSON.stringify({p:here,t:Date.now()})); }catch(e){} });
  addEventListener("pageshow",function(e){ if(e.persisted){ stop(); enter(-1); } });
})();
