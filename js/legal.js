// Idioma de la página de privacidad (mismo criterio que la guía).
(() => {
  const get = () => { try { return localStorage.getItem("lang"); } catch { return null; } };
  let lang = get() || (navigator.language || "es").slice(0, 2);
  if (lang !== "en") lang = "es";
  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll("span[lang]").forEach((n) => (n.hidden = n.lang !== lang));
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    document.title = lang === "en" ? "Privacy & cookie policy · PAAO 2027 dining guide" : "Política de privacidad y cookies · Guía gastronómica PAAO 2027";
    window.PAAOConsent?.repaint();
  }
  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    if (window.PAAOConsent?.get().preferences) { try { localStorage.setItem("lang", lang); } catch {} }
    apply();
  }));
  apply();
})();
