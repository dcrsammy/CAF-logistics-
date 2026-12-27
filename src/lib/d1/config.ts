// @ts-nocheck
// Who may read and change what in the Dinma Logistics database. These rules replace the
// Supabase row level security policies, and the rpc functions replace the SQL functions.
import { createEngine, DbError } from "./engine";
import { schema } from "./schema";

const mine = (ctx, sql: string) => (ctx.user ? [sql, ctx.user.id] : false);
const visibleShipment = (ctx) => mine(ctx, "shipment_id IN (SELECT id FROM shipments WHERE customer_id = ?)");

export const config = {
  schema,
  cookie: "dinma_session",

  // Admins are profiles with role 'admin'. The first one: set ADMIN_EMAIL in Cloudflare and
  // sign up with that email. Staff are promoted the same way as before (see README).
  async isAdmin(ctx) {
    const p = await ctx.db.prepare("SELECT role FROM profiles WHERE id = ?").bind(ctx.user.id).first();
    return p?.role === "admin";
  },

  // New account: create the profile.
  async onSignup(ctx, user, meta) {
    const email = user.email.toLowerCase();
    const admin = ctx.env.ADMIN_EMAIL && email === String(ctx.env.ADMIN_EMAIL).toLowerCase();
    await ctx.db.prepare("INSERT OR IGNORE INTO profiles (id, email, full_name, role) VALUES (?, ?, ?, ?)").bind(user.id, email, meta.full_name ? String(meta.full_name).slice(0, 100) : null, admin ? "admin" : "customer").run();
  },
  // Once the email is confirmed (or at sign-up while email isn't set up): link shipments
  // that were created for that email earlier.
  async onConfirm(ctx, user) {
    await ctx.db.prepare("UPDATE shipments SET customer_id = ? WHERE customer_email = ? COLLATE NOCASE AND customer_id IS NULL").bind(user.id, user.email.toLowerCase()).run();
  },
  confirmRedirect: "/dashboard",

  rules: {
    profiles: { read: (ctx) => mine(ctx, "id = ?") },
    shipments: {
      read: (ctx) => mine(ctx, "customer_id = ?"),
      touch: ["updated_at"],
      // DNM-1001, DNM-1002, ... (the old Postgres sequence)
      async beforeInsert(ctx, row) {
        if (!row.tracking_no) {
          const r = await ctx.db.prepare("UPDATE seq SET v = v + 1 WHERE name = 'shipment' RETURNING v").first();
          row.tracking_no = `DNM-${r.v}`;
        }
      },
    },
    shipment_events: { read: visibleShipment },
    shipment_photos: { read: visibleShipment },
    quote_requests: { insert: () => true },
    incoming_parcels: {
      read: (ctx) => mine(ctx, "customer_id = ?"),
      delete: (ctx) => (ctx.user ? ["customer_id = ? AND status = 'expected'", ctx.user.id] : false),
      relations: { profiles: { table: "profiles", local: "customer_id", foreign: "id" } },
    },
  },

  rpc: {
    // A customer adds a China tracking number. An unclaimed parcel the warehouse already
    // received is attached to them; a number can never belong to two customers.
    async register_parcel(ctx, { p_vendor, p_description, p_tracking }) {
      if (!ctx.user) throw new DbError("not_authenticated", "P0001");
      const t = String(p_tracking || "").trim();
      const desc = String(p_description || "").trim();
      const vendor = String(p_vendor || "").trim() || null;
      if (t.length < 5 || t.length > 60) throw new DbError("invalid_tracking", "P0001");
      if (!desc || desc.length > 300) throw new DbError("invalid_description", "P0001");
      const existing = await ctx.db.prepare("SELECT id, customer_id FROM incoming_parcels WHERE china_tracking_no = ? COLLATE NOCASE LIMIT 1").bind(t).first();
      if (existing) {
        if (existing.customer_id === ctx.user.id) throw new DbError("already_registered", "P0001");
        if (existing.customer_id) throw new DbError("tracking_in_use", "P0001");
        const r = await ctx.db.prepare("UPDATE incoming_parcels SET customer_id = ?, vendor = ?, description = ? WHERE id = ? AND customer_id IS NULL RETURNING id").bind(ctx.user.id, vendor, desc, existing.id).first();
        if (!r) throw new DbError("tracking_in_use", "P0001");
        return r.id;
      }
      const id = crypto.randomUUID();
      await ctx.db.prepare("INSERT INTO incoming_parcels (id, customer_id, vendor, description, china_tracking_no) VALUES (?, ?, ?, ?, ?)").bind(id, ctx.user.id, vendor, desc, t).run();
      return id;
    },

    // Public tracking: status, mode and timeline only (no customer, goods, notes or photos).
    async track_shipment(ctx, { p_tracking }) {
      const s = await ctx.db.prepare("SELECT id, tracking_no, mode, status, updated_at FROM shipments WHERE tracking_no = ? COLLATE NOCASE LIMIT 1").bind(String(p_tracking || "").trim()).first();
      if (!s) return null;
      const { results } = await ctx.db.prepare("SELECT status, created_at AS at FROM shipment_events WHERE shipment_id = ? ORDER BY created_at").bind(s.id).all();
      return { tracking_no: s.tracking_no, mode: s.mode, status: s.status, updated_at: s.updated_at, events: results };
    },
  },

  storage: {
    // Private: files are <shipment_id>/<file>; customers see photos of their own shipments.
    "shipment-photos": {
      public: false,
      maxBytes: 5 * 1024 * 1024,
      async read(ctx, path) {
        if (!ctx.user) return false;
        const s = await ctx.db.prepare("SELECT 1 FROM shipments WHERE id = ? AND customer_id = ?").bind(path.split("/")[0], ctx.user.id).first();
        return !!s;
      },
    },
  },
};

export const engine = createEngine(config);
