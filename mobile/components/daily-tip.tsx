import { StyleSheet, Text, View } from "react-native";

import { tipFor } from "../src/tips";
import { colors } from "./theme";

// 押しても何も起きない表示。いつも全文を出す（021 US3）
export function DailyTip({ date }: { date: string }) {
  return (
    <View style={styles.box} accessible>
      <Text style={styles.title}>本日の豆知識</Text>
      <Text style={styles.tip}>{tipFor(date)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  title: { fontSize: 11, fontWeight: "bold", color: colors.primary },
  tip: { fontSize: 12, lineHeight: 16, color: colors.text },
});
