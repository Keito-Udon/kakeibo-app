import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { BudgetForm } from "../components/budget-form";
import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { DailyTip } from "../components/daily-tip";
import { HeaderMenu } from "../components/header-menu";
import { MemberTotals } from "../components/member-totals";
import { MenuButton } from "../components/menu-button";
import { MonthGrid } from "../components/month-grid";
import { MonthSwitcher } from "../components/month-switcher";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import { client } from "../src/app-context";
import { HEADLINE_MAX_SCALE, isLargeText } from "../src/layout";
import { loadCalendar } from "../src/records/api";
import { todayJst } from "../src/records/dates";
import { formatYen } from "../src/records/format";
import { useRefresh } from "../src/use-refresh";

const TOP_MEMBERS = 5; // 012

export default function CalendarScreen() {
  const accent = useAccent();
  const large = isLargeText(useWindowDimensions().fontScale); // 029
  const today = todayJst();
  const [yearMonth, setYearMonth] = useState(today.slice(0, 7));
  const { data, error, reload, reset } = useRefresh(yearMonth, () =>
    loadCalendar(client, yearMonth),
  );
  const group = data?.group;
  const month = data?.month;

  const [menuTop, setMenuTop] = useState<number | null>(null); // null は閉じている

  // グループが変わる間に前の内容が見えないように、消してから読み直す
  const clear = () => {
    reset();
    reload();
  };

  return (
    <Screen
      title={group?.name ?? "さいふの輪"}
      top
      bar={
        <View style={[styles.bar, large && styles.barLarge]}>
          <DailyTip date={today} />
          <MenuButton onPress={setMenuTop} />
        </View>
      }
      overlay={
        menuTop !== null ? (
          <HeaderMenu
            top={menuTop}
            groupId={group?.id}
            onClose={() => setMenuTop(null)}
            onGroupChange={clear}
          />
        ) : null
      }
    >
      <ErrorNotice error={error} onRetry={reload} stale={Boolean(data)} />
      {!data && !error ? <ActivityIndicator color={accent} /> : null}
      {data && !group ? (
        <>
          <Text style={styles.note}>
            グループにまだ参加していません。作成するか、招待リンクで参加してください。
          </Text>
          <Button title="グループを作成" onPress={() => router.push("/group-new")} />
          <Button
            title="招待リンクで参加"
            variant="secondary"
            onPress={() => router.push("/group-join")}
          />
        </>
      ) : null}
      {group && month?.needsBudgetDecision ? (
        <>
          <Text style={styles.note}>最初に、今月の予算を決めてください。</Text>
          <BudgetForm groupId={group.id} yearMonth={today.slice(0, 7)} onSaved={reload} />
        </>
      ) : null}
      {group && !month?.needsBudgetDecision ? (
        <>
          <MonthSwitcher
            yearMonth={yearMonth}
            onChange={setYearMonth}
            onPressTitle={
              month?.budgetEditable
                ? () =>
                    router.push({
                      pathname: "/budget/[yearMonth]",
                      params: { yearMonth, groupId: group.id },
                    })
                : undefined
            }
          />
          {month ? (
            <View style={styles.summary}>
              {month.useBudget ? (
                <Text style={styles.label} maxFontSizeMultiplier={HEADLINE_MAX_SCALE}>
                  {month.remaining === null ? "予算なし" : "残額 "}
                  {month.remaining === null ? null : (
                    <Text
                      style={[styles.big, month.remaining < 0 && styles.over]}
                      maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
                    >
                      {formatYen(month.remaining)}
                    </Text>
                  )}
                </Text>
              ) : null}
              {month.balance !== null ? (
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
                  onPress={() =>
                    router.push({ pathname: "/deposits", params: { groupId: group.id } })
                  }
                >
                  財布の残高{" "}
                  <Text
                    style={[!month.useBudget && styles.big, month.balance < 0 && styles.over]}
                    maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
                  >
                    {formatYen(month.balance)}
                  </Text>
                </Text>
              ) : null}
            </View>
          ) : null}
          <MonthGrid
            yearMonth={yearMonth}
            marked={today}
            amounts={month?.dailyTotals ?? {}}
            onPress={(date) =>
              router.push({ pathname: "/day/[date]", params: { date, groupId: group.id } })
            }
          />
          {/* 左に支払額の割合、右に支出の追加（021 FR-003, FR-005） */}
          <View style={[styles.actions, large && styles.actionsLarge]}>
            <View style={[styles.totals, large && styles.totalsLarge]}>
              {month ? <MemberTotals totals={month.memberTotals.slice(0, TOP_MEMBERS)} /> : null}
              {month && month.memberTotals.length > TOP_MEMBERS ? (
                <Button
                  title={`全員を見る(${month.memberTotals.length}人)`}
                  variant="link"
                  onPress={() =>
                    router.push({ pathname: "/spending/[yearMonth]", params: { yearMonth } })
                  }
                />
              ) : null}
            </View>
            <View style={large ? null : styles.add}>
              <Button
                title="支出を追加"
                onPress={() =>
                  router.push({ pathname: "/expense", params: { groupId: group.id, date: today } })
                }
              />
            </View>
          </View>
          {/* 広告の帯を置く予定の空白（021 FR-004） */}
          <View style={styles.adSpace} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  totals: { flex: 1, gap: 8 },
  add: { width: 128 },
  barLarge: { alignItems: "flex-start" },
  actionsLarge: { flexDirection: "column", alignItems: "stretch" },
  totalsLarge: { flex: 0 },
  adSpace: { height: 50 },
  note: { fontSize: 14, color: colors.muted, textAlign: "center" },
  summary: { alignItems: "center", gap: 4 },
  label: { fontSize: 15, color: colors.muted },
  big: { fontSize: 30, fontWeight: "bold", color: colors.text },
  over: { color: colors.danger },
});
