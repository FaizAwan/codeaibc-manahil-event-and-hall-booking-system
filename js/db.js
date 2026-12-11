/*
  db.js - a tiny "database" built on localStorage.
  Every table row has a tenant_id. Every read/write is filtered by tenant_id
  so one business can never see another business's data.
*/
(function (global) {
  const PREFIX = "ebhs_";

  function read(table) {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + table)) || [];
    } catch (e) {
      return [];
    }
  }

  function write(table, rows) {
    localStorage.setItem(PREFIX + table, JSON.stringify(rows));
  }

  function nextId(rows) {
    return rows.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
  }

  const DB = {
    // Read all rows of a table, optionally only for one tenant.
    all(table, tenantId) {
      const rows = read(table);
      if (tenantId === undefined) return rows;
      return rows.filter((r) => r.tenant_id === tenantId);
    },

    // Find one row by id, only if it belongs to the tenant.
    find(table, id, tenantId) {
      return this.all(table, tenantId).find((r) => r.id === Number(id)) || null;
    },

    // Insert a row. tenant_id is always set, never trusted from the form.
    insert(table, data, tenantId) {
      const rows = read(table);
      const row = Object.assign({}, data, {
        id: nextId(rows),
        tenant_id: tenantId,
        created_at: new Date().toISOString(),
      });
      rows.push(row);
      write(table, rows);
      return row;
    },

    // Update a row only if it belongs to the tenant.
    update(table, id, data, tenantId) {
      const rows = read(table);
      const idx = rows.findIndex((r) => r.id === Number(id) && r.tenant_id === tenantId);
      if (idx === -1) return null;
      rows[idx] = Object.assign({}, rows[idx], data, { tenant_id: tenantId });
      write(table, rows);
      return rows[idx];
    },

    // Delete a row only if it belongs to the tenant.
    remove(table, id, tenantId) {
      const rows = read(table);
      const keep = rows.filter((r) => !(r.id === Number(id) && r.tenant_id === tenantId));
      const removed = keep.length !== rows.length;
      write(table, keep);
      return removed;
    },

    // Replace an entire table (used by super admin for global tables).
    replace(table, rows) {
      write(table, rows);
    },

    // Global (not tenant-scoped) rows - used for tenants, plans, contacts.
    allGlobal(table) {
      return read(table);
    },
    insertGlobal(table, data) {
      const rows = read(table);
      const row = Object.assign({}, data, { id: nextId(rows), created_at: new Date().toISOString() });
      rows.push(row);
      write(table, rows);
      return row;
    },
    updateGlobal(table, id, data) {
      const rows = read(table);
      const idx = rows.findIndex((r) => r.id === Number(id));
      if (idx === -1) return null;
      rows[idx] = Object.assign({}, rows[idx], data);
      write(table, rows);
      return rows[idx];
    },
    removeGlobal(table, id) {
      const rows = read(table);
      write(table, rows.filter((r) => r.id !== Number(id)));
    },

    // Seed demo data the first time the app runs.
    seedIfEmpty() {
      if (localStorage.getItem(PREFIX + "seeded")) return;
      this.replace("plans", [
        { id: 1, name: "Standard Monthly", price: 6000, currency: "PKR", days: 30 },
      ]);
      this.replace("tenants", []);
      this.replace("users", []);
      this.replace("halls", []);
      this.replace("packages", []);
      this.replace("bookings", []);
      this.replace("payments", []);
      this.replace("contacts", []);
      this.replace("subscriptions", []);
      this.replace("subscription_payments", []);
      // Super admin account (created once, password: Admin@123).
      const sa = {
        id: 1,
        name: "Super Admin",
        email: "admin@ebhs.local",
        role: "super_admin",
        tenant_id: null,
        password_hash: null,
        salt: null,
      };
      global.Auth && (sa.password_hash = null);
      this.replace("users", [sa]);
      localStorage.setItem(PREFIX + "seeded", "1");
    },
  };

  global.DB = DB;
})(window);