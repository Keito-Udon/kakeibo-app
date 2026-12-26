// 鍵の置き場所（キーチェーン）と、初回起動の目印（015 research.md #4）
import { File, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";

import type { TokenStore, Tokens } from "../api/client";
import type { InstallMarker } from "./session";

const KEY = "kakeibo.tokens";
// 端末のロック中は読めず、別の端末への復元もしない
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const tokenStore: TokenStore = {
  async load() {
    const value = await SecureStore.getItemAsync(KEY, OPTIONS);
    return value ? (JSON.parse(value) as Tokens) : null;
  },
  save: (tokens) => SecureStore.setItemAsync(KEY, JSON.stringify(tokens), OPTIONS),
  clear: () => SecureStore.deleteItemAsync(KEY, OPTIONS),
};

const markerFile = () => new File(Paths.document, "installed");

export const installMarker: InstallMarker = {
  exists: () => markerFile().exists,
  create: () => markerFile().create(),
};
