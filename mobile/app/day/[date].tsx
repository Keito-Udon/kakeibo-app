import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Button } from "../../components/button";
import { ErrorNotice } from "../../components/error-notice";
import { Screen } from "../../components/screen";
import { isLargeText } from "../../src/layout";
import { colors, useAccent } from "../../components/theme";
import { client } from "../../src/app-context";
import { loadDay } from "../../src/records/api";
import { formatDate, formatYen } from "../../src/records/format";
import { useRefresh } from "../../src/use-refresh";

export default function DayScreen() {
  const accent = useAccent();
  const large = isLargeText(useWindowDimensions().fontScale);
  const { date, groupId } = useLocalSearchParams<{ date: string; groupId: string }>();
  const { data, error, reload } = useRefresh(date, () => loadDay(client, groupId, date));

  return (
    <Screen title={formatDate(date)} subtitle={data ? `合計 ${formatYen(data.total)}` : ""} top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={error} onRetry={reload} stale={Boolean(data)} />
      {!data && !error ? <ActivityIndicator color={accent} /> : null}
      {data && data.expenses.length === 0 ? (
        <Text style={styles.empty}>この日の支出はありません。</Text>
      ) : null}
      {data?.expenses.map((expense) => (
        <Pressable
          key={expense.id}
          accessibilityRole="button"
          style={styles.item}
          onPress={() =>
            router.push({ pathname: "/expense", params: { groupId, id: expense.id } })
          }
        >
          <View style={[styles.row, large && styles.wrap]}>
            <Text style={styles.title}>{expense.title}</Text>
            <Text style={styles.amount}>{formatYen(expense.amount)}</Text>
          </View>
          <Text style={styles.sub}>
            {expense.paidBy.displayName}・{expense.paymentMethod === "CASH" ? "現金" : "モバイル決済"}
            {expense.fundSource === "PERSONAL" ? "・立て替え" : ""}
          </Text>
        </Pressable>
      ))}
      <Button
        title="支出を追加"
        onPress={() => router.push({ pathname: "/expense", params: { groupId, date } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, color: colors.muted, textAlign: "center" },
  item: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, gap: 4 },
  wrap: { flexWrap: "wrap" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  title: { flexShrink: 1, fontSize: 16, color: colors.text },
  amount: { fontSize: 16, fontWeight: "bold", color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
});
