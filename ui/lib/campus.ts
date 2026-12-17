import type { Topic } from './topics'

interface Stop {
  place: string
  topic: Topic
  x: number
  y: number
  question: string
  choices: [string, string]
  correct: 0 | 1
  hint: string
  reason: string
}

// The anchors are percentages on the uncut 3:2 illustration. A topic also identifies
// the linked practice, the lesson and the local completion record for this stop.
export const campus: Stop[] = [
  {
    place: '宿舍楼',
    topic: 'voice',
    x: 16,
    y: 28,
    question: '陌生号码发来“室友”的借钱语音。\n怎样核实身份更可靠？',
    choices: ['让对方再发一条语音', '拨打通讯录里室友原来的号码'],
    correct: 1,
    hint: '声音可能是合成的，试试换个联系渠道。',
    reason: '熟悉的声音也能被 AI 模仿。先别转账，用原来存好的号码联系室友，或当面确认。',
  },
  {
    place: '教学楼',
    topic: 'scholarship',
    x: 50,
    y: 30,
    question: '奖学金补录海报要求扫码缴费。\n该找谁核实这条通知？',
    choices: ['从学校官网查找资助中心的电话', '联系海报上标注的资助专员'],
    correct: 0,
    hint: '海报和上面的联系方式可能来自同一个人。',
    reason: '奖助学金通常无需交费激活。通过学校官网或熟悉的辅导员核对通知，别扫陌生收款码。',
  },
  {
    place: '体育场',
    topic: 'ticket',
    x: 84,
    y: 31,
    question: '卖家发来了演唱会的购票截图。\n哪种购票方式更稳妥？',
    choices: ['先付一小笔定金锁票', '到官方票务平台查验余票和转让规则'],
    correct: 1,
    hint: '小额定金同样可能被骗，截图也能伪造。',
    reason: '截图不能证明门票真实或可以转让。只在官方认可的渠道购票，拒绝私下付定金或解冻费。',
  },
  {
    place: '快递站',
    topic: 'customer',
    x: 79,
    y: 65,
    question: '快递理赔来电要求共享屏幕。\n第一步该怎么做？',
    choices: ['挂断电话，从原订单联系官方客服', '先隐藏余额，再按要求共享屏幕'],
    correct: 0,
    hint: '即使隐藏余额，共享屏幕仍可能泄露验证码。',
    reason: '正常理赔无需共享屏幕。自己打开购物应用，从订单页联系平台客服，核实物流和赔付流程。',
  },
  {
    place: '招聘会',
    topic: 'part-time',
    x: 20,
    y: 65,
    question: '点赞兼职刚拿到第一笔佣金。\n下个任务要求垫资，怎么办？',
    choices: ['停止任务，保留聊天和收款记录', '先用刚到账的小额佣金试一单'],
    correct: 0,
    hint: '第一笔返款可能是诱饵，资金到账不代表安全。',
    reason: '刷单骗局常用小额返利引出大额垫付。不要继续转账，保留记录，通过学校就业中心核实招聘信息。',
  },
]
