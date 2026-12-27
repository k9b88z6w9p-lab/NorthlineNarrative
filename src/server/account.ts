/** Database side of accounts. Sign-in records live in Neon Auth's neon_auth schema. */
import { openWorkspace, type Query } from "./store";

export type User = { id: string; email: string };

export async function userFromToken(q: Query, token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const [row] = await q(
    `select u.id::text as id, u.email from neon_auth.session s
     join neon_auth."user" u on u.id = s."userId"
     where s.token = $1 and s."expiresAt" > now() and not coalesce(u.banned, false)`,
    [token]
  );
  return row ? { id: String(row.id), email: String(row.email) } : null;
}

export async function endSession(q: Query, token: string): Promise<void> {
  await q("delete from neon_auth.session where token = $1", [token]);
}

// Paid to the end of a month, payment due on the 1st, then 3 more days: access ends after the 4th.
const GRACE_DAYS = 4;

/** The last day the account has paid for, or null once that and the grace period have passed. */
export async function paidUntil(q: Query, userId: string): Promise<string | null> {
  const [row] = await q(
    `select to_char(paid_until, 'YYYY-MM-DD') as until from subscriptions
     where user_id = $1
       and paid_until + $2::int >= (now() at time zone 'Africa/Johannesburg')::date`,
    [userId, GRACE_DAYS]
  );
  return row ? String(row.until) : null;
}

/** The account's own list. The first time, it takes over the list this browser already made. */
export async function accountWorkspace(
  q: Query,
  userId: string,
  browserId: string | undefined
): Promise<string> {
  const own = () => q("select id::text as id from workspaces where user_id = $1", [userId]);
  const [existing] = await own();
  if (existing) return String(existing.id);
  const id = await openWorkspace(q, browserId);
  await q("update workspaces set user_id = $1 where id = $2 and user_id is null", [userId, id]);
  const [claimed] = await own();
  return String(claimed.id);
}

export const TERMS_VERSION = "2026-12-27";

export async function wantsReminders(q: Query, userId: string): Promise<boolean> {
  const [row] = await q("select email_reminders from consents where user_id = $1", [userId]);
  return row?.email_reminders === true;
}

export async function recordTerms(q: Query, userId: string, reminders: boolean): Promise<void> {
  await q(
    `insert into consents (user_id, terms_version, terms_accepted_at, email_reminders)
     values ($1, $2, now(), $3)
     on conflict (user_id) do update set terms_version = excluded.terms_version,
       terms_accepted_at = now(), email_reminders = excluded.email_reminders, updated_at = now()`,
    [userId, TERMS_VERSION, reminders]
  );
}

export async function setReminderConsent(q: Query, userId: string, on: boolean): Promise<void> {
  await q(
    `insert into consents (user_id, email_reminders) values ($1, $2)
     on conflict (user_id) do update set email_reminders = excluded.email_reminders, updated_at = now()`,
    [userId, on]
  );
}
