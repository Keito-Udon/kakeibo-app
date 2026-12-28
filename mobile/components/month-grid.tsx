import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { dayCircleSize, GRID_MAX_SCALE } from "../src/layout";
import { monthGrid } from "../src/records/dates";
import { formatDayAmount, WEEKDAYS } from "../src/records/format";
import { colors, useAccent } from "./theme";

// 月のマス目。カレンダーと、日付選びの両方で使う
export function MonthGrid({
  yearMonth,
  marked,
  amounts,
  onPress,
}: {
  yearMonth: string;
  marked?: string; // 丸で示す日(今日、選んでいる日)
  amounts?: Record<string, number>;
  onPress: (date: string) => void;
}) {
  const accent = useAccent();
  const circle = dayCircleSize(useWindowDimensions().fontScale);
  const circleStyle = { width: circle, height: circle, lineHeight: circle, borderRadius: circle / 2 };
  return (
    <View style={styles.grid}>
      <View style={styles.week}>
        {WEEKDAYS.map((name) => (
          <Text key={name} style={styles.weekday} maxFontSizeMultiplier={GRID_MAX_SCALE}>
            {name}
          </Text>
        ))}
      </View>
      {monthGrid(yearMonth).map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((date, j) =>
            date === null ? (
              <View key={j} style={styles.cell} />
            ) : (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={date}
                style={[styles.cell, amounts ? styles.tall : null]}
                onPress={() => onPress(date)}
              >
                <Text
                  maxFontSizeMultiplier={GRID_MAX_SCALE}
                  style={[
                    styles.day,
                    circleStyle,
                    date === marked && [styles.marked, { backgroundColor: accent }],
                  ]}
                >
                  {Number(date.slice(8))}
                </Text>
                {amounts?.[date] !== undefined ? (
                  <Text
                    style={styles.amount}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={GRID_MAX_SCALE}
                  >
                    {formatDayAmount(amounts[date])}
                  </Text>
                ) : null}
              </Pressable>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { backgroundColor: colors.surface, borderRadius: 10, padding: 4 },
  week: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center", paddingVertical: 4, fontSize: 12, color: colors.muted },
  cell: { flex: 1, minHeight: 40, alignItems: "center", paddingVertical: 4 },
  tall: { minHeight: 56 },
  day: {
    textAlign: "center",
    overflow: "hidden",
    fontSize: 13,
    color: colors.text,
  },
  marked: { color: colors.onPrimary, fontWeight: "bold" },
  amount: { fontSize: 11, color: colors.text },
});
