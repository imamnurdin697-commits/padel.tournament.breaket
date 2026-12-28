// Pasang tema sebelum halaman digambar, supaya mode gelap tidak berkedip putih dulu.
(function(){ var t=null; try { t=localStorage.getItem("padelTheme"); } catch(e) {}
  if(t!=="light" && t!=="dark") t=window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme=t; })();
