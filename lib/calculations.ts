import type { AccountOwner, AccountType, InsuranceDeductible } from "./types";

export const FLOOR_DOLLARS = 1000;
export const PRIVATE_RESERVE_MONTHS = 6;

export type CalcAccount = {
  id: string;
  label: string;
  type: AccountType;
  owner: AccountOwner;
  last4: string | null;
  interestRate: number | null;
  balance: number;
  cashAmount: number | null;
};

export type CalcInput = {
  monthlyInflow: number;
  monthlyOutflow: number;
  privateReserveTargetOverride: number | null;
  privateReserveBalance: number;
  insuranceDeductibles: InsuranceDeductible[];
  trustValue: number | null;
  accounts: CalcAccount[];
};

export type Calculations = {
  excess: number;
  privateReserveTarget: number;
  client1RetirementTotal: number;
  client2RetirementTotal: number;
  nonRetirementTotal: number;
  liabilitiesTotal: number;
  trustValue: number;
  grandTotalNetWorth: number;
  client1RetirementAccounts: CalcAccount[];
  client2RetirementAccounts: CalcAccount[];
  nonRetirementAccounts: CalcAccount[];
  liabilityAccounts: CalcAccount[];
};

function sumBalances(accounts: CalcAccount[]): number {
  return accounts.reduce((acc, a) => acc + a.balance, 0);
}

export function computeCalculations(input: CalcInput): Calculations {
  const retirement = input.accounts.filter((a) => a.type === "retirement");
  const nonRetirement = input.accounts.filter((a) => a.type === "non_retirement");
  const liabilities = input.accounts.filter((a) => a.type === "liability");

  const client1RetirementAccounts = retirement.filter((a) => a.owner === "client1");
  const client2RetirementAccounts = retirement.filter((a) => a.owner === "client2");

  const client1RetirementTotal = sumBalances(client1RetirementAccounts);
  const client2RetirementTotal = sumBalances(client2RetirementAccounts);
  const nonRetirementTotal = sumBalances(nonRetirement);
  const liabilitiesTotal = sumBalances(liabilities);
  const trustValue = input.trustValue ?? 0;

  const excess = input.monthlyInflow - input.monthlyOutflow;

  const deductiblesTotal = input.insuranceDeductibles.reduce((acc, d) => acc + d.amount, 0);
  const computedTarget = PRIVATE_RESERVE_MONTHS * input.monthlyOutflow + deductiblesTotal;
  const privateReserveTarget = input.privateReserveTargetOverride ?? computedTarget;

  const grandTotalNetWorth =
    client1RetirementTotal + client2RetirementTotal + nonRetirementTotal + trustValue;

  return {
    excess,
    privateReserveTarget,
    client1RetirementTotal,
    client2RetirementTotal,
    nonRetirementTotal,
    liabilitiesTotal,
    trustValue,
    grandTotalNetWorth,
    client1RetirementAccounts,
    client2RetirementAccounts,
    nonRetirementAccounts: nonRetirement,
    liabilityAccounts: liabilities,
  };
}
