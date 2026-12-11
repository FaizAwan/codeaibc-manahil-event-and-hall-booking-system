/*
  public.js - behaviour for the public front website:
  contact form (saved to the database) and the nav "active" highlight.
*/
(function () {
  DB.seedIfEmpty();

  // Highlight the current page in the navbar.
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach((a) => {
    if (a.getAttribute("href") === here) a.classList.add("active");
  });

  // Show Dashboard button for a logged-in user instead of Login/Sign up.
  const user = Auth.currentUser();
  const actions = document.getElementById("navActions");
  if (actions && user) {
    const dest = user.role === "super_admin" ? "admin/index.html" : user.role === "manager" ? "manager/index.html" : "customer/index.html";
    actions.innerHTML =
      '<a class="btn btn-light btn-small" href="' + dest + '">Dashboard</a>' +
      '<a class="btn btn-outline btn-small" href="#" id="publicLogout">Logout</a>';
    document.getElementById("publicLogout").onclick = (e) => {
      e.preventDefault();
      Auth.logout();
      location.reload();
    };
  }

  // Contact form: validate and save to the contacts table.
  const form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = (fd.get("name") || "").trim();
      const email = (fd.get("email") || "").trim();
      const message = (fd.get("message") || "").trim();
      const box = document.getElementById("contactMsg");
      if (!name || !email || !message) {
        box.innerHTML = '<div class="alert alert-error">Please fill in all fields.</div>';
        return;
      }
      DB.insertGlobal("contacts", { name, email, message });
      form.reset();
      box.innerHTML = '<div class="alert alert-success">Thanks! Your message was saved. We will reply soon.</div>';
    });
  }
})();