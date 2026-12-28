// 送信の番号（030）。Web版の lib/request-id.ts と同じ形にする
const part = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

export const newRequestId = () => `${Date.now().toString(36)}-${part()}${part()}`;
