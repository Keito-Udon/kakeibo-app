import { Alert, Pressable, StyleSheet, Text } from "react-native";

import { tipFor } from "../src/tips";
import { colors } from "./theme";

const TITLE = "本日の豆知識";

// 2行まで出して、押すと全文を読める（021 US3）
export function DailyTip({ date }: { date: string }) {
  const tip = tipFor(date);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${TITLE}。${tip}`}
      style={styles.box}
      onPress={() => Alert.alert(TITLE, tip)}
    >
      <Text style={styles.title}>{TITLE}</Text>
      <Text style={styles.tip} numberOfLines={2}>
        {tip}
      </Text>
    </Pressable>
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
