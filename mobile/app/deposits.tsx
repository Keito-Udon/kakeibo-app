import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Screen } from "../components/screen";
import { isLargeText } from "../src/layout";
import { colors, useAccent } from "../components/theme";
import { client } from "../src/app-context";
import { loadDeposits } from "../src/records/api";
import { formatDate, formatYen } from "../src/records/format";
import { useRefresh } from "../src/use-refresh";

export default function DepositsScreen() {
  const accent = useAccent();
  const large = isLargeText(useWindowDimensions().fontScale);
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data, error, reload } = useRefresh(groupId, () => loadDeposits(client, groupId));

  return (
    <Screen
      title="入金と財布の残高"
      subtitle={data && data.balance !== null ? `残高 ${formatYen(data.balance)}` : ""}
      top
    >
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={error} onRetry={reload} stale={Boolean(data)} />
      {!data && !error ? <ActivityIndicator color={accent} /> : null}
      <Button
        title="入金を記録"
        onPress={() => router.push({ pathname: "/deposit", params: { groupId } })}
      />
      {data && data.deposits.length === 0 ? (
        <Text style={styles.empty}>入金の記録はまだありません。</Text>
      ) : null}
      {data?.deposits.map((deposit) => (
        <Pressable
          key={deposit.id}
          accessibilityRole="button"
          accessibilityState={{ disabled: !deposit.canModify }}
          disabled={!deposit.canModify}
          style={styles.item}
          onPress={() =>
            router.push({ pathname: "/deposit", params: { groupId, id: deposit.id } })
          }
        >
          <View style={[styles.row, large && styles.wrap]}>
            <Text style={styles.name}>{deposit.paidBy.displayName}</Text>
            <Text style={styles.amount}>{formatYen(deposit.amount)}</Text>
          </View>
          <Text style={styles.sub}>
            {deposit.depositedOn.slice(0, 4)}年{formatDate(deposit.depositedOn)}
            {deposit.memo ? `・${deposit.memo}` : ""}
          </Text>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, color: colors.muted, textAlign: "center" },
  item: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, gap: 4 },
  wrap: { flexWrap: "wrap" },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  name: { flexShrink: 1, fontSize: 16, color: colors.text },
  amount: { fontSize: 16, fontWeight: "bold", color: colors.text },
  sub: { fontSize: 13, color: colors.muted },
});
