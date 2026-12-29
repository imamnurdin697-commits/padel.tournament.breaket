// Pasang tema sebelum halaman digambar, supaya mode gelap tidak berkedip putih dulu.
(function(){ var t=null; try { t=localStorage.getItem("padelTheme"); } catch(e) {}
  if(t!=="light" && t!=="dark") t=window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme=t; })();
// Perpindahan antar halaman: isi bergeser sesuai arah (maju atau mundur), latar tetap diam.
(function(){
  var root=document.documentElement, ORDER={home:0,rules:1,bracket:2}, shared=/[?&](s|view)=/.test(location.search);
  var here=shared || /\/bracket(\.html)?$/.test(location.pathname) ? "bracket" : /\/rules(\.html)?$/.test(location.pathname) ? "rules" : "home";
  // Layar awal dan aturan langsung tampil, tanpa menunggu semua script selesai.
  if(here!=="bracket") root.dataset.entry=here;
  if(!("onpagereveal" in window)) root.classList.add("no-vt");
  addEventListener("pageswap",function(e){ if(e.viewTransition) root.classList.add("vt"); });
  addEventListener("pagehide",function(){ try{ sessionStorage.setItem("padelFrom",here); }catch(e){} });
  addEventListener("pageshow",function(e){ if(e.persisted) root.classList.remove("pg-out"); });
  addEventListener("pagereveal",function(e){
    var from=null; try{ from=sessionStorage.getItem("padelFrom"); }catch(x){}
    if(!e.viewTransition){ root.classList.remove("vt"); return; }
    if(!(from in ORDER) || from===here){ root.classList.remove("vt"); e.viewTransition.skipTransition(); return; }
    root.dataset.nav=ORDER[from]>ORDER[here]?"back":"next";
    root.classList.add("vt");
    var done=function(){ root.classList.remove("vt"); };
    e.viewTransition.finished.then(done,done);
  });
})();
