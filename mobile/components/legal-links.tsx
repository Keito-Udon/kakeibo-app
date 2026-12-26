import { Linking, StyleSheet, View } from "react-native";

import { apiUrl } from "../src/app-context";
import { Button } from "./button";

// 規約とポリシーは、Web版のページをSafariで開く（015 FR-007）
export function LegalLinks() {
  return (
    <View style={styles.row}>
      <Button title="利用規約" variant="link" onPress={() => void Linking.openURL(`${apiUrl}/terms`)} />
      <Button
        title="プライバシーポリシー"
        variant="link"
        onPress={() => void Linking.openURL(`${apiUrl}/privacy`)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: 24 },
});
