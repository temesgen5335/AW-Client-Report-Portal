import { Document, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { Calculations } from "@/lib/calculations";

type Props = {
  clientName: string;
  quarterLabel: string;
  reportDate: string;
  monthlyInflow: number;
  monthlyOutflow: number;
  privateReserveBalance: number;
  privateReserveTarget: number;
  nonRetirementTotal: number;
  nonRetirementAccounts: Calculations["nonRetirementAccounts"];
};

const COLORS = {
  brand: "#1e40af",
  brandLight: "#3b82f6",
  green: "#16a34a",
  red: "#dc2626",
  text: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  surface: "#ffffff",
  bg: "#f8fafc",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.bg,
    padding: 36,
    fontFamily: "Helvetica",
    color: COLORS.text,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.brand,
    paddingBottom: 12,
    marginBottom: 24,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandTitle: { fontSize: 16, fontWeight: 700, color: COLORS.brand },
  brandSub: { fontSize: 9, color: COLORS.muted, marginTop: 2 },
  reportTitle: { fontSize: 22, fontWeight: 700, marginTop: 12 },
  clientLine: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  diagramWrap: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 24,
    marginBottom: 16,
  },
  diagramTitle: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: COLORS.muted,
    marginBottom: 16,
  },
  bubblesRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  bubble: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  bubbleLabel: {
    fontSize: 10,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: COLORS.surface,
    marginBottom: 6,
  },
  bubbleAmount: { fontSize: 18, fontWeight: 700, color: COLORS.surface },
  bubbleSub: { fontSize: 8, color: COLORS.surface, opacity: 0.85, marginTop: 4 },
  arrowCol: {
    width: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowLabel: {
    fontSize: 9,
    fontWeight: 700,
    textAlign: "center",
    marginBottom: 4,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    marginTop: 16,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 9, color: COLORS.muted },
  metricRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 16,
  },
  metricLabel: {
    fontSize: 9,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: COLORS.muted,
    marginBottom: 6,
  },
  metricValue: { fontSize: 18, fontWeight: 700 },
  metricNote: { fontSize: 8, color: COLORS.muted, marginTop: 4 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: COLORS.muted,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  page2Section: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: COLORS.brand,
    marginBottom: 12,
  },
  lineItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  lineLabel: { fontSize: 10, color: COLORS.text },
  lineSub: { fontSize: 8, color: COLORS.muted },
  lineAmount: { fontSize: 10, fontWeight: 700 },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 2,
    borderTopColor: COLORS.brand,
  },
  totalLabel: { fontSize: 11, fontWeight: 700 },
  totalAmount: { fontSize: 14, fontWeight: 700, color: COLORS.brand },
});

