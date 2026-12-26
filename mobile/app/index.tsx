import { StyleSheet, Text, View } from "react-native";

// 015 T003: iPhoneで開けることを確かめるための仮の画面
export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>共有家計簿</Text>
      <Text>アプリの準備ができました</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  title: { fontSize: 24, fontWeight: "bold" },
});
