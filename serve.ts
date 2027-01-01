// Production server for the built site. The TanStack Start build emits a portable
// fetch handler (dist/server/server.js) plus static client assets (dist/client);
// this wraps them in a Bun server on port 3000 — static files first, SSR for the
// rest. Run `bun run build` before starting. Restart it with `bun run publish`.
//
// Starting a new instance supersedes the old one: it frees the port first, so
// publish never collides with an already-running server. Every server on a box
// runs as the same user (root, or the one unprivileged user of an untrusted
// box), so the takeover needs no sudo, and an untrusted box has none.
import { timingSafeEqual } from "node:crypto";

import handler from "./dist/server/server.js";
import { database } from "./src/server/db";
import { dueReminders, markSent } from "./src/server/reminders";

// Pinned, NOT read from the environment. The published preview URL
// (<label>.<PUBLIC_SITE_DOMAIN>) is reverse-proxied to 0.0.0.0:3000 inside the
// sandbox, so the default site MUST bind there. Bun auto-loads .env files, so
// honouring process.env.PORT/HOST would let a stray env var or a .env in the site
// dir silently move the site off :3000 (or onto loopback) and break the public URL.
const PORT = 3000;
const HOST = "0.0.0.0";
/**
 * Seconds a connection may go without bytes in either direction before Bun closes
 * it. Bun's default is 10, and it counts a request whose handler is still running
 * but has written nothing yet — so a server function waiting on an AI provider for
 * 12s dies mid-flight and the platform gateway hands the visitor an empty 502.
 * 255 is the maximum Bun accepts; handlers that regularly run long should still
 * write bytes early (stream) or split into start-then-poll.
 */
const IDLE_TIMEOUT = 255;
const CLIENT_DIR = `${import.meta.dir}/dist/client`;

// Sent with every reply. Scripts and styles may only come from this site.
const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; " +
    "base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

const secured = (reply: Response): Response => {
  const headers = new Headers(reply.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return new Response(reply.body, { status: reply.status, statusText: reply.statusText, headers });
};

// Free PORT; the loop waits for the socket to actually release before we bind.
const freePort =
  `for _ in $(seq 1 25); do ` +
  `pids=$(lsof -t -iTCP:${String(PORT)} -sTCP:LISTEN 2>/dev/null || true); ` +
  `if [ -z "$pids" ]; then exit 0; fi; ` +
  `kill $pids 2>/dev/null || true; sleep 0.2; ` +
  `done`;

// Free the port, then bind. Bun.serve throws EADDRINUSE synchronously when another
// publish grabbed the port in the gap between freeing and binding.
// Called by the Google script in scripts/gmail-reminders.gs.
const reminders = async (req: Request): Promise<Response> => {
  const key = process.env.REMINDER_KEY;
  const given = Buffer.from(req.headers.get("x-reminder-key") ?? "");
  const expected = Buffer.from(key ?? "");
  if (req.method !== "POST" || !key || given.length !== expected.length || !timingSafeEqual(given, expected))
    return new Response("Not found", { status: 404 });
  try {
    const q = await database();
    const { sent } = (await req.json().catch(() => ({}))) as { sent?: string[] };
    // Emails are on hold unless the site says they are on.
    if (process.env.EMAIL_REMINDERS !== "on") return Response.json({ emails: [] });
    if (sent) await markSent(q, sent);
    return Response.json({ emails: sent ? [] : await dueReminders(q) });
  } catch (error) {
    console.error("[reminders]", error);
    return new Response("Reminder check failed", { status: 500 });
  }
};

const route = async (req: Request): Promise<Response> => {
  const { pathname } = new URL(req.url);
  if (pathname === "/cron/reminders") return reminders(req);
  if (pathname !== "/") {
    const file = Bun.file(CLIENT_DIR + pathname);
    if (await file.exists()) return new Response(file);
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the built server entry default-exports a Bun fetch handler, and the dist import is untyped.
  return (handler as { fetch: (r: Request) => Response | Promise<Response> }).fetch(req);
};

const takeOverPort = async (): Promise<void> => {
  await Bun.$`sh -c ${freePort}`.quiet().nothrow();
  Bun.serve({
    port: PORT,
    hostname: HOST,
    idleTimeout: IDLE_TIMEOUT,
    // Errors are logged, never shown with their details.
    development: false,
    error(error) {
      console.error(error);
      return secured(new Response("Something went wrong.", { status: 500 }));
    },
    async fetch(req) {
      return secured(await route(req));
    },
  });
};

const MAX_BIND_ATTEMPTS = 10;
const BIND_RETRY_MS = 200;

// Re-free and retry a raced bind (last publish wins); without this a raced publish
// would die while the shell already reported success.
const bindRetryingRace = async (): Promise<void> => {
  for (let attempt = 1; attempt < MAX_BIND_ATTEMPTS; attempt++) {
    try {
      return await takeOverPort();
    } catch {
      await Bun.sleep(BIND_RETRY_MS);
    }
  }
  // The last attempt is not retried, so whatever it throws is the process's.
  await takeOverPort();
};

await bindRetryingRace();

// The free host puts a site to sleep after 15 quiet minutes, and the next visitor waits about a
// minute. Calling our own public address every 10 minutes counts as a visit.
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL;
if (PUBLIC_URL)
  setInterval(() => void fetch(`${PUBLIC_URL}/favicon.png`).catch(() => {}), 10 * 60 * 1000);

console.log(`team-site serving on http://${HOST}:${String(PORT)}`);
