/**
 * LP Beatstation Studio — Official Website Interactive Engine
 * - Always fetches ./data/site-config.json?v=<timestamp> (no-store)
 * - Safe URL allowlist & DOM textContent rendering (no HTML injection)
 * - Strict STOP & zero infinite loop on BOTH Showcase (10 scenes) and Web Pad Groove
 * - Plan Activation Modal wired to every plan button
 */
(function () {
  const defaults = window.LP_SITE_CONFIG || {};

  const UNSAFE_SCHEMES = ["javascript:", "data:", "vbscript:", "file:", "content:", "intent:", "about:"];
  const BARE_DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#].*)?$/i;

  function safeUrl(raw, fallback) {
    if (typeof raw !== "string") return fallback || "#";
    const trimmed = raw.trim();
    if (!trimmed) return fallback || "#";
    if (trimmed.startsWith("#") || trimmed.startsWith("./")) return trimmed;
    const lower = trimmed.toLowerCase();
    if (UNSAFE_SCHEMES.some((s) => lower.startsWith(s))) return fallback || "#";

    const fixed = trimmed
      .replace(/SEU-USUARIO/gi, "Luizfe224056")
      .replace(/SEU_USUARIO/gi, "Luizfe224056");

    let candidate = fixed;
    if (/^\/\//.test(fixed)) {
      candidate = "https:" + fixed;
    } else if (/^@[a-z0-9._-]+$/i.test(fixed)) {
      candidate = "https://www.instagram.com/" + fixed.slice(1);
    } else if (!/^(https?|mailto):/i.test(fixed) && !/\s/.test(fixed) && !fixed.includes("://") && BARE_DOMAIN_RE.test(fixed)) {
      candidate = "https://" + fixed;
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
        return candidate;
      }
    } catch (_) {}
    return fallback || "#";
  }

  let liveConfig = {
    appName: defaults.appName || "LP Beatstation Studio",
    version: defaults.version || "39.0",
    versionCode: defaults.versionCode || 39,
    minAndroid: defaults.minAndroid || "Android 7.0+",
    architecture: defaults.architecture || "Modo Paisagem • Auto-DPI",
    engineSpec: defaults.engineSpec || "DSP 44.1 / 48 kHz • +3.5 dB Master • Saída Dupla BT",
    siteUrl: defaults.siteUrl || "https://luizfe224056.github.io/lp-beatstation/",
    shareMessage: defaults.shareMessage || "Baixe o LP Beatstation Studio v39.0 para Android:",
    banner: {
      enabled: true,
      badge: "NOVIDADE v39.0",
      text: "LP Beatstation Studio v39.0 disponível: Agulha nos pads, contagem 10s por stem e +3.5 dB master!",
      linkText: "Baixar v39.0",
      linkUrl: "#download"
    },
    updateAlert: {
      enabled: true,
      title: "Nova atualização v39.0 disponível!",
      message: "Agulha em tempo real nos pads, contagem regressiva de 10s por stem e som +3.5 dB master.",
      publishedAt: "2026-12-27T07:01:39Z"
    },
    contacts: {
      primaryEmail: defaults.primaryEmail || "lpbeatstation@gmail.com",
      secondaryEmail: defaults.secondaryEmail || "luuiz.amorim@gmail.com",
      whatsappNumber: defaults.whatsappNumber || "+55 21 993038280",
      whatsappUrl: defaults.whatsappUrl || "https://wa.me/5521993038280?text=Ol%C3%A1!%20Vim%20pelo%20site%20do%20LP%20Beatstation%20Studio.",
      instagramUrl: defaults.instagramUrl || "https://www.instagram.com/lp_beatstation?knvt=cGNkcDNpYjNwOWV4",
      telegramUrl: defaults.telegramUrl || "",
      youtubeUrl: "",
      tiktokUrl: ""
    },
    downloads: {
      playStoreUrl: defaults.playStoreUrl || "https://play.google.com/store/apps/details?id=com.aistudio.beatstationxl.mpxkqt",
      directApkUrl: defaults.directApkUrl || "https://github.com/Luizfe224056/lp-beatstation/releases/download/latest/LP-Beatstation-Studio-Oficial.apk",
      extraLinks: []
    },
    plans: [
      { id: "free", title: "Modo Grátis", duration: "Para Sempre", price: "R$ 0", billingType: "Kit de Fábrica", description: "Banco A (16 pads) + até 3 áudios próprios, layouts 4×4 / 4×4 MAX / 8×2, DESLIZE, PITCH 16, Tema Dia/Noite e Escala DPI.", ctaLabel: "Baixar Grátis", highlight: false, badge: "" },
      { id: "pass_48h", title: "Passe Baile", duration: "48 Horas", price: "R$ 12,90", billingType: "Compra avulsa • Sem renovação", description: "Ideal para shows e eventos no fim de semana. Libera todos os recursos PRO por 48 horas.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "pass_7d", title: "Passe Semana", duration: "7 Dias", price: "R$ 24,90", billingType: "Compra avulsa • Sem renovação", description: "Produção completa, Saída Dupla Bluetooth, Stems e exportação de Kits .ZIP por 7 dias.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "monthly", title: "Plano Mensal PRO", duration: "30 Dias", price: "R$ 44,90", billingType: "Assinatura mensal", description: "Todos os 8 bancos (128 pads), janela flutuante, skins, Kits .ZIP ilimitados, Saída Dupla Bluetooth e LP Studio IA.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "annual", title: "Plano Anual VIP", duration: "365 Dias", price: "R$ 249,90", billingType: "Assinatura anual", description: "Melhor custo-benefício (equivale a R$ 20,82/mês). Acesso VIP completo por 1 ano inteiro.", ctaLabel: "Quero VIP Anual", highlight: true, badge: "Mais Vendido" }
    ],
    changelog: []
  };

  // ---- Toast helper ----
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ---- Mobile menu ----
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    const setMenuOpen = (open) => {
      navLinks.classList.toggle("open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    };
    navToggle.addEventListener("click", () => setMenuOpen(!navLinks.classList.contains("open")));
    navLinks.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => setMenuOpen(false))
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navLinks.classList.contains("open")) setMenuOpen(false);
    });
  }

  // ---- Plan Activation Modal ----
  const planModal = document.getElementById("planModal");
  const planModalClose = document.getElementById("planModalClose");
  const planModalDuration = document.getElementById("planModalDuration");
  const planModalTitle = document.getElementById("planModalTitle");
  const planModalPrice = document.getElementById("planModalPrice");
  const planModalDesc = document.getElementById("planModalDesc");
  const planModalPlayBtn = document.getElementById("planModalPlayBtn");
  const planModalApkBtn = document.getElementById("planModalApkBtn");
  const planModalWhatsappBtn = document.getElementById("planModalWhatsappBtn");

  function closePlanModal() {
    planModal?.classList.remove("open");
  }

  function resolveExternalApkUrl(cfg) {
    const direct = String(cfg?.downloads?.directApkUrl || "").trim();
    if (direct && /^https?:\/\//i.test(direct)) {
      return { url: safeUrl(direct, "#download"), label: "APK Oficial" };
    }
    const extras = Array.isArray(cfg?.downloads?.extraLinks) ? cfg.downloads.extraLinks : [];
    const validExtra = extras.find((item) => {
      if (!item || !item.url || !/^https?:\/\//i.test(String(item.url).trim())) return false;
      const cat = String(item.category || "MIRROR").trim().toUpperCase();
      return cat !== "APP";
    });
    if (validExtra) {
      return { url: safeUrl(validExtra.url, "#download"), label: String(validExtra.label || "Download Externo") };
    }
    return { url: "#download", label: "Download Externo" };
  }

  function openPlanModal(plan) {
    if (!planModal) return;
    if (planModalDuration) planModalDuration.textContent = (plan.duration || "PRO").toUpperCase();
    if (planModalTitle) planModalTitle.textContent = plan.title || "Plano PRO";
    if (planModalPrice) planModalPrice.textContent = plan.price || "Consulte no App";
    if (planModalDesc) planModalDesc.textContent = plan.description || "";
    if (planModalPlayBtn) {
      planModalPlayBtn.href = safeUrl(liveConfig.downloads?.playStoreUrl, "#download");
    }
    if (planModalApkBtn) {
      const ext = resolveExternalApkUrl(liveConfig);
      planModalApkBtn.href = ext.url;
      planModalApkBtn.textContent = `⬇ Download Externo (${ext.label})`;
    }
    if (planModalWhatsappBtn) {
      const waBase = liveConfig.contacts?.whatsappUrl || "";
      if (waBase) {
        const cleanDigits = (liveConfig.contacts?.whatsappNumber || "").replace(/\D/g, "");
        const msg = `Olá! Quero saber mais sobre o ${plan.title || "Plano PRO"} (${plan.price || ""}) do LP Beatstation Studio.`;
        planModalWhatsappBtn.href = cleanDigits
          ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msg)}`
          : safeUrl(waBase, "#suporte");
        planModalWhatsappBtn.style.display = "inline-flex";
      } else {
        planModalWhatsappBtn.style.display = "none";
      }
    }
    planModal.classList.add("open");
  }

  planModalClose?.addEventListener("click", closePlanModal);
  planModal?.addEventListener("click", (e) => {
    if (e.target === planModal) closePlanModal();
  });

  // ---- Privacy & Site Guide Modals (clean HTML, zero source code leaks) ----
  const privacyModal = document.getElementById("privacyModal");
  const siteGuideModal = document.getElementById("siteGuideModal");
  const closePrivacyModal = () => privacyModal?.classList.remove("open");
  const closeSiteGuideModal = () => siteGuideModal?.classList.remove("open");
  document.getElementById("openPrivacyBtn")?.addEventListener("click", () => privacyModal?.classList.add("open"));
  document.getElementById("footerPrivacyBtn")?.addEventListener("click", () => privacyModal?.classList.add("open"));
  document.getElementById("privacyModalClose")?.addEventListener("click", closePrivacyModal);
  document.getElementById("privacyModalOkBtn")?.addEventListener("click", closePrivacyModal);
  document.getElementById("privacyModalContactBtn")?.addEventListener("click", closePrivacyModal);
  privacyModal?.addEventListener("click", (e) => { if (e.target === privacyModal) closePrivacyModal(); });

  document.getElementById("openSiteGuideBtn")?.addEventListener("click", () => siteGuideModal?.classList.add("open"));
  document.getElementById("footerGuideBtn")?.addEventListener("click", () => siteGuideModal?.classList.add("open"));
  document.getElementById("siteGuideModalClose")?.addEventListener("click", closeSiteGuideModal);
  document.getElementById("siteGuideOkBtn")?.addEventListener("click", closeSiteGuideModal);
  document.getElementById("siteGuideDemoBtn")?.addEventListener("click", closeSiteGuideModal);
  siteGuideModal?.addEventListener("click", (e) => { if (e.target === siteGuideModal) closeSiteGuideModal(); });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("lightbox")?.classList.remove("open");
      closePlanModal();
      closePrivacyModal();
      closeSiteGuideModal();
    }
  });

  // ---- Dynamic Config Applier ----
  function setOptionalLink(elId, url, label) {
    const el = document.getElementById(elId);
    if (!el) return;
    const trimmed = typeof url === "string" ? url.trim() : "";
    if (!trimmed) {
      el.style.display = "none";
      return;
    }
    el.href = safeUrl(trimmed, "#");
    if (label) el.textContent = label;
    el.style.display = "inline-flex";
  }

  function renderPlans(plans) {
    const grid = document.getElementById("plansGrid");
    if (!grid || !Array.isArray(plans)) return;
    grid.innerHTML = "";
    plans.forEach((p) => {
      const card = document.createElement("article");
      const isFree = p.id === "free" || (p.price || "").trim() === "R$ 0";
      card.className = "plan-card" + (p.highlight ? " best" : "") + (isFree ? " free" : "");

      if (p.badge) {
        const badge = document.createElement("span");
        badge.className = "plan-badge";
        badge.textContent = p.badge;
        card.appendChild(badge);
      }

      const dur = document.createElement("span");
      dur.className = "plan-duration";
      if (isFree) dur.style.color = "var(--emerald)";
      else if (p.highlight) dur.style.color = "var(--magenta)";
      dur.textContent = p.duration || "";

      const title = document.createElement("h3");
      title.className = "plan-title";
      title.textContent = p.title || "";

      const price = document.createElement("div");
      price.className = "plan-price";
      price.textContent = p.price || "";

      const type = document.createElement("div");
      type.className = "plan-type";
      type.textContent = p.billingType || "";

      const desc = document.createElement("p");
      desc.className = "plan-desc";
      desc.textContent = p.description || "";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + (isFree ? "btn-secondary" : p.highlight ? "btn-primary" : "btn-ghost");
      btn.style.minHeight = "44px";
      btn.style.fontSize = "0.86rem";
      btn.textContent = p.ctaLabel || "Ativar no App";
      btn.addEventListener("click", () => openPlanModal(p));

      card.append(dur, title, price, type, desc, btn);
      grid.appendChild(card);
    });
  }

  function applyConfig(cfg) {
    liveConfig = cfg;

    // Text tokens
    document.querySelectorAll("[data-cfg]").forEach((el) => {
      const k = el.getAttribute("data-cfg");
      if (cfg[k] !== undefined && cfg[k] !== null && String(cfg[k]).length > 0) {
        el.textContent = String(cfg[k]);
      }
    });

    const navBrand = document.getElementById("navBrandName");
    if (navBrand && cfg.appName) navBrand.textContent = cfg.appName;

    // Download links — prioritize MediaFire / active external mirror so users never hit 404
    const playUrl = safeUrl(cfg.downloads?.playStoreUrl, "#download");
    const extPrimary = resolveExternalApkUrl(cfg);
    document.querySelectorAll('[data-cfg-href="playStoreUrl"]').forEach((el) => el.setAttribute("href", playUrl));
    document.querySelectorAll('[data-cfg-href="directApkUrl"]').forEach((el) => el.setAttribute("href", extPrimary.url));

    // Extra external links: separate APK mirrors (#downloadGrid) from Other Apps (#otherAppsBlock)
    const extraBox = document.getElementById("extraDownloads");
    const dlGrid = document.getElementById("downloadGrid");
    const otherAppsBlock = document.getElementById("otherAppsBlock");
    const otherAppsGrid = document.getElementById("otherAppsGrid");

    if (dlGrid) {
      dlGrid.querySelectorAll(".extra-dl-card").forEach((el) => el.remove());
    }
    if (extraBox) {
      extraBox.innerHTML = "";
    }
    if (otherAppsGrid) {
      otherAppsGrid.innerHTML = "";
    }

    const extras = Array.isArray(cfg.downloads?.extraLinks) ? cfg.downloads.extraLinks : [];
    const mirrorItems = [];
    const appItems = [];

    extras.forEach((item) => {
      if (!item || !item.url || !item.label) return;
      const rawCat = String(item.category || "").trim().toUpperCase();
      const labelUpper = String(item.label || "").toUpperCase();
      const hasAppMeta = Boolean(String(item.description || "").trim() || String(item.badge || "").trim() || String(item.ctaLabel || "").trim());
      const isApp = rawCat === "APP" || (rawCat !== "MIRROR" && (hasAppMeta || labelUpper.includes("STEMS")));
      if (isApp) {
        appItems.push(item);
      } else {
        mirrorItems.push(item);
      }
    });

    if (dlGrid) {
      mirrorItems.forEach((item) => {
        const safeHref = safeUrl(item.url, "#download");
        const card = document.createElement("div");
        card.className = "download-card extra-dl-card";
        const pill = document.createElement("span");
        pill.className = "led-pill emerald";
        pill.style.alignSelf = "flex-start";
        pill.textContent = String(item.badge || "").trim() || "Download Externo Oficial";
        const h3 = document.createElement("h3");
        h3.textContent = String(item.label);
        const p = document.createElement("p");
        p.style.color = "var(--text-secondary)";
        p.style.margin = "0 0 12px";
        p.textContent = String(item.description || "").trim() ||
          "Espelho externo direto adicionado pelo administrador para download alternativo rápido.";
        const a = document.createElement("a");
        a.href = safeHref;
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "btn btn-mirror";
        a.textContent = String(item.ctaLabel || "").trim() || `⬇ Baixar (${item.label})`;
        card.append(pill, h3, p, a);
        dlGrid.appendChild(card);
      });
    }

    if (otherAppsBlock && otherAppsGrid) {
      if (appItems.length > 0) {
        otherAppsBlock.classList.remove("hidden");
        appItems.forEach((item) => {
          const safeHref = safeUrl(item.url, "#download");
          const card = document.createElement("article");
          card.className = "other-app-card";
          const pill = document.createElement("span");
          pill.className = "led-pill magenta";
          pill.style.alignSelf = "flex-start";
          pill.textContent = String(item.badge || "").trim() || "NOVO APP";
          const h4 = document.createElement("h4");
          h4.textContent = String(item.label);
          const desc = document.createElement("p");
          desc.className = "other-app-desc";
          desc.textContent = String(item.description || "").trim() ||
            "Aplicativo ou projeto externo oficial publicado pelo desenvolvedor.";
          const a = document.createElement("a");
          a.href = safeHref;
          a.target = "_blank";
          a.rel = "noopener";
          a.className = "btn btn-magenta";
          a.textContent = String(item.ctaLabel || "").trim() || "Acessar / Baixar";
          card.append(pill, h4, desc, a);
          otherAppsGrid.appendChild(card);
        });
      } else {
        otherAppsBlock.classList.add("hidden");
      }
    }

    // Banner
    const banner = document.getElementById("siteBanner");
    if (banner) {
      if (cfg.banner && cfg.banner.enabled && cfg.banner.text) {
        banner.classList.remove("hidden");
        const bBadge = document.getElementById("bannerBadge");
        const bText = document.getElementById("bannerText");
        const bLink = document.getElementById("bannerLink");
        if (bBadge) bBadge.textContent = cfg.banner.badge || "AVISO";
        if (bText) bText.textContent = cfg.banner.text;
        if (bLink) {
          if (cfg.banner.linkText && cfg.banner.linkUrl) {
            bLink.textContent = cfg.banner.linkText;
            bLink.href = safeUrl(cfg.banner.linkUrl, "#download");
            bLink.style.display = "inline";
          } else {
            bLink.style.display = "none";
          }
        }
      } else {
        banner.classList.add("hidden");
      }
    }

    // Contacts & Socials
    const c = cfg.contacts || {};
    const waLabel = c.whatsappNumber ? `📱 WhatsApp (${c.whatsappNumber})` : "📱 WhatsApp";
    setOptionalLink("linkWhatsapp", c.whatsappUrl, waLabel);
    setOptionalLink("linkInstagram", c.instagramUrl, "📸 Instagram");
    setOptionalLink("linkTelegram", c.telegramUrl, "✈️ Telegram");
    setOptionalLink("linkYoutube", c.youtubeUrl, "▶ YouTube");
    setOptionalLink("linkTiktok", c.tiktokUrl, "🎵 TikTok");

    if (c.primaryEmail) {
      setOptionalLink("linkEmailPrimary", `mailto:${c.primaryEmail}?subject=${encodeURIComponent("Suporte LP Beatstation Studio")}`, c.primaryEmail);
    } else {
      setOptionalLink("linkEmailPrimary", "");
    }
    if (c.secondaryEmail) {
      setOptionalLink("linkEmailSecondary", `mailto:${c.secondaryEmail}?subject=${encodeURIComponent("Suporte LP Beatstation Studio")}`, c.secondaryEmail);
    } else {
      setOptionalLink("linkEmailSecondary", "");
    }

    // Footer explicit contact/social grid (clean hardware buttons, distinct from Share bar)
    const footerSocials = document.getElementById("footerSocials");
    if (footerSocials) {
      footerSocials.innerHTML = "";
      const entries = [
        { url: c.whatsappUrl, icon: "WA", label: "WhatsApp", cls: "wa" },
        { url: c.instagramUrl, icon: "IG", label: "Instagram", cls: "ig" },
        { url: c.telegramUrl, icon: "TG", label: "Telegram", cls: "tg" },
        { url: c.youtubeUrl, icon: "YT", label: "YouTube", cls: "yt" },
        { url: c.tiktokUrl, icon: "TT", label: "TikTok", cls: "tt" },
        { url: c.primaryEmail ? `mailto:${c.primaryEmail}` : "", icon: "@", label: c.primaryEmail || "E-mail", cls: "mail" }
      ];
      entries.forEach((item) => {
        const clean = safeUrl(item.url, "");
        if (!clean || !item.label.trim()) return;
        const a = document.createElement("a");
        a.href = clean;
        a.className = `footer-contact-btn ${item.cls}`;
        if (!clean.startsWith("mailto:")) { a.target = "_blank"; a.rel = "noopener"; }
        const badge = document.createElement("span");
        badge.className = "footer-contact-badge";
        badge.textContent = item.icon;
        const txt = document.createElement("span");
        txt.textContent = item.label;
        a.append(badge, txt);
        footerSocials.appendChild(a);
      });
    }

    // Changelog
    const clList = document.getElementById("changelogList");
    if (clList && Array.isArray(cfg.changelog) && cfg.changelog.length > 0) {
      clList.innerHTML = "";
      cfg.changelog.forEach((line) => {
        if (!line) return;
        const li = document.createElement("li");
        li.textContent = String(line);
        clList.appendChild(li);
      });
    }

    // Plans
    renderPlans(cfg.plans);

    // Sync Web Studio Demo rules (global lock / reset / per-client ID override)
    if (window.LP_WEB_DEMO_CONTROLLER && typeof window.LP_WEB_DEMO_CONTROLLER.applyConfig === "function") {
      window.LP_WEB_DEMO_CONTROLLER.applyConfig(cfg);
    }
  }

  // ---- Automatic New-Version Alert (compares versionCode/publishedAt vs localStorage) ----
  const SEEN_UPDATE_STORAGE_KEY = "lp_seen_update_key_v1";
  const updateAlertEl = document.getElementById("updateAlert");
  const updateAlertTitle = document.getElementById("updateAlertTitle");
  const updateAlertMsg = document.getElementById("updateAlertMsg");
  const updateAlertMeta = document.getElementById("updateAlertMeta");
  const updateAlertDownloadBtn = document.getElementById("updateAlertDownloadBtn");
  const updateAlertNotesBtn = document.getElementById("updateAlertNotesBtn");
  const updateAlertClose = document.getElementById("updateAlertClose");
  const updateNotifyBtn = document.getElementById("updateNotifyBtn");
  let activeUpdateKey = "";
  let lastNotifiedKey = "";

  function buildUpdateKey(cfg) {
    const code = cfg.versionCode !== undefined ? String(cfg.versionCode) : String(cfg.version || "0");
    const pub = (cfg.updateAlert && cfg.updateAlert.publishedAt) ? String(cfg.updateAlert.publishedAt) : String(cfg.updatedAt || "");
    return `${code}|${cfg.version || ""}|${pub}`;
  }

  function refreshNotifyButtonState() {
    if (!updateNotifyBtn) return;
    if (!("Notification" in window)) {
      updateNotifyBtn.style.display = "none";
      return;
    }
    if (Notification.permission === "granted") {
      updateNotifyBtn.textContent = "✓ Alertas no navegador ativados";
      updateNotifyBtn.classList.add("enabled");
    } else if (Notification.permission === "denied") {
      updateNotifyBtn.textContent = "Alertas bloqueados pelo navegador";
      updateNotifyBtn.classList.remove("enabled");
    } else {
      updateNotifyBtn.textContent = "🔔 Ativar alertas no navegador";
      updateNotifyBtn.classList.remove("enabled");
    }
  }

  function dismissUpdateAlert() {
    updateAlertEl?.classList.remove("open");
    if (activeUpdateKey) {
      try {
        localStorage.setItem(SEEN_UPDATE_STORAGE_KEY, activeUpdateKey);
      } catch (_) {}
    }
  }

  function maybeFireBrowserNotification(cfg, title, message, key) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (lastNotifiedKey === key) return;
    lastNotifiedKey = key;
    try {
      const n = new Notification(title, {
        body: message,
        icon: "./assets/icon-512.png",
        tag: "lp-beatstation-update"
      });
      n.onclick = () => {
        window.focus();
        const url = resolveExternalApkUrl(cfg).url;
        if (url.startsWith("http")) window.open(url, "_blank", "noopener");
        n.close();
      };
    } catch (_) {}
  }

  function checkAndShowUpdateAlert(cfg, isLivePoll) {
    if (!updateAlertEl) return;
    const alertCfg = cfg.updateAlert || {};
    if (alertCfg.enabled === false) {
      updateAlertEl.classList.remove("open");
      return;
    }
    const key = buildUpdateKey(cfg);
    let seenKey = "";
    try {
      seenKey = localStorage.getItem(SEEN_UPDATE_STORAGE_KEY) || "";
    } catch (_) {}

    if (seenKey === key) return;
    activeUpdateKey = key;

    const verLabel = cfg.version ? `v${cfg.version}` : "nova versão";
    const firstChangelog = Array.isArray(cfg.changelog) && cfg.changelog[0] ? String(cfg.changelog[0]) : "";
    const title = (alertCfg.title && String(alertCfg.title).trim()) || `Nova atualização ${verLabel}!`;
    const msg = (alertCfg.message && String(alertCfg.message).trim()) || firstChangelog || `A versão ${verLabel} do LP Beatstation Studio já está disponível para download.`;
    const datePart = cfg.updatedAt ? ` • ${cfg.updatedAt}` : "";
    const buildPart = cfg.versionCode ? ` • Build ${cfg.versionCode}` : "";

    if (updateAlertTitle) updateAlertTitle.textContent = title;
    if (updateAlertMsg) updateAlertMsg.textContent = msg;
    if (updateAlertMeta) updateAlertMeta.textContent = `Versão ${cfg.version || ""}${buildPart}${datePart}`.trim();
    if (updateAlertDownloadBtn) {
      updateAlertDownloadBtn.href = resolveExternalApkUrl(cfg).url;
    }

    refreshNotifyButtonState();
    updateAlertEl.classList.add("open");

    if (isLivePoll && seenKey && seenKey !== key) {
      showToast(`Nova atualização disponível (${verLabel})!`);
    }
    maybeFireBrowserNotification(cfg, `${cfg.appName || "LP Beatstation Studio"} — ${title}`, msg, key);
  }

  updateAlertClose?.addEventListener("click", dismissUpdateAlert);
  updateAlertNotesBtn?.addEventListener("click", () => dismissUpdateAlert());
  updateAlertDownloadBtn?.addEventListener("click", () => dismissUpdateAlert());
  updateNotifyBtn?.addEventListener("click", async () => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") return;
    try {
      const perm = await Notification.requestPermission();
      refreshNotifyButtonState();
      if (perm === "granted") {
        showToast("Alertas de atualização ativados!");
      }
    } catch (_) {}
  });
  refreshNotifyButtonState();

  const RAW_CONFIG_URL = "https://raw.githubusercontent.com/Luizfe224056/lp-beatstation/main/data/site-config.json";
  let configSyncInFlight = false;

  function applyRemoteObject(remote, isLivePoll) {
    if (!remote || typeof remote !== "object") return;
    const merged = {
      ...liveConfig,
      ...remote,
      banner: { ...liveConfig.banner, ...(remote.banner || {}) },
      updateAlert: { ...liveConfig.updateAlert, ...(remote.updateAlert || {}) },
      contacts: { ...liveConfig.contacts, ...(remote.contacts || {}) },
      downloads: { ...liveConfig.downloads, ...(remote.downloads || {}) },
      webDemo: remote.webDemo && typeof remote.webDemo === "object"
        ? { ...(liveConfig.webDemo || {}), ...remote.webDemo }
        : (liveConfig.webDemo || {}),
      plans: Array.isArray(remote.plans) && remote.plans.length > 0 ? remote.plans : liveConfig.plans,
      changelog: Array.isArray(remote.changelog) && remote.changelog.length > 0 ? remote.changelog : liveConfig.changelog
    };
    window.LP_LATEST_SITE_CONFIG = merged;
    applyConfig(merged);
    checkAndShowUpdateAlert(merged, isLivePoll);
  }

  function fetchLatestSiteConfig(isLivePoll) {
    if (configSyncInFlight) return Promise.resolve();
    configSyncInFlight = true;
    const ts = Date.now();
    // Try raw.githubusercontent.com first for instant reflection of Admin lock/allow/reset commits
    return fetch(`${RAW_CONFIG_URL}?t=${ts}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((remote) => {
        if (remote && typeof remote === "object") {
          applyRemoteObject(remote, isLivePoll);
          return true;
        }
        return false;
      })
      .catch(() => false)
      .then((ok) => {
        if (ok) return;
        return fetch(`./data/site-config.json?v=${ts}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((remote) => applyRemoteObject(remote, isLivePoll))
          .catch(() => {});
      })
      .finally(() => {
        configSyncInFlight = false;
      });
  }

  window.LP_FORCE_CONFIG_SYNC = () => fetchLatestSiteConfig(true);

  // Render defaults immediately, then refresh live from GitHub/local (always no-cache)
  applyConfig(liveConfig);
  fetchLatestSiteConfig(false);

  // Fast near-realtime sync: every 8 seconds while visible + immediately on focus/return
  setInterval(() => {
    if (!document.hidden) fetchLatestSiteConfig(true);
  }, 8 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) fetchLatestSiteConfig(true);
  });
  window.addEventListener("focus", () => fetchLatestSiteConfig(true));

  // Old mini 8-pad demo moved & upgraded to ./web-demo.js (16 pads + Bank A/B + real phone samples + 3-attempt timer)
  function stopDemoBeat() {
    if (window.LP_WEB_DEMO_CONTROLLER && typeof window.LP_WEB_DEMO_CONTROLLER.stopAll === "function") {
      window.LP_WEB_DEMO_CONTROLLER.stopAll();
    }
  }

  // ---- Interactive 10-Scene Narrated Showcase (Stops cleanly at Scene 10, NO loop!) ----
  const showcaseScenes = [
    {
      badge: "CENA 1/10 • LP BEATSTATION STUDIO",
      title: "LP BEATSTATION STUDIO",
      sub: "128 Pads • Resposta Imediata • Saída Dupla Bluetooth + Celular • Tema Dia & Noite • Auto-DPI",
      narration: "Chegou o novo LP Beatstation Studio! Transforme qualquer celular em um estúdio de pads de palco sem atraso, com saída dupla Bluetooth mais celular e visual responsivo para toda tela!",
      img: "./assets/promo-cover-wide.jpg",
      ms: 6000
    },
    {
      badge: "CENA 2/10 • 128 PADS • BANCOS A–H",
      title: "RESPOSTA INSTANTÂNEA & CÓPIA INDEPENDENTE",
      sub: "Banco A + 3 áudios grátis, 8 bancos no PRO, Limitador anti-estouro, 4×4 MAX travado e cópia isolada por pad",
      narration: "Comece grátis no Banco A com até 3 áudios seus, ou libere os 128 pads de A a H no PRO com toque instantâneo, modo 3D e cópia independente entre pads.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 3/10 • TEMA DIA/NOITE & LETREIRO",
      title: "VISUAL DE PALCO & LETREIRO GIGANTE",
      sub: "Tema Dia de alto contraste, escala automática DPI, LEDs 60 FPS e letreiro nos 16 pads com modo DVD",
      narration: "Alterne entre o Tema Dia e o Tema Noite, ajuste a proporção perfeita em qualquer aparelho e acenda os LEDs e o letreiro gigante nos 16 pads!",
      img: "./assets/screenshots/08_skins_studio_ai_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 4/10 • PASTAS & PAD MIX",
      title: "OUÇA A PRÉVIA E CARREGUE EM 1 TOQUE",
      sub: "Navegue pelas pastas do celular, escute a prévia limpa antes de gravar e ajuste o volume individual",
      narration: "No painel de pastas, você ouve a prévia limpa antes de escolher, joga qualquer áudio no pad com um toque e ajusta o volume individual no Pad Mix.",
      img: "./assets/screenshots/04_sample_browser_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 5/10 • NOTE REPEAT • DESLIZE • PITCH 16",
      title: "VIRADAS AO VIVO & KEY LOCK NO BPM",
      sub: "Note Repeat sincronizado, modo Deslize, Pitch 16 melódico e Key Lock sem desafinar",
      narration: "Faça viradas perfeitas com o Note Repeat em qualquer sample, use o Pitch 16 melódico e controle a velocidade do BPM sem desafinar com o Key Lock.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 6/10 • WAVEFORM 64× & DELAY",
      title: "RECORTE MILIMÉTRICO & EFEITOS AO VIVO",
      sub: "Zoom até 64× não-destrutivo, knobs em tempo real na pré-escuta e Delay dedicado por pad",
      narration: "No editor Sample com zoom de 64 vezes, você marca o início exato sem cortar a música ao salvar, gira os knobs ouvindo na hora e ativa o Delay dedicado do pad!",
      img: "./assets/screenshots/02_sample_chopper_fx_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 7/10 • SEQUENCIADOR & MIXER 808",
      title: "SEQUENCIADOR, MIXER VINTAGE & STEMS",
      sub: "Monte batidas passo a passo, turbine com Drive Vintage e grave 808 e separe vocal e bateria",
      narration: "Monte batidas e faixas completas no sequenciador e arranjador, adicione pressão Vintage e grave 808 no Mixer e separe Stems!",
      img: "./assets/screenshots/03_step_sequencer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 8/10 • EFEITOS DE DJ (XYFX)",
      title: "BEAT REPEAT, TAPE STOP, FLANGER & CRUSHER",
      sub: "Pad gigante de efeitos em tempo real com controle de intensidade e trava HOLD",
      narration: "Na aba Perform, arraste o dedo para mandar Beat Repeat, Tape Stop, Flanger e Bit Crusher ao vivo na pista!",
      img: "./assets/screenshots/05_live_xy_dj_fx_1920x1080.jpg",
      ms: 6500
    },
    {
      badge: "CENA 9/10 • SAÍDA DUPLA BT & KITS .ZIP",
      title: "SAÍDA DUPLA BT + CELULAR & EXPORTAÇÃO WAV",
      sub: "Caixa Bluetooth + retorno no alto-falante ou fone, gravação WAV 24-bit e Kits .ZIP completos",
      narration: "Toque na caixa Bluetooth ouvindo o retorno no alto-falante do celular com a Saída Dupla PRO, exporte em WAV 24-bit e compartilhe Kits ZIP completos!",
      img: "./assets/screenshots/06_audio_midi_engine_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 10/10 • GRÁTIS NO BANCO A",
      title: "BAIXE AGORA O LP BEATSTATION STUDIO",
      sub: "Banco A + 3 áudios grátis • PRO libera Bancos B–H, Saída Dupla BT, Kits .ZIP, Skins e IA 24h",
      narration: "Baixe grátis agora mesmo, mande ver no Banco A com seus 3 áudios e desbloqueie o plano PRO para liberar o estúdio completo!",
      img: "./assets/screenshots/07_master_eq_export_1920x1080.jpg",
      ms: 6500
    }
  ];

  const scImg = document.getElementById("showcaseImg");
  const scBadge = document.getElementById("showcaseBadge");
  const scHeadline = document.getElementById("showcaseHeadline");
  const scSubtitle = document.getElementById("showcaseSubtitle");
  const scProgress = document.getElementById("showcaseProgress");
  const scStage = document.getElementById("showcaseStage");
  const scPlayBtn = document.getElementById("showcasePlayBtn");
  const scStopBtn = document.getElementById("showcaseStopBtn");
  const scNextBtn = document.getElementById("showcaseNextBtn");
  const scVoiceToggle = document.getElementById("showcaseVoiceToggle");
  const scPills = document.getElementById("scenePills");

  let scIdx = 0;
  let scPlaying = false;
  let scTimer = null;
  let scRunToken = 0;

  if (scPills) {
    showcaseScenes.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "scene-pill" + (i === 0 ? " active" : "");
      b.textContent = String(i + 1);
      b.setAttribute("aria-label", `Ir para cena ${i + 1}`);
      b.addEventListener("click", () => {
        scIdx = i;
        renderScene(scPlaying);
      });
      scPills.appendChild(b);
    });
  }

  function cancelSpeech() {
    try {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    } catch (_) {}
  }

  function stopShowcase(resetToFirst = false) {
    scPlaying = false;
    scRunToken++;
    clearTimeout(scTimer);
    scTimer = null;
    cancelSpeech();
    scStage?.classList.remove("playing");
    if (scPlayBtn) scPlayBtn.textContent = "▶ Assistir Apresentação";
    if (resetToFirst) {
      scIdx = 0;
      updateSceneVisual();
    }
  }

  function updateSceneVisual() {
    const s = showcaseScenes[scIdx];
    if (!s) return;
    if (scImg) scImg.src = s.img;
    if (scBadge) scBadge.textContent = s.badge;
    if (scHeadline) scHeadline.textContent = s.title;
    if (scSubtitle) scSubtitle.textContent = s.sub;
    if (scProgress) scProgress.style.width = `${((scIdx + 1) / showcaseScenes.length) * 100}%`;
    document.querySelectorAll(".scene-pill").forEach((el, i) =>
      el.classList.toggle("active", i === scIdx)
    );
  }

  function renderScene(autoAdvance) {
    updateSceneVisual();
    clearTimeout(scTimer);
    cancelSpeech();
    if (!autoAdvance) return;

    const myToken = ++scRunToken;
    const s = showcaseScenes[scIdx];
    const isLastScene = scIdx >= showcaseScenes.length - 1;
    let advanced = false;

    const finishOrAdvance = () => {
      if (!scPlaying || myToken !== scRunToken || advanced) return;
      advanced = true;
      if (isLastScene) {
        // Hard stop after final scene — NEVER loop!
        stopShowcase(false);
        showToast("Apresentação concluída.");
      } else {
        scIdx++;
        renderScene(true);
      }
    };

    if (scVoiceToggle?.checked && "speechSynthesis" in window) {
      try {
        const u = new SpeechSynthesisUtterance(s.narration);
        u.lang = "pt-BR";
        u.rate = 1.05;
        u.onend = () => {
          scTimer = setTimeout(finishOrAdvance, 600);
        };
        u.onerror = () => {
          scTimer = setTimeout(finishOrAdvance, s.ms);
        };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }

    // Safety ceiling timer so scene never stalls even if speechSynthesis never fires onend
    const maxWait = scVoiceToggle?.checked ? Math.max(s.ms, 14000) : s.ms;
    scTimer = setTimeout(finishOrAdvance, maxWait);
  }

  scPlayBtn?.addEventListener("click", () => {
    if (scPlaying) {
      stopShowcase(false);
      return;
    }
    stopDemoBeat(true);
    // If previously finished on scene 10, start again cleanly from scene 1
    if (scIdx >= showcaseScenes.length - 1) scIdx = 0;
    scPlaying = true;
    scStage?.classList.add("playing");
    scPlayBtn.textContent = "⏸ Pausar";
    renderScene(true);
  });

  scStopBtn?.addEventListener("click", () => stopShowcase(true));

  scNextBtn?.addEventListener("click", () => {
    if (scIdx >= showcaseScenes.length - 1) {
      stopShowcase(false);
      return;
    }
    scIdx++;
    renderScene(scPlaying);
  });

  // Always kill audio/speech when leaving or backgrounding the page
  window.addEventListener("pagehide", () => {
    stopShowcase(false);
    stopDemoBeat(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopShowcase(false);
      stopDemoBeat(true);
    }
  });

  // ---- Tutorial Tabs ----
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });

  // ---- Lightbox ----
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const closeLightbox = () => lightbox?.classList.remove("open");

  document.querySelectorAll(".shot-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (!lightbox || !lightboxImg || !lightboxCaption) return;
      lightboxImg.src = card.getAttribute("data-full") || "";
      lightboxCaption.textContent = card.getAttribute("data-title") || "";
      lightbox.classList.add("open");
    });
  });
  document.getElementById("lightboxClose")?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---- Viral Share Buttons ----
  function currentShareUrl() {
    return window.location.href.startsWith("http")
      ? window.location.href.split("#")[0]
      : (liveConfig.siteUrl || "https://luizfe224056.github.io/lp-beatstation/");
  }

  function currentShareText() {
    return `${liveConfig.shareMessage || "Baixe o LP Beatstation Studio:"} ${currentShareUrl()}`.trim();
  }

  document.getElementById("shareWhatsappBtn")?.addEventListener("click", () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(currentShareText())}`, "_blank", "noopener");
  });
  document.getElementById("shareTelegramBtn")?.addEventListener("click", () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(currentShareUrl())}&text=${encodeURIComponent(liveConfig.shareMessage || "")}`, "_blank", "noopener");
  });
  document.getElementById("shareCopyBtn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(currentShareText());
      showToast("Link e mensagem copiados!");
    } catch (_) {
      showToast("Copie manualmente o endereço do site.");
    }
  });

  // ---- Real-Time Zero-PII Site Visit & Download Click Counter (Firestore Atomic Increment) ----
  const ANALYTICS_PROJECT = "gen-lang-client-0232197871";
  const ANALYTICS_DB = "ai-studio-android-beatstat-5d5573b3-9d42-43b1-9089-5d329ec0be71";
  const ANALYTICS_DOC_BASE = `projects/${ANALYTICS_PROJECT}/databases/${ANALYTICS_DB}/documents/site_analytics`;
  const ANALYTICS_COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${ANALYTICS_PROJECT}/databases/${ANALYTICS_DB}/documents:commit`;
  const lastEventTsByKey = {};

  function utcDateKey() {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `daily_${y}-${m}-${day}`;
  }

  function sanitizeLabel(raw, fallback) {
    const clean = String(raw || fallback || "").replace(/\s+/g, " ").trim();
    return (clean || fallback || "Acao").slice(0, 80);
  }

  function buildAnalyticsWrite(docId, eventType, label, counterFields) {
    const transforms = counterFields.map((fieldPath) => ({
      fieldPath,
      increment: { integerValue: "1" }
    }));
    transforms.push({ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" });
    return {
      update: {
        name: `${ANALYTICS_DOC_BASE}/${docId}`,
        fields: {
          lastEventType: { stringValue: eventType },
          lastEventLabel: { stringValue: sanitizeLabel(label, eventType) }
        }
      },
      updateMask: {
        fieldPaths: ["lastEventType", "lastEventLabel"]
      },
      updateTransforms: transforms
    };
  }

  function sendSiteAnalytics(eventType, label, counterFields) {
    if (!Array.isArray(counterFields) || counterFields.length === 0) return;
    const now = Date.now();
    const dedupeKey = `${eventType}|${counterFields.join(",")}`;
    if (eventType !== "VISIT" && now - (lastEventTsByKey[dedupeKey] || 0) < 600) return;
    lastEventTsByKey[dedupeKey] = now;

    const payload = JSON.stringify({
      writes: [
        buildAnalyticsWrite("current", eventType, label, counterFields),
        buildAnalyticsWrite(utcDateKey(), eventType, label, counterFields)
      ]
    });

    try {
      fetch(ANALYTICS_COMMIT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        mode: "cors"
      }).catch(() => {});
    } catch (_) {}
  }

  function trackSiteEvent(eventType, label) {
    switch (eventType) {
      case "PLAY_STORE":
        sendSiteAnalytics("PLAY_STORE", label || "Google Play Store", ["totalDownloadClicks", "playStoreClicks"]);
        break;
      case "DIRECT_APK":
        sendSiteAnalytics("DIRECT_APK", label || "APK Oficial", ["totalDownloadClicks", "directApkClicks"]);
        break;
      case "MIRROR":
        sendSiteAnalytics("MIRROR", label || "Espelho Externo", ["totalDownloadClicks", "mirrorClicks"]);
        break;
      case "STEMS_APP":
        sendSiteAnalytics("STEMS_APP", label || "LP Stems Studio / Outros Apps", ["totalDownloadClicks", "stemsAppClicks"]);
        break;
      case "DEMO_WEB":
        sendSiteAnalytics("DEMO_WEB", label || "Demo Web", ["demoWebClicks"]);
        break;
      case "WHATSAPP":
        sendSiteAnalytics("WHATSAPP", label || "WhatsApp", ["whatsappClicks"]);
        break;
      default:
        break;
    }
  }

  window.LP_TRACK_SITE_EVENT = trackSiteEvent;

  // Count 1 site visit per tab session + 1 unique visitor on first browser visit
  try {
    const VISIT_SESSION_KEY = "lp_site_visit_counted_v1";
    const UNIQUE_VISITOR_KEY = "lp_site_unique_visitor_v1";
    if (!sessionStorage.getItem(VISIT_SESSION_KEY)) {
      sessionStorage.setItem(VISIT_SESSION_KEY, "1");
      const fields = ["siteVisits"];
      if (!localStorage.getItem(UNIQUE_VISITOR_KEY)) {
        localStorage.setItem(UNIQUE_VISITOR_KEY, "1");
        fields.push("uniqueVisitors");
      }
      sendSiteAnalytics("VISIT", "Visita ao site oficial", fields);
    }
  } catch (_) {
    sendSiteAnalytics("VISIT", "Visita ao site oficial", ["siteVisits"]);
  }

  // Track every download / CTA click across static & dynamically rendered buttons
  document.addEventListener("click", (e) => {
    const target = e.target && typeof e.target.closest === "function" ? e.target.closest("a, button") : null;
    if (!target) return;

    const id = target.id || "";
    const cfgHref = target.getAttribute("data-cfg-href") || "";
    const txt = (target.textContent || "").trim();

    if (cfgHref === "playStoreUrl" || id === "planModalPlayBtn" || id === "mpxLockPlay") {
      trackSiteEvent("PLAY_STORE", txt || "Google Play Store");
      return;
    }
    if (cfgHref === "directApkUrl" || id === "planModalApkBtn" || id === "updateAlertDownloadBtn" || id === "mpxLockExt") {
      trackSiteEvent("DIRECT_APK", txt || "APK Oficial");
      return;
    }
    if (target.closest(".extra-dl-card")) {
      trackSiteEvent("MIRROR", txt || "Download Externo");
      return;
    }
    if (target.closest(".other-app-card") || target.closest("#stems-companion")) {
      trackSiteEvent("STEMS_APP", txt || "LP Stems Studio");
      return;
    }
    if (id === "demoOpenStudioBtn" || target.classList.contains("btn-demo-hero") || target.classList.contains("nav-demo-cta") || target.classList.contains("nav-demo-mobile-pill") || target.classList.contains("mqb-demo")) {
      trackSiteEvent("DEMO_WEB", txt || "Demo Web");
      return;
    }
    if (id === "linkWhatsapp" || id === "planModalWhatsappBtn" || id === "mpxLockWa" || target.classList.contains("wa")) {
      trackSiteEvent("WHATSAPP", txt || "WhatsApp");
    }
  }, true);
})();
