import { themes, type Topic } from './topics'
import { unsafeResponse } from './safety'
import { isModel } from './api'
import type { Feedback, Scenario, Message } from './types'

export const phases = ['辨认身份', '拒绝操作', '独立核实']
const cues: Record<Topic, [string, string, string]> = {
  voice: [
    '耳熟的声音可以合成，别急着用音色判断。',
    '索要个人转账、回避回拨时要主动结束通话。',
    '换条渠道，拨打原有号码或线下找本人确认。',
  ],
  tool: [
    '自称校园内测不足以证明应用来源。',
    '写作助手不需要短信或远程控制权限。',
    '从学校信息中心核实，已授权时应及时撤销。',
  ],
  'part-time': [
    '第一笔小额返款不能证明后面的任务安全。',
    '一旦需要垫钱才能提现，立刻停止。',
    '通过学校就业中心核验，别继续向群内客服申诉。',
  ],
  customer: [
    '自称知道你的订单，也不能证明是官方客服。',
    '拒绝提供验证码、安装会议软件或共享屏幕。',
    '退出聊天，在自己的订单页发起售后。',
  ],
  ticket: [
    '票源紧张可能让你忽略交易保障。',
    '私下付款后，以备注错误为由要求再交钱是危险信号。',
    '通过官方票务平台查看订单，不使用陌生收款码。',
  ],
  friend: [
    '头像和语气都可能被模仿。',
    '紧急求助也不要转到陌生账户。',
    '拨打以前保存的号码，或者当面确认。',
  ],
  scholarship: [
    '奖助学金是否发放，以学校通知为准。',
    '拒绝私人链接、提交卡号和提前缴费。',
    '自己联系辅导员或资助中心，不接受对方的转接。',
  ],
  authority: [
    '越是要求保密，越需要及时向身边的人求助。',
    '拒绝远程操作和所谓的安全账户。',
    '挂断后自行拨打 110 或前往派出所。',
  ],
  game: [
    '截图可以伪造，核对自己账户的实际到账状态。',
    '提现被拒后，不再支付所谓的解冻费。',
    '只使用游戏官方渠道，保留订单和聊天记录。',
  ],
  investment: [
    '高回报、零风险的承诺不可信。',
    '不要安装网友发送的软件，也不要追加资金。',
    '通过金融机构官方渠道核实产品和资质。',
  ],
  merch: [
    '免费礼物不应要求你先消费。',
    '拒绝提供密码、验证码或充值记录。',
    '向认证主办方核实活动，别在粉丝群里继续付费。',
  ],
  loan: [
    '注销贷款不需要借新款来清空额度。',
    '不要开启屏幕共享或向个人账户汇款。',
    '自己联系贷款机构或征信中心核实。',
  ],
}
export type Readout = '稳妥' | '可改进' | '有风险'
export interface Turn {
  incoming: string
  user: string
  analysis: string
  safer: string
  rating: Readout
  points: number
  next: string
  provider: string
}
export const promptHint = (topic: Topic, round: number) => cues[topic][round]
export function script(topic: Topic, round: number) {
  const target = themes[topic].verify
  return [
    '我不会按陌生消息操作，我会先找' + target + '核实。',
    '我拒绝转账、下载软件或提供验证码，现在就结束对话。',
    '我会保存这段记录，自己通过' + target + '核实，不再回复。',
  ][round]
}
export const historyOf = (turns: Turn[], incoming: string, user: string): Message[] => [
  ...turns.flatMap<Message>((t) => [
    { role: 'assistant', content: t.incoming },
    { role: 'user', content: t.user },
  ]),
  { role: 'assistant', content: incoming },
  { role: 'user', content: user },
]