function fmt(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

function ArrowRight({ color, withX }: { color: string; withX?: boolean }) {
  return (
    <Svg width={70} height={32} viewBox="0 0 70 32">
      <Path d="M0,16 L58,16" stroke={color} strokeWidth={3} />
      <Path d="M50,8 L62,16 L50,24 Z" fill={color} />
      {withX && <Path d="M25,8 L35,24" stroke={color} strokeWidth={2.5} />}
      {withX && <Path d="M35,8 L25,24" stroke={color} strokeWidth={2.5} />}
    </Svg>
  );
}

export function SacsDocument(props: Props) {
  const excess = props.monthlyInflow - props.monthlyOutflow;
  return (
    <Document title={`SACS — ${props.clientName} — ${props.quarterLabel}`}>
      {/* Page 1: Cashflow diagram */}
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.brandTitle}>Windbrook Solutions</Text>
              <Text style={styles.brandSub}>Simple Automated Cash Flow System</Text>
            </View>
            <View>
              <Text style={{ fontSize: 9, color: COLORS.muted, textAlign: "right" }}>
                {props.quarterLabel}
              </Text>
              <Text style={{ fontSize: 8, color: COLORS.muted, textAlign: "right", marginTop: 2 }}>
                {props.reportDate}
              </Text>
            </View>
          </View>
          <Text style={styles.reportTitle}>SACS — Cashflow</Text>
          <Text style={styles.clientLine}>{props.clientName}</Text>
        </View>

        <View style={styles.diagramWrap}>
          <Text style={styles.diagramTitle}>Monthly Cashflow</Text>

          <View style={styles.bubblesRow}>
            <View style={[styles.bubble, { backgroundColor: COLORS.green }]}>
              <Text style={styles.bubbleLabel}>Inflow</Text>
              <Text style={styles.bubbleAmount}>{fmt(props.monthlyInflow)}</Text>
              <Text style={styles.bubbleSub}>per month</Text>
            </View>

            <View style={styles.arrowCol}>
              <Text style={[styles.arrowLabel, { color: COLORS.red }]}>Expenses</Text>
              <ArrowRight color={COLORS.red} withX />
              <Text style={[styles.arrowLabel, { color: COLORS.red, marginTop: 4 }]}>
                {fmt(props.monthlyOutflow)}
              </Text>
            </View>

            <View style={[styles.bubble, { backgroundColor: COLORS.red, width: 120, height: 120, borderRadius: 60 }]}>
              <Text style={styles.bubbleLabel}>Outflow</Text>
              <Text style={[styles.bubbleAmount, { fontSize: 16 }]}>{fmt(props.monthlyOutflow)}</Text>
              <Text style={styles.bubbleSub}>budgeted</Text>
            </View>

            <View style={styles.arrowCol}>
              <Text style={[styles.arrowLabel, { color: COLORS.brand }]}>Excess</Text>
              <ArrowRight color={COLORS.brand} />
              <Text style={[styles.arrowLabel, { color: COLORS.brand, marginTop: 4 }]}>{fmt(excess)}</Text>
            </View>

            <View style={[styles.bubble, { backgroundColor: COLORS.brand }]}>
              <Text style={styles.bubbleLabel}>Reserve</Text>
              <Text style={styles.bubbleAmount}>{fmt(excess)}</Text>
              <Text style={styles.bubbleSub}>monthly transfer</Text>
            </View>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.green }]} />
              <Text style={styles.legendText}>Take-home pay</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.red }]} />
              <Text style={styles.legendText}>Agreed expense budget</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.brand }]} />
              <Text style={styles.legendText}>Excess to savings</Text>
            </View>
          </View>
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Monthly Excess</Text>
            <Text style={styles.metricValue}>{fmt(excess)}</Text>
            <Text style={styles.metricNote}>Inflow minus outflow</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Annual Excess</Text>
            <Text style={styles.metricValue}>{fmt(excess * 12)}</Text>
            <Text style={styles.metricNote}>To Private Reserve / Investment</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>Confidential — prepared for {props.clientName}</Text>
          <Text>Page 1 of 2</Text>
        </View>
      </Page>

      {/* Page 2: Private Reserve detail */}
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.brandTitle}>Windbrook Solutions</Text>
              <Text style={styles.brandSub}>Simple Automated Cash Flow System</Text>
            </View>
            <Text style={{ fontSize: 9, color: COLORS.muted }}>{props.quarterLabel}</Text>
          </View>
          <Text style={styles.reportTitle}>Reserve & Investment Detail</Text>
          <Text style={styles.clientLine}>{props.clientName}</Text>
        </View>

        <View style={styles.page2Section}>
          <Text style={styles.sectionTitle}>Private Reserve</Text>
          <View style={styles.lineItem}>
            <Text style={styles.lineLabel}>Current balance</Text>
            <Text style={styles.lineAmount}>{fmt(props.privateReserveBalance)}</Text>
          </View>
          <View style={styles.lineItem}>
            <Text style={styles.lineLabel}>Target (6 × outflow + deductibles)</Text>
            <Text style={styles.lineAmount}>{fmt(props.privateReserveTarget)}</Text>
          </View>
          <View style={styles.lineItem}>
            <Text style={styles.lineLabel}>Gap to target</Text>
            <Text
              style={[
                styles.lineAmount,
                { color: props.privateReserveBalance >= props.privateReserveTarget ? COLORS.green : COLORS.red },
              ]}
            >
              {fmt(props.privateReserveTarget - props.privateReserveBalance)}
            </Text>
          </View>
        </View>

        <View style={styles.page2Section}>
          <Text style={styles.sectionTitle}>Investment Accounts (Non-Retirement)</Text>
          {props.nonRetirementAccounts.map((a) => (
            <View key={a.id} style={styles.lineItem}>
              <View>
                <Text style={styles.lineLabel}>{a.label}</Text>
                <Text style={styles.lineSub}>
                  {a.last4 && `••${a.last4}`}
                  {a.cashAmount != null && ` · cash ${fmt(a.cashAmount)}`}
                </Text>
              </View>
              <Text style={styles.lineAmount}>{fmt(a.balance)}</Text>
            </View>
          ))}
          <View style={styles.totalLine}>
            <Text style={styles.totalLabel}>Total investment balance</Text>
            <Text style={styles.totalAmount}>{fmt(props.nonRetirementTotal)}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>Confidential — prepared for {props.clientName}</Text>
          <Text>Page 2 of 2</Text>
        </View>
      </Page>
    </Document>
  );
}
