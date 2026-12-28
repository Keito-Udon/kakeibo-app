import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

import { HEADLINE_MAX_SCALE } from "../src/layout";
import { Button } from "./button";
import { colors, useAccent } from "./theme";

// 復旧コードは、この画面でしか表示できない。控えたことを確認してから進む（015 FR-006）
export function RecoveryCodePanel({
  code,
  confirmTitle,
  onConfirm,
}: {
  code: string;
  confirmTitle: string;
  onConfirm: () => void;
}) {
  const accent = useAccent();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <View style={styles.panel}>
      <Text style={styles.code} selectable maxFontSizeMultiplier={HEADLINE_MAX_SCALE}>
        {code}
      </Text>
      <Button
        title={copied ? "写しました" : "コードを写す"}
        variant="secondary"
        onPress={() => void Clipboard.setStringAsync(code).then(() => setCopied(true))}
      />
      <Text style={styles.note}>
        パスワードを忘れたときに必要です。このコードは二度と表示されません。パスワードとコードの両方をなくすと、アカウントに戻れません。
      </Text>
      <View style={styles.confirm}>
        <Switch
          value={saved}
          onValueChange={setSaved}
          accessibilityLabel="コードを控えました"
          trackColor={{ true: accent }}
        />
        <Text style={styles.confirmText}>コードを控えました</Text>
      </View>
      <Button title={confirmTitle} disabled={!saved} onPress={onConfirm} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 16 },
  code: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: colors.surface,
    textAlign: "center",
    fontSize: 20,
    fontFamily: "Menlo",
    fontWeight: "bold",
    color: colors.text,
  },
  note: { fontSize: 14, color: colors.muted },
  confirm: { flexDirection: "row", alignItems: "center", gap: 12 },
  confirmText: { flexShrink: 1, fontSize: 16, color: colors.text },
});
