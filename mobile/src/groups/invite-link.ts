// 貼り付けた文字から、招待の値を読み取る（016 research.md #2）。貼られた接続先には通信しない
export function parseInviteToken(text: string): string | null {
  const inUrl = /\/invite\/([A-Za-z0-9_-]+)/.exec(text);
  if (inUrl) return inUrl[1];
  const value = text.trim();
  return /^[A-Za-z0-9-]{16,}$/.test(value) ? value : null;
}
