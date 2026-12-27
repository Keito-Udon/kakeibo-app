import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { BudgetForm } from "../../components/budget-form";
import { Button } from "../../components/button";
import { ErrorNotice } from "../../components/error-notice";
import { Screen } from "../../components/screen";
import { colors, useAccent } from "../../components/theme";
import { client } from "../../src/app-context";
import type { Month } from "../../src/records/api";
import { useSubmit } from "../../src/use-submit";

export default function BudgetScreen() {
  const accent = useAccent();
  const { yearMonth, groupId } = useLocalSearchParams<{ yearMonth: string; groupId: string }>();
  const [month, setMonth] = useState<Month | null>(null);
  const { run, error } = useSubmit();

  // 入力中に値が変わらないように、開いた時に1回だけ読む
  const load = () =>
    void run(async () =>
      setMonth(await client.request<Month>("GET", `/groups/${groupId}/months/${yearMonth}`)),
    );

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen title="予算">
      <ErrorNotice error={error} onRetry={load} />
      {!month && !error ? <ActivityIndicator color={accent} /> : null}
      {month && month.budgetEditable ? (
        <BudgetForm
          groupId={groupId}
          yearMonth={yearMonth}
          current={month.budget}
          onSaved={() => router.back()}
        />
      ) : null}
      {month && !month.budgetEditable ? (
        <Text style={styles.note}>この月は予算を使いません。</Text>
      ) : null}
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 14, color: colors.muted, textAlign: "center" },
});
