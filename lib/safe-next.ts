// ログインや登録の後の移動先。外部へ誘導されないように、招待の画面だけを許す（011 FR-004）
export function safeNextPath(value: unknown): string {
  return typeof value === "string" && /^\/invite\/[A-Za-z0-9-]{1,100}$/.test(value) ? value : "/";
}

// ログインと登録の画面を行き来しても、移動先を引き継ぐ
export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}
