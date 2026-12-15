export const themes = {
  'part-time': {
    art: 'job',
    tint: 'mint',
    title: '高薪兼职',
    tag: '刷单返利',
    hint: '点赞就能日赚三百？',
    role: '兼职招募员',
    level: 1,
    course: 'brush',
    verify: '学校就业中心或招聘平台',
  },
  ticket: {
    art: 'ticket',
    tint: 'iris',
    title: '演唱会抢票',
    tag: '票务交易',
    hint: '内部票，转账就出票？',
    role: '转票网友',
    level: 2,
    course: 'ticket',
    verify: '官方票务平台',
  },
  customer: {
    art: 'support',
    tint: 'sky',
    title: '客服退款',
    tag: '冒充客服',
    hint: '退钱还要共享屏幕？',
    role: '平台客服',
    level: 2,
    course: 'customer',
    verify: '原订单的官方客服',
  },
  friend: {
    art: 'wallet',
    tint: 'honey',
    title: '熟人借钱',
    tag: '身份冒充',
    hint: '室友换号，急需转账？',
    role: '自称室友的人',
    level: 3,
    course: 'acquaintance',
    verify: '通讯录中原有的电话号码',
  },
  scholarship: {
    art: 'school',
    tint: 'sky',
    title: '奖学金认证',
    tag: '冒充老师',
    hint: '逾期不填就取消资格？',
    role: '资助处老师',
    level: 1,
    course: 'financial-aid',
    verify: '辅导员或学校资助中心',
  },
  authority: {
    art: 'alarm',
    tint: 'rose',
    title: '假警察来电',
    tag: '冒充公检法',
    hint: '调查期间必须保密？',
    role: '自称办案人员的人',
    level: 3,
    course: 'authority',
    verify: '属地派出所或 110',
  },
  game: {
    art: 'game',
    tint: 'iris',
    title: '游戏交易',
    tag: '虚假平台',
    hint: '收到付款截图就发货？',
    role: '游戏买家',
    level: 2,
    course: 'game',
    verify: '游戏官方交易平台',
  },
  investment: {
    art: 'growth',
    tint: 'mint',
    title: '高收益投资',
    tag: '虚假理财',
    hint: '跟着群友稳赚不赔？',
    role: '社群投资顾问',
    level: 3,
    course: 'investment',
    verify: '持牌金融机构的官方客服',
  },
  merch: {
    art: 'gift',
    tint: 'rose',
    title: '免费周边',
    tag: '追星福利',
    hint: '拿签名专辑先做任务？',
    role: '粉丝群管理员',
    level: 1,
    course: 'fan-benefit',
    verify: '主办方的认证账号',
  },
  loan: {
    art: 'chat',
    tint: 'mint',
    title: '注销校园贷',
    tag: '征信恐吓',
    hint: '消除记录要先借款？',
    role: '自称金融客服的人',
    level: 3,
    course: 'loan',
    verify: '金融机构官方客服或征信中心',
  },
  voice: {
    art: 'support',
    tint: 'iris',
    title: 'AI 拟声求助',
    tag: '合成语音',
    hint: '听到熟悉声音就可信？',
    role: '自称同学的来电者',
    level: 3,
    course: 'voice',
    verify: '通讯录中的原号码或当面沟通',
  },
  tool: {
    art: 'shield',
    tint: 'sky',
    title: 'AI 工具内测',
    tag: '仿冒应用',
    hint: '免费助手索要权限？',
    role: '校园工具推广员',
    level: 2,
    course: 'tool',
    verify: '学校信息中心或官方应用商店',
  },
}
export type Topic = keyof typeof themes
export const topicIDs = Object.keys(themes) as Topic[]
export const isTopic = (v: unknown): v is Topic => typeof v === 'string' && topicIDs.includes(v as Topic)
export const levels = ['', '入门', '进阶', '高阶']
const categories: Record<string, Topic> = {
  刷单返利: 'part-time',
  虚假招聘: 'part-time',
  冒充电商客服: 'customer',
  教育退费: 'customer',
  虚假购物: 'ticket',
  注销校园贷: 'loan',
  游戏虚假交易: 'game',
  冒充熟人: 'friend',
  虚假投资理财: 'investment',
  冒充公检法: 'authority',
  助学金诈骗: 'scholarship',
  粉丝福利: 'merch',
}
export function scenarioFor(category: string, text = ''): Topic | undefined {
  if (/变声|换脸|拟声|克隆.{0,3}声音|合成语音/.test(text)) return 'voice'
  if (/AI.{0,5}(?:插件|内测|写作|论文|助手|工具)/i.test(text)) return 'tool'
  if (/演唱会|门票|代抢|内部票/.test(text)) return 'ticket'
  if (/奖学金|助学金|助学补助/.test(text)) return 'scholarship'
  if (/校园贷|注销贷款/.test(text)) return 'loan'
  if (/冒充公检法|取保候审|警官证/.test(text)) return 'authority'
  if (/游戏账号|游戏皮肤/.test(text)) return 'game'
  if (/室友|同学借钱|朋友借钱|我是你同学|我是你朋友|我是你的同学/.test(text)) return 'friend'
  if (category === '虚假购物' && !/票/.test(text)) return undefined
  return categories[category]
}
export function courseFor(category: string, text = '') {
  const special: Record<string, string> = {
    虚假招聘: 'recruitment',
    教育退费: 'training-refund',
    应急处置: 'emergency',
    隐私保护: 'red-lines',
  }
  const id = scenarioFor(category, text)
  return special[category] || (id ? themes[id].course : 'verification')
}
export const samples = [
  {
    label: '刷单兼职',
    text: '同学你好，我们在招兼职点赞员，每单佣金 20 元。第一单已返款，现在垫付 980 元完成连单就能一起提现。账户马上冻结，请打开屏幕共享，我帮你处理。',
  },
  {
    label: '冒充客服',
    text: '我是平台客服，你的订单误开了年度会员，每月会自动扣费。要取消请立即下载会议软件，打开屏幕共享，把刚收到的短信验证码告诉我。',
  },
  {
    label: '低价转票',
    text: '我有两张演唱会内部票，门票原价转让，只能私下交易。请马上扫收款码，先转账 800 元，不然就给下一位了。',
  },
  {
    label: '奖学金通知',
    text: '同学，你的奖学金还没有激活，今天不处理就会冻结。请立即向老师个人账户先转账 200 元手续费，不能告诉其他人。',
  },
  {
    label: '冒充公检法',
    text: '这里是公安机关，你的账户涉案，案件保密，不能告诉家人。请立即把取保候审保证金转入安全账户，否则马上逮捕。',
  },
  {
    label: '熟人借钱',
    text: '我是你室友，临时换了个新号。我在医院紧急用钱，麻烦帮忙转账 800 元给我朋友，别打电话，马上就要交费了。',
  },
]
export const art = (name: string) => '/art/' + name + '.webp'
export const practiceLink = (id: Topic) => ({ path: '/practice', query: { scenario: id } })
export const courseLink = (id: string) => ({ path: '/academy', query: { lesson: id } })
export const caseLink = (id: string) => ({ path: '/cases', query: { id } })
