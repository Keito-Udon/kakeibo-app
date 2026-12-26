// アプリ全体で1つだけ持つ、通信とログインの状態
import Constants from "expo-constants";
import { useSyncExternalStore } from "react";

import { createClient } from "./api/client";
import { resolveApiUrl } from "./api/url";
import { createSession } from "./auth/session";
import { installMarker, tokenStore } from "./auth/storage";

export const apiUrl = resolveApiUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  isDev: __DEV__,
  hostUri: Constants.expoConfig?.hostUri,
});

export const client = createClient({
  baseUrl: apiUrl,
  fetch: (url, init) => fetch(url, init),
  store: tokenStore,
});

export const session = createSession({ client, marker: installMarker });

export const useSessionState = () => useSyncExternalStore(session.subscribe, session.getState);
