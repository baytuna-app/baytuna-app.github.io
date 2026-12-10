// ترجمة ما يكتبه أحدنا إلى لغة الآخر: اضغط على النص، أو شغّل 🌐 لترجمة كل شيء.
(() => {
  const TX = { title: ["ترجمة كل النصوص", "Перевести все тексты", "Alle Texte übersetzen"], fail: ["تعذّرت الترجمة", "Не удалось перевести", "Übersetzung fehlgeschlagen"] };
  const lang = () => (["ar", "ru", "de"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar");
  const tx = (k) => TX[k][{ ar: 0, ru: 1, de: 2 }[lang()]];
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let auto = get("fam-autotr", false);
  const flip = new Set(); // نصوص ضغطتَ عليها (عكس الوضع العام)
  const cache = get("fam-xl", {});
  const pending = {};

  // لغة النص حسب حروفه: عربي / روسي / لاتيني
  const script = (s) => {
    const a = (s.match(/[؀-ۿ]/g) || []).length, c = (s.match(/[Ѐ-ӿ]/g) || []).length, l = (s.match(/[A-Za-zÄÖÜäöüß]/g) || []).length;
    const m = Math.max(a, c, l);
    return !m ? null : m === a ? "ar" : m === c ? "ru" : "de";
  };

  async function google(s, tl) {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${encodeURIComponent(s)}`);
    if (!r.ok) throw 0;
    const j = await r.json();
    return j[0].map((x) => x[0]).join("");
  }
  async function mymemory(s, tl) {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(s)}&langpair=${script(s)}|${tl}`);
    if (!r.ok) throw 0;
    const j = await r.json();
    if (j.responseStatus != 200) throw 0;
    return j.responseData.translatedText;
  }
  function translate(s, tl) {
    const k = tl + "|" + s;
    if (k in cache) return Promise.resolve(cache[k]);
    return (pending[k] ||= google(s, tl).catch(() => mymemory(s, tl)).then((v) => {
      cache[k] = v.trim() === s.trim() ? "" : v;
      const ks = Object.keys(cache); if (ks.length > 600) ks.slice(0, 200).forEach((x) => delete cache[x]);
      put("fam-xl", cache); return cache[k];
    }).finally(() => delete pending[k]));
  }

  const shown = (s) => auto !== flip.has(s);
  const after = (el) => (el.nextElementSibling && el.nextElementSibling.classList.contains("utr") ? el.nextElementSibling : null);

  function paint(el) {
    const s = el.textContent.trim(), tl = lang(), key = tl + (shown(s) ? "+" : "-");
    if (el.dataset.x === key) return;
    el.dataset.x = key;
    const old = after(el); if (old) old.remove();
    if (!shown(s) || !s || script(s) === tl) return;
    const box = document.createElement("span");
    box.className = "utr"; box.dir = "auto"; box.textContent = "…";
    el.after(box);
    translate(s, tl).then((v) => { if (!v) box.remove(); else box.textContent = v; })
      .catch(() => { box.textContent = tx("fail"); box.classList.add("bad"); });
  }
  const paintAll = () => document.querySelectorAll(".ut").forEach(paint);

  function paintBtn() {
    const b = document.getElementById("trBtn"); if (!b) return;
    b.setAttribute("aria-pressed", auto); b.title = tx("title"); b.setAttribute("aria-label", tx("title"));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("#trBtn");
    if (b) { auto = !auto; flip.clear(); put("fam-autotr", auto); paintBtn(); paintAll(); return; }
    const el = e.target.closest(".ut, .utr");
    if (!el) return;
    const u = el.classList.contains("utr") ? el.previousElementSibling : el;
    if (!u || !u.classList.contains("ut")) return;
    const s = u.textContent.trim();
    flip.has(s) ? flip.delete(s) : flip.add(s);
    document.querySelectorAll(".ut").forEach((x) => { if (x.textContent.trim() === s) paint(x); });
  });

  let q = 0;
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; paintBtn(); paintAll(); }); })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["lang"] });
  window.addEventListener("load", () => { paintBtn(); paintAll(); });
})();
