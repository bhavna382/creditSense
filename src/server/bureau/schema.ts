import { z } from "zod";

/**
 * The bureau's response, limited to the fields we use. Zod drops everything
 * else, so email, address and date of birth stop here. The mapper hides most
 * of the PAN and phone number.
 * Field names: see R14 in my research notes.
 */
const date = z.string().regex(/^\d{8}$/);
const amount = z.number();
const optionalAmount = z.number().optional();

const account = z.object({
  index: z.string(),
  memberShortName: z.string().min(1),
  accountNumber: z.string().min(4),
  accountType: z.string(),
  ownershipIndicator: z.number(),
  dateOpened: date,
  lastPaymentDate: date.optional(),
  dateClosed: date.optional(),
  dateReported: date,
  highCreditAmount: amount,
  creditLimit: optionalAmount,
  currentBalance: amount,
  amountOverdue: amount,
  woAmountTotal: optionalAmount,
  settlementAmount: optionalAmount,
  paymentHistory: z.string().regex(/^(.{3})*$/),
  paymentStartDate: date,
  paymentEndDate: date,
  interestRate: optionalAmount,
  paymentTenure: optionalAmount,
  emiAmount: optionalAmount,
});

const enquiry = z.object({ enquiryDate: date, memberShortName: z.string(), enquiryPurpose: z.string(), enquiryAmount: amount });

const consumer = z.object({
  tuefHeader: z.object({ enquiryControlNumber: z.number(), dateProcessed: date }),
  names: z.array(z.object({ name: z.string() })).min(1),
  ids: z.array(z.object({ idType: z.string(), idNumber: z.string() })).default([]),
  telephones: z.array(z.object({ telephoneNumber: z.string() })).default([]),
  scores: z.array(z.object({ score: z.string() })).min(1),
  accounts: z.array(account),
  enquiries: z.array(enquiry),
});

export const cibilResponse = z.object({
  controlData: z.object({ success: z.literal(true) }),
  consumerCreditData: z.array(consumer).min(1),
  consumerSummaryData: z.object({
    accountSummary: z.object({ totalAccounts: z.number(), currentBalance: z.number() }),
    inquirySummary: z.object({ totalInquiry: z.number() }),
  }),
});

export type CibilAccount = z.infer<typeof account>;
