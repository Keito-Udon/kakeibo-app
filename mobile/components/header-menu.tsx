import { type Href, router } from "expo-router";
import {
  ArrowLeftRight,
  FileText,
  KeyRound,
  Link2,
  LogIn,
  LogOut,
  type LucideIcon,
  Mail,
  Palette,
  ShieldCheck,
  UserCog,
  UserX,
  Users,
  Wallet,
} from "lucide-react-native";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { apiUrl, session } from "../src/app-context";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../src/contact";
import { LABEL_MAX_SCALE, menuWidth } from "../src/layout";
import { type MenuItem, menuItems } from "../src/menu";
import { THEMES } from "../src/theme/themes";
import { colors, themeStore, useTheme } from "./theme";

const ICONS: Record<MenuItem["id"], LucideIcon> = {
  deposits: Wallet,
  members: UserCog,
  invite: Link2,
  create: Users,
  join: LogIn,
  switch: ArrowLeftRight,
  theme: Palette,
  recovery: KeyRound,
  "delete-account": UserX,
  contact: Mail,
  terms: FileText,
  privacy: ShieldCheck,
  logout: LogOut,
};

// 右上の「…」の下に開く一覧。Web版と同じ見た目にする（026 FR-002, FR-003）
export function HeaderMenu({
  top,
  groupId,
  onClose,
  onGroupChange,
}: {
  top: number; // ボタンの下端（画面の上からの位置）
  groupId?: string;
  onClose: () => void;
  onGroupChange: () => void; // 別のグループの内容になる前に、前の内容を消してもらう
}) {
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();

  // 閉じてから移る。戻るとカレンダーになる
  const open = (href: Href) => {
    onClose();
    router.push(href);
  };
  const changeGroup = (href: Href) => {
    onGroupChange();
    open(href);
  };
  const openPage = (path: string) => {
    onClose();
    void Linking.openURL(`${apiUrl}${path}`);
  };

  // メールを作れない端末では、宛先を表示する
  const contact = () => {
    onClose();
    Linking.openURL(CONTACT_MAILTO).catch(() =>
      Alert.alert("問い合わせ・通報", `メールを開けませんでした。次の宛先に送ってください。\n${CONTACT_EMAIL}`),
    );
  };

  const actions: Record<Exclude<MenuItem["id"], "theme">, () => void> = {
    deposits: () => open({ pathname: "/deposits", params: { groupId } }),
    members: () => open({ pathname: "/members", params: { groupId } }),
    invite: () => open({ pathname: "/invite", params: { groupId } }),
    create: () => changeGroup("/group-new"),
    join: () => changeGroup("/group-join"),
    switch: () => changeGroup("/groups"),
    recovery: () => open("/recovery-code-new"),
    "delete-account": () => open("/delete-account"),
    contact,
    terms: () => openPage("/terms"),
    privacy: () => openPage("/privacy"),
    logout: () => void session.logout(),
  };

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="メニューを閉じる"
        onPress={onClose}
      />
      <View
        style={[
          styles.panel,
          {
            top,
            right: insets.right + 12,
            width: menuWidth(fontScale, width),
            maxHeight: height - top - insets.bottom - 8,
          },
        ]}
      >
        <ScrollView style={styles.scroll}>
          {menuItems(Boolean(groupId)).map(({ id, label }) => {
            const Icon = ICONS[id];
            const content = (
              <>
                <Icon size={16} color={colors.muted} />
                <Text style={styles.label}>{label}</Text>
              </>
            );
            if (id === "theme") {
              return (
                <View key={id}>
                  <View style={styles.item}>{content}</View>
                  <ThemePicker />
                </View>
              );
            }
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                onPress={actions[id]}
                style={({ pressed }) => [
                  styles.item,
                  id === "logout" && styles.separated,
                  pressed && styles.pressed,
                ]}
              >
                {content}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

// 色を選ぶとすぐに変わる。メニューは開いたままにする（022 US1）
function ThemePicker() {
  const current = useTheme();
  return (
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
              {selected ? <Text style={styles.check} maxFontSizeMultiplier={LABEL_MAX_SCALE}>
                  ✓
                </Text> : null}
            </View>
            <Text style={styles.themeName} maxFontSizeMultiplier={LABEL_MAX_SCALE}>{theme.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    shadowColor: "#000000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  scroll: { flexGrow: 0, borderRadius: 12 },
  item: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  separated: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.background },
  label: { flexShrink: 1, fontSize: 14, color: colors.text },
  themes: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 16, paddingBottom: 4 },
  theme: { width: "33%", minHeight: 56, alignItems: "center", justifyContent: "center", gap: 4 },
  swatch: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  check: { color: colors.onPrimary, fontSize: 18, fontWeight: "bold" },
  themeName: { fontSize: 10, color: colors.text },
});
