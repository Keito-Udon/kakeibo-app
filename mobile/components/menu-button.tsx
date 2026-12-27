import { Ellipsis } from "lucide-react-native";
import { type ComponentRef, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors } from "./theme";

// Web版と同じ「…」のボタン（026 FR-001）。一覧を下に出すため、下端の位置を渡す
export function MenuButton({ onPress }: { onPress: (bottom: number) => void }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel="メニュー"
      onPress={() => ref.current?.measureInWindow((_x, y, _width, height) => onPress(y + height + 4))}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ellipsis size={20} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  pressed: { backgroundColor: colors.surface },
});
