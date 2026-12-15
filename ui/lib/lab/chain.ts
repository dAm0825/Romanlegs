import { classify } from '../triage'
import { emergencySteps } from '../safety'
import type { Fragment } from './bridge'
import type { Topic } from '../topics'

export const examples: { name: string; topic: Topic; rows: Fragment[] }[] = [
  {
    name: '兼职返现',
    topic: 'part-time',
    rows: [
      { channel: '群聊', text: '同学，有空帮小店点几个小红心吗？在宿舍就能做。' },
      { channel: '聊天', text: '刚才的 12 元小费收到了吧？后面还有三笔。' },
      { channel: '网页', text: '请先用自己的钱补齐 680 元，做完可以一次取出来。' },
      { channel: '来电', text: '最后五分钟！超时本金就会被冻结，别跟老师说。' },
    ],
  },
  {
    name: '助学金通知',
    topic: 'scholarship',
    rows: [
      { channel: '短信', text: '同学你好，我是资助中心的老师。你的助学金有一项材料待补。' },
      { channel: '群聊', text: '今天截止，错过名额就顺延到下学期。' },
      { channel: '二维码', text: '扫码打开的网页要求填写校园网密码和短信验证码。' },
      { channel: '聊天', text: '不要联系辅导员，先交 200 元保证金，认证通过会退。' },
    ],
  },
  {
    name: '室友求助',
    topic: 'voice',
    rows: [
      { channel: '聊天', text: '我是你室友，手机摔坏了，临时换了个号。' },
      { channel: '来电', text: '听得出来是我吧？我在医院，这里太吵了，别给我打电话。' },
      { channel: '聊天', text: '先帮我转 800 元给这个人，回学校我就还你。' },
      { channel: '聊天', text: '马上要缴费了，别告诉其他人。' },
    ],
  },
  {
    name: '退款来电',
    topic: 'customer',
    rows: [
      { channel: '来电', text: '我是售后客服，您上周下单的耳机有质量问题，可以退款。' },
      { channel: '短信', text: '订单理赔已受理。请留意工作人员发来的会议邀请。' },
      { channel: '聊天', text: '请开启屏幕共享，我教你查收退款。' },
      { channel: '来电', text: '现在把短信里的验证码念给我，不然就会自动扣费。' },
    ],
  },
]
type Stage =
  | 'stop'
  | 'exposed'
  | 'money'
  | 'access'
  | 'isolate'
  | 'pressure'
  | 'contact'
  | 'bait'
  | 'identity'
  | 'notice'
  | 'ordinary'
  | 'redirect'
