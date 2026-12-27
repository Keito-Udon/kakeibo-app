import { type Href, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { client, session } from "../src/app-context";
import { type Home, loadHome, selectGroup } from "../src/groups/api";
import { THEMES } from "../src/theme/themes";
import { useSubmit } from "../src/use-submit";
import { Button } from "./button";
import { ErrorNotice } from "./error-notice";
import { LegalLinks } from "./legal-links";
import { colors, themeStore, useTheme } from "./theme";

const DURATION_MS = 200;

// カレンダーの上に右から重ねるメニュー（021 FR-002）。開くたびに作り直して、所属を読み直す
export function SideMenu({
  groupId,
  onClose,
  onGroupChange,
}: {
  groupId?: string; // 表示中のグループ。読み込みを待たずに項目を出すために受け取る
  onClose: () => void;
  onGroupChange: () => void; // 別のグループの内容になる前に、前の内容を消してもらう
}) {
  const accent = useTheme().color;
  const [home, setHome] = useState<Home | null>(null);
  const { run, busy, error } = useSubmit();
  const width = Math.min(useWindowDimensions().width * 0.8, 360);
  const progress = useRef(new Animated.Value(0)).current;

  const slide = (toValue: number, done?: () => void) =>
    Animated.timing(progress, { toValue, duration: DURATION_MS, useNativeDriver: true }).start(done);
  const close = () => slide(0, onClose);

  const reload = () => void run(async () => setHome(await loadHome(client)));

  useEffect(() => {
    slide(1);
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 閉じてから移る。戻るとカレンダーになる
  const open = (href: Href) => {
    onClose();
    router.push(href);
  };

  const switchTo = (nextId: string) =>
    void run(async () => {
      try {
        await selectGroup(client, nextId);
      } catch (caught) {
        setHome(await loadHome(client));
        throw caught;
      }
      onGroupChange();
      onClose();
    });

  const current = home ? home.current?.id : groupId;

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.shade, { opacity: progress }]}>
        <Pressable
          style={styles.fill}
          accessibilityRole="button"
          accessibilityLabel="メニューを閉じる"
          onPress={close}
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          {
            width,
            transform: [
              {
                translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }),
              },
            ],
          },
        ]}
      >
        <SafeAreaView style={styles.fill} edges={["top", "bottom", "right"]}>
          <ScrollView contentContainerStyle={styles.content}>
            <Button title="閉じる" variant="link" onPress={close} />
            {home ? <Text style={styles.name}>{home.displayName}さん</Text> : null}
            {busy && !home ? <ActivityIndicator color={accent} /> : null}
            <ErrorNotice error={error} onRetry={reload} />
            {current ? (
              <>
                <Button
                  title="入金と財布の残高"
                  variant="link"
                  onPress={() => open({ pathname: "/deposits", params: { groupId: current } })}
                />
                <Button
                  title="メンバー"
                  variant="link"
                  onPress={() => open({ pathname: "/members", params: { groupId: current } })}
                />
                <Button
                  title="招待する"
                  variant="link"
                  onPress={() => open({ pathname: "/invite", params: { groupId: current } })}
                />
              </>
            ) : null}
            {home && home.groups.length > 1 ? (
              <View style={styles.switcher}>
                <Text style={styles.heading}>グループの切り替え</Text>
                {home.groups.map((group) => (
                  <Button
                    key={group.id}
                    title={group.id === current ? `✓ ${group.name}` : group.name}
                    variant="link"
                    disabled={busy || group.id === current}
                    onPress={() => switchTo(group.id)}
                  />
                ))}
              </View>
            ) : null}
            <Button
              title="グループを作成"
              variant="link"
              onPress={() => {
                onGroupChange();
                open("/group-new");
              }}
            />
            <Button
              title="招待リンクで参加"
              variant="link"
              onPress={() => {
                onGroupChange();
                open("/group-join");
              }}
            />
            <ThemePicker />
            <Button title="復旧コードの作り直し" variant="link" onPress={() => open("/recovery-code-new")} />
            <Button title="アカウントの削除" variant="link" onPress={() => open("/delete-account")} />
            <Button title="ログアウト" variant="link" onPress={() => void session.logout()} />
            <LegalLinks />
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

// 色を選ぶとすぐに変わる。メニューは開いたままにする（022 US1）
function ThemePicker() {
  const current = useTheme();
  return (
    <View style={styles.switcher}>
      <Text style={styles.heading}>テーマ色</Text>
      <View style={styles.themes}>
        {THEMES.map((theme) => {
          const selected = theme.id === current.id;
          return (
            <Pressable
              key={theme.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={theme.label}
              style={styles.theme}
              onPress={() => void themeStore.select(theme.id)}
            >
              <View style={[styles.swatch, { backgroundColor: theme.color }]}>
                {/* 色だけに頼らず、印でも分かるようにする */}
                {selected ? <Text style={styles.check}>✓</Text> : null}
              </View>
              <Text style={styles.themeName}>{theme.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  themes: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  theme: { minWidth: 44, minHeight: 56, alignItems: "center", gap: 4 },
  swatch: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  check: { color: colors.onPrimary, fontSize: 18, fontWeight: "bold" },
  themeName: { fontSize: 10, color: colors.text },
  fill: { flex: 1 },
  shade: { backgroundColor: "rgba(0, 0, 0, 0.4)" },
  panel: { position: "absolute", top: 0, bottom: 0, right: 0, backgroundColor: colors.background },
  content: { padding: 16, gap: 12 },
  name: { fontSize: 18, fontWeight: "bold", color: colors.text, textAlign: "center" },
  switcher: { gap: 8 },
  heading: { fontSize: 14, fontWeight: "600", color: colors.text },
});
