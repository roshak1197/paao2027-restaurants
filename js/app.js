(() => {
  const T = {
    es: {
      "hero.tag": "Un sabor por descubrir",
      "hero.lead": "Descubre los sabores, lugares y experiencias culinarias que hacen de Lima una ciudad inolvidable.",
      "hero.cta": "Explorar la guía",
      "badge.top": "Premios",
      "badge.note": "Una selección de restaurantes premiados",
      "band.title": "Descubre Lima",
      "band.text": "Una ciudad donde la tradición, la creatividad y la cultura se encuentran en la mesa.",
      "band.awardTitle": "Una selección de restaurantes premiados",
      "band.awardText": "Conoce los establecimientos distinguidos en los Premios Somos 2026.",
      "guide.title": "Explora la guía gastronómica",
      "more.title": "Más que una comida",
      "more.text": "Vive experiencias culinarias únicas y aprovecha al máximo tu visita a Lima.",
      "more.cta": "Ver restaurantes",
      "footer.dates": "17 al 20 de marzo de 2027 · Centro de Convenciones de Lima",
      "footer.privacy": "Política de privacidad",
      "footer.cookies": "Gestionar cookies",
      loadError: "No pudimos cargar la guía en este momento.", retry: "Reintentar",
      all: "Todos", reserve: "Reservar", call: "Llamar", web: "Sitio web", map: "Ver mapa",
      empty: "Pronto agregaremos restaurantes en esta categoría.", prev: "Anterior", next: "Siguiente", photo: "Foto"
    },
    en: {
      "hero.tag": "A Taste to Discover",
      "hero.lead": "Discover the flavors, places and culinary experiences that make Lima unforgettable.",
      "hero.cta": "Explore the guide",
      "badge.top": "Premios",
      "badge.note": "A selection of award-winning restaurants",
      "band.title": "Discover Lima",
      "band.text": "A city where tradition, creativity and culture come together at the table.",
      "band.awardTitle": "A selection of award-winning restaurants",
      "band.awardText": "Meet the establishments distinguished in the Premios Somos 2026.",
      "guide.title": "Explore the gastronomic guide",
      "more.title": "More than a meal",
      "more.text": "Enjoy unique culinary experiences and make the most of your visit to Lima.",
      "more.cta": "See restaurants",
      "footer.dates": "March 17–20, 2027 · Lima Convention Center",
      "footer.privacy": "Privacy policy",
      "footer.cookies": "Manage cookies",
      loadError: "We couldn't load the guide right now.", retry: "Try again",
      all: "All", reserve: "Book a table", call: "Call", web: "Website", map: "View map",
      empty: "Restaurants for this category are coming soon.", prev: "Previous", next: "Next", photo: "Photo"
    }
  };

  const $ = (s) => document.querySelector(s);
  const track = $("#track"), catsEl = $("#cats"), chipsEl = $("#chips");
  const skeletonHTML = track.innerHTML; // tarjetas "fantasma" mientras carga
  let data = { categorias: [], restaurantes: [] };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
  };
  const prefsAllowed = () => !!window.PAAOConsent?.get().preferences;
  let lang = store.get("lang") || (navigator.language || "es").slice(0, 2);
  if (!T[lang]) lang = "es";
  let filter = "all";

  const t = (k) => T[lang][k] ?? k;
  const loc = (v) => (v && typeof v === "object" ? v[lang] || v.es || "" : v || "");

  // Only allow safe link schemes (content comes from the CMS).
  const safeUrl = (u) => {
    try { const x = new URL(u, location.href); return ["http:", "https:", "mailto:", "tel:"].includes(x.protocol) ? x.href : null; }
    catch { return null; }
  };
  const reservaUrl = (r) => {
    const v = (r.reservas || "").trim();
    if (!v) return null;
    if (/^[^@\s]+@[^@\s]+$/.test(v)) return "mailto:" + v;
    return safeUrl(v);
  };
  const telUrl = (p) => (p ? "tel:" + p.replace(/[^\d+]/g, "") : null);
  const mapUrl = (r) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${r.nombre}, ${r.direccion}, Lima, Perú`);

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "html") n.innerHTML = v; else n.setAttribute(k, v);
    }
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };
  const icon = (d) => el("span", { html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>` }).firstChild;
  const ICON_PIN = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>';
  const ICON_TEL = '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/>';
  const ICON_WEB = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>';

  function applyStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = t(n.dataset.i18n)));
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $("#prev").setAttribute("aria-label", t("prev"));
    $("#next").setAttribute("aria-label", t("next"));
  }

  function renderCats() {
    catsEl.replaceChildren(...data.categorias.map((c) => {
      const b = el("button", { type: "button", class: "cat", role: "tab", "aria-selected": filter === c.id },
        el("span", { class: "cat__img" }),
        el("span", { class: "cat__txt" },
          el("span", { class: "cat__title" }, `${c.numero}. ${loc(c.nombre)}`),
          el("span", { class: "cat__desc" }, loc(c.descripcion))),
        el("span", { class: "cat__go", "aria-hidden": "true" }, "→"));
      if (c.imagen) b.firstChild.style.backgroundImage = `url("${encodeURI(c.imagen)}")`;
      b.addEventListener("click", () => setFilter(filter === c.id ? "all" : c.id, true));
      return b;
    }));
  }

  function renderChips() {
    const opts = [{ id: "all", label: t("all") }, ...data.categorias.map((c) => ({ id: c.id, label: loc(c.nombre) }))];
    chipsEl.replaceChildren(...opts.map((o) => {
      const b = el("button", { type: "button", class: "chip", "aria-pressed": filter === o.id }, o.label);
      b.addEventListener("click", () => setFilter(o.id));
      return b;
    }));
  }

  function card(r, i) {
    const fotos = (r.fotos || []).filter(Boolean);
    const img = el("img", { src: fotos[0] || "/img/ui/cat-peruana.jpg", alt: r.nombre, loading: i > 2 ? "lazy" : null });
    const media = el("div", { class: "card__media" }, img,
      el("span", { class: "card__num" }, String(i + 1).padStart(2, "0")),
      el("div", { class: "card__head" }, el("h3", { class: "card__name" }, r.nombre), el("div", { class: "card__type" }, loc(r.tipo))));

    if (fotos.length > 1) {
      const dots = el("div", { class: "card__photos" });
      fotos.forEach((f, k) => {
        const d = el("button", { type: "button", "aria-label": `${t("photo")} ${k + 1}`, "aria-pressed": k === 0 });
        d.addEventListener("click", () => { img.src = f; dots.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", j === k)); });
        dots.append(d);
      });
      media.append(dots);
    }

    const tel = telUrl(r.telefono), web = safeUrl(r.web || ""), res = reservaUrl(r);
    const body = el("div", { class: "card__body" },
      el("a", { class: "card__row", href: mapUrl(r), target: "_blank", rel: "noopener" }, icon(ICON_PIN), el("span", {}, r.direccion)),
      tel && el("a", { class: "card__row", href: tel }, icon(ICON_TEL), el("span", {}, r.telefono)),
      web && el("a", { class: "card__row", href: web, target: "_blank", rel: "noopener" }, icon(ICON_WEB), el("span", {}, t("web"))),
      el("div", { class: "card__actions" },
        res ? el("a", { class: "btn btn--red", href: res, target: res.startsWith("http") ? "_blank" : null, rel: "noopener" }, t("reserve"), " →")
            : tel && el("a", { class: "btn btn--red", href: tel }, t("call"), " →"),
        el("a", { class: "btn btn--ghost", href: mapUrl(r), target: "_blank", rel: "noopener" }, t("map"))));

    return el("article", { class: "card", role: "group", "aria-roledescription": "slide", "aria-label": r.nombre }, media, body);
  }

  function visible() {
    return data.restaurantes.filter((r) => filter === "all" || r.categoria === filter);
  }

  function renderCards() {
    const list = visible();
    track.replaceChildren(...(list.length ? list.map(card) : [el("p", { class: "empty" }, t("empty"))]));
    track.scrollLeft = 0;
    updateNav();
  }

  function setFilter(id, scroll) {
    filter = id;
    renderCats(); renderChips(); renderCards();
    if (scroll) document.querySelector(".carousel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function step() {
    const c = track.querySelector(".card");
    return c ? c.getBoundingClientRect().width + 20 : track.clientWidth;
  }

  function updateNav() {
    const max = track.scrollWidth - track.clientWidth;
    $("#prev").disabled = track.scrollLeft <= 2;
    $("#next").disabled = track.scrollLeft >= max - 2;
    const n = track.querySelectorAll(".card").length;
    const first = Math.min(n, Math.round(track.scrollLeft / step()) + 1);
    $("#counter").textContent = n ? `${String(first).padStart(2, "0")} / ${String(n).padStart(2, "0")}` : "";
    $("#progress").style.width = n ? (max > 0 ? 100 * (track.clientWidth + track.scrollLeft) / track.scrollWidth : 100) + "%" : "0";
  }

  $("#prev").addEventListener("click", () => track.scrollBy({ left: -step() }));
  $("#next").addEventListener("click", () => track.scrollBy({ left: step() }));
  track.addEventListener("scroll", () => requestAnimationFrame(updateNav), { passive: true });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); track.scrollBy({ left: step() }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); track.scrollBy({ left: -step() }); }
  });
  window.addEventListener("resize", updateNav);

  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    if (prefsAllowed()) store.set("lang", lang); // solo si el usuario aceptó "Preferencias"
    applyStatic(); renderCats(); renderChips(); renderCards();
    window.PAAOConsent?.repaint();
  }));

  // Si acepta preferencias después de haber cambiado idioma, guardarlo.
  window.PAAOConsent?.onChange((c) => { if (c.preferences) store.set("lang", lang); });

  async function load(attempt = 1) {
    try {
      const r = await fetch("/data/restaurantes.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (!Array.isArray(d.restaurantes)) throw new Error("formato");
      data = { categorias: d.categorias || [], restaurantes: d.restaurantes };
      catsEl.removeAttribute("aria-busy"); track.removeAttribute("aria-busy");
      renderCats(); renderChips(); renderCards();
    } catch (err) {
      if (attempt < 3) return setTimeout(() => load(attempt + 1), 800 * attempt);
      // Mantener los esqueletos de categorías y mostrar un aviso con reintento.
      const btn = el("button", { type: "button", class: "chip" }, t("retry"));
      btn.addEventListener("click", () => { track.innerHTML = skeletonHTML; track.setAttribute("aria-busy", "true"); load(); });
      track.removeAttribute("aria-busy");
      track.replaceChildren(el("div", { class: "empty", role: "alert" }, el("p", {}, t("loadError")), btn));
    }
  }

  applyStatic();
  load();
})();
