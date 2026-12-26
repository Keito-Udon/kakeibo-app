// 接続先のサーバー（015 research.md #3）
type Options = { envUrl?: string; isDev: boolean; hostUri?: string };

export function resolveApiUrl({ envUrl, isDev, hostUri }: Options): string {
  const url = envUrl?.trim().replace(/\/+$/, "");
  if (url) {
    if (!isDev && !url.startsWith("https://")) {
      throw new Error("本番の接続先は https:// にしてください");
    }
    return url;
  }
  // 開発中は、Expo Go が接続しているパソコンで Web版が動いている
  const host = hostUri?.split(":")[0];
  if (isDev && host) return `http://${host}:3000`;
  throw new Error("接続先が指定されていません");
}
