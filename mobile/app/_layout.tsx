import { Stack } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { colors, useAccent } from "../components/theme";
import { session, useSessionState } from "../src/app-context";

const HOME = { signedOut: "login", recoveryCode: "recovery-code", signedIn: "index" } as const;

export default function RootLayout() {
  const accent = useAccent();
  const { status } = useSessionState();

  useEffect(() => {
    void session.start();
  }, []);

  if (status === "loading") {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  // ログインの状態ごとに、開ける画面を分ける
  const home = HOME[status];
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={status === "signedOut"} redirectTo={home}>
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
        <Stack.Protected guard={status === "recoveryCode"} redirectTo={home}>
          <Stack.Screen name="recovery-code" />
        </Stack.Protected>
        <Stack.Protected guard={status === "signedIn"} redirectTo={home}>
          <Stack.Screen name="index" />
          <Stack.Screen name="group-new" />
          <Stack.Screen name="groups" />
          <Stack.Screen name="group-join" />
          <Stack.Screen name="invite" />
          <Stack.Screen name="day/[date]" />
          <Stack.Screen name="expense" />
          <Stack.Screen name="budget/[yearMonth]" />
          <Stack.Screen name="deposits" />
          <Stack.Screen name="deposit" />
          <Stack.Screen name="spending/[yearMonth]" />
          <Stack.Screen name="members" />
          <Stack.Screen name="recovery-code-new" />
          <Stack.Screen name="delete-account" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", backgroundColor: colors.background },
});
