import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { formatDate } from "../src/records/format";
import { Button } from "./button";
import { MonthGrid } from "./month-grid";
import { MonthSwitcher } from "./month-switcher";
import { colors } from "./theme";

// 日付はカレンダーから選ぶ（017 research.md #3）
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (date: string) => void;
}) {
  const [month, setMonth] = useState<string | null>(null); // 開いている間の表示月

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Button
        title={`${value.slice(0, 4)}年${formatDate(value)}`}
        variant="secondary"
        onPress={() => setMonth(month ? null : value.slice(0, 7))}
      />
      {month ? (
        <>
          <MonthSwitcher yearMonth={month} onChange={setMonth} />
          <MonthGrid
            yearMonth={month}
            marked={value}
            onPress={(date) => {
              onChange(date);
              setMonth(null);
            }}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text },
});
