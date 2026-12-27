import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { client } from "../src/app-context";
import { setBudget } from "../src/records/api";
import { formatYearMonth, formatYen } from "../src/records/format";
import { useSubmit } from "../src/use-submit";
import { Button } from "./button";
import { ErrorNotice } from "./error-notice";
import { Field } from "./field";
import { colors } from "./theme";

export function BudgetForm({
  groupId,
  yearMonth,
  current,
  onSaved,
}: {
  groupId: string;
  yearMonth: string;
  current?: { setAmount: number; carryover: number } | null;
  onSaved: () => void;
}) {
  const [amount, setAmount] = useState(current ? String(current.setAmount) : "");
  const { run, busy, error } = useSubmit();
  const submit = () =>
    void run(async () => {
      await setBudget(client, groupId, yearMonth, amount);
      onSaved();
    });

  return (
    <View style={styles.form}>
      {current ? (
        <Text style={styles.note}>前の月からの繰越: {formatYen(current.carryover)}</Text>
      ) : null}
      <Field
        label={`${formatYearMonth(yearMonth)}の予算(円)`}
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="30000"
      />
      <ErrorNotice error={error} onRetry={submit} />
      <Button title="決定する" loading={busy} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  note: { fontSize: 14, color: colors.muted },
});
