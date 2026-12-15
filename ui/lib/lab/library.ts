import guides from '../../../data/fraud_knowledge.json'
import reports from '../../../data/news_cases.json'

// These short, editorial descriptions are search aids, never presented as news or quotations.
const aliases: Record<string, string> = {
  刷单返利: '网店让人动手指赚零花钱，开始到账几块，后来要自己先出钱补足订单再拿回本金。',
  冒充公检法: '有人冒充办案人员，要求只听他指挥，不准和家人联系，让学生把存款交给他保管。',
  冒充电商客服: '购物售后以取消订阅扣款为由，借视频会议看手机里的银行卡操作。',
  注销校园贷: '以前学生时期的借款没结清，声称信用会有污点，要求借新的钱。',
  门票交易: '热门表演座位订不到，卖家称先给定金才能出票，付款后还要再补钱。',
  游戏交易: '交易区出售道具，买家付了钱却取不出来，平台要求交一笔钱解锁。',
  兼职招聘: '工作报到前先掏钱买制服、上岗学习或预交材料费。',
  冒充熟人: '朋友或室友手机坏了换了号码，称在医院急需借钱，不方便接电话，让把钱给另一个人。',
  教育培训退费: '上过课的培训机构有剩余学费可退，要求在另一个应用里缴费后领取。',
  奖助学金: '学校资助名额快截止，要提交收款卡和短信里的数字或先缴一笔钱才能领补贴。',
  粉丝福利: '追星福利群，偶像签名和限量礼品要求先购买商品或提供账号。',
  虚假投资: '有人推荐跟着老师买基金，承诺天天有收益，想取款时要再投一笔。',
}
export const library = [
  ...guides.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    text: g.text,
    terms: g.keywords,
    source: '明辨知识库',
    caseId: '',
  })),
  ...reports.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    text: r.summary,
    terms: r.tags,
    source: r.source,
    caseId: r.id,
  })),
]
export const documents = library.flatMap((d) => {
  const title = d.category + '。' + d.title + '。' + d.text
  return aliases[d.id] ? [title, aliases[d.id]] : [title]
})
export const layout = library.map((d) => (aliases[d.id] ? 2 : 1))
export const weightsHash = '15b717c382bcb518ba457b93ea6850ede7f4f1cd8937454aa06972366cd19bcc'
// A lone generic verb such as “冻结” should not recommend an unrelated case.
const generic = new Set([
  '冻结',
  '保证金',
  '客服',
  '验证码',
  '退款',
  '任务',
  '提现',
  '押金',
  '二维码',
  '警察',
  '公安',
  '直接转账',
  '核实',
  '屏幕共享',
  '银行卡',
])
export function lexical(text: string) {
  return library.map((item, index) => {
    const terms = item.terms.filter((k) => text.includes(k))
    const mass = terms.reduce((n, k) => n + (generic.has(k) ? 0.45 : k.length > 2 ? 1.4 : 1), 0)
    return { item, index, terms, mass }
  })
}
// Keep each public source only once. Generic emergency references should not displace
// a case with specific evidence. Below the cutoff the UI explicitly reports no match.
export function retrieve(text: string, scores?: number[]) {
  const ranked = lexical(text)
    .map((row) => {
      const similarity = scores?.[row.index] || 0
      const general = ['应急处置', '安全操作', '核验渠道'].includes(row.item.category)
      const rank =
        (scores ? similarity : 0) + Math.min(row.mass, 4) * (scores ? 0.046 : 1) - (general ? 0.07 : 0)
      return { ...row, similarity, rank }
    })
    .filter((r) =>
      scores ? (r.similarity >= 0.48 || r.mass >= 0.85) && r.rank >= 0.43 : r.mass >= 0.85,
    )
    .sort((a, b) => b.rank - a.rank)
  const first = ranked[0]
  if (!first) return []
  const related = ranked.find(
    (r) => r.item.category === first.item.category && !!r.item.caseId !== !!first.item.caseId,
  )
  const picks = related ? [first, related] : [first]
  const rest = ranked.find(
    (r) =>
      !picks.includes(r) &&
      r.item.category !== first.item.category &&
      (r.mass >= 2 || (r.mass >= 0.85 && r.rank >= first.rank - 0.05)),
  )
  if (rest) picks.push(rest)
  return picks
}
