/* Web platform for GitHub Pages: provides the same claude.use(...) services the app expects,
   backed by Firebase (auth + Firestore), the browser's speech, downloads and notifications. */
(function () {
  const CFG = window.BAYTUNA_CONFIG || {};
  const FBV = "10.12.2";
  const lang = () => { try { return JSON.parse(localStorage.getItem("fam-lang")) || "ar"; } catch (e) { return "ar"; } };
  const TX = {
    title: ["تسجيل الدخول", "Вход", "Anmelden"],
    email: ["البريد الإلكتروني", "Эл. почта", "E-Mail"],
    pass: ["كلمة المرور", "Пароль", "Passwort"],
    signin: ["دخول", "Войти", "Anmelden"],
    signup: ["إنشاء الحساب لأول مرة", "Создать аккаунт (первый раз)", "Konto erstellen (erstes Mal)"],
    reset: ["نسيت كلمة المرور", "Забыли пароль?", "Passwort vergessen"],
    resetSent: ["أرسلنا رابط تغيير كلمة المرور إلى بريدك", "Ссылка для сброса отправлена на почту", "Link zum Zurücksetzen wurde gesendet"],
    notAllowed: ["هذا البريد غير مسموح له بدخول التطبيق", "Этот адрес не допущен в приложение", "Diese E-Mail ist nicht zugelassen"],
    wrong: ["البريد أو كلمة المرور غير صحيحة", "Неверная почта или пароль", "E-Mail oder Passwort falsch"],
    weak: ["كلمة المرور قصيرة (6 أحرف على الأقل)", "Пароль слишком короткий (мин. 6)", "Passwort zu kurz (mind. 6)"],
    exists: ["هذا الحساب موجود، اضغط «دخول»", "Аккаунт уже есть, нажмите «Войти»", "Konto existiert, bitte „Anmelden“"],
    net: ["تعذّر الاتصال، تحقّق من الإنترنت", "Нет связи, проверьте интернет", "Keine Verbindung, Internet prüfen"],
    intro: ["هذا التطبيق خاص بعائلتنا. ادخل بحسابك.", "Это приложение только для нашей семьи. Войдите в свой аккаунт.", "Diese App ist nur für unsere Familie. Bitte anmelden."],
    acct: ["الحساب", "Аккаунт", "Konto"],
    logout: ["تسجيل الخروج", "Выйти", "Abmelden"],
    installT: ["تثبيت على الهاتف", "Установка на телефон", "Auf dem Handy installieren"],
    installIOS: ["في iPhone: افتح الرابط في Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية».", "На iPhone: откройте ссылку в Safari → «Поделиться» → «На экран Домой».", "iPhone: Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“."],
    installAnd: ["في Android: افتح الرابط في Chrome ← القائمة ⋮ ← «تثبيت التطبيق».", "На Android: откройте в Chrome → меню ⋮ → «Установить приложение».", "Android: In Chrome öffnen → Menü ⋮ → „App installieren“."],
    installBtn: ["ثبّت التطبيق", "Установить приложение", "App installieren"],
    askAdmin: ["اطلب من عرفات أن يضيف بريدك من داخل التطبيق.", "Попросите Арафата добавить вашу почту в приложении.", "Bitte Arafat, deine E-Mail in der App hinzuzufügen."],
    whoT: ["من يدخل التطبيق", "Кто имеет доступ", "Wer hat Zugang"],
    owner: ["المالك", "владелец", "Inhaber"],
    addPerson: ["أضف", "Добавить", "Hinzufügen"],
    whoNote: ["أضف بريد الشخص هنا، ثم يفتح الرابط وينشئ حسابه بنفس البريد. الحذف يمنعه من الدخول فورًا.", "Добавьте почту человека, затем он открывает ссылку и создаёт аккаунт с этой почтой. Удаление сразу закрывает доступ.", "E-Mail hier hinzufügen; die Person öffnet dann den Link und erstellt ein Konto mit dieser E-Mail. Löschen sperrt den Zugang sofort."],
    signedIn: ["أنت مسجّل الدخول", "Вы вошли", "Angemeldet"],
    notSignedIn: ["لم تسجّل الدخول", "Вы не вошли", "Nicht angemeldet"],
    notConfigured: ["لم تُضبط إعدادات Firebase بعد. البيانات تُحفظ على هذا الجهاز فقط.", "Firebase ещё не настроен. Данные хранятся только на этом устройстве.", "Firebase ist noch nicht eingerichtet. Daten nur auf diesem Gerät."]
  };
  const tx = (k) => { const i = { ar: 0, ru: 1, de: 2 }[lang()] ?? 0; return TX[k][i]; };
  const configured = CFG.firebase && CFG.firebase.apiKey && !/^PUT-/.test(CFG.firebase.apiKey);
  const ADMIN = String(CFG.admin || "").toLowerCase();
  const allowed = [];

  /* ---------- Firebase ---------- */
  let FB = null, user = null, authReady, resolveAuth;
  authReady = new Promise((r) => (resolveAuth = r));
  async function loadFB() {
    if (FB) return FB;
    const base = `https://www.gstatic.com/firebasejs/${FBV}/`;
    const [A, U, D] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
    const app = A.initializeApp(CFG.firebase);
    let db;
    try { db = D.initializeFirestore(app, { localCache: D.persistentLocalCache({ tabManager: D.persistentMultipleTabManager() }) }); }
    catch (e) { db = D.getFirestore(app); }
    const auth = U.getAuth(app);
    FB = { U, D, auth, db };
    U.onAuthStateChanged(auth, (u) => {
      if (u) { checkAccess(u); return; }
      if (user && !u) { location.reload(); return; }
      if (!u) showLogin();
    });
    return FB;
  }

  async function checkAccess(u) {
    const { D, db, U } = FB, mail = (u.email || "").toLowerCase();
    try {
      const ref = D.doc(db, "family/access"), s = await D.getDoc(ref);
      if (!s.exists() && mail === ADMIN) await D.setDoc(ref, { emails: (CFG.seed || []).map((e) => e.toLowerCase()) });
      user = u; hideLogin(); resolveAuth(u); paintAcct();
    } catch (e) {
      if (mail === ADMIN) { user = u; hideLogin(); resolveAuth(u); paintAcct(); return; }
      await U.signOut(FB.auth); showLogin(tx("notAllowed") + " " + tx("askAdmin"));
    }
  }
  let accessUnsub = null, accessList = [];
  function watchAccess() {
    if (accessUnsub || !FB || !user) return;
    accessUnsub = FB.D.onSnapshot(FB.D.doc(FB.db, "family/access"), (s) => { accessList = (s.exists() && s.data().emails) || []; paintAcct(); }, () => {});
  }
  /* ---------- login screen ---------- */
  function loginEl() {
    let el = document.getElementById("login");
    if (el) return el;
    el = document.createElement("div");
    el.id = "login"; el.className = "ov"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.style.cssText = "justify-content:center;align-items:center;padding:20px;z-index:50";
    document.body.appendChild(el);
    return el;
  }
  function showLogin(msg) {
    paintBadge();
    const el = loginEl(); el.hidden = false;
    document.documentElement.lang = lang(); document.documentElement.dir = lang() === "ar" ? "rtl" : "ltr";
    el.innerHTML = `<form id="lgF" class="card" style="width:min(420px,100%);display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">${tx("title")}</h2>
      <div class="lsw">${["ar", "ru", "de"].map((l) => `<button type="button" data-lgl="${l}" aria-pressed="${l === lang()}">${{ ar: "عربي", ru: "Рус", de: "Deu" }[l]}</button>`).join("")}</div></div>
      <p style="margin:0" class="note">${tx("intro")}</p>
      <input name="e" type="email" autocomplete="username" placeholder="${tx("email")}" aria-label="${tx("email")}" required dir="ltr">
      <input name="p" type="password" autocomplete="current-password" placeholder="${tx("pass")}" aria-label="${tx("pass")}" required dir="ltr">
      <button class="p" name="in">${tx("signin")}</button>
      <button type="button" id="lgUp">${tx("signup")}</button>
      <button type="button" id="lgRe" style="border:0;background:none;color:var(--sky)">${tx("reset")}</button>
      <div id="lgM" role="alert" style="color:var(--rose);font-weight:700">${msg ? escH(msg) : ""}</div></form>`;
    const f = el.querySelector("#lgF"), m = el.querySelector("#lgM");
    const err = (e) => { const c = (e && e.code) || ""; m.textContent = c.includes("weak") ? tx("weak") : c.includes("already") ? tx("exists") : c.includes("network") ? tx("net") : tx("wrong"); };
    const ok = () => true;
    f.onsubmit = async (e) => { e.preventDefault(); const mail = f.e.value.trim(); if (!ok(mail)) return; try { await FB.U.signInWithEmailAndPassword(FB.auth, mail, f.p.value); } catch (x) { err(x); } };
    el.querySelector("#lgUp").onclick = async () => { const mail = f.e.value.trim(); if (!f.reportValidity() || !ok(mail)) return; try { await FB.U.createUserWithEmailAndPassword(FB.auth, mail, f.p.value); } catch (x) { err(x); } };
    el.querySelector("#lgRe").onclick = async () => { const mail = f.e.value.trim(); if (!mail) { f.e.focus(); return; } try { FB.auth.languageCode = lang(); await FB.U.sendPasswordResetEmail(FB.auth, mail); m.style.color = "var(--ok)"; m.textContent = tx("resetSent"); } catch (x) { err(x); } };
    el.querySelectorAll("[data-lgl]").forEach((b) => (b.onclick = () => { localStorage.setItem("fam-lang", JSON.stringify(b.dataset.lgl)); showLogin(); }));
  }
  function hideLogin() { const el = document.getElementById("login"); if (el) el.hidden = true; }
  const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- account + install card (inside “More”) ---------- */
  let deferredInstall = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; paintAcct(); });
  function paintBadge() {
    const b = document.getElementById("acctBadge"); if (!b || !configured) return;
    b.hidden = false;
    if (user) { b.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#178f62;display:inline-block"></span><span dir="ltr">${escH((user.email || "").split("@")[0])}</span>`; b.title = tx("signedIn") + ": " + (user.email || ""); b.setAttribute("aria-label", tx("signedIn") + " " + (user.email || "")); b.onclick = () => { location.hash = "#more"; setTimeout(() => { const a = document.getElementById("acct"); if (a) a.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150); }; }
    else { b.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#d9466f;display:inline-block"></span>${tx("signin")}`; b.title = tx("notSignedIn"); b.setAttribute("aria-label", tx("notSignedIn")); b.onclick = () => showLogin(); }
  }
  function paintAcct() {
    paintBadge();
    const el = document.getElementById("acct"); if (!el) return;
    el.hidden = false;
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    el.innerHTML = `<h3>${tx("acct")}</h3>${user ? `<div class="row"><span class="g" dir="ltr">${escH(user.email || "")}</span><button id="lgOut">${tx("logout")}</button></div>` : `<p class="note">${tx("notConfigured")}</p>`}
      ${standalone ? "" : `<h3 style="margin-top:12px">${tx("installT")}</h3>${deferredInstall ? `<button class="p" id="lgInst">${tx("installBtn")}</button>` : ""}<p class="note">${tx("installIOS")}<br>${tx("installAnd")}</p>`}`;
    const isAdmin = user && (user.email || "").toLowerCase() === ADMIN;
    if (user) { watchAccess(); el.insertAdjacentHTML("beforeend", `<h3 style="margin-top:12px">${tx("whoT")}</h3><div class="row"><span class="g" dir="ltr">${escH(ADMIN)}</span><span class="tag">${tx("owner")}</span></div>` + accessList.map((e) => `<div class="row"><span class="g" dir="ltr">${escH(e)}</span>${isAdmin ? `<button class="x" data-rmacc="${escH(e)}" aria-label="x">×</button>` : ""}</div>`).join("") + (isAdmin ? `<form id="accF" class="add" style="margin-top:8px"><input name="e" type="email" required dir="ltr" placeholder="${tx("email")}" aria-label="${tx("email")}"><button class="p">${tx("addPerson")}</button></form><p class="note">${tx("whoNote")}</p>` : "")); }
    const af = el.querySelector("#accF");
    if (af) af.onsubmit = async (ev) => { ev.preventDefault(); const e = af.e.value.trim().toLowerCase(); if (!e || e === ADMIN || accessList.includes(e)) { af.reset(); return; } try { await FB.D.setDoc(FB.D.doc(FB.db, "family/access"), { emails: [...accessList, e] }); } catch (x) {} af.reset(); };
    el.querySelectorAll("[data-rmacc]").forEach((b) => (b.onclick = async () => { try { await FB.D.setDoc(FB.D.doc(FB.db, "family/access"), { emails: accessList.filter((x) => x !== b.dataset.rmacc) }); } catch (x) {} }));
    const o = el.querySelector("#lgOut"); if (o) o.onclick = () => FB.U.signOut(FB.auth);
    const ib = el.querySelector("#lgInst"); if (ib) ib.onclick = async () => { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) {} deferredInstall = null; paintAcct(); };
  }
  window.platformHook = () => paintAcct();
  addEventListener("load", paintBadge);
  if (window.I) { // texts that differ from the Claude version
    const P = { privacyTxt: ["لا يدخل التطبيقَ إلا الحسابان المسموح لهما (أنت وزوجتك). ما تحفظه بخيار «خاص بي» لا يراه غيرك.", "В приложение могут войти только два разрешённых аккаунта (вы и супруг). Записи «Только мне» не видит никто другой.", "Nur die zwei zugelassenen Konten (du und dein Partner) können die App öffnen. Einträge „Nur für mich“ sieht niemand sonst."],
      localOnly: [TX.notConfigured[0], TX.notConfigured[1], TX.notConfigured[2]],
      uploadEditors: ["رفع الصور يحتاج تسجيل الدخول.", "Для загрузки фото нужно войти.", "Für Fotos bitte anmelden."] };
    for (const k in P) { I.ar[k] = P[k][0]; I.ru[k] = P[k][1]; I.de[k] = P[k][2]; }
  }

  /* ---------- services in the shape the app expects ---------- */
  const wrapDoc = (s) => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
  const mapErr = (e) => { const c = (e && e.code) || ""; return { code: c === "permission-denied" ? "invalid_argument" : c === "resource-exhausted" ? "quota_exceeded" : "unavailable", message: String(e && e.message || e) }; };
  const rej = (p) => p.catch((e) => { throw mapErr(e); });
  function dbApi() {
    const { D, db } = FB;
    const col = (p) => ({
      add: (d) => rej(D.addDoc(D.collection(db, p), d)),
      onSnapshot: (n, e) => D.onSnapshot(D.collection(db, p), n, (x) => e && e(mapErr(x)))
    });
    const doc = (p) => ({
      set: (d) => rej(D.setDoc(D.doc(db, p), d)),
      update: (d) => rej(D.updateDoc(D.doc(db, p), d)),
      delete: () => rej(D.deleteDoc(D.doc(db, p))),
      get: () => D.getDoc(D.doc(db, p)).then(wrapDoc),
      onSnapshot: (n, e) => D.onSnapshot(D.doc(db, p), (s) => n(wrapDoc(s)), (x) => e && e(mapErr(x)))
    });
    return { collection: col, doc };
  }
  /* photos: resized and kept inside the record as a small JPEG */
  function shrink(file, max = 1024, q = 0.72) {
    return new Promise((res, rj) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); let d = c.toDataURL("image/jpeg", q); if (d.length > 700000) d = c.toDataURL("image/jpeg", 0.5); res(d); };
      img.onerror = () => { URL.revokeObjectURL(url); rj(new Error("image")); };
      img.src = url;
    });
  }
  const assetsApi = { upload: async (file) => ({ id: await shrink(file, file.size > 0 ? 1024 : 1024) }) };
  /* speech */
  const VL = { ar: "ar", ru: "ru", de: "de" };
  const ttsApi = ("speechSynthesis" in window) ? {
    speak(text, o = {}) {
      return new Promise((res, rj) => {
        const s = speechSynthesis; s.cancel();
        const u = new SpeechSynthesisUtterance(String(text)), l = VL[o.language] || "ar";
        const v = s.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(l));
        if (v) u.voice = v; u.lang = v ? v.lang : { ar: "ar-SA", ru: "ru-RU", de: "de-DE" }[l];
        u.rate = l === "ar" ? 0.85 : 0.9; u.onend = () => res(); u.onerror = (e) => rj({ code: "unavailable" });
        s.speak(u);
      });
    },
    stop() { speechSynthesis.cancel(); }
  } : null;
  /* downloads */
  const dlApi = {
    async save({ filename, data }) {
      const type = filename.endsWith(".ics") ? "text/calendar;charset=utf-8" : "application/octet-stream";
      const blob = data instanceof Blob ? data : new Blob([data], { type });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return { status: "saved" };
    }
  };
  /* notifications */
  const deskApi = ("Notification" in window) ? {
    notification: { async show({ body, tab }) { if (Notification.permission !== "granted") return; const title = I.ar.app ? (window.I[lang()] || I.ar).app : "Baytuna", data = { tab: tab || "today" }; try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", lang: lang(), data }); else { const n = new Notification(title, { body, icon: "icons/icon-192.png", lang: lang(), data }); n.onclick = () => { window.focus(); location.hash = "#" + data.tab; n.close(); }; } } catch (e) {} } },
    permissions: { state() { return Notification.permission; }, async request() { try { return { notifications: await Notification.requestPermission() }; } catch (e) { return {}; } } }
  } : null;

  window.claude = {
    use(name) {
      if (name === "tts") return Promise.resolve(ttsApi);
      if (name === "downloads") return Promise.resolve(dlApi);
      if (name === "desktop") return Promise.resolve(deskApi);
      if (!configured) return Promise.resolve(null);
      if (name === "db") return loadFB().then(() => authReady).then(() => dbApi()).catch(() => null);
      if (name === "user") return loadFB().then(() => authReady).then(() => ({ id: async () => user && user.uid })).catch(() => null);
      if (name === "assets") return loadFB().then(() => authReady).then(() => assetsApi).catch(() => null);
      return Promise.resolve(null);
    }
  };
  if (configured) loadFB().catch(() => showLogin(tx("net")));
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();
