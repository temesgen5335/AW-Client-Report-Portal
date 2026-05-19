import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Calculations } from "@/lib/calculations";

type Props = {
  clientName: string;
  quarterLabel: string;
  reportDate: string;
  client1Label: string;
  client1Age: number;
  client1Ssn4: string;
  client2Label: string | null;
  client2Age: number | null;
  client2Ssn4: string | null;
  trustAddress: string | null;
  calcs: Calculations;
};

const COLORS = {
  brand: "#1e40af",
  green: "#16a34a",
  greenLight: "#dcfce7",
  red: "#dc2626",
  text: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  surface: "#ffffff",
  bg: "#f8fafc",
  gray: "#f1f5f9",
  grayDark: "#cbd5e1",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.bg,
    padding: 28,
    fontFamily: "Helvetica",
    color: COLORS.text,
    fontSize: 9,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.brand,
    paddingBottom: 10,
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandTitle: { fontSize: 14, fontWeight: 700, color: COLORS.brand },
  brandSub: { fontSize: 8, color: COLORS.muted, marginTop: 2 },
  reportTitle: { fontSize: 18, fontWeight: 700, marginTop: 8 },

  clientBubbleRow: { flexDirection: "row", gap: 10, marginTop: 10, marginBottom: 14 },
  clientBubble: {
    flex: 1,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  clientName: { fontSize: 11, fontWeight: 700, color: COLORS.green },
  clientMeta: { fontSize: 8, color: COLORS.muted, marginTop: 1 },

  sectionTitle: {
    fontSize: 9,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    color: COLORS.brand,
    marginBottom: 6,
  },

  retirementRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  retirementCol: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
  },

  bubbleWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  bubble: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.brand,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 110,
  },
  bubbleLabel: { fontSize: 8, fontWeight: 700, color: COLORS.brand },
  bubbleSub: { fontSize: 7, color: COLORS.muted, marginTop: 1 },
  bubbleAmount: { fontSize: 10, fontWeight: 700, marginTop: 2 },

  trustLiabRow: { flexDirection: "row", gap: 10, marginBottom: 14 },

  trustBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.brand,
    borderRadius: 12,
    padding: 14,
  },
  trustTitle: { fontSize: 9, fontWeight: 700, color: COLORS.brand, textTransform: "uppercase", letterSpacing: 1 },
  trustAddress: { fontSize: 8, color: COLORS.muted, marginTop: 4 },
  trustValue: { fontSize: 18, fontWeight: 700, marginTop: 6 },

  liabilityBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.red,
    borderRadius: 12,
    padding: 14,
  },
  liabilityTitle: {
    fontSize: 9,
    fontWeight: 700,
    color: COLORS.red,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  liabilityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  liabilityLabel: { fontSize: 9 },
  liabilityRate: { fontSize: 7, color: COLORS.muted },
  liabilityAmount: { fontSize: 9, fontWeight: 700, color: COLORS.red },
  liabilityTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.red,
  },
  liabilityTotalLabel: { fontSize: 9, fontWeight: 700 },
  liabilityTotalAmount: { fontSize: 11, fontWeight: 700, color: COLORS.red },

  summaryRow: { flexDirection: "row", gap: 8 },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.gray,
    borderWidth: 1,
    borderColor: COLORS.grayDark,
    borderRadius: 6,
    padding: 10,
  },
  summaryLabel: {
    fontSize: 7,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: COLORS.muted,
  },
  summaryAmount: { fontSize: 12, fontWeight: 700, marginTop: 4 },

  grandBox: {
    flex: 1.2,
    backgroundColor: COLORS.brand,
    borderRadius: 6,
    padding: 10,
  },
  grandLabel: { fontSize: 7, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, color: "#fff" },
  grandAmount: { fontSize: 14, fontWeight: 700, marginTop: 4, color: "#fff" },

  footer: {
    position: "absolute",
    bottom: 20,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: COLORS.muted,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
});

