// 控えのファイルの名前と、古いものの判定（031）
const PATTERN = /^kakeibo-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.dump(\.json)?$/;
const KEEP_DAYS = 30; // NF-11。プライバシーポリシーの「30日以内にバックアップからも消えます」

export const backupName = (now: Date) =>
  `kakeibo-${now.toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}.dump`;

// 控えの日時（世界標準時）。控えでなければ null
export function takenAt(name: string): Date | null {
  const m = PATTERN.exec(name);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])) : null;
}

export const latest = (names: string[]) =>
  names.filter((n) => takenAt(n) && n.endsWith(".dump")).sort().at(-1) ?? null;

export function expired(names: string[], now: Date) {
  const limit = now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  return names.filter((n) => (takenAt(n)?.getTime() ?? Infinity) < limit);
}
