// 条件「専用の札」：採点札のうち専用のカテゴリを持つ札が N 枚以上（taaaam様専用）
export default {
  name: '専用の札',
  kind: 'if',
  text: '採点札のうち「専用」のカテゴリを持つ札が N 枚以上（0 は一度に出せる上限の枚数。taaaam様専用）',
  args: 'int',
  test: (E, a) => {
    const cat = E.B?.guestState?.専用;
    if (!cat) return false;
    // 0 は「一度に出せる上限の枚数」（稽古場で上限が増えれば、それに合わせて増える）
    const need = a === 0 ? Math.max(1, E.B?.maxPlayBase ?? E.B?.maxPlay ?? 5) : a;
    return (E.sc?.scored || []).filter((c) => E.env.api.cardView(c, E.env.balance).cats.includes(cat)).length >= need;
  },
};
