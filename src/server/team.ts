/** Free trials, and staff sharing a business owner's list. */
import { isTeamPlan, PLANS, TRIAL_DAYS, type Plan } from "~/lib/plans";

import { paidUntil } from "./account";
import type { Query } from "./store";

const TODAY = "(now() at time zone 'Africa/Johannesburg')::date";

export async function paidPlan(q: Query, userId: string): Promise<Plan | null> {
  if (!(await paidUntil(q, userId))) return null;
  const [row] = await q("select plan from subscriptions where user_id = $1", [userId]);
  return row.plan as Plan;
}

/** The business owner whose list this person shares, if the owner is on the business plan. */
export async function teamOwner(
  q: Query,
  userId: string
): Promise<{ id: string; email: string } | null> {
  const [row] = await q(
    `select u.id::text as id, u.email from team_members m
     join subscriptions s on s.user_id = m.owner_id and s.plan like 'business%'
     join neon_auth."user" u on u.id = m.owner_id
     where m.member_id = $1`,
    [userId]
  );
  return row ? { id: String(row.id), email: String(row.email) } : null;
}

export async function trial(q: Query, userId: string): Promise<{ until: string; active: boolean } | null> {
  const [row] = await q(
    `select to_char(ends_on, 'YYYY-MM-DD') as until, ends_on >= ${TODAY} as active
     from trials where user_id = $1`,
    [userId]
  );
  return row ? { until: String(row.until), active: row.active === true } : null;
}

/** One per account, and only for people who have never subscribed or joined a team. */
export async function startTrial(q: Query, userId: string): Promise<void> {
  await q(
    `insert into trials (user_id, ends_on)
     select $1::uuid, ${TODAY} + $2::int
     where not exists (select 1 from subscriptions where user_id = $1::uuid)
       and not exists (select 1 from team_members where member_id = $1::uuid)
     on conflict do nothing`,
    [userId, TRIAL_DAYS - 1]
  );
}

export async function teamCode(q: Query, ownerId: string, renew = false): Promise<string> {
  const code = crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  await q(
    `insert into team_codes (owner_id, code) values ($1, $2)
     on conflict (owner_id) do ${renew ? "update set code = excluded.code" : "nothing"}`,
    [ownerId, code]
  );
  const [row] = await q("select code from team_codes where owner_id = $1", [ownerId]);
  return String(row.code);
}

export async function teamMembers(q: Query, ownerId: string): Promise<{ id: string; email: string }[]> {
  return (await q(
    `select m.member_id::text as id, u.email from team_members m
     join neon_auth."user" u on u.id = m.member_id
     where m.owner_id = $1 order by m.joined_at`,
    [ownerId]
  )) as { id: string; email: string }[];
}

/** Returns a message when the person cannot join, otherwise null. */
export async function joinTeam(q: Query, userId: string, code: string): Promise<string | null> {
  const [row] = await q("select owner_id::text as id from team_codes where code = $1", [
    code.trim().toUpperCase(),
  ]);
  if (!row) return "That code was not recognised.";
  const owner = String(row.id);
  if (owner === userId) return "That is your own team code.";
  const plan = await paidPlan(q, owner);
  if (!isTeamPlan(plan)) return "That business subscription is not active.";
  const { size } = PLANS[plan!];
  if ((await teamMembers(q, userId)).length) return "Remove your own staff before joining a team.";
  const others = (await teamMembers(q, owner)).filter((m) => m.id !== userId);
  if (others.length >= size - 1) return `That team already has ${size} people.`;
  await q(
    `insert into team_members (member_id, owner_id) values ($1, $2)
     on conflict (member_id) do update set owner_id = excluded.owner_id, joined_at = now()`,
    [userId, owner]
  );
  return null;
}

/** Used by an owner to remove someone, or by a member to leave. */
export async function removeMember(q: Query, ownerId: string, memberId: string): Promise<void> {
  await q("delete from team_members where owner_id = $1 and member_id = $2", [ownerId, memberId]);
  // Anything sent to them stays on the list, no longer addressed to anyone.
  await q(
    `update obligations set assignee_id = null, owner = 'Unassigned'
     where assignee_id = $2 and workspace_id in (select id from workspaces where user_id = $1)`,
    [ownerId, memberId]
  );
}
