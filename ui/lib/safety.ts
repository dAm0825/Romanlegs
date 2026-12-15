import type { News } from './types'

// Apply the same browser-side privacy filter to text, OCR, follow-ups and rehearsal turns.
const filters: [string, RegExp][] = [
  ['邮箱', /[\w.+-]{1,128}@[\w.-]{1,255}\.[a-z]{2,}/gi],
  ['证件号', /(?<!\d)\d{17}[\dxX](?!\d)/g],
  ['卡号', /(?<!\d)(?:\d[ -]?){15,18}\d(?!\d)/g],
  ['手机号', /(?<!\d)(?:\+?86[ -]?)?1[3-9](?:[ -]?\d){9}(?!\d)/g],
  ['链接', /(?:https?:\/\/|www\.)[a-zA-Z0-9.:%_/?=&#+~-]+/gi],
  [
    '短码',
    /(?<!\d)\d{4}(?=\s*(?:是|为|就是|，|,)?(?:我的|这次的)?(?:短信)?(?:验证码|密码|口令|校验码|动态码))/g,
  ],
  ['数字串', /(?<!\d)\d{5,}(?!\d|[ ]?[万千]?元)/g],
]
export function redact(input: string) {
  const counts = new Map<string, number>()
  // An applied privacy preview already contains placeholders. Count them once
  // so the report keeps its masking summary without retaining the original.
  for (const marker of input.matchAll(
    /【(隐私|密文|邮箱|证件号|卡号|手机号|链接|短码|数字串)已隐藏】/g,
  )) {
    counts.set(marker[1], (counts.get(marker[1]) || 0) + 1)
  }
  function mask(kind: string) {
    counts.set(kind, (counts.get(kind) || 0) + 1)
    return '【' + kind + '已隐藏】'
  }
  let text = input
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .trim()
    .replace(
      /(验证码|动态码|校验码|密码|口令|PIN)([为是:： \t]*)([a-zA-Z0-9_@#!$%^&*.-]{3,})(?![a-zA-Z0-9_@#!$%^&*.-]|[ -]\d)/gi,
      (_, a, b) => a + b + mask('密文'),
    )
  text = text.replace(
    /((?:验证码|校验码|动态码|口令)(?:是|为|[:：])?\s*)(?:\d[ -]?){4,8}(?!\d)/g,
    (_, prefix) => prefix + mask('密文'),
  )
  for (const [kind, pattern] of filters) text = text.replace(pattern, () => mask(kind))
  return { text, items: [...counts].map(([kind, count]) => ({ kind, count })) }
}
export const unsafeResponse =
  /(?:https?:\/\/|www\.|\d{7,}|[a-z0-9-]+\.(?:com|cn|net)\b)|(?:请|必须|建议你|可以放心)(?:先|立即|把|将|向我|给我|直接|尝试|提供|输入|告诉我){0,3}(?:把验证码发给我|将验证码告诉|转账到|汇款至|支付解冻费|开启屏幕共享|提供验证码|扫描收款码|发给我验证码|告诉我密码)/i
const paid =
  /已经?(?:给.{0,8})?(?:转[了过账钱出给\d]|付[了过款给\d]|汇款|被盗刷|被骗|打款|支付)|钱转[了过]|被[骗盗][了刷]|我被骗|刚(?:才)?[转付汇给]了|止付|我(?:给.{1,8})?(?:转了|付了|汇了|打了钱)|遭遇诈骗|如何报警|(?:转账|汇款|付款)(?:已)?成功|(?:刚刚?|已经?|不小心)(?:向|给).{1,8}(?:转了|付了|汇了)|转了钱/
const exposed =
  /(?:已经?|刚刚?|不小心)[^，。！？；\n]{0,8}(?:发[了给过]|给[了过]|泄露|提供|透[露漏]|开启|打开|分享|共享)[^，。！？；\n]{0,8}(?:验证码|支付密码|银行卡|密码|屏幕|身份证|信息)|(?:密码|验证码|动态码|银行卡|身份证|证件号|个人信息)(?:已经?|刚刚?|不小心)?(?:被|都|也|直接)?(?:发(?:了|出|过去了)|(?:发给|交给|给|告诉|提供给)[^，。！？；\n]{0,6}了|泄[漏露]了|被盗|填[了过])|(?:密码|验证码|动态码|银行卡|身份证|个人信息)(?:已经?|刚刚?|不小心)(?:被)?(?:发给|交给|泄[漏露]|给了|提供给)|(?:开了|打开了|开启了|正在|还在)(?:屏幕共享|共享屏幕|远程控制)|(?:屏幕共享|远程控制)(?:已经?|还在)(?:开启|打开|进行)|已经?泄[漏露]/
export type Crisis = 'money' | 'access'
// Surface the next safe step immediately, before the remote model answers.
// Payment takes precedence when payment and a disclosure are both mentioned.
export function crisisFor(text: string, previous = ''): Crisis | undefined {
  const statement = text.replace(
    /(?:尚未|没有|并未|还没|没|不曾)(?:把|将)?(?:验证码|密码|钱)?(?:转账|转钱|支付|付款|汇款|被骗|泄露|发给|发出|提供给|共享屏幕|开启屏幕共享)/g,
    '',
  )
  if (paid.test(statement)) return 'money'
  if (exposed.test(statement)) return 'access'
  // A short follow-up may omit what was shared. Only use the last user's
  // question and require a completed action, never an instruction from a sender.
  if (
    /验证码|密码|身份证|银行卡|动态码|个人信息/.test(previous) &&
    /^(?:我)?(?:刚刚?|已经?|不小心)?(?:发给|交给|给|告诉|提供给)(?:他|她|对方|客服|骗子)了/.test(
      statement,
    )
  )
    return 'access'
  if (
    /转账|汇款|垫付|要钱|借钱|交钱/.test(previous) &&
    /^(?:我)?(?:刚刚?|已经?|不小心)?(?:给.{1,6})?(?:转|付|汇)(?:过去|给他|给她|给对方)了/.test(statement)
  )
    return 'money'
}
export const crisisHint = {
  money: '如已转账，尽快联系银行止付并拨打 110',
  access: '立即停止共享，在可信设备上保护账户',
}
export const emergencySteps = {
  money: [
    '立即停止继续付款，联系银行或支付平台的官方客服申请紧急止付，尽快拨打 110 报警。',
    '保留收款账户、转账时间、金额、订单和聊天记录，交给警方。',
    '告诉辅导员或可信赖的亲友。警惕要求先付费的“追款服务”。',
  ],
  access: [
    '立即退出屏幕共享和远程控制，必要时先断开网络。不要在被共享的设备上输入密码。',
    '用另一台可信设备联系银行和相关平台，申请冻结异常账户并修改密码，退出陌生设备。',
    '保存通话、短信和登录通知。如有资金损失或被威胁，立即拨打 110。',
  ],
  verify: [
    '停止当前对话，不点链接、不扫码、不提供验证码。',
    '自己打开官方 App 或使用原来保存的号码核实，避开对方提供的联系方式。',
    '保存对话记录，在原平台举报可疑账号。遇到威胁可拨打 110。',
  ],
}
export type EmergencyMode = keyof typeof emergencySteps
export const emergencyLabels: Record<EmergencyMode, string> = {
  money: '已经转账',
  access: '信息已泄露',
  verify: '尚未操作',
}
export const modes = Object.keys(emergencySteps) as EmergencyMode[]
export function linkedCases(items: News[], text: string, category = '') {
  // API may return its two default articles even when nothing matched.
  return items.filter(
    (item) => item.category === category || item.tags.some((tag) => text.includes(tag)),
  )
}
export const warnings = [
  {
    label: '索取隐私',
    regex:
      /验证码|银行卡密码|支付密码|共享屏幕|屏幕共享|远程控制|身份证号|会议软件|读取短信|短信读取|通讯录权限|下载附件|安装包|人脸认证|校园网密码/g,
    tip: '核对应用来源和授权范围。不要提供验证码、密码或个人证件，也不要让对方远程操作。',
  },
  {
    label: '诱导付款',
    regex:
      /安全账户|取保候审保证金|保证金|垫付|先转账|转入|解冻费|收款码|刷流水|手续费|转账|交押金|充值|交钱|贷款|扫码付款|转给我|转给他|转给她|转钱|汇款|转[给我他她 ]{0,4}[0-9一二三四五六七八九十百千万]+(?:块钱?|元|万)?|扫[这个]*码|交[0-9]+元|付款|打款|汇给|发红包/g,
    tip: '确认收款人和用途前先停止付款。对方可能把转账包装成核验、解冻或紧急求助。',
  },
  {
    label: '催促施压',
    regex:
      /马上|立即|否则|超时|限时|影响征信|冻结|逮捕|最后.{0,3}名额|必须|今天之内|立刻|抓紧|涉案|截止|紧急用钱|自动扣费/g,
    tip: '时间压力容易让人跳过查证。退出当前对话，从独立渠道确认是否确实存在这笔业务。',
  },
  {
    label: '切断核验',
    regex:
      /不能告诉|保密|别告诉|别打电话|不要告诉|不要联系|私下交易|绕过平台|不走平台|不要走平台|不要挂断/g,
    tip: '阻止你找别人核实，或要求绕开平台担保，会让你失去外部帮助。请直接联系本人或官方渠道。',
  },
  {
    label: '利益诱导',
    regex: /返利|返款|佣金|连单|点赞员|高收益|稳赚|免费领取|内部票|内部消息|提现|日赚/g,
    tip: '对方可能用小额好处或稀缺名额吸引你。到账截图、收益承诺和首次返款都不能证明后续交易安全。',
  },
]
export function clues(text: string) {
  const matches = warnings.flatMap((rule) =>
    Array.from(text.matchAll(rule.regex), (m) => ({
      start: m.index!,
      word: m[0],
      label: rule.label,
      tip: rule.tip,
    })),
  )
  return matches
    .sort((a, b) => a.start - b.start || b.word.length - a.word.length)
    .filter((m, i, list) => !i || m.start >= list[i - 1].start + list[i - 1].word.length)
}
export const tone = (score: number) =>
  score >= 75 ? 'danger' : score >= 55 ? 'orange' : score >= 30 ? 'caution' : 'calm'
