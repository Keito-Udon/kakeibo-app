import { StyleSheet, Text, View } from "react-native";

import { ApiError, NetworkError } from "../src/api/client";
import { InputError } from "../src/auth/session";
import { Button } from "./button";
import { colors } from "./theme";

// 通信できなかった場合は、再試行の操作も出す（015 Edge Cases）
export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  const known =
    error instanceof ApiError || error instanceof NetworkError || error instanceof InputError;
  return (
    <View style={styles.box}>
      <Text style={styles.text} accessibilityRole="alert">
        {known ? error.message : "処理に失敗しました"}
      </Text>
      {onRetry && error instanceof NetworkError ? (
        <Button title="再試行" variant="secondary" onPress={onRetry} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  text: { color: colors.danger, fontSize: 14 },
});
