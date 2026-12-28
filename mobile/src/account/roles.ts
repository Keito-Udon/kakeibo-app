// メンバーごとに出す、役割を変える操作（027）。画面の部品は使わない
export type Role = "ADMIN" | "MEMBER";

// 返すのは変えた後の役割。出せる操作がなければ null。自分は変えられない
export function roleAction(isAdmin: boolean, role: Role, isSelf: boolean): Role | null {
  if (!isAdmin || isSelf) return null;
  return role === "ADMIN" ? "MEMBER" : "ADMIN";
}
