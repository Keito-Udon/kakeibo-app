import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors, useAccent } from "./theme";

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "link";
}) {
  const accent = useAccent();
  const inactive = loading || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        variant === "primary" && { backgroundColor: accent },
        (pressed || inactive) && styles.faded,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? colors.onPrimary : accent} />
      ) : (
        <Text
          style={[styles.text, variant === "primary" ? styles.onPrimary : { color: accent }]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  primary: {},
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  link: { minHeight: 44 },
  faded: { opacity: 0.6 },
  text: { fontSize: 16, fontWeight: "600" },
  onPrimary: { color: colors.onPrimary },
});