export const stages: Record<Stage, { label: string; hint: string; tint: string; critical?: boolean }> = {
  stop: { label: '疑似已付款', hint: emergencySteps.money[0], tint: 'danger', critical: true },
  exposed: { label: '信息可能泄露', hint: emergencySteps.access[0], tint: 'danger', critical: true },
  money: {
    label: '要求付款',
    hint: '不要先垫钱或转账。用你自己找到的电话核对收款人和用途。',
    tint: 'danger',
    critical: true,
  },
  access: {
    label: '索要权限',
    hint: '不要共享屏幕或提供密码、验证码。通过原有官方入口检查业务状态。',
    tint: 'danger',
    critical: true,
  },
  isolate: {
    label: '阻止核实',
    hint: '别让对方决定你能联系谁。暂停对话，自己找本人、老师或官方渠道确认。',
    tint: 'orange',
    critical: true,
  },
  pressure: {
    label: '制造紧迫感',
    hint: '对方在压缩你的判断时间。先退出对话，确认期限是否真实。',
    tint: 'orange',
  },
  redirect: {
    label: '引导跳转',
    hint: '不使用发来的入口。通过原平台或校园门户查找相同业务。',
    tint: 'orange',
    critical: true,
  },
  contact: {
    label: '建立联系',
    hint: '先核实活动和对方身份，不要仅凭群内的推荐决定是否参加。',
    tint: 'sky',
  },
  bait: {
    label: '小额利诱',
    hint: '到账截图或首笔小额回款，只能说明这一步，无法保证整笔交易。',
    tint: 'iris',
  },
  identity: { label: '自报身份', hint: '姓名、头像、熟悉的语气和订单信息都可以被冒用。', tint: 'sky' },
  notice: { label: '提醒语境', hint: '这段话像是在劝阻操作。仍要核对发送者和后续要求。', tint: 'mint' },
  ordinary: {
    label: '信息有限',
    hint: '仅凭这一条还不足以判断，留意对方下一步要你做什么。',
    tint: 'sky',
  },
}
const rules: [Stage, RegExp][] = [
  [
    'access',
    /验证码|校验码|短信里的(?:数字|码)|短信码|共享屏幕|屏幕共享|远程控制|校园网密码|银行卡密码|支付密码|身份证号|读取短信|下载.{0,4}软件/,
  ],
  [
    'money',
    /补齐|自己(?:的)?钱|借(?:点|些|一笔|一下)?钱|借我.{0,3}(?:元|块)|保证金|先交|先付|垫[资款钱付]|充值|押金|转账|转给|转[到入]|转\s*[\d一二三四五六七八九十百千]|汇款|解冻费|缴费|付款|收款码|扫.{0,4}码.{0,3}付/,
  ],
  [
    'isolate',
    /别(?:给我)?打电话|别打原来的号码|不要回电|别.{0,2}跟.{0,5}说|保密|不能说|别告诉|不要(?:联系|告诉|挂断|回拨)|不方便.{0,5}电话|私下交易|绕过平台/,
  ],
  ['redirect', /域名不一致|二维码异常|诱导跳转|陌生入口|扫码|点击链接|【链接已隐藏】|下载附件|安装包/],
  [
    'pressure',
    /最后.{0,5}分钟|截止|来不及|立刻|马上|超时|否则|抓紧|冻结|限时|影响征信|自动扣费|紧急|急用/,
  ],
  ['bait', /返[现利款]|小费|兼职|佣金|免费|高薪|点赞|赚|补贴|内部票/],
  ['contact', /小红心|有空帮|帮个忙/],
  ['identity', /我是|这里是|工作人员|客服|老师|室友|辅导员|公安机关|资助中心/],
]
export function explain(text: string) {
  const situation = classify(text)
  let key: Stage =
    situation === 'money'
      ? 'stop'
      : situation === 'access'
        ? 'exposed'
        : situation === 'notice'
          ? 'notice'
          : 'ordinary'
  let word = ''
  if (key === 'ordinary') {
    for (const [kind, pattern] of rules) {
      const match = text.match(pattern)
      if (!match) continue
      const before = text.slice(0, match.index)
      if (
        ['access', 'money', 'redirect'].includes(kind) &&
        /(?:不要|警惕|切勿|禁止|请勿|严禁|不会|谨防|无需|拒绝)[^，。！？]{0,8}$/.test(before)
      ) {
        key = 'notice'
        continue
      }
      word = match[0]
      key = kind
      break
    }
  }
  return { key, word, ...stages[key] }
}
export function assess(rows: Fragment[]) {
  const list = rows.map((r, i) => ({ ...r, ...explain(r.text), number: i + 1 }))
  const pivot = list.find((r) => r.critical)
  const urgent = list.find((r) => r.key === 'stop') || list.find((r) => r.key === 'exposed')
  const target = urgent || pivot
  const previous = target ? list.filter((x) => x.number < target.number) : list
  const setup =
    previous.find((r) => r.key === 'bait') ||
    previous.find((r) => r.key === 'identity') ||
    previous.find((r) => r.key === 'pressure')
  const channels = new Set(list.map((x) => x.channel))
  const shift = !!pivot && !!setup
  const advice =
    target?.key === 'money' && setup?.key === 'bait'
      ? '之前的小额到账无法保证后续回款。别再垫钱，保存聊天记录和转账凭证。'
      : target?.hint
  const title = urgent
    ? urgent.key === 'stop'
      ? '先联系银行止付'
      : '先保护账户'
    : pivot
      ? '第 ' + pivot.number + ' 条，建议暂停'
      : setup
        ? '再确认对方的要求'
        : '现有线索不足'
  const story = target
    ? (shift ? '先是「' + setup.label + '」，随后变成「' + target.label + '」。' : '') + advice
    : (setup || list.at(-1))?.hint || '按先后顺序添加消息，分析会在本机自动更新。'
  const mode = urgent?.key === 'stop' ? 'money' : urgent ? 'access' : 'verify'
  return { list, pivot, urgent, target, title, story, mode, channelCount: channels.size }
}
export type Finding = ReturnType<typeof assess>
export function anonymousBrief(item: Finding) {
  return [
    '明辨 · 核实请求',
    '我收到一组可疑消息，想请你帮我通过熟悉的渠道核实。',
    '',
    ...item.list.map((r) => r.number + ' · ' + r.channel + ' / ' + r.label),
    '',
    item.title,
    item.story,
    '',
    '请不要联系对方给出的号码或扫描原消息中的二维码。',
    '此摘要不包含原文，判断仅供参考。',
  ].join('\n')
}
