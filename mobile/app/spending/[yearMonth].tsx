import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator } from "react-native";

import { Button } from "../../components/button";
import { ErrorNotice } from "../../components/error-notice";
import { MemberTotals } from "../../components/member-totals";
import { Screen } from "../../components/screen";
import { useAccent } from "../../components/theme";
import { client } from "../../src/app-context";
import { loadCalendar } from "../../src/records/api";
import { formatYearMonth } from "../../src/records/format";
import { useRefresh } from "../../src/use-refresh";

export default function MembersScreen() {
  const accent = useAccent();
  const { yearMonth } = useLocalSearchParams<{ yearMonth: string }>();
  const { data, error, reload } = useRefresh(yearMonth, () => loadCalendar(client, yearMonth));

  return (
    <Screen title={`${formatYearMonth(yearMonth)}の支払額`} top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={error} onRetry={reload} stale={Boolean(data)} />
      {!data && !error ? <ActivityIndicator color={accent} /> : null}
      {data?.month ? <MemberTotals totals={data.month.memberTotals} /> : null}
    </Screen>
  );
}
