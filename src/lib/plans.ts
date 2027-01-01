/** `size` counts the people on one account, the owner included. */
export const PLANS = {
  personal: { name: "Personal", price: "R1500", amount: "1500.00", size: 1 },
  business: { name: "Business 250", price: "R4000", amount: "4000.00", size: 250 },
  business500: { name: "Business 500", price: "R7000", amount: "7000.00", size: 500 },
  business1000: { name: "Business 1000", price: "R10 000", amount: "10000.00", size: 1000 },
} as const;
export type Plan = keyof typeof PLANS;
export const PLAN_IDS = Object.keys(PLANS) as Plan[];
export const TEAM_PLANS = PLAN_IDS.filter((p) => PLANS[p].size > 1);
export const isTeamPlan = (plan: Plan | null | undefined) => Boolean(plan && PLANS[plan].size > 1);

export const TRIAL_DAYS = 4;

// Yoco's reusable Payment Page. It does not renew by itself; payments are activated by hand.
export const payUrl = (plan: Plan) =>
  `https://pay.yoco.com/northline-narrative-online?amount=${PLANS[plan].amount}`;
