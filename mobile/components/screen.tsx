import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "./theme";

// 切り欠きとキーボードで、入力欄やボタンが隠れないようにする（015 FR-008）
export function Screen({
  title,
  subtitle,
  children,
  top = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  top?: boolean; // 一覧やカレンダーは、上に詰めて横幅を広く使う
}) {
  return (
    <SafeAreaView style={styles.fill}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView contentContainerStyle={[styles.content, top && styles.top]} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 16 },
  top: { justifyContent: "flex-start", padding: 12 },
  header: { alignItems: "center", gap: 4, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, textAlign: "center" },
});
