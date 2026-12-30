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

  function applyHashTab() {
    var h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    var map = { health: "tab-health", mens: "tab-mens", audit: "tab-audit", skus: "tab-skus" };
    if (!map[h]) return;
    var group = document.querySelector("[data-tabs]");
    if (!group) return;
    if (activateTab(group, map[h])) {
      var sec = document.getElementById("protocols") || group;
      setTimeout(function () { sec.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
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

  // 5. Category Filters (e.g. iHerb Carts)
  document.querySelectorAll("[data-filter-group]").forEach(function (group) {
    var buttons = group.querySelectorAll("[data-filter]");
    var items = group.querySelectorAll("[data-category]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-filter");
        buttons.forEach(function (b) { b.classList.toggle("active", b === btn); });
        items.forEach(function (item) {
          var cat = item.getAttribute("data-category");
          item.hidden = val !== "all" && cat !== val;
        });
      });
    });
  });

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
})();
