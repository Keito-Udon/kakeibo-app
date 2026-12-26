import { RecoveryCodePanel } from "../components/recovery-code-panel";
import { Screen } from "../components/screen";
import { session, useSessionState } from "../src/app-context";

export default function RecoveryCodeScreen() {
  const state = useSessionState();
  if (state.status !== "recoveryCode") return null;

  return (
    <Screen title="復旧コードを控えてください">
      <RecoveryCodePanel
        code={state.code}
        confirmTitle="はじめる"
        onConfirm={session.confirmRecoveryCode}
      />
    </Screen>
  );
}
