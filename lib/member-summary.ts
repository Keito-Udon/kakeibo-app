// カレンダーに出す件数（012 FR-001）
export const TOP_MEMBER_COUNT = 5;

// 多い順に並んだ支払額を、表示する上位と、残りの件数・合計に分ける
export function splitMemberTotals<T extends { amount: number }>(totals: T[]) {
  const others = totals.slice(TOP_MEMBER_COUNT);
  return {
    top: totals.slice(0, TOP_MEMBER_COUNT),
    rest:
      others.length === 0
        ? null
        : { count: others.length, amount: others.reduce((sum, m) => sum + m.amount, 0) },
  };
}
