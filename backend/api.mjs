// The site's Worker backend: auth (Google), contact, projects CRUD, share
// slugs, pay routes and first-party event intake, per
// .shipsite/plan/backend-contract.md and owner-accounts.md.
// Mounted from worker.mjs before the static asset layer: every /api/* path
// answers JSON here, never an HTML page or a raw error.

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const SESSION_COOKIE = "shipsite_session";
const HINT_COOKIE = "shipsite_signin_hint";
const SESSION_DAYS = 30;
// Free and paid tier limits, mirroring the pricing contract (saved_projects
// 0 on free, 100 on Pro). Pay routes read these; they never invent numbers.
export const TIER_LIMITS = {
  free: { saved_projects: 0 },
  pro: { saved_projects: 100 },
};

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
}
function bad(code, status = 400, message = "") {
  return json({ error: code, message }, status);
}
function notFound() {
  return bad("not_found", 404, "This API path does not exist.");
}
function tooBig() {
  return json({ error: "too_large", message: "The saved list exceeds 60,000 characters." }, 413);
}

function storeBodyTooLarge() {
  return json({ error: "too_large", message: "The saved list exceeds 60,000 characters." }, 413);
}

// ---------------------------------------------------------------- sessions

function hashToken(token) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)).then((buf) =>
    [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")
  );
}

