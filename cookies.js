/*
 * Banner de cookies (Google Consent Mode v2) + eventos de clique para o GTM.
 * Sem dependências. O consentimento padrão "denied" e a releitura da escolha
 * salva ficam no <head> de cada página (antes do GTM); este arquivo cuida
 * apenas da interface e dos eventos de clique.
 */
(function () {
  "use strict";

  var COOKIE = "lr_consent";
  var MAX_AGE = 60 * 60 * 24 * 180; // 6 meses

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  /* ---------- Escolha salva ---------- */
  function readChoice() {
    var m = document.cookie.match(/(?:^|; )lr_consent=([^;]*)/);
    if (!m) return null;
    var v = decodeURIComponent(m[1]).split(".");
    if (v[0] !== "1" || v.length < 3) return null;
    return { analytics: v[1] === "1", ads: v[2] === "1" };
  }

  function saveChoice(c) {
    var value = ["1", c.analytics ? "1" : "0", c.ads ? "1" : "0"].join(".");
    document.cookie = COOKIE + "=" + value + "; Max-Age=" + MAX_AGE + "; Path=/; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  }

  function applyChoice(c) {
    var ads = c.ads ? "granted" : "denied";
    gtag("consent", "update", {
      analytics_storage: c.analytics ? "granted" : "denied",
      ad_storage: ads,
      ad_user_data: ads,
      ad_personalization: ads
    });
    window.dataLayer.push({
      event: "cookie_consent_update",
      consent_analytics: c.analytics ? "granted" : "denied",
      consent_ads: ads
    });
  }

  /* ---------- Estilos (tokens do design system do site) ---------- */
  var css =
    ".cookie-banner{position:fixed;left:0;right:0;bottom:0;z-index:50;max-height:85vh;overflow:auto;padding:1rem 0 calc(1rem + env(safe-area-inset-bottom));color:#fff;background:var(--night,#102c3b);border-top:3px solid var(--coral,#ba6c50);box-shadow:0 -8px 24px rgba(0,0,0,.18);font:400 .88rem/1.55 \"DM Sans\",Arial,sans-serif}" +
    ".cookie-banner__inner{width:min(1160px,calc(100% - 2rem));margin:auto;display:flex;flex-wrap:wrap;align-items:center;gap:.8rem 1.6rem}" +
    ".cookie-banner__text{flex:1 1 380px;max-width:none;margin:0;color:rgba(255,255,255,.87)}" +
    ".cookie-banner a{color:#fff;text-decoration:underline;text-underline-offset:.2em}" +
    ".cookie-banner__actions{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem}" +
    ".cookie-banner__btn{min-height:44px;margin:0;padding:.55rem 1.15rem;border:1px solid #fff;border-radius:0;color:var(--night,#102c3b);background:#fff;font:700 .84rem/1 \"DM Sans\",Arial,sans-serif;cursor:pointer}" +
    ".cookie-banner__link{min-height:44px;margin:0;padding:.55rem .4rem;border:0;color:#fff;background:none;font:600 .84rem/1 \"DM Sans\",Arial,sans-serif;text-decoration:underline;text-underline-offset:.2em;cursor:pointer}" +
    ".cookie-banner__prefs{flex:1 1 100%;display:grid;gap:.8rem;padding-top:1rem;border-top:1px solid rgba(255,255,255,.18)}" +
    ".cookie-banner__prefs[hidden]{display:none}" +
    ".cookie-banner__opt{display:flex;align-items:flex-start;gap:.7rem;max-width:760px}" +
    ".cookie-banner__opt input{flex:none;width:1.1rem;height:1.1rem;margin:.2rem 0 0;accent-color:var(--coral,#ba6c50)}" +
    ".cookie-banner__opt small{display:block;color:rgba(255,255,255,.72);font-size:.8rem}" +
    ".cookie-banner :focus-visible{outline:3px solid var(--coral,#ba6c50);outline-offset:3px}" +
    "html.has-cookie-banner body{padding-bottom:var(--cookie-banner-h,0px)}" +
    "html.has-cookie-banner .whatsapp-button{bottom:calc(var(--cookie-banner-h,0px) + 1rem)}" +
    "@media (max-width:600px){.cookie-banner{padding-top:.85rem;font-size:.82rem}.cookie-banner__actions{width:100%}.cookie-banner__btn{flex:1 1 0}}";

  /* ---------- Banner ---------- */
  var banner = null;
  var resizeObserver = null;

  function setOffset() {
    if (!banner) return;
    document.documentElement.style.setProperty("--cookie-banner-h", banner.offsetHeight + "px");
  }

  function closeBanner() {
    if (resizeObserver) resizeObserver.disconnect();
    window.removeEventListener("resize", setOffset);
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
    document.documentElement.classList.remove("has-cookie-banner");
    document.documentElement.style.removeProperty("--cookie-banner-h");
  }

  function decide(c) {
    saveChoice(c);
    applyChoice(c);
    closeBanner();
  }

  function openBanner(showPrefs) {
    if (banner) {
      if (showPrefs) togglePrefs(true);
      return;
    }
    if (!document.getElementById("cookie-banner-style")) {
      var style = document.createElement("style");
      style.id = "cookie-banner-style";
      style.textContent = css;
      document.head.appendChild(style);
    }

    var current = readChoice() || { analytics: false, ads: false };
    banner = document.createElement("section");
    banner.className = "cookie-banner";
    banner.setAttribute("aria-label", "Aviso de cookies");
    banner.innerHTML =
      '<div class="cookie-banner__inner">' +
        '<p class="cookie-banner__text">Este site usa cookies do Google Analytics e do Google Ads para entender como as páginas são encontradas e medir os contatos. Nada é gravado sem a sua escolha. <a href="/privacidade#cookies">Saiba mais</a>.</p>' +
        '<div class="cookie-banner__actions">' +
          '<button type="button" class="cookie-banner__btn" data-cookie="reject">Recusar</button>' +
          '<button type="button" class="cookie-banner__btn" data-cookie="accept">Aceitar</button>' +
          '<button type="button" class="cookie-banner__link" data-cookie="prefs" aria-expanded="false" aria-controls="cookie-prefs">Preferências</button>' +
        '</div>' +
        '<div class="cookie-banner__prefs" id="cookie-prefs" hidden>' +
          '<label class="cookie-banner__opt"><input type="checkbox" checked disabled><span>Necessários<small>Guardam apenas a sua escolha sobre cookies, por 6 meses.</small></span></label>' +
          '<label class="cookie-banner__opt"><input type="checkbox" name="analytics"' + (current.analytics ? " checked" : "") + '><span>Análise (Google Analytics)<small>Mostram, de forma agregada, como as páginas são visitadas.</small></span></label>' +
          '<label class="cookie-banner__opt"><input type="checkbox" name="ads"' + (current.ads ? " checked" : "") + '><span>Publicidade (Google Ads)<small>Medem se um anúncio levou a uma visita ou a um contato e podem personalizar anúncios.</small></span></label>' +
          '<div class="cookie-banner__actions"><button type="button" class="cookie-banner__btn" data-cookie="save">Salvar escolha</button></div>' +
        '</div>' +
      '</div>';

    banner.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-cookie]") : null;
      if (!btn) return;
      var action = btn.getAttribute("data-cookie");
      if (action === "accept") decide({ analytics: true, ads: true });
      else if (action === "reject") decide({ analytics: false, ads: false });
      else if (action === "prefs") togglePrefs();
      else if (action === "save") decide({
        analytics: banner.querySelector('input[name="analytics"]').checked,
        ads: banner.querySelector('input[name="ads"]').checked
      });
    });

    document.body.appendChild(banner);
    document.documentElement.classList.add("has-cookie-banner");
    setOffset();
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(setOffset);
      resizeObserver.observe(banner);
    } else {
      window.addEventListener("resize", setOffset);
    }
    if (showPrefs) togglePrefs(true);
  }

  function togglePrefs(forceOpen) {
    if (!banner) return;
    var prefs = banner.querySelector("#cookie-prefs");
    var btn = banner.querySelector('[data-cookie="prefs"]');
    var open = forceOpen === true ? true : prefs.hidden;
    prefs.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    setOffset();
    if (open) {
      var first = prefs.querySelector('input[name="analytics"]');
      if (first) first.focus();
    }
  }

  /* ---------- Cliques: WhatsApp, telefone, e-mail, preferências ---------- */
  var WHATSAPP = /^https?:\/\/(wa\.me|api\.whatsapp\.com|(?:www\.)?whatsapp\.com)\//i;

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("a[href],[data-consent-open]") : null;
    if (!el) return;

    if (el.hasAttribute("data-consent-open")) {
      e.preventDefault();
      openBanner(true);
      return;
    }

    var href = el.getAttribute("href") || "";
    var event = null;
    if (el.getAttribute("data-cta") === "whatsapp" || WHATSAPP.test(href)) event = "whatsapp_click";
    else if (/^tel:/i.test(href)) event = "phone_click";
    else if (/^mailto:/i.test(href)) event = "email_click";
    if (!event) return;

    window.dataLayer.push({
      event: event,
      cta_local: el.getAttribute("data-local") || "nao-identificado",
      page_path: location.pathname
    });
  }, true);

  /* ---------- Início ---------- */
  function init() {
    if (!readChoice()) openBanner(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
