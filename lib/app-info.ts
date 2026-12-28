// アプリと運営者の情報（013 FR-006, FR-013）。アプリ名は mobile/app.json の name と同じにする
export const APP_NAME = "さいふの輪";
export const OPERATOR_NAME = "udon";
export const CONTACT_EMAIL = "m.keitoudon@gmail.com";
// 問い合わせ・通報（025 FR-006）。件名だけを入れる。mobile/src/contact.ts と同じ内容にする
export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("さいふの輪 問い合わせ・通報")}`;
// 規約やポリシーの内容を変えたら、この日付も直す
export const LEGAL_UPDATED_AT = "2026年12月27日";
