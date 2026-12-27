

/* Chat antar perangkat dengan akun yang sama. Perangkat diberi huruf sesuai urutan masuk: A, B, C, ... */
(function(){
  const $ = id => document.getElementById(id);
  const sb = () => window.padelSb || null;
  const seen = new Set();
  let lastId = 0;
  let pendingOpen = false;
  let deviceId = null, myLetter = null, myUid = null, channel = null, channelUid = null, loadedFor = null, unread = 0, toastTimer = 0;
  try { deviceId = localStorage.getItem("padelDeviceId"); if (!deviceId) { deviceId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)); localStorage.setItem("padelDeviceId", deviceId); } } catch (e) { deviceId = "dev-" + Math.random().toString(36).slice(2); }
  const letterFor = n => { let s = "", k = n; do { s = String.fromCharCode(65 + (k % 26)) + s; k = Math.floor(k / 26) - 1; } while (k >= 0); return s; };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  function showErr(msg){ const el = $("chatErr"); el.textContent = msg || ""; el.hidden = !msg; }
  function chatOpen(){ return !$("chatScrim").hidden; }
  async function ensureDevice(client, uid){
    const { data: mine } = await client.from("chat_devices").select("letter").eq("user_id", uid).eq("device_id", deviceId).maybeSingle();
    if (mine) return mine.letter;
    const { data: all, error } = await client.from("chat_devices").select("letter").eq("user_id", uid);
    if (error) throw error;
    const used = new Set((all || []).map(r => r.letter));
    let n = 0; while (used.has(letterFor(n))) n++;
    const letter = letterFor(n);
    const { error: e2 } = await client.from("chat_devices").insert({ device_id: deviceId, letter: letter });
    if (e2) throw e2;
    return letter;
  }
  function row(m){
    const mine = m.device_id === deviceId;
    return '<div class="chat-msg' + (mine ? ' mine' : '') + '"' + (m.id != null ? ' data-mid="' + m.id + '"' : '') + '><span class="who">PERANGKAT ' + esc(m.letter) + (mine ? " (ini)" : "") + '</span>' + esc(m.body) + '</div>';
  }
  function append(m){
    const list = $("chatList");
    if (m.id != null) { if (seen.has(m.id)) return; seen.add(m.id); }
    const empty = list.querySelector(".chat-empty"); if (empty) empty.remove();
    list.insertAdjacentHTML("beforeend", row(m));
    list.scrollTop = list.scrollHeight;
  }
  function paintBadge(){
    const b = $("chatBadge");
    b.hidden = unread === 0; b.textContent = unread > 9 ? "9+" : String(unread);
    const d = $("dkBadge"); if (d) { d.hidden = unread === 0; d.textContent = b.textContent; }
  }
  function toast(m){
    const t = $("chatToast");
    t.innerHTML = "<b>PESAN BARU DARI PERANGKAT " + esc(m.letter) + "</b>" + esc(m.body.length > 80 ? m.body.slice(0, 80) + "…" : m.body);
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove("show"); setTimeout(() => { t.hidden = true; }, 350); }, 4000);
  }
  function onIncoming(m){
    if (m.id != null) { if (seen.has(m.id)) return; if (m.id > lastId) lastId = m.id; }
    if (m.device_id === deviceId) { if (chatOpen()) append(m); else if (m.id != null) seen.add(m.id); return; }
    if (chatOpen()) { append(m); return; }
    unread++; paintBadge(); toast(m);
    try { if ("Notification" in window && Notification.permission === "granted" && document.hidden) new Notification("Chat: Perangkat " + m.letter, { body: m.body }); } catch (e) {}
  }
  // Dipanggil dari beberapa tempat sekaligus saat login; satu proses saja per akun supaya perangkat tidak terdaftar dua kali.
  let ensuring = null, ensuringUid = null;
  function ensureChannel(uid){
    if (ensuring && ensuringUid === uid) return ensuring;
    ensuringUid = uid;
    const p = ensureChannelNow(uid).finally(() => { if (ensuring === p) ensuring = null; });
    return (ensuring = p);
  }
  async function ensureChannelNow(uid){
    const client = sb(); if (!client || !uid) return;
    if (channel && channelUid === uid) return;
    if (channel) { try { client.removeChannel(channel); } catch (e) {} channel = null; }
    try {
      if (myUid !== uid || !myLetter) { myLetter = await ensureDevice(client, uid); myUid = uid; }
      channel = client.channel("chat-" + uid).on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: "user_id=eq." + uid }, payload => onIncoming(payload.new)).subscribe();
      const { data: top } = await client.from("chat_messages").select("id").eq("user_id", uid).order("id", { ascending: false }).limit(1).maybeSingle();
      lastId = top ? top.id : 0;
      channelUid = uid;
    } catch (e) { showErr("Chat belum bisa dipakai: " + (e && e.message ? e.message : "cek tabel chat di Supabase.")); }
  }
  async function open(){
    const client = sb();
    if (!client){
      $("chatScrim").hidden = false; $("chatMe").textContent = "";
      $("chatList").innerHTML = '<div class="chat-empty">Chat belum bisa dipakai. Pastikan perangkat terhubung ke internet, lalu muat ulang halaman.</div>';
      showErr(""); return;
    }
    const { data } = await client.auth.getSession();
    if (!data.session){ pendingOpen = true; const a = $("authBtn"); a && a.click(); return; }
    pendingOpen = false;
    $("chatScrim").hidden = false;
    unread = 0; paintBadge(); $("chatToast").hidden = true;
    const uid = data.session.user.id;
    showErr("");
    try {
      await ensureChannel(uid);
      $("chatMe").textContent = "Perangkat " + myLetter;
      // Selalu muat ulang dari database saat dibuka, supaya pesan yang masuk saat chat tertutup ikut tampil.
      const { data: msgs, error } = await client.from("chat_messages").select("id,device_id,letter,body,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      $("chatList").innerHTML = "";
      seen.clear();
      // Diambil 200 pesan terbaru, lalu ditampilkan dari yang lama ke yang baru.
      (msgs || []).reverse().forEach(m => { if (m.id > lastId) lastId = m.id; append(m); });
      if (!(msgs || []).length) $("chatList").innerHTML = '<div class="chat-empty">Belum ada pesan. Pesan dari perangkat lain dengan akun ini akan muncul di sini.</div>';
      $("chatList").scrollTop = $("chatList").scrollHeight;
      loadedFor = uid;
    } catch (e) {
      showErr("Chat belum bisa dipakai: " + (e && e.message ? e.message : "cek tabel chat di Supabase."));
    }
    setTimeout(() => $("chatInput").focus(), 50);
  }
  // Cadangan jika realtime tidak mengirim: cek pesan baru ke database setiap 4 detik.
  async function poll(){
    const client = sb(); const uid = channelUid; if (!client || !uid) return;
    const { data, error } = await client.from("chat_messages").select("id,device_id,letter,body").eq("user_id", uid).gt("id", lastId).order("id", { ascending: true }).limit(50);
    if (error || !data) return;
    data.forEach(m => onIncoming(m));
  }
  setInterval(poll, 4000);
  $("fdChat").addEventListener("click", open);
  $("chatToast").addEventListener("click", open);
  $("chatClose").addEventListener("click", () => { $("chatScrim").hidden = true; });
  $("chatScrim").addEventListener("click", e => { if (e.target.id === "chatScrim") $("chatScrim").hidden = true; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && chatOpen()) $("chatScrim").hidden = true; });
  document.addEventListener("click", e => {
    if (!chatOpen()) return;
    if (e.target.closest && e.target.closest(".chat-box, #drawerDock, #chatToast, #authScrim, .scrim")) return;
    $("chatScrim").hidden = true;
  });
  $("chatForm").addEventListener("submit", async e => {
    e.preventDefault();
    const text = $("chatInput").value.trim();
    if (!text || !myLetter) return;
    const client = sb(); if (!client) return;
    $("chatSend").disabled = true;
    const { data: sent, error } = await client.from("chat_messages").insert({ device_id: deviceId, letter: myLetter, body: text }).select("id,device_id,letter,body,created_at").single();
    $("chatSend").disabled = false;
    if (error) { showErr("Pesan gagal dikirim: " + error.message); return; }
    if (sent) { const empty = $("chatList").querySelector(".chat-empty"); if (empty) empty.remove(); if (sent.id > lastId) lastId = sent.id; append(sent); }
    $("chatInput").value = "";
    showErr("");
  });
  // Langsung berlangganan saat sudah login, supaya notifikasi juga muncul tanpa membuka chat.
  const client = sb();
  if (client){
    client.auth.getSession().then(({ data }) => { if (data.session) ensureChannel(data.session.user.id); });
    client.auth.onAuthStateChange((_e, session) => {
      if (session) { ensureChannel(session.user.id); if (pendingOpen) { pendingOpen = false; setTimeout(open, 150); } }
      else { if (channel) { try { client.removeChannel(channel); } catch (e) {} } channel = null; channelUid = null; myUid = null; myLetter = null; loadedFor = null; }
    });
  }
})();

