import { StyleSheet, Text, View } from "react-native";

import { ApiError, NetworkError } from "../src/api/client";
import { InputError } from "../src/auth/session";
import { Button } from "./button";
import { colors } from "./theme";

// 通信できなかった場合は、再試行の操作も出す（015 Edge Cases）
export function ErrorNotice({
  error,
  onRetry,
  stale = false,
}: {
  error: unknown;
  onRetry?: () => void;
  stale?: boolean; // 前に取得した内容を表示したままの場合（030 US2）
}) {
  if (!error) return null;
  const known =
    error instanceof ApiError || error instanceof NetworkError || error instanceof InputError;
  // 通信できなかった場合と、サーバー側の失敗は、やり直せる
  const retryable =
    error instanceof NetworkError || (error instanceof ApiError && error.status >= 500);
  return (
    <View style={styles.box}>
      <Text style={styles.text} accessibilityRole="alert">
        {known ? error.message : "処理に失敗しました"}
      </Text>
      {stale ? <Text style={styles.text}>表示は最新でない可能性があります</Text> : null}
      {onRetry && retryable ? (
        <Button title="再試行" variant="secondary" onPress={onRetry} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  text: { color: colors.danger, fontSize: 14 },
});
