

  // Data dari orang lain (link berbagi, file cadangan): tanda yang bisa menyisipkan kode HTML diganti, di semua tingkat data.
  const padelSafe = (() => {
    const plain = t => String(t).replace(/[<>"`]/g, c => ({ "<": "‹", ">": "›", '"': "”", "`": "’" }[c]));
    const deep = v => typeof v === "string" ? plain(v) : Array.isArray(v) ? v.map(deep)
      : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [plain(k), deep(x)])) : v;
    return t => { let v; try { v = JSON.parse(t); } catch (e) { return plain(t); } return JSON.stringify(deep(v)); };
  })();
  // Tautan bersama (?s=ID): ambil data tanpa memblokir thread utama, lalu reload dari cache sesi.
  (function(){
    const sid = new URLSearchParams(location.search).get("s");
    if (!sid) return;
    const SHARE_URL = "https://cxufwuicombzcedkcpvp.supabase.co";
    const SHARE_KEY = "sb_publishable_4Kc4b6i6PHWDrtCL0RsaaA_J8zfteiX";
    const cacheKey = "padelSharedSnapshot:" + sid;
    let snap = null;
    // Isi link dibuat orang lain: hanya data turnamen yang dipakai, bukan sesi login atau penanda akun.
    const clean = d => {
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      const out = Object.entries(d).filter(([k, v]) => typeof v === "string" && /^padel/.test(k) && !/^padel(Cloud|Device|History|Live|Shared)/.test(k));
      return out.length ? Object.fromEntries(out.map(([k, v]) => [k, padelSafe(v)])) : null;
    };
    const validId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(sid);
    try { snap = clean(JSON.parse(sessionStorage.getItem(cacheKey) || "null")); } catch (e) { snap = null; }
    if (!validId){ snap = null; setTimeout(() => alert("Tautan turnamen tidak valid."), 0); }
    else if (!snap && sessionStorage.getItem("padelSharedRequested:" + sid) !== "1") {
      sessionStorage.setItem("padelSharedRequested:" + sid, "1");
      // Lewat fungsi yang hanya mengembalikan satu turnamen untuk satu ID; tabelnya sendiri tertutup.
      fetch(SHARE_URL + "/rest/v1/rpc/get_shared_tournament", {
        method: "POST",
        headers: { apikey: SHARE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ share_id: sid })
      }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(res => {
          const data = clean(res);
          if (!data) throw new Error("Tautan tidak ditemukan atau datanya kosong.");
          sessionStorage.setItem(cacheKey, JSON.stringify(data));
          location.reload();
        })
        .catch(e => {
          sessionStorage.removeItem("padelSharedRequested:" + sid);
          console.error("Gagal memuat turnamen bersama:", e);
          alert("Tautan turnamen gagal dimuat. Periksa koneksi internet atau coba lagi.");
        });
    }
    const mem = new Map(Object.entries(snap || {}));
    const shim = {
      getItem: k => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => { mem.set(k, String(v)); },
      removeItem: k => { mem.delete(k); },
      clear: () => { mem.clear(); },
      key: i => (Array.from(mem.keys())[i] ?? null),
      get length(){ return mem.size; }
    };
    try { Object.defineProperty(window, "localStorage", { get: () => shim, configurable: true }); } catch (e) {}
    window.SHARED_LOADED = !!snap;
  })();
  const VIEW_MODE = new URLSearchParams(location.search).get("view") || (new URLSearchParams(location.search).get("s") ? "bagan" : null);
  const ENTRY_PAGE = VIEW_MODE ? "bracket" : (location.pathname.endsWith("/rules.html") ? "rules" : location.pathname.endsWith("/bracket.html") ? "bracket" : "home");
  const VIEW_TITLE = new URLSearchParams(location.search).get("t");
  if (["skor", "bagan", "papan", "klasemen", "pemain", "spin"].includes(VIEW_MODE)){
    document.body.classList.add("viewmode", "vw-" + VIEW_MODE);
    if (VIEW_TITLE){
      // Aplikasi menimpa judul tab saat berjalan; judul dikunci ke nama tombol yang ditekan.
      const fixTitle = () => { if (document.title !== VIEW_TITLE) document.title = VIEW_TITLE; };
      new MutationObserver(fixTitle).observe(document.querySelector("title"), { childList: true, characterData: true, subtree: true });
      fixTitle();
    }
  }
(function(){
  var setup = (function(){
    try { return JSON.parse(localStorage.getItem("padelSetup")) || null; } catch (e) { return null; }
  })() || { type: "tim", sport: "padel", courts: 20, mode: null, sets: null, minutes: 60 };
  const T = {
    id: {
      defaultTitle: "klik dua kali untuk nama pertandingan",
      pagesSec: "Halaman bagan", stageLbl: "Stage:", stageClear: "Hapus stage", stageNone: "tanpa stage", thirdOn: "Tampilkan juara 3", thirdOff: "Sembunyikan juara 3",
      courtLabel: "Lapangan",
      dateLabel: "Tanggal", dayLabel: "Hari", monthLabel: "Bulan", yearLabel: "Tahun", locLabel: "Lokasi:", locPh: "isi lokasi", schedLabel: "Jadwal pertandingan:", schedPh: "isi jadwal, mis. Sabtu 6 Des 2026, 08.00 sampai 17.00",
      colorLabel: "Warna", colorReset: "Kembalikan semua warna", cAccent: "Tema", cBg: "Kotak bagan", cArt: "Latar kiri", cArt2: "Latar kanan", bgDots: "Pilihan latar", cMiT: "Oval jam", cMiC: "Oval lapangan", alphaLabel: "Transparan", aBox: "Semua kotak",
      lead: "Klik kotak pertandingan untuk input poin, atau tahan nama tim 1 detik untuk menetapkan pemenang.",
      menu: "Menu", openMenu: "Buka menu", closeMenu: "Tutup menu",
      buildSec: "Buat bagan", countLabel: "Jumlah tim (1 sampai 50)", buildBtn: "Buat bagan",
      countErr: "Masukkan angka bulat dari 1 sampai 50.",
      oddLabel: "Jika jumlah tim tidak pas pangkat 2 (misalnya ganjil)", oddBye: "Lolos otomatis", oddPlay: "Babak penyisihan",
      spinOpen: "Spin", spinTitle: "Spin pemain", spinLbl: "Nama pemain, satu per baris (dari daftar pemain)", spinGo: "Putar", spinDone: "Tutup", spinWinner: "Terpilih", spinMin: "Isi nama pemain", spinFull: "Nama lebih banyak dari slot kosong di daftar",
      undoBtn: "Batal", redoBtn: "Ulang", viewSec: "Tampilan", viewList: "Daftar pemain", viewFull: "Bagan lengkap",
      modeDark: "Mode gelap", modeLight: "Mode terang",
      langBtn: "Bahasa: Indonesia ke Inggris",
      actSec: "Aksi", shuffle: "Acak undian", reset: "Reset nama dan skor", pdf: "Ekspor PDF",
      pdfPrep: "Menyiapkan PDF...", pdfDone: "PDF tersimpan", pdfFail: "Export gagal",
      champ: "Juara", champTitle: "Juara turnamen", none: "Belum ada", waiting: "Menunggu", bye: "Lolos otomatis",
      prelim: "Babak penyisihan",
      zoomIn: "Perkecil", zoomOut: "Perbesar", zoomReset: "Atur ulang", pdfFallback: "Cetak ke PDF",
      rosterBtn: "Daftar pemain", rosterTitle: "Daftar pemain", rosterShuffle: "Acak", rosterPair: "Tim pasangan", rosterReset: "Reset pemain", rosterCustom: "Custom pemain", rosterDone: "Selesai",
      ganda: "Ganda", solo: "Solo", male: "Laki-laki", female: "Perempuan", genderPick: "Pilih gender", rankPick: "Pilih rank",
      genderTitle: "Pilih gender", rankTitle: "Pilih rank", clear: "Kosongkan", playerName: "Nama pemain",
      customTitle: "Custom pemain", customTeamsLabel: "Jumlah tim (1 sampai 50)", customApply: "Terapkan",
      catPick: "Pilih kategori umur", catTitle: "Pilih kategori umur", junior: "Junior", dewasa: "Dewasa", veteran: "Veteran", catHint: "",
      thirdTitle: "Perebutan juara 3", scrollHint: "Geser bagan ke samping untuk melihat semua babak",
      footer: "Skor mengikuti aturan padel: poin 0, 15, 30, 40, lalu deuce dan advantage. Game dimenangkan dengan selisih dua. Set dimenangkan dengan 6 game dan selisih dua, tie-break saat 6-6 sampai 7 poin. Pertandingan {FMT}.",
      dialogTitle: "Skor", done: "Selesai", plusA: "Tambah poin tim A", minusA: "Kurangi poin tim A", plusB: "Tambah poin tim B", minusB: "Kurangi poin tim B",
      winner: "Pemenang", tb: "Tie-break", set: "Set", game: "game", setsWon: "Set menang", deuce: "Deuce", ad: "AD", tbShort: "TB",
      final: "Final", semi: "Semifinal", quarter: "Perempat final", big: n => `Babak ${n} besar`,
      team: "Tim", inputMatch: "Input poin", vs: "melawan",
      heroMeta: (n, r) => `${n} tim, ${r} babak${r >= 2 ? ", perebutan juara 3" : ""}`,
      tbSub: "Tie-break",
      helpTitle: "Cara memakai bagan", helpDone: "Tutup", backHome: "Kembali ke aturan turnamen", timeLeft: "Sisa waktu", timeUp: "Waktu habis", fmtErr: "Pilih format pertandingan dulu.", modeErr: "Pilih cara menghitung dulu.", startTimer: "Mulai", pauseTimer: "Jeda", resumeTimer: "Lanjut", stopTimer: "Stop", timeErr: "Isi lama waktu antara 1 sampai 600 menit.", fmtOne: "1 gim", fmtBest: "Terbaik dari",
      authIn: "Masuk", authOut: "Keluar", authTitle: "Masuk ke akun", authEmailLbl: "Email", authPassLbl: "Kata sandi (akun baru: minimal 12 karakter)", authPassSignupLbl: "Kata sandi baru (minimal 12 karakter)", authLogin: "Masuk", authSignup: "Daftar", authClose: "Tutup", authGoogle: "Lanjutkan dengan Google", authGoogleFail: "Gagal masuk dengan Google",
      authFill: "Isi email dan kata sandi.", authShort: "Kata sandi minimal 6 karakter.", authSignupShort: "Kata sandi baru minimal 12 karakter.", authCheck: "Akun dibuat. Cek email Anda, lalu klik tautan konfirmasi sebelum masuk.", authFail: "Gagal. Coba lagi.", authNoConfig: "Login belum tersedia (pustaka tidak termuat).",
      helpItems: [
        ["Langkah 1: Buat daftar pemain", "Tekan Daftar pemain di atas bagan. Tekan Custom pemain untuk mengatur jumlah tim (1 sampai 50) dan mode Ganda atau Solo, lalu tekan Terapkan. Tekan Selesai untuk memasukkan daftar ke bagan."],
        ["Langkah 2: Ketik nama", "Klik kolom nama. Teks default seperti Pemain A1 langsung hilang, jadi kamu bisa langsung mengetik. Tekan Enter untuk pindah ke pemain berikutnya: di Solo ke baris bawah, di Ganda ke pasangannya. Tombol G untuk jenis kelamin, R untuk rank."],
        ["Impor dari Google Sheets atau Excel", "Di Daftar pemain, tekan Impor. Pilih file CSV, atau tempel data langsung dari Google Sheets atau Excel. Mode Solo: satu kolom nama. Mode Ganda: dua kolom per baris untuk satu pasangan. Baris judul seperti nama atau pemain otomatis dilewati. Untuk file Excel, simpan dulu sebagai CSV."],
        ["Acak dan Reset", "Acak mengocok urutan pemain. Reset pemain mengembalikan nama ke awal. Jika Tim pasangan aktif, dua pemain dalam satu tim tetap bersama saat diacak."],
        ["Pilih tipe dan format", "Di aturan turnamen, pilih tipe seperti Americano, Mexicano, Round Robin, atau Tim. Untuk Round Robin Opsi A, setiap laga best of 3 dan jumlah ronde bisa diatur, misalnya 3 ronde. Opsi B memakai target poin per laga."],
        ["Batas waktu per laga", "Di format pertandingan, nyalakan timer jika setiap laga punya batas waktu, misalnya 15 menit. Tekan Mulai di kartu laga untuk menjalankan timer."],
        ["Bagi stage A sampai D", "Di Daftar pemain, pilih 2 stage (A-B) atau 4 stage (A-D). Setiap stage punya bagan dan klasemennya sendiri. Stage C dan D tampil di bawah stage A dan B."],
        ["Isi skor", "Klik kotak laga untuk membuka papan skor. Tekan plus untuk menambah poin dan minus untuk mengurangi. Pemenang dihitung otomatis. Skor yang lebih tinggi berwarna emas."],
        ["Langsung menang", "Tahan nama tim selama 1 detik untuk langsung menjadikannya pemenang."],
        ["Klasemen", "Setiap stage punya klasemen sendiri. Juara 1 berwarna emas dan juara 2 berwarna perak."],
        ["Final gabungan", "Dua teratas dari setiap stage masuk ke Final gabungan. Semifinal kiri dan kanan bertemu di final tengah. Tekan Buka di tab baru, atau tombol perluas di pojok kanan atas, untuk membukanya di tab sendiri. Skor di tab itu ikut berubah selama halaman ini tetap terbuka. Zoom memakai tombol minus dan plus, atau Ctrl sambil scroll. Tekan angka persen untuk memaskan bagan ke layar."],
        ["Spin: undi pemain", "Tombol Spin di samping Daftar pemain membuka roda undian. Teks Berikutnya menunjukkan stage tempat pemain berikutnya akan masuk. Tekan Putar: pemain yang terpilih muncul di pop-up berlabel STAGE, lalu masuk ke kotak pertandingan. Di mode ganda, aktifkan Keep pairs untuk memutar per pasangan. Reset mengembalikan daftar awal."],
        ["Logo dan nama turnamen", "Tekan judul atau nama turnamen untuk mengubahnya. Di dialog nama, pilih logo turnamen. Logo tampil di samping judul bagan."],
        ["Tombol ? dan menu", "Tombol ? membuka panduan ini. Dock di bawah berisi Pintasan untuk membuka atau menutup dock kecil, dan menu lain. Di menu juga ada pilihan bahasa Indonesia atau English, tema terang atau gelap, dan suara on atau off."],
        ["Riwayat", "Tombol Riwayat membuka panel yang turun dari atas. Di sana ada catatan perubahan yang pernah dilakukan."],
        ["Undo dan Redo", "Tombol Undo dan Redo membatalkan atau mengulang perubahan skor dan nama. Shortcut: Ctrl+Z untuk undo, Ctrl+Y atau Ctrl+Shift+Z untuk redo."]
      ]
    },
    en: {
      defaultTitle: "double-click to name the match",
      pagesSec: "Bracket pages", stageLbl: "Stage:", stageClear: "Remove stage", stageNone: "no stage", thirdOn: "Show 3rd place", thirdOff: "Hide 3rd place",
      courtLabel: "Court",
      dateLabel: "Date", dayLabel: "Day", monthLabel: "Month", yearLabel: "Year", locLabel: "Location:", locPh: "enter location", schedLabel: "Match schedule:", schedPh: "enter schedule, e.g. Sat 6 Dec 2026, 08:00 to 17:00",
      colorLabel: "Colours", colorReset: "Reset all colours", cAccent: "Theme", cBg: "Bracket boxes", cArt: "Background left", cArt2: "Background right", bgDots: "Background presets", cMiT: "Time oval", cMiC: "Court oval", alphaLabel: "Transparency", aBox: "All boxes",
      lead: "Click a match to enter points, or hold a team name for 1 second to set the winner.",
      menu: "Menu", openMenu: "Open menu", closeMenu: "Close menu",
      buildSec: "Build bracket", countLabel: "Number of teams (1 to 50)", buildBtn: "Build bracket",
      countErr: "Enter a whole number from 1 to 50.",
      oddLabel: "When the team count is not a power of 2 (e.g. odd)", oddBye: "Automatic advance", oddPlay: "Preliminary round",
      spinOpen: "Spin", spinTitle: "Spin players", spinLbl: "Player names, one per line (from the player list)", spinGo: "Spin", spinDone: "Close", spinWinner: "Picked", spinMin: "Enter player names", spinFull: "More names than empty slots in the list",
      undoBtn: "Undo", redoBtn: "Redo", viewSec: "View", viewList: "Player list", viewFull: "Full bracket",
      modeDark: "Dark mode", modeLight: "Light mode",
      langBtn: "Language: English to Bahasa Indonesia",
      actSec: "Actions", shuffle: "Shuffle draw", reset: "Reset names and scores", pdf: "Export PDF",
      pdfPrep: "Preparing PDF...", pdfDone: "PDF saved", pdfFail: "Export failed",
      champ: "Champion", champTitle: "Tournament champion", none: "Not yet", waiting: "Waiting", bye: "Advances automatically",
      prelim: "Preliminary round",
      zoomIn: "Zoom out", zoomOut: "Zoom in", zoomReset: "Reset", pdfFallback: "Print to PDF",
      rosterBtn: "Player list", rosterTitle: "Player list", rosterShuffle: "Shuffle", rosterPair: "Keep pairs", rosterReset: "Reset players", rosterCustom: "Custom players", rosterDone: "Done",
      ganda: "Doubles", solo: "Singles", male: "Male", female: "Female", genderPick: "Pick gender", rankPick: "Pick rank",
      genderTitle: "Choose gender", rankTitle: "Choose rank", clear: "Clear", playerName: "Player name",
      customTitle: "Custom players", customTeamsLabel: "Number of teams (1 to 50)", customApply: "Apply",
      catPick: "Pick age group", catTitle: "Choose age group", junior: "Junior", dewasa: "Adult", veteran: "Veteran", catHint: "",
      thirdTitle: "Third-place match", scrollHint: "Swipe the bracket sideways to see every round",
      footer: "Scoring follows padel rules: points 0, 15, 30, 40, then deuce and advantage. A game is won by two points. A set is won at 6 games by two, with a tie-break at 6-6 played to 7 points. Matches are {FMT}.",
      dialogTitle: "Score", done: "Done", plusA: "Add point to team A", minusA: "Remove point from team A", plusB: "Add point to team B", minusB: "Remove point from team B",
      winner: "Winner", tb: "Tie-break", set: "Set", game: "game", setsWon: "Sets won", deuce: "Deuce", ad: "AD", tbShort: "TB",
      final: "Final", semi: "Semifinal", quarter: "Quarterfinal", big: n => `Round of ${n}`,
      team: "Team", inputMatch: "Enter points", vs: "vs",
      heroMeta: (n, r) => `${n} teams, ${r} rounds${r >= 2 ? ", third-place match" : ""}`,
      tbSub: "Tie-break",
      helpTitle: "How to use the bracket", helpDone: "Close", backHome: "Back to tournament rules", timeLeft: "Time left", timeUp: "Time is up", fmtErr: "Choose a match format first.", modeErr: "Choose a scoring method first.", startTimer: "Start", pauseTimer: "Pause", resumeTimer: "Resume", stopTimer: "Stop", timeErr: "Enter a time between 1 and 600 minutes.", fmtOne: "1 game", fmtBest: "best of",
      authIn: "Log in", authOut: "Log out", authTitle: "Log in to your account", authEmailLbl: "Email", authPassLbl: "Password (new account: at least 12 characters)", authPassSignupLbl: "New password (at least 12 characters)", authLogin: "Log in", authSignup: "Sign up", authClose: "Close", authGoogle: "Continue with Google", authGoogleFail: "Google sign-in failed",
      authFill: "Enter email and password.", authShort: "Password must be at least 6 characters.", authSignupShort: "New password must be at least 12 characters.", authCheck: "Account created. Check your email and click the confirmation link before logging in.", authFail: "Failed. Try again.", authNoConfig: "Login is unavailable (library did not load).",
      helpItems: [
        ["Step 1: Make the player list", "Press Player list above the bracket. Press Custom players to set the number of teams (1 to 50) and Doubles or Singles mode, then press Apply. Press Done to put the list into the bracket."],
        ["Step 2: Type names", "Click a name box. The default text such as Player A1 disappears, so you can type straight away. Press Enter to move to the next player: in Singles to the row below, in Doubles to the partner. G sets gender, R sets rank."],
        ["Import from Google Sheets or Excel", "In Player list, press Import. Choose a CSV file, or paste data straight from Google Sheets or Excel. Singles: one name column. Doubles: two columns per row for one pair. Header rows such as name or player are skipped. For Excel files, save as CSV first."],
        ["Shuffle and Reset", "Shuffle reorders the players. Reset players puts the names back to the start. If Keep pairs is on, two players in one team stay together while shuffling."],
        ["Pick a type and format", "In the tournament rules, choose a type such as Americano, Mexicano, Round Robin, or Team. For Round Robin Option A, each match is best of 3 and the number of rounds can be set, for example 3 rounds. Option B uses a points target per match."],
        ["Time limit per match", "In the match format, turn on the timer if each match has a time limit, for example 15 minutes. Press Start on a match card to run the timer."],
        ["Split into stages A to D", "In Player list, choose 2 stages (A-B) or 4 stages (A-D). Each stage has its own bracket and standings. Stages C and D appear below A and B."],
        ["Enter scores", "Click a match box to open the score pad. Press plus to add points and minus to remove them. The winner is worked out automatically. The higher score is shown in gold."],
        ["Instant win", "Hold a team name for 1 second to make it the winner straight away."],
        ["Standings", "Each stage has its own standings. Rank 1 is gold and rank 2 is silver."],
        ["Combined final", "The top two from each stage go into the Combined final. The left and right semifinals meet in the final in the middle. Press Open in new tab, or the expand button at the top right, to open it in its own tab. Scores there keep updating while this page stays open. Zoom with minus and plus, or Ctrl with scroll. Press the percentage to fit the bracket to the screen."],
        ["Spin: draw players", "The Spin button next to Player list opens the wheel. The Next label shows which stage the next player goes to. Press Spin: the picked player appears in a pop-up with the STAGE label, then goes into the match box. In Doubles, turn on Keep pairs to spin by pair. Reset puts the list back to the start."],
        ["Logo and tournament name", "Press the title or tournament name to change it. In the name dialog, pick a tournament logo. The logo appears beside the bracket title."],
        ["The ? button and menu", "The ? button opens this guide. The dock below has Shortcut to open or close the small dock, plus other items. The menu also has Bahasa Indonesia or English, light or dark theme, and sound on or off."],
        ["History", "The History button opens a panel that slides down from the top, listing earlier changes."],
        ["Undo and Redo", "Undo and Redo buttons undo or redo score and name changes. Shortcuts: Ctrl+Z for undo, Ctrl+Y or Ctrl+Shift+Z for redo."]
      ]
    }
  };

  let lang = "id";
  let oddMode = "bye";
  const DEFAULT8 = ["Tim Alpha","Tim Bravo","Tim Charlie","Tim Delta","Tim Echo","Tim Foxtrot","Tim Golf","Tim Hotel"];
  let tournamentName = T.id.defaultTitle;
  let stageN = 0;
  let hist = { past: [], future: [] }, lastSnap = null, restoring = false;
  let S = build(DEFAULT8, undefined, oddMode);
  let open = null;
  let lastFocus = null;

  // Susunan bagan.
  // mode "bye": bracket berukuran pangkat 2, slot kosong menjadi bye (lolos otomatis).
  // mode "play": Q = pangkat 2 terbesar <= n. E = n - Q pertandingan penyisihan,
  //   B = 2Q - n tim langsung masuk bagan (bye). Pemenang penyisihan mengisi sisa slot.
  // S.first berisi Q slot babak pertama: { t: indeks nama } atau { p: indeks penyisihan }.
  function interleave(byes, pres){
    const out = [];
    let i = 0, j = 0;
    while (i < byes.length || j < pres.length){
      if (i < byes.length) out.push({ t: byes[i++] });
      if (j < pres.length) out.push({ p: pres[j++] });
    }
    return out;
  }

  function build(names, defaults, mode){
    if (stageN >= 2 && names.length >= 2 * stageN) return buildSplit(names, defaults, stageN);
    const n = names.length;
    const usePlay = mode === "play" && n >= 3;
    let Q, E, B, first, pre, nm;
    if (usePlay){
      Q = 2; while (Q * 2 <= n) Q *= 2;
      E = n - Q;
      B = 2 * Q - n;
      first = interleave(
        Array.from({ length: B }, (_, s) => s),
        Array.from({ length: E }, (_, j) => j)
      );
      pre = Array.from({ length: E }, () => ({ ev: [] }));
      nm = [...names];
    } else {
      Q = 2; while (Q < n) Q *= 2;
      E = 0; B = 0;
      pre = [];
      nm = [...names];
      while (nm.length < Q) nm.push(null);
      // Bye dibagi ke pertandingan babak pertama sehingga tidak ada pertandingan kosong-kosong.
      // Tanpa ini, tim yang lolos otomatis menunggu lawan dari pertandingan kosong yang tidak pernah terisi.
      const byes = Q - n;
      first = [];
      for (let m = 0; m < Q / 2; m++){
        if (m < byes) first.push({ t: m }, { t: n });
        else first.push({ t: byes + 2 * (m - byes) }, { t: byes + 2 * (m - byes) + 1 });
      }
    }
    const R = Math.log2(Q);
    const rounds = [];
    for (let k = 0; k < R; k++){
      rounds.push(Array.from({ length: Q >> (k + 1) }, () => ({ ev: [] })));
    }
    return {
      n, mode: usePlay ? "play" : "bye", Q, R, E, B,
      names: nm, defaults: [...(defaults || names)],
      first, pre, rounds, third: { ev: [] }
    };
  }

  // Bagi bagan jadi STAGE A (kiri) dan STAGE B (kanan). Tiap stage punya bagannya sendiri,
  // pemenang kedua stage bertemu di final yang ada di tengah. Tim A = separuh pertama daftar.
  // Pohon dan indeks pertandingan tetap sama, sehingga skor, nama dan penyimpanan ikut berjalan.
  function buildSplit(names, defaults, k){
    const n = names.length;
    const base = Math.floor(n / k), extra = n % k;
    const counts = Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0));
    let Qh = 2; while (Qh < Math.max(...counts)) Qh *= 2;
    const Q = k * Qh, R = Math.log2(Q);
    const first = [];
    let off = 0;
    counts.forEach(cnt => {
      const byes = Qh - cnt;
      for (let m = 0; m < Qh / 2; m++){
        if (m < byes) first.push({ t: off + m }, { t: n });
        else first.push({ t: off + byes + 2 * (m - byes) }, { t: off + byes + 2 * (m - byes) + 1 });
      }
      off += cnt;
    });
    const rounds = [];
    for (let kk = 0; kk < R; kk++) rounds.push(Array.from({ length: Q >> (kk + 1) }, () => ({ ev: [] })));
    return {
      n, mode: "bye", Q, R, E: 0, B: 0,
      names: [...names], defaults: [...(defaults || names)],
      first, pre: [], rounds, third: { ev: [] }, split: { counts, Qh, k }
    };
  }

  // Aturan padel: poin 0/15/30/40, deuce dan advantage, game dengan selisih 2,
  // set 6 game dengan selisih 2, tie-break 7 poin saat 6-6, best of 3.
  function setsNeeded(){ return Math.ceil((setup.sets || 3) / 2); }
  function play(ev){
    const sets = [];
    let games = { a:0, b:0 }, pts = { a:0, b:0 }, tb = false, winner = null;
    const setsWon = { a:0, b:0 };
    const timed = setup.mode === "waktu";
    let timeUp = false;
    function finishSet(w){
      sets.push({ a:games.a, b:games.b, tb: tb ? { a:pts.a, b:pts.b } : null });
      setsWon[w]++;
      games = { a:0, b:0 }; pts = { a:0, b:0 }; tb = false;
      if (!timed && setsWon[w] === setsNeeded()) winner = w;
    }
    for (const who of ev){
      if (who === "|"){ timeUp = true; break; }
      if (winner) break;
      const other = who === "a" ? "b" : "a";
      pts[who]++;
      if (tb){
        if (pts[who] >= 7 && pts[who] - pts[other] >= 2){ games[who]++; finishSet(who); }
        continue;
      }
      if (pts[who] >= 4 && pts[who] - pts[other] >= 2){
        games[who]++;
        pts = { a:0, b:0 };
        if (games[who] >= 6 && games[who] - games[other] >= 2) finishSet(who);
        else if (games.a === 6 && games.b === 6) tb = true;
      }
    }
    if (timed && timeUp){
      const ta = ev.filter(x => x === "a").length, tb2 = ev.filter(x => x === "b").length;
      winner = ta > tb2 ? "a" : tb2 > ta ? "b" : null;
    }
    return { sets, games, pts, tb, winner, setsWon };
  }

  const POINT_LABEL = ["0","15","30","40"];
  function label(me, other, tb){
    if (tb) return String(me);
    if (me >= 3 && other >= 3){
      if (me === other) return tr().deuce;
      return me > other ? tr().ad : "40";
    }
    return POINT_LABEL[Math.min(me, 3)];
  }

  function tr(){ return T[lang]; }

  function preSides(j){
    return [S.names[S.B + 2*j] ?? null, S.names[S.B + 2*j + 1] ?? null];
  }
  function preWinnerSide(j){
    const [a, b] = preSides(j);
    if (!a || !b) return null;
    return play(S.pre[j].ev).winner;
  }
  function preWinner(j){
    const s = preWinnerSide(j);
    if (!s) return null;
    const [a, b] = preSides(j);
    return s === "a" ? a : b;
  }
  function slotTeam(s){
    const e = S.first[s];
    if (e.t !== undefined) return S.names[e.t] ?? null;
    return preWinner(e.p);
  }
  function matchTeams(k, i){
    if (k === 0) return [slotTeam(2*i), slotTeam(2*i+1)];
    return [winnerTeam(k-1, 2*i), winnerTeam(k-1, 2*i+1)];
  }
  function isBye(k, i){
    if (k !== 0 || S.mode !== "bye") return false;
    const [a, b] = matchTeams(0, i);
    return !!a !== !!b;
  }
  function winnerSide(k, i){
    const [a, b] = matchTeams(k, i);
    if (k === 0 && S.mode === "bye"){
      if (!a && !b) return null;
      if (!a) return "b";
      if (!b) return "a";
      return play(S.rounds[0][i].ev).winner;
    }
    if (!a || !b) return null;
    return play(S.rounds[k][i].ev).winner;
  }
  function winnerTeam(k, i){
    const s = winnerSide(k, i);
    if (!s) return null;
    const [a, b] = matchTeams(k, i);
    return s === "a" ? a : b;
  }
  function loserTeam(k, i){
    const s = winnerSide(k, i);
    if (!s) return null;
    const [a, b] = matchTeams(k, i);
    return s === "a" ? b : a;
  }
  // Nomor tim (bukan nama) yang bertemu di tiap laga, dipakai untuk memastikan skor tetap milik tim yang memainkannya.
  function slotIdx(s){
    const e = S.first[s];
    if (e.t !== undefined) return S.names[e.t] != null ? e.t : null;
    const w = preWinnerSide(e.p);
    return w ? S.B + 2 * e.p + (w === "a" ? 0 : 1) : null;
  }
  function pairIdx(k, i){ return k === 0 ? [slotIdx(2*i), slotIdx(2*i+1)] : [sideIdx(k-1, 2*i, false), sideIdx(k-1, 2*i+1, false)]; }
  function sideIdx(k, i, loser){
    const w = winnerSide(k, i);
    return w ? pairIdx(k, i)[(w === "a") !== loser ? 0 : 1] : null;
  }
  function settleTim(){
    const check = (m, pair, key) => {
      if (!m.ev.length){ delete m.who; return; }
      if (pair[0] == null || pair[1] == null) return;
      const who = pair.join("-");
      if (m.who && m.who !== who){ m.ev = []; delete m.who; dropTimer(key); scoreNote("drop"); }
      else m.who = who;
    };
    S.rounds.forEach((r, k) => r.forEach((m, i) => check(m, pairIdx(k, i), `${k}:${i}`)));
    if (S.R >= 2) check(S.third, [sideIdx(S.R-2, 0, true), sideIdx(S.R-2, 1, true)], "third");
  }
  function whoMap(){
    const o = {};
    S.rounds.forEach((r, k) => r.forEach((m, i) => { if (m.who) o[`${k}:${i}`] = m.who; }));
    if (S.third.who) o.third = S.third.who;
    return o;
  }
  function roundName(k){
    const M = S.rounds[k].length;
    const t = tr();
    if (M === 1) return t.final;
    if (M === 2) return t.semi;
    if (M === 4) return t.quarter;
    return t.big(M * 2);
  }

  function getMatch(key){
    if (key === "third") return S.third;
    const [ks, is] = key.split(":");
    if (ks === "pre") return S.pre[+is];
    return S.rounds[+ks][+is];
  }

  function info(key){
    if (key === "third"){
      const hasThird = S.R >= 2;
      const a = hasThird ? loserTeam(S.R-2, 0) : null;
      const b = hasThird ? loserTeam(S.R-2, 1) : null;
      const p = play(S.third.ev);
      return { key, m:S.third, p, a, b, w:a && b ? p.winner : null, editable:false, bye:false, k:-1, i:0, sa:-1, sb:-1, title:tr().thirdTitle };
    }
    const [ks, is] = key.split(":");
    if (ks === "pre"){
      const j = +is;
      const [a, b] = preSides(j);
      const p = play(S.pre[j].ev);
      return { key, m:S.pre[j], p, a, b, w:preWinnerSide(j), editable:true, bye:false, k:-1, i:j,
               sa:S.B + 2*j, sb:S.B + 2*j + 1, title:tr().prelim };
    }
    const k = +ks, i = +is;
    const m = S.rounds[k][i];
    const [a, b] = matchTeams(k, i);
    const sa = k === 0 ? (S.first[2*i].t ?? -1) : -1;
    const sb = k === 0 ? (S.first[2*i+1].t ?? -1) : -1;
    return { key, m, p:play(m.ev), a, b, w:winnerSide(k, i), editable:false, bye:isBye(k, i), k, i, sa, sb, title:roundName(k) };
  }

  function safeImg(s){ return /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(s||"")) ? s : ""; }
  function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  function markLiveSetInfo(el, p){
    el.dataset.liveSetInfo = JSON.stringify({
      games: p.games,
      sets: p.sets.map(s => ({a:s.a, b:s.b}))
    });
  }

  function setsText(p){
    const parts = p.sets.map(s => `${s.a}-${s.b}`);
    if (!p.winner && !p.tb && (p.games.a || p.games.b)) parts.push(`${p.games.a}-${p.games.b}`);
    if (!p.winner && p.tb) parts.push(`${tr().tbShort} ${p.pts.a}-${p.pts.b}`);
    return parts.join(", ");
  }

  // Info pemain per tim (diisi saat Selesai dari Daftar pemain), dicocokkan dengan nama tim.
  let teamInfo = {};
  let activeCat = null;
  const CAT_NOTE = {
    junior: { id: "Kategori junior: untuk pemain muda.", en: "Junior category: for young players." },
    dewasa: { id: "Kategori dewasa: untuk pemain umum.", en: "Adult category: for general players." },
    veteran: { id: "Kategori veteran: untuk pemain senior.", en: "Veteran category: for senior players." }
  };
  // Kategori dipilih per halaman (1 sampai 5), jadi tiap halaman bisa berbeda.
  function paintCat(){
    document.querySelectorAll(".cat-legend button[data-cat]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === activeCat)));
    const note = document.getElementById("catNote");
    if (note){
      note.hidden = !activeCat;
      note.textContent = activeCat ? CAT_NOTE[activeCat][lang === "en" ? "en" : "id"] : "";
    }
  }
  function saveCat(){
    try {
      if (activeCat) localStorage.setItem(storeKey() + ":cat", activeCat);
      else localStorage.removeItem(storeKey() + ":cat");
    } catch (err) {}
  }
  function genderSvg(g){
    if (g === "L") return `<svg class="gicon" viewBox="0 0 24 24" role="img" aria-label="${tr().male}"><circle cx="10" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M14.5 9.5 21 3M15 3h6v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    if (g === "P") return `<svg class="gicon" viewBox="0 0 24 24" role="img" aria-label="${tr().female}"><circle cx="12" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 15v7M8.5 19h7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    return "";
  }
  function teamRow(o){
    const stateCls = o.win ? (o.medal ? o.medal.win : "win") : o.lose ? (o.medal && o.medal.lose !== undefined ? o.medal.lose : "lose") : "";
    const players = o.name ? teamInfo[o.name] : null;
    const cls = ["team", o.derived ? "derived" : "", players ? "pair" : "", stateCls].join(" ").replace(/\s+/g," ").trim();
    const label = o.name ?? o.nullLabel;
    const editable = o.slot >= 0 && !!o.name && !players ? 1 : 0;
    const body = players
      ? `<span class="name tm-list" data-name="1" data-editable="0" data-slot="${o.slot}" data-side="${o.side}">${players.map(p => `<span class="tp"><span class="tp-icons">${p.rank ? medalSvg(p.rank) : ""}${genderSvg(p.gender)}</span><span class="tp-name">${esc(p.name)}</span>${p.cat ? '<span class="cat-mark cat-' + esc(p.cat) + '" aria-hidden="true"></span>' : ""}</span>`).join("")}</span>`
      : `<span class="name" data-name="1" data-editable="${editable}" data-slot="${o.slot}" data-side="${o.side}">${esc(label)}</span>`;
    return `<div class="${cls}">${body}<span class="sc">${o.score}</span></div>`;
  }

  // Penanda status laga: Belum mulai, Sedang main, Selesai.
  function stBadge(state){
    if (!state) return "";
    const en = lang === "en";
    const L = { none: en ? "Not started" : "Belum mulai", live: en ? "Playing" : "Sedang main", done: en ? "Finished" : "Selesai" };
    return `<span class="st st-${state}">${L[state]}</span>`;
  }
  // Fitur 1: hitung mundur di kartu laga (Tim), diperbarui tiap detik.
  function mTimerHtml(key){ return `<div class="mi-timer" data-tkey="${key}" hidden><button class="mi-timer-btn" type="button" data-start="${key}">${tr().startTimer}</button><span class="mi-timer-val" hidden></span><button class="mi-timer-btn" type="button" data-pause="${key}" hidden></button><button class="mi-timer-btn" type="button" data-stop="${key}" hidden>${tr().stopTimer}</button></div>`; }
  function cardTimerHtml(key){ return `<span class="card-tm" data-tk="${esc(key)}" hidden></span>`; }
  function paintCardTimers(){
    const timers = loadTimers();
    document.querySelectorAll(".card-tm[data-tk]").forEach(el => {
      const t = timers[curPage + "|" + el.dataset.tk];
      if (!t){ el.hidden = true; el.textContent = ""; el.removeAttribute("data-st"); return; }
      const left = leftOf(t);
      const done = t.s === "run" && left <= 0;
      el.hidden = false;
      el.textContent = done ? tr().timeUp : fmtLeft(left);
      el.dataset.st = done ? "done" : t.s === "pause" ? "pause" : "run";
    });
  }
  function matchHtml(key, d, medal){
    const w = d.w;
    const started = d.m.ev.length > 0 && !!d.a && !!d.b;
    const scoreOf = side => (d.bye || !started) ? "–" : d.p.setsWon[side];
    const setsLine = d.bye ? tr().bye : (started ? esc(setsText(d.p)) : "");
    const derived = d.k > 0 || key === "third";
    const nullLabel = (d.k === 0 && S.mode === "bye") ? "—" : tr().waiting;
    const badge = d.bye ? "" : stBadge(d.w ? "done" : started ? "live" : "none");
    return `<div class="match-wrap">${miHtml(key)}<div class="st-row">${badge}${cardTimerHtml(key)}</div><div class="match" role="button" tabindex="0" data-match="${key}" aria-label="${tr().inputMatch} ${esc(d.a || '')} ${tr().vs} ${esc(d.b || '')}">
      ${teamRow({side:"a", slot:d.sa, name:d.a, nullLabel, derived, score:scoreOf("a"), win:w==="a", lose:!!w && w!=="a", medal})}
      ${teamRow({side:"b", slot:d.sb, name:d.b, nullLabel, derived, score:scoreOf("b"), win:w==="b", lose:!!w && w!=="b", medal})}
      <div class="sets">${setsLine}</div>
    </div>
    <div class="mi-timer" data-tkey="${key}" hidden><button class="mi-timer-btn" type="button" data-start="${key}">${tr().startTimer}</button><span class="mi-timer-val" hidden></span><button class="mi-timer-btn" type="button" data-pause="${key}" hidden></button><button class="mi-timer-btn" type="button" data-stop="${key}" hidden>${tr().stopTimer}</button></div>
    </div>`;
  }

  function cell(inner, hasIn, hasOut, idx, noBar){
    const cls = ["match-cell", hasIn ? "has-in" : "", hasOut ? "has-out" : ""].join(" ").replace(/\s+/g," ").trim();
    const bar = (hasOut && !noBar) ? `<i class="vb ${idx % 2 === 0 ? "down" : "up"}" aria-hidden="true"></i>` : "";
    return `<div class="${cls}">${inner}${bar}</div>`;
  }

  function confetti(){
    const c = ["#06D6A0","#0C4137","#ffffff","#03100e","#f2c94c"];
    let h = "";
    for (let i = 0; i < 18; i++){
      h += `<i class="confetti" style="left:${(i*37)%100}%;background:${c[i%c.length]};animation-delay:${((i*0.13)%1.2).toFixed(2)}s"></i>`;
    }
    return h;
  }

  function paintStage(){
    const t = tr();
    document.getElementById("stageLbl").textContent = t.stageLbl + " " + (stageN ? "STAGE " + "ABCD".slice(0, stageN).split("").join(" | ") : t.stageNone);
    document.getElementById("stageA").setAttribute("aria-pressed", String(stageN === 2));
    document.getElementById("stageB").setAttribute("aria-pressed", String(stageN === 4));
    document.getElementById("stageBadge").hidden = true;
  }
  function applySplit(on){
    if (setup.type === "tim" && pageHasScores()) scoreNote("wipe");
    stageN = on;
    S = build(S.names.slice(0, S.n), S.defaults, oddMode);
    paintStage();
    render();
  }
  function setStage(v){ applySplit(Number(v) || 0); }
  let thirdOn = false;
  function paintThird(){
    const b = document.getElementById("thirdBtn");
    if (b) { b.setAttribute("aria-pressed", String(thirdOn)); b.textContent = thirdOn ? tr().thirdOff : tr().thirdOn; }
  }
  function roundCol(k, from, to, mirror){
    let cells = "";
    for (let i = from; i < to; i++){
      const key = `${k}:${i}`;
      cells += cell(matchHtml(key, info(key), null), k > 0, k < S.R-1, i, to - from === 1);
    }
    return `<div class="round${mirror ? " mirror" : ""}"><div class="round-title">${roundName(k)}</div><div class="slot-col">${cells}</div></div>`;
  }
  function splitCols(t){
    const left = [], right = [];
    for (let k = 0; k < S.R-1; k++){
      const M = S.rounds[k].length, h = M / 2;
      left.push(roundCol(k, 0, h, false));
      right.unshift(roundCol(k, h, M, true));
    }
    const fk = S.R-1;
    const finalCell = cell(matchHtml(`${fk}:0`, info(`${fk}:0`), { win:"medal-gold", lose:"medal-silver" }), S.R > 1, false, 0);
    const champ = winnerTeam(fk, 0);
    const champCard = `<div class="champion${champ ? " celebrate" : ""}" role="status">${champ ? confetti() : ""}
          <div class="label">${t.champTitle}</div>
          <div class="winner">${champ ? esc(champ) : t.none}</div></div>`;
    const mid = `<div class="round split-mid"><div class="round-title">${roundName(fk)}</div><div class="slot-col split-slot">${finalCell}<div class="split-champ">${champCard}</div></div></div>`;
    return `<div class="split-wrap"><div class="split-tags"><span class="stage-badge">STAGE A</span><span class="stage-badge">STAGE B</span></div><div class="split-row">${left.join("")}${mid}${right.join("")}</div></div>`;
  }
  function renderPlayerList(){
    const t = tr();
    const row = i => { const sl = roster.slots.find(x => x.name === S.names[i]); return `<div class="pl-row"><span class="pl-no">${i+1}</span><span class="pl-name">${esc(S.names[i] ?? "")}</span><span class="pl-ic">${sl ? genderSvg(sl.gender) + medalSvg(sl.rank) : ""}</span></div>`; };
    let h;
    if (S.split){
      let start = 0;
      const colsHtml = S.split.counts.map((c, si) => {
        const html = `<div class="pl-col"><h3 class="pl-head">STAGE ${"ABCD"[si]}</h3>${Array.from({ length: c }, (_, i) => row(start + i)).join("")}</div>`;
        start += c;
        return html;
      }).join("");
      h = `<div class="pl-grid">${colsHtml}</div>`;
    } else {
      h = `<div class="pl-col pl-solo"><h3 class="pl-head">${esc(t.viewList)}</h3>${Array.from({ length: S.n }, (_, i) => row(i)).join("")}</div>`;
    }
    document.getElementById("playerList").innerHTML = h;
  }
  // Tampilan semua tipe selain Tim: jadwal per ronde + klasemen.
  const AM_CFG = {
    americano: { team:false, target:24 }, mexicano: { team:false, target:24 }, mixicano: { team:false, target:24 },
    king: { team:false, target:7 }, rr: { team:true, target:24 }, teamam: { team:true, target:24 }, teammex: { team:true, target:24 }
  };
  function amStore(){ try { return JSON.parse(localStorage.getItem("padelAmericano") || "{}"); } catch (e) { return {}; } }
  function amSave(o){ try { localStorage.setItem("padelAmericano", JSON.stringify(o)); } catch (e) {} }
  let amFinNames = [];
  // Americano, Mexicano, Mixicano, King, dan tipe Team memakai pemain satu per satu, juga saat daftar bermode Ganda
  // (slot 1-2 satu pasangan, 3-4 pasangan berikutnya). Round Robin memakai tim dari bagan apa adanya.
  function amPerPlayer(){ return setup.type !== "tim" && setup.type !== "rr" && roster.mode === "ganda" && !roster.keepPairs; }
  function amCounts(){ return S.split ? S.split.counts.map(c => c * (amPerPlayer() ? 2 : 1)) : []; }
  function amCount(){ return amPerPlayer() ? roster.slots.length : S.n; }
  function amUnitName(i){ return amPerPlayer() ? ((roster.slots[i] && roster.slots[i].name) || "").trim() : S.names[i]; }
  function amName(i){ if (amStg === 5) return amFinNames[i] || "?"; return amUnitName(amOff + i) || (lang === "en" ? "Player " : "Pemain ") + (i + 1); }
  function amTeamName(arr){ return arr.map(amName).join(" / "); }
  // Nama pemain dengan ikon rank dan gender (hanya jika daftar dalam mode Solo, sehingga indeks pemain cocok).
  function amTeamHtml(arr){
    // Ikon rank dan gender diambil dari daftar pemain: 1 pemain per tim (solo) atau 2 pemain per tim (ganda).
    const per = amPerPlayer() ? 1 : roster.mode === "ganda" ? 2 : roster.mode === "solo" ? 1 : 0;
    const withIcons = per > 0 && amStg !== 5;
    return arr.map(i => {
      let icons = "";
      if (withIcons) for (let k = 0; k < per; k++){
        const sl = roster.slots[(amOff + i) * per + k] || {};
        icons += `${sl.rank ? medalSvg(sl.rank) : ""}${genderSvg(sl.gender) || ""}`;
      }
      return `${icons ? `<span class="tp-icons">${icons}</span>` : ""}${esc(amName(i))}`;
    }).join(" / ");
  }
  function amShuffle(n){
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Metode circle: P genap, mengembalikan ronde-ronde berisi pasangan [a,b] (indeks).
  function amCircle(P){
    const out = [];
    for (let r = 0; r < P - 1; r++){
      const rest = Array.from({ length: P - 1 }, (_, i) => i + 1);
      const arr = [0, ...rest.map((_, i) => rest[(i + r) % (P - 1)])];
      const pr = [];
      for (let i = 0; i < P / 2; i++) pr.push([arr[i], arr[P - 1 - i]]);
      out.push(pr);
    }
    return out;
  }
  function amGen(type, n, st, rank, gender){
    const rounds = [];
    const score = (r, m) => st[`${amPg()}|${r}|${m}`] || [null, null];
    // Ronde yang sudah berisi skor memakai susunan saat dimainkan, walau skor ronde sebelumnya dikoreksi.
    const kept = [];
    const lineUp = (r, matches) => {
      const old = st[`${amPg()}|${r}|pair`];
      const fits = Array.isArray(old) && old.length === matches.length && old.flat(2).every(i => Number.isInteger(i) && i >= 0 && i < n);
      if (!fits || !matches.some((_, m) => amHasScore(st, r, m)) || JSON.stringify(old) === JSON.stringify(matches)) return matches;
      kept.push(r);
      return old;
    };
    const complete = rd => rd.matches.every((_, m) => amDoneAt(rd.r, m, st, type === "king" || !!rd.ko));
    const tallyP = () => {
      const tl = Array.from({ length: n }, () => ({ pts: 0, played: 0 }));
      rounds.forEach(rd => rd.matches.forEach((mt, m) => {
        const s = score(rd.r, m);
        if (!amDoneAt(rd.r, m, st, type === "king")) return;
        if (s[0] !== null) for (const i of mt[0]) { tl[i].pts += s[0]; tl[i].played++; }
        if (s[1] !== null) for (const i of mt[1]) { tl[i].pts += s[1]; tl[i].played++; }
      }));
      return tl;
    };
    const byRank = (ids, tl) => [...ids].sort((x, y) => tl[y].pts - tl[x].pts || rank[x] - rank[y]);
    const teams = type === "rr" ? Array.from({ length: n }, (_, i) => [i])
      : Array.from({ length: n / 2 }, (_, t) => [2 * t, 2 * t + 1]);
    const T = teams.length, P = T % 2 ? T + 1 : T;
    const teamSort = (list, tl0) => {
      const w = new Map(list.map(t => [t.join(","), { wins: 0, diff: 0, pf: 0, beat: {} }]));
      rounds.forEach(rd => rd.matches.forEach((mt, m) => {
        if (rd.ko) return;
        const s = score(rd.r, m);
        if (!amDoneAt(rd.r, m, st, false)) return;
        const A = w.get(mt[0].join(",")), B = w.get(mt[1].join(","));
        if (!A || !B) return;
        A.diff += s[0] - s[1]; B.diff += s[1] - s[0]; A.pf += s[0]; B.pf += s[1];
        if (s[0] > s[1]){ A.wins++; A.beat[mt[1].join(",")] = 1; } else if (s[1] > s[0]){ B.wins++; B.beat[mt[0].join(",")] = 1; }
      }));
      // Menang, lalu pertemuan langsung (hanya jika tepat dua tim sama kuat), lalu selisih, lalu poin terbanyak.
      const same = {};
      w.forEach(v => { same[v.wins] = (same[v.wins] || 0) + 1; });
      return [...list].sort((x, y) => {
        const kx = x.join(","), ky = y.join(","), a = w.get(kx), b = w.get(ky);
        const h2h = a.wins === b.wins && same[a.wins] === 2 ? (b.beat[kx] ? 1 : 0) - (a.beat[ky] ? 1 : 0) : 0;
        return (amIndOn() ? b.pf - a.pf : 0) || b.wins - a.wins || h2h || b.diff - a.diff || b.pf - a.pf || rank[x[0]] - rank[y[0]];
      });
    };
    const kingR = [6, 10, 15, 20].includes(st[`${amPg()}|kingR`]) ? st[`${amPg()}|kingR`] : 6;
    const R = type === "king" ? kingR : (type === "americano" || type === "mexicano" || type === "mixicano") ? n - 1 : (type === "rr" && setup.rrRounds > 0) ? Math.min(P - 1, setup.rrRounds) : P - 1;
    let lock = false;
    for (let r = 0; r < R; r++){
      if (r > 0 && !complete(rounds[r - 1])) { lock = true; break; }
      const tl = tallyP();
      const matches = []; let rest = null;
      const all = Array.from({ length: n }, (_, i) => i);
      if (type === "americano"){
        // Mode ganda: ronde 1 mengikuti pasangan di daftar (slot 1-2 lawan 3-4, dst.). Nomor pemain dipetakan ulang,
        // bukan rondenya yang diganti, supaya tiap pemain tetap berpasangan dengan semua pemain lain tepat sekali.
        const circle = amCircle(n);
        let pr = circle[r];
        if (roster.mode === "ganda"){
          const map = []; circle[0].forEach(([a, b], k) => { map[a] = 2 * k; map[b] = 2 * k + 1; });
          pr = pr.map(([a, b]) => [map[a], map[b]]);
        }
        for (let j = 0; j < pr.length; j += 2){ if (j + 1 < pr.length) matches.push([pr[j], pr[j + 1]]); else rest = pr[j]; }
      } else if (type === "rr" || type === "teamam"){
        for (const [a, b] of amCircle(P)[r]){
          if (a < T && b < T) matches.push([teams[a], teams[b]]);
          else { const t = a < T ? teams[a] : (b < T ? teams[b] : null); if (t) rest = t; }
        }
      } else if (type === "teammex"){
        const L = r === 0 ? [...teams].sort((x, y) => rank[x[0]] - rank[y[0]]) : teamSort(teams);
        for (let j = 0; j < L.length; j += 2){ if (j + 1 < L.length) matches.push([L[j], L[j + 1]]); else rest = L[j]; }
      } else if (type === "mexicano"){
        const ranked = byRank(all, tl);
        for (let k = 0; k + 3 < n; k += 4){ const [x, y, z, w] = ranked.slice(k, k + 4); matches.push([[x, w], [y, z]]); }
      } else if (type === "mixicano"){
        const men = byRank(all.filter(i => gender[i] === "L"), tl), women = byRank(all.filter(i => gender[i] === "P"), tl);
        const tm = men.map((m, i) => [m, women[i]]).sort((x, y) => (tl[y[0]].pts + tl[y[1]].pts) - (tl[x[0]].pts + tl[x[1]].pts) || rank[x[0]] - rank[y[0]]);
        for (let j = 0; j + 1 < tm.length; j += 2) matches.push([tm[j], tm[j + 1]]);
      } else if (type === "king"){
        const K = n / 4;
        if (r === 0){
          const ranked = byRank(all, tl);
          for (let k = 0; k < K; k++){ const p = ranked.slice(4 * k, 4 * k + 4); matches.push([[p[0], p[1]], [p[2], p[3]]]); }
        } else {
          const prev = rounds[r - 1], W = [], L = [];
          prev.matches.forEach((mt, k) => { const s = score(prev.r, k); const a = s[0] >= s[1]; W[k] = a ? mt[0] : mt[1]; L[k] = a ? mt[1] : mt[0]; });
          for (let k = 0; k < K; k++){ matches.push([k === 0 ? W[0] : L[k - 1], k === K - 1 ? L[K - 1] : W[k + 1]]); }
        }
      }
      const played = lineUp(r, matches);
      if (rest && played !== matches){ const on = new Set(played.flat(2)); rest = (teams.find(t => !t.some(i => on.has(i)))) || rest; }
      rounds.push({ r, matches: played, rest });
    }
    // Fase gugur untuk tipe tim: empat teratas dari klasemen fase grup (semifinal, lalu final dan juara 3).
    const teamType = type === "rr" || type === "teamam" || type === "teammex";
    if (teamType && !lock && T >= 4 && rounds.length === R && complete(rounds[R - 1])){
      const pushKo = (matches, label) => rounds.push({ r: rounds.length, matches, rest: null, ko: label });
      const top = teamSort(teams);
      if (rounds.length === R){ pushKo(lineUp(R, [[top[0], top[3]], [top[1], top[2]]]), "Semifinal"); }
      const semiR = R;
      if (rounds[semiR] && complete(rounds[semiR])){
        const W = [], L = [];
        rounds[semiR].matches.forEach((mt, k) => { const sc = score(semiR, k); const a = sc[0] >= sc[1]; W[k] = a ? mt[0] : mt[1]; L[k] = a ? mt[1] : mt[0]; });
        pushKo([[W[0], W[1]], [L[0], L[1]]], "Final");
      }
    }
    return { rounds, lock, score, tallyP, teamSort, teams, T, kept };
  }
  function amHasScore(st, r, m){ const s = st[`${amPg()}|${r}|${m}`]; return Array.isArray(s) && (s[0] !== null || s[1] !== null); }
  function amDropScore(st, r, m){
    const k = `${amPg()}|${r}|${m}`;
    [k, k + "|ev", k + "|end", k + "|who"].forEach(x => { delete st[x]; });
    dropTimer(`am:${amStg}:${r}:${m}`);
  }
  // Setelah skor berubah: simpan susunan ronde yang sudah berisi skor, dan kosongkan skor babak gugur
  // yang pesertanya sudah berganti. Mengembalikan true jika data berubah.
  function amSettle(st, g){
    let changed = false;
    g.rounds.forEach(rd => {
      const key = `${amPg()}|${rd.r}|pair`, any = rd.matches.some((_, m) => amHasScore(st, rd.r, m));
      if (!any){ if (key in st){ delete st[key]; delete st[key + "Note"]; changed = true; } return; }
      const now = JSON.stringify(rd.matches), old = st[key] && JSON.stringify(st[key]);
      if (rd.ko === "Final" && old && old !== now){
        const was = JSON.parse(old);
        rd.matches.forEach((mt, m) => {
          if (amHasScore(st, rd.r, m) && JSON.stringify(mt) !== JSON.stringify(was[m])){ amDropScore(st, rd.r, m); scoreNote("drop"); }
        });
      }
      if (old !== now){ st[key] = rd.matches; changed = true; }
      if (g.kept.includes(rd.r) && !st[key + "Note"]){ st[key + "Note"] = 1; changed = true; scoreNote("kept"); }
    });
    return changed;
  }
  function dropTimer(key){ const tm = loadTimers(), k = curPage + "|" + key; if (k in tm){ delete tm[k]; saveTimers(tm); } }
  // Pemberitahuan singkat saat perubahan memengaruhi skor lain.
  function scoreNote(kind){
    const en = lang === "en";
    const msg = kind === "kept" ? (en ? "Rounds that already have scores keep their line-up." : "Ronde yang sudah ada skornya tetap memakai susunan semula.")
      : kind === "drop" ? (en ? "A later match was cleared because its teams changed. Press Undo to restore." : "Skor babak berikutnya dikosongkan karena pesertanya berganti. Tekan Batal untuk mengembalikan.")
      : (en ? "Scores on this page were cleared because the line-up changed. Press Undo to restore." : "Skor di halaman ini dikosongkan karena susunan berubah. Tekan Batal untuk mengembalikan.");
    setTimeout(() => showRemindToast(msg), 0);
  }
  function pageHasScores(){
    const st = amSlice();
    return [...S.rounds.flat(), ...S.pre, S.third].some(m => m.ev.length)
      || Object.keys(st).some(k => /\|\d+\|\d+$/.test(k) && Array.isArray(st[k]) && st[k].some(v => v !== null));
  }
  let amTeams = {}, amCur = null;
  // Stage Americano: amStg = 0 (tanpa stage) atau nomor stage 1..4; amOff = indeks pemain pertama stage itu.
  let amStg = 0, amOff = 0;
  // Skor disimpan per tipe dan aturan skor, supaya skor satu tipe tidak muncul di tipe lain.
  function amSig(){
    const fmt = amTimed() ? "t" : rrA() ? "s" + (setup.sets || 1) : "p" + amTarget();
    return setup.type + ":" + fmt + (setup.type === "rr" ? ":r" + (setup.rrRounds || 0) : "");
  }
  function amPg(){ return curPage + (amStg ? "s" + amStg : "") + "@" + amSig(); }
  function amTimed(){ return setup.type !== "tim" && setup.mode === "waktu"; }
  // Laga yang harus punya pemenang: fase gugur, final gabungan, dan King of the Court.
  const amKo = {};
  function amNeedWin(r){ return setup.type === "king" || amStg === 5 || !!amKo[`${amStg}|${r}`]; }
  function amDoneAt(r, m, st, need){
    const k = `${amPg()}|${r}|${m}`, s = st[k];
    if (!s || s[0] === null || s[1] === null) return false;
    if (need && s[0] === s[1]) return false;
    if (amTimed()) return !!st[k + "|end"];
    return amSumMode() ? s[0] + s[1] >= amTarget() : Math.max(s[0], s[1]) >= amTarget();
  }
  // Data versi lama memakai kunci tanpa tipe: pindahkan sekali ke tipe yang sedang dipakai.
  function amMigrate(){
    const st = amStore(), old = Object.keys(st).filter(k => /^\d(s\d)?\|/.test(k));
    if (!old.length) return;
    const scored = new Set();
    old.forEach(k => {
      const cutAt = k.indexOf("|"), pg = k.slice(0, cutAt);
      if (Array.isArray(st[k]) && !k.endsWith("|order") && st[k].some(v => v !== null)) scored.add(pg[0]);
      st[pg + "@" + (setup.type === "tim" ? "lama" : amSig()) + k.slice(cutAt)] = st[k];
      delete st[k];
    });
    amSave(st);
    if (setup.type === "tim" || setup.type === "rr") return;
    // Turnamen lama yang sudah berjalan memakai pasangan sebagai satu pemain: biarkan sampai daftar pemain disimpan ulang.
    scored.forEach(pg => {
      const key = pg === "0" ? "padelState" : "padelState:" + (Number(pg) + 1);
      try { const d = JSON.parse(localStorage.getItem(key)); if (d && d.roster && d.roster.mode === "ganda"){ d.roster.keepPairs = true; localStorage.setItem(key, JSON.stringify(d)); } } catch (e) {}
    });
  }
  function amClearPage(){
    const st = amStore(), re = new RegExp("^" + curPage + "(s\\d)?[@|]");
    Object.keys(st).forEach(k => { if (re.test(k)) delete st[k]; });
    amSave(st);
    const tm = loadTimers();
    Object.keys(tm).forEach(k => { if (k.startsWith(curPage + "|")) delete tm[k]; });
    saveTimers(tm);
  }
  function amSetStage(stg){
    amStg = stg || 0;
    amOff = 0;
    if (S.split && amStg > 0) amOff = amCounts().slice(0, amStg - 1).reduce((a, b) => a + b, 0);
  }
  // Mexicano dan Round Robin memakai format set (1 game / best of 3 / best of 5) saat jumlah poin tetap.
  // Round Robin dan Mixicano tidak memakai timer.
  function amNoTimer(type){ const t = type || setup.type; return t === "mixicano" || (t === "rr" && setup.rrTimer !== true); }
  // Round Robin memakai Opsi B: batas poin per laga (16/21/24/32), klasemen dari poin menang dan selisih.
  function amRR(type){ return (type || setup.type) === "rr"; }
  // Round Robin Opsi A: skor per laga berupa set/game seperti padel (memakai mesin play()).
  function rrA(){ return amRR() && setup.rrScoring === "A" && setup.mode !== "waktu"; }
  function rrEvKey(r, m){ return `${amPg()}|${r}|${m}|ev`; }
  function amIsSets(type){ return false; }
  // Mixicano: total poin gabungan kedua tim per ronde = target; poin tim dibagi ke tiap pemain.
  // Total poin: laga selesai saat jumlah poin kedua tim mencapai batas (16/21/24/32); pemenang = skor lebih tinggi.
  // Contoh batas 24: 16-8 tim 1 menang, 11-13 tim 2 menang. Berlaku untuk semua tipe berbasis poin (bukan set/game).
  function amSumMode(type){
    const t = type || setup.type;
    if (setup.mode === "waktu") return false;
    if (t === "mixicano") return true;
    if (!t || t === "tim" || !AM_CFG[t]) return false;
    if (t === "rr" && setup.rrScoring === "A") return false;
    if (amIsSets(t) && setup.mode === "poin" && setup.sets) return false;
    return t !== "king" || !!setup.matchPts;
  }

  // Batas maksimum satu sisi: untuk Mixicano, sisi lain ikut mengurangi (total tidak boleh melebihi target).
  // need: laga wajib punya pemenang. Saat seri (misalnya 12-12 dari batas 24), satu poin penentu boleh ditambahkan.
  function amMaxFor(side, cur, need){
    if (amTimed()) return 999;
    const t = amTarget(), other = cur[1 - side] ?? 0;
    if (!amSumMode()) return t;
    if (need && t % 2 === 0){
      if (other === t / 2) return t / 2 + 1;
      if (other === t / 2 + 1 && (cur[side] ?? 0) >= t / 2) return t / 2;
    }
    return Math.max(0, t - other);
  }
  function amSetsMode(){ return amIsSets() && setup.mode === "poin" && !!setup.sets; }
  function amNeed(){ return Math.ceil((setup.sets || 1) / 2); }
  // Peringkat total poin individu (tipe tim, batas poin per laga): urut dari total poin yang dikumpulkan.
  // Bawaan: kemenangan dulu, lalu selisih poin. Total poin hanya jika dipilih (setup.indPts).
  function amIndOn(){ return setup.indPts === true && !!(AM_CFG[setup.type] && AM_CFG[setup.type].team && setup.mode === "poin" && amSumMode()); }
  function amTarget(){
    if (amSetsMode() || rrA()) return amNeed();
    return (setup.type !== "tim" && setup.matchPts) || AM_CFG[setup.type].target;
  }
  function amFormat(type){
    const en = lang === "en", c = AM_CFG[type];
    const name = (TYPES.find(t => t.id === type) || {}).label || type;
    if (amSetsMode() || rrA()) return `${name} · ${setsLabel(setup.sets)}`;
    if (amTimed()) return `${name} · ${setup.minutes} ${en ? "minutes" : "menit"}`;
    return `${name} · ${amTarget()} ${en ? "points per match" : "poin per laga"}`;
  }
  function tournamentHtml(){
    amTeams = {};
    if (!S.split){ amSetStage(0); return amBlock(amCount()); }
    // Susunan: A kiri atas, B kanan atas, C kiri bawah, D kanan bawah. Klasemen semua stage di bawah.
    const asides = [];
    const stages = amCounts().map((c, si) => {
      amSetStage(si + 1);
      const blk = amBlock(c).replace(/<aside class="am-side">[\s\S]*?<\/aside>/g, m => { asides.push(m); return ""; });
      return `<section class="am-stage"><h2 class="stage-badge">STAGE ${"ABCD"[si]}</h2>${blk}</section>`;
    });
    amSetStage(0);
    const en = lang === "en";
    const sepH = '<div class="am-sep-h" aria-hidden="true"></div>';
    const sepV = '<div class="am-sep-v" aria-hidden="true"></div>';
    const grid = stages.length === 4 ? [stages[0], stages[1], sepH, stages[2], stages[3]].join("") : stages.join("");
    let html = `<div class="am-stages">${grid}${stages.length === 4 ? sepV : ""}</div>`;
    html += `<section class="am-standings-all"><h2 class="stage-badge">${en ? "Standings" : "Klasemen"}</h2><div class="am-stand-grid">${asides.join("")}</div></section>`;
    if (S.split.counts.length === 4 || S.split.counts.length === 2) html += amFinalHtml();
    return html;
  }
  // Urutan klasemen satu stage (sama dengan klasemen di bagan stage): dipakai untuk memilih yang lolos.
  function amRanking(stg){
    amSetStage(stg);
    const type = setup.type, n = amCounts()[stg - 1];
    if (n < 4) return [];
    const st = amStore(), ordKey = `${amPg()}|order`;
    const rank = []; (Array.isArray(st[ordKey]) ? st[ordKey] : amShuffle(n)).forEach((p, k) => { rank[p] = k; });
    const gender = Array.from({ length: n }, (_, i) => (roster.slots[amOff + i] && roster.slots[amOff + i].gender) || "");
    if (amBlocked(type, n, gender)) return [];
    const g = amGen(type, n, st, rank, gender);
    if (AM_CFG[type].team) return g.teamSort(g.teams);
    const tl = g.tallyP();
    return Array.from({ length: n }, (_, i) => i).sort((a, b) => tl[b].pts - tl[a].pts || rank[a] - rank[b]).map(i => [i]);
  }
  // Zoom khusus kotak final gabungan (50% sampai 200%), terpisah dari zoom seluruh bagan. Pilihannya diingat di browser ini.
  function finalZoom(){
    if (finalZoom.v == null){
      let v = 1;
      try { v = Number(localStorage.getItem("padelFinalZoom")) || 1; } catch (e) {}
      finalZoom.v = Math.min(2, Math.max(0.5, v));
    }
    return finalZoom.v;
  }
  function finalZoomHtml(){
    const en = lang === "en", z = finalZoom(), pct = Math.round(z * 100) + "%";
    const back = en ? "Reset zoom to 100%" : "Kembalikan zoom ke 100%", out = en ? "Zoom out" : "Perkecil", inn = en ? "Zoom in" : "Perbesar";
    return `<div class="final-zoom" role="group" aria-label="${en ? "Combined final zoom" : "Zoom final gabungan"}"><button class="zoom-btn" type="button" data-fzoom="-1" aria-label="${out}" title="${out}"${z <= 0.5 ? " disabled" : ""}>−</button><button class="zoom-btn zoom-reset" type="button" data-fzoom="0" aria-label="${pct}. ${back}" title="${back}">${pct}</button><button class="zoom-btn" type="button" data-fzoom="1" aria-label="${inn}" title="${inn}"${z >= 2 ? " disabled" : ""}>+</button><button class="zoom-btn zoom-reset" type="button" data-fopen>${en ? "Open in new tab" : "Buka di tab baru"}</button></div>`;
  }
  // Bagan final gabungan: 2 teratas dari tiap stage (8 peserta), silang: A1-B2, B1-A2, C1-D2, D1-C2.
  function amFinalHtml(){
    const en = lang === "en";
    const two = S.split.counts.length === 2;
    let qual = (two ? [1, 2] : [1, 2, 3, 4]).map(s => amRanking(s).slice(0, 2));
    // Setelah final gabungan dimulai, pesertanya tetap walau skor stage dikoreksi.
    amSetStage(5);
    const fst = amStore(), qKey = `${amPg()}|quals`, FM = two ? [[0,0],[0,1],[1,0]] : [[0,0],[0,1],[0,2],[0,3],[1,0],[1,1],[2,0]];
    const begun = () => FM.some(([r, m]) => amHasScore(fst, r, m));
    let fdirty = false;
    if (begun()){
      const old = fst[qKey];
      if (Array.isArray(old) && old.length !== qual.length){ FM.concat([[0,2],[0,3],[1,1],[2,0]]).forEach(([r, m]) => amDropScore(fst, r, m)); delete fst[qKey]; fdirty = true; scoreNote("wipe"); }
      else if (Array.isArray(old)){
        if (JSON.stringify(old) !== JSON.stringify(qual)){ qual = old; if (!fst[qKey + "Note"]){ fst[qKey + "Note"] = 1; fdirty = true; scoreNote("kept"); } }
      } else { fst[qKey] = qual; fdirty = true; }
    } else if (qKey in fst){ delete fst[qKey]; delete fst[qKey + "Note"]; fdirty = true; }
    amFinNames = [];
    qual.forEach((list, s) => { amSetStage(s + 1); for (let k = 0; k < 2; k++) amFinNames.push(list[k] ? amTeamName(list[k]) : "?"); });
    amSetStage(5);
    const at = (si, k) => si * 2 + k;
    // Tanpa perempat final: juara tiap stage bertemu di semifinal kiri (A lawan B) dan kanan (C lawan D).
    // 8 tim (2 teratas tiap stage). Kiri: 2 semifinal (A lawan B). Kanan: 2 semifinal (C lawan D).
    const SFL = [[at(0,0), at(1,1)], [at(1,0), at(0,1)]];
    const SFR = [[at(2,0), at(3,1)], [at(3,0), at(2,1)]];
    const scoreOf = (r, m) => amStore()[`${amPg()}|${r}|${m}`] || [null, null];
    const winOf = (r, m) => {
      const t = amTeams[`5|${r}|${m}`]; if (!t) return null;
      const sc = scoreOf(r, m);
      if (sc[0] === null || sc[1] === null || !amDoneAt(r, m, amStore(), true)) return null;
      return sc[0] > sc[1] ? t[0][0] : t[1][0];
    };
    const wrap = pair => (pair[0] != null && pair[1] != null ? [[pair[0]], [pair[1]]] : null);
    if (two){
      // 2 stage: 2 teratas tiap stage (4 peserta). Semifinal silang A1-B2 dan B1-A2, lalu final.
      [SFL[0], SFL[1]].forEach((pair, m) => { amTeams[`5|0|${m}`] = wrap(pair); });
    } else {
      [...SFL, ...SFR].forEach((pair, m) => { amTeams[`5|0|${m}`] = wrap(pair); });
    }
    // Skor babak berikutnya hanya berlaku untuk peserta yang memainkannya.
    const settle = (r, m) => {
      const pair = amTeams[`5|${r}|${m}`], wk = `${amPg()}|${r}|${m}|who`;
      if (!amHasScore(fst, r, m)){ if (wk in fst){ delete fst[wk]; fdirty = true; } }
      else if (pair){
        const who = pair.join("-");
        if (fst[wk] && fst[wk] !== who){ amDropScore(fst, r, m); fdirty = true; scoreNote("drop"); }
        else if (!fst[wk]){ fst[wk] = who; fdirty = true; }
      }
      if (fdirty){ amSave(fst); fdirty = false; }
    };
    if (fdirty){ amSave(fst); fdirty = false; }
    // Pemenang semifinal tiap sisi naik ke final sisi, lalu dua final sisi bertemu di tengah.
    const FL = [winOf(0, 0), winOf(0, 1)], FR = [winOf(0, 2), winOf(0, 3)];
    if (!two){ amTeams[`5|1|0`] = wrap(FL); amTeams[`5|1|1`] = wrap(FR); settle(1, 0); settle(1, 1); }
    const FI = two ? [winOf(0, 0), winOf(0, 1)] : [winOf(1, 0), winOf(1, 1)];
    amTeams[two ? `5|1|0` : `5|2|0`] = wrap(FI);
    settle(two ? 1 : 2, 0);
    const card = (r, m, pair) => {
      const ready = !!(pair && pair[0] != null && pair[1] != null), sc = ready ? scoreOf(r, m) : [null, null];
      const nm = i => (i == null ? (en ? "Waiting" : "Menunggu") : `<span class="q-tag qt-${"ABCD"[Math.floor(i / 2)]}">${"ABCD"[Math.floor(i / 2)]}${i % 2 + 1}</span>${esc(amFinNames[i])}`);
      const a = pair ? pair[0] : null, b = pair ? pair[1] : null;
      const key = `am:5:${r}:${m}`;
      const ftimer = (amCardTimer() && ready) ? `<div class="mi-timer" data-tkey="${key}" hidden><button class="mi-timer-btn" type="button" data-start="${key}">${tr().startTimer}</button><span class="mi-timer-val" hidden></span><button class="mi-timer-btn" type="button" data-pause="${key}" hidden></button><button class="mi-timer-btn" type="button" data-stop="${key}" hidden>${tr().stopTimer}</button></div>` : "";
      return `<div class="match-wrap">${miHtml(key)}${ftimer}<div class="match" role="button" tabindex="0" data-mst="${ready && winOf(r, m) != null ? "done" : "none"}"${ready ? ` data-amopen="${r}|${m}|5"` : ""}><div class="team"><span class="name"${ready ? ` data-amteam="${r}|${m}|0|5" role="button" tabindex="0"` : ""}>${nm(a)}</span><span class="sc">${esc(sc[0] ?? "–")}</span></div><div class="team"><span class="name"${ready ? ` data-amteam="${r}|${m}|1|5" role="button" tabindex="0"` : ""}>${nm(b)}</span><span class="sc">${esc(sc[1] ?? "–")}</span></div></div></div>`;
    };
    const col = (title, cells, mirror) => `<div class="round${mirror ? " mirror" : ""}"><div class="round-title">${title}</div><div class="slot-col">${cells}</div></div>`;
    const champ = two ? winOf(1, 0) : winOf(2, 0);
    const champBox = `<div class="champion${champ != null ? " celebrate" : ""}"><div class="label">${en ? "Champion" : "Juara"}</div><div class="winner">${champ != null ? esc(amFinNames[champ]) : (en ? "Not yet" : "Belum ada")}</div></div>`;
    const html = `<section class="am-stage am-final"><button class="am-expand-btn" type="button" aria-expanded="false" aria-label="${en ? 'Expand' : 'Perluas'}" title="${en ? 'Expand' : 'Perluas'}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><h2 class="stage-badge">${lang === "en" ? "Combined final" : "Final gabungan"}</h2>${finalZoomHtml()}<div class="am-final-row${two ? ' am-final-two' : ''}" style="zoom:${finalZoom()}">`
      + (two
        ? col(en ? "Semifinal 1" : "Semifinal 1", cell(card(0, 0, SFL[0]), false, true, 0, true))
          + col("Final", cell(card(1, 0, FI), true, false, 0, true).replace("match-cell has-in", "match-cell has-in both-in"))
          + col(en ? "Semifinal 2" : "Semifinal 2", cell(card(0, 1, SFL[1]), false, true, 1, true), true)
        : col(en ? "Semifinal left" : "Semifinal kiri", cell(card(0, 0, SFL[0]), false, true, 0) + cell(card(0, 1, SFL[1]), false, true, 1))
      + col(en ? "Final left" : "Final kiri", cell(card(1, 0, FL), true, true, 0, true))
      + col("Final", cell(card(2, 0, FI), true, false, 0, true).replace("match-cell has-in", "match-cell has-in both-in"))
      + col(en ? "Final right" : "Final kanan", cell(card(1, 1, FR), true, true, 1, true), true)
      + col(en ? "Semifinal right" : "Semifinal kanan", cell(card(0, 2, SFR[0]), false, true, 2) + cell(card(0, 3, SFR[1]), false, true, 3), true))
      + `</div><div class="am-final-champ" style="zoom:${finalZoom()}">${champBox}</div></section>`;
    amSetStage(0);
    return html;
  }
  // Alasan jadwal belum bisa dibuat untuk n pemain (kosong = bisa). Dipakai jadwal dan peserta final gabungan.
  function amBlocked(type, n, gender){
    const en = lang === "en";
    if (n < 4) return en ? "Add at least 4 players to start." : "Tambahkan minimal 4 pemain untuk memulai.";
    if ((type === "americano" || type === "rr" || type === "teamam" || type === "teammex") && n % 2) return en ? "This type needs an even number of players." : "Tipe ini butuh jumlah pemain genap.";
    if ((type === "mexicano" || type === "king" || type === "mixicano") && n % 4) return en ? "This type needs a multiple of 4 players (4, 8, 12 ...)." : "Tipe ini butuh kelipatan 4 pemain (4, 8, 12 ...).";
    if (type === "mixicano"){
      const men = gender.filter(g => g === "L").length, women = gender.filter(g => g === "P").length;
      if (!mixStatus().ok || men !== women || men + women !== n) return S.split
        ? (en ? "Mixicano needs the same number of men and women in every stage. Set the genders or the order in the player list." : "Mixicano butuh jumlah laki-laki dan perempuan yang sama di tiap stage. Atur jenis kelamin atau urutan di daftar pemain.")
        : (en ? "Mixicano needs the same number of men and women. Set the genders in the player list." : "Mixicano butuh jumlah laki-laki dan perempuan yang sama. Atur jenis kelamin di daftar pemain.");
    }
    return "";
  }
  function amBlock(n){
    const en = lang === "en", type = setup.type, cfg = AM_CFG[type];
    let st = amStore(), dirty = false;
    const ordKey = `${amPg()}|order`;
    if (!Array.isArray(st[ordKey]) || st[ordKey].length !== n){
      // Jumlah pemain stage ini berubah (misalnya dari 2 menjadi 4 stage): skor lama bukan milik susunan baru.
      const pre = amPg() + "|", old = Object.keys(st).filter(k => k.startsWith(pre) && !k.endsWith("|kingR"));
      if (old.some(k => /\|\d+\|\d+$/.test(k))) scoreNote("wipe");
      old.forEach(k => { delete st[k]; });
      st[ordKey] = amShuffle(n); dirty = true;
    }
    if (dirty) amSave(st);
    const gender = Array.from({ length: n }, (_, i) => (roster.slots[amOff + i] && roster.slots[amOff + i].gender) || "");
    const rank = []; st[ordKey].forEach((p, k) => { rank[p] = k; });
    const msg = t => `<div class="am-msg">${t}</div>`;
    const blocked = amBlocked(type, n, gender);
    if (blocked) return msg(blocked);
    const g = amGen(type, n, st, rank, gender);
    if (amSettle(st, g)) amSave(st);
    const cols = [];
    const colHtml = (title, inner) => `<div class="round am-col"><div class="round-title">${title}</div><div class="slot-col">${inner}</div></div>`;
    const setsRow = amSetsMode() || amRR();
    g.rounds.forEach((rd, r) => {
      amKo[`${amStg}|${r}`] = !!rd.ko;
      let ms = "";
      rd.matches.forEach((mt, m) => {
        const sc = g.score(r, m);
        const A = mt[0], B = mt[1];
        amTeams[`${amStg}|${r}|${m}`] = [A, B];
        const amFin = amDoneAt(r, m, st, type === "king" || !!rd.ko);
        const amState = amFin ? "done" : (sc[0] !== null || sc[1] !== null) ? "live" : "none";
        ms += `<div class="match-wrap">${miHtml(`am:${amStg}:${r}:${m}`)}<div class="st-row">${stBadge(amState)}</div>${amCardTimer() ? mTimerHtml(`am:${amStg}:${r}:${m}`) : ""}<div class="match" role="button" tabindex="0" data-mst="${amState}" data-amopen="${r}|${m}|${amStg}" aria-label="${en ? "Enter score" : "Isi skor"}: ${esc(amTeamName(A))} – ${esc(amTeamName(B))}">
          <div class="team"><span class="name" data-amteam="${r}|${m}|0|${amStg}" role="button" tabindex="0">${amTeamHtml(A)}</span><span class="sc${sc[0] !== null && sc[1] !== null && sc[0] > sc[1] ? " sc-win" : ""}">${esc(sc[0] ?? "–")}</span></div>
          <div class="team"><span class="name" data-amteam="${r}|${m}|1|${amStg}" role="button" tabindex="0">${amTeamHtml(B)}</span><span class="sc${sc[0] !== null && sc[1] !== null && sc[1] > sc[0] ? " sc-win" : ""}">${esc(sc[1] ?? "–")}</span></div>
        </div></div>`;
      });
      const rest = rd.rest ? `<p class="am-rest">${en ? "Rest" : "Istirahat"}: ${amTeamHtml(rd.rest)}</p>` : "";
      const rk = `am:round:${amStg}:${r}`;
      const timer = "";
      const title = rd.ko ? rd.ko : `${en ? "Round" : "Ronde"} ${r + 1}`;
      cols.push({ r, html: `<section class="am-round"><h3>${title}</h3>${timer}${ms}${rest}</section>` });
    });
    const kingSel = [6, 10, 15, 20].includes(st[`${amPg()}|kingR`]) ? st[`${amPg()}|kingR`] : 6;
    const kingBar = type === "king" ? `<div class="am-kingr" role="group" aria-label="${en ? "Number of rounds" : "Jumlah ronde"}"><span>${en ? "Rounds" : "Jumlah ronde"}</span>${[6, 10, 15, 20].map(v => `<button class="seg-opt" type="button" data-kingr="${v}" data-kstg="${amStg}" aria-pressed="${kingSel === v}">${v}</button>`).join("")}</div>` : "";
    const lockHtml = g.lock ? `<div class="am-round am-lock">${msg(en ? "Fill in every score of the previous round to unlock the next one." : "Isi semua skor ronde sebelumnya untuk membuka ronde berikutnya.")}</div>` : "";
    let table;
    if (cfg.team){
      const ts = g.teamSort(g.teams);
      const stat = new Map(g.teams.map(t => [t.join(","), { w: 0, d: 0, l: 0, diff: 0, pf: 0, played: 0 }]));
      g.rounds.forEach(rd => rd.matches.forEach((mt, m) => {
        if (rd.ko) return;
        const s = g.score(rd.r, m);
        if (!amDoneAt(rd.r, m, st, false)) return;
        const A = stat.get(mt[0].join(",")), B = stat.get(mt[1].join(","));
        if (!A || !B) return;
        A.played++; B.played++; A.diff += s[0] - s[1]; B.diff += s[1] - s[0]; A.pf += s[0]; B.pf += s[1];
        if (s[0] > s[1]){ A.w++; B.l++; } else if (s[1] > s[0]){ B.w++; A.l++; }
      }));
      // Urutan sama persis dengan yang dipakai memilih empat besar.
      const srt = ts;
      table = `<table class="am-table"><thead><tr><th>#</th><th>${en ? "Team" : "Tim"}</th><th class="num">${en ? "Wins" : "Menang"}</th><th class="num">${en ? "Diff" : "Selisih"}</th><th class="num">${amIndOn() ? (en ? "Total pts" : "Total poin") : (en ? "Points" : "Poin")}</th><th class="num">${en ? "Matches" : "Laga"}</th></tr></thead><tbody>${srt.map((t, k) => { const x = stat.get(t.join(",")); return `<tr><td>${k + 1}</td><td>${amTeamHtml(t)}</td><td class="num">${x.w}</td><td class="num">${x.diff}</td><td class="num">${amIndOn() ? x.pf : x.w * 2}</td><td class="num">${x.played}</td></tr>`; }).join("")}</tbody></table>`;
    } else {
      const tl = g.tallyP();
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => tl[b].pts - tl[a].pts || rank[a] - rank[b]);
      table = `<table class="am-table"><thead><tr><th>#</th><th>${en ? "Player" : "Pemain"}</th><th class="num">${en ? "Points" : "Poin"}</th><th class="num">${en ? "Matches" : "Laga"}</th></tr></thead><tbody>${order.map((i, k) => `<tr><td>${k + 1}</td><td>${amTeamHtml([i])}</td><td class="num">${tl[i].pts}</td><td class="num">${tl[i].played}</td></tr>`).join("")}</tbody></table>`;
    }
    const standCol = `<aside class="am-side"><h3>${(en ? "Standings" : "Klasemen") + (amStg ? " · STAGE " + "ABCD"[amStg - 1] : "")}</h3>${table}</aside>`;
    // Ronde berurutan dari kiri; klasemen di ujung kanan.
    return `<div class="am-wrap"><div class="am-main">${kingBar}${cols.map(c => c.html).join("")}${lockHtml}</div>${standCol}</div>`;
  }
  document.body.insertAdjacentHTML("beforeend", `<div class="scrim" id="amScrim" hidden>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="amTitle">
      <div class="dlg-head"><h2 id="amTitle"></h2><span class="round-name" id="amRound"></span></div>
      <p class="dlg-sub" id="amSub"></p>
      <p class="am-fmt" id="amFmt"></p>
      <div class="mi-timer dlg-timer" id="amTimer" hidden><button class="mi-timer-btn" type="button" data-start="">Mulai</button><span class="mi-timer-val" hidden></span><button class="mi-timer-btn" type="button" data-pause="" hidden></button><button class="mi-timer-btn" type="button" data-stop="" hidden>Stop</button></div>
      <div class="dlg-teams">
        <div class="side"><div class="side-name" id="amNameA"></div><div class="card">
          <button class="tri tri-plus" type="button" data-amside="0" data-d="1" aria-label="+ A"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M22 2 L42 34 L2 34 Z"/></svg></button>
          <div class="pts" id="amPtsA">0</div>
          <button class="tri tri-minus" type="button" data-amside="0" data-d="-1" aria-label="- A"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M2 2 L42 2 L22 34 Z"/></svg></button>
        </div></div>
        <div class="side"><div class="side-name" id="amNameB"></div><div class="card">
          <button class="tri tri-plus" type="button" data-amside="1" data-d="1" aria-label="+ B"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M22 2 L42 34 L2 34 Z"/></svg></button>
          <div class="pts" id="amPtsB">0</div>
          <button class="tri tri-minus" type="button" data-amside="1" data-d="-1" aria-label="- B"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M2 2 L42 2 L22 34 Z"/></svg></button>
        </div></div>
      </div>
      <div class="am-winrow" id="amWinRow"><button class="seg-opt" type="button" data-amwin="0">Menang langsung A</button><button class="seg-opt" type="button" data-amwin="1">Menang langsung B</button></div>
      <button class="done-btn" type="button" id="amDone">Selesai</button>
    </div></div>`);
  function amPaintDialog(){
    if (!amCur) return;
    const en = lang === "en", [r, m] = amCur;
    const teams = amTeams[`${amStg}|${r}|${m}`];
    if (!teams) return;
    const st = amStore(), sc = st[`${amPg()}|${r}|${m}`] || [null, null];
    const target = amTarget();
    document.getElementById("amTitle").textContent = amFormat(setup.type);
    document.getElementById("amRound").textContent = `${en ? "Round" : "Ronde"} ${r + 1} · ${en ? "Court" : "Lapangan"} ${m + 1}`;
    delete document.getElementById("amSub").dataset.liveSetInfo;
    if (!rrA()) document.getElementById("amSub").textContent = amSetsMode() ? (en ? `First to ${target} set` : `Menang di ${target} set`) : (amNeedWin(r) && sc[0] !== null && sc[0] === sc[1] && (amTimed() ? st[`${amPg()}|${r}|${m}|end`] : sc[0] * 2 >= target)) ? (en ? "Tied. Add 1 deciding point." : "Seri. Tambahkan 1 poin penentu.") : amTimed() ? (en ? "Game ends when time is up or the timer is stopped" : "Laga selesai saat waktu habis atau timer dihentikan") : (amSumMode() ? (en ? `Game ends when both teams total ${target} points` : `Laga selesai saat total poin kedua tim mencapai ${target}`) : (en ? `Target ${target} points` : `Target ${target} poin`));
    document.getElementById("amFmt").textContent = AM_CFG[setup.type].team ? (en ? "Winner: higher score." : "Pemenang: skor lebih tinggi.") : (en ? "Points are counted for every player of the team." : "Poin dihitung untuk tiap pemain tim.");
    document.getElementById("amNameA").innerHTML = amTeamHtml(teams[0]);
    document.getElementById("amNameB").innerHTML = amTeamHtml(teams[1]);
    document.getElementById("amWinRow").hidden = !amSetsMode();
    document.getElementById("amPtsA").textContent = sc[0] ?? 0;
    document.getElementById("amPtsB").textContent = sc[1] ?? 0;
    document.querySelectorAll("#amScrim .tri-plus").forEach(b => b.disabled = (sc[+b.dataset.amside] ?? 0) >= amMaxFor(+b.dataset.amside, sc, amNeedWin(r)));
    document.querySelectorAll("#amScrim .tri-minus").forEach(b => b.disabled = (sc[+b.dataset.amside] ?? 0) <= 0);
    if (rrA()){
      const ev = amStore()[rrEvKey(r, m)] || [], p = play(ev);
      // Papan skor menampilkan poin berjalan (bola per bola); skor set/game hanya di bagan.
      document.getElementById("amSub").textContent = `${setsText(p) || "0-0"}`;
      markLiveSetInfo(document.getElementById("amSub"), p);
      document.getElementById("amPtsA").textContent = label(p.pts.a, p.pts.b, p.tb);
      document.getElementById("amPtsB").textContent = label(p.pts.b, p.pts.a, p.tb);
      document.querySelectorAll("#amScrim .tri-plus").forEach(b => b.disabled = !!p.winner);
      document.querySelectorAll("#amScrim .tri-minus").forEach(b => b.disabled = !ev.includes(b.dataset.amside === "0" ? "a" : "b"));
    }
    paintTimers();
  }
  function amOpen(r, m, stg){
    amSetStage(stg || 0);
    if (!amTeams[`${amStg}|${r}|${m}`]) return;
    amCur = [r, m];
    amPaintDialog();
    document.getElementById("amScrim").hidden = false;
    document.getElementById("amDone").focus();
  }
  function amClose(){
    if (amCur){
      const [r, m] = amCur, st = amStore(), k = `${amPg()}|${r}|${m}`;
      const cur = st[k];
      // Skor yang dikembalikan ke 0-0 dianggap belum diisi.
      if (cur && !cur[0] && !cur[1] && !st[k + "|end"] && !(st[k + "|ev"] || []).length){ delete st[k]; delete st[k + "|ev"]; amSave(st); }
      else if (cur && (cur[0] !== null || cur[1] !== null)){ st[k] = [cur[0] ?? 0, cur[1] ?? 0]; amSave(st); }
    }
    amCur = null; document.getElementById("amScrim").hidden = true; setTimeout(render, 0);
  }
  function amAdjust(r, m, side, d){
    const st = amStore(), k = `${amPg()}|${r}|${m}`;
    const cur = st[k] || [null, null];
    cur[side] = Math.max(0, Math.min(amMaxFor(side, cur, amNeedWin(r)), (cur[side] ?? 0) + d));
    cur[1 - side] = cur[1 - side] ?? 0;
    st[k] = cur; amSave(st);
  }
  function amWin(side){
    if (!amCur) return;
    const [r, m] = amCur, st = amStore(), k = `${amPg()}|${r}|${m}`;
    const cur = st[k] || [null, null];
    cur[side] = amMaxFor(side, cur, amNeedWin(r)); cur[1 - side] = cur[1 - side] ?? 0;
    st[k] = cur; amSave(st);
    amPaintDialog();
  }
  function rrABump(side, d){
    const [r, m] = amCur, st = amStore(), ek = rrEvKey(r, m), k = `${amPg()}|${r}|${m}`;
    const ev = (st[ek] || []).slice(), letter = side === 0 ? "a" : "b";
    if (d > 0){ if (play(ev).winner) return; ev.push(letter); }
    else { const i = ev.lastIndexOf(letter); if (i < 0) return; ev.splice(i, 1); }
    const p = play(ev);
    st[ek] = ev; st[k] = [p.setsWon.a, p.setsWon.b]; amSave(st);
    amPaintDialog();
  }
  function amBump(side, d){
    if (!amCur) return;
    if (rrA()) return rrABump(side, d);
    const [r, m] = amCur, st = amStore(), k = `${amPg()}|${r}|${m}`;
    const cur = st[k] || [null, null];
    const v = Math.max(0, Math.min(amMaxFor(side, cur, amNeedWin(r)), (cur[side] ?? 0) + d));
    cur[side] = v;
    // Kedua sisi selalu tersimpan (0 jika belum diubah) supaya ronde dianggap terisi.
    cur[1 - side] = cur[1 - side] ?? 0;
    st[k] = cur; amSave(st);
    amPaintDialog();
  }
  document.getElementById("amDone").addEventListener("click", amClose);
  document.getElementById("amScrim").addEventListener("click", e => {
    if (e.target.id === "amScrim") return amClose();
    const b = e.target.closest("[data-amside]");
    if (b && !b.disabled) amBump(+b.dataset.amside, +b.dataset.d);
    const w = e.target.closest("[data-amwin]");
    if (w) amWin(+w.dataset.amwin);
  });
  // Tekan nama tim: sekali ketuk membuka papan skor; tekan 1 detik langsung menang.
  let amHold = null, amHoldFired = false;
  const amHoldClear = () => { clearTimeout(amHold); amHold = null; };
  document.getElementById("bracket").addEventListener("pointerdown", e => {
    const tn = e.target.closest("[data-amteam]");
    if (!tn) return;
    amHoldFired = false;
    const [r, m, side, stg] = tn.dataset.amteam.split("|").map(Number);
    amSetStage(stg || 0);
    amHold = setTimeout(() => {
      amHoldFired = true;
      const st = amStore(), k = `${amPg()}|${r}|${m}`;
      if (rrA()){
        // Opsi A: tekan lama memberi kemenangan langsung dengan menambah poin sampai set terpenuhi.
        const ev = (st[rrEvKey(r, m)] || []).slice(), letter = side === 0 ? "a" : "b";
        for (let g = 0; g < 2000 && !play(ev).winner; g++) ev.push(letter);
        const p = play(ev);
        st[rrEvKey(r, m)] = ev; st[k] = [p.setsWon.a, p.setsWon.b]; amSave(st);
        render();
        return;
      }
      const cur = st[k] || [null, null];
      cur[1 - side] = cur[1 - side] ?? 0;
      if (amTimed()){ cur[side] = Math.max(cur[side] ?? 0, cur[1 - side] + 1); st[k + "|end"] = 1; }
      else cur[side] = amSetsMode() ? amNeed() : amMaxFor(side, cur, amNeedWin(r));
      st[k] = cur; amSave(st);
      render();
    }, 1000);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => document.getElementById("bracket").addEventListener(ev, amHoldClear));
  document.getElementById("bracket").addEventListener("click", e => {
    const tn = e.target.closest("[data-amteam]");
    if (tn){
      if (amHoldFired){ amHoldFired = false; return; }
      const [r, m, , stg] = tn.dataset.amteam.split("|").map(Number);
      amOpen(r, m, stg);
      return;
    }
    const kb = e.target.closest("[data-kingr]");
    if (kb){
      const st = amStore();
      amSetStage(Number(kb.dataset.kstg) || 0);
      st[`${amPg()}|kingR`] = Number(kb.dataset.kingr);
      amSave(st);
      render();
      return;
    }
    const b = e.target.closest("[data-amopen]");
    if (!b) return;
    const [r, m, stg] = b.dataset.amopen.split("|").map(Number);
    amOpen(r, m, stg);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && amCur) amClose(); });

  document.getElementById("bracket").addEventListener("change", () => {});

  // Final gabungan: tombol zoom. Bagian yang sedang di tengah tetap di tengah setelah ukurannya berubah.
  document.getElementById("bracket").addEventListener("click", e => {
    const zb = e.target.closest("[data-fzoom]");
    if (!zb) return;
    const sec = zb.closest(".am-final"), row = sec && sec.querySelector(".am-final-row");
    if (!row) return;
    const step = Number(zb.dataset.fzoom);
    const z = step ? Math.min(2, Math.max(0.5, Math.round((finalZoom() + step * 0.1) * 10) / 10)) : 1;
    const mid = row.scrollWidth > row.clientWidth ? (row.scrollLeft + row.clientWidth / 2) / row.scrollWidth : 0.5;
    finalZoom.v = z;
    try { localStorage.setItem("padelFinalZoom", String(z)); } catch (err) {}
    // Garis penghubung dihapus dulu, lalu digambar ulang dari posisi kartu yang baru.
    const wires = row.querySelector(":scope > .final-wires");
    if (wires) wires.remove();
    row.style.zoom = String(z);
    const champ = sec.querySelector(".am-final-champ");
    if (champ) champ.style.zoom = String(z);
    row.scrollLeft = mid * row.scrollWidth - row.clientWidth / 2;
    sec.querySelector(".final-zoom").outerHTML = finalZoomHtml();
    const same = sec.querySelector(`[data-fzoom="${step}"]`);
    (same.disabled ? sec.querySelector('[data-fzoom="0"]') : same).focus({ preventScroll: true });
  });

  // Final gabungan: tarik dengan mouse untuk menggeser. Tarikan membatalkan "tahan 1 detik" dan tidak membuka papan skor.
  (function(){
    const bk = document.getElementById("bracket");
    let slide = null, justSlid = false;
    bk.addEventListener("pointerdown", e => {
      if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("input,select,button")) return;
      const row = e.target.closest(".am-final-row");
      if (!row || e.target === row || row.scrollWidth <= row.clientWidth) return;
      slide = { row, x: e.clientX, left: row.scrollLeft, on: false, k: row.getBoundingClientRect().width / row.offsetWidth || 1 };
    });
    const end = () => {
      if (!slide) return;
      if (slide.on){
        slide.row.classList.remove("sliding");
        justSlid = true;
        setTimeout(() => { justSlid = false; }, 50);
      }
      slide = null;
    };
    window.addEventListener("pointermove", e => {
      if (!slide) return;
      if (!e.buttons) return end();
      const dx = e.clientX - slide.x;
      if (!slide.on){
        if (Math.abs(dx) < 6) return;
        slide.on = true;
        amHoldClear();
        slide.row.classList.add("sliding");
      }
      slide.row.scrollLeft = slide.left - dx / slide.k;
    });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    bk.addEventListener("click", e => {
      if (!justSlid) return;
      justSlid = false;
      e.preventDefault(); e.stopPropagation();
    }, true);
  })();

  // Perluas: buka tab baru hanya-baca. Skor diambil dari halaman utama lewat event storage (real time).
  function paintViewScore(){
    paintLiveDlg();
    const box = document.getElementById("viewScore");
    const mode = ["klasemen", "pemain"].find(m => document.body.classList.contains("vw-" + m));
    if (!box || !mode) return;
    const en = lang === "en";
    let html = "";
    if (mode === "pemain"){
      const pl = document.getElementById("playerList");
      html = pl ? pl.innerHTML : "";
    } else if (mode === "klasemen"){
      html = [...document.querySelectorAll("#bracket .am-side")].map(x => x.outerHTML).join("");
    } else document.querySelectorAll("#bracket .round").forEach(col => {
      const title = (col.querySelector(".round-title") || {}).textContent || "";
      let rows = "";
      col.querySelectorAll(".match").forEach(m => {
        const teams = [...m.querySelectorAll(".team")];
        if (teams.length < 2) return;
        const [ta, tb] = teams;
        const na = (ta.querySelector(".name") || {}).textContent || "", nb = (tb.querySelector(".name") || {}).textContent || "";
        const sa = (ta.querySelector(".sc") || {}).textContent || "–", sb = (tb.querySelector(".sc") || {}).textContent || "–";
        const wa = ta.classList.contains("win") ? " vs-w" : "", wb = tb.classList.contains("win") ? " vs-w" : "";
        rows += `<div class="vs-row"><span class="vs-n${wa}">${esc(na.trim())}</span><span class="vs-sc">${esc(sa.trim())}</span><span class="vs-sep">–</span><span class="vs-sc">${esc(sb.trim())}</span><span class="vs-n${wb}" style="text-align:right">${esc(nb.trim())}</span></div>`;
      });
      if (rows) html += `<section class="vs-round"><h3>${esc(title.trim())}</h3>${rows}</section>`;
    });
    if (!html) html = `<p>${en ? "Nothing to show yet." : "Belum ada data."}</p>`;
    box.innerHTML = html;
  }
  // Tab baru diberi nama sama dengan tombol yang ditekan (judul tab).
  function openExpanded(view, btn){
    const label = (btn.getAttribute("aria-label") || btn.title || "").trim();
    window.open(location.pathname + "?view=" + view + "&t=" + encodeURIComponent(label), "_blank", "noopener");
  }
  // Ikon perluas kecil di pojok kanan atas tiap bagian (skor, bagan, klasemen, daftar pemain).
  const EXP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9M20 15v2.5a2.5 2.5 0 0 1-2.5 2.5H15M9 20H6.5A2.5 2.5 0 0 1 4 17.5V15"/></svg>';
  const EXP_ITEMS = [
    ["papan", "Perluas papan", "#boardSection"],
    ["bagan", "Perluas bagan", ".bracket-wrap"],
    ["klasemen", "Perluas klasemen", "#bracket .am-side"],
    ["pemain", "Perluas daftar pemain", "#playerList"],
    ["skor", "Perluas skor", "#scrim .dialog"],
    ["skor", "Perluas skor", "#amScrim .dialog"],
    ["spin", "Perluas spin", "#spinScrim .dialog"]
  ];
  function ensureExpBtns(){
    EXP_ITEMS.forEach(([view, label, sel]) => {
      document.querySelectorAll(sel).forEach(host => {
        if (host.querySelector(":scope > .exp-btn")) return;
        host.insertAdjacentHTML("beforeend", `<button class="exp-btn" type="button" data-exp="${view}" aria-label="${label}" title="${label}">${EXP_ICON}</button>`);
      });
    });
  }
  ensureExpBtns();
  // Tangkap elemen jadi canvas. html-to-image memakai render browser sendiri, jadi mengerti CSS modern (color-mix dan sejenisnya).
  // html2canvas lama gagal pada CSS itu, jadi hanya dipakai sebagai cadangan.
  window.padelSnap = async function(el, o){
    o = o || {};
    if (window.htmlToImage && window.htmlToImage.toCanvas){
      const base = { pixelRatio: o.scale || 1, backgroundColor: o.backgroundColor || undefined, cacheBust: false };
      if (o.width) base.width = o.width;
      if (o.height) base.height = o.height;
      try { return await window.htmlToImage.toCanvas(el, base); }
      catch (e1) { return await window.htmlToImage.toCanvas(el, Object.assign({}, base, { skipFonts: true })); }
    }
    return window.html2canvas(el, Object.assign({ useCORS: true }, o));
  };
  // Simpan PNG: gambar seluruh area papan (bagan dan klasemen) ke berkas PNG.
  document.getElementById("pngBtn").addEventListener("click", async () => {
    const t = document.getElementById("pngBtn");
    if (!(window.htmlToImage || typeof html2canvas === "function")){ window.alert(lang === "en" ? "Image library could not load. Check your connection." : "Pustaka gambar belum termuat. Periksa koneksi internet."); return; }
    t.disabled = true;
    // Final gabungan bisa digeser: lebarkan area sementara supaya semua kolomnya ikut di gambar.
    document.body.classList.add("final-plain");
    const area = document.getElementById("exportArea"), fin = area.querySelector(".am-final-row");
    const was = { w: area.style.width, m: area.style.maxWidth, left: fin ? fin.scrollLeft : 0 };
    const extra = fin ? fin.scrollWidth - fin.clientWidth : 0;
    if (extra > 0){
      const z = Number(document.querySelector(".bracket-wrap").style.zoom) || 1;
      area.style.maxWidth = "none";
      area.style.width = Math.ceil(area.offsetWidth + extra * z + 2) + "px";
    }
    try {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const canvas = await window.padelSnap(area, { scale: 2, backgroundColor: getComputedStyle(document.body).backgroundColor });
      canvas.toBlob(blob => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = (document.getElementById("title") || {}).textContent ? document.getElementById("title").textContent.trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-").toLowerCase() + ".png" : "bagan.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, "image/png");
    } catch (err) {
      window.alert(lang === "en" ? "Could not create the image." : "Gagal membuat gambar.");
    } finally {
      document.body.classList.remove("final-plain");
      area.style.width = was.w; area.style.maxWidth = was.m;
      if (fin) fin.scrollLeft = was.left;
      t.disabled = false;
    }
  });
  // Layout mengikuti ukuran layar dan orientasi perangkat; tombol menu tetap bisa mengubahnya sementara.
  function applyLayout(mode, persist = true){
    document.body.classList.toggle("lay-phone", mode === "hp");
    document.body.classList.toggle("lay-wide", mode !== "hp");
    document.getElementById("layHp").setAttribute("aria-pressed", String(mode === "hp"));
    document.getElementById("layWide").setAttribute("aria-pressed", String(mode !== "hp"));
    if (persist) { try { localStorage.setItem("padelLayout", mode === "hp" ? "hp" : "wide"); } catch (e) {} }
  }
  document.getElementById("layHp").addEventListener("click", () => applyLayout("hp"));
  document.getElementById("layWide").addEventListener("click", () => applyLayout("wide"));
  const deviceLayoutQuery = window.matchMedia("(max-width: 760px), (pointer: coarse) and (max-height: 600px)");
  const isSmartphone = () => {
    const ua = navigator.userAgent || "";
    const platform = navigator.userAgentData?.mobile === true || /iPhone|iPod/i.test(navigator.platform || "");
    const mobileUA = /iPhone|iPod|Windows Phone/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua));
    return deviceLayoutQuery.matches || mobileUA || platform;
  };
  let layoutFrame = 0;
  function applyDeviceLayout(){
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => applyLayout(isSmartphone() ? "hp" : "wide", false));
  }
  applyDeviceLayout();
  window.addEventListener("resize", applyDeviceLayout, {passive:true});
  window.addEventListener("orientationchange", applyDeviceLayout, {passive:true});
  if (deviceLayoutQuery.addEventListener) deviceLayoutQuery.addEventListener("change", applyDeviceLayout);
  else deviceLayoutQuery.addListener(applyDeviceLayout);

  // Pengingat jadwal: 5 menit sebelum jam laga, muncul pesan, suara, dan notifikasi (jika diizinkan).
  const REMIND_LEAD_MIN = 5;
  let remindOn = false;
  try { remindOn = localStorage.getItem("padelRemind") === "1"; } catch (e) {}
  function paintRemindBtn(){
    const b = document.getElementById("remindBtn");
    const en = lang === "en";
    b.textContent = remindOn ? (en ? "Reminder: On" : "Pengingat: On") : (en ? "Reminder: Off" : "Pengingat: Off");
    b.setAttribute("aria-pressed", String(remindOn));
  }
  function matchLabel(key){
    let el = null;
    const am = /^am:(\d+):(\d+):(\d+)$/.exec(key);
    if (am) el = document.querySelector(`[data-amopen="${am[2]}|${am[3]}|${am[1]}"]`);
    else el = document.querySelector(`[data-match="${key}"]`);
    if (!el) return key;
    const names = [...el.querySelectorAll(".name")].map(n => n.textContent.trim()).filter(Boolean);
    return names.length ? names.join(" vs ") : key;
  }
  function showRemindToast(msg){
    let t = document.getElementById("remindToast");
    if (!t){
      t = document.createElement("div");
      t.id = "remindToast";
      t.className = "remind-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(showRemindToast.timer);
    showRemindToast.timer = setTimeout(() => { t.hidden = true; }, 8000);
  }
  function checkReminders(){
    if (!remindOn || VIEW_MODE) return;
    const now = Date.now(), lead = REMIND_LEAD_MIN * 60000;
    let fired = [];
    try { fired = JSON.parse(sessionStorage.getItem("padelRemFired") || "[]") || []; } catch (e) { fired = []; }
    Object.entries(matchInfo || {}).forEach(([key, m]) => {
      if (!m || !m.date || !m.time) return;
      const at = new Date(m.date + "T" + m.time + ":00").getTime();
      const diff = at - now;
      if (isNaN(at) || diff < 0 || diff > lead) return;
      const id = curPage + "|" + key + "|" + m.date + m.time;
      if (fired.includes(id)) return;
      fired.push(id);
      try { sessionStorage.setItem("padelRemFired", JSON.stringify(fired.slice(-200))); } catch (e) {}
      const en = lang === "en";
      const mins = Math.max(1, Math.round(diff / 60000));
      const msg = (en ? "Starts in " + mins + " min: " : "Mulai dalam " + mins + " menit: ") + matchLabel(key) + (m.court ? " · Court " + m.court : "");
      showRemindToast(msg);
      playLiveAlarm();
      try { if ("Notification" in window && Notification.permission === "granted") new Notification("Bagan padel", { body: msg }); } catch (e) {}
    });
  }
  document.getElementById("remindBtn").addEventListener("click", () => {
    remindOn = !remindOn;
    try { localStorage.setItem("padelRemind", remindOn ? "1" : "0"); } catch (e) {}
    if (remindOn && "Notification" in window && Notification.permission === "default"){
      try { Notification.requestPermission(); } catch (e) {}
    }
    paintRemindBtn();
    checkReminders();
  });
  paintRemindBtn();
  setInterval(checkReminders, 30000);
  document.getElementById("scheduleCheckBtn").addEventListener("click", () => {
    const en = lang === "en", items = [];
    const isTim = setup.type === "tim";
    const dur = (matchInfo._plan && matchInfo._plan.dur) || (Number(setup.minutes) || 60) * 60000;
    document.querySelectorAll(isTim ? "#bracket .match[data-match], #thirdArea:not([hidden]) .match[data-match]" : "#bracket [data-amopen].match").forEach(el => {
      let key = el.dataset.match, teams;
      if (isTim){
        const d = info(key);
        if (d.bye) return;
        teams = [d.a, d.b].filter(Boolean).map(n => n.trim().toLocaleLowerCase());
      } else {
        const [r, m, stg] = el.dataset.amopen.split("|");
        key = `am:${stg}:${r}:${m}`;
        // Pemain dikenali dari namanya, jadi final gabungan ikut dibandingkan dengan stage.
        teams = [...el.querySelectorAll(".name")].flatMap(n => n.textContent.replace(/^[A-D][12](?=\S)/, stg === "5" ? "" : "$&").split(" / ")).map(n => n.trim().toLocaleLowerCase()).filter(n => n && n !== "menunggu" && n !== "waiting");
      }
      const m = matchInfo[key];
      if (!m || !m.date || !m.time || !m.court) return;
      const start = new Date(m.date + "T" + m.time + ":00").getTime();
      if (!Number.isFinite(start)) return;
      items.push({ key, m, start, end: start + dur, teams });
    });
    const conflicts = new Set();
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.start >= b.end || b.start >= a.end) continue;
      if (Number(a.m.court) === Number(b.m.court) || a.teams.some(n => b.teams.includes(n))) {
        conflicts.add(en ? `${a.m.time} / ${b.m.time}` : `${a.m.time} / ${b.m.time}`);
      }
    }
    const msg = conflicts.size
      ? (en ? `Schedule conflicts found: ${[...conflicts].join(", ")}` : `Bentrok jadwal terdeteksi (${conflicts.size}): ${[...conflicts].join(", ")}`)
      : (en ? "No schedule conflicts found on this bracket page." : "Tidak ditemukan bentrok jadwal di halaman bagan ini.");
    showRemindToast(msg);
  });

  // Statistik ringkas: dihitung dari papan yang tampil (laga, selesai, total poin, teratas).
  function statsPaint(){
    const en = lang === "en";
    const isTim = setup.type === "tim";
    // Slot "lolos otomatis" bukan laga; perebutan juara 3 ikut dihitung jika ditampilkan.
    const matches = [...document.querySelectorAll(isTim ? "#bracket .match[data-match], #thirdArea:not([hidden]) .match[data-match]" : "#bracket .match")].filter(m => !isTim || !info(m.dataset.match).bye);
    let finished = 0, points = 0;
    matches.forEach(m => {
      if (isTim ? !!info(m.dataset.match).w : m.dataset.mst === "done") finished++;
      m.querySelectorAll(".sc").forEach(x => { const v = parseInt(x.textContent, 10); if (!isNaN(v)) points += v; });
    });
    const top = document.querySelector("#bracket .am-table tbody tr");
    const topName = isTim ? (winnerTeam(S.R - 1, 0) || "") : top ? (top.children[1] || {}).textContent : "";
    const pIdx = [...document.querySelectorAll("#bracket .am-table thead th")].map(t => t.textContent.trim()).indexOf(en ? "Points" : "Poin");
    const topVal = top && pIdx >= 0 ? (top.children[pIdx] || {}).textContent : "";

    const items = [
      [en ? "Matches" : "Laga", matches.length],
      [en ? "Finished" : "Selesai", finished],
      [en ? "Left" : "Sisa", matches.length - finished],
      [isTim ? (en ? "Total sets" : "Total set") : (en ? "Total points" : "Total poin"), points],
      [en ? "Top player/team" : "Teratas", topName ? topName.trim() + (topVal ? " (" + topVal.trim() + ")" : "") : "–"]
    ];
    document.getElementById("statGrid").innerHTML = items.map(([k, v]) => `<div class="stat-item"><span>${esc(k)}</span><b>${esc(String(v))}</b></div>`).join("");
  }
  document.getElementById("statBtn").addEventListener("click", () => { statsPaint(); document.getElementById("statScrim").hidden = false; });
  document.getElementById("statClose").addEventListener("click", () => { document.getElementById("statScrim").hidden = true; });
  document.getElementById("statScrim").addEventListener("click", e => { if (e.target.id === "statScrim") document.getElementById("statScrim").hidden = true; });

  // Riwayat turnamen: disimpan di browser ini (localStorage), bisa dibuka lagi.
  const HIST_KEY = "padelHistory";
  const PREF_KEYS = ["padelHistory", "padelEntered", "padelLang", "padelTheme", "padelBg", "padelArt", "padelArt2", "padelAccent", "padelMiT", "padelMiC", "padelBoxA", "padelFinalZoom", "padelMotion"];
  const CLOUD_HISTORY_PREFIX = "[PTB History] ";
  let histCloudCache = [];
  function histLoad(){ try { return JSON.parse(localStorage.getItem(HIST_KEY) || "[]") || []; } catch (e) { return []; } }
  function histStore(arr){ try { localStorage.setItem(HIST_KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) {} }
  const deviceKey = k => /^padel(Cloud|Device)/.test(k);
  function tournamentSnapshot(){
    const snap = {};
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (k && k.startsWith("padel") && !k.startsWith("padelLive") && !deviceKey(k) && !PREF_KEYS.includes(k)) snap[k] = localStorage.getItem(k);
    }
    return snap;
  }
  async function histArchive(){
    const snap = tournamentSnapshot();
    if (!Object.keys(snap).length) return { ok:false, cloud:false };
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: tournamentName || "Turnamen", date: new Date().toISOString(), snap };
    const list = histLoad(); list.unshift(entry); histStore(list);
    if (!sbc) return { ok:true, cloud:false };
    let user = authUser;
    if (!user){ try { const { data } = await sbc.auth.getSession(); user = data.session && data.session.user; } catch (e) {} }
    if (!user) return { ok:true, cloud:false };
    if (!authUser && user) authUser = user;
    try {
      const result = await cloudSyncLocalHistory(user);
      if (!result.ok) return { ok:true, cloud:false, error:result.error };
      return { ok:true, cloud:true };
    } catch (error) { return { ok:true, cloud:false, error }; }
  }
  async function histPaint(){
    const box = document.getElementById("histList"), en = lang === "en";
    let list = histLoad(), cloudError = "", user = authUser;
    if (sbc && !user){ try { const { data } = await sbc.auth.getSession(); user = data.session && data.session.user; if (user) authUser = user; } catch (error) {} }
    if (sbc && user){
      const { data:rows, error } = await sbc.from("tournaments").select("id,name,data,updated_at").contains("data", { _padelHistory:true }).order("updated_at", { ascending:false }).limit(100);
      if (error){ cloudError = error.message; histCloudCache = []; }
      else {
        histCloudCache = (rows || []).filter(r => r.data && r.data._padelHistory === true).map(r => ({
          id:r.data._padelHistoryId || `cloud-${r.id}`, remoteId:r.id, name:String(r.name || "").startsWith(CLOUD_HISTORY_PREFIX) ? r.name.slice(CLOUD_HISTORY_PREFIX.length) : r.name,
          date:r.data._padelHistoryDate || r.updated_at, snap:Object.fromEntries(Object.entries(r.data).filter(([k]) => !k.startsWith("_padelHistory")))
        }));
        const remoteIds = new Set(histCloudCache.map(h => h.id));
        list = [...histCloudCache, ...list.filter(h => !remoteIds.has(h.id))];
      }
    }
    list.sort((a,b) => new Date(b.date) - new Date(a.date));
    if (!list.length){ box.innerHTML = `<p>${en ? "No saved tournaments yet." : "Belum ada turnamen tersimpan."}</p>${cloudError ? `<p class="auth-msg">${esc(cloudError)}</p>` : ""}`; return; }
    box.innerHTML = list.map(h => {
      const delId = h.remoteId ? `cloud:${h.remoteId}` : h.id;
      return `<div class="hist-item"><div class="hist-meta"><b>${esc(h.name)}</b><span>${esc(new Date(h.date).toLocaleString(en ? "en-GB" : "id-ID"))}</span></div><div class="hist-act"><button class="seg-opt" type="button" data-hopen="${esc(h.id)}">${en ? "Open" : "Buka"}</button><button class="seg-opt" type="button" data-hdel="${esc(delId)}">${en ? "Delete" : "Hapus"}</button></div></div>`;
    }).join("") + (cloudError ? `<p class="auth-msg">${esc(cloudError)}</p>` : "");
  }
  document.getElementById("histSaveBtn").addEventListener("click", async () => {
    const result = await histArchive();
    const en = lang === "en";
    if (!result.ok){ window.alert(en ? "Nothing to save yet." : "Belum ada yang bisa disimpan."); return; }
    if (result.cloud) window.alert(en ? "Saved to history and synced to your account." : "Disimpan ke riwayat dan disinkronkan ke akun.");
    else if (result.error) window.alert((en ? "Saved on this device, but account sync failed: " : "Tersimpan di perangkat ini, tetapi gagal disinkronkan ke akun: ") + result.error.message);
    else window.alert(en ? "Saved on this device. Log in to sync history across devices." : "Disimpan di perangkat ini. Masuk ke akun untuk menyinkronkan riwayat antarperangkat.");
  });
  document.getElementById("backupExportBtn").addEventListener("click", () => {
    const data = { format: "padel-tournament-backup", version: 1, exportedAt: new Date().toISOString(), snapshot: tournamentSnapshot() };
    if (!Object.keys(data.snapshot).length) { alert(lang === "en" ? "No tournament data to export yet." : "Belum ada data turnamen untuk dicadangkan."); return; }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = `padel-backup-${todayISO()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  document.getElementById("backupImportBtn").addEventListener("click", () => document.getElementById("backupImportFile").click());
  document.getElementById("backupImportFile").addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!fileOk(file, 10, "json")){ e.target.value = ""; return; }
    try {
      const raw = JSON.parse(await file.text());
      const snap = raw && raw.format === "padel-tournament-backup" ? raw.snapshot : raw;
      if (!snap || typeof snap !== "object" || Array.isArray(snap) || !Object.keys(snap).length || !Object.entries(snap).every(([k, v]) => k.startsWith("padel") && !k.startsWith("padelLive") && !PREF_KEYS.includes(k) && typeof v === "string")) throw new Error("format");
      await histArchive();
      const remove = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("padel") && k !== "padelDeviceId" && !k.startsWith("padelLive") && !PREF_KEYS.includes(k)) remove.push(k); }
      remove.forEach(k => localStorage.removeItem(k));
      Object.entries(snap).filter(([k]) => !deviceKey(k)).forEach(([k, v]) => localStorage.setItem(k, padelSafe(v)));
      reloadPage();
    } catch (err) {
      alert(lang === "en" ? "This backup file is invalid or unsupported." : "File cadangan tidak valid atau formatnya tidak didukung.");
    } finally { e.target.value = ""; }
  });
  document.getElementById("autoScheduleBtn").addEventListener("click", () => {
    const en = lang === "en";
    document.getElementById("autoScheduleDate").value = todayISO();
    document.getElementById("autoScheduleTime").value = nowHM();
    document.getElementById("autoScheduleDuration").value = String(setup.minutes || 60);
    document.getElementById("autoScheduleBreak").value = "10";
    document.getElementById("autoScheduleNote").textContent = en ? "This replaces the schedule on the currently open bracket page, arranged by round and court." : "Jadwal pada halaman bagan yang sedang dibuka akan diganti, disusun per babak dan lapangan.";
    document.getElementById("autoScheduleErr").textContent = "";
    document.getElementById("autoScheduleScrim").hidden = false;
    document.getElementById("autoScheduleDate").focus();
  });
  document.getElementById("autoScheduleCancel").addEventListener("click", () => { document.getElementById("autoScheduleScrim").hidden = true; });
  document.getElementById("autoScheduleScrim").addEventListener("click", e => { if (e.target.id === "autoScheduleScrim") e.currentTarget.hidden = true; });
  document.getElementById("autoScheduleForm").addEventListener("submit", e => {
    e.preventDefault();
    const en = lang === "en", date = document.getElementById("autoScheduleDate").value;
    const start = document.getElementById("autoScheduleTime").value;
    const duration = Number(document.getElementById("autoScheduleDuration").value);
    const rest = Number(document.getElementById("autoScheduleBreak").value);
    if (!date || !start || !Number.isInteger(duration) || duration < 1 || duration > 600 || !Number.isInteger(rest) || rest < 0 || rest > 240) {
      document.getElementById("autoScheduleErr").textContent = en ? "Check the date, time, duration and break values." : "Periksa tanggal, jam, durasi, dan jeda yang diisi."; return;
    }
    const courts = Math.max(1, Number(setup.courts) || 1);
    const slot = duration * 60000, gap = rest * 60000;
    if (setup.type !== "tim"){
      if (!document.querySelector("#bracket [data-amopen]")) { document.getElementById("autoScheduleErr").textContent = en ? "No matches found on this bracket page." : "Tidak ada pertandingan di halaman bagan ini."; return; }
      Object.keys(matchInfo).forEach(k => { if (k.startsWith("am:")) delete matchInfo[k]; });
      matchInfo._plan = amPlanMake(new Date(date + "T" + start + ":00").getTime(), slot, gap, courts);
      saveMI(); render();
      document.getElementById("autoScheduleScrim").hidden = true;
      return;
    }
    matchInfo._plan = { dur: slot };
    const byRound = new Map();
    document.querySelectorAll("#bracket .match[data-match]").forEach(el => {
      const key = el.dataset.match, roundNo = key.startsWith("pre:") ? -1 : Number(key.split(":")[0]);
      if (!Number.isInteger(roundNo) || info(key).bye) return;
      if (!byRound.has(roundNo)) byRound.set(roundNo, []);
      byRound.get(roundNo).push(key);
    });
    const rounds = [...byRound.entries()].sort((a, b) => a[0] - b[0]).map(([, keys]) => keys.sort((a, b) => Number(a.split(":")[1]) - Number(b.split(":")[1])));
    const third = document.querySelector('#thirdArea:not([hidden]) .match[data-match="third"]');
    if (third) rounds.push(["third"]);
    if (!rounds.length) { document.getElementById("autoScheduleErr").textContent = en ? "No matches found on this bracket page." : "Tidak ada pertandingan di halaman bagan ini."; return; }

    let cursor = new Date(date + "T" + start + ":00");
    rounds.forEach((keys, roundIndex) => {
      for (let offset = 0; offset < keys.length; offset += courts) {
        const batch = keys.slice(offset, offset + courts);
        batch.forEach((key, i) => {
          const at = new Date(cursor.getTime());
          matchInfo[key] = { ...(matchInfo[key] || {}), date: `${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,"0")}-${String(at.getDate()).padStart(2,"0")}`, time: `${String(at.getHours()).padStart(2,"0")}:${String(at.getMinutes()).padStart(2,"0")}`, court: i + 1 };
        });
        cursor = new Date(cursor.getTime() + slot);
      }
      if (roundIndex < rounds.length - 1) cursor = new Date(cursor.getTime() + gap);
    });
    saveMI(); render();
    document.getElementById("autoScheduleScrim").hidden = true;
  });
  document.getElementById("histBtn").addEventListener("click", () => { histPaint(); document.getElementById("histScrim").hidden = false; });
  document.getElementById("histClose").addEventListener("click", () => { document.getElementById("histScrim").hidden = true; });
  document.getElementById("histScrim").addEventListener("click", async e => {
    if (e.target.id === "histScrim"){ document.getElementById("histScrim").hidden = true; return; }
    const op = e.target.closest("[data-hopen]"), de = e.target.closest("[data-hdel]");
    if (de){
      const key = de.dataset.hdel;
      if (key.startsWith("cloud:") && sbc && authUser){
        const id = key.slice(6), cached = histCloudCache.find(h => String(h.remoteId) === id);
        const { error } = await sbc.from("tournaments").delete().eq("id", id);
        if (error){ window.alert(error.message); return; }
        if (cached) histStore(histLoad().filter(h => h.id !== cached.id));
      } else histStore(histLoad().filter(h => h.id !== key));
      await histPaint(); return;
    }
    if (op){
      const entry = histCloudCache.find(h => h.id === op.dataset.hopen) || histLoad().find(h => h.id === op.dataset.hopen);
      if (!entry) return;
      if (!window.confirm(lang === "en" ? "Open this tournament? The current one will be saved to history first." : "Buka turnamen ini? Turnamen yang sedang berjalan akan disimpan dulu ke riwayat.")) return;
      await histArchive();
      const keep = [];
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if (k && k.startsWith("padel") && k !== "padelDeviceId" && !PREF_KEYS.includes(k) && !k.startsWith("padelLive")) keep.push(k);
      }
      keep.forEach(k => localStorage.removeItem(k));
      Object.entries(entry.snap).filter(([k]) => !deviceKey(k)).forEach(([k, v]) => localStorage.setItem(k, v));
      reloadPage();
    }
  });
  // Bagikan: simpan salinan turnamen ke Supabase dan beri tautan bersama (hanya baca).
  document.getElementById("shareBtn").addEventListener("click", async () => {
    if (!sbc){ window.alert(tr().authNoConfig); return; }
    const { data } = await sbc.auth.getSession();
    if (!data || !data.session){ openAuth(); return; }
    const snap = {};
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (k && k.startsWith("padel") && !k.startsWith("padelLive") && !deviceKey(k) && k !== "padelHistory") snap[k] = localStorage.getItem(k);
    }
    const { data: row, error } = await sbc.from("shared_tournaments").insert({ snapshot: snap, created_by: data.session.user.id }).select("id").single();
    if (error || !row){ window.alert(lang === "en" ? "Could not create the share link." : "Gagal membuat tautan bersama."); return; }
    const link = location.origin + location.pathname + "?s=" + row.id;
    try { await navigator.clipboard.writeText(link); window.alert((lang === "en" ? "Link copied:\n" : "Tautan disalin:\n") + link); }
    catch (e) { window.prompt(lang === "en" ? "Share link:" : "Tautan bersama:", link); }
  });
  // Final gabungan di tab baru: tampilannya sama dengan di halaman ini, hanya baca, dan skornya ikut berubah.
  // Jika tab baru diblokir, tampilan yang sama dibuka menutupi halaman ini.
  const finalViews = new Map();
  function finalCopy(){
    const src = document.querySelector("#bracket > .am-final");
    if (!src) return "";
    const copy = src.cloneNode(true), from = src.querySelectorAll("input,select");
    // Isian yang dipilih pengguna tidak ikut tersalin sendiri, jadi ditulis sebagai atribut.
    copy.querySelectorAll("input,select").forEach((el, i) => {
      if (el.tagName === "SELECT") [...el.options].forEach((o, k) => o.toggleAttribute("selected", k === from[i].selectedIndex));
      else el.setAttribute("value", from[i].value);
    });
    copy.querySelectorAll(".am-expand-btn,.exp-btn,.final-zoom,.final-wires").forEach(n => n.remove());
    copy.querySelectorAll(".am-final-row,.am-final-champ").forEach(n => { n.style.zoom = ""; n.classList.remove("sliding"); });
    copy.querySelectorAll(".match-wrap").forEach(n => n.setAttribute("inert", ""));
    return copy.outerHTML;
  }
  function finalPage(html){
    const en = lang === "en", root = document.documentElement, art = document.querySelector("body > .art-bg");
    const css = [...document.querySelectorAll("style, link[rel=stylesheet]")].map(n => { const c = n.cloneNode(true); if (n.href) c.setAttribute("href", n.href); return c.outerHTML; }).join("");
    const lay = document.body.classList.contains("lay-phone") ? "lay-phone" : "lay-wide";
    const btn = (d, text, name) => `<button class="zoom-btn${d ? "" : " zoom-reset"}" type="button" data-z="${d}" aria-label="${name}" title="${name}">${text}</button>`;
    return `<!doctype html><html data-final-tab lang="${en ? "en" : "id"}" class="${root.className}" data-theme="${root.dataset.theme || "light"}" style="${esc(root.style.cssText)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${en ? "Combined final" : "Final gabungan"}</title>${css}</head><body class="view-full ${lay}">${art ? art.outerHTML : ""}<main class="wrap" style="max-width:none !important;padding-top:16px !important;padding-bottom:24px !important"><section class="board" id="boardSection"><div class="bracket-wrap"><div class="${document.getElementById("bracket").className}" id="bracket" style="display:block !important;width:100% !important;min-width:0 !important"><div class="final-zoom" role="group" aria-label="Zoom" style="margin-bottom:14px">${btn(-1, "−", en ? "Zoom out" : "Perkecil")}${btn(0, "100%", en ? "Fit to screen" : "Paskan ke layar")}${btn(1, "+", en ? "Zoom in" : "Perbesar")}</div>${html}</div></div></section></main><script src="${esc(document.querySelector('script[src*="00-final.js"]').src)}"><\/script></body></html>`;
  }
  function finalFull(){
    const en = lang === "en", back = document.activeElement;
    const box = document.createElement("div");
    box.id = "finalFull";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", en ? "Combined final" : "Final gabungan");
    box.innerHTML = `<iframe title="${en ? "Combined final" : "Final gabungan"}"></iframe><button class="zoom-btn zoom-reset" type="button">${en ? "Close" : "Tutup"}</button>`;
    const close = () => { box.remove(); document.removeEventListener("keydown", esc1); if (back && back.isConnected) back.focus({ preventScroll: true }); };
    const esc1 = e => { if (e.key === "Escape") close(); };
    box.querySelector("button").addEventListener("click", close);
    document.addEventListener("keydown", esc1);
    document.body.appendChild(box);
    box.querySelector("button").focus();
    return { win: box.querySelector("iframe").contentWindow, onKey: esc1 };
  }
  function openFinal(){
    const html = finalCopy();
    if (!html) return;
    const page = finalPage(html);
    const fill = w => { w.document.open(); w.document.write(page); w.document.close(); finalViews.set(w, ""); };
    let w = null;
    try { w = window.open("", "_blank"); if (w){ fill(w); return; } }
    catch (err) { try { w && w.close(); } catch (e2) {} }
    const full = finalFull();
    fill(full.win);
    full.win.document.addEventListener("keydown", full.onKey);
  }
  // Kirim perubahan skor, jadwal, dan tema ke tab yang masih terbuka.
  let finalPushT = 0;
  function finalPush(){
    if (!finalViews.size) return;
    clearTimeout(finalPushT);
    finalPushT = setTimeout(() => {
      const html = finalCopy(), root = document.documentElement, css = root.style.cssText, key = root.dataset.theme + css + html;
      finalViews.forEach((last, w) => {
        try {
          if (w.closed) finalViews.delete(w);
          else if (html && last !== key && w.padelPut){ w.padelPut(html, root.dataset.theme, css); finalViews.set(w, key); }
        } catch (err) { finalViews.delete(w); }
      });
    }, 120);
  }
  new MutationObserver(finalPush).observe(document.getElementById("bracket"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(finalPush).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
  document.getElementById("bracket").addEventListener("change", finalPush);
  document.addEventListener("click", e => {
    if (e.target.closest(".am-expand-btn,[data-fopen]")){ openFinal(); return; }
    const b = e.target.closest(".exp-btn");
    if (b) openExpanded(b.dataset.exp, b);
  });
  // Papan skor yang sedang diisi di halaman utama dikirim ke tab "Perluas skor" lewat localStorage.
  // Papan skor dikirim dalam dua kunci: markup (hanya saat berubah selain hitung mundur)
  // dan teks hitung mundur (dikirim tiap detik, tanpa menyusun ulang papan).
  let liveNorm = null, liveTxt = null;
  function publishLiveDlg(){
    if (VIEW_MODE) return;
    let el = null;
    for (const id of ["scrim", "amScrim"]){
      const c = document.getElementById(id);
      if (c && !c.hidden){ el = c; break; }
    }
    try {
      if (!el){
        if (liveNorm !== null){ localStorage.removeItem("padelLiveDlg"); localStorage.removeItem("padelLiveTimer"); }
        liveNorm = null; liveTxt = null;
        return;
      }
      const clone = el.cloneNode(true);
      const vals = [...clone.querySelectorAll(".mi-timer-val")];
      const txt = JSON.stringify(vals.map(v => v.textContent));
      vals.forEach(v => { v.textContent = ""; });
      const norm = clone.innerHTML;
      if (norm !== liveNorm){ localStorage.setItem("padelLiveDlg", JSON.stringify({ html: el.innerHTML })); liveNorm = norm; }
      if (txt !== liveTxt){ localStorage.setItem("padelLiveTimer", txt); liveTxt = txt; }
    } catch (e) {}
  }
  if (!VIEW_MODE){
    const liveObs = new MutationObserver(publishLiveDlg);
    ["scrim", "amScrim"].forEach(id => {
      const el = document.getElementById(id);
      if (el) liveObs.observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
    });
  }
  // Tujuh segmen hanya untuk tampilan papan skor.
  function paintLiveDigits(box){
    const scores = [...box.querySelectorAll(".pts")];
    if (scores.length !== 2) return;
    const numbers = scores.map(el => {
      let span = el.querySelector(":scope > .live-score-number");
      if (!span){
        const first = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
        if (!first) return { span:null, value:null };
        const value = first.textContent.trim();
        span = document.createElement("span");
        span.className = "live-score-number";
        span.textContent = /^\d$/.test(value) ? value.padStart(2,"0") : value;
        first.replaceWith(span);
        return { span, value };
      }
      return { span, value:span.textContent.trim() };
    });
    const numeric = numbers.every(n => n.value !== null && /^\d+$/.test(n.value));
    scores.forEach((el,i) => {
      const a = Number(numbers[i].value), b = Number(numbers[1-i].value);
      const state = numeric && a !== b ? (a > b ? "leading" : "trailing") : "tied";
      el.classList.remove("score-leading","score-trailing","score-tied");
      el.classList.add("score-" + state);
      const color = state === "leading" ? "#38ef83" : state === "trailing" ? "#ff4054" : "#ffffff";
      const span = numbers[i].span;
      if (span){
        span.style.setProperty("color", color, "important");
        span.style.setProperty("-webkit-text-fill-color", color, "important");
      }
    });
  }
  function paintLiveSetLayout(box){
    const teams = box.querySelector(".dlg-teams");
    if (!teams) return;
    const sub = box.querySelector("[data-live-set-info]") || box.querySelector("#amSub");
    if (!sub) return;
    let info = null;
    try { info = JSON.parse(sub.dataset.liveSetInfo || "null"); } catch (e) {}
    if (!info && sub.id === "amSub"){
      const pairs = [...sub.textContent.matchAll(/(\d+)\s*[-–]\s*(\d+)/g)]
        .map(m => ({a:Number(m[1]), b:Number(m[2])}));
      if (!pairs.length) return;
      const sets = [];
      let games = {a:0, b:0};
      pairs.forEach((pair, i) => {
        const high = Math.max(pair.a, pair.b), diff = Math.abs(pair.a - pair.b);
        const complete = (high >= 6 && diff >= 2) ||
          (high === 7 && Math.min(pair.a, pair.b) === 6);
        if (i === pairs.length - 1 && !complete) games = pair;
        else sets.push(pair);
      });
      info = {games, sets};
    }
    if (!info || !info.games || !Array.isArray(info.sets)) return;
    sub.setAttribute("data-live-set-info", sub.dataset.liveSetInfo || "");
    sub.hidden = true;
    box.querySelectorAll(".live-game-count,.live-set-history").forEach(el => el.remove());
    teams.querySelectorAll(".live-set-wins").forEach(el => el.remove());
    ["a", "b"].forEach((key, i) => {
      const other = i === 0 ? "b" : "a";
      const total = info.sets.filter(set => Number(set[key]) > Number(set[other])).length;
      const wins = document.createElement("div");
      wins.className = "live-set-wins live-set-wins-" + key;
      wins.textContent = "Set " + total;
      wins.title = "Set dimenangkan";
      teams.appendChild(wins);
    });
    teams.querySelectorAll(".side").forEach((side, i) => {
      const card = side.querySelector(".card");
      if (!card) return;
      card.querySelectorAll(".live-set-wins").forEach(el => el.remove());
      let points = card.querySelector(".live-set-points");
      if (!info.sets.length){
        if (points) points.remove();
        return;
      }
      if (!points){
        points = document.createElement("div");
        points.className = "live-set-points";
        card.appendChild(points);
      }
      points.replaceChildren(...info.sets.map((set, n) => {
        const value = document.createElement("span");
        value.textContent = String(set[i === 0 ? "a" : "b"]);
        value.title = "Set " + (n + 1);
        return value;
      }));
    });
  }
  function paintLiveDlg(){
    const box = document.getElementById("liveDlg");
    if (!box || !document.body.classList.contains("vw-skor")) return;
    let live = null;
    try { live = JSON.parse(localStorage.getItem("padelLiveDlg") || "null"); } catch (e) { live = null; }
    const real = live && live.html ? live.html : "";
    const html = real || '<p class="live-wait">SKOR BELUM DI MULAI</p>';
    document.body.classList.toggle("live-on", !!real);
    if (box.dataset.h !== html){ box.innerHTML = html; box.dataset.h = html; }
    paintLiveDigits(box);
    paintLiveSetLayout(box);
    applyLiveTimer();
  }
  // Hanya teks hitung mundur yang diperbarui di tempatnya, supaya papan tidak berkedip atau bergeser.
  // Timer tidak ditampilkan di popup skor. Saat waktu habis, popup jadi merah dan berbunyi.
  let liveWasDone = false;
  function applyLiveTimer(){
    const box = document.getElementById("liveDlg");
    if (!box) return;
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem("padelLiveTimer") || "[]") || []; } catch (e) { arr = []; }
    const panel = box.querySelector(".dialog:has(.dlg-teams)");
    if (panel) {
      let footer = panel.querySelector(".score-broadcast-footer");
      if (!footer) {
        footer = document.createElement("div");
        footer.className = "score-broadcast-footer";
        panel.appendChild(footer);
      }
      const time = arr.find(t => typeof t === "string" && /\d+:\d{2}/.test(t)) || "--:--";
      footer.textContent = time;
    }
    const done = arr.some(t => t === tr().timeUp);
    document.body.classList.toggle("live-done", done && document.body.classList.contains("live-on"));
    if (done && !liveWasDone) playLiveAlarm();
    liveWasDone = done;
  }
  // Transien pendek menyerupai bola padel mengenai raket, tanpa aset audio eksternal.
  function padelHit(ac, at, level = 0.18, pitch = 1){
    const n = Math.floor(ac.sampleRate * 0.045), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), ng = ac.createGain();
    src.buffer = buf; filter.type = "bandpass"; filter.frequency.setValueAtTime(1850 * pitch, at); filter.Q.value = 0.9;
    ng.gain.setValueAtTime(0.0001, at); ng.gain.exponentialRampToValueAtTime(level, at + 0.002); ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    src.connect(filter); filter.connect(ng); ng.connect(ac.destination); src.start(at);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(235 * pitch, at); o.frequency.exponentialRampToValueAtTime(105 * pitch, at + 0.065);
    g.gain.setValueAtTime(level * 0.42, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);
    o.connect(g); g.connect(ac.destination); o.start(at); o.stop(at + 0.08);
  }
  function playLiveAlarm(){
    if (localStorage.getItem("padelMute") === "1") return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ac = playLiveAlarm.ac || (playLiveAlarm.ac = new Ctx());
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime;
      // Tiga pukulan bola seperti rally penutup, dengan nada pendek sebagai tanda waktu.
      [0, 0.22, 0.5].forEach((d, i) => padelHit(ac, t + d, 0.24, i === 2 ? 1.3 : 1));
    } catch (e) {}
  }
  // Browser memblokir suara sampai ada klik di tab itu; klik pertama membuka kuncinya.
  document.addEventListener("pointerdown", () => {
    if (!VIEW_MODE) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      playLiveAlarm.ac = playLiveAlarm.ac || new Ctx();
      playLiveAlarm.ac.resume();
    } catch (e) {}
  });
  // Tab perluas memuat ulang saat halaman utama menyimpan perubahan (debounce singkat).
  let viewSyncT = null;
  let mainSyncT = null;
  window.addEventListener("storage", e => {
    /* Halaman utama ikut berubah saat tab perluasan (spin) mengubah data pemain. Tunda jika ada dialog terbuka. */
    if (!document.body.classList.contains("viewmode") && e.key && e.key === storeKey()){
      if (document.querySelector(".scrim:not([hidden])")) return;
      clearTimeout(mainSyncT);
      mainSyncT = setTimeout(() => reloadPage(), 300);
      return;
    }
    if (!document.body.classList.contains("viewmode") || !e.key || !e.key.startsWith("padel")) return;
    if (e.key === "padelLiveDlg"){ paintLiveDlg(); return; }
    if (e.key === "padelLiveTimer"){ applyLiveTimer(); return; }
    clearTimeout(viewSyncT);
    viewSyncT = setTimeout(() => reloadPage(), 150);
  });
  // Angka skor yang berubah diberi sedikit denyut.
  let lastScores = {};
  function bumpChangedScores(){
    document.querySelectorAll("#bracket .match").forEach(m => {
      const key = m.getAttribute("data-match") || m.getAttribute("data-amopen") || "";
      const sc = [...m.querySelectorAll(".sc")].map(x => x.textContent).join("|");
      if (key && lastScores[key] !== undefined && lastScores[key] !== sc){
        m.querySelectorAll(".sc").forEach(x => { x.classList.remove("bump"); void x.offsetWidth; x.classList.add("bump"); });
      }
      if (key) lastScores[key] = sc;
    });
  }
  function render(){
    // Mengubah skor atau pilihan saat animasi pembuka masih jalan: jangan ulangi animasinya di semua laga.
    if (playIntro.at && performance.now() - playIntro.at > 400) document.body.classList.remove("intro");
    if (setup.type === "tim" && !open) settleTim();
    renderSponsor();
    const t = tr();
    let cols = "";
    if (setup.type !== "tim"){ cols = tournamentHtml(); } else if (S.split && S.split.k === 2){ cols = splitCols(t); } else {
    if (S.E > 0){
      const cells = S.pre.map((_, j) => {
        const key = `pre:${j}`;
        return cell(matchHtml(key, info(key), null), false, true, j);
      }).join("");
      cols += `<div class="round"><div class="round-title">${t.prelim}</div><div class="slot-col">${cells}</div></div>`;
    }
    for (let k = 0; k < S.R; k++){
      const medal = k === S.R-1 ? { win:"medal-gold", lose:"medal-silver" } : null;
      const cells = S.rounds[k].map((_, i) => {
        const key = `${k}:${i}`;
        return cell(matchHtml(key, info(key), medal), k > 0, k < S.R-1, i);
      }).join("");
      cols += `<div class="round"><div class="round-title">${roundName(k)}</div><div class="slot-col">${cells}</div></div>`;
    }
    const champ = winnerTeam(S.R-1, 0);
    cols += `<div class="round" style="flex:0 0 200px"><div class="round-title">${t.champ}</div>
      <div class="slot-col" style="justify-content:center">
        <div class="champion${champ ? " celebrate" : ""}" role="status">${champ ? confetti() : ""}
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8h20v12a10 10 0 0 1-20 0V8z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 12H7v3a7 7 0 0 0 7 7M34 12h7v3a7 7 0 0 1-7 7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M24 30v6M17 40h14M18 36h12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
          <div class="label">${t.champTitle}</div>
          <div class="winner">${champ ? esc(champ) : t.none}</div>
        </div>
      </div></div>`;
    }
    // Posisi geser final gabungan dipertahankan setelah skor diisi.
    const finRow = document.querySelector("#bracket .am-final-row"), finLeft = finRow ? finRow.scrollLeft : 0;
    document.getElementById("bracket").innerHTML = cols;
    if (finLeft){ const nr = document.querySelector("#bracket .am-final-row"); if (nr) nr.scrollLeft = finLeft; }
    bumpChangedScores();
    ensureExpBtns();
    paintCardTimers();
    document.getElementById("bracket").classList.toggle("split-on", !!(S.split && S.split.k === 2));
    renderPlayerList();
    paintViewScore();

    const thirdArea = document.getElementById("thirdArea");
    if (S.R >= 2 && thirdOn && setup.type === "tim"){
      thirdArea.hidden = false;
      document.getElementById("thirdMatch").innerHTML = matchHtml("third", info("third"), { win:"medal-bronze", lose:"lose" });
    } else {
      thirdArea.hidden = true;
    }

    document.getElementById("heroMeta").textContent = t.heroMeta(S.n, S.R + (S.E > 0 ? 1 : 0));
    if (open) renderDialog();
    saveState();
  }

  function renderDialog(){
    const t = tr();
    const d = info(open);
    const p = d.p;
    document.getElementById("dlgRound").textContent = d.title;
    document.getElementById("nameA").textContent = d.a || t.waiting;
    document.getElementById("nameB").textContent = d.b || t.waiting;
    let sub;
    if (p.winner) sub = `${t.winner}: ${p.winner === "a" ? d.a : d.b}, ${setsText(p)}`;
    else if (d.m.ev.includes("|")) sub = lang === "en" ? "Time is up and the score is tied. Add 1 deciding point." : "Waktu habis dan skor seri. Tambahkan 1 poin penentu.";
    else if (p.tb) sub = `${t.tbSub}, ${setsText(p)}`;
    else sub = `${t.set} ${p.sets.length + 1}, ${t.game} ${p.games.a}-${p.games.b}${p.sets.length ? ", " + setsText({ sets:p.sets, games:{a:0,b:0}, pts:{a:0,b:0}, tb:false, winner:null }) : ""}`;
    document.getElementById("dlgSub").textContent = sub;
    markLiveSetInfo(document.getElementById("dlgSub"), p);
    document.getElementById("ptsA").innerHTML = `${label(p.pts.a, p.pts.b, p.tb)}<small>${t.setsWon} ${p.setsWon.a}</small>`;
    document.getElementById("ptsB").innerHTML = `${label(p.pts.b, p.pts.a, p.tb)}<small>${t.setsWon} ${p.setsWon.b}</small>`;
    document.querySelectorAll("#scrim .tri-plus").forEach(b => b.disabled = !!p.winner);
    document.querySelectorAll("#scrim .tri-minus").forEach(b => { b.disabled = !d.m.ev.includes(b.dataset.side); });
  }

  function openDialog(key){
    const d = info(key);
    if (d.bye || !d.a || !d.b) return;
    open = key;
    lastFocus = document.activeElement;
    renderDialog();
    paintTimers();
    document.getElementById("scrim").hidden = false;
    document.getElementById("doneBtn").focus();
  }
  function closeDialog(){
    open = null;
    document.getElementById("scrim").hidden = true;
    render();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function bump(side, d){
    if (!open) return;
    const m = getMatch(open);
    if (d > 0){
      if (play(m.ev).winner) return;
      // Waktu habis dalam keadaan seri: poin penentu disisipkan sebelum penanda "|".
      const bar = m.ev.indexOf("|");
      if (bar >= 0) m.ev.splice(bar, 0, side); else m.ev.push(side);
    } else {
      const i = m.ev.lastIndexOf(side);
      if (i < 0) return;
      m.ev.splice(i, 1);
    }
    render();
    const btn = document.querySelector(`#scrim .tri-${d > 0 ? "plus" : "minus"}[data-side="${side}"]`);
    if (btn && !btn.disabled) btn.focus();
  }

  document.getElementById("scrim").addEventListener("click", e => {
    if (e.target.id === "scrim") { closeDialog(); return; }
    const b = e.target.closest("button[data-side]");
    if (b && !b.disabled) bump(b.dataset.side, +b.dataset.d);
  });
  document.getElementById("doneBtn").addEventListener("click", closeDialog);

  let holdTimer = null, holdRow = null, justHeld = false, clickTimer = null;
  function releaseHold(){
    clearTimeout(holdTimer); holdTimer = null;
    if (holdRow) { holdRow.classList.remove("holding"); holdRow = null; }
  }
  function decideWinner(key, side){
    const m = getMatch(key);
    m.ev = [];
    for (let set = 0; set < setsNeeded(); set++)
      for (let game = 0; game < 6; game++)
        for (let pt = 0; pt < 4; pt++) m.ev.push(side);
    if (setup.mode === "waktu") m.ev.push("|"); // mode waktu: pemenang baru sah setelah penanda selesai
    render();
  }

  const bracketEl = document.getElementById("bracket");
  const thirdEl = document.getElementById("thirdMatch");
  [bracketEl, thirdEl].forEach(root => {
    root.addEventListener("click", e => {
      if (e.target.closest(".mi")) return;
      if (justHeld) { justHeld = false; return; }
      const nameEl = e.target.closest("[data-name]");
      if (nameEl && nameEl.isContentEditable) return;
      const match = e.target.closest("[data-match]");
      if (!match) return;
      const key = match.dataset.match;
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => openDialog(key), 220);
    });

    root.addEventListener("change", e => {
      const host = e.target.closest && e.target.closest("[data-mi]"); if (!host) return;
      const k = host.dataset.mi, cur = matchInfo[k] || {};
      if (e.target.classList.contains("mi-date-sel")){
        const box = host.querySelector(".mi-date") || e.target.closest(".mi-date");
        const y = Number(box.querySelector(".mi-y").value), m2 = Number(box.querySelector(".mi-m").value);
        const last = new Date(y, m2, 0).getDate();
        let d = Number(box.querySelector(".mi-d").value); if (d > last){ d = last; box.querySelector(".mi-d").value = String(last); }
        cur.date = `${y}-${String(m2).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
      }
      else if (e.target.classList.contains("mi-time")) cur.time = e.target.value;
      else cur.court = Number(e.target.value);
      matchInfo[k] = cur; saveMI(); saveState();
    });
    root.addEventListener("keydown", e => { if (e.target.closest && e.target.closest(".mi")) e.stopPropagation(); }, true);

    root.addEventListener("dblclick", e => {
      const nameEl = e.target.closest("[data-name]");
      if (!nameEl || nameEl.dataset.editable !== "1") return;
      clearTimeout(clickTimer);
      nameEl.contentEditable = "true";
      nameEl.focus();
      const range = document.createRange();
      range.selectNodeContents(nameEl);
      const sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
    });

    root.addEventListener("keydown", e => {
      if (e.target.isContentEditable){
        if (e.key === "Enter") { e.preventDefault(); e.target.blur(); }
        if (e.key === "Escape") { e.target.textContent = e.target.dataset.orig || e.target.textContent; e.target.blur(); }
        return;
      }
      if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-match]")){
        e.preventDefault();
        openDialog(e.target.dataset.match);
      }
    });

    root.addEventListener("focusin", e => {
      const nameEl = e.target.closest && e.target.closest("[data-name]");
      if (nameEl && nameEl.isContentEditable) nameEl.dataset.orig = nameEl.textContent;
    });

    root.addEventListener("focusout", e => {
      const nameEl = e.target.closest && e.target.closest("[data-name]");
      if (!nameEl || !nameEl.isContentEditable) return;
      nameEl.contentEditable = "false";
      const slot = +nameEl.dataset.slot;
      S.names[slot] = nameEl.textContent.trim() || "Tim ?";
      render();
    });

    root.addEventListener("contextmenu", e => { if (e.target.closest(".team")) e.preventDefault(); });
    root.addEventListener("pointerdown", e => {
      justHeld = false; // sisa tahan 1 detik sebelumnya tidak boleh menelan ketukan berikutnya
      const row = e.target.closest(".team");
      if (!row) return;
      const nameEl = row.querySelector("[data-name]");
      if (!nameEl || nameEl.isContentEditable) return;
      const match = row.closest("[data-match]");
      if (!match) return;
      const key = match.dataset.match;
      const d = info(key);
      if (d.bye || !d.a || !d.b) return;
      const side = nameEl.dataset.side;
      releaseHold();
      holdRow = row;
      row.classList.add("holding");
      holdTimer = setTimeout(() => {
        justHeld = true;
        releaseHold();
        decideWinner(key, side);
      }, 1000);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(t => root.addEventListener(t, releaseHold));
  });

  const titleEl = document.getElementById("title");
  function applyTitle(){
    titleEl.textContent = tournamentName;
    document.getElementById("exportTitle").textContent = tournamentName;
    document.title = tournamentName;
    paintTitleLogo();
    saveState();
  }
  titleEl.addEventListener("dblclick", () => {
    titleEl.contentEditable = "true";
    titleEl.dataset.orig = tournamentName;
    titleEl.focus();
    const range = document.createRange();
    range.selectNodeContents(titleEl);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(range);
  });
  titleEl.addEventListener("keydown", e => {
    if (titleEl.isContentEditable && e.key === "Enter") { e.preventDefault(); titleEl.blur(); }
    if (titleEl.isContentEditable && e.key === "Escape") { titleEl.textContent = titleEl.dataset.orig; titleEl.blur(); }
  });
  titleEl.addEventListener("blur", () => {
    if (titleEl.contentEditable !== "true") return;
    titleEl.contentEditable = "false";
    tournamentName = titleEl.textContent.trim() || tr().defaultTitle;
    applyTitle();
  });

  const drawer = document.getElementById("drawer");
  const drawerScrim = document.getElementById("drawerScrim");
  const menuBtn = document.getElementById("menuBtn");
  function openMenu(){
    drawer.classList.add("open");
    drawerScrim.classList.add("open");
    menuBtn.setAttribute("aria-expanded", "true");
    document.getElementById("closeMenu").focus();
  }
  function closeMenu(){
    drawer.classList.remove("open");
    drawerScrim.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.focus();
  }
  menuBtn.addEventListener("click", openMenu);
  document.getElementById("closeMenu").addEventListener("click", closeMenu);
  drawerScrim.addEventListener("click", closeMenu);
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!document.getElementById("helpScrim").hidden) closeHelp();
    if (!document.getElementById("authScrim").hidden) closeAuth();
    if (!document.getElementById("modeScrim").hidden) closeModePop();
    else if (!document.getElementById("pickScrim").hidden) closePick();
    else if (!document.getElementById("customScrim").hidden) closeCustom();
    else if (!document.getElementById("rosterScrim").hidden) closeRoster();
    else if (open) closeDialog();
    else if (drawer.classList.contains("open")) closeMenu();
  });


  function paintOdd(){
    document.getElementById("oddBye").setAttribute("aria-pressed", String(oddMode === "bye"));
    document.getElementById("oddPlay").setAttribute("aria-pressed", String(oddMode === "play"));
  }
  // Mengganti opsi tim ganjil menyusun ulang bagan: nama tetap, skor direset.
  function setOddMode(m){
    if (m === oddMode) return;
    if (setup.type === "tim" && pageHasScores()) scoreNote("wipe");
    oddMode = m;
    S = build(S.names.slice(0, S.n), S.defaults, oddMode);
    paintOdd();
    render();
    playIntro();
  }
  document.getElementById("oddBye").addEventListener("click", () => setOddMode("bye"));
  document.getElementById("oddPlay").addEventListener("click", () => setOddMode("play"));

  // Reset skor keseluruhan: skor di semua halaman dan semua tahap dihapus, nama pemain tetap.
  // Konfirmasi dengan dua kali klik (window.confirm bisa diblokir di pratinjau).
  let resetArmed = null;
  document.getElementById("clearScoreBtn").addEventListener("click", () => {
    const cb = document.getElementById("clearScoreBtn");
    const en = typeof lang !== "undefined" && lang === "en";
    if (!resetArmed) {
      const orig = cb.textContent;
      cb.textContent = en ? "Tap again to confirm" : "Klik lagi untuk konfirmasi";
      resetArmed = setTimeout(() => { resetArmed = null; cb.textContent = orig; }, 3000);
      return;
    }
    clearTimeout(resetArmed); resetArmed = null;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("padelState") === 0) keys.push(k); }
      keys.forEach(k => {
        let snap; try { snap = JSON.parse(localStorage.getItem(k)); } catch (e) { return; }
        if (!snap || typeof snap !== "object") return;
        if (Array.isArray(snap.rounds)) snap.rounds = snap.rounds.map(r => r.map(() => []));
        if (Array.isArray(snap.pre)) snap.pre = snap.pre.map(() => []);
        if (snap.third) snap.third = [];
        localStorage.setItem(k, JSON.stringify(snap));
      });
      localStorage.setItem("padelAmericano", "{}");
      localStorage.setItem("padelTimers", "{}"); // timer yang sudah habis akan langsung mengunci laga lagi
    } catch (e) {}
    hist = { past: [], future: [] }; lastSnap = null;
    reloadPage();
  });
  const pdfBtn = document.getElementById("pdfBtn");
  let downloads = null;
  (async () => {
    try { downloads = window.claude ? await window.claude.use("downloads") : null; } catch(err) { downloads = null; }
  })();
  // Pulihkan tampilan setelah export atau cetak.
  function restoreAfterExport(st){
    st.wrapEl.style.overflow = st.prev.wrapOverflow;
    st.area.style.width = st.prev.areaWidth;
    st.area.style.maxWidth = st.prev.areaMax;
    st.area.style.overflow = st.prev.areaOverflow;
    st.area.style.zoom = "";
    document.body.classList.remove("final-plain");
    document.body.classList.remove("printing");
    applyZoom(st.savedZoom);
    if (st.wasList){ document.body.classList.remove("view-full"); document.body.classList.add("view-list"); }
    pdfBtn.textContent = tr().pdf;
    pdfBtn.disabled = false;
  }
  // Cadangan: hanya bagan yang dicetak, dipas ke kertas A4 landscape (tanpa tombol dan judul halaman).
  function printBracket(st){
    const W = Math.ceil(Math.max(st.area.scrollWidth, st.area.offsetWidth, 1));
    const H = Math.ceil(Math.max(st.area.scrollHeight, st.area.offsetHeight, 1));
    // Ukuran kertas mengikuti ukuran bagan (1 px = 0.2646 mm), jadi bagan tercetak penuh dan tidak mengecil.
    const pageStyle = document.createElement("style");
    pageStyle.id = "printPageSize";
    const mmW = (W * 0.2646 + 20).toFixed(1), mmH = (H * 0.2646 + 20).toFixed(1);
    pageStyle.textContent = "@page{size:" + mmW + "mm " + mmH + "mm;margin:10mm}";
    document.head.appendChild(pageStyle);
    document.body.classList.add("printing");
    const done = () => { window.removeEventListener("afterprint", done); pageStyle.remove(); restoreAfterExport(st); };
    window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 250);
  }
  pdfBtn.addEventListener("click", async () => {
    const t = tr();
    const st = {
      savedZoom: zoomLevel,
      wasList: document.body.classList.contains("view-list"),
      area: document.getElementById("exportArea"),
      wrapEl: document.querySelector(".bracket-wrap")
    };
    st.prev = { wrapOverflow: st.wrapEl.style.overflow, areaWidth: st.area.style.width, areaMax: st.area.style.maxWidth, areaOverflow: st.area.style.overflow };
    // Saat Daftar pemain terbuka, bagan disembunyikan. Tampilkan bagan lengkap dulu.
    if (st.wasList){ document.body.classList.remove("view-list"); document.body.classList.add("view-full"); }
    applyZoom(1);
    document.body.classList.add("final-plain");
    // Bagan ada di area yang bisa digulir. Buka penuh supaya semua babak ikut terambil.
    st.wrapEl.style.overflow = "visible";
    st.area.style.width = "max-content";
    st.area.style.maxWidth = "none";
    st.area.style.overflow = "visible";
    pdfBtn.disabled = true;
    pdfBtn.textContent = t.pdfPrep;
    let printing = false, flashMsg = null;
    try {
      if (!window.jspdf || !(window.htmlToImage || window.html2canvas)) throw new Error("library belum siap");
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const fullW = Math.ceil(Math.max(st.area.scrollWidth, st.area.offsetWidth, st.wrapEl.scrollWidth + st.wrapEl.getBoundingClientRect().left - st.area.getBoundingClientRect().left));
      const fullH = Math.ceil(Math.max(st.area.scrollHeight, st.area.offsetHeight));
      // Skala menyesuaikan ukuran bagan. Canvas yang terlalu besar (terutama di HP) bisa terpotong atau kosong.
      const scale = Math.max(1, Math.min(2, Math.sqrt(12000000 / (fullW * fullH))));
      const canvas = await window.padelSnap(st.area, {
        backgroundColor: getComputedStyle(document.body).backgroundColor, scale,
        width: fullW, height: fullH,
        windowWidth: Math.max(fullW + 40, 1100), windowHeight: Math.max(fullH + 40, 900),
        scrollX: 0, scrollY: -window.scrollY
      });
      const { jsPDF } = window.jspdf;
      // Ukuran halaman mengikuti ukuran bagan (satu halaman, tanpa A4).
      const margin = 10;
      const pxToMm = 25.4 / 96 / scale;
      const contentW = canvas.width * pxToMm;
      const contentH = canvas.height * pxToMm;
      const pageW = contentW + margin * 2;
      const pageH = contentH + margin * 2;
      const pdf = new jsPDF({ orientation: pageW > pageH ? "landscape" : "portrait", unit: "mm", format: [pageW, pageH] });
      const img = canvas.toDataURL("image/jpeg", 0.95);
      pdf.addImage(img, "JPEG", margin, margin, contentW, contentH);
      if (downloads){
        await downloads.save({ filename: "bagan-padel.pdf", data: pdf.output("arraybuffer") });
      } else {
        pdf.save("bagan-padel.pdf");
      }
      flashMsg = t.pdfDone;
    } catch (err) {
      printing = true;
      pdfBtn.textContent = t.pdfFallback;
      printBracket(st);
    } finally {
      if (!printing){
        restoreAfterExport(st);
        if (flashMsg) pdfBtn.textContent = flashMsg;
        setTimeout(() => { pdfBtn.textContent = tr().pdf; pdfBtn.disabled = false; }, 1500);
      }
    }
  });

  // Zoom bagan (50% sampai 200%). Saat export, zoom dikembalikan ke 100% agar PDF rapi.
  let zoomLevel = 1;
  // Geser kiri (‹) memperbesar bagan, geser kanan (›) memperkecil bagan. Slider juga begitu: kiri besar, kanan kecil.
  function applyZoom(z){
    zoomLevel = Math.min(2, Math.max(0.5, Math.round((z ?? zoomLevel) * 10) / 10));
    document.querySelectorAll(".bracket-wrap, .third-area").forEach(el => { el.style.zoom = zoomLevel === 1 ? "" : String(zoomLevel); });
    paintSlide();
  }
  const slideBar = document.getElementById("slideBar");
  // Nilai slider 50 = zoom 200%, 150 = 100%, 200 = 50%.
  function paintSlide(){ slideBar.value = String(Math.round((2.5 - zoomLevel) * 100)); }
  slideBar.addEventListener("input", () => applyZoom(2.5 - Number(slideBar.value) / 100));
  document.getElementById("zoomOut").addEventListener("click", () => applyZoom(zoomLevel + 0.1));
  document.getElementById("zoomIn").addEventListener("click", () => applyZoom(zoomLevel - 0.1));
  document.getElementById("zoomReset").addEventListener("click", () => applyZoom(1));
  paintSlide();

  // Penyimpanan otomatis di browser (localStorage). Data tetap ada saat halaman dibuka lagi.
  let curPage = 0;
  const PAGE_COUNT = 5;
  function storeKey(){ return curPage ? "padelState:" + (curPage + 1) : "padelState"; }
  function saveState(){
    try {
      const snap = JSON.stringify({
        v: 1, oddMode, tournamentName, split: stageN,
        names: S.names.slice(0, S.n), defaults: S.defaults,
        rounds: S.rounds.map(r => r.map(m => m.ev)),
        pre: S.pre.map(m => m.ev), third: S.third.ev, who: whoMap(),
        roster, teamInfo, mi: matchInfo
      });
      // Riwayat Batal/Ulang mencakup bagan dan skor semua tipe (skor selain Tim disimpan terpisah).
      const full = "[" + snap + "," + JSON.stringify(amSlice()) + "]";
      if (!restoring && lastSnap !== null && !histSame(lastSnap, full)){
        hist.past.push(lastSnap);
        if (hist.past.length > 100) hist.past.shift();
        hist.future = [];
      }
      lastSnap = full;
      localStorage.setItem(storeKey(), snap);
    } catch (err) {}
    paintHist();
  }
  // Skor tipe selain Tim untuk halaman bagan yang sedang dibuka.
  function amPageKey(){ return new RegExp("^" + curPage + "(s\\d)?[@|]"); }
  function amSlice(){
    const st = amStore(), re = amPageKey(), out = {};
    Object.keys(st).forEach(k => { if (re.test(k)) out[k] = st[k]; });
    return out;
  }
  // Jam bawaan dan urutan acak yang diisi otomatis bukan perubahan pengguna, jadi tidak menjadi langkah Batal.
  function histSame(was, now){
    if (was === now) return true;
    const [a, aAm] = JSON.parse(was), [b, bAm] = JSON.parse(now);
    const aMi = a.mi || {}, bMi = b.mi || {};
    Object.keys(bMi).forEach(k => { if (!(k in aMi)) delete bMi[k]; });
    Object.keys(bAm).forEach(k => { if (k.endsWith("|order") && !(k in aAm)) delete bAm[k]; });
    return JSON.stringify([a, aAm]) === JSON.stringify([b, bAm]);
  }
  function paintHist(){
    const u = document.getElementById("undoBtn"), r = document.getElementById("redoBtn");
    if (u) u.disabled = !hist.past.length;
    if (r) r.disabled = !hist.future.length;
  }
  function applySnap(full){
    restoring = true;
    try {
      const [snap, am] = JSON.parse(full);
      localStorage.setItem(storeKey(), JSON.stringify(snap));
      const st = amStore(), re = amPageKey();
      Object.keys(st).forEach(k => { if (re.test(k)) delete st[k]; });
      amSave(Object.assign(st, am));
      loadState();
      saveMI();
      paintOdd();
      render();
      renderRoster();
      paintThird(); paintStage();
      applyTitle();
    } finally { restoring = false; }
    paintHist();
  }
  function undo(){
    if (!hist.past.length || amCur) return;
    hist.future.push(lastSnap);
    applySnap(hist.past.pop());
  }
  function redo(){
    if (!hist.future.length || amCur) return;
    hist.past.push(lastSnap);
    applySnap(hist.future.pop());
  }
  document.getElementById("undoBtn").addEventListener("click", undo);
  document.getElementById("redoBtn").addEventListener("click", redo);
  document.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const tg = e.target;
    if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
    const k = e.key.toLowerCase();
    if (k === "z" && !e.shiftKey){ e.preventDefault(); undo(); }
    else if (k === "y" || (k === "z" && e.shiftKey)){ e.preventDefault(); redo(); }
  });
  function loadState(){
    let data = null;
    try { data = JSON.parse(localStorage.getItem(storeKey()) || "null"); } catch (err) { data = null; }
    if (!data || data.v !== 1 || !Array.isArray(data.names) || !data.names.length) return;
    oddMode = data.oddMode === "play" ? "play" : "bye";
    if (typeof data.tournamentName === "string" && data.tournamentName) tournamentName = data.tournamentName;
    stageN = Number(data.split) === 1 ? 2 : ([2, 4].includes(Number(data.split)) ? Number(data.split) : 0);
    const fresh = build(data.names, data.defaults, oddMode);
    const sameShape = Array.isArray(data.rounds) && Array.isArray(data.pre)
      && fresh.rounds.length === data.rounds.length
      && fresh.rounds.every((r, k) => r.length === data.rounds[k].length)
      && fresh.pre.length === data.pre.length;
    if (sameShape){
      fresh.rounds.forEach((r, k) => r.forEach((m, i) => { m.ev = data.rounds[k][i] || []; }));
      fresh.pre.forEach((m, j) => { m.ev = data.pre[j] || []; });
      fresh.third.ev = data.third || [];
      const who = data.who && typeof data.who === "object" ? data.who : {};
      fresh.rounds.forEach((r, k) => r.forEach((m, i) => { if (typeof who[`${k}:${i}`] === "string") m.who = who[`${k}:${i}`]; }));
      if (typeof who.third === "string") fresh.third.who = who.third;
    }
    S = fresh;
    if (data.roster && Array.isArray(data.roster.slots)) roster = data.roster;
    if (data.teamInfo && typeof data.teamInfo === "object") teamInfo = data.teamInfo;
    if (data.mi && typeof data.mi === "object") matchInfo = data.mi;
  }

  function resetState(){
    stageN = 0;
    S = build(DEFAULT8, undefined, oddMode);
    roster = defaultRoster("ganda", 8);
    teamInfo = {};
    activeCat = null;
    tournamentName = tr().defaultTitle;
  }
  function paintPages(){
    document.querySelectorAll(".page-switch [data-page]").forEach(b => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.page) === curPage));
    });
  }
  let matchInfo = {};
  function nowHM(){ const d = new Date(); return String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0"); }
  function loadMI(){
    try { spinPicked = Number(localStorage.getItem(storeKey() + ":spinPicked")) || 0; } catch (err) { spinPicked = 0; }
    try { matchInfo = JSON.parse(localStorage.getItem(storeKey() + ":mi") || "{}") || {}; } catch (err) { matchInfo = {}; }
    try { activeCat = localStorage.getItem(storeKey() + ":cat") || null; } catch (err) { activeCat = null; }
    if (!["junior", "dewasa", "veteran"].includes(activeCat)) activeCat = null;
    paintCat();
    let loc = ""; try { loc = localStorage.getItem(storeKey() + ":loc") || ""; } catch (err) {}
    document.getElementById("locInput").value = loc;
    let sched = ""; try { sched = localStorage.getItem(storeKey() + ":sched") || ""; } catch (err) {}
    document.getElementById("schedInput").value = sched;
  }
  function tickClock(){
    const now = new Date(), loc = lang === "en" ? "en-GB" : "id-ID";
    try {
      // Tulis hanya jika nilainya berubah, supaya tidak memicu pengamat perubahan terus-menerus (jam berkedip).
      const tEl = document.getElementById("clockTime"), dEl = document.getElementById("clockDate");
      const tTxt = now.toLocaleTimeString(loc, { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false, timeZoneName:"short" });
      const dTxt = now.toLocaleDateString(loc, { weekday:"long", day:"numeric", month:"long", year:"numeric" });
      if (tEl && tEl.textContent !== tTxt) tEl.textContent = tTxt;
      if (dEl && dEl.textContent !== dTxt) dEl.textContent = dTxt;
    } catch (err) {}
  }
  function saveMI(){ try { localStorage.setItem(storeKey() + ":mi", JSON.stringify(matchInfo)); } catch (err) {} }
  function courtOpts(){ const n = setup.courts || 20; return Array.from({ length: n }, (_, i) => i + 1); }
  // Tanggal disimpan sebagai YYYY-MM-DD. Pilihannya hari, bulan, dan tahun (bisa digulir).
  function todayISO(){
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }
  function monthNames(){
    return lang === "en"
      ? ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
      : ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  }
  function dateSelects(key, iso){
    const [yy, mm, dd] = iso.split("-").map(Number);
    const t = tr();
    const nowY = new Date().getFullYear();
    let years = []; for (let y = nowY - 5; y <= nowY + 10; y++) years.push(y);
    if (!years.includes(yy)) years.push(yy);
    years.sort((a, b) => a - b);
    const days = Array.from({ length: 31 }, (_, i) => i + 1).map(d => `<option value="${d}"${d === dd ? " selected" : ""}>${d}</option>`).join("");
    const months = monthNames().map((n, i) => `<option value="${i+1}"${i+1 === mm ? " selected" : ""}>${n}</option>`).join("");
    const yrs = years.map(y => `<option value="${y}"${y === yy ? " selected" : ""}>${y}</option>`).join("");
    return `<div class="mi-date" data-mi="${key}"><select class="mi-date-sel mi-d" data-mi="${key}" aria-label="${t.dateLabel} ${t.dayLabel}">${days}</select><select class="mi-date-sel mi-m" data-mi="${key}" aria-label="${t.dateLabel} ${t.monthLabel}">${months}</select><select class="mi-date-sel mi-y" data-mi="${key}" aria-label="${t.dateLabel} ${t.yearLabel}">${yrs}</select></div>`;
  }
  function miFrom(ms, court){
    const at = new Date(ms), z = v => String(v).padStart(2, "0");
    return { date: `${at.getFullYear()}-${z(at.getMonth() + 1)}-${z(at.getDate())}`, time: `${z(at.getHours())}:${z(at.getMinutes())}`, court };
  }
  // Ronde tipe non-Tim baru muncul setelah ronde sebelumnya selesai. Rencana jadwal disimpan supaya
  // ronde yang menyusul langsung mendapat jam dan lapangan yang benar.
  function amPlanMake(start, dur, rest, courts){
    const keep = amStg, counts = S.split ? amCounts() : [amCount()], per = [], team = AM_CFG[setup.type].team;
    let rounds = 0;
    counts.forEach((n, i) => {
      amSetStage(S.split ? i + 1 : 0);
      const units = setup.type === "rr" ? n : team ? Math.floor(n / 2) : n;
      per.push(team ? Math.floor(units / 2) : Math.floor(n / 4));
      const kr = amStore()[`${amPg()}|kingR`], full = team ? units - 1 + units % 2 : n - 1;
      const R = setup.type === "king" ? ([6, 10, 15, 20].includes(kr) ? kr : 6) : setup.type === "rr" && setup.rrRounds > 0 ? Math.min(full, setup.rrRounds) : full;
      rounds = Math.max(rounds, R + (team && units >= 4 ? 2 : 0));
    });
    amSetStage(keep);
    return { sig: amSig(), n: amCount(), start, dur, rest, courts, per, rounds };
  }
  function amPlanSlot(key){
    const p = matchInfo._plan, q = /^am:(\d+):(\d+):(\d+)$/.exec(key);
    if (!p || !p.per || !q || p.sig !== amSig() || p.n !== amCount()) return null;
    const stg = +q[1], r = +q[2], m = +q[3];
    const len = cnt => Math.ceil(cnt / p.courts) * p.dur + p.rest;
    const total = p.per.reduce((a, b) => a + b, 0);
    let at = p.start, idx = m;
    if (stg === 5){
      at += p.rounds * len(total);
      (p.per.length === 2 ? [2, 1] : [4, 2, 1]).slice(0, r).forEach(c => { at += len(c); });
    } else {
      at += r * len(total);
      if (stg) idx += p.per.slice(0, stg - 1).reduce((a, b) => a + b, 0);
    }
    return miFrom(at + Math.floor(idx / p.courts) * p.dur, idx % p.courts + 1);
  }
  function miHtml(key){
    if (!matchInfo[key]){ matchInfo[key] = amPlanSlot(key) || { time: nowHM(), court: 1, date: todayISO() }; saveMI(); }
    const m = matchInfo[key];
    const time = m.time || nowHM(), court = m.court || 1, date = m.date || todayISO();
    return `${dateSelects(key, date)}<div class="mi" data-mi="${key}"><div class="mi-half"><input class="mi-time" type="time" value="${esc(time)}" aria-label="Jam"></div><div class="mi-line" aria-hidden="true"></div><div class="mi-half"><span class="mi-court">${tr().courtLabel}</span><select class="mi-num" aria-label="Court">${courtOpts().map(n => `<option value="${n}"${n === court ? " selected" : ""}>${n}</option>`).join("")}</select></div></div>`;
  }
  function switchPage(i){
    if (i === curPage) return;
    const dir = i > curPage ? "slide-in-l" : "slide-in-r";
    saveState();
    curPage = i;
    try { localStorage.setItem("padelPage", String(i)); } catch (err) {}
    resetState();
    loadState();
    loadMI();
    try { thirdOn = localStorage.getItem(storeKey() + ":third3") === "1"; } catch (err) { thirdOn = false; }
    hist = { past: [], future: [] }; lastSnap = null;
    paintThird(); paintStage();
    paintPages();
    applyTitle();
    render();
    renderRoster();
    slideIn(document.getElementById("exportArea"), dir);
  }

  // Daftar pemain: tiap tim berisi 2 pemain (ganda) atau 1 pemain (solo), dengan gender dan rank.
  const RANKS = ["bronze", "silver", "gold", "platinum"];
  const RANK_NAMES = { bronze:"Bronze", silver:"Silver", gold:"Gold", platinum:"Platinum" };
  const RANK_VAR = { bronze:"--bronze", silver:"--silver", gold:"--gold", platinum:"--platinum" };
  const RANK_LETTER = { bronze:"B", silver:"S", gold:"G", platinum:"P" };
  function medalSvg(rank){
    if (!rank) return '<span class="medal-slot" aria-hidden="true"></span>';
    const c = `var(${RANK_VAR[rank]})`;
    return `<svg class="medal" viewBox="0 0 26 26" aria-hidden="true"><path d="M7 1h5l-1 7H8z" style="fill:${c};opacity:.6"/><path d="M14 1h5l-1 7h-3z" style="fill:${c};opacity:.6"/><circle cx="13" cy="16" r="9" style="fill:${c};stroke:var(--night);stroke-width:1.5"/><text class="medal-txt" x="13" y="20" text-anchor="middle">${RANK_LETTER[rank]}</text></svg>`;
  }
  function defaultRoster(mode, teams){
    const count = mode === "ganda" ? teams * 2 : teams;
    return { mode, teams, slots: Array.from({ length: count }, (_, i) => ({ name: `Pemain ${i+1}`, gender: null, rank: null, cat: null })) };
  }
  let roster = defaultRoster("ganda", 8);
  let customMode = "ganda";
  let pickHandler = null;
  function genderLabel(g){ return "G"; }
  function rankLabel(r){ return "R"; }
  function modeLabel(m){ return m === "ganda" ? tr().ganda : tr().solo; }
  function teamLabel(i){
    const per = roster.mode === "ganda" ? 2 : 1;
    return roster.slots.slice(i * per, i * per + per).map(s => (s.name || "").trim() || "?").join(" / ");
  }
  function updateRosterMeta(){
    document.getElementById("rosterMeta").textContent = `${modeLabel(roster.mode)}, ${roster.teams} ${tr().team}`;
  }
  // Mixicano: jumlah laki-laki dan perempuan harus sama, dan semua pemain punya gender.
  function mixStatus(){
    const sl = roster.slots, L = sl.filter(x => x.gender === "L").length, P = sl.filter(x => x.gender === "P").length;
    const ok = sl.length >= 4 && L + P === sl.length && L === P;
    return { ok, L, P, solo: roster.mode === "solo" };
  }
  function paintMixRoster(){
    if (setup.type !== "mixicano"){ document.getElementById("rosterDone").hidden = false; return; }
    const st = mixStatus();
    document.getElementById("rosterDone").hidden = !st.ok;
    const meta = document.getElementById("rosterMeta");
    if (!st.ok) meta.textContent = (lang === "en" ? "Mixicano: men and women must be equal (set every player's gender). Men " : "Mixicano: laki-laki dan perempuan harus sama (isi gender semua pemain). Laki-laki ") + st.L + ", " + (lang === "en" ? "women " : "perempuan ") + st.P + ".";
  }
  function renderRoster(){
    paintPair();
    const per = roster.mode === "ganda" ? 2 : 1;
    const t = tr();
    let h = "";
    for (let i = 0; i < roster.teams; i++){
      let players = "";
      for (let p = 0; p < per; p++){
        const idx = i * per + p, s = roster.slots[idx];
        players += `<div class="pl"><span class="pl-icons">${medalSvg(s.rank)}${genderSvg(s.gender) || '<span class="gicon-slot" aria-hidden="true"></span>'}</span><input class="field" data-idx="${idx}" value="${esc(s.name)}" maxlength="40" aria-label="${t.playerName} ${idx+1}"><button class="pl-btn${s.gender ? " set" : ""}" type="button" aria-label="${t.genderPick}" data-act="gender" data-idx="${idx}">${genderLabel(s.gender)}</button><button class="pl-btn${s.rank ? " set" : ""}" type="button" aria-label="${t.rankPick}" data-act="rank" data-idx="${idx}">${rankLabel(s.rank)}</button></div>`;
      }
      h += `<div class="tr"><span class="tr-no">${i+1}</span><div class="tr-players">${players}</div></div>`;
    }
    document.getElementById("rosterList").innerHTML = h;
    updateRosterMeta();
    paintMixRoster();
    saveState();
  }
  function openRoster(){
    renderRoster();
    document.getElementById("rosterScrim").hidden = false;
    document.getElementById("rosterDone").focus();
  }
  function closeRoster(){ document.getElementById("rosterScrim").hidden = true; }
  function openPick(title, options, current, onPick){
    pickHandler = onPick;
    document.getElementById("pickTitle").textContent = title;
    document.getElementById("pickOpts").innerHTML = options.map(o => `<button class="pick-opt" type="button" data-val="${o.value}" aria-pressed="${o.value === (current || "")}">${o.icon || ""}<span>${esc(o.label)}</span></button>`).join("");
    document.getElementById("pickScrim").hidden = false;
    document.querySelector("#pickOpts button").focus();
  }
  function closePick(){
    document.getElementById("pickScrim").hidden = true;
    pickHandler = null;
  }
  function paintCustom(){
    document.getElementById("customGanda").setAttribute("aria-pressed", String(customMode === "ganda"));
    document.getElementById("customSolo").setAttribute("aria-pressed", String(customMode === "solo"));
  }
  function openCustom(){
    customMode = roster.mode;
    document.getElementById("customTeams").value = roster.teams;
    document.getElementById("customErr").textContent = "";
    paintCustom();
    document.getElementById("customScrim").hidden = false;
  }
  function closeCustom(){ document.getElementById("customScrim").hidden = true; }
  function applyCustom(){
    const v = Number(document.getElementById("customTeams").value);
    if (!Number.isInteger(v) || v < 1 || v > 50){
      document.getElementById("customErr").textContent = tr().countErr;
      return;
    }
    const per = customMode === "ganda" ? 2 : 1;
    const old = roster.slots;
    const slots = Array.from({ length: v * per }, (_, i) => old[i] ? { ...old[i] } : { name: `Pemain ${i+1}`, gender: null, rank: null, cat: null });
    roster = { mode: customMode, teams: v, slots };
    closeCustom();
    renderRoster();
  }
  // Selesai: daftar pemain menjadi nama tim di bagan.
  function applyRosterToBracket(){
    const seenNames = new Set(), duplicates = new Set();
    roster.slots.forEach(s => {
      const name = String(s.name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
      if (!name || /^pemain\s+\d+$/i.test(name)) return;
      if (seenNames.has(name)) duplicates.add(String(s.name).trim());
      seenNames.add(name);
    });
    const warning = document.getElementById("rosterValidation");
    warning.hidden = duplicates.size === 0;
    warning.textContent = duplicates.size ? (lang === "en" ? "Duplicate player names: " : "Nama pemain duplikat: ") + [...duplicates].join(", ") : "";
    if (duplicates.size) return;
    // Skor lama hanya berlaku jika jumlah dan urutan pemain tetap (mengganti ejaan nama tidak menghapus skor).
    const nowNames = roster.slots.map(s => String(s.name || "").trim());
    const was = roster.applied || nowNames.map((_, i) => `Pemain ${i + 1}`);
    const moved = nowNames.some((nm, i) => nm !== was[i] && was.includes(nm));
    const reorder = was.length !== nowNames.length || (roster.appliedMode || "ganda") !== roster.mode || moved || !!roster.keepPairs || S.n !== roster.teams;
    if (reorder){ if (pageHasScores()) scoreNote("wipe"); amClearPage(); }
    roster.applied = nowNames; roster.appliedMode = roster.mode; delete roster.keepPairs;
    const names = Array.from({ length: roster.teams }, (_, i) => teamLabel(i));
    const per = roster.mode === "ganda" ? 2 : 1;
    teamInfo = {};
    names.forEach((label, i) => {
      teamInfo[label] = roster.slots.slice(i * per, i * per + per).map(s => ({ name: (s.name || "").trim() || "?", gender: s.gender, rank: s.rank, cat: s.cat }));
    });
    if (reorder) S = build(names, undefined, oddMode);
    else { names.forEach((nm, i) => { S.names[i] = nm; }); S.defaults = [...names]; }
    render();
    playIntro();
    spinEl("spinInput").value = rosterNamesForSpin().join("\n");
    spinPicked = 0; saveSpinPicked();
    saveSpin();
    paintWheel();
    closeRoster();
  }

  // Spin: roda acak untuk memilih satu nama dari daftar (maksimal 100 nama).
  const SPIN_MAX = 100;
  let spinAngle = 0, spinBusy = false, spinPicked = 0;
  const spinEl = id => document.getElementById(id);
  // Slot kosong: nama masih kosong atau masih nama bawaan "Pemain N".
  function emptySlots(){
    const out = [];
    roster.slots.forEach((s, i) => { const nm = (s.name || "").trim(); if (!nm || /^Pemain \d+$/.test(nm)) out.push(i); });
    return out;
  }
  function rawSpinLines(){ return spinEl("spinInput").value.split(/\n/).map(x => x.trim()).filter(Boolean); }
  function paintSpinList(){
    const box = document.getElementById("spinList"); if (!box) return;
    box.innerHTML = rawSpinLines().map(nm => { const sl = roster.slots.find(x => x.name === nm); return `<div class="spin-row"><span class="spin-nm">${esc(nm)}</span><span class="pl-ic">${sl ? genderSvg(sl.gender) + medalSvg(sl.rank) : ""}</span></div>`; }).join("");
  }
  let spinKeepPairs = (() => { try { return localStorage.getItem("padelSpinPairs") === "1"; } catch (e) { return false; } })();
  // Entri roda. Keep pairs: pasangan roster (slot 2k dan 2k+1) jadi satu entri. Mixicano: laki-laki dulu, lalu perempuan.
  function spinEntries(){
    const lines = rawSpinLines().slice(0, SPIN_MAX);
    const gender = nm => { const sl = roster.slots.find(x => (x.name || "").trim() === nm); return sl ? sl.gender : null; };
    const isMix = setup.type === "mixicano" || setup.type === "teammex";
    if (spinKeepPairs && roster.mode === "ganda"){
      const used = new Set(), out = [];
      for (let k = 0; k + 1 < roster.slots.length; k += 2){
        const a = (roster.slots[k].name || "").trim(), b = (roster.slots[k + 1].name || "").trim();
        if (a && b && a !== b && lines.includes(a) && lines.includes(b) && !used.has(a) && !used.has(b)){
          out.push({ label: a + " / " + b, names: [a, b] }); used.add(a); used.add(b);
        }
      }
      lines.forEach(nm => { if (!used.has(nm)){ used.add(nm); out.push({ label: nm, names: [nm] }); } });
      return out;
    }
    let list = lines;
    if (isMix){
      const men = lines.filter(nm => gender(nm) === "L"), women = lines.filter(nm => gender(nm) === "P");
      list = men.length ? men : (women.length ? women : lines);
    }
    return list.map(nm => ({ label: nm, names: [nm] }));
  }
  // Nama dari daftar pemain yang sudah ditentukan (bukan nama bawaan) masuk ke kotak Spin.
  function rosterNamesForSpin(){
    return roster.slots.map(s => (s.name || "").trim()).filter(nm => nm && !/^Pemain \d+$/.test(nm));
  }
  // Nama terpilih langsung masuk ke bagan. Skor yang sudah ada tetap, hanya nama tim yang berubah.
  function saveSpinPicked(){ try { localStorage.setItem(storeKey() + ":spinPicked", String(spinPicked)); } catch (e) {} }
  function syncBracketNames(){
    saveSpinPicked();
    const per = roster.mode === "ganda" ? 2 : 1;
    teamInfo = {};
    for (let i = 0; i < S.n; i++){
      const label = teamLabel(i);
      teamInfo[label] = roster.slots.slice(i * per, i * per + per).map(s => ({ name: (s.name || "").trim() || "?", gender: s.gender, rank: s.rank, cat: s.cat }));
      S.names[i] = label;
    }
    roster.applied = roster.slots.map(s => String(s.name || "").trim()); roster.appliedMode = roster.mode;
    render();
  }
  let spinN = 0;
  // Warna irisan yang sedang berada di bawah penunjuk (sama dengan urutan warna di roda).
  function spinHueAt(ang, n){
    if (!n) return 40;
    const step = 360 / n;
    const rel = (((-ang) % 360) + 360) % 360;
    const idx = Math.min(n - 1, Math.floor(rel / step));
    return Math.round((idx * 137.508) % 360);
  }
  function flickPtr(){
    const el = document.getElementById("spinPtr");
    if (!el || !el.animate || false) return;
    el.animate([{ transform: "rotate(-18deg)" }, { transform: "rotate(0deg)" }], { duration: 150, easing: "ease-out" });
  }
  function paintPointer(ang){
    const el = document.getElementById("spinPtr");
    if (el) el.setAttribute("fill", `hsl(${spinHueAt(ang, spinN)} 80% 60%)`);
  }
  function paintNext(){
    const el = spinEl("spinNext"); if (!el) return;
    const en = lang === "en";
    el.textContent = `${en ? "Next" : "Berikutnya"}: STAGE ${"ABCD"[spinPickNo % 4]}`;
  }
  function paintWheel(){
    paintNext();
    paintSpinList();
    const t = tr();
    const names = spinEntries().map(e => e.label), n = names.length;
    spinEl("spinCount").textContent = `${n} / ${SPIN_MAX}`;
    spinEl("spinResult").textContent = n < 1 ? t.spinMin : "";
    spinEl("spinGo").disabled = n < 1 || spinBusy || spinSeqPending || !spinEl("spinPop").hidden;
    const R = 100;
    let segs = "";
    if (n === 0){
      segs = `<circle r="${R}" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>`;
    } else if (n === 1){
      segs = `<circle r="${R}" fill="hsl(40 65% 82%)"/><text x="0" y="5" text-anchor="middle" font-size="16" fill="#03100e">${esc(names[0])}</text>`;
    } else {
      const step = 360 / n;
      for (let i = 0; i < n; i++){
        const a0 = (-90 + i * step) * Math.PI / 180, a1 = (-90 + (i + 1) * step) * Math.PI / 180;
        const x0 = R * Math.cos(a0), y0 = R * Math.sin(a0), x1 = R * Math.cos(a1), y1 = R * Math.sin(a1);
        const hue = Math.round((i * 137.508) % 360);
        const mid = -90 + (i + 0.5) * step;
        const fs = n > 60 ? 5 : n > 30 ? 7 : n > 15 ? 9 : n > 8 ? 11 : 13;
        const shortOf = t => esc(t.length > 16 ? t.slice(0, 15) + "…" : t);
        const parts = names[i].split(" / ");
        segs += `<path d="M0 0 L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="hsl(${hue} 72% 74%)" stroke="#ffffff" stroke-opacity=".9" stroke-width=".8" data-i="${i}"/>`;
        const lblStyle = `font-size:${fs}px;font-family:var(--body-sport);font-weight:700`;
        if (n <= 40 && parts.length === 2) segs += `<text transform="rotate(${mid.toFixed(2)})" text-anchor="end" style="${lblStyle}" fill="#03100e"><tspan x="92" y="${(-fs * 0.55).toFixed(2)}">${shortOf(parts[0])}</tspan><tspan x="92" dy="${(fs * 1.1).toFixed(2)}">${shortOf(parts[1])}</tspan></text>`;
        else if (n <= 40) segs += `<text transform="rotate(${mid.toFixed(2)})" x="92" y="${(fs * 0.35).toFixed(2)}" text-anchor="end" style="${lblStyle}" fill="#03100e">${shortOf(names[i])}</text>`;
      }
    }
    spinEl("spinPairs").setAttribute("aria-pressed", String(spinKeepPairs));
    /* Keterangan mode ganda di spin */
    const note = spinEl("spinNote"), enN = lang === "en";
    if (roster.mode === "ganda"){
      note.hidden = false;
      note.textContent = spinKeepPairs
        ? (enN ? "Doubles mode: each pair is one entry and leaves the wheel together." : "Mode ganda: satu pasangan dihitung satu entri dan keluar bersamaan.")
        : (enN ? "Doubles mode: players spin one by one. Turn on Keep pairs to spin by pair." : "Mode ganda: pemain diputar satu per satu. Aktifkan Keep pairs untuk memutar per pasangan.");
    } else {
      note.hidden = true; note.textContent = "";
    }
    spinN = n;
    const defs = `<defs>
      <linearGradient id="woodRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b98550"/><stop offset=".5" stop-color="#7a4a22"/><stop offset="1" stop-color="#c79a62"/></linearGradient>
      <filter id="woodGrain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.015 0.35" numOctaves="3" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.18  0 0 0 0 0.06  0 0 0 -2.2 1.35"/></filter>
      <clipPath id="wheelClip"><circle r="104"/></clipPath>
      <linearGradient id="rimG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3d38"/><stop offset="1" stop-color="#03100e"/></linearGradient>
      <filter id="rimShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".35"/></filter>
      <radialGradient id="hubG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e8c08a"/><stop offset="1" stop-color="#7a4a22"/></radialGradient>
      <linearGradient id="pointerG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4ffb0"/><stop offset="1" stop-color="#b8e000"/></linearGradient>
    </defs>`;
    const wood = `<circle r="108" fill="url(#rimG)" filter="url(#rimShadow)"/><circle r="104" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.2"/>`;
    const grain = "";
    const hub = `<circle r="15" fill="#0B1F1C" stroke="#D4F53C" stroke-width="2"/><circle r="5" fill="#D4F53C"/>`;
    const pointer = `<g transform="translate(0,-88) rotate(90)"><path id="spinPtr" d="M0 0 C-6 -4 -18 -12 -23 -11 Q-26 -10 -23 -6 Q-21 -3 -22 0 Q-21 3 -23 6 Q-26 10 -23 11 C-18 12 -6 4 0 0 Z" fill="hsl(${spinHueAt(spinAngle, n)} 80% 60%)" stroke="#03100e" stroke-width="3" stroke-linejoin="round"/></g>`;
    spinEl("spinWheel").innerHTML = `${defs}${wood}<g id="spinG" style="transform:rotate(${spinAngle}deg)">${segs}${grain}</g>${hub}${pointer}`;
  }
  function saveSpin(){ try { localStorage.setItem("padelSpin", spinEl("spinInput").value); } catch (err) {} }
  function openSpin(){
    spinEl("spinScrim").hidden = false;
    paintWheel();
    spinEl("spinInput").focus();
  }
  function closeSpin(){ spinEl("spinScrim").hidden = true; }
  // Bunyi putaran spin: tik pendek tiap slot lewat, dibuat langsung di browser (tanpa file audio).
  let spinAC = null;
  function spinTick(vol, freq){
    if (localStorage.getItem("padelMute") === "1") return; /* ikut tombol Suara */
    try {
      if (!spinAC) spinAC = new (window.AudioContext || window.webkitAudioContext)();
      if (spinAC.state === "suspended") spinAC.resume();
      const t = spinAC.currentTime;
      padelHit(spinAC, t, freq ? 0.22 : Math.min(0.12, vol), freq ? 1.12 : 0.9);
    } catch (e) {}
  }
  let spinPickNo = 0, spinPopT = 0, spinOrig = null, spinHalf = null, spinSeqPending = false, spinTeamPend = null;
  // Bunyi "VS" ala game fighting: hentakan bas, desis noise, dan sapuan nada tinggi (dibuat di browser).
  function spinSpeak(text){
    if (localStorage.getItem("padelMute") === "1") return;
    try {
      if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) return;
      speechSynthesis.cancel();
      const en = lang === "en";
      const spoken = String(text).replace(/^STAGE\s+([A-D])/i, en ? "Stage $1" : "Babak $1").replace(/\s+vs\.?\s+/i, en ? " versus " : " melawan ");
      const u = new SpeechSynthesisUtterance(spoken);
      u.lang = en ? "en-US" : "id-ID"; u.rate = 0.94; u.pitch = 1.02; u.volume = 0.88;
      const allVoices = speechSynthesis.getVoices();
      const voices = allVoices.filter(v => v.lang && v.lang.toLowerCase().startsWith(en ? "en" : "id"));
      // Pilih suara natural/premium bila sistem menyediakannya; hindari memilih voice hanya berdasarkan gender.
      const candidates = voices.length ? voices : allVoices;
      const pick = candidates.find(v => /natural|neural|premium|enhanced|siri|google/i.test(v.name)) || candidates.find(v => v.default) || candidates[0];
      if (pick) u.voice = pick;
      setTimeout(() => speechSynthesis.speak(u), 350);
    } catch (e) {}
  }
  function spinVsSound(){
    if (localStorage.getItem("padelMute") === "1") return;
    try {
      if (!spinAC) spinAC = new (window.AudioContext || window.webkitAudioContext)();
      if (spinAC.state === "suspended") spinAC.resume();
      const t = spinAC.currentTime;
      // Dua pukulan volley dan bunyi kemenangan ringan.
      padelHit(spinAC, t, 0.34, 0.9); padelHit(spinAC, t + 0.16, 0.34, 1.2);
      const o = spinAC.createOscillator(), g = spinAC.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(660, t + 0.22); o.frequency.exponentialRampToValueAtTime(990, t + 0.48);
      g.gain.setValueAtTime(0.0001, t + 0.22); g.gain.exponentialRampToValueAtTime(0.16, t + 0.28); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g); g.connect(spinAC.destination); o.start(t + 0.22); o.stop(t + 0.72);
    } catch (e) {}
  }
  function showSpinPop(name, hue, ms, tag){
    const el = spinEl("spinPop"); if (!el) return;
    clearTimeout(spinPopT);
    el.textContent = "";
    if (tag){ const t = document.createElement("small"); t.className = "spin-pop-tag"; t.textContent = tag; el.appendChild(t); }
    const nmEl = document.createElement("span"); nmEl.textContent = name; el.appendChild(nmEl);
    el.style.setProperty("--wh", hue);
    el.hidden = false;
    spinEl("spinGo").disabled = true; /* tombol Spin mati selama pop-up tampil */
    el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    spinPopT = setTimeout(() => {
      el.hidden = true;
      if (!spinSeqPending) spinEl("spinGo").disabled = spinEntries().length < 1 || spinBusy;
    }, ms || 3000);
  }
  spinEl("spinPairs").addEventListener("click", () => {
    if (spinBusy) return;
    spinKeepPairs = !spinKeepPairs;
    try { localStorage.setItem("padelSpinPairs", spinKeepPairs ? "1" : "0"); } catch (e) {}
    paintWheel();
  });
  spinEl("spinReset").addEventListener("click", () => {
    if (spinBusy) return;
    if (spinOrig) spinEl("spinInput").value = spinOrig.join("\n");
    else if (spinPicked > 0) spinEl("spinInput").value = rosterNamesForSpin().join("\n"); // halaman sempat dimuat ulang
    spinPicked = 0; saveSpinPicked();
    spinOrig = null; spinHalf = null; spinTeamPend = null; spinSeqPending = false; spinPickNo = 0; saveSpin(); paintWheel();
    spinEl("spinResult").textContent = "";
    spinEl("spinPop").hidden = true;
  });
  function spinGo(){
    const entries = spinEntries(), n = entries.length;
    if (n < 1 || spinBusy) return;
    // Spin mengacak posisi pemain, jadi skor lama tidak boleh tertinggal di posisi itu.
    if (pageHasScores()){
      if (!window.confirm(lang === "en" ? "Spin rearranges the players, so all scores on this page will be cleared. Continue?" : "Spin mengubah susunan pemain, jadi semua skor di halaman ini akan dikosongkan. Lanjutkan?")) return;
      amClearPage();
      delete roster.keepPairs;
      S = build(S.names.slice(0, S.n), S.defaults, oddMode);
      render();
      scoreNote("wipe");
    }
    if (!spinOrig) spinOrig = rawSpinLines(); /* daftar awal untuk tombol Reset */
    spinBusy = true;
    const w = Math.floor(Math.random() * n);
    const center = -90 + (w + 0.5) * (360 / n);
    const base = ((-90 - center) % 360 + 360) % 360;
    const cur = ((spinAngle % 360) + 360) % 360;
    const d = (base - cur + 360) % 360;
    const reduce = false || n === 1; /* sisa 1 pemain: langsung terpilih */
    const turns = reduce ? 0 : 2160;
    spinAngle = spinAngle + turns + d;
    const g = spinEl("spinWheel").querySelector("#spinG");
    const startA = spinAngle - turns - d, total = turns + d;
    const dur = reduce ? 0 : 10000;
    const seg = 360 / n;
    let lastIdx = Math.floor(startA / seg);
    if (g && reduce) g.style.transform = `rotate(${spinAngle}deg)`;
    spinEl("spinWheel").classList.toggle("spin-glow", !reduce);
    spinEl("spinWheel").classList.toggle("spin-wobble", !reduce);
    if (g && !reduce){
      // Putaran pakai transisi CSS (dijalankan browser, tidak bergantung pada frame animasi),
      // dan tik suara serta warna penunjuk dijadwalkan dari kurva yang sama.
      const ease = x => 1 - Math.pow(1 - x, 4);
      g.style.transition = "none";
      g.style.transform = `rotate(${startA}deg)`;
      void g.getBoundingClientRect();
      g.style.transition = `transform ${dur}ms cubic-bezier(.165,.84,.44,1)`;
      g.style.transform = `rotate(${spinAngle}deg)`;
      let last = Math.floor(startA / seg);
      const N = 600;
      for (let i = 1; i <= N; i++){
        const x = i / N, ang = startA + total * ease(x), idx = Math.floor(ang / seg);
        if (idx !== last){
          last = idx;
          const at = x * dur;
          setTimeout(() => { paintPointer(ang); spinTick(0.12); flickPtr(); }, at);
        }
      }
      setTimeout(() => paintPointer(spinAngle), dur);
    }
    spinEl("spinGo").disabled = true;
    setTimeout(() => {
      spinBusy = false;
      spinEl("spinWheel").classList.remove("spin-glow", "spin-wobble");
      paintPointer(spinAngle);
      const ent = entries[w], pick = ent.label;
      // Nama terpilih keluar dari roda. Pasangan (keep pairs) keluar dua-duanya.
      const lines = rawSpinLines();
      ent.names.forEach(nm => { const k = lines.indexOf(nm); if (k >= 0) lines.splice(k, 1); });
      spinEl("spinInput").value = lines.join("\n");
      saveSpin();
      // Nama terpilih masuk ke posisi bagan berikutnya (dari atas ke bawah).
      let popText = pick, twoStep = null, teamOnly = false;
      ent.names.forEach(nm => {
        const target = spinPicked;
        if (target < roster.slots.length){
          let j = roster.slots.findIndex(sl => (sl.name || "").trim() === nm);
          if (j >= 0){
            [roster.slots[target], roster.slots[j]] = [roster.slots[j], roster.slots[target]];
          } else {
            roster.slots[target].name = nm;
          }
          spinPicked++;
        }
      });
      syncBracketNames();
      renderRoster();
      paintWheel();
      spinEl("spinResult").textContent = `${tr().spinWinner}: ${pick}`;
      // Pick ganjil (1, 3, 5, ...) tampil sebagai nama; pick genap (2, 4, 6, ...) tampil sebagai "pemain vs pemain" dengan pick sebelumnya.
      if (ent.names.length === 1 && roster.mode === "ganda" && !spinKeepPairs){
        // Mode ganda tanpa Keep pairs: pick ganjil tampil nama; pick genap membentuk TIM (dua pemain).
        // Pick ke-2, 6, 10 ...: pop TIM. Pick ke-4, 8 ...: pop TIM, lalu pop "TIM A vs TIM B" dengan bunyi VS.
        const nm = ent.names[0], enT = lang === "en";
        if (spinPicked % 2 === 1){ spinHalf = nm; popText = nm; }
        else {
          const team = `${spinHalf || "?"} ${enT ? "and" : "dan"} ${nm}`, teamPop = `${enT ? "TEAM" : "TIM"} ${team}`;
          spinHalf = null;
          if (spinPicked % 4 === 2){ spinTeamPend = team; popText = teamPop; }
          else { twoStep = { first: teamPop, vs: `${spinTeamPend || "?"} ${enT ? "vs" : "vs"} ${team}` }; spinTeamPend = null; }
        }
      } else if (ent.names.length === 2 && roster.mode === "ganda"){
        // Keep pairs (ganda): satu pick = satu tim. Pick ganjil (1, 3, 5 ...) hanya tampil sebagai TIM.
        // Pick genap (2, 4, 6 ...) tampil TIM, lalu pop "TIM sebelumnya vs TIM ini" dengan bunyi VS.
        const enT = lang === "en";
        const team = `${ent.names[0]} ${enT ? "and" : "dan"} ${ent.names[1]}`, teamPop = `${enT ? "TEAM" : "TIM"} ${team}`;
        const n = Math.round(spinPicked / 2);
        if (n % 2 === 1){ spinTeamPend = team; popText = teamPop; teamOnly = true; }
        else { twoStep = { first: teamPop, vs: `${spinTeamPend || "?"} vs ${team}` }; spinTeamPend = null; }
      } else if (ent.names.length === 1){
        const nm = ent.names[0];
        if (spinPicked % 2 === 1){ spinHalf = nm; popText = nm; }
        else if (spinHalf){ twoStep = { first: nm, vs: `${spinHalf} vs ${nm}` }; spinHalf = null; }
      }
      const pickHue = Math.round((w * 137.508) % 360);
      spinPickNo++; paintNext();
      const pickTag = `STAGE ${"ABCD"[(spinPickNo - 1) % 4]}`;
      if (twoStep){
        // Pop-up VS dihilangkan: hanya nama pick ini yang tampil dan dibacakan.
        showSpinPop(twoStep.first, pickHue, 3000, pickTag);
        spinTick(0.6, 660); spinSpeak(pickTag + ", " + twoStep.first);
      } else {
        showSpinPop(popText, pickHue, 3000, pickTag);
        if (ent.names.length === 2 && !teamOnly){
          // Pick pasangan: tampil dan dibacakan tanpa kata VS.
          spinTick(0.6, 660); spinSpeak(pickTag + ", " + popText);
        } else if (teamOnly){
          // Keep pairs, pick ganjil: hanya nama tim yang dibacakan, tanpa VS.
          spinTick(0.6, 660); spinSpeak(pickTag + ", " + popText);
        } else {
          // Pemain terpilih (ganjil): bunyi pendek dan nama dibacakan.
          spinTick(0.6, 660); spinSpeak(pickTag + ", " + popText);
        }
      }
      document.querySelectorAll('#spinWheel [data-i="' + w + '"]').forEach(el => { el.style.setProperty("--wh", Math.round((w * 137.508) % 360)); el.classList.remove("spin-win"); void el.getBBox; el.classList.add("spin-win"); setTimeout(() => el.classList.remove("spin-win"), 1300); });
    }, reduce ? 0 : 10060);
  }
  spinEl("spinOpen").addEventListener("click", openSpin);
  // Klik UI memakai bunyi pantulan bola padel yang lembut. Ikut tombol Suara.
  let uiAC = null;
  function uiClick(){
    if (localStorage.getItem("padelMute") === "1") return;
    try {
      if (!uiAC) uiAC = new (window.AudioContext || window.webkitAudioContext)();
      if (uiAC.state === "suspended") uiAC.resume();
      padelHit(uiAC, uiAC.currentTime, 0.09, 0.92);
    } catch (e) {}
  }
  document.addEventListener("pointerdown", e => {
    if (e.target.closest("button, a, select, input, label, [role=button], .match, .exp-btn")) uiClick();
  }, true);

  if (VIEW_MODE === "spin") openSpin();
  spinEl("spinDone").addEventListener("click", closeSpin);
  spinEl("spinGo").addEventListener("click", spinGo);
  spinEl("spinScrim").addEventListener("click", e => { if (e.target.id === "spinScrim") closeSpin(); });
  spinEl("spinInput").addEventListener("input", () => { saveSpin(); paintWheel(); paintSpinList(); });
  try { spinEl("spinInput").value = localStorage.getItem("padelSpin") || ""; } catch (err) {}
  paintSpinList();
  paintWheel();

  // ----- Login (Supabase) -----
  const SB_URL = "https://cxufwuicombzcedkcpvp.supabase.co";
  const SB_KEY = "sb_publishable_4Kc4b6i6PHWDrtCL0RsaaA_J8zfteiX";
  const sbc = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SB_URL, SB_KEY) : null;
  window.padelSb = sbc;
  let authUser = null, histMigratedUserId = "", cloudBootstrappedUserId = "";
  function setAuthUser(u){
    const previous = authUser;
    authUser = u || null; updateAuthBtn();
    if (!authUser){ cloudBootstrappedUserId = ""; histMigratedUserId = ""; cloudDetach(); return; }
    if (previous && previous.id !== authUser.id) cloudDetach();
    if (cloudBootstrappedUserId !== authUser.id){
      cloudBootstrappedUserId = authUser.id;
      cloudBootstrap(authUser).catch(error => authMsg(error.message || String(error), true));
    }
    if (histMigratedUserId !== authUser.id){
      histMigratedUserId = authUser.id;
      cloudSyncLocalHistory(authUser).then(result => { if (!result.ok) console.warn("Riwayat lokal belum tersinkron:", result.error); });
    }
  }
  function updateAuthBtn(){
    const b = document.getElementById("authBtn");
    const t = tr();
    b.textContent = authUser ? t.authOut : t.authIn;
    const pn = document.getElementById("profileName"), pe = document.getElementById("profileEmail");
    const pl = document.getElementById("profileLoginBtn"), po = document.getElementById("profileLogoutBtn");
    if (pn) pn.textContent = authUser ? (authUser.user_metadata && (authUser.user_metadata.full_name || authUser.user_metadata.name)) || authUser.email || (cloudEn() ? "Signed in" : "Sudah masuk") : (cloudEn() ? "Not signed in" : "Belum masuk");
    if (pe) pe.textContent = authUser ? (authUser.email || "") : (cloudEn() ? "Sign in to view your saved tournaments" : "Masuk untuk melihat turnamen tersimpan");
    if (pl) pl.hidden = !!authUser;
    if (po) po.hidden = !authUser;
    b.title = authUser && authUser.email ? authUser.email : "";
    b.setAttribute("aria-label", authUser ? t.authOut + " " + (authUser.email || "") : t.authIn);
  }
  function authMsg(text, isErr, pre){
    const m = document.getElementById((pre || "auth") + "Msg");
    m.textContent = text;
    m.style.color = isErr ? "#FFB4AB" : "";
  }
  function openAuth(){
    authMsg(sbc ? "" : tr().authNoConfig, !!!sbc);
    document.getElementById("authPass").value = "";
    document.getElementById("authScrim").hidden = false;
    document.getElementById("authEmail").focus();
  }
  function closeAuth(){ document.getElementById("authScrim").hidden = true; }
  async function authSubmit(mode, pre){
    pre = pre || "auth";
    const t = tr();
    if (!sbc){ authMsg(t.authNoConfig, true, pre); return; }
    const email = document.getElementById(pre + "Email").value.trim();
    const passInput = document.getElementById(pre + "Pass");
    const pass = passInput.value;
    const isSignup = mode === "daftar";
    const passLabel = document.querySelector('label[for="' + pre + 'Pass"]');
    if (passLabel) passLabel.textContent = isSignup ? t.authPassSignupLbl : t.authPassLbl;
    passInput.minLength = isSignup ? 12 : 6;
    passInput.autocomplete = isSignup ? "new-password" : "current-password";
    if (!email || !pass){ authMsg(t.authFill, true, pre); return; }
    if (Array.from(pass).length < (isSignup ? 12 : 6)){ authMsg(isSignup ? t.authSignupShort : t.authShort, true, pre); return; }
    const btns = document.querySelectorAll(pre === "auth" ? "#authScrim button" : "#gateWelcome button");
    btns.forEach(b => b.disabled = true);
    try {
      if (mode === "daftar"){
        const { data, error } = await sbc.auth.signUp({ email: email, password: pass });
        if (error) throw error;
        if (data.session){ setAuthUser(data.session.user); closeAuth(); gateAfterLogin(); }
        else authMsg(t.authCheck, false, pre);
      } else {
        const { data, error } = await sbc.auth.signInWithPassword({ email: email, password: pass });
        if (error) throw error;
        setAuthUser(data.user); closeAuth(); gateAfterLogin();
      }
    } catch (err) {
      authMsg((err && err.message) ? err.message : t.authFail, true, pre);
    } finally {
      btns.forEach(b => b.disabled = false);
    }
  }
  async function authGoogleSignIn(pre){
    pre = pre || "auth";
    if (!sbc){ authMsg(tr().authNoConfig, true, pre); return; }
    const btn = document.getElementById(pre === "gate" ? "gateGoogleBtn" : "authGoogleBtn");
    if (btn) btn.disabled = true;
    try {
      const redirectTo = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : "https://padeltournamentbreaket.vercel.app/";
      const { error } = await sbc.auth.signInWithOAuth({ provider:"google", options:{ redirectTo } });
      if (error) throw error;
    } catch (error) {
      authMsg(tr().authGoogleFail + ": " + (error.message || String(error)), true, pre);
      if (btn) btn.disabled = false;
    }
  }
  async function authSignOut(){
    if (sbc) await sbc.auth.signOut();
    setAuthUser(null);
  }
  // ----- Sinkronisasi turnamen lintas perangkat pada akun yang sama -----
  const CLOUD_KEY = "padelCloudId";
  const CLOUD_UPDATED_KEY = "padelCloudUpdatedAt";
  const cloudSyncKey = k => /^(padelState(?::|$)|padelSetup$|padelAmericano$|padelTimers$|padelSpin$|padelSpinPairs$|padelPage$)/.test(k);
  let cloudSuppress = false, cloudT = null, cloudPollT = null, cloudChannel = null;
  // Penanda "ada perubahan yang belum terkirim" disimpan di browser, jadi tetap diketahui setelah pindah halaman.
  const CLOUD_DIRTY_KEY = "padelCloudDirty";
  let cloudLastRemoteUpdated = "", cloudDirty = localStorage.getItem(CLOUD_DIRTY_KEY) === "1", cloudSeq = 0, cloudPushing = false;
  function cloudClean(){ cloudDirty = false; localStorage.removeItem(CLOUD_DIRTY_KEY); }
  const cloudMs = v => { const n = new Date(v || 0).getTime(); return isNaN(n) ? 0 : n; };
  // Apakah di perangkat ini ada turnamen yang sudah diisi (bukan sekadar bagan bawaan).
  function cloudHasLocalWork(){
    const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const am = read("padelAmericano") || {};
    if (Object.keys(am).some(k => !k.endsWith("|order") && Array.isArray(am[k]) && am[k].some(v => v !== null))) return true;
    for (let i = 0; i < PAGE_COUNT; i++){
      const d = read(i ? "padelState:" + (i + 1) : "padelState");
      if (!d) continue;
      if (d.roster && Array.isArray(d.roster.slots) && d.roster.slots.some(x => x && String(x.name || "").trim() && !/^Pemain \d+$/.test(String(x.name).trim()))) return true;
      if ([].concat(...(d.rounds || []), d.pre || [], [d.third || []]).some(ev => ev && ev.length)) return true;
      if (Array.isArray(d.names) && d.names.some(n => !DEFAULT8.includes(n) && !/^Pemain \d+( \/ Pemain \d+)?$/.test(n))) return true;
      if (d.tournamentName && d.tournamentName !== T.id.defaultTitle && d.tournamentName !== T.en.defaultTitle) return true;
    }
    return false;
  }
  const cloudEn = () => lang === "en";
  function cloudDeviceId(){
    let id = localStorage.getItem("padelDeviceId");
    if (!id){ id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2); localStorage.setItem("padelDeviceId", id); }
    return id;
  }
  function cloudSnapshot(){
    const d = {};
    for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (cloudSyncKey(k)) d[k] = localStorage.getItem(k); }
    return d;
  }
  function cloudDetach(){
    clearTimeout(cloudPollT); cloudPollT = null;
    if (cloudChannel && sbc){ sbc.removeChannel(cloudChannel); cloudChannel = null; }
    cloudLastRemoteUpdated = "";
  }
  function cloudSchedule(){
    if (cloudSuppress) return;
    cloudDirty = true; cloudSeq++;
    localStorage.setItem(CLOUD_DIRTY_KEY, "1");
    if (!sbc || !authUser) return;
    clearTimeout(cloudT); cloudT = setTimeout(cloudPush, 900);
  }
  function cloudApplyRow(row){
    if (!row || !row.id || !row.data) return false;
    const incoming = Object.fromEntries(Object.entries(row.data).filter(([k,v]) => cloudSyncKey(k) && typeof v === "string"));
    const current = cloudSnapshot();
    const changed = Object.keys(current).some(k => !(k in incoming) || current[k] !== incoming[k]) || Object.keys(incoming).some(k => current[k] !== incoming[k]);
    cloudSuppress = true;
    try {
      Object.keys(current).forEach(k => { if (!(k in incoming)) localStorage.removeItem(k); });
      Object.entries(incoming).forEach(([k,v]) => { if (localStorage.getItem(k) !== v) localStorage.setItem(k,v); });
      localStorage.setItem(CLOUD_KEY, row.id);
      if (row.updated_at) localStorage.setItem(CLOUD_UPDATED_KEY, row.updated_at);
    } finally { cloudSuppress = false; }
    cloudLastRemoteUpdated = row.updated_at || "";
    cloudClean();
    return changed;
  }
  function cloudReceiveRow(row){
    if (!row || !row.id || !row.data || row.data._padelHistory) return;
    if (cloudDirty) return; // perubahan di perangkat ini dikirim dulu, jangan ditimpa
    const currentId = String(localStorage.getItem(CLOUD_KEY) || ""), nextId = String(row.id);
    const updated = row.updated_at || "";
    if (nextId === currentId && updated && cloudLastRemoteUpdated && updated <= cloudLastRemoteUpdated) return;
    if (row.data._padelSyncDeviceId === cloudDeviceId()) { cloudLastRemoteUpdated = updated; return; }
    clearTimeout(cloudT);
    const changed = cloudApplyRow(row);
    if (nextId !== currentId) cloudAttach(nextId);
    if (changed) setTimeout(() => reloadPage(), 100);
  }
  async function cloudPoll(){
    if (!sbc || !authUser) return;
    if (cloudDirty){ if (!cloudT) cloudPush(); return; }
    const { data:rows, error } = await sbc.from("tournaments").select("id,name,updated_at").order("updated_at", { ascending:false }).limit(100);
    if (error) return;
    const latest = (rows || []).find(r => !String(r.name || "").startsWith(CLOUD_HISTORY_PREFIX));
    if (!latest) return;
    const currentId = String(localStorage.getItem(CLOUD_KEY) || "");
    if (String(latest.id) === currentId && (!latest.updated_at || latest.updated_at <= cloudLastRemoteUpdated)) return;
    const { data:row, error:loadError } = await sbc.from("tournaments").select("id,name,data,updated_at").eq("id", latest.id).maybeSingle();
    if (!loadError && row) cloudReceiveRow(row);
  }
  function cloudAttach(id){
    cloudDetach();
    if (!sbc || !authUser || !id) return;
    cloudChannel = sbc.channel("tournament-sync-" + id)
      .on("postgres_changes", { event:"UPDATE", schema:"public", table:"tournaments", filter:"id=eq." + id }, payload => cloudReceiveRow(payload.new))
      .subscribe();
    cloudPollT = setInterval(cloudPoll, 2500);
  }
  async function cloudBootstrap(user){
    if (!sbc || !user) return;
    cloudList();
    if (localStorage.getItem("padelCloudStartNew") === "1"){
      cloudSchedule(); return; // penanda dihapus setelah turnamen baru benar-benar tersimpan
    }
    const result = await sbc.from("tournaments").select("id,name,updated_at").order("updated_at", { ascending:false }).limit(100);
    if (result.error) throw result.error;
    const rows = (result.data || []).filter(r => !String(r.name || "").startsWith(CLOUD_HISTORY_PREFIX));
    const latest = rows[0] || null;
    if (!latest){ cloudSchedule(); return; }
    const linkedId = localStorage.getItem(CLOUD_KEY) || "", linked = rows.find(r => String(r.id) === linkedId);
    if (!linkedId && cloudHasLocalWork()){
      // Turnamen yang dibuat sebelum masuk akun tidak ditimpa: disimpan sebagai turnamen baru.
      await cloudPush();
      if (localStorage.getItem(CLOUD_KEY)) showRemindToast(cloudEn() ? "The tournament on this device was saved to your account as a new one. Your earlier tournaments are still in Profile." : "Turnamen di perangkat ini disimpan ke akun sebagai turnamen baru. Turnamen sebelumnya tetap ada di menu Profil.");
      return;
    }
    if (linkedId && cloudDirty){
      if (!linked || cloudMs(linked.updated_at) <= cloudMs(localStorage.getItem(CLOUD_UPDATED_KEY))){ await cloudPush(); return; }
      // Perangkat lain sudah menyimpan versi lebih baru: versi perangkat ini masuk riwayat, lalu versi terbaru dibuka.
      if (cloudHasLocalWork()){
        await histArchive();
        try { sessionStorage.setItem("padelCloudNote", "1"); } catch (e) {}
      }
    }
    const loaded = await sbc.from("tournaments").select("id,name,data,updated_at").eq("id", latest.id).maybeSingle();
    if (loaded.error) throw loaded.error;
    const row = loaded.data;
    if (!row){ cloudSchedule(); return; }
    const changed = cloudApplyRow(row);
    cloudAttach(row.id); cloudList();
    if (changed) setTimeout(() => reloadPage(), 100);
  }
  async function cloudHistorySave(entry, user){
    if (!sbc || !user) return { ok:false, error:new Error("Login diperlukan") };
    const data = { ...entry.snap, _padelHistory:true, _padelHistoryId:entry.id, _padelHistoryDate:entry.date };
    const { error } = await sbc.from("tournaments").insert({ name:CLOUD_HISTORY_PREFIX + String(entry.name || "Turnamen").slice(0, 120), data });
    return error ? { ok:false, error } : { ok:true };
  }
  // Berurutan: dua sinkronisasi riwayat yang berjalan bersamaan pernah membuat salinan ganda.
  let cloudHistChain = Promise.resolve();
  function cloudSyncLocalHistory(user){
    const run = cloudHistChain.then(() => cloudSyncLocalHistoryRun(user));
    cloudHistChain = run.catch(() => {});
    return run;
  }
  async function cloudSyncLocalHistoryRun(user){
    if (!sbc || !user) return { ok:false, error:new Error("Login diperlukan") };
    const { data:rows, error } = await sbc.from("tournaments").select("data").contains("data", { _padelHistory:true }).limit(100);
    if (error) return { ok:false, error };
    const known = new Set((rows || []).map(r => r.data && r.data._padelHistoryId).filter(Boolean));
    for (const entry of histLoad()){
      if (!entry || !entry.id || known.has(entry.id)) continue;
      const result = await cloudHistorySave(entry, user);
      if (!result.ok) return result;
      known.add(entry.id);
    }
    return { ok:true };
  }
  async function cloudPush(){
    clearTimeout(cloudT); cloudT = null;
    if (!sbc || !authUser) return;
    if (cloudPushing){ cloudT = setTimeout(cloudPush, 300); return; }
    cloudPushing = true;
    const seq = cloudSeq;
    try {
      const name = String(tournamentName || "Turnamen").slice(0, 120);
      const data = { ...cloudSnapshot(), _padelSyncDeviceId:cloudDeviceId() };
      const id = localStorage.getItem(CLOUD_KEY), updated_at = new Date().toISOString();
      let saved = null;
      if (id){
        const { data: rows, error } = await sbc.from("tournaments").update({ name, data, updated_at }).eq("id", id).select("id,updated_at");
        if (error){ authMsg(error.message, true); return false; }
        saved = rows && rows[0];
      }
      if (!saved){
        const { data: row, error } = await sbc.from("tournaments").insert({ name, data }).select("id,updated_at").single();
        if (error){ authMsg(error.message, true); return false; }
        saved = row;
        localStorage.setItem(CLOUD_KEY, row.id);
        localStorage.removeItem("padelCloudStartNew");
      }
      if (seq === cloudSeq) cloudClean(); // ada perubahan baru selama pengiriman? biarkan bertanda, nanti dikirim lagi
      cloudLastRemoteUpdated = saved.updated_at || updated_at;
      localStorage.setItem(CLOUD_UPDATED_KEY, cloudLastRemoteUpdated);
      cloudAttach(saved.id); cloudList();
      return true;
    } catch (error) { authMsg(error.message || String(error), true); return false; }
    finally { cloudPushing = false; }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && cloudDirty && authUser) cloudPush(); });
  try { if (sessionStorage.getItem("padelCloudNote") === "1"){ sessionStorage.removeItem("padelCloudNote"); setTimeout(() => showRemindToast(cloudEn() ? "Another device saved a newer version, so it was opened. This device's version is in the tournament list." : "Perangkat lain menyimpan versi yang lebih baru, jadi versi itu yang dibuka. Versi perangkat ini ada di Daftar turnamen."), 1200); } } catch (e) {}
  async function cloudList(){
    const box = document.getElementById("cloudList"), wrap = document.getElementById("cloudBox"), profileBox = document.getElementById("profileTournamentList");
    if (!sbc || !authUser){
      if (wrap) wrap.hidden = true;
      if (profileBox) profileBox.innerHTML = `<p class="auth-msg">${cloudEn() ? "Sign in to see saved tournaments." : "Masuk ke akun untuk melihat turnamen tersimpan."}</p>`;
      return;
    }
    if (wrap) wrap.hidden = false;
    const { data: rows, error } = await sbc.from("tournaments").select("id,name,updated_at").order("updated_at", { ascending: false });
    if (error){ if (box) box.textContent = error.message; if (profileBox) profileBox.innerHTML = `<p class="auth-msg">${esc(error.message)}</p>`; return; }
    const cur = localStorage.getItem(CLOUD_KEY), tournaments = (rows || []).filter(r => !String(r.name || "").startsWith(CLOUD_HISTORY_PREFIX));
    const empty = `<p class="auth-msg">${cloudEn() ? "No saved tournaments yet. Save a tournament from Features." : "Belum ada turnamen tersimpan. Simpan turnamen dari menu Fitur."}</p>`;
    const render = compact => tournaments.length ? tournaments.map(r => `<button class="${compact ? "profile-tour-item" : "done-btn ghost cloud-item"}" type="button" data-cid="${esc(r.id)}" aria-pressed="${r.id === cur}"><span class="profile-tour-name">${esc(r.name || (cloudEn() ? "Untitled tournament" : "Turnamen tanpa nama"))}</span><span class="profile-tour-meta">${r.id === cur ? (cloudEn() ? "Currently open · " : "Sedang dibuka · ") : ""}${esc(new Date(r.updated_at).toLocaleString(cloudEn() ? "en-GB" : "id-ID"))}</span></button>`).join("") : empty;
    if (box) box.innerHTML = render(false);
    if (profileBox) profileBox.innerHTML = render(true);
  }
  async function cloudOpen(id){
    if (cloudDirty) await cloudPush(); // simpan dulu turnamen yang sedang dibuka
    const { data: row, error } = await sbc.from("tournaments").update({ updated_at:new Date().toISOString() }).eq("id", id).select("id,name,data,updated_at").single();
    if (error || !row){ authMsg(error ? error.message : "Not found", true); return; }
    cloudApplyRow(row); cloudAttach(row.id); reloadPage();
  }
  async function cloudNew(){
    if (cloudDirty) await cloudPush(); // simpan dulu turnamen yang sedang dibuka
    cloudDetach(); clearTimeout(cloudT); cloudSuppress = true;
    Object.keys(cloudSnapshot()).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem(CLOUD_KEY); localStorage.removeItem(CLOUD_UPDATED_KEY);
    cloudClean();
    localStorage.setItem("padelCloudStartNew", "1");
    cloudSuppress = false; reloadPage();
  }
  document.getElementById("cloudList").addEventListener("click", e => { const b = e.target.closest("[data-cid]"); if (b) cloudOpen(b.dataset.cid); });
  document.getElementById("profileTournamentList").addEventListener("click", e => { const b = e.target.closest("[data-cid]"); if (b) cloudOpen(b.dataset.cid); });
  document.getElementById("profileLoginBtn").addEventListener("click", openAuth);
  document.getElementById("profileLogoutBtn").addEventListener("click", authSignOut);
  document.getElementById("dkProfile").addEventListener("click", () => { cloudList(); });
  document.getElementById("cloudSaveBtn").addEventListener("click", () => { clearTimeout(cloudT); cloudPush().then(ok => { if (ok) authMsg(cloudEn() ? "Saved." : "Tersimpan.", false); }); });
  document.getElementById("cloudNewBtn").addEventListener("click", cloudNew);
  // Setiap perubahan data turnamen di localStorage ikut dikirim ke akun (ditunda 0,8 detik).
  const nativeSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v){
    if (window.padelLeaving && this === localStorage && /^padel/.test(String(k))) return;
    const watched = this === localStorage && cloudSyncKey(String(k));
    const before = watched ? this.getItem(k) : null;
    nativeSetItem.call(this, k, v);
    if (watched && before !== String(v)) cloudSchedule();
  };

  if (sbc){
    sbc.auth.getSession().then(({ data }) => setAuthUser(data.session ? data.session.user : null));
    sbc.auth.onAuthStateChange((_e, session) => setAuthUser(session ? session.user : null));
  }
  document.getElementById("authBtn").addEventListener("click", () => { if (authUser) authSignOut(); else openAuth(); });
  document.getElementById("authLoginBtn").addEventListener("click", () => authSubmit("masuk"));
  document.getElementById("authSignupBtn").addEventListener("click", () => authSubmit("daftar"));
  document.getElementById("authGoogleBtn").addEventListener("click", () => authGoogleSignIn("auth"));
  document.getElementById("authCloseBtn").addEventListener("click", closeAuth);
  document.getElementById("authScrim").addEventListener("click", e => { if (e.target.id === "authScrim") closeAuth(); });
  document.getElementById("authPass").addEventListener("keydown", e => { if (e.key === "Enter") authSubmit("masuk"); });

  // ----- Halaman sambutan, aturan, dan pengaturan turnamen -----
  const TYPES = [
    { id: "tim", label: "Tim", rule: "Pasangan tetap sepanjang turnamen. Pemenang tiap laga lanjut ke babak berikutnya, dan yang kalah langsung gugur. Skor memakai aturan padel." },
    { id: "americano", label: "Americano", rule: "Pasangan dijadwalkan tetap sejak awal, dan tiap pemain berpasangan dengan semua pemain lain sekali. Poin dihitung per pemain. Tiap laga sampai batas poin yang dipilih." },
    { id: "mexicano", label: "Mexicano", rule: "Pasangan dan lawan dihitung ulang tiap ronde dari klasemen sementara. Ronde 1 diundi acak. Poin dihitung per pemain. Tiap laga sampai batas poin yang dipilih." },
    { id: "rr", label: "Round Robin", rule: "Setiap tim bertemu semua tim lain sekali. Klasemen per tim, dihitung dari kemenangan, lalu pertemuan langsung, lalu selisih poin." },
    { id: "teamam", label: "Team Am.", rule: "Pasangan tetap. Tiap tim bertanding melawan tim lain secara berurutan sesuai jadwal, sampai setiap tim bertemu semua tim lain sekali. Klasemen per tim." },
    { id: "mixicano", label: "Mixicano", rule: "Seperti Mexicano, tapi setiap tim wajib satu pemain laki-laki dan satu perempuan. Ronde 1 diundi acak. Poin dihitung per pemain." },
    { id: "teammex", label: "Team Mex.", rule: "Pasangan tetap. Setelah ronde 1 diundi acak, tiap ronde mempertemukan tim dengan peringkat terdekat di klasemen tim." },
    { id: "king", label: "King of the Court", rule: "Lapangan berjenjang dari Lapangan 1 (puncak). Pemenang naik satu lapangan, dan yang kalah turun. Tiap laga sampai batas poin yang dipilih." }
  ];
  function saveSetup(){ try { localStorage.setItem("padelSetup", JSON.stringify(setup)); } catch (e) {} }
  function setsLabel(n){ const t = tr(); return n === 1 ? t.fmtOne : t.fmtBest + " " + n + " set"; }
  function footerText(){
    const ty = TYPES.find(x => x.id === setup.type) || TYPES[0];
    const head = (lang === "en" ? "Type: " : "Tipe: ") + ty.label + ". ";
    return head + footerBase();
  }
  function footerBase(){
    if (setup.mode === "waktu") return tr().footer.replace("{FMT}", (lang === "en" ? "timed, " : "berdasarkan waktu, ") + setup.minutes + (lang === "en" ? " min" : " menit") + ".").replace(/\.\s*\.$/, ".");
    return tr().footer.replace("{FMT}", setsLabel(setup.sets || 3));
  }
  // Keterangan di halaman aturan: tipe turnamen, format dan court, serta pemain dari daftar pemain.
  function paintRulesSummary(){
    const box = document.getElementById("rulesSummary");
    if (!box) return;
    const en = lang === "en";
    const slots = (roster && roster.slots) || [];
    const named = slots.filter(x => x && x.name && String(x.name).trim() && !/^Pemain \d+$/.test(String(x.name).trim()));
    const names = named.map(x => String(x.name).trim());
    const players = names.length
      ? named.map(x => `<span class="rs-pl">${(x.rank ? (medalSvg(x.rank) || "") : "") + (genderSvg(x.gender) || "")}<span>${esc(String(x.name).trim())}</span></span>`).join("")
      : esc(en ? "Not entered yet" : "Belum diisi");
    const items = [
      ["typeList", en ? "Tournament type" : "Tipe turnamen", (TYPES.find(x => x.id === setup.type) || TYPES[0]).label + (setup.sport === "padel" ? " (Padel)" : "")],
      ["modeRow", en ? "Match format" : "Format pertandingan", matchFormatText().replace(/^./, c => c.toUpperCase())],
      ["courtCount", en ? "Courts" : "Lapangan", String(setup.courts || 20)],
      ["rulesRoster", en ? "Players (" + names.length + ")" : "Pemain (" + names.length + ")", players]
    ];
    box.innerHTML = items.map(([target, k, v]) => `<button class="rs-item" type="button" data-go="${target}"><span>${esc(k)}</span><b>${k === (en ? "Players (" + names.length + ")" : "Pemain (" + names.length + ")") ? v : esc(v)}</b></button>`).join("");
  }
  document.getElementById("rulesSummary").addEventListener("click", e => {
    const btn = e.target.closest("[data-go]");
    if (!btn) return;
    const id = btn.dataset.go;
    const el = id === "modeRow" ? (document.querySelector("[data-mode]") || {}).parentElement : document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    if (typeof el.focus === "function" && el.matches("button, select, input")) el.focus({ preventScroll: true });
  });
  // Jarak gelinding bola = lebar tombol, supaya bola sampai ke ujung kanan kotak.
  ["gateStart","rulesStart"].forEach(id => {
    const el = document.getElementById(id);
    if (!el || !window.ResizeObserver) return;
    const fit = () => el.style.setProperty("--travel", el.clientWidth + "px");
    fit();
    new ResizeObserver(fit).observe(el);
  });
  // Navigasi langsung tanpa overlay loading.
  function showPageLoad(next){
    if (window.padelNoLoad) window.padelNoLoad = false;
    const el = document.getElementById("pageLoad");
    if (el) el.hidden = true;
    next();
  }
  // Muat ulang. Sejak ini halaman lama tidak boleh menulis data lagi, supaya tidak menimpa data yang baru disiapkan.
  function reloadPage(){ window.padelLeaving = true; location.reload(); }
  // Pindah halaman: isi lama memudar dulu (lihat 00-theme.js), baru halaman berikutnya dibuka.
  function goPage(id){
    if (goPage.busy) return;
    goPage.busy = true;
    setTimeout(() => { goPage.busy = false; }, 1500);
    const url = { home: "index.html", rules: "rules.html", bracket: "bracket.html" }[id], O = padelPage.ORDER;
    padelPage.leave(O[id] < O[ENTRY_PAGE] ? -1 : 1).then(() => { location.href = url; });
  }
  function gateShow(id){
    document.getElementById("gateWelcome").hidden = id !== "gateWelcome";
    document.getElementById("gateRules").hidden = id !== "gateRules";
    if (id === "gateRules") { paintRules(); paintRulesSummary(); }
    if (id === "gateWelcome") document.getElementById("gateStart").focus();
  }
  function slideIn(el, cls){
    if (!el) return;
    el.classList.remove("slide-in-l", "slide-in-r");
    void el.offsetWidth;
    el.classList.add(cls);
  }
  // Musik latar acak untuk halaman bagan. Mulai saat masuk ke bagan, lanjut ke lagu acak berikutnya saat satu lagu habis.
  const BGM = [
    "assets/music/27739c92-sigmamusicart-sport-beat-167657.mp3",
    "assets/music/8fac0d2f-audiodollar-sport-highlights-sport-608580.mp3",
    "assets/music/e5bf7d6c-sub_clair-sport-phonk-571905.mp3",
    "assets/music/d60ffb43-bombinsound-sport-mortals-566578.mp3",
    "assets/music/84767b5e-atlasaudio-action-sport-606212.mp3",
    "assets/music/932fc52e-atlasaudio-indie-sport-593051.mp3",
    "assets/music/854dbb41-prettyjohn1-sport-523616.mp3",
    "assets/music/44f22e3e-sub_clair-sport-571896.mp3",
    "assets/music/d7f32a42-prettyjohn1-sport-sport-music-595094.mp3"
  ];
  let bgm = null, bgmLast = -1, bgmOn = false;
  const bgmMuted = () => localStorage.getItem("padelMute") === "1";
  function bgmPaintMute(){
    const b = document.getElementById("muteBtn"); if (!b) return;
    const m = bgmMuted(), en = lang === "en";
    b.setAttribute("aria-pressed", String(m));
    b.textContent = m ? (en ? "Sound off" : "Suara mati") : (en ? "Sound on" : "Suara nyala");
    if (bgm) bgm.muted = m;
    const one = document.getElementById("musicOne");
    if (one){
      const on = !!bgm && !bgm.paused;
      one.setAttribute("aria-pressed", String(on));
      one.title = on ? (lang === "en" ? "Pause music" : "Jeda musik") : (lang === "en" ? "Play music" : "Putar musik");
      one.classList.toggle("is-on", on);
    }
    const pl = document.getElementById("mPlay"), nx = document.getElementById("mNext"), info = document.getElementById("mInfo");
    if (pl){
      const playing = !!bgm && !bgm.paused;
      pl.textContent = playing ? (en ? "Pause" : "Jeda") : (en ? "Play" : "Putar");
      pl.setAttribute("aria-pressed", String(playing));
    }
    if (nx) nx.textContent = en ? "Next" : "Berikutnya";
    if (info) info.textContent = bgmLast >= 0 ? (en ? `Track ${bgmLast + 1} of ${BGM.length}` : `Lagu ${bgmLast + 1} dari ${BGM.length}`) : "";
  }
  function bgmPlayNext(){
    let i; do { i = Math.floor(Math.random() * BGM.length); } while (BGM.length > 1 && i === bgmLast);
    bgmLast = i;
    if (!bgm){
      bgm = new Audio(); bgm.preload = "auto"; bgm.volume = 0.5;
      bgm.addEventListener("ended", bgmPlayNext);
      bgm.addEventListener("pause", bgmPaintMute);
      bgm.addEventListener("play", bgmPaintMute);
    }
    bgm.src = BGM[i]; bgm.muted = bgmMuted();
    bgmPaintMute();
    return bgm.play().then(() => { bgmOn = true; bgmPaintMute(); }).catch(() => { bgmPaintMute(); });
  }
  function bgmStart(){
    if (bgmOn || VIEW_MODE) return; // tab perluasan dan tampilan bagan bersama tidak memutar musik
    bgmPlayNext();
  }
  document.getElementById("muteBtn").addEventListener("click", () => {
    localStorage.setItem("padelMute", bgmMuted() ? "0" : "1");
    bgmPaintMute();
  });
  document.getElementById("mPlay").addEventListener("click", () => {
    if (!bgm){ if (!VIEW_MODE) bgmPlayNext().then(bgmPaintMute); return; }
    if (bgm.paused) bgm.play().then(() => { bgmOn = true; bgmPaintMute(); }).catch(() => {});
    else { bgm.pause(); bgmPaintMute(); }
  });
  document.getElementById("mNext").addEventListener("click", () => { bgmPlayNext().then(bgmPaintMute); });
  document.getElementById("musicOne").addEventListener("click", e => {
    const bar = document.getElementById("musicBar");
    const open = !bar.classList.contains("open");
    if (open) window.padelCloseOthers && window.padelCloseOthers("music");
    bar.classList.toggle("open", open);
    document.getElementById("musicBackdrop").hidden = !open;
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  document.getElementById("musicBackdrop").addEventListener("click", () => {
    document.getElementById("musicBar").classList.remove("open");
    document.getElementById("musicBackdrop").hidden = true;
    document.getElementById("musicOne").setAttribute("aria-expanded", "false");
  });
  bgmPaintMute();
  function gateHide(){
    document.getElementById("gateWelcome").hidden = true;
    document.getElementById("gateRules").hidden = true;
  }
  function gateAfterLogin(){
    if (!document.getElementById("gateWelcome").hidden) gateShow("gateRules");
  }
  function paintRules(){
    paintRulesSummary();
    document.getElementById("sportPadel").setAttribute("aria-checked", setup.sport === "padel" ? "true" : "false");
    document.getElementById("sportPickle").setAttribute("aria-checked", setup.sport === "pickleball" ? "true" : "false");
    const list = document.getElementById("typeList");
    list.innerHTML = "";
    TYPES.forEach(t => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "type-btn";
      b.textContent = t.label;
      b.setAttribute("aria-pressed", t.id === setup.type ? "true" : "false");
      b.addEventListener("click", () => pickType(t.id));
      list.appendChild(b);
    });
    const cur = TYPES.find(t => t.id === setup.type) || TYPES[0];
    document.getElementById("ruleBox").textContent = (setup.sport === "pickleball" ? "Pickleball. " : "Padel. ") + cur.rule;
    const sel = document.getElementById("courtCount");
    if (!sel.options.length) for (let n = 1; n <= 20; n++) sel.add(new Option(String(n), String(n)));
    sel.value = String(setup.courts || 20);
    document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === setup.mode)));

    document.getElementById("modeSummary").textContent = modeSummaryText();

    document.getElementById("rulesErr").textContent = "";
  }
  function setSport(v){ setup.sport = v; saveSetup(); paintRules(); }
  function pickType(id){
    setup.type = id;
    saveSetup(); paintRules();
  }
  function modeSummaryText(){
    if (setup.mode === "waktu") return "Berdasarkan waktu, " + setup.minutes + " menit.";
    if (setup.mode === "poin" && setup.type === "rr" && setup.rrScoring === "A" && setup.sets) return "Opsi A, set / game: " + setsLabel(setup.sets) + ".";
    if (setup.mode === "poin" && setup.type === "rr" && setup.matchPts) return "Opsi B, total poin " + setup.matchPts + " per laga" + (setup.indPts === true ? ", peringkat total poin individu" : "") + (setup.rrRounds > 0 ? ", " + setup.rrRounds + " ronde" : "") + (setup.rrTimer === true ? ", hitung mundur " + (setup.minutes || 60) + " menit per ronde." : ", tanpa hitung mundur.");
    if (setup.mode === "poin" && amIsSets(setup.type) && setup.sets) return "Jumlah poin tetap, " + setsLabel(setup.sets) + (amNoTimer() ? "." : ", timer " + (setup.minutes || 60) + " menit per ronde.");
    if (setup.mode === "poin" && setup.type !== "tim" && setup.matchPts) return "Poin per match " + setup.matchPts + ", timer " + (setup.minutes || 60) + " menit per ronde.";
    if (setup.mode === "poin" && setup.sets) return "Jumlah poin tetap, " + setsLabel(setup.sets) + ".";
    return "Pilih cara menghitung dulu.";
  }
  let modeDraft = null;
  function paintModePop(){
    const isTime = modeDraft.mode === "waktu", nonTim = setup.type !== "tim";
    const isRr = nonTim && !isTime && setup.type === "rr";
    const pts = nonTim && !isTime && !amIsSets(setup.type) && !(isRr && modeDraft.rrs === "A");
    const setsPick = nonTim && !isTime && amIsSets(setup.type);
    document.getElementById("modeTitle").textContent = isTime ? "Berdasarkan waktu" : (pts ? "Poin per match" : "Jumlah poin tetap");
    const rrTimerOn = isRr && modeDraft.timerOn === true;
    document.getElementById("modeTimeRow").hidden = !(isTime || (nonTim && !isTime && (isRr || !amNoTimer())));
    const hideMin = isRr && !rrTimerOn;
    document.getElementById("modeMin").hidden = hideMin;
    document.getElementById("modeMinLbl").hidden = hideMin;
    document.getElementById("modeMinLbl").textContent = nonTim && !isTime ? "Timer per ronde (menit)" : "Lama waktu (menit)";
    const tRow = !!(nonTim && !isTime && (isRr || !amNoTimer()));
    const tb = document.getElementById("modeTimerOn");
    tb.hidden = !tRow;
    tb.setAttribute("aria-pressed", String(modeDraft.timerOn !== false));
    tb.textContent = modeDraft.timerOn !== false ? "Timer: On" : "Timer: Off";
    document.getElementById("modeFmtBlock").hidden = isTime || pts;
    document.getElementById("modePtsBlock").hidden = !pts;
    document.querySelector("#modePtsBlock .dlg-note").textContent = "Laga berakhir saat poin kedua tim dijumlahkan mencapai angka ini. Contoh 24: 16-8, tim 1 menang. 11-13, tim 2 menang. "
      + (["rr", "teamam", "teammex"].includes(setup.type) ? "Klasemen diurutkan dari jumlah kemenangan, lalu pertemuan langsung, lalu selisih poin."
        : setup.type === "tim" ? "" : "Poin di klasemen sama dengan poin yang didapat (tim 1: 11, tim 2: 13).");
    document.getElementById("modeRrBlock").hidden = !isRr;
    const indShow = false; // Peringkat selalu total poin yang didapat; pilihan terpisah tidak diperlukan lagi
    document.getElementById("modeIndBlock").hidden = !indShow;
    document.querySelectorAll("[data-ind]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.ind === "1") === (modeDraft.ind === true))));
    document.getElementById("modeRounds").value = modeDraft.rounds ? String(modeDraft.rounds) : "";
    document.querySelectorAll("[data-rrs]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rrs === (modeDraft.rrs || "B"))));
    document.getElementById("modeMin").value = String(modeDraft.minutes || 60);
    document.querySelectorAll("[data-sets2]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.sets2) === modeDraft.sets)));
    document.querySelectorAll("[data-pts]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.pts) === modeDraft.pts)));
    document.getElementById("modeErr").textContent = "";
  }
  function openModePop(mode){
    modeDraft = { mode: mode, sets: setup.sets, minutes: setup.minutes, pts: setup.matchPts, timerOn: setup.type === "rr" ? setup.rrTimer === true : setup.timerOn !== false, rrs: setup.rrScoring === "A" ? "A" : "B", rounds: setup.rrRounds || "", ind: setup.indPts === true };
    paintModePop();
    document.getElementById("modeScrim").hidden = false;
    (mode === "waktu" ? document.getElementById("modeMin") : document.querySelector("[data-sets2]")).focus();
  }
  document.querySelectorAll("[data-ind]").forEach(b => b.addEventListener("click", () => { modeDraft.ind = b.dataset.ind === "1"; paintModePop(); }));
  document.getElementById("modeTimerOn").addEventListener("click", () => {
    modeDraft.timerOn = !(modeDraft.timerOn !== false);
    paintModePop();
  });
  function closeModePop(){ document.getElementById("modeScrim").hidden = true; modeDraft = null; }
  function modeDone(){
    const t = tr();
    const isTime = modeDraft.mode === "waktu";
    const mins = Math.round(Number(document.getElementById("modeMin").value));
    if (isTime){
      if (!(mins >= 1 && mins <= 600)){ document.getElementById("modeErr").textContent = t.timeErr; return; }
      setup.mode = "waktu";
      setup.minutes = mins;
      if (!setup.sets) setup.sets = 3;
    } else if (setup.type === "rr" && modeDraft.rrs === "A"){
      if (!modeDraft.sets){ document.getElementById("modeErr").textContent = t.fmtErr; return; }
      if (modeDraft.timerOn === true && !(mins >= 1 && mins <= 600)){ document.getElementById("modeErr").textContent = t.timeErr; return; }
      setup.mode = "poin";
      setup.rrScoring = "A";
      setup.sets = modeDraft.sets;
      if (modeDraft.timerOn === true) setup.minutes = mins;
    } else if (amIsSets(setup.type)){
      if (!modeDraft.sets){ document.getElementById("modeErr").textContent = t.fmtErr; return; }
      if (!amNoTimer() && !(mins >= 1 && mins <= 600)){ document.getElementById("modeErr").textContent = t.timeErr; return; }
      setup.mode = "poin";
      setup.sets = modeDraft.sets;
      if (!amNoTimer()) setup.minutes = mins;
    } else if (setup.type !== "tim"){
      if (setup.type === "rr") setup.rrScoring = "B";
      if (!modeDraft.pts){ document.getElementById("modeErr").textContent = t.fmtErr; return; }
      const rrNoTimer = setup.type === "rr" && modeDraft.timerOn !== true;
      if (!rrNoTimer && !(mins >= 1 && mins <= 600)){ document.getElementById("modeErr").textContent = t.timeErr; return; }
      setup.mode = "poin";
      setup.matchPts = modeDraft.pts;
      setup.indPts = ["rr", "teamam", "teammex"].includes(setup.type) && modeDraft.ind === true;
      if (!rrNoTimer) setup.minutes = mins;
    } else {
      if (!modeDraft.sets){ document.getElementById("modeErr").textContent = t.fmtErr; return; }
      setup.mode = "poin";
      setup.sets = modeDraft.sets;
    }
    if (setup.type === "rr"){
      const rv = String(document.getElementById("modeRounds").value || "").trim();
      if (rv && !(Number.isInteger(Number(rv)) && Number(rv) >= 1 && Number(rv) <= 50)){ document.getElementById("modeErr").textContent = t.countErr; return; }
      setup.rrRounds = rv ? Number(rv) : 0;
    }
    if (setup.type === "rr") setup.rrTimer = modeDraft.timerOn === true;
    if (isTime || !(setup.type !== "tim" && !amIsSets(setup.type) && !(setup.type === "rr" && modeDraft.rrs === "A"))) setup.indPts = false;
    setup.timerOn = isTime ? true : (setup.type === "rr" ? modeDraft.timerOn === true : modeDraft.timerOn !== false);
    saveSetup();
    closeModePop();
    paintRules();
  }
  function startTournament(){
    const t = tr();
    const mins = setup.minutes;
    if (!setup.mode){
      document.getElementById("rulesErr").textContent = t.modeErr;
      return;
    }
    if (setup.mode === "waktu" && !(mins >= 1 && mins <= 600)){
      document.getElementById("rulesErr").textContent = t.timeErr;
      return;
    }
    if (setup.mode === "poin" && setup.type !== "tim" && !((amIsSets(setup.type) || rrA()) ? setup.sets : setup.matchPts)){
      document.getElementById("rulesErr").textContent = t.fmtErr;
      return;
    }
    if (setup.mode === "poin" && setup.type !== "tim" && !(mins >= 1 && mins <= 600)){
      document.getElementById("rulesErr").textContent = t.timeErr;
      return;
    }
    if (setup.mode === "poin" && setup.type === "tim" && !setup.sets){
      document.getElementById("rulesErr").textContent = t.fmtErr;
      return;
    }
    showPageLoad(finishStart);
  }
  function finishStart(){
    const t = tr();
    const mins = setup.minutes;
    setup.courts = Number(document.getElementById("courtCount").value) || 20;
    if (setup.mode === "waktu"){ setup.minutes = mins; startTick(); }
    else if (timerOn()) startTick();
    else timersClear();
    if (setup.startedType && setup.startedType !== setup.type) saveTimers({});
    setup.startedType = setup.type;
    saveSetup();
    try { localStorage.setItem("padelEntered", "1"); } catch (e) {}
    // Halaman aturan tetap tampil sampai halaman bagan siap, supaya tidak berkedip.
    if (ENTRY_PAGE === "bracket") gateHide();
    setTypeNote();
    document.getElementById("footerText").textContent = footerText();
    render();
    paintTimers();
    if (ENTRY_PAGE !== "bracket") goPage("bracket");
  }
  function matchFormatText(){
    const en = lang === "en";
    if (setup.mode === "waktu") return en ? `timed, ${setup.minutes} min` : `berdasarkan waktu, ${setup.minutes} menit`;
    if (setup.type === "tim" || rrA() || !setup.matchPts) return setsLabel(setup.sets || 3);
    return `${setup.matchPts} ${en ? "points per match" : "poin per laga"}`;
  }
  function setTypeNote(){
    const el = document.getElementById("typeNote");
    const t = TYPES.find(x => x.id === setup.type) || TYPES[0];
    const sportTxt = setup.sport === "pickleball" ? "Pickleball" : "Padel";
    const en = lang === "en";
    el.textContent = `${en ? "Type" : "Tipe"}: ${t.label} (${sportTxt}), ${matchFormatText()}, ${setup.courts || 20} ${en ? "courts" : "lapangan"}.`;
    el.hidden = false;
  }
  // Hitung mundur per kotak pertandingan: Mulai, Jeda/Lanjut, dan Stop.
  let timerIv = null;
  function loadTimers(){
    try { return JSON.parse(localStorage.getItem("padelTimers")) || {}; } catch (e) { return {}; }
  }
  function saveTimers(t){ try { localStorage.setItem("padelTimers", JSON.stringify(t)); } catch (e) {} }
  function fmtLeft(ms){
    const sec = Math.ceil(ms / 1000), h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), r = sec % 60;
    return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }
  // t.s: "run" (berjalan, t.end) atau "pause" (jeda, t.left)
  function leftOf(t){
    if (t.s === "pause") return t.left;
    return t.end - Date.now();
  }
  // Mode berdasarkan waktu: saat waktu habis, pertandingan dikunci dengan penanda "|".
  function endByTime(key){
    if (String(key).startsWith("am:")) return amEndByTime(key);
    const m = getMatch(key);
    if (!m || !m.ev || m.ev.includes("|")) return;
    m.ev.push("|");
    saveState();
    render();
  }
  function amEndByTime(key){
    const q = /^am:(\d+):(\d+):(\d+)$/.exec(key);
    if (!q || !amTimed()) return;
    const keep = amStg; amSetStage(Number(q[1]));
    const st = amStore(), k = `${amPg()}|${q[2]}|${q[3]}`, fresh = !st[k + "|end"];
    if (fresh){ const c = st[k] || [null, null]; st[k] = [c[0] ?? 0, c[1] ?? 0]; st[k + "|end"] = 1; amSave(st); }
    amSetStage(keep);
    if (fresh) setTimeout(() => { if (amCur) amPaintDialog(); else render(); }, 0);
  }
  // Timer tampil pada mode berdasarkan waktu, dan pada setiap ronde tipe non-Tim.
  // Fitur timer ada pada mode berdasarkan waktu, dan pada tipe non-Tim yang memakai timer ronde.
  // Pada mode berdasarkan waktu, semua tipe memakai timer per laga.
  function amCardTimer(){ return setup.mode === "waktu" || !amNoTimer(); }
  function timerFeature(){ return setup.mode === "waktu" || (setup.type !== "tim" && !amNoTimer() && setup.mode === "poin"); }
  function timerOn(){ return timerFeature() && setup.timerOn !== false; }

  function paintTimers(){
    paintCardTimers();
    const on = timerOn();
    const timers = loadTimers();
    document.querySelectorAll(".mi-timer").forEach(el => {
      const isDlg = el.id === "dlgTimer", isAm = el.id === "amTimer";
      if (isDlg) el.dataset.tkey = open || "";
      if (isAm) el.dataset.tkey = amCur ? `am:${amStg}:${amCur[0]}:${amCur[1]}` : "";
      el.hidden = !on || (isDlg && !open) || (isAm && !amCur);
      if (el.hidden) return;
      const key = el.dataset.tkey;
      const t = timers[curPage + "|" + key];
      const startB = el.querySelector("[data-start]"), pauseB = el.querySelector("[data-pause]");
      const stopB = el.querySelector("[data-stop]"), val = el.querySelector(".mi-timer-val");
      startB.dataset.start = key; pauseB.dataset.pause = key; stopB.dataset.stop = key;
      if (!t){
        startB.hidden = false; pauseB.hidden = true; stopB.hidden = true; val.hidden = true;
        return;
      }
      const left = leftOf(t);
      const done = t.s === "run" && left <= 0;
      if (done && on) endByTime(key);
      startB.hidden = true;
      val.hidden = false;
      val.textContent = done ? tr().timeUp : fmtLeft(left);
      pauseB.hidden = done;
      pauseB.textContent = t.s === "pause" ? tr().resumeTimer : tr().pauseTimer;
      stopB.hidden = false;
    });
  }
  function startMatchTimer(key){
    const timers = loadTimers();
    const k = curPage + "|" + key;
    if (timers[k]) return;
    timers[k] = { s: "run", end: Date.now() + (setup.minutes || 60) * 60000 };
    saveTimers(timers);
    paintTimers();
  }
  function togglePause(key){
    const timers = loadTimers();
    const k = curPage + "|" + key;
    const t = timers[k];
    if (!t) return;
    if (t.s === "run"){
      timers[k] = { s: "pause", left: Math.max(0, t.end - Date.now()) };
    } else {
      timers[k] = { s: "run", end: Date.now() + t.left };
    }
    saveTimers(timers);
    paintTimers();
  }
  function stopMatchTimer(key){
    const timers = loadTimers();
    delete timers[curPage + "|" + key];
    saveTimers(timers);
    amEndByTime(key); // mode waktu, tipe non-Tim: menghentikan timer berarti laga selesai
    paintTimers();
  }
  function startTick(){
    clearInterval(timerIv);
    paintTimers();
    timerIv = setInterval(paintTimers, 1000);
  }
  function timersClear(){
    saveTimers({});
    clearInterval(timerIv);
    paintTimers();
  }
  document.addEventListener("click", e => {
    const st = e.target.closest("[data-start]");
    if (st) return startMatchTimer(st.dataset.start);
    const pz = e.target.closest("[data-pause]");
    if (pz) return togglePause(pz.dataset.pause);
    const sp = e.target.closest("[data-stop]");
    if (sp) stopMatchTimer(sp.dataset.stop);
  });

  document.getElementById("gateStart").addEventListener("click", () => { goPage("rules"); });
  document.getElementById("gateLogin").addEventListener("click", () => authSubmit("masuk", "gate"));
  document.getElementById("gateSignup").addEventListener("click", () => authSubmit("daftar", "gate"));
  document.getElementById("gateGoogleBtn").addEventListener("click", () => authGoogleSignIn("gate"));
  document.getElementById("gatePass").addEventListener("keydown", e => { if (e.key === "Enter") authSubmit("masuk", "gate"); });
  document.getElementById("rulesBack").addEventListener("click", () => { goPage("home"); });
  document.getElementById("homeBtn").addEventListener("click", () => { goPage("rules"); });
  document.getElementById("sportPadel").addEventListener("click", () => setSport("padel"));
  document.getElementById("sportPickle").addEventListener("click", () => setSport("pickleball"));
  document.getElementById("rulesRoster").addEventListener("click", () => openRoster());
  document.getElementById("rulesStart").addEventListener("click", startTournament);
  document.getElementById("modeDone").addEventListener("click", modeDone);
  document.getElementById("modeCancel").addEventListener("click", closeModePop);
  document.getElementById("modeScrim").addEventListener("click", e => { if (e.target.id === "modeScrim") closeModePop(); });
  document.querySelectorAll("[data-pts]").forEach(b => b.addEventListener("click", () => {
    modeDraft.pts = Number(b.dataset.pts);
    paintModePop();
  }));
  document.querySelectorAll("[data-rrs]").forEach(b => b.addEventListener("click", () => {
    modeDraft.rrs = b.dataset.rrs;
    paintModePop();
  }));
  document.querySelectorAll("[data-sets2]").forEach(b => b.addEventListener("click", () => {
    modeDraft.sets = Number(b.dataset.sets2);
    paintModePop();
  }));
  document.getElementById("courtCount").addEventListener("change", e => { setup.courts = Number(e.target.value); saveSetup(); paintRulesSummary(); });
  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => openModePop(b.dataset.mode)));

  if (ENTRY_PAGE === "home") gateShow("gateWelcome");
  else if (ENTRY_PAGE === "rules") gateShow("gateRules");
  // Link berbagi (?s=) selalu tetap di bagan, juga untuk orang yang baru pertama kali membuka situs.
  else if (localStorage.getItem("padelEntered") !== "1" && !("SHARED_LOADED" in window)) location.replace("rules.html");
  else {
    gateHide();
    setTypeNote();
    if (timerOn()) startTick();
  }
  delete document.documentElement.dataset.entry;

  function openHelp(){
    document.getElementById("helpScrim").hidden = false;
    document.getElementById("helpDone").focus();
  }
  function closeHelp(){ document.getElementById("helpScrim").hidden = true; }
  document.getElementById("helpBtn").addEventListener("click", openHelp);
  document.getElementById("helpDone").addEventListener("click", closeHelp);
  document.getElementById("helpScrim").addEventListener("click", e => { if (e.target.id === "helpScrim") closeHelp(); });
  document.querySelector(".cat-legend").addEventListener("click", e => {
    const b = e.target.closest("button[data-cat]");
    if (!b) return;
    activeCat = activeCat === b.dataset.cat ? null : b.dataset.cat;
    saveCat();
    paintCat();
  });
  document.getElementById("rosterOpen").addEventListener("click", openRoster);
  document.getElementById("rosterDone").addEventListener("click", () => { applyRosterToBracket(); paintRulesSummary(); });
  // Acak pemain. Mode ganda dicoba berulang sampai tiap tim sebisa mungkin berisi
  // laki-laki dan perempuan, serta tidak ada dua pemain dengan rank yang sama dalam satu tim.
  function rosterCost(arr){
    let c = 0;
    for (let i = 0; i + 1 < arr.length; i += 2){
      const a = arr[i], b = arr[i + 1];
      if (a.gender && b.gender && a.gender === b.gender) c++;
      if (a.rank && b.rank && a.rank === b.rank) c++;
    }
    return c;
  }
  function shuffleArr(arr){
    for (let i = arr.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function paintPair(){
    const b = document.getElementById("rosterPair");
    if (!b) return;
    const on = !!roster.pairLock;
    b.setAttribute("aria-pressed", String(on));
    b.classList.toggle("is-on", on);
  }
  document.getElementById("rosterPair").addEventListener("click", () => {
    roster.pairLock = !roster.pairLock;
    paintPair();
    saveState();
  });
  function shuffleRoster(){
    const base = roster.slots.slice();
    if (roster.mode === "ganda" && roster.pairLock){
      // Tim pasangan: dua pemain dalam satu tim tetap bersama, hanya posisi tim yang diacak.
      const pairs = [];
      for (let i = 0; i < base.length; i += 2) pairs.push([base[i], base[i+1]]);
      shuffleArr(pairs);
      roster.slots = pairs.flat();
    } else if (roster.mode !== "ganda"){
      roster.slots = shuffleArr(base);
    } else {
      let best = null, bestCost = Infinity;
      for (let t = 0; t < 4000; t++){
        const cand = shuffleArr(base.slice());
        const c = rosterCost(cand);
        if (c < bestCost){ best = cand; bestCost = c; }
        if (c === 0) break;
      }
      roster.slots = best;
    }
    renderRoster();
  }
  document.getElementById("rosterShuffle").addEventListener("click", shuffleRoster);
  document.getElementById("rosterReset").addEventListener("click", () => {
    roster = { ...defaultRoster(roster.mode, roster.teams), pairLock: !!roster.pairLock };
    renderRoster();
  });
  document.getElementById("rosterCustom").addEventListener("click", openCustom);
  document.getElementById("rosterScrim").addEventListener("click", e => { if (e.target.id === "rosterScrim") closeRoster(); });
  document.getElementById("rosterList").addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const s = roster.slots[+b.dataset.idx];
    const t = tr();
    if (b.dataset.act === "gender"){
      openPick(t.genderTitle, [
        { value:"L", label:t.male, icon:genderSvg("L") }, { value:"P", label:t.female, icon:genderSvg("P") }, { value:"", label:t.clear }
      ], s.gender, v => { s.gender = v; renderRoster(); });
    } else {
      openPick(t.rankTitle, [
        ...RANKS.map(r => ({ value:r, label:RANK_NAMES[r], icon:medalSvg(r) })),
        { value:"", label:t.clear }
      ], s.rank, v => { s.rank = v; renderRoster(); });
    }
  });
  document.getElementById("rosterList").addEventListener("input", e => {
    document.getElementById("rosterValidation").hidden = true;
    const el = e.target.closest(".field");
    if (!el) return;
    const s = roster.slots[+el.dataset.idx];
    s.name = el.value;
    saveState();
  });
  // Ketik langsung: nama default "Pemain N" dihapus saat kolom dipilih; Enter pindah ke kolom berikutnya
  // (solo: pemain di bawah; ganda: pasangannya).
  document.getElementById("rosterList").addEventListener("focusin", e => {
    const el = e.target.closest(".field");
    if (!el || !/^(Pemain|Player) [A-Z]?\d+$/.test(el.value)) return;
    el.value = "";
    roster.slots[+el.dataset.idx].name = "";
    saveState();
  });
  document.getElementById("rosterList").addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const el = e.target.closest(".field");
    if (!el) return;
    e.preventDefault();
    const next = document.querySelector(`#rosterList .field[data-idx="${+el.dataset.idx + 1}"]`);
    if (next){ next.focus(); next.select(); } else el.blur();
  });
  // Impor daftar pemain dari CSV/TSV (hasil Ekspor dari Google Sheets atau Excel, atau tempel langsung dari sel).
  document.body.insertAdjacentHTML("beforeend", `<div class="scrim" id="importScrim" hidden>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="importTitle">
      <div class="dlg-head"><h2 id="importTitle">Impor pemain</h2><button class="tool-btn" id="importHelp" type="button" aria-label="Syarat impor" aria-expanded="false" title="Syarat impor" style="min-width:36px;border-radius:999px;font-weight:800">!</button></div>
      <div id="importReq" hidden style="font-size:13px;line-height:1.5;padding:10px 12px;border-radius:12px;background:rgba(127,127,127,.12);margin:0 0 8px">
        <b>Syarat agar pemain masuk otomatis:</b>
        <ul style="margin:6px 0 0 18px;padding:0">
          <li>Format file CSV atau TSV. Excel: simpan dulu sebagai CSV. File .xlsx belum didukung.</li>
          <li>Solo: satu nama per baris, atau nama di kolom pertama.</li>
          <li>Ganda: dua nama per baris (kolom pertama dan kedua) untuk satu pasangan.</li>
          <li>Pemisah kolom boleh koma, titik koma, atau tab. Hindari koma di dalam nama.</li>
          <li>Baris judul di paling atas (nama, name, pemain, player) dilewati otomatis.</li>
          <li>Sel kosong dilewati. Nama dipotong sampai 40 karakter.</li>
          <li>Jumlah pemain yang masuk mengikuti kapasitas daftar. Sisanya diabaikan.</li>
        </ul>
      </div>
      <p class="dlg-sub" id="importSub">Pilih file CSV, atau tempel data dari Google Sheets / Excel. Satu baris satu pemain (solo), atau dua kolom per baris untuk pasangan (ganda).</p>
      <input type="file" id="importFile" accept=".csv,.tsv,.txt">
      <textarea class="field" id="importText" rows="8" placeholder="Nama pemain"></textarea>
      <p class="round-name" id="importMsg"></p>
      <div class="dlg-foot">
        <button class="tool-btn" id="importCancel" type="button">Batal</button>
        <button class="done-btn" id="importApply" type="button">Terapkan</button>
      </div>
    </div></div>`);
  function parseImport(text){
    const rows = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const d = l.includes("\t") ? "\t" : l.includes(";") ? ";" : ",";
      return l.split(d).map(c => c.replace(/^"|"$/g, "").trim());
    });
    if (rows.length && /^(nama|name|pemain|player)$/i.test(rows[0][0] || "")) rows.shift();
    return rows;
  }
  function applyImport(){
    const rows = parseImport(document.getElementById("importText").value);
    const per = roster.mode === "ganda" ? 2 : 1;
    const names = [];
    const paired = per === 2 && rows.some(r => r.filter(Boolean).length > 1);
    rows.forEach(r => {
      const cells = r.filter(Boolean);
      if (!cells.length) return;
      // Baris berisi satu nama di daftar berpasangan: slot pasangannya dibiarkan kosong, bukan diisi nama baris berikutnya.
      if (paired) names.push(cells[0], cells[1] || ""); else names.push(cells[0]);
    });
    const en = lang === "en", MAX = 50, total = names.filter(Boolean).length;
    if (!total){ document.getElementById("importMsg").textContent = en ? "No names found." : "Tidak ada nama yang terbaca."; return; }
    // Daftar diperbesar otomatis jika nama lebih banyak daripada slot (maksimal 50 tim).
    const teams = Math.max(roster.teams, Math.min(MAX, Math.ceil(names.length / per)));
    for (let i = roster.slots.length; i < teams * per; i++) roster.slots.push({ name: `Pemain ${i + 1}`, gender: null, rank: null, cat: null });
    roster.teams = teams;
    const cap = roster.slots.length, used = names.slice(0, cap);
    used.forEach((nm, i) => { roster.slots[i].name = nm ? nm.slice(0, 40) : `Pemain ${i + 1}`; });
    renderRoster();
    document.getElementById("importScrim").hidden = true;
    const inn = used.filter(Boolean).length;
    showRemindToast((en ? `${inn} players imported.` : `${inn} pemain dimasukkan.`) + (inn < total ? (en ? ` ${total - inn} left out (maximum ${MAX} teams).` : ` ${total - inn} tidak muat (maksimal ${MAX} tim).`) : ""));
  }
  // Running text untuk label lapangan di Final gabungan yang terlalu panjang.
  setInterval(() => {
    document.querySelectorAll(".am-final-row .mi-court").forEach(el => {
      if (!el.dataset.mqText){
        if (el.scrollWidth <= el.clientWidth + 1) return;
        el.dataset.mqText = el.textContent.trim();
      }
      const txt = el.dataset.mqText;
      const over = el.querySelector(".mq-in") ? el.querySelector(".mq-in").scrollWidth > el.clientWidth + 1 : el.scrollWidth > el.clientWidth + 1;
      if (!el.querySelector(".mq-in")){
        if (!over){ delete el.dataset.mqText; return; }
        el.innerHTML = `<span class="mq-in">${esc(txt)}&nbsp;&nbsp;&nbsp;&nbsp;${esc(txt)}&nbsp;&nbsp;&nbsp;&nbsp;</span>`;
      } else if (!over){
        el.textContent = txt; delete el.dataset.mqText;
      }
    });
  }, 800);
  document.getElementById("rosterImport").addEventListener("click", () => {
    document.getElementById("importText").value = "";
    document.getElementById("importMsg").textContent = "";
    document.getElementById("importScrim").hidden = false;
  });
  document.getElementById("importFile").addEventListener("change", e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (!fileOk(f, 1, "teks")){ e.target.value = ""; return; }
    const rd = new FileReader();
    rd.onload = () => { document.getElementById("importText").value = String(rd.result || ""); };
    rd.readAsText(f);
    e.target.value = ""; // file yang sama bisa dipilih lagi
  });
  document.getElementById("importApply").addEventListener("click", applyImport);
  document.getElementById("importHelp").addEventListener("click", e => {
    const box = document.getElementById("importReq"), open = box.hidden;
    box.hidden = !open; e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  document.getElementById("importCancel").addEventListener("click", () => { document.getElementById("importScrim").hidden = true; });
  document.getElementById("importScrim").addEventListener("click", e => { if (e.target.id === "importScrim") e.target.hidden = true; });
  document.getElementById("pickScrim").addEventListener("click", e => { if (e.target.id === "pickScrim") closePick(); });
  document.getElementById("pickOpts").addEventListener("click", e => {
    const b = e.target.closest("button[data-val]");
    if (!b) return;
    const fn = pickHandler;
    const v = b.dataset.val || null;
    closePick();
    if (fn) fn(v);
  });
  document.getElementById("customScrim").addEventListener("click", e => { if (e.target.id === "customScrim") closeCustom(); });
  document.getElementById("customGanda").addEventListener("click", () => { customMode = "ganda"; paintCustom(); });
  document.getElementById("customSolo").addEventListener("click", () => { customMode = "solo"; paintCustom(); });
  document.getElementById("customApply").addEventListener("click", applyCustom);

  const viewList = document.getElementById("viewList");
  const viewFull = document.getElementById("viewFull");
  function playIntro(){
    document.body.classList.remove("intro");
    void document.body.offsetWidth;
    document.body.classList.add("intro");
    playIntro.at = performance.now();
    clearTimeout(playIntro.t);
    playIntro.t = setTimeout(() => document.body.classList.remove("intro"), 1600);
  }
  function setView(v){
    document.body.classList.toggle("view-full", v === "full");
    document.body.classList.toggle("view-list", v === "list");
    viewList.setAttribute("aria-pressed", String(v === "list"));
    viewFull.setAttribute("aria-pressed", String(v === "full"));
    playIntro();
  }
  viewList.addEventListener("click", () => setView("list"));
  viewFull.addEventListener("click", () => setView("full"));

  const themeBtn = document.getElementById("themeBtn");
  let theme = "light";
  function hslOf(hex){
    const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
    let h=0,sat=0;
    if(d){ sat=d/(1-Math.abs(2*l-1)); h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h=(h*60+360)%360; }
    return [h,sat*100,l*100];
  }
  function applyAccent(hex){
    const root=document.documentElement.style;
    const names=["--ok","--lime","--focus","--ok-deep","--court","--court-deep","--night","--danger","--danger-deep"];
    if(!hex){ names.forEach(n=>root.removeProperty(n)); return; }
    const [h,sat]=hslOf(hex), sa=Math.max(35,Math.min(sat,90)), c=(l,k)=>`hsl(${h.toFixed(0)} ${(k||sa).toFixed(0)}% ${l}%)`;
    root.setProperty("--ok",hex); root.setProperty("--lime",hex); root.setProperty("--focus",hex);
    root.setProperty("--ok-deep",c(38)); root.setProperty("--court",c(15,sa*.7)); root.setProperty("--court-deep",c(9,sa*.7));
    root.setProperty("--night",c(5,sa*.6)); root.setProperty("--danger",c(15,sa*.7)); root.setProperty("--danger-deep",c(9,sa*.7));
  }
  function setTheme(t, remember = true){
    theme = t;
    document.documentElement.dataset.theme = t;
    themeBtn.setAttribute("aria-pressed", String(t === "dark"));
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = t === "dark" ? "#081018" : "#DDE5EA";
    refreshInk();
    applyStatic();
    if (remember) try { localStorage.setItem("padelTheme", t); } catch(err) {}
  }
  themeBtn.addEventListener("click", () => { hasSavedTheme = true; setTheme(theme === "dark" ? "light" : "dark"); });

  // bahasa: Indonesia (id) dan English (en)
  function setLang(next){
    const prevDefault = T[lang].defaultTitle;
    lang = next;
    document.documentElement.lang = next === "en" ? "en" : "id";
    if (tournamentName === prevDefault) tournamentName = T[lang].defaultTitle;
    applyStatic();
    applyTitle();
    render();
    if (!document.getElementById("typeNote").hidden) setTypeNote();
    paintRulesSummary();
    try { localStorage.setItem("padelLang", next); } catch(err) {}
  }
  document.getElementById("langBtn").addEventListener("click", () => setLang(lang === "id" ? "en" : "id"));

  let tutT = null;
  function tutItems(){
    const en = lang === "en";
    return en ? [
      ["Spin players", "Draws the order of players or pairs fairly. Fill in the names, press Spin, and the winner moves to the next bracket slot."],
      ["Player list", "Set each player's name, gender, and rank. Used for doubles and mixicano."],
      ["Doubles mode", "Players are grouped into pairs. Turn it on from Set up bracket. In spin, Keep pairs makes one pair come out together."],
      ["Standings", "Shows team or player ranking from the scores entered."],
      ["History and save history", "Keeps finished tournaments on this device so you can open them again."],
      ["Save PNG and share", "Download the bracket as an image or share it to other apps."],
      ["Undo and redo", "Undo or redo changes to scores and schedules."],
      ["Zoom and screen view", "Enlarge or shrink the bracket, and pick a phone or laptop view."],
      ["Expanded tab", "Opens spin or standings in a new tab. Data follows the main page."],
      ["Music and sound", "Plays background music at random. The Sound button mutes music and effects."],
      ["Login", "Optional. Used to save your data to an account."]
    ] : [
      ["Spin pemain", "Mengundi urutan pemain atau pasangan secara adil. Isi nama, tekan Spin, dan pemenang masuk ke posisi bagan berikutnya."],
      ["Daftar pemain", "Atur nama, jenis kelamin, dan peringkat tiap pemain. Dipakai untuk mode ganda dan mixicano."],
      ["Mode ganda", "Pemain dibuat berpasangan. Aktifkan dari Buat bagan. Di spin, Keep pairs membuat satu pasangan keluar bersamaan."],
      ["Klasemen", "Menampilkan peringkat tim atau pemain dari skor yang sudah diisi."],
      ["Riwayat dan simpan riwayat", "Menyimpan turnamen yang sudah selesai di perangkat ini supaya bisa dibuka lagi."],
      ["Simpan PNG dan bagikan", "Mengunduh bagan sebagai gambar, atau membagikannya ke aplikasi lain."],
      ["Batal dan ulang", "Membatalkan atau mengulang perubahan skor dan jadwal."],
      ["Zoom dan tampilan layar", "Memperbesar atau memperkecil bagan, dan memilih tampilan HP atau laptop."],
      ["Tab perluasan", "Membuka spin atau klasemen di tab baru. Datanya mengikuti halaman utama."],
      ["Musik dan suara", "Memutar musik latar secara acak. Tombol Suara mematikan musik dan efek bunyi."],
      ["Masuk", "Opsional. Dipakai untuk menyimpan data ke akun."]
    ];
  }
  function renderTutorial(){
    const T2 = tutItems();
    const box = document.getElementById("tutList");
    if (!box) return;
    /* Satu kotak saja: isinya berganti-ganti setiap 4,5 detik. */
    box.innerHTML = `<div class="tut-card" id="tutCard" aria-live="polite"></div>`;
    const card = document.getElementById("tutCard");
    let i = 0;
    const show = () => {
      const L = tutItems();
      const [h, p] = L[i % L.length];
      card.innerHTML = `<h3>${esc(h)}</h3><p>${esc(p)}</p>`;
      card.classList.remove("tut-in"); void card.offsetWidth; card.classList.add("tut-in");
      i = (i + 1) % L.length;
    };
    clearInterval(tutT);
    show();
    tutT = setInterval(show, 4500);
  }
  function renderTicker(){
    const en = lang === "en";
    const feats = en
      ? ["Spin players", "Standings", "Player list", "Full bracket", "Show 3rd place", "Bracket pages 1 to 5", "Auto qualify or preliminary round", "Save PNG", "Share", "Save history", "History", "Reminder", "Undo and redo", "Zoom", "Desktop and mobile view", "Bracket colours and transparency", "Reset colours", "Categories Junior, Adult, Veteran", "Music", "Dark mode", "Login", "Expanded spin and standings tab", "Language switch"]
      : ["Spin pemain", "Klasemen", "Daftar pemain", "Bagan lengkap", "Tampilkan juara 3", "Halaman bagan 1 sampai 5", "Lolos otomatis atau babak penyisihan", "Simpan PNG", "Bagikan", "Simpan riwayat", "Riwayat", "Pengingat", "Batal dan ulang", "Perbesar", "Tampilan HP atau Laptop", "Warna bagan dan transparansi", "Reset warna", "Kategori Junior, Dewasa, Veteran", "Musik", "Mode gelap", "Masuk", "Perluas spin dan klasemen", "Ganti bahasa"];
    const head = en ? "Types: " : "Tipe: ";
    const fhead = en ? "Features: " : "Fitur: ";
    const put = (id, label, list, times = 1) => {
      const set = `<div class="tk-set"><span class="tk-label">${esc(label)}</span>${list.map(x => `<span class="tk-item">${esc(x)}</span>`).join("")}</div>`;
      const track = document.getElementById(id);
      if (track) track.innerHTML = set.repeat(times * 2);
    };
    put("tickerTrack", head, TYPES.map(x => x.label), 3);
    put("tickerFeat", fhead, feats);
  }
const I2E = {"Putar":"Spin","+ Tambah sponsor": "+ Add sponsor", "Bagikan": "Share", "Buka menu": "Open menu", "Cara memakai bagan": "How to use the bracket", "Cara menghitung": "How to score", "Fitur": "Features", "Halaman bagan": "Bracket pages", "Kategori umur": "Age category", "Kembali ke aturan turnamen": "Back to tournament rules", "Kembali ke halaman utama": "Back to home", "Kurangi poin tim A": "Subtract points, team A", "Kurangi poin tim B": "Subtract points, team B", "Tambah poin tim A": "Add points, team A", "Tambah poin tim B": "Add points, team B", "Masuk": "Log in", "Olahraga": "Sport", "Perbesar": "Zoom in", "Perkecil": "Zoom out", "Perluas skor": "Expand score", "Perluas spin": "Expand spin", "Tipe turnamen": "Tournament type", "Tutup menu": "Close menu", "Ukuran bagan": "Bracket size", "Spin": "Spin", "Buat bagan turnamen": "Build a tournament bracket", "padel dan pickleball": "padel and pickleball", "dengan mudah": "made easy", "Atur pemain, isi skor, dan jadwal tiap pertandingan. Bagan bisa diekspor ke PDF. Masuk bersifat opsional, dan dipakai untuk menyimpan data ke akun Anda.": "Set up players, enter scores, and schedule each match. The bracket can be exported to PDF. Log in is optional and is used to save your data to an account.", "Mulai turnamen": "Start tournament", "Daftar": "Sign up", "Berikutnya": "Next", "Kata sandi (minimal 6 karakter)": "Password (at least 6 characters)", "Email": "Email", "Tim": "Team", "Suara nyala": "Sound on", "Aturan turnamen": "Tournament rules", "TIPE TURNAMEN": "TOURNAMENT TYPE", "Mau main dengan cara apa?": "How do you want to play?", "Padel. Pasangan tetap sepanjang turnamen. Pemenang tiap laga lanjut ke babak berikutnya, dan yang kalah langsung gugur. Skor memakai aturan padel.": "Padel. Fixed pairs for the whole tournament. Winners of each match move on to the next round, and losers are out right away. Scores follow padel rules.", "DAFTAR PEMAIN": "PLAYER LIST", "Isi nama pemain atau tim. Nama akan masuk ke bagan setelah disimpan.": "Enter player or team names. Names go into the bracket after saving.", "Daftar pemain": "Player list", "LAPANGAN DAN FORMAT PERTANDINGAN": "COURTS AND MATCH FORMAT", "Atur jumlah lapangan, cara menghitung pertandingan, dan format setnya.": "Set the number of courts, how matches are scored, and the set format.", "Jumlah lapangan (1 sampai 20)": "Number of courts (1 to 20)", "Jumlah poin tetap": "Fixed points", "Berdasarkan waktu": "By time", "Pilih cara menghitung dulu.": "Choose a scoring method first.", "NAMA, JADWAL, LOKASI, DAN SPONSOR": "NAME, SCHEDULE, LOCATION AND SPONSOR", "Opsional. Bisa diisi sekarang atau nanti di halaman bagan.": "Optional. You can fill this in now or later on the bracket page.", "Nama turnamen": "Tournament name", "Jadwal pertandingan": "Match schedule", "Lokasi": "Location", "Sponsor": "Sponsor", "Sponsor (nama dan foto opsional)": "Sponsor (name and optional photo)", "Nama sponsor": "Sponsor name", "Foto": "Photo", "Hapus": "Remove", "Padel": "Padel", "Pickleball": "Pickleball", "Tim (Padel)": "Team (Padel)", "Nama, jadwal, dan lokasi turnamen": "Tournament name, schedule and location", "Simpan PNG": "Save PNG", "Simpan riwayat": "Save history", "Simpan turnamen": "Save tournament", "Daftar turnamen": "Tournament list", "Riwayat": "History", "Pengingat: Off": "Reminder: Off", "Mode gelap": "Dark mode", "Buat bagan": "Build bracket", "Lolos otomatis": "Auto qualify", "Babak penyisihan": "Preliminary round", "Tampilan": "View", "Tampilan layar": "Screen view", "HP": "Phone", "Bagan lengkap": "Full bracket", "Tampilkan juara 3": "Show 3rd place", "Warna": "Colours", "Tema": "Theme", "Kotak bagan": "Bracket boxes", "Oval jam": "Time oval", "Oval lapangan": "Court oval", "Transparan": "Transparency", "Semua kotak": "All boxes", "Kembalikan semua warna": "Reset all colours", "Reset warna": "Reset colours", "Aksi": "Actions", "Ekspor PDF": "Export PDF", "Pemain (0)": "Players (0)", "Belum diisi": "Not filled in", "Keep pairs": "Keep pairs", "Edit nama": "Edit names", "Spin pemain": "Spin players", "Nama pemain, satu per baris (dari daftar pemain)": "Player names, one per line (from the player list)"};
  /* Teks statis bahasa Indonesia diterjemahkan ke English saat mode English (dikembalikan saat Indonesia) */
  const locOrig = new WeakMap();
  const locAttr = ["aria-label", "title", "placeholder"];
  let locBusy = false;
  function localizeAll(){
    if (locBusy) return; locBusy = true;
    try {
      const en = lang === "en";
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())){
        const raw = n.nodeValue, t = raw.trim();
        if (!t) continue;
        if (!locOrig.has(n)){ if (I2E[t] !== undefined) locOrig.set(n, t); else continue; }
        const orig = locOrig.get(n);
        if (t !== orig && t !== I2E[orig]) continue;
        const target = en ? I2E[orig] : orig;
        if (t !== target) n.nodeValue = raw.replace(t, target);
      }
      document.querySelectorAll("[aria-label],[title],[placeholder]").forEach(el => {
        locAttr.forEach(a => {
          const v = el.getAttribute(a); if (v === null) return;
          const key = "data-loc-" + a.replace(/[^a-z]/g, "");
          if (!el.hasAttribute(key)){ if (I2E[v.trim()] === undefined) return; el.setAttribute(key, v.trim()); }
          const orig = el.getAttribute(key), vt = v.trim();
          if (vt !== orig && vt !== I2E[orig]) return;
          const target = en ? I2E[orig] : orig;
          if (vt !== target) el.setAttribute(a, target);
        });
      });
    } finally { locBusy = false; }
  }
  let locT = null;
  new MutationObserver(() => { clearTimeout(locT); locT = setTimeout(localizeAll, 60); })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  function applyStatic(){
    const t = tr();
    renderTicker();
    renderTutorial();
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set("heroLead", t.lead);
    const en2 = lang === "en";
    set("nameOpen", en2 ? "Tournament name" : "Nama turnamen");
    set("sponsorOpen", "Sponsor");
    set("lblDlgName", en2 ? "Tournament name" : "Nama turnamen");
    set("lblDlgSched", en2 ? "Match schedule" : "Jadwal pertandingan");
    set("lblDlgLoc", en2 ? "Location" : "Lokasi");
    set("lblDlgSponsor", en2 ? "Sponsors (name and optional photo)" : "Sponsor (nama dan foto opsional)");
    set("lblDlgLogo", en2 ? "Tournament logo (optional)" : "Logo turnamen (opsional)");
    set("logoPickTxt", en2 ? "Choose logo" : "Pilih logo");
    set("infoCancel", en2 ? "Cancel" : "Batal");
    set("infoSave", en2 ? "Save" : "Simpan");
    set("sponsorAdd", en2 ? "+ Add sponsor" : "+ Tambah sponsor");
    set("autoScheduleBtn", en2 ? "Auto-schedule" : "Jadwalkan otomatis");
    set("backupExportBtn", en2 ? "Export backup" : "Ekspor cadangan");
    set("backupImportBtn", en2 ? "Restore backup" : "Pulihkan cadangan");
    set("scheduleCheckBtn", en2 ? "Check schedule conflicts" : "Cek bentrok jadwal");
    set("autoScheduleTitle", en2 ? "Auto-schedule" : "Jadwalkan otomatis");
    set("autoScheduleNote", en2 ? "This replaces the schedule on the currently open bracket page, arranged by round and court." : "Jadwal pada halaman bagan yang sedang dibuka akan diganti, disusun per babak dan lapangan.");
    document.querySelector('label[for="autoScheduleDate"]').textContent = en2 ? "Start date" : "Tanggal mulai";
    document.querySelector('label[for="autoScheduleTime"]').textContent = en2 ? "First match time" : "Jam pertandingan pertama";
    document.querySelector('label[for="autoScheduleDuration"]').textContent = en2 ? "Match duration (minutes)" : "Durasi tiap pertandingan (menit)";
    document.querySelector('label[for="autoScheduleBreak"]').textContent = en2 ? "Break between rounds (minutes)" : "Jeda antar babak (menit)";
    set("autoScheduleCancel", en2 ? "Cancel" : "Batal");
    set("autoScheduleApply", en2 ? "Create schedule" : "Buat jadwal");
    renderSponsor();
    localizeAll();
    set("menuTitle", t.menu);
    set("buildSec", t.buildSec);
    { const cb = document.getElementById("clearScoreBtn"); if (cb) cb.textContent = t === T.en ? "Reset all scores" : "Reset semua skor"; }
    { const ml = document.getElementById("menuLogin"); if (ml) ml.textContent = t === T.en ? "Sign in" : "Masuk"; }
    { const dl = t === T.en ? ["Bracket settings","Screen","Features","Bracket","View","Settings","Profile","Chat"] : ["Pengaturan bagan","Layar","Fitur","Bagan","Tampilan","Setting","Profil","Chat"]; dl.forEach((x, i) => { const el = document.getElementById("dk" + i); if (el) el.textContent = x; }); const sc = document.querySelector("#dkShortcut .dk-lbl"); if (sc) sc.textContent = dl[7]; const pt = document.getElementById("profileTitle"), ptt = document.getElementById("profileTournamentsTitle"), pat = document.getElementById("profileActionsTitle"), hs = document.getElementById("histSaveBtn"), hl = document.getElementById("histBtn"); if (pt) pt.textContent = t === T.en ? "Profile" : "Profil"; if (ptt) ptt.textContent = t === T.en ? "Saved tournaments" : "Turnamen tersimpan"; if (pat) pat.textContent = t === T.en ? "Save & backup" : "Simpan & cadangan"; if (hs) hs.textContent = t === T.en ? "Save tournament" : "Simpan turnamen"; if (hl) hl.textContent = t === T.en ? "Tournament list" : "Daftar turnamen"; const pb = document.getElementById("profileLoginBtn"), po = document.getElementById("profileLogoutBtn"); if (pb) pb.textContent = t === T.en ? "Sign in" : "Masuk"; if (po) po.textContent = t === T.en ? "Sign out" : "Keluar"; }
    // Label tombol pintasan (dok melayang) ikut bahasa yang dipilih.
    { const fl = t === T.en ? { fdTournament: "Tournament", fdBracket: "Bracket", fdChat: "Chat", fdLogin: "Log in" } : { fdTournament: "Turnamen", fdBracket: "Bagan", fdChat: "Chat", fdLogin: "Masuk" };
      Object.keys(fl).forEach(id => { const b = document.getElementById(id); if (!b) return; const lb = b.querySelector(".fd-lbl"); if (lb) lb.textContent = fl[id]; b.title = fl[id]; b.setAttribute("aria-label", fl[id]); }); }
    set("pagesSec", t.pagesSec);
    set("stageClear", t.stageClear);
    paintStage();
    paintThird();
    set("colorLabel", t.colorLabel);
    set("locLabel", t.locLabel);
    set("schedLabel", t.schedLabel);
    document.getElementById("schedInput").placeholder = t.schedPh;
    document.getElementById("locInput").placeholder = t.locPh;
    set("accentReset", t.colorReset);
    set("cAccent", t.cAccent); set("cBg", t.cBg); set("cArt", t.cArt); set("cArt2", t.cArt2); set("bgDotsLabel", t.bgDots); set("cMiT", t.cMiT); set("cMiC", t.cMiC); set("alphaLabel", t.alphaLabel); set("aBox", t.aBox);
    set("countLabel", t.countLabel);
    set("buildBtn", t.buildBtn);
    set("oddLabel", t.oddLabel);
    set("oddBye", t.oddBye);
    set("oddPlay", t.oddPlay);
    set("zoomReset", t.zoomReset);
    document.getElementById("zoomIn").setAttribute("aria-label", t.zoomIn);
    document.getElementById("zoomOut").setAttribute("aria-label", t.zoomOut);
    set("rosterOpen", t.rosterBtn);
    set("rosterTitle", t.rosterTitle);
    set("rosterShuffle", t.rosterShuffle);
    set("rosterPair", t.rosterPair);
    set("rosterReset", t.rosterReset);
    paintPair();
    set("rosterCustom", t.rosterCustom);
    set("rosterDone", t.rosterDone);
    set("customTitle", t.customTitle);
    set("customTeamsLabel", t.customTeamsLabel);
    set("customGanda", t.ganda);
    set("customSolo", t.solo);
    set("customApply", t.customApply);
    set("legJ", t.junior);
    set("legD", t.dewasa);
    set("legV", t.veteran);
    set("catHint", t.catHint);
    set("helpTitle", t.helpTitle);
    set("helpDone", t.helpDone);
    document.getElementById("homeBtn").setAttribute("aria-label", t.backHome);
    set("timerLbl", t.timeLeft);
    document.getElementById("homeBtn").title = t.backHome;
    set("authTitle", t.authTitle); set("authEmailLbl", t.authEmailLbl); set("authPassLbl", t.authPassLbl);
    set("authLoginBtn", t.authLogin); set("authSignupBtn", t.authSignup); set("authCloseBtn", t.authClose);
    document.querySelectorAll("#authGoogleBtn span,#gateGoogleBtn span").forEach(el => { el.textContent = t.authGoogle; });
    updateAuthBtn();
    set("spinOpen", t.spinOpen); set("spinTitle", t.spinTitle); set("spinLbl", t.spinLbl);
    set("spinGo", t.spinGo); set("spinDone", t.spinDone);
    paintWheel();
    document.getElementById("helpBody").innerHTML = t.helpItems.map(([h, p]) => `<div class="help-item"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("");
    document.getElementById("helpBtn").setAttribute("aria-label", t.helpTitle);
    if (!document.getElementById("rosterScrim").hidden) renderRoster();
    set("viewSec", t.viewSec);
    set("viewList", t.viewList);
    set("undoBtn", t.undoBtn); set("redoBtn", t.redoBtn);
    set("viewFull", t.viewFull);
    set("themeBtn", theme === "dark" ? t.modeLight : t.modeDark);
    set("langBtn", t.langBtn);
    set("actSec", t.actSec);
    set("pdfBtn", t.pdf);
    set("scrollHint", t.scrollHint);
    set("thirdTitle", t.thirdTitle);
    set("footerText", footerText());
    set("dlgTitle", t.dialogTitle);
    set("doneBtn", t.done);
    menuBtn.setAttribute("aria-label", t.openMenu);
    document.getElementById("closeMenu").setAttribute("aria-label", t.closeMenu);
    document.querySelector('#scrim .tri-plus[data-side="a"]').setAttribute("aria-label", t.plusA);
    document.querySelector('#scrim .tri-minus[data-side="a"]').setAttribute("aria-label", t.minusA);
    document.querySelector('#scrim .tri-plus[data-side="b"]').setAttribute("aria-label", t.plusB);
    document.querySelector('#scrim .tri-minus[data-side="b"]').setAttribute("aria-label", t.minusB);
    document.getElementById("boardSection").setAttribute("aria-label", t.thirdTitle);
    paintOdd();
    paintCat();
    const featureGrid = document.querySelector("#drawer .drawer-sec[data-ic='2'] .feat-grid");
    if (featureGrid){
      [...featureGrid.querySelectorAll("button")].sort((a,b) => a.textContent.trim().localeCompare(b.textContent.trim(), lang === "en" ? "en" : "id")).forEach(b => featureGrid.appendChild(b));
    }
  }

  let savedLang = "id", savedTheme = "light", hasSavedTheme = false;
  try { savedLang = localStorage.getItem("padelLang") || "id"; } catch(err) {}
  try { savedTheme = localStorage.getItem("padelTheme") || ""; hasSavedTheme = !!savedTheme; } catch(err) {}
  const systemTheme = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  if (savedTheme !== "light" && savedTheme !== "dark") savedTheme = systemTheme && systemTheme.matches ? "dark" : "light";
  if (savedLang !== "id" && savedLang !== "en") savedLang = "id";
  lang = savedLang;
  document.documentElement.lang = lang === "en" ? "en" : "id";
  tournamentName = T[lang].defaultTitle;
  try { curPage = Math.min(PAGE_COUNT - 1, Math.max(0, Number(localStorage.getItem("padelPage")) || 0)); } catch (err) { curPage = 0; }
  amMigrate();
  loadState();
  loadMI();
  document.getElementById("stageA").addEventListener("click", () => setStage(2));
  document.getElementById("stageB").addEventListener("click", () => setStage(4));
  document.getElementById("stageClear").addEventListener("click", () => setStage(0));
  paintStage();
  try { thirdOn = localStorage.getItem(storeKey() + ":third3") === "1"; } catch (err) {}
  document.getElementById("thirdBtn").addEventListener("click", () => {
    thirdOn = !thirdOn;
    try { localStorage.setItem(storeKey() + ":third3", thirdOn ? "1" : "0"); } catch (err) {}
    paintThird(); render();
  });
  /* Nama turnamen, jadwal, lokasi, dan sponsor */
  let infoMode = "name";
  function loadSponsors(){
    let raw = ""; try { raw = localStorage.getItem(storeKey() + ":sponsor") || ""; } catch (e) {}
    if (!raw) return [];
    if (raw.trim().startsWith("[")){ try { return JSON.parse(raw).filter(x => x && (x.name || "").trim()); } catch (e) { return []; } }
    return raw.split(",").map(x => ({ name: x.trim(), img: "" })).filter(x => x.name);
  }
  function renderSponsor(){
    const box = document.getElementById("sponsorTk"), track = document.getElementById("sponsorTrack");
    if (!box || !track) return;
    const list = loadSponsors();
    if (!list.length){ box.hidden = true; track.innerHTML = ""; return; }
    const set = `<div class="tk-set"><span class="tk-label">Sponsor:</span>${list.map(x => `<span class="tk-item">${x.img ? `<img class="tk-img" src="${safeImg(x.img)}" alt="">` : ""}${esc(x.name)}</span>`).join("")}</div>`;
    track.innerHTML = set + set;
    box.hidden = false;
  }
  let sponsorDraft = [];
  function drawSponsorRows(){
    const box = document.getElementById("sponsorList"); if (!box) return;
    const en = lang === "en";
    box.innerHTML = sponsorDraft.map((x, i) => `
      <div class="sp-row">
        <input class="auth-input sp-name" data-i="${i}" type="text" maxlength="60" value="${esc(x.name)}" placeholder="${en ? "Sponsor name" : "Nama sponsor"}">
        <label class="sp-photo">${x.img ? `<img src="${safeImg(x.img)}" alt="">` : (en ? "Photo" : "Foto")}<input type="file" accept="image/*" data-i="${i}" hidden></label>
        <button class="sp-del" type="button" data-i="${i}" aria-label="${en ? "Remove" : "Hapus"}">×</button>
      </div>`).join("");
  }
  // Semua file dibuka di browser saja, dengan batas jenis dan ukuran.
  function fileOk(file, maxMB, kind){
    const en = lang === "en";
    const good = kind === "gambar" ? /^image\/(png|jpeg|gif|webp)$/.test(file.type) : kind === "teks" ? /\.(csv|tsv|txt)$/i.test(file.name) : /\.json$/i.test(file.name);
    if (!good){ showRemindToast(kind === "gambar" ? (en ? "Use a PNG, JPG, GIF or WebP image." : "Pakai gambar PNG, JPG, GIF, atau WebP.") : kind === "teks" ? (en ? "Use a CSV, TSV or TXT file." : "Pakai file CSV, TSV, atau TXT.") : (en ? "Use a .json backup file." : "Pakai file cadangan .json.")); return false; }
    if (file.size > maxMB * 1048576){ showRemindToast(en ? `File too large (maximum ${maxMB} MB).` : `File terlalu besar (maksimal ${maxMB} MB).`); return false; }
    return true;
  }
  function resizeImg(file){
    if (!fileOk(file, 10, "gambar")) return Promise.resolve(null);
    return new Promise(res => {
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, 160 / Math.max(im.width, im.height));
          const c = document.createElement("canvas");
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL("image/png"));
        };
        im.onerror = () => { showRemindToast(lang === "en" ? "This image could not be read." : "Gambar ini tidak bisa dibaca."); res(null); };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  document.getElementById("sponsorAdd").addEventListener("click", () => { sponsorDraft.push({ name: "", img: "" }); drawSponsorRows(); });
  document.getElementById("sponsorList").addEventListener("input", e => {
    if (e.target.classList.contains("sp-name")) sponsorDraft[+e.target.dataset.i].name = e.target.value;
  });
  document.getElementById("sponsorList").addEventListener("change", async e => {
    if (e.target.type === "file" && e.target.files[0]){
      const i = +e.target.dataset.i;
      const img = await resizeImg(e.target.files[0]);
      if (img) sponsorDraft[i].img = img;
      drawSponsorRows();
    }
  });
  document.getElementById("sponsorList").addEventListener("click", e => {
    const b = e.target.closest(".sp-del");
    if (b){ sponsorDraft.splice(+b.dataset.i, 1); drawSponsorRows(); }
  });
  function openInfo(mode){
    infoMode = mode;
    const en = lang === "en";
    document.getElementById("nameFields").hidden = mode !== "name";
    document.getElementById("sponsorFields").hidden = mode !== "sponsor";
    document.getElementById("infoTitle").textContent = mode === "name" ? (en ? "Tournament name, schedule and location" : "Nama, jadwal, dan lokasi turnamen") : (en ? "Sponsors" : "Sponsor");
    if (mode === "name"){
      document.getElementById("dlgName").value = tournamentName === T[lang].defaultTitle ? "" : tournamentName;
      document.getElementById("dlgSched").value = document.getElementById("schedInput").value;
      document.getElementById("dlgLoc").value = document.getElementById("locInput").value;
      logoDraft = loadLogo(); paintLogoPick();
    } else {
      sponsorDraft = loadSponsors().map(x => ({ name: x.name, img: x.img || "" }));
      if (!sponsorDraft.length) sponsorDraft.push({ name: "", img: "" });
      drawSponsorRows();
    }
    document.getElementById("infoScrim").hidden = false;
    document.querySelector(mode === "name" ? "#dlgName" : "#sponsorList input")?.focus();
  }
  function closeInfo(){ document.getElementById("infoScrim").hidden = true; }
  document.getElementById("nameOpen").addEventListener("click", () => openInfo("name"));
  document.getElementById("sponsorOpen").addEventListener("click", () => openInfo("sponsor"));
  document.getElementById("infoCancel").addEventListener("click", closeInfo);
  document.getElementById("infoScrim").addEventListener("click", e => { if (e.target.id === "infoScrim") closeInfo(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !document.getElementById("infoScrim").hidden) closeInfo(); });
  // Logo turnamen: disimpan per halaman, tampil di samping nama turnamen.
  let logoDraft = "";
  function loadLogo(){ try { return safeImg(localStorage.getItem(storeKey() + ":logo") || ""); } catch (e) { return ""; } }
  function paintLogoPick(){
    const im = document.getElementById("logoPrev");
    im.src = logoDraft || ""; im.hidden = !logoDraft;
    document.getElementById("logoPickTxt").hidden = !!logoDraft;
  }
  function paintTitleLogo(){
    const im = document.getElementById("titleLogo"); if (!im) return;
    const src = loadLogo();
    im.src = src || ""; im.hidden = !src;
    const fl = document.getElementById("fdLogo");
    if (fl){ fl.src = src || ""; fl.hidden = !src; }
  }
  document.getElementById("dlgLogo").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0];
    if (f) { const img = await resizeImg(f); if (img){ logoDraft = img; paintLogoPick(); } }
    e.target.value = "";
  });
  document.getElementById("logoClear").addEventListener("click", () => { logoDraft = ""; paintLogoPick(); });
  document.getElementById("infoSave").addEventListener("click", () => {
    if (infoMode === "name"){
      const nm = document.getElementById("dlgName").value.trim();
      tournamentName = nm || T[lang].defaultTitle;
      const sc = document.getElementById("schedInput"), lc = document.getElementById("locInput");
      sc.value = document.getElementById("dlgSched").value.trim(); sc.dispatchEvent(new Event("input"));
      lc.value = document.getElementById("dlgLoc").value.trim(); lc.dispatchEvent(new Event("input"));
      try { if (logoDraft) localStorage.setItem(storeKey() + ":logo", logoDraft); else localStorage.removeItem(storeKey() + ":logo"); } catch (e) {}
      applyTitle();
    } else {
      const clean = sponsorDraft.map(x => ({ name: (x.name || "").trim(), img: x.img || "" })).filter(x => x.name);
      try { localStorage.setItem(storeKey() + ":sponsor", JSON.stringify(clean)); } catch (e) {}
      renderSponsor();
    }
    closeInfo();
  });
  document.getElementById("locInput").addEventListener("input", e => { try { localStorage.setItem(storeKey() + ":loc", e.target.value); } catch (err) {} });
  document.getElementById("schedInput").addEventListener("input", e => { try { localStorage.setItem(storeKey() + ":sched", e.target.value); } catch (err) {} });
  /* Lebar kolom jadwal mengikuti isi teks (cadangan untuk browser yang belum mendukung field-sizing) */
  const fitSched = () => { const el = document.getElementById("schedInput"); if (!el) return; if (!CSS.supports("field-sizing", "content")) el.style.width = Math.max(8, (el.value || el.placeholder || "").length + 2) + "ch"; };
  document.getElementById("schedInput").addEventListener("input", fitSched);
  setTimeout(fitSched, 0);
  tickClock(); setInterval(tickClock, 1000);
  refreshInk();
  paintPages();
  document.querySelectorAll(".page-switch [data-page]").forEach(b => b.addEventListener("click", () => switchPage(Number(b.dataset.page))));
  setTheme(savedTheme, false);
  if (systemTheme && systemTheme.addEventListener){
    systemTheme.addEventListener("change", e => {
      if (!hasSavedTheme) setTheme(e.matches ? "dark" : "light", false);
    });
  } else if (systemTheme && systemTheme.addListener){
    systemTheme.addListener(e => { if (!hasSavedTheme) setTheme(e.matches ? "dark" : "light", false); });
  }
  try { const a = localStorage.getItem("padelAccent"); if (a) { document.getElementById("accentPick").value = a; applyAccent(a); } } catch (err) {}
  const boardEl = () => document.getElementById("boardSection");
  function applyBg(v){
    const r=document.documentElement.style;
    if(!v){ r.removeProperty("--box-custom"); r.removeProperty("--box-ink"); return; }
    const lum=(parseInt(v.slice(1,3),16)*299+parseInt(v.slice(3,5),16)*587+parseInt(v.slice(5,7),16)*114)/1000;
    r.setProperty("--box-custom", v); r.setProperty("--box-ink", lum < 140 ? "#ffffff" : "#03100e");
  }
  // Latar: dua warna, kiri (--bg-a) dan kanan (--bg-b). Gradasi dan garisnya dihitung dari keduanya di theme.css.
  const ART = [["artPick","padelArt","--bg-a","#14517c"],["art2Pick","padelArt2","--bg-b","#c9c7c2"]];
  const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");
  // Mode gelap: warna yang terlalu terang (misalnya putih atau kuning) diredupkan supaya teks putih tetap terbaca.
  function artCap(hex, max){
    let c = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
    const lum = v => { const [r, g, b] = v.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    while (lum(c) > max) c = c.map(x => x * 0.96);
    return `rgb(${c.map(Math.round).join(" ")})`;
  }
  function applyArt(i, hex){
    const [id, , prop, def] = ART[i], r = document.documentElement.style;
    if (isHex(hex)){ r.setProperty(prop, hex); r.setProperty(prop + "-dark", artCap(hex, i ? 0.58 : 0.085)); }
    else { r.removeProperty(prop); r.removeProperty(prop + "-dark"); }
    document.getElementById(id).value = isHex(hex) ? hex : def;
    const now = ART.map(([x]) => document.getElementById(x).value.toLowerCase());
    document.querySelectorAll("#bgDots .bg-dot").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.a === now[0] && b.dataset.b === now[1])));
  }
  ART.forEach(([id, key], i) => {
    let v = null; try { v = localStorage.getItem(key); } catch (err) {}
    applyArt(i, v);
    document.getElementById(id).addEventListener("input", e => { applyArt(i, e.target.value); saveColor(key, e.target.value); });
  });
  document.getElementById("bgDots").addEventListener("click", e => {
    const b = e.target.closest(".bg-dot"); if (!b) return;
    [b.dataset.a, b.dataset.b].forEach((v, i) => { applyArt(i, v); saveColor(ART[i][1], v); });
  });
  document.querySelectorAll(".gate").forEach(g => { const c = document.querySelector(".art-bg").cloneNode(true); c.classList.add("gate-art"); c.removeAttribute("class"); c.className = "art-bg gate-art"; c.querySelectorAll("[id]").forEach(el => el.removeAttribute("id")); g.prepend(c); });
  function saveColor(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (err) {} }
  try {
    const g = localStorage.getItem("padelBg");
    if (g) { document.getElementById("bgPick").value = g; applyBg(g); }
  } catch (err) {}
  document.getElementById("accentPick").addEventListener("input", e => { applyAccent(e.target.value); saveColor("padelAccent", e.target.value); });
  document.getElementById("bgPick").addEventListener("input", e => { applyBg(e.target.value); saveColor("padelBg", e.target.value); });
  function applyMi(v, bg, ink){
    const r = document.documentElement.style;
    if (!v) { r.removeProperty(bg); r.removeProperty(ink); return; }
    const lum = (parseInt(v.slice(1,3),16)*299 + parseInt(v.slice(3,5),16)*587 + parseInt(v.slice(5,7),16)*114) / 1000;
    r.setProperty(bg, v); r.setProperty(ink, lum < 140 ? "#ffffff" : "#03100e");
  }
  const MI_PICKS = [["miTPick","padelMiT","--mi-t","--mi-ti","#ffffff"],["miCPick","padelMiC","--mi-c","--mi-ci","#d9f5ec"]];
  MI_PICKS.forEach(([id, key, bg, ink]) => {
    try { const v = localStorage.getItem(key); if (v) { document.getElementById(id).value = v; applyMi(v, bg, ink); } } catch (err) {}
    document.getElementById(id).addEventListener("input", e => { applyMi(e.target.value, bg, ink); saveColor(key, e.target.value); });
  });
  function setAlpha(t){
    document.getElementById("boxAlpha").value = t; document.getElementById("boxAlphaV").textContent = t + "%";
    const r = document.documentElement.style;
    ["--box-a","--mi-ta","--mi-ca"].forEach(v => r.setProperty(v, String(100 - t)));
  }
  (function(){
    let t = 50;
    try {
      if (localStorage.getItem("padelAlpha50Applied") !== "1") {
        localStorage.setItem("padelBoxA", "50");
        localStorage.setItem("padelAlpha50Applied", "1");
      }
      const saved = localStorage.getItem("padelBoxA");
      if (saved !== null && saved !== "") t = Math.min(100, Math.max(0, Number(saved)));
    } catch (err) {}
    setAlpha(t);
    refreshInk();
  })();
  document.getElementById("boxAlpha").addEventListener("input", e => { setAlpha(Number(e.target.value)); try { localStorage.setItem("padelBoxA", e.target.value); } catch (err) {} });
  function refreshInk(){
    const r = document.documentElement.style;
    const get = (n, d) => (r.getPropertyValue(n) || "").trim() || d;
    const lum = h => (parseInt(h.slice(1,3),16)*299 + parseInt(h.slice(3,5),16)*587 + parseInt(h.slice(5,7),16)*114) / 1000;
    // Hanya warna pilihan sendiri yang perlu dihitung; warna bawaan mengikuti tema.
    const under = theme === "dark" ? 20 : 250;
    const ink = (h, a) => (lum(h) * a + under * (1 - a)) < 140 ? "#ffffff" : "#03100e";
    [["--box-custom","--box-a","--box-ink"],["--mi-t","--mi-ta","--mi-ti"],["--mi-c","--mi-ca","--mi-ci"]].forEach(([bg, al, out]) => {
      const c = get(bg, "");
      if (c){ const v = ink(c, Number(get(al, "100")) / 100); r.setProperty(out, v); r.setProperty(out + "-cs", v === "#ffffff" ? "dark" : "light"); }
      else { r.removeProperty(out); r.removeProperty(out + "-cs"); }
    });
  }
  document.getElementById("drawer").addEventListener("input", refreshInk);
  document.getElementById("drawer").addEventListener("click", e => { if (e.target.closest("#accentReset")) refreshInk(); });
  document.getElementById("accentReset").addEventListener("click", () => {
    setAlpha(0); try { localStorage.removeItem("padelBoxA"); } catch (err) {}
    MI_PICKS.forEach(([id, key, bg, ink, def]) => { applyMi(null, bg, ink); document.getElementById(id).value = def; saveColor(key, null); });
    applyAccent(null); applyBg(null);
    document.getElementById("accentPick").value = "#06d6a0"; document.getElementById("bgPick").value = "#ffffff";
    ["padelAccent","padelText","padelBg","padelArt","padelArt2"].forEach(k => saveColor(k, null));
    applyArt(0, null); applyArt(1, null);
  });
  applyStatic();
  applyTitle();
  render();
  playIntro();
})();



/* Garis penyambung: pusatkan di tengah kotak bagan (bukan tengah sel, karena ada jadwal/badge di atasnya). */
(function(){
  let raf = 0;
  function alignMid(){
    if (document.hidden) return;
    const welcome = document.getElementById("gateWelcome");
    const rules = document.getElementById("gateRules");
    if ((welcome && !welcome.hidden) || (rules && !rules.hidden)) return;
    const cells = document.querySelectorAll(".match-cell"), ups = [];
    cells.forEach(c => {
      const m = c.querySelector(":scope > .match-wrap > .match") || c.querySelector(".match");
      if (!m) { if (c.style.getPropertyValue("--mid-y")) ups.push([c, null]); return; }
      const cr = c.getBoundingClientRect(), mr = m.getBoundingClientRect();
      const k = c.offsetHeight ? cr.height / c.offsetHeight : 1; /* skala zoom */
      const dy = ((mr.top + mr.height / 2) - (cr.top + cr.height / 2)) / k;
      const v = Math.round(dy * 10) / 10 + "px";
      if (c.style.getPropertyValue("--mid-y") !== v) ups.push([c, v]);
    });
    ups.forEach(([c, v]) => { if (v == null) c.style.removeProperty("--mid-y"); else c.style.setProperty("--mid-y", v); });
  }
  /* Final gabungan: garis digambar dari posisi kartu yang sebenarnya, jadi selalu menyentuh kartu di kedua ujungnya. */
  const rowRO = window.ResizeObserver ? new ResizeObserver(() => drawFinal()) : null, rowSeen = new WeakSet();
  /* Dipakai bersama dengan tab baru final gabungan (assets/00-final.js). */
  const wireRow = window.padelWire;
  function drawFinal(){
    document.querySelectorAll("#bracket .am-final-row").forEach(row => {
      if (rowRO && !rowSeen.has(row)){ rowSeen.add(row); rowRO.observe(row); }
      wireRow(row);
    });
  }
  const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { alignMid(); drawFinal(); }); };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  if (window.ResizeObserver) new ResizeObserver(queue).observe(document.body);
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  setInterval(queue, 1500); /* tangkap perubahan tinggi kotak (jadwal, badge, font) yang tidak memicu mutasi */
  queue();
})();

