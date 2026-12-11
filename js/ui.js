/*
  ui.js - shared helpers: escape HTML, toast messages, modal, date/money formatting,
  and the sidebar/topbar builders for the app pages.
*/
(function (global) {
  const UI = {
    esc(text) {
      return String(text == null ? "" : text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },

    money(n) {
      return "PKR " + Number(n || 0).toLocaleString("en-PK");
    },

    date(iso) {
      if (!iso) return "-";
      return new Date(iso).toLocaleDateString("en-GB");
    },

    toast(msg, type) {
      let box = document.getElementById("toast");
      if (!box) {
        box = document.createElement("div");
        box.id = "toast";
        box.style.cssText =
          "position:fixed;right:18px;bottom:18px;z-index:200;max-width:320px;";
        document.body.appendChild(box);
      }
      const el = document.createElement("div");
      el.className = "alert " + (type === "error" ? "alert-error" : "alert-success");
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3200);
    },

    // Open a modal with a form. onSubmit receives a FormData-like object.
    openModal(title, fieldsHtml, onSubmit) {
      let backdrop = document.getElementById("modal");
      if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.id = "modal";
        backdrop.className = "modal-backdrop";
        document.body.appendChild(backdrop);
      }
      backdrop.innerHTML =
        '<div class="modal"><h3>' + UI.esc(title) + '</h3>' +
        '<form id="modalForm">' + fieldsHtml +
        '<div id="modalError"></div>' +
        '<div class="form-actions">' +
        '<button class="btn" type="submit">Save</button>' +
        '<button class="btn btn-outline" type="button" id="modalCancel">Cancel</button>' +
        "</div></form></div>";
      backdrop.classList.add("open");
      backdrop.querySelector("#modalCancel").onclick = () => backdrop.classList.remove("open");
      backdrop.querySelector("#modalForm").onsubmit = (e) => {
        e.preventDefault();
        const data = {};
        new FormData(e.target).forEach((v, k) => (data[k] = v));
        try {
          onSubmit(data);
          backdrop.classList.remove("open");
        } catch (err) {
          const errBox = backdrop.querySelector("#modalError");
          errBox.innerHTML = '<div class="alert alert-error">' + UI.esc(err.message) + "</div>";
        }
      };
    },

    closeModal() {
      const b = document.getElementById("modal");
      if (b) b.classList.remove("open");
    },

    // Sidebar for manager / customer / super admin dashboards.
    appShell(links, activeHref, user, activeBody) {
      const navHtml = links
        .map(
          (l) =>
            '<a href="' + l.href + '" class="' + (l.href === activeHref ? "active" : "") + '">' +
            UI.esc(l.label) + "</a>"
        )
        .join("");
      return (
        '<div class="app-shell">' +
        '<aside class="sidebar" id="sidebar">' +
        '<a class="brand" href="index.html">Event &amp; Hall Booking</a>' +
        navHtml +
        '<div class="who">' + UI.esc(user.name) + "<br>" + UI.esc(user.role.replace("_", " ")) +
        '<br><a href="#" id="logoutBtn" style="padding:6px 0;color:#fff;">Logout</a></div>' +
        "</aside>" +
        '<div class="main">' +
        '<div class="topbar no-print">' +
        '<button class="btn btn-small menu-toggle" id="menuBtn">Menu</button>' +
        '<strong>' + UI.esc(document.title) + "</strong>" +
        '<span class="stat-label">' + UI.esc(user.email) + "</span>" +
        "</div>" +
        '<div class="page-body" id="pageBody">' + activeBody + "</div>" +
        "</div></div>" +
        '<div class="modal-backdrop" id="modal"></div>'
      );
    },

    wireShell() {
      const menuBtn = document.getElementById("menuBtn");
      const sidebar = document.getElementById("sidebar");
      if (menuBtn) menuBtn.onclick = () => sidebar.classList.toggle("open");
      const logout = document.getElementById("logoutBtn");
      if (logout)
        logout.onclick = (e) => {
          e.preventDefault();
          Auth.logout();
          location.href = "login.html";
        };
    },

    // Shared search + table helper: filters rows by typed text, no reload.
    filterRows(rows, term, fields) {
      if (!term) return rows;
      const t = term.toLowerCase();
      return rows.filter((r) => fields.some((f) => String(r[f] == null ? "" : r[f]).toLowerCase().includes(t)));
    },
  };

  global.UI = UI;
})(window);