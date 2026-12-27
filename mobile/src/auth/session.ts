// ログインの状態（015 data-model.md）。画面の部品は使わない
import type { Client, Tokens } from "../api/client";

export type SessionState =
  | { status: "loading" }
  | { status: "signedOut"; reason?: string }
  | { status: "recoveryCode"; code: string }
  | { status: "signedIn" };

// 初回起動の目印。iPhoneのキーチェーンは、アプリを消しても残る（research.md #4）
export type InstallMarker = { exists(): boolean; create(): void };

// 送る前に断る理由。条件の確認はサーバーに任せ、空欄だけを見る（research.md #6）
export class InputError extends Error {}

function required(message: string, ...values: string[]) {
  if (values.some((value) => !value.trim())) throw new InputError(message);
}

export function createSession({ client, marker }: { client: Client; marker: InstallMarker }) {
  let state: SessionState = { status: "loading" };
  const listeners = new Set<() => void>();

  function set(next: SessionState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  client.onSignedOut((reason) => set({ status: "signedOut", reason }));

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    async start() {
      try {
        if (!marker.exists()) {
          await client.endSession();
          marker.create();
        }
        set({ status: (await client.hasTokens()) ? "signedIn" : "signedOut" });
      } catch {
        // 保管場所が読めない場合は、ログインし直してもらう
        set({ status: "signedOut" });
      }
    },

    async login(loginId: string, password: string) {
      required("ログインIDとパスワードを入力してください", loginId, password);
      const tokens = await client.request<Tokens>(
        "POST",
        "/auth/login",
        { loginId: loginId.trim(), password },
        { auth: false },
      );
      await client.startSession(tokens);
      set({ status: "signedIn" });
    },

    async signup(displayName: string, loginId: string, password: string) {
      required(
        "ニックネーム、ログインID、パスワードを入力してください",
        displayName,
        loginId,
        password,
      );
      const { recoveryCode, ...tokens } = await client.request<Tokens & { recoveryCode: string }>(
        "POST",
        "/auth/signup",
        { displayName, loginId: loginId.trim(), password },
        { auth: false },
      );
      await client.startSession(tokens);
      set({ status: "recoveryCode", code: recoveryCode });
    },

    confirmRecoveryCode() {
      if (state.status === "recoveryCode") set({ status: "signedIn" });
    },

    // 鍵は発行されないので、新しいコードを控えた後にログインする
    async resetPassword(loginId: string, code: string, password: string): Promise<string> {
      required("ログインID、復旧コード、新しいパスワードを入力してください", loginId, code, password);
      const { recoveryCode } = await client.request<{ recoveryCode: string }>(
        "POST",
        "/auth/password-reset",
        { loginId: loginId.trim(), recoveryCode: code.trim(), password },
        { auth: false },
      );
      return recoveryCode;
    },

    // サーバーがすべての端末のログインを無効にするので、端末の鍵を消すだけでよい（018 research.md #1）
    async deleteAccount(password: string) {
      if (!password) throw new InputError("パスワードを入力してください");
      await client.request("DELETE", "/me", { password });
      await client.endSession();
      set({ status: "signedOut", reason: "アカウントを削除しました" });
    },

    async logout() {
      const refreshToken = await client.endSession();
      set({ status: "signedOut" });
      if (!refreshToken) return;
      // 伝えられなくても、端末の鍵はもう消えている（FR-004）
      await client
        .request("POST", "/auth/logout", { refreshToken }, { auth: false })
        .catch(() => {});
    },
  };
}

export type Session = ReturnType<typeof createSession>;
