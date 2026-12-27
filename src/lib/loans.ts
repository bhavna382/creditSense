import type { LoanIconName } from "@/components/loan-icon";

type LoanType = { name: string; icon: LoanIconName; what: string; security: string; good: string[]; careful: string[] };

/** General types only. We don't suggest lenders or show rates. Easiest to start with come first. Facts: R28 to R31, R33 to R36. */
export const LOAN_TYPES: LoanType[] = [
  {
    name: "Fixed deposit loan",
    icon: "safe",
    what: "Borrow money without breaking your deposit",
    security: "Your fixed deposit",
    good: [
      "You can usually borrow most of your deposit's value, and the deposit stays open",
      "The interest is often only a little more than what your deposit earns, so it can cost less than a personal loan",
    ],
    careful: [
      "You can't borrow more than your deposit is worth, so it suits smaller needs",
      "If you don't repay, the bank takes what you owe from your deposit",
    ],
  },
  {
    name: "Mutual fund loan",
    icon: "growth",
    what: "Borrow money without selling your funds",
    security: "Your mutual funds",
    good: [
      "Your money stays invested, so you still gain if your funds go up",
      "Some banks charge interest only on the amount you use, not on the full amount they approve",
    ],
    careful: [
      "You can borrow only part of what your funds are worth, because their value changes",
      "If your funds lose value, the lender may ask you to add money or repay some of the loan. If you can't, it can sell your funds",
    ],
  },
  {
    name: "Gold loan",
    icon: "gold",
    what: "Give your gold, get money, and take it back when you repay",
    security: "Your gold jewellery or coins",
    good: [
      "For a loan of up to ₹2.5 lakh, you can get up to ₹85 for every ₹100 your gold is worth",
      "After you repay in full, you must get your gold back within 7 working days. If the lender is late, it owes you ₹5,000 a day",
    ],
    careful: [
      "Only the gold is valued. Stones and other parts of the jewellery don't count",
      "If you don't repay, the lender can auction your gold after giving you notice",
    ],
  },
  {
    name: "Personal loan",
    icon: "person",
    what: "Borrow money based on your income and credit history",
    security: "Usually nothing",
    good: [
      "You don't have to pledge anything you own, so no deposit or gold is at risk",
      "If you have no credit history, RBI says a bank shouldn't refuse you only for that reason. It can still look at your income",
    ],
    careful: [
      "It often costs more than the other loans, because the lender has nothing to fall back on",
      "If you miss an EMI, you may pay a late charge and your credit score can drop",
    ],
  },
];

/** R26 */
export const KEY_FACTS_URL = "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0";
