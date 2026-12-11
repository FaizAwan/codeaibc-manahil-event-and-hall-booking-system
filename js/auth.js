/*
  auth.js - sign up, login, logout, roles and subscription checks.
  Passwords are NEVER stored in plain text: we store a salted SHA-256 hash.
*/
(function (global) {
  const SESSION_KEY = "ebhs_session";
  const PLAN_PRICE = 6000; // PKR per month

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function randomSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPassword(password, salt) {
    return sha256(salt + ":" + password);
  }

  const Auth = {
    PLAN_PRICE,

    // Ensure the super admin has a usable hashed password (Admin@123).
    async ensureAdminPassword() {
      DB.seedIfEmpty();
      const users = DB.allGlobal("users");
      const sa = users.find((u) => u.role === "super_admin");
      if (sa && !sa.password_hash) {
        sa.salt = randomSalt();
        sa.password_hash = await hashPassword("Admin@123", sa.salt);
        DB.replace("users", users);
      }
    },

    getSession() {
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY));
      } catch (e) {
        return null;
      }
    },

    currentUser() {
      const s = this.getSession();
      if (!s) return null;
      return DB.allGlobal("users").find((u) => u.id === s.user_id) || null;
    },

    // Sign up a business (tenant) and its manager account.
    async signup({ business, name, email, password }) {
      if (!business || !name || !email || !password) throw new Error("All fields are required.");
      if (password.length < 8) throw new Error("Password must be at least 8 characters.");
      const exists = DB.allGlobal("users").some((u) => u.email.toLowerCase() === email.toLowerCase());
      if (exists) throw new Error("This email is already registered.");

      const tenant = DB.insertGlobal("tenants", {
        name: business,
        status: "trial",
        plan_id: 1,
        trial_ends_at: new Date(Date.now() + 7 * 86400000).toISOString(),
        expires_at: null,
      });

      const salt = randomSalt();
      const user = DB.insertGlobal("users", {
        name,
        email,
        role: "manager",
        tenant_id: tenant.id,
        salt,
        password_hash: await hashPassword(password, salt),
      });

      // Start with a 7-day trial. Subscription must be paid to continue after.
      this.setSession(user.id);
      return user;
    },

    async login(email, password) {
      await this.ensureAdminPassword();
      const user = DB.allGlobal("users").find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user || !user.password_hash) throw new Error("Wrong email or password.");
      const hash = await hashPassword(password, user.salt);
      if (hash !== user.password_hash) throw new Error("Wrong email or password.");
      this.setSession(user.id);
      return user;
    },

    setSession(userId) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user_id: userId, at: Date.now() }));
    },

    logout() {
      localStorage.removeItem(SESSION_KEY);
    },

    // Subscription status for a tenant: "active", "trial", "expired", or "unpaid".
    subscriptionStatus(tenantId) {
      const t = DB.allGlobal("tenants").find((x) => x.id === tenantId);
      if (!t) return "unpaid";
      const now = Date.now();
      if (t.status === "trial" && t.trial_ends_at && new Date(t.trial_ends_at).getTime() > now) return "trial";
      if (t.status === "active" && t.expires_at && new Date(t.expires_at).getTime() > now) return "active";
      if (t.status === "trial" || t.status === "active") return "expired";
      return "unpaid";
    },

    // Guard a page. Returns the user or redirects to the right place.
    requireRole(roles) {
      const user = this.currentUser();
      if (!user) {
        location.href = "login.html";
        return null;
      }
      if (!roles.includes(user.role)) {
        location.href = "login.html";
        return null;
      }
      if (user.role !== "super_admin") {
        const status = this.subscriptionStatus(user.tenant_id);
        if (status === "expired" || status === "unpaid") {
          location.href = "subscription.html";
          return null;
        }
      }
      return user;
    },
  };

  global.Auth = Auth;
  global.hashPassword = hashPassword;
})(window);