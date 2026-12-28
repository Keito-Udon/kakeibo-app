// 送信の番号（030）。同じ番号の送り直しは、サーバーが1件にまとめる。秘密ではないので乱数でよい。
// crypto.randomUUID は、暗号化していない接続のブラウザとアプリでは使えない（research.md #1）
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{16,64}$/;

const part = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

export const newRequestId = () => `${Date.now().toString(36)}-${part()}${part()}`;
