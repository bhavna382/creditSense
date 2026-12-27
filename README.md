# CreditSense

**A personal credit guide that helps people in India understand their credit report and improve their credit score.**

Most people only see their score as a number. They don't know what is lowering it, whether their report is correct, or what to do first. CreditSense explains the report in plain language, helps the user check it for mistakes, and shows one next step at a time.

**Live app:** [CreditSense](https://credit-sense-mu.vercel.app/)

![Dashboard with the credit score, profile and next step](screenshots/dashboard.jpg)

## Features

- **Dashboard:** the score, recent progress, upcoming dates and the next step.
- **Full report:** payment history, card use, age of credit and enquiries, explained using the user's own accounts.
- **Loans and cards:** every active account, with a reminder and an autopay guide for each.
- **Dispute guide:** what to check first, how to raise a dispute with CIBIL, a 30-day countdown, and what to do if the reply is late.
- **AI expert:** answers questions using the user's own report, and opens the right part of the app.
- **Toolkit:** a card finder, loan types, an EMI calculator and credit basics.

## Try it

There is no sign-up. Choose one of three demo users on the start page. All of them are made up.

| User | Situation | What to try |
|---|---|---|
| **Ananya** | Low score, with an overdue payment and high card use | Start here. Fetch the report, open the full report, then ask the AI expert "Make me a plan to improve my score" |
| **Kabir** | No credit history | Credit basics and the card finder |
| **Rahul** | Good score | The full report and the EMI calculator |

To start again with a user, choose **Delete my data** at the bottom of the dashboard.

## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or later. I used version 22.

1. Clone the project and install the packages.

   ```bash
   git clone https://github.com/bhavna382/creditSense.git
   cd creditSense
   npm install
   ```

2. Create a file named `.env.local` in the project folder, and add a Gemini API key. You can get one from [Google AI Studio](https://aistudio.google.com/apikey).

   ```
   GEMINI_API_KEY=your_key_here
   ```

   The key is only used on the server. Without it, everything works except the AI expert.

3. Start the app, then open http://localhost:3000.

   ```bash
   npm run dev
   ```

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development |
| `npm run build` | Creates a production build |
| `npm start` | Runs the production build |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the TypeScript types |

## How it works

- **Rules decide, and AI explains.** Fixed rules analyse the report, so the same report always gives the same result. The AI answers questions but never acts for the user.
- **AI answers are checked.** An answer with an amount, percentage or score that isn't in the information it was given is rejected.
- **Personal details stay out of the AI.** Names, phone numbers, PAN and account numbers are removed first.
- **No false promises.** Bureaus don't publish their exact formula, so the app never promises a higher score.

## Tech stack

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Data checks | Zod |
| AI | Google Gemini, called from the server |
| Storage | The browser's local storage |
| Tests | Vitest |

## Project structure

```
src/
  app/          Pages and API routes
  components/   What the user sees
  lib/          Rules, calculations and saved data
  server/
    ai/         Gemini calls and instructions
    bureau/     Sample reports, and the code that reads them
public/cards/   Card pictures
```

Only `src/server/bureau` knows the report's original format. Connecting a real bureau would mostly change that folder.

## This version and production

This is a working model of the product. Some parts depend on partnerships, so here they use sample data or guidance.

| Area | In this version | In production |
|---|---|---|
| Credit report | Sample reports in a format based on CIBIL's | The user's real report, through a credit bureau partnership |
| Login and storage | Demo users, saved in the browser | Secure login and a database |
| Reminders | Saved in the app and added to Google Calendar | Automatic reminders from the app |
| Payments | Shows what is overdue | Paid inside the app, through a bill payment partner |
| Cards and loans | Card finder using public information | Products from partner banks and NBFCs, with help to choose |

---

<p align="center">Made with ❤️ by Bhavana, for everyone who has ever wondered what their credit score really means.</p>
