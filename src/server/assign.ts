/** A business owner sending obligations to staff. */
import type { Query } from "./store";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Sends one of the owner's open items to someone on their team, or takes it back with null. */
export async function sendTo(
  q: Query,
  ownerId: string,
  ws: string,
  itemId: string,
  memberId: string | null
): Promise<void> {
  if (!UUID.test(itemId)) throw new Error("Unknown item.");
  let name = "Unassigned";
  if (memberId) {
    if (!UUID.test(memberId)) throw new Error("Unknown person.");
    // The person must be on this owner's team, and the owner on the business plan.
    const [member] = await q(
      `select u.email from team_members m
       join subscriptions s on s.user_id = m.owner_id and s.plan like 'business%'
       join neon_auth."user" u on u.id = m.member_id
       where m.owner_id = $1 and m.member_id = $2`,
      [ownerId, memberId]
    );
    if (!member) throw new Error("That person is not on your team.");
    name = String(member.email).split("@")[0].slice(0, 60);
  }
  await q(
    `update obligations set assignee_id = $3, owner = $4, assignee_notified_at = null,
       acknowledged_at = null
     where id = $1 and workspace_id = $2 and done_at is null`,
    [itemId, ws, memberId, name]
  );
}
