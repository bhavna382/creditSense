export const DEMO_USERS = [
  { id: "rahul", name: "Rahul", summary: "Good score, with a home loan and two cards" },
  { id: "ananya", name: "Ananya", summary: "Lower score, with a missed payment and high card use" },
  { id: "kabir", name: "Kabir", summary: "Never had a loan or credit card" },
] as const;

export type DemoUserId = (typeof DEMO_USERS)[number]["id"];
export const isDemoUser = (id: unknown): id is DemoUserId => DEMO_USERS.some((user) => user.id === id);