function fmt(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

function firstName(full: string): string {
  return full.split(/\s+/)[0] ?? full;
}

function AccountBubble({
  label,
  last4,
  balance,
  cashAmount,
}: {
  label: string;
  last4: string | null;
  balance: number;
  cashAmount: number | null;
}) {
  return (
    <View style={styles.bubble}>
      <Text style={styles.bubbleLabel}>{label}</Text>
      {last4 && <Text style={styles.bubbleSub}>••{last4}</Text>}
      <Text style={styles.bubbleAmount}>{fmt(balance)}</Text>
      {cashAmount != null && <Text style={styles.bubbleSub}>cash {fmt(cashAmount)}</Text>}
    </View>
  );
}

export function TccDocument(props: Props) {
  const { calcs } = props;
  return (
    <Document title={`TCC — ${props.clientName} — ${props.quarterLabel}`}>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.brandTitle}>Windbrook Solutions</Text>
              <Text style={styles.brandSub}>Total Client Chart</Text>
            </View>
            <View>
              <Text style={{ fontSize: 8, color: COLORS.muted, textAlign: "right" }}>
                {props.quarterLabel}
              </Text>
              <Text style={{ fontSize: 7, color: COLORS.muted, textAlign: "right", marginTop: 1 }}>
                {props.reportDate}
              </Text>
            </View>
          </View>
          <Text style={styles.reportTitle}>TCC — Net Worth Overview</Text>

          <View style={styles.clientBubbleRow}>
            <View style={styles.clientBubble}>
              <View>
                <Text style={styles.clientName}>{props.client1Label}</Text>
                <Text style={styles.clientMeta}>Age {props.client1Age} · SSN ••{props.client1Ssn4}</Text>
              </View>
            </View>
            {props.client2Label && (
              <View style={styles.clientBubble}>
                <View>
                  <Text style={styles.clientName}>{props.client2Label}</Text>
                  <Text style={styles.clientMeta}>
                    Age {props.client2Age} · SSN ••{props.client2Ssn4}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {(calcs.client1RetirementAccounts.length > 0 || calcs.client2RetirementAccounts.length > 0) && (
          <View style={styles.retirementRow}>
            {calcs.client1RetirementAccounts.length > 0 && (
              <View style={styles.retirementCol}>
                <Text style={styles.sectionTitle}>{props.client1Label} Retirement</Text>
                <View style={styles.bubbleWrap}>
                  {calcs.client1RetirementAccounts.map((a) => (
                    <AccountBubble
                      key={a.id}
                      label={a.label}
                      last4={a.last4}
                      balance={a.balance}
                      cashAmount={a.cashAmount}
                    />
                  ))}
                </View>
              </View>
            )}
            {calcs.client2RetirementAccounts.length > 0 && (
              <View style={styles.retirementCol}>
                <Text style={styles.sectionTitle}>{props.client2Label} Retirement</Text>
                <View style={styles.bubbleWrap}>
                  {calcs.client2RetirementAccounts.map((a) => (
                    <AccountBubble
                      key={a.id}
                      label={a.label}
                      last4={a.last4}
                      balance={a.balance}
                      cashAmount={a.cashAmount}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {calcs.nonRetirementAccounts.length > 0 && (
          <View style={[styles.retirementCol, { marginBottom: 14 }]}>
            <Text style={styles.sectionTitle}>Non-Retirement (Joint)</Text>
            <View style={styles.bubbleWrap}>
              {calcs.nonRetirementAccounts.map((a) => (
                <AccountBubble
                  key={a.id}
                  label={a.label}
                  last4={a.last4}
                  balance={a.balance}
                  cashAmount={a.cashAmount}
                />
              ))}
            </View>
          </View>
        )}

        <View style={styles.trustLiabRow}>
          <View style={styles.trustBox}>
            <Text style={styles.trustTitle}>Trust — Primary Residence</Text>
            {props.trustAddress ? (
              <>
                <Text style={styles.trustAddress}>{props.trustAddress}</Text>
                <Text style={styles.trustValue}>{fmt(calcs.trustValue)}</Text>
                <Text style={{ fontSize: 7, color: COLORS.muted, marginTop: 2 }}>Zillow estimate</Text>
              </>
            ) : (
              <Text style={{ fontSize: 9, color: COLORS.muted, marginTop: 4, fontStyle: "italic" }}>
                No trust on file
              </Text>
            )}
          </View>

          <View style={styles.liabilityBox}>
            <Text style={styles.liabilityTitle}>Liabilities (separate)</Text>
            {calcs.liabilityAccounts.length === 0 ? (
              <Text style={{ fontSize: 9, color: COLORS.muted, fontStyle: "italic" }}>None</Text>
            ) : (
              <>
                {calcs.liabilityAccounts.map((a) => (
                  <View key={a.id} style={styles.liabilityRow}>
                    <View>
                      <Text style={styles.liabilityLabel}>{a.label}</Text>
                      {a.interestRate != null && (
                        <Text style={styles.liabilityRate}>{a.interestRate.toFixed(2)}% APR</Text>
                      )}
                    </View>
                    <Text style={styles.liabilityAmount}>{fmt(a.balance)}</Text>
                  </View>
                ))}
                <View style={styles.liabilityTotal}>
                  <Text style={styles.liabilityTotalLabel}>Total liabilities</Text>
                  <Text style={styles.liabilityTotalAmount}>{fmt(calcs.liabilitiesTotal)}</Text>
                </View>
              </>
            )}
          </View>
        </View>

        <View style={styles.summaryRow}>
          {calcs.client1RetirementAccounts.length > 0 && (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>{firstName(props.client1Label)} Retirement</Text>
              <Text style={styles.summaryAmount}>{fmt(calcs.client1RetirementTotal)}</Text>
            </View>
          )}
          {calcs.client2RetirementAccounts.length > 0 && props.client2Label && (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>{firstName(props.client2Label)} Retirement</Text>
              <Text style={styles.summaryAmount}>{fmt(calcs.client2RetirementTotal)}</Text>
            </View>
          )}
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Non-Retirement</Text>
            <Text style={styles.summaryAmount}>{fmt(calcs.nonRetirementTotal)}</Text>
          </View>
          <View style={styles.grandBox}>
            <Text style={styles.grandLabel}>Grand Total Net Worth</Text>
            <Text style={styles.grandAmount}>{fmt(calcs.grandTotalNetWorth)}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>Confidential — prepared for {props.clientName}</Text>
          <Text>Liabilities tracked separately; not subtracted from net worth.</Text>
        </View>
      </Page>
    </Document>
  );
}
