/* Site UI interactions: Theme toggle, Projects dropdown, Mobile drawer, Tabs, Filters, Copy */
(function () {
  var root = document.documentElement;

  // 1. Theme toggle (auto follows prefers-color-scheme until user clicks)
  function getEffectiveTheme() {
    var explicit = root.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") return explicit;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = getEffectiveTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("site-theme", next); } catch (e) {}
      btn.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  });

  // 2. Projects Dropdown Menu
  var dropdowns = document.querySelectorAll(".dropdown");
  dropdowns.forEach(function (dd) {
    var trigger = dd.querySelector(".dropdown-trigger");
    if (!trigger) return;
    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      var isOpen = dd.getAttribute("data-open") === "true";
      dropdowns.forEach(function (other) {
        other.setAttribute("data-open", "false");
        var t = other.querySelector(".dropdown-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        dd.setAttribute("data-open", "true");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.addEventListener("click", function (e) {
    dropdowns.forEach(function (dd) {
      if (!dd.contains(e.target)) {
        dd.setAttribute("data-open", "false");
        var t = dd.querySelector(".dropdown-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      dropdowns.forEach(function (dd) {
        dd.setAttribute("data-open", "false");
        var t = dd.querySelector(".dropdown-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      });
    }
  });

  // 3. Mobile Drawer
  var mobileBtn = document.querySelector("[data-mobile-toggle]");
  var mobileDrawer = document.querySelector("[data-mobile-drawer]");
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener("click", function () {
      var open = mobileDrawer.classList.toggle("open");
      mobileBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mobileDrawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileDrawer.classList.remove("open");
        mobileBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 4. Generic Tab Groups + Deep-Link Hash Routing (#health, #mens, #audit, #skus)
  function activateTab(group, target) {
    var buttons = group.querySelectorAll("[data-tab-target]");
    var panels = group.querySelectorAll("[data-tab-panel]");
    var found = false;
    buttons.forEach(function (b) {
      if (b.getAttribute("data-tab-target") === target) found = true;
    });
    if (!found) return false;
    buttons.forEach(function (b) {
      var active = b.getAttribute("data-tab-target") === target;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    panels.forEach(function (p) {
      p.classList.toggle("active", p.getAttribute("data-tab-panel") === target);
    });
    return true;
  }

  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var buttons = group.querySelectorAll("[data-tab-target]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activateTab(group, btn.getAttribute("data-tab-target"));
      });
    });
  });

  // 5. Category Filters (e.g. iHerb Carts)
  function applyCategoryFilter(group, val) {
    if (!group) return;
    var buttons = group.querySelectorAll("[data-filter]");
    var items = group.querySelectorAll("[data-category]");
    var valid = false;
    buttons.forEach(function (b) {
      if (b.getAttribute("data-filter") === val) valid = true;
    });
    if (!valid) return;
    buttons.forEach(function (b) {
      var active = b.getAttribute("data-filter") === val;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    items.forEach(function (item) {
      var cat = item.getAttribute("data-category");
      item.hidden = val !== "all" && cat !== val;
    });
  }

  document.querySelectorAll("[data-filter-group]").forEach(function (group) {
    var buttons = group.querySelectorAll("[data-filter]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyCategoryFilter(group, btn.getAttribute("data-filter"));
      });
    });
    var def = group.getAttribute("data-filter-default");
    if (def) applyCategoryFilter(group, def);
  });

  // 5a. Accordion groups (keep only one kit expanded at a time for effortless scanning)
  document.querySelectorAll("[data-accordion-group]").forEach(function (group) {
    var items = group.querySelectorAll("details.kit-card");
    items.forEach(function (det) {
      det.addEventListener("toggle", function () {
        if (!det.open) return;
        items.forEach(function (other) {
          if (other !== det && other.open) other.open = false;
        });
      });
    });
  });

  function applyHashTab() {
    var h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    var tabMap = { health: "tab-health", mens: "tab-mens", audit: "tab-audit", skus: "tab-skus" };
    var tabGroup = document.querySelector("[data-tabs]");
    var filterGroup = document.querySelector("[data-filter-group]");
    var fullGuide = document.getElementById("full-guide");

    if (h === "health" || h === "mens") {
      var targetKit = document.getElementById(h === "mens" ? "kit-mens" : "kit-base");
      if (targetKit) {
        targetKit.open = true;
        setTimeout(function () { targetKit.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
        return;
      }
      if (filterGroup) applyCategoryFilter(filterGroup, h);
      if (tabGroup && tabMap[h]) activateTab(tabGroup, tabMap[h]);
      var cartsSec = document.getElementById("carts");
      if (cartsSec) {
        setTimeout(function () { cartsSec.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
      }
      return;
    }

    if (h === "audit" || h === "skus") {
      if (fullGuide) fullGuide.open = true;
      if (tabGroup && activateTab(tabGroup, tabMap[h])) {
        var sec = fullGuide || document.getElementById("protocols") || tabGroup;
        setTimeout(function () { sec.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
      }
    }
  }
  applyHashTab();
  window.addEventListener("hashchange", applyHashTab);

  // Preserve hash when switching EN/RU
  document.querySelectorAll(".lang-switch a[href]").forEach(function (a) {
    a.addEventListener("click", function () {
      if (window.location.hash && a.getAttribute("href").indexOf("#") === -1) {
        a.setAttribute("href", a.getAttribute("href") + window.location.hash);
      }
    });
  });

  // 5b. Cheat-Sheet Lightbox Modal
  var lb = document.querySelector("[data-lightbox]");
  if (lb) {
    var lbImg = lb.querySelector("[data-lightbox-img]");
    var lbTitle = lb.querySelector("[data-lightbox-title]");
    var lbRaw = lb.querySelector("[data-lightbox-raw]");
    var lbClose = lb.querySelector("[data-lightbox-close]");

    function closeLightbox() {
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-locked");
    }

    function openLightbox(src, title, alt) {
      if (lbImg) {
        lbImg.src = src;
        lbImg.alt = alt || title || "";
      }
      if (lbTitle) lbTitle.textContent = title || "";
      if (lbRaw) lbRaw.href = src;
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-locked");
      var bodyEl = lb.querySelector(".lightbox-body");
      if (bodyEl) bodyEl.scrollTop = 0;
    }

    document.querySelectorAll("[data-lightbox-src]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openLightbox(
          trigger.getAttribute("data-lightbox-src"),
          trigger.getAttribute("data-lightbox-title"),
          trigger.getAttribute("data-lightbox-alt")
        );
      });
    });

    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lb.classList.contains("open")) closeLightbox();
    });
  }

  // 6. Live Search Filter (e.g. Backup SKUs)
  document.querySelectorAll("[data-search-input]").forEach(function (input) {
    var containerSel = input.getAttribute("data-search-input");
    var container = document.querySelector(containerSel);
    if (!container) return;
    var items = container.querySelectorAll("[data-search-item]");
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      items.forEach(function (item) {
        var text = item.textContent.toLowerCase();
        item.hidden = q.length > 0 && text.indexOf(q) === -1;
      });
    });
  });

  // 7. Copy to Clipboard (DOD2698 promo code)
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-copy");
      var orig = btn.textContent;
      var doneLabel = btn.getAttribute("data-copy-done") || "✓ Copied";
      function done() {
        btn.textContent = doneLabel;
        setTimeout(function () { btn.textContent = orig; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done).catch(done);
      } else {
        done();
      }
    });
  });

  // 8. Privacy-First CTA & Video Analytics (localStorage + optional meta endpoint)
  (function initMetrics() {
    var STORAGE_KEY = "site-metrics-v1";
    var metaEndpoint = document.querySelector('meta[name="analytics-endpoint"]');
    var endpoint = metaEndpoint ? (metaEndpoint.getAttribute("content") || "").trim() : "";
    if (!/^https:\/\//i.test(endpoint)) endpoint = "";

    function readStore() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            parsed.ctaClicks = parsed.ctaClicks || {};
            parsed.videoEvents = parsed.videoEvents || {};
            return parsed;
          }
        }
      } catch (e) {}
      return { ctaClicks: {}, videoEvents: {}, lastEventAt: null };
    }

    function writeStore(data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {}
    }

    function sendOptionalBeacon(payload) {
      if (!endpoint) return;
      try {
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          var blob = new Blob([body], { type: "application/json" });
          navigator.sendBeacon(endpoint, blob);
        } else if (window.fetch) {
          window.fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: body,
            keepalive: true
          }).catch(function () {});
        }
      } catch (e) {}
    }

    function recordMetric(bucket, name, extra) {
      if (!name) return;
      var store = readStore();
      store[bucket][name] = (store[bucket][name] || 0) + 1;
      store.lastEventAt = new Date().toISOString();
      writeStore(store);
      sendOptionalBeacon({
        type: bucket,
        event: name,
        path: window.location.pathname || "/",
        ts: store.lastEventAt,
        meta: extra || null
      });
    }

    document.querySelectorAll("[data-track-cta]").forEach(function (el) {
      el.addEventListener("click", function () {
        var id = el.getAttribute("data-track-cta");
        recordMetric("ctaClicks", id, { href: el.getAttribute("href") || "" });
      });
    });

    document.querySelectorAll("video").forEach(function (vid, idx) {
      var id = vid.getAttribute("data-track-video") || ("video_" + (idx + 1));
      var playedOnce = false;
      vid.addEventListener("play", function () {
        if (playedOnce) return;
        playedOnce = true;
        recordMetric("videoEvents", id + "_play", { duration: Math.round(vid.duration || 0) });
      });
      vid.addEventListener("ended", function () {
        recordMetric("videoEvents", id + "_ended", { duration: Math.round(vid.duration || 0) });
      });
    });

    window.getSiteMetrics = readStore;
  })();
})();
