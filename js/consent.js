/*
 * Gestión de cookies / almacenamiento local.
 * El sitio NO usa cookies de analítica ni de publicidad.
 *  - Necesarias: guardar esta misma elección (clave "paao-consent").
 *  - Preferencias: recordar el idioma elegido (clave "lang"). Solo con consentimiento.
 * Si en el futuro se agrega analítica, debe cargarse solo cuando PAAOConsent.get().analytics === true.
 */
(() => {
  const KEY = "paao-consent";
  const VERSION = 1;
  const MAX_AGE_DAYS = 365;

  const TXT = {
    es: {
      bannerTitle: "Tu privacidad",
      bannerText: "Usamos solo almacenamiento técnico para que el sitio funcione y, si lo aceptas, para recordar tu idioma. No usamos cookies de publicidad ni de seguimiento.",
      accept: "Aceptar todas", reject: "Solo necesarias", configure: "Configurar",
      modalTitle: "Gestionar cookies",
      modalIntro: "Elige qué permites guardar en tu navegador. Puedes cambiarlo cuando quieras desde «Gestionar cookies» al pie de la página.",
      necTitle: "Necesarias", necText: "Guardan tu elección sobre cookies. Siempre activas.",
      prefTitle: "Preferencias", prefText: "Recuerdan el idioma (ES/EN) que elegiste.",
      anaTitle: "Analítica y publicidad", anaText: "No se usan en este sitio.",
      save: "Guardar selección", close: "Cerrar", policy: "Política de privacidad", always: "Siempre activas", none: "No usadas"
    },
    en: {
      bannerTitle: "Your privacy",
      bannerText: "We only use technical storage to make the site work and, if you agree, to remember your language. We do not use advertising or tracking cookies.",
      accept: "Accept all", reject: "Necessary only", configure: "Settings",
      modalTitle: "Manage cookies",
      modalIntro: "Choose what may be stored in your browser. You can change this at any time from “Manage cookies” in the footer.",
      necTitle: "Necessary", necText: "Store your cookie choice. Always on.",
      prefTitle: "Preferences", prefText: "Remember the language (ES/EN) you chose.",
      anaTitle: "Analytics & advertising", anaText: "Not used on this site.",
      save: "Save selection", close: "Close", policy: "Privacy policy", always: "Always on", none: "Not used"
    }
  };

  const listeners = [];
  const lang = () => (document.documentElement.lang === "en" ? "en" : "es");
  const t = (k) => TXT[lang()][k];

  function read() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!c || c.v !== VERSION) return null;
      if (Date.now() - c.date > MAX_AGE_DAYS * 864e5) return null;
      return c;
    } catch { return null; }
  }

  function write(prefs) {
    const c = { v: VERSION, necessary: true, preferences: !!prefs, analytics: false, date: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {}
    if (!c.preferences) { try { localStorage.removeItem("lang"); } catch {} }
    listeners.forEach((fn) => fn(c));
    hideBanner();
    return c;
  }

  // ---------- UI ----------
  let banner, dialog;

  function buildBanner() {
    banner = document.createElement("section");
    banner.className = "cc-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", t("bannerTitle"));
    banner.innerHTML = `
      <div class="cc-banner__text">
        <strong data-cc="bannerTitle"></strong>
        <p><span data-cc="bannerText"></span> <a href="/privacidad.html" data-cc="policy"></a></p>
      </div>
      <div class="cc-banner__btns">
        <button type="button" class="cc-btn cc-btn--line" data-act="configure" data-cc="configure"></button>
        <button type="button" class="cc-btn cc-btn--line" data-act="reject" data-cc="reject"></button>
        <button type="button" class="cc-btn cc-btn--solid" data-act="accept" data-cc="accept"></button>
      </div>`;
    banner.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]")?.dataset.act;
      if (a === "accept") write(true);
      if (a === "reject") write(false);
      if (a === "configure") open();
    });
    document.body.append(banner);
  }

  function buildDialog() {
    dialog = document.createElement("dialog");
    dialog.className = "cc-dialog";
    dialog.setAttribute("aria-labelledby", "cc-title");
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="cc-title" data-cc="modalTitle"></h2>
        <p data-cc="modalIntro"></p>
        <div class="cc-row"><div><strong data-cc="necTitle"></strong><p data-cc="necText"></p></div>
          <span class="cc-pill" data-cc="always"></span></div>
        <div class="cc-row"><div><strong data-cc="prefTitle"></strong><p data-cc="prefText"></p></div>
          <label class="cc-switch"><input type="checkbox" id="cc-pref"><span aria-hidden="true"></span><span class="cc-sr" data-cc="prefTitle"></span></label></div>
        <div class="cc-row"><div><strong data-cc="anaTitle"></strong><p data-cc="anaText"></p></div>
          <span class="cc-pill cc-pill--off" data-cc="none"></span></div>
        <div class="cc-dialog__btns">
          <a href="/privacidad.html" data-cc="policy"></a>
          <button type="button" class="cc-btn cc-btn--line" data-act="reject" data-cc="reject"></button>
          <button type="button" class="cc-btn cc-btn--solid" data-act="save" data-cc="save"></button>
        </div>
      </form>`;
    dialog.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]")?.dataset.act;
      if (a === "reject") { write(false); dialog.close(); }
      if (a === "save") { write(dialog.querySelector("#cc-pref").checked); dialog.close(); }
      if (e.target === dialog) dialog.close(); // clic fuera
    });
    document.body.append(dialog);
  }

  function paint() {
    document.querySelectorAll("[data-cc]").forEach((n) => (n.textContent = t(n.dataset.cc)));
  }

  function hideBanner() { if (banner) banner.hidden = true; }

  function open() {
    if (!dialog) buildDialog();
    paint();
    dialog.querySelector("#cc-pref").checked = !!read()?.preferences;
    dialog.showModal();
  }

  window.PAAOConsent = {
    get: () => read() || { necessary: true, preferences: false, analytics: false },
    has: () => !!read(),
    onChange: (fn) => listeners.push(fn),
    open,
    repaint: paint
  };

  function init() {
    if (!read()) buildBanner();
    document.querySelectorAll("[data-open-cookies]").forEach((b) =>
      b.addEventListener("click", (e) => { e.preventDefault(); open(); }));
    paint();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
