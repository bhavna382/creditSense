type Point = { title: string; detail: string };
type Link = { name: string; url: string; use: string };

/** R3 */
export const FACTORS: Point[] = [
  { title: "Paying on time", detail: "Every loan and card payment is reported. Late ones can stay visible for up to three years." }, // R17
  { title: "How much of your limit you use", detail: "On a card with a ₹20,000 limit, try to stay below about ₹6,000." }, // R1
  { title: "How long you've had credit", detail: "A longer history helps. It grows by itself, so there is no need to rush." },
  { title: "How often you apply", detail: "Lenders check your report each time. Many checks close together can lower your score." }, // R4
];

/** P2 */
export const FIRST_STEPS: Point[] = [
  { title: "Start with one card against a fixed deposit", detail: "The bank holds your deposit as security, so it relies less on your history. Your money keeps earning interest." },
  { title: "Buy one small thing each month", detail: "A phone recharge is enough. You don't need to spend more to build a score." },
  { title: "Pay the full bill before the due date", detail: "Set up autopay for the total amount due. Paying only the minimum still costs you interest." }, // R19
  { title: "Check your report after a few months", detail: "Make sure your payments are there and nothing is wrong. CIBIL gives you one free report each calendar year." }, // R13
];

export const HELPS = ["Paying every bill in full and on time", "Keeping your oldest card open", "Applying only when you need credit", "Checking your report for mistakes"]; // R5
export const AVOID = [
  "Taking a loan only to build a score",
  "Applying to several banks at once",
  "Withdrawing cash with a credit card",
  "Paying anyone who promises to raise your score",
  "Sharing your OTP, PIN or card details",
];

export const BASICS_LINKS: Link[] = [
  { name: "CIBIL: free score and report", url: "https://www.cibil.com/freecibilscore", use: "One free full report each calendar year." }, // R13
  { name: "Government: how to check a loan app", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2287195&reg=48&lang=1", use: "How RBI's list of loan apps helps you spot fake ones." }, // R27
];

/** Links go to one large public bank or a government portal as an example, not as a recommendation. */
export const LOANS: (Point & { link: string; url: string })[] = [
  { title: "Home loan", detail: "The home is the security. It runs for many years, so a small change in rate matters a lot.", link: "SBI home loans", url: "https://sbi.bank.in/web/yono/home-loan" },
  { title: "Vehicle loan", detail: "The vehicle is the security. A larger down payment means less interest.", link: "SBI auto loans", url: "https://sbi.bank.in/web/personal-banking/loans/auto-loans" },
  { title: "Education loan", detail: "Repayment often starts after the course. Interest may still build up during it, so ask.", link: "PM-Vidyalaxmi portal", url: "https://pmvidyalaxmi.co.in" },
  { title: "Gold loan", detail: "Your gold is the security. The lender can sell it if you don't repay.", link: "SBI gold loans", url: "https://sbi.bank.in/web/personal-banking/loans/gold-loan/personal-gold-loans" },
  { title: "Personal loan", detail: "It usually needs no security, so it often costs more than the others. Best kept for real needs.", link: "SBI personal loans", url: "https://sbi.bank.in/web/personal-banking/loans/personal-loans" },
];

/** R26 */
export const KFS = { url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0", name: "Key Facts Statement" };
