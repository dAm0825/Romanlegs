import { themes, scenarioFor } from './topics'
import type { News } from './types'
interface Pause {
  question: string
  options: [string, string]
  correct: number
  pivot: string
}
// Educational reconstructions are distinct from the source summaries.
export const pauses: Record<string, Pause> = {
  'news-brush-order': {
    question: '第一笔佣金真的到账了，对方要你自费做下一单，你怎么做？',
    options: ['停止任务并保留转账凭证', '只把刚收到的佣金投进去试试'],
    correct: 0,
    pivot: '从领佣金到自费垫付',
  },
  'news-public-security': {
    question: '视频里的“警官”出示证件，同时要求对家人保密。怎么核实？',
    options: ['请对方再展示一次证件', '挂断并自行联系属地派出所'],
    correct: 1,
    pivot: '从询问情况到切断外部联系',
  },
  'news-concert-ticket': {
    question: '转票人说备注错误，必须再付款一次才能退款。此时该做什么？',
    options: ['停止付款，保留订单和对话记录', '再付一笔，备注写得更清楚'],
    correct: 0,
    pivot: '从低价转票到反复付款',
  },
  'news-campus-loan': {
    question: '对方可以准确报出学号，要求开共享屏幕注销校园贷。怎么办？',
    options: ['只共享贷款页面', '挂断后联系原平台官方客服'],
    correct: 1,
    pivot: '从身份信息到远程操作',
  },
  'news-game-account': {
    question: '对方展示付款截图，但实际未到账，客服要求缴解冻费。如何确认？',
    options: ['在自己的收款账户查流水', '通过对方的截图找到客服再问'],
    correct: 0,
    pivot: '从付款截图到收取解冻费',
  },
  'news-investment': {
    question: '群里的同学都说能提现，只有你的账户要求缴税解锁。你会？',
    options: ['私聊群里成功的人，请他代缴', '停止追加资金，联系银行并报警'],
    correct: 1,
    pivot: '从账面盈利到无法提现',
  },
  'news-acquaintance': {
    question: '朋友换号借钱，头像、语气完全一致。你选择哪条路？',
    options: ['拨打自己原来保存的号码', '让新账号再发一条语音'],
    correct: 0,
    pivot: '从熟悉的头像到紧急借钱',
  },
  'news-training-refund': {
    question: '机构清退群发来下载链接，号称登录后就能退款。去哪核实？',
    options: ['找拉我进群的工作人员', '在原报名平台找官方订单和客服'],
    correct: 1,
    pivot: '从退费通知到安装陌生软件',
  },
  'news-fake-shop': {
    question: '球鞋价格只有市价的三成，必须在私发的网页付款，怎么办？',
    options: ['换到有担保的正规平台核验', '先拍下锁价，收到货再看'],
    correct: 0,
    pivot: '从低价商品到陌生支付页',
  },
  'news-free-skin': {
    question: '对方声称核验游戏账号需要告诉他短信验证码。你会？',
    options: ['只发这一条，之后再修改密码', '拒绝提供，从游戏内核实活动'],
    correct: 1,
    pivot: '从免费礼物到索取验证码',
  },
  'news-financial-aid': {
    question: '“资助中心”要求先交手续费才能发放补助。去哪里确认？',
    options: ['找自己的辅导员或学校资助中心', '打短信里附带的客服电话'],
    correct: 0,
    pivot: '从发放补助到索要费用',
  },
}
export function caseTheme(n: News) {
  const topic = scenarioFor(n.category, n.title)
  return topic ? themes[topic] : { tint: 'honey', art: 'wallet' }
}
