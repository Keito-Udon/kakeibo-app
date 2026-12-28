import { StyleSheet, Text, View } from "react-native";

import { HEADLINE_MAX_SCALE } from "../src/layout";
import { tipFor } from "../src/tips";
import { colors, useAccent } from "./theme";

// 押しても何も起きない表示。いつも全文を出す（021 US3）
export function DailyTip({ date }: { date: string }) {
  const accent = useAccent();
  return (
    <View style={styles.box} accessible>
      <Text
        style={[styles.title, { color: accent }]}
        maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
      >
        本日の豆知識
      </Text>
      <Text style={styles.tip} maxFontSizeMultiplier={HEADLINE_MAX_SCALE}>
        {tipFor(date)}
      </Text>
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
  title: { fontSize: 11, fontWeight: "bold" },
  tip: { fontSize: 12, lineHeight: 16, color: colors.text },
});
