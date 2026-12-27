import { Pressable, StyleSheet, View } from "react-native";

import { colors, useAccent } from "./theme";

// 三本線のボタン（021 FR-001）。押せると分かるように枠を付け、44×44を確保する
export function MenuButton({ onPress }: { onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="メニュー"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={[styles.line, { backgroundColor: accent }]} />
      <View style={[styles.line, { backgroundColor: accent }]} />
      <View style={[styles.line, { backgroundColor: accent }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.6 },
  line: { width: 22, height: 3, borderRadius: 2 },
});