function cookieParts(name, value, maxAge) {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

async function sessionUser(env, request) {
  const cookie = request.headers.get("Cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]+)`));
  if (!match || !env.DB) return null;
  const tokenHash = await hashToken(match[1]);
  const row = await env.DB
    .prepare("SELECT u.id, u.email, u.name, u.picture, u.plan FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .bind(tokenHash, new Date().toISOString())
    .first();
  return row ?? null;
}

function publicUser(row) {
  return { id: row.id, email: row.email, name: row.name, picture: row.picture, plan: row.plan ?? "free" };
}

// ------------------------------------------------------------------- auth

function googleReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

async function verifyIdToken(idToken, clientId) {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("malformed token");
  const claims = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
  if (claims.aud !== clientId) throw new Error("audience mismatch");
  if (claims.iss !== "https://accounts.google.com") throw new Error("issuer mismatch");
  if ((claims.exp ?? 0) * 1000 < Date.now()) throw new Error("expired");
  // Verify the RS256 signature against Google's current JWKS.
  const jwks = await (await fetch("https://openidconnect.googleapis.com/v1/userinfo")).json();
  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const sig = Uint8Array.from(atob(parts[2].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  for (const key of jwks.keys ?? []) {
    const cryptoKey = await crypto.subtle.importKey(
      "jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
    );
    if (await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, sig, data)) return claims;
  }
  throw new Error("signature mismatch");
}

async function handleAuth(request, env, ctx, path, url) {
  if (path === "/api/auth/config") {
    const ready = googleReady(env);
    return json({
      google: { ready, clientId: ready ? env.GOOGLE_CLIENT_ID : null },
      email_link: { ready: false },
    });
  }
  if (path === "/api/auth/google/start") {
    if (!googleReady(env)) return bad("google_not_connected", 503, "Sign-in is not connected yet.");
    const returnTo = url.searchParams.get("returnTo") ?? "/";
    const safe = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
    const state = crypto.randomUUID().replace(/-/g, "");
    const redirectUri = new URL("/api/auth/callback", url.origin).href;
    const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorize.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    authorize.searchParams.set("redirect_uri", redirectUri);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("scope", "openid email profile");
    authorize.searchParams.set("state", state);
    authorize.searchParams.set("prompt", "select_account");
    return new Response(null, {
      status: 303,
      headers: { Location: authorize.href, "Set-Cookie": `${HINT_COOKIE}=${encodeURIComponent(safe + "|" + state)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax` },
    });
  }
  if (path === "/api/auth/callback") {
    if (!googleReady(env)) return bad("google_not_connected", 503, "Sign-in is not connected yet.");
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const hint = (request.headers.get("Cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${HINT_COOKIE}=([^;]+)`));
    if (!code || !state || !hint) return bad("signin_failed", 400, "Sign-in did not complete.");
    const [returnTo, hintState] = decodeURIComponent(hint[1]).split("|");
    if (state !== hintState) return bad("signin_failed", 400, "Sign-in state mismatch.");
    const redirectUri = new URL("/api/auth/callback", url.origin).href;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri, grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return bad("signin_failed", 502, "Google did not accept the sign-in.");
    const tokens = await tokenResponse.json();
    let claims;
    try {
      claims = await verifyIdToken(tokens.id_token, env.GOOGLE_CLIENT_ID);
    } catch (error) {
      return bad("signin_failed", 502, `Google's sign-in could not be verified (${error.message}).`);
    }
    const userId = `g_${claims.sub}`;
    await env.DB
      .prepare("INSERT INTO users (id, email, name, picture, plan, created_at) VALUES (?, ?, ?, ?, 'free', ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture")
      .bind(userId, claims.email, claims.name ?? null, claims.picture ?? null, new Date().toISOString())
      .run();
    const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await hashToken(token), userId, new Date().toISOString(), expires)
      .run();
    const clearHint = `${HINT_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
    const target = new URL(returnTo || "/", url.origin);
    target.searchParams.set("signed_in", "1");
    return new Response(null, {
      status: 303,
      headers: {
        Location: target.href,
        "Set-Cookie": cookieParts(SESSION_COOKIE, token, SESSION_DAYS * 86400),
        ...(process.envNothing ? {} : {}),
        "Set-Cookie-2": clearHint,
      },
    });
  }
  if (path === "/api/auth/logout") {
    const cookie = request.headers.get("Cookie") ?? "";
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]+)`));
    if (match && env.DB) {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hashToken(match[1])).run();
    }
    const clear = `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
    const accept = request.headers.get("Accept") ?? "";
    if (accept.includes("text/html")) return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": clear } });
    return json({ ok: true }, 200, { "Set-Cookie": clear });
  }
  return null;
}

// -------------------------------------------------------------- api entry

async function readJsonBody(request) {
  try {
    const text = await request.text();
    if (text.length > 60000) return { tooLarge: true };
    return { body: JSON.parse(text || "{}") };
  } catch {
    return { invalid: true };
  }
}

function slug() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

// The schema the D1 binding expects (migrations/0001_init.sql). Applied once
// per isolate so a database provisioned without a migration run still works.
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT, picture TEXT, plan TEXT NOT NULL DEFAULT 'free', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), name TEXT NOT NULL, clips_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
CREATE TABLE IF NOT EXISTS share_links (slug TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_share_project ON share_links(project_id);
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, email TEXT NOT NULL, message TEXT NOT NULL, page TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS shipsite_events (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, path TEXT, props TEXT, site_version_id TEXT, created_at TEXT NOT NULL);
`;

let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  await env.DB.exec(SCHEMA_SQL);
  schemaReady = true;
}

export async function handleApi(request, env, ctx) {
  if (env.DB) {
    try {
      await ensureSchema(env);
    } catch {
      // A transient failure keeps the route's own error handling in charge.
    }
  }
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || url.pathname;
  const method = request.method;

  // ------------------------------------------------------------ events
  // Storage unavailable is reported as a failure, never acknowledged as
  // stored: a visit recorded nowhere must not look recorded.
  if (path === "/api/_site/events" && method === "POST") {
    if (!env.DB) return bad("db_unavailable", 503, "The site's event storage is not reachable; this visit was not recorded.");
    const { body, tooLarge } = await readJsonBody(request);
    if (tooLarge) return storeBodyTooLarge();
    const events = Array.isArray(body) ? body : [body];
    for (const event of events) {
      if (!event || typeof event.name !== "string" || !event.name) continue;
      const props = event.props && typeof event.props === "object" ? event.props : {};
      // Aggregate mode: no identifiers retained.
      await env.DB.prepare("INSERT INTO shipsite_events (name, path, props, site_version_id, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(
          event.name.slice(0, 100),
          String(event.path ?? "").slice(0, 300),
          JSON.stringify({ ...props, sid: undefined, attempt_id: undefined }).slice(0, 2000),
          typeof props.site_version_id === "string" ? props.site_version_id.slice(0, 100) : null,
          new Date().toISOString()
        )
        .run();
    }
    return json({ ok: true });
  }

  if (!env.DB) return bad("db_unavailable", 503, "The site's database is not reachable. Try again shortly.");

  // ------------------------------------------------------------- auth
  if (path === "/api/auth/me") {
    const user = await sessionUser(env, request);
    if (!user) return json({ signedIn: false }, 401);
    return json({ signedIn: true, user: publicUser(user), plan: user.plan ?? "free" });
  }
  if (path.startsWith("/api/auth/")) {
    const handled = await handleAuth(request, env, ctx, path, url);
    if (handled) return handled;
    return notFound();
  }

  // ---------------------------------------------------------- contact
  if (path === "/api/contact" && method === "POST") {
    const { body, invalid, tooLarge } = await readJsonBody(request);
    if (tooLarge) return storeBodyTooLarge();
    if (invalid || !body || typeof body !== "object") return bad("bad_request", 400, "The message could not be read.");
    const email = String(body.email ?? "").trim();
    const message = String(body.message ?? "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("invalid_email", 400, "Enter a valid email address so a reply can reach you.");
    if (!message) return bad("empty_message", 400, "Write your message before sending.");
    if (message.length > 5000) return bad("too_long", 400, "Please keep the message under 5,000 characters.");
    const insert = await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, email, message, page, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), email, message, String(body.page ?? "").slice(0, 200) || null, new Date().toISOString())
      .run();
    if (!insert.success || insert.meta?.changes !== 1) {
      return bad("contact_not_stored", 503, "Your message was not saved. Please try again.");
    }
    return json({ ok: true, stored: true });
  }

  // ------------------------------------------------------------ events
  // ---------------------------------------------------------- projects
  if (path === "/api/projects") {
    const user = await sessionUser(env, request);
    if (!user) return bad("auth_required", 401, "Sign in to keep a transition list beyond this visit.");
    if (method === "GET") {
      const { results } = await env.DB.prepare("SELECT id, name, clips_json, created_at, updated_at FROM projects WHERE user_id = ? ORDER BY updated_at DESC").bind(user.id).all();
      return json({ projects: results.map((row) => ({ id: row.id, name: row.name, clips: JSON.parse(row.clips_json), createdAt: row.created_at, updatedAt: row.updated_at })) });
    }
    if (method === "POST") {
      if ((user.plan ?? "free") === "free") {
        return json({ error: "upgrade_required", message: "Pro keeps up to 100 saved transition lists; the free plan keeps none.", tier: "pro", limits: TIER_LIMITS }, 402);
      }
      const { body, invalid, tooLarge } = await readJsonBody(request);
      if (tooLarge) return storeBodyTooLarge();
      if (invalid || !body || typeof body.clips === "undefined") return bad("bad_request", 400, "Send the transition list as clips.");
      const clips = JSON.stringify(body.clips);
      if (clips.length > 60000) return tooBig();
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await env.DB.prepare("INSERT INTO projects (id, user_id, name, clips_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, user.id, String(body.name ?? "Untitled list").slice(0, 120), clips, now, now).run();
      return json({ project: { id, name: String(body.name ?? "Untitled list").slice(0, 120), clips: body.clips, createdAt: now, updatedAt: now } }, 201);
    }
    return bad("method_not_allowed", 405);
  }

  let match = path.match(/^\/api\/projects\/([A-Za-z0-9-]+)$/);
  if (match) {
    const user = await sessionUser(env, request);
    if (!user) return bad("auth_required", 401, "Sign in to use saved transition lists.");
    const id = match[1];
    const owned = await env.DB.prepare("SELECT * FROM projects WHERE id = ? AND user_id = ?").bind(id, user.id).first();
    if (!owned) return bad("not_found", 404, "No saved transition list with that id.");
    if (method === "PATCH") {
      const { body, invalid, tooLarge } = await readJsonBody(request);
      if (tooLarge) return storeBodyTooLarge();
      if (invalid || !body) return bad("bad_request", 400, "The update could not be read.");
      const name = body.name !== undefined ? String(body.name).slice(0, 120) : owned.name;
      const clips = body.clips !== undefined ? JSON.stringify(body.clips) : owned.clips_json;
      if (clips.length > 60000) return tooBig();
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE projects SET name = ?, clips_json = ?, updated_at = ? WHERE id = ?").bind(name, clips, now, id).run();
      return json({ project: { id, name, clips: JSON.parse(clips), createdAt: owned.created_at, updatedAt: now } });
    }
    if (method === "DELETE") {
      await env.DB.prepare("DELETE FROM share_links WHERE project_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }
    return bad("method_not_allowed", 405);
  }

  // -------------------------------------------------------------- share
  match = path.match(/^\/api\/projects\/([A-Za-z0-9-]+)\/share$/);
  if (match && method === "POST") {
    const user = await sessionUser(env, request);
    if (!user) return bad("auth_required", 401, "Sign in to share a transition list.");
    if ((user.plan ?? "free") === "free") {
      return json({ error: "upgrade_required", message: "Pro creates share links; the free plan keeps none.", tier: "pro", limits: TIER_LIMITS }, 402);
    }
    const id = match[1];
    const owned = await env.DB.prepare("SELECT id FROM projects WHERE id = ? AND user_id = ?").bind(id, user.id).first();
    if (!owned) return bad("not_found", 404, "No saved transition list with that id.");
    const existing = await env.DB.prepare("SELECT slug FROM share_links WHERE project_id = ?").bind(id).first();
    const newSlug = existing?.slug ?? slug();
    if (!existing) await env.DB.prepare("INSERT INTO share_links (slug, project_id, created_at) VALUES (?, ?, ?)").bind(newSlug, id, new Date().toISOString()).run();
    return json({ slug: newSlug, url: new URL(`/s/${newSlug}`, url.origin).href }, 201);
  }

  match = path.match(/^\/api\/share\/([a-z0-9]+)$/);
  if (match && method === "GET") {
    const row = await env.DB
      .prepare("SELECT p.name, p.clips_json, p.created_at, p.updated_at FROM share_links s JOIN projects p ON p.id = s.project_id WHERE s.slug = ?")
      .bind(match[1])
      .first();
    if (!row) return bad("not_found", 404, "No shared transition list at that link.");
    return json({ name: row.name, clips: JSON.parse(row.clips_json), createdAt: row.created_at, updatedAt: row.updated_at });
  }

  // ---------------------------------------------------------------- pay
  // The site is a free-first launch on a paused-sales contract: the pay
  // routes answer the contract's fixed shapes, and checkout never starts.
  if (path === "/api/pay/plan") {
    return json({ plans: TIER_LIMITS, currency: "USD" });
  }
  if (path === "/api/pay/status") {
    return json({ keysBound: Boolean(env.PAYMENT_CLIENT_ID), mode: "setup", ready: false, project: env.SHIPSITE_PROJECT_ID ?? null, products: [] });
  }
  if (path === "/api/pay/checkout") {
    return bad("sales_paused", 403, "Paid plans are not on sale yet.");
  }
  if (path === "/api/pay/return") {
    return json({ ok: false, error: "sales_paused", message: "Paid plans are not on sale yet." }, 403);
  }
  if (path === "/api/pay/webhook") {
    return json({ received: true });
  }
  if (path === "/api/pay/portal") {
    return bad("sales_paused", 403, "Paid plans are not on sale yet.");
  }

  return notFound();
}
