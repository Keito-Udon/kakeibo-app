// メニューの項目（026 contracts/menu.md）。画面の部品は使わない
export type MenuItem = {
  id:
    | "deposits"
    | "members"
    | "invite"
    | "create"
    | "join"
    | "switch"
    | "theme"
    | "recovery"
    | "delete-account"
    | "contact"
    | "terms"
    | "privacy"
    | "logout";
  label: string;
  needsGroup?: boolean;
};

export const MENU_ITEMS: readonly MenuItem[] = [
  { id: "deposits", label: "入金", needsGroup: true },
  { id: "members", label: "メンバー", needsGroup: true },
  { id: "invite", label: "招待リンク", needsGroup: true },
  { id: "create", label: "グループ作成" },
  { id: "join", label: "招待リンクで参加" },
  { id: "switch", label: "グループ切り替え", needsGroup: true },
  { id: "theme", label: "テーマ色" },
  { id: "recovery", label: "復旧コード" },
  { id: "delete-account", label: "アカウントの削除" },
  { id: "contact", label: "問い合わせ・通報" },
  { id: "terms", label: "利用規約" },
  { id: "privacy", label: "プライバシーポリシー" },
  { id: "logout", label: "ログアウト" },
];

export const menuItems = (hasGroup: boolean) =>
  MENU_ITEMS.filter((item) => hasGroup || !item.needsGroup);
