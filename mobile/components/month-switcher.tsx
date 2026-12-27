import { Pressable, StyleSheet, Text, View } from "react-native";

import { addMonths } from "../src/records/dates";
import { formatYearMonth } from "../src/records/format";
import { colors, useAccent } from "./theme";

export function MonthSwitcher({
  yearMonth,
  onChange,
  onPressTitle,
}: {
  yearMonth: string;
  onChange: (yearMonth: string) => void;
  onPressTitle?: () => void;
}) {
  const accent = useAccent();
  const arrow = (label: string, text: string, months: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.arrow}
      onPress={() => onChange(addMonths(yearMonth, months))}
    >
      <Text style={[styles.arrowText, { color: accent }]}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {arrow("前の月", "‹", -1)}
      <Pressable
        accessibilityRole={onPressTitle ? "button" : "header"}
        disabled={!onPressTitle}
        onPress={onPressTitle}
      >
        <Text style={[styles.title, onPressTitle ? styles.link : null]}>
          {formatYearMonth(yearMonth)}
        </Text>
      </Pressable>
      {arrow("次の月", "›", 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  arrowText: { fontSize: 30 },
  title: { fontSize: 20, fontWeight: "bold", color: colors.text },
  link: { textDecorationLine: "underline" },
});
