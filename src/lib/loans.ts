type LoanType = { name: string; security: string; what: string; choose: string; careful: string };

/** General types only. We don't suggest lenders or show rates. Easiest to start with come first. Facts: R28 to R31. */
export const LOAN_TYPES: LoanType[] = [
  {
    name: "Loan against a fixed deposit",
    security: "Your fixed deposit",
    what: "You borrow part of your deposit's value without breaking it.",
    choose: "You already have a deposit and need money for a short time.",
    careful: "If you don't repay, the bank can take the money from your deposit.",
  },
  {
    name: "Loan against mutual funds",
    security: "Your mutual fund units",
    what: "You borrow against your units without selling them.",
    choose: "You already invest, need money for a short time and don't want to sell.",
    careful: "If the market falls, the lender may ask for more security or sell your units.",
  },
  {
    name: "Gold loan",
    security: "Your gold jewellery or coins",
    what: "The lender keeps your gold and returns it when you have repaid.",
    choose: "You have gold at home, need money soon and know how you will repay.",
    careful: "If you don't repay, the lender can auction your gold.",
  },
  {
    name: "Personal loan",
    security: "Usually nothing",
    what: "The lender relies on your income and credit history.",
    choose: "The need is real, you have a steady income and you have nothing to pledge.",
    careful: "It often costs more than the others, and it can be hard to get without a credit history.",
  },
];

/** R26 */
export const KEY_FACTS_URL = "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0";
