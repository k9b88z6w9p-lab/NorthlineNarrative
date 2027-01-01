/** Which subscribers need a reminder email today, and what it says. The Google script sends them. */
import type { Query } from "./store";

const TODAY = "(now() at time zone 'Africa/Johannesburg')::date";
// Days before the due date; negative means overdue. They bunch up as the date gets close.
const SEND_ON = [30, 14, 7, 5, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7];

export type Reminder = { userId: string; to: string; subject: string; body: string };

const when = (days: number) =>
  days === 0
    ? "due today"
    : days === 1
      ? "due tomorrow"
      : days > 0
        ? `due in ${days} days`
        : `${-days} ${days === -1 ? "day" : "days"} overdue`;

export async function dueReminders(q: Query): Promise<Reminder[]> {
  // Paying accounts (including the grace period) and the staff on a paid business account.
  const rows = await q(
    `with people as (
       select s.user_id, s.user_id as owner_id from subscriptions s
       where s.reminders and s.paid_until + 4 >= ${TODAY}
         and not exists (select 1 from team_members m
           join subscriptions o on o.user_id = m.owner_id and o.plan like 'business%'
           where m.member_id = s.user_id)
       union all
       select m.member_id, m.owner_id from team_members m
       join subscriptions s on s.user_id = m.owner_id and s.plan like 'business%'
       where s.paid_until + 4 >= ${TODAY}
     ),
     due_items as (
       select workspace_id, title, owner, due_date, false as owner_only,
         assignee_id, assignee_notified_at, null::text as to_email
       from obligations where done_at is null
       union all
       select workspace_id, case when detail = '' then title else title || ' (' || detail || ')' end,
         case when person = '' or kind = 'money' then 'Unassigned' else person end, due_date,
         kind in ('money', 'staffdoc'), null::uuid, null::timestamptz,
         case when kind = 'task' then person end
       from records where done_at is null
     )
     select u.id::text as user_id, u.email, p.user_id = p.owner_id as owns, o.title, o.owner,
       to_char(o.due_date, 'DD Mon YYYY') as due, o.due_date - ${TODAY} as days,
       coalesce(o.assignee_id = p.user_id and o.assignee_notified_at is null, false) as fresh,
       coalesce(x.to_id = p.user_id, false) as mine, x.to_id is null as unaddressed
     from people p
     join neon_auth."user" u on u.id = p.user_id
     join consents c on c.user_id = p.user_id and c.email_reminders
     join workspaces w on w.user_id = p.owner_id
     join due_items o on o.workspace_id = w.id
     -- Who it was sent to: the obligation's assignee, or the teammate named on a task.
     cross join lateral (
       select coalesce(o.assignee_id, (
         select t.id from neon_auth."user" t
         where lower(t.email) = lower(o.to_email)
           and (t.id = p.owner_id or exists (
             select 1 from team_members m where m.owner_id = p.owner_id and m.member_id = t.id))
         limit 1)) as to_id
     ) x
     where (not o.owner_only or p.user_id = p.owner_id)
       -- Staff get only what was sent to them. The owner also gets whatever was sent to
       -- nobody, and chases other people's work once it is overdue.
       and (x.to_id = p.user_id
         or (p.user_id = p.owner_id and (x.to_id is null or o.due_date < ${TODAY})))
       and not exists (select 1 from reminder_log l where l.user_id = p.user_id and l.sent_on = ${TODAY})
     order by u.email, o.due_date`
  );
  const byUser = new Map<string, typeof rows>();
  for (const row of rows) {
    if (!row.fresh && !SEND_ON.includes(Number(row.days))) continue;
    const id = String(row.user_id);
    byUser.set(id, [...(byUser.get(id) ?? []), row]);
  }
  return [...byUser].map(([userId, items]) => {
    // Due now and theirs to do (an account owner also does what was sent to nobody).
    const now = items.filter((i) => Number(i.days) <= 0 && (i.mine || (i.unaddressed && i.owns)));
    const later = items.filter((i) => !now.includes(i));
    const line = (i: (typeof items)[number]) =>
      `- ${i.fresh ? "Sent to you: " : ""}${i.title}: ${when(Number(i.days))} (${i.due}), owner: ${i.owner}`;
    const section = (heading: string, list: typeof items) =>
      list.length ? [heading, ...list.map(line), ""] : [];
    return {
      userId,
      to: String(items[0].email),
      subject: now.length
        ? `Your tasks today: ${now.length}`
        : items.some((i) => i.fresh)
          ? items.length === 1
            ? `${items[0].title} was sent to you`
            : "New work was sent to you"
          : items.length === 1
            ? `${items[0].title} is ${when(Number(items[0].days))}`
            : `${items.length} obligations need your attention`,
      body: [
        ...section("Your tasks today:", now),
        ...section(now.length ? "Also needs attention:" : "Here is what needs your attention:", later),
        "Mark items done at https://northline-narrative-online.onrender.com",
        "",
        "You asked for these emails. To stop them, untick reminders at",
        "https://northline-narrative-online.onrender.com/account or reply to this email.",
        "",
        "Northline Narrative",
      ].join("\n"),
    };
  });
}

export async function markSent(q: Query, userIds: string[]): Promise<void> {
  for (const id of userIds) {
    await q(`insert into reminder_log (user_id, sent_on) values ($1, ${TODAY}) on conflict do nothing`, [id]);
    await q(
      "update obligations set assignee_notified_at = now() where assignee_id = $1 and assignee_notified_at is null",
      [id]
    );
  }
}
