import { z } from "zod";

export const AccountType = z.enum(["retirement", "non_retirement", "liability"]);
export type AccountType = z.infer<typeof AccountType>;

export const AccountOwner = z.enum(["client1", "client2", "joint"]);
export type AccountOwner = z.infer<typeof AccountOwner>;

export const InsuranceDeductible = z.object({
  label: z.string().min(1),
  amount: z.number().int().nonnegative(),
});
export type InsuranceDeductible = z.infer<typeof InsuranceDeductible>;

export const AccountInput = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  type: AccountType,
  owner: AccountOwner,
  last4: z.string().max(4).optional().nullable(),
  interestRate: z.number().nonnegative().optional().nullable(),
  order: z.number().int().default(0),
});
export type AccountInput = z.infer<typeof AccountInput>;

export const ClientInput = z.object({
  client1Name: z.string().min(1),
  client1Dob: z.string(),
  client1Ssn4: z.string().length(4),
  client2Name: z.string().optional().nullable(),
  client2Dob: z.string().optional().nullable(),
  client2Ssn4: z.string().length(4).optional().nullable(),
  monthlyInflow: z.number().int().nonnegative(),
  monthlyOutflow: z.number().int().nonnegative(),
  privateReserveTargetOverride: z.number().int().nonnegative().optional().nullable(),
  insuranceDeductibles: z.array(InsuranceDeductible).default([]),
  trustAddress: z.string().optional().nullable(),
  trustValue: z.number().int().nonnegative().optional().nullable(),
  accounts: z.array(AccountInput).default([]),
});
export type ClientInput = z.infer<typeof ClientInput>;

export const BalanceInput = z.object({
  accountId: z.string(),
  amount: z.number().int().nonnegative(),
  cashAmount: z.number().int().nonnegative().optional().nullable(),
});
export type BalanceInput = z.infer<typeof BalanceInput>;

export const ReportInput = z.object({
  quarterLabel: z.string().min(1),
  reportDate: z.string().optional(),
  privateReserveBalance: z.number().int().nonnegative(),
  trustValueOverride: z.number().int().nonnegative().optional().nullable(),
  balances: z.array(BalanceInput),
});
export type ReportInput = z.infer<typeof ReportInput>;
