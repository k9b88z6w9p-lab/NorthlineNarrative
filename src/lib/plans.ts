export const PLANS = {
  personal: { name: "Personal", price: "R1500", amount: "1500.00" },
  business: { name: "Business", price: "R3000", amount: "3000.00" },
} as const;
export type Plan = keyof typeof PLANS;

/** People on one business account, the owner included. */
export const TEAM_SIZE = 1000;
export const TRIAL_DAYS = 4;

// Yoco's reusable Payment Page. It does not renew by itself; payments are activated by hand.
export const payUrl = (plan: Plan) =>
  `https://pay.yoco.com/northline-narrative-online?amount=${PLANS[plan].amount}`;
