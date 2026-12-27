import { tooLarge } from "@/lib/api/error";

// 受け付ける送信の大きさ（020 FR-004、research.md #5）
export const MAX_BODY_BYTES = 100 * 1024;

// 打ち切らずに読み捨てる量の上限。途中で打ち切ると接続が切れ、断る理由が相手に届かない
const DRAIN_BYTES = 1024 * 1024;

// 長さの申告がない送信にも効くように、少しずつ読みながら数える。超えた分は持たない
export async function readText(request: Request): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size <= MAX_BODY_BYTES) {
      text += decoder.decode(value, { stream: true });
    } else if (size > DRAIN_BYTES) {
      await reader.cancel();
      break;
    }
  }
  if (size > MAX_BODY_BYTES) throw tooLarge();
  return text + decoder.decode();
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await readText(request);
  try {
    const body: unknown = JSON.parse(text);
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
