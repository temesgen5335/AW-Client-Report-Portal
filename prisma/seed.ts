import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../lib/generated/prisma/client";

const url = process.env.DATABASE_URL?.replace(/^file:/, "") ?? "./dev.db";
const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

async function main() {
  await db.balance.deleteMany();
  await db.report.deleteMany();
  await db.account.deleteMany();
  await db.client.deleteMany();

  const client = await db.client.create({
    data: {
      client1Name: "James Whitman",
      client1Dob: new Date("1972-04-18"),
      client1Ssn4: "4421",
      client2Name: "Sarah Whitman",
      client2Dob: new Date("1974-09-02"),
      client2Ssn4: "8830",
      monthlyInflow: 22000,
      monthlyOutflow: 14000,
      insuranceDeductibles: JSON.stringify([
        { label: "Home", amount: 2500 },
        { label: "Auto", amount: 1000 },
        { label: "Health", amount: 5000 },
      ]),
      trustAddress: "1428 Elm Avenue, Atlanta, GA 30309",
      trustValue: 985000,
      accounts: {
        create: [
          { label: "Schwab Roth IRA", type: "retirement", owner: "client1", last4: "1102", order: 0 },
          { label: "Schwab Traditional IRA", type: "retirement", owner: "client1", last4: "2031", order: 1 },
          { label: "Fidelity 401(k)", type: "retirement", owner: "client1", last4: "4488", order: 2 },
          { label: "Schwab Roth IRA", type: "retirement", owner: "client2", last4: "5510", order: 0 },
          { label: "Vanguard 401(k)", type: "retirement", owner: "client2", last4: "7723", order: 1 },
          { label: "Schwab Brokerage", type: "non_retirement", owner: "joint", last4: "9091", order: 0 },
          { label: "Pinnacle Checking", type: "non_retirement", owner: "joint", last4: "0044", order: 1 },
          { label: "Pinnacle Private Reserve", type: "non_retirement", owner: "joint", last4: "0055", order: 2 },
          { label: "Mortgage", type: "liability", owner: "joint", interestRate: 5.875, order: 0 },
          { label: "Auto Loan", type: "liability", owner: "client1", interestRate: 6.49, order: 1 },
        ],
      },
    },
    include: { accounts: true },
  });

  const findAcct = (label: string, owner: string) =>
    client.accounts.find((a) => a.label === label && a.owner === owner)!;

  const lastQuarter = await db.report.create({
    data: {
      clientId: client.id,
      quarterLabel: "Q1 2026",
      reportDate: new Date("2026-03-15"),
      privateReserveBalance: 78000,
      balances: {
        create: [
          { accountId: findAcct("Schwab Roth IRA", "client1").id, amount: 184000 },
          { accountId: findAcct("Schwab Traditional IRA", "client1").id, amount: 412000 },
          { accountId: findAcct("Fidelity 401(k)", "client1").id, amount: 612000 },
          { accountId: findAcct("Schwab Roth IRA", "client2").id, amount: 156000 },
          { accountId: findAcct("Vanguard 401(k)", "client2").id, amount: 488000 },
          { accountId: findAcct("Schwab Brokerage", "joint").id, amount: 215000, cashAmount: 12000 },
          { accountId: findAcct("Pinnacle Checking", "joint").id, amount: 22000 },
          { accountId: findAcct("Pinnacle Private Reserve", "joint").id, amount: 78000 },
          { accountId: findAcct("Mortgage", "joint").id, amount: 340000 },
          { accountId: findAcct("Auto Loan", "client1").id, amount: 18000 },
        ],
      },
    },
  });

  console.log("Seeded client:", client.client1Name, "&", client.client2Name);
  console.log("Seeded prior report:", lastQuarter.quarterLabel);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
