import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import type { Month } from "../src/records/api";
import { formatYen } from "../src/records/format";
import { isLargeText } from "../src/layout";
import { colors, useAccent } from "./theme";

// 支払者ごとの支払額
export function MemberTotals({ totals }: { totals: Month["memberTotals"] }) {
  const accent = useAccent();
  const large = isLargeText(useWindowDimensions().fontScale);
  return (
    <View style={styles.list}>
      {totals.map((member) => (
        <View key={member.userId} style={styles.item}>
          <View style={[styles.row, large && styles.wrap]}>
            <Text style={styles.name}>{member.displayName}</Text>
            <Text style={styles.amount}>
              {formatYen(member.amount)}
              {member.percent === null ? "" : ` (${member.percent}%)`}
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${member.percent ?? 0}%`, backgroundColor: accent }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  item: { backgroundColor: colors.surface, borderRadius: 10, padding: 10, gap: 6 },
  wrap: { flexWrap: "wrap" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  name: { flexShrink: 1, fontSize: 15, color: colors.text },
  amount: { fontSize: 15, fontWeight: "bold", color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.background, overflow: "hidden" },
  bar: { height: 6 },
});