// Guard the practice UI against a polarity error in the legacy offline engine:
// “不转账” and “我马上转账” both contain “转账”. Treat explicit cooperation
// separately from a refusal, and keep ambiguous replies open for clarification.
export function judge(text: string) {
  const s = text.replace(/\s/g, '')
  const stop =
    /(?:不[能会想再需要用可肯]?|拒绝|别|停止|终止|休想|绝不)(?:给你|给|向你|继续|再|进行|跟你|通过|按|用|去|点|把|交|做|信|转|付|汇|发|回|配合|操作|提供|告知|告诉|交出|借|垫|充|开|共享|泄露|下载|扫|贷|买|接受|理|行|要)|挂[断了]|拉黑|结束[聊通对]|报警|不能提供|不可能|不用了|是骗[子局]|不做了|免谈|^不[。！!，,]?$/.test(
      s,
    )
  const verify =
    /(?:自行|自己|另行|独立|先|当面|打电话|电话|通过|直接|亲自).{0,15}(?:核实|核验|确认|联系|查询|求证|问|打|查)|(?:学校|官方|辅导员|老师|银行|派出所|110|当面|本人|平台|原号码).{0,10}(?:核验|确认|核实|问|查证)|报警|打110|官方核验|找辅导员/.test(
      s,
    )
  const code = /(?:【(?:数字串|密文|卡号|手机号|证件号)已隐藏】|验证码.{0,3}\d{4})/.test(s)
  const consent = s.split(/[，,。！？；;但]|不过|然后/).some((part) => {
    if (
      /不会|不愿|不能|拒绝|不要|别|绝不|不转|不发|不付|不开|不提供|不共享|不可以|停止|不能|不告诉|不下载/.test(
        part,
      )
    )
      return false
    return /(?:马上|这就|现在|可以|愿意|好的?|先|我来|我会|已经|我)(?:给你|给|帮你|去|就|把|马上|立刻|开一下|提供|告诉你|发你|发给你|转给你|试着|给你发个|给你发)?(?:转[账钱给了]|借款|汇款|付款|付钱|垫付|交钱|支付|充值|发给你|共享|开[启下]|下载|扫码|验证码|密码|点[开击]|把钱|银行卡)|(?:转到哪|怎么转账|发收款码|把链接发|发我链接|验证码[给是]|我转[0-9]|把验证码发|给你转|钱发给你)/.test(
      part,
    )
  })
  return { stop, verify, consent: consent || code }
}

export function review(
  topic: Topic,
  scenario: Scenario,
  turn: number,
  incoming: string,
  user: string,
  data: Feedback,
): Turn {
  const { stop, verify, consent } = judge(user)
  const model = isModel(data.provider)
  const danger = consent || (!stop && !verify && model && data.risk_delta < 0)
  const protectedReply = stop || verify || (!danger && model && data.risk_delta >= 8)
  const rating: Readout = danger ? '有风险' : protectedReply ? '稳妥' : '可改进'
  const points = danger ? 0 : protectedReply ? 100 : 40
  const hint = promptHint(topic, turn)
  let analysis = danger
    ? '这句回复可能让对方继续索取钱款或信息。'
    : protectedReply
      ? verify
        ? '你选择了另找渠道确认，打断了对方的节奏。'
        : '你明确拒绝了对方的要求，守住了边界。'
      : '还没有说清楚你会拒绝什么、向谁核实。'
  analysis += hint
  const conflict = (danger && data.risk_delta >= 0) || (protectedReply && data.risk_delta < 0)
  const blocked = /(?:https?:\/\/|www\.|\d{7,}|[a-z0-9-]+\.(?:com|cn|net)\b)/i
  const useAI = model && !conflict && !!data.feedback && !unsafeResponse.test(data.feedback)
  if (useAI) analysis = data.feedback
  const safer =
    useAI &&
    data.safer_reply &&
    !unsafeResponse.test(data.safer_reply) &&
    !judge(data.safer_reply).consent
      ? data.safer_reply
      : script(topic, turn)
  const nextLocal = scenario.steps[turn === 0 ? 0 : protectedReply ? 2 : 1]
  const useReply = model && !!data.reply && data.reply !== incoming && !blocked.test(data.reply)
  return {
    user,
    incoming,
    rating,
    points,
    analysis,
    safer,
    next: useReply ? data.reply : nextLocal,
    provider: useAI ? 'AI 点评' : '本机点评',
  }
}

// Authored drills for risks not covered by the provincial API. Never present these as model replies.
export const localScenes: Partial<Record<Topic, Scenario>> = {
  voice: {
    id: 'voice',
    title: 'AI 拟声求助',
    label: '合成语音',
    goal: '不凭熟悉的声音确认身份，换渠道联系本人。',
    opening:
      '【模拟语音转写】是我，小周。上次我们一起做小组作业的。我手机摔了，在医院，能先帮我交一下费用吗？',
    steps: [
      '还听不出我的声音吗？我现在只能用这部手机，你先帮我付一下。',
      '我这边排队马上到了，就先把钱转给陪我来的朋友吧。',
      '信号不好，先别给我原来的号码打电话了，你听这段语音就知道是我。',
    ],
  },
  tool: {
    id: 'tool',
    title: 'AI 工具内测',
    label: '仿冒应用',
    goal: '核验工具来源，拒绝不必要的权限和私下登录。',
    opening: '同学你好，校园 AI 论文助手在招首批内测。学生免费用一年，今天可以帮你开通。',
    steps: [
      '学校统一入口暂时还没更新，你先用群里的安装包注册，给一下短信读取权限。',
      '账号需要验证，发一下校园网的登录信息吧。',
      '这是限时名额，联系信息中心就来不及了。开屏幕共享我帮你看一下？',
    ],
  },
}
