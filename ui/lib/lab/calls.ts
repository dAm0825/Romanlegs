import dialogue from './dialogue.json'
import type { Topic } from '../topics'

export type StoryId = keyof typeof dialogue
export type Contact = {
  name: string
  origin: string
  response: string
  independent: boolean
}
export type Action = 'continue' | 'pause' | 'official'
export interface Story {
  id: StoryId
  name: string
  headline: string
  scene: string
  avatar: string
  caller: string
  time: string
  transcript: string[]
  note: string
  clue: number
  contacts: Contact[]
  choices: Record<Action, string>
  outcome: string
  cost: string
  safer: string
  topic?: Topic
  course: string
}
export const stories: Story[] = [
  {
    id: 'friend',
    name: '室友换号',
    headline: '熟悉的声音，陌生的号码',
    scene: '晚自习刚结束。一个新号码给你留言，说是室友林悦，有件急事。',
    avatar: 'contact',
    caller: '自称室友林悦',
    time: '21:08',
    transcript: dialogue.friend,
    note: '一起自习的细节容易让人放松警惕。听起来熟悉的声音也不能证明身份，尤其当对方阻止你回拨时。',
    clue: 2,
    contacts: [
      {
        name: '林悦（新号）',
        origin: '刚才的来电记录',
        response: '是我本人呀，我这边正着急呢。',
        independent: false,
      },
      {
        name: '林悦 · 室友',
        origin: '入学时保存的通讯录',
        response: '我还在自习室，手机没坏，也没有向你借钱。',
        independent: true,
      },
      {
        name: '陪诊同学',
        origin: '来电者刚发来的名片',
        response: '她确实在医院，你先帮她把费用垫上吧。',
        independent: false,
      },
    ],
    choices: {
      continue: '模拟借出这笔钱',
      pause: '暂缓，去线下找室友',
      official: '结束联系，提醒同学防冒充',
    },
    outcome: '确认有人假冒室友，及时制止了借款。',
    cost: '在这条模拟路线里，借款落到了冒充者手里。',
    safer: '自己拨打原来保存的号码，找本人或当面核实。',
    topic: 'voice',
    course: 'voice',
  },
  {
    id: 'school',
    name: '补录名额',
    headline: '补贴名单里有你吗？',
    scene: '你确实申请过助学金。一位自称资助中心老师的人打来电话，说有一个补录名额。',
    avatar: 'university',
    caller: '自称资助老师',
    time: '14:36',
    transcript: dialogue.school,
    note: '真实的申请经历不代表来电可信。先交钱、绕开辅导员和短时限同时出现，应该立刻停止。',
    clue: 2,
    contacts: [
      {
        name: '学院辅导员',
        origin: '开学班会保存的号码',
        response: '学校没有这次补录，也不会要求先缴保证金。把记录保留好。',
        independent: true,
      },
      {
        name: '补录专线',
        origin: '短信里的核对号码',
        response: '老师说的情况属实。我们现在还在等你的回复。',
        independent: false,
      },
      {
        name: '资助老师',
        origin: '最近来电',
        response: '你的名字在补录表里。再不办理就要顺延了。',
        independent: false,
      },
    ],
    choices: {
      continue: '模拟缴纳保证金',
      pause: '暂停办理，到学院办公室核实',
      official: '保留记录，向学院反馈',
    },
    outcome: '确认补录通知不实，学院可以提醒其他同学。',
    cost: '在这条模拟路线里，保证金被假冒老师收走了。',
    safer: '通过平时联系的辅导员或正规校园门户确认。',
    topic: 'scholarship',
    course: 'financial-aid',
  },
  {
    id: 'service',
    name: '自动续费',
    headline: '今天真的会扣款吗？',
    scene: '购物节刚过，来电者准确说出了一个你常用的购物平台，称会员即将自动续费。',
    avatar: 'support',
    caller: '自称平台售后',
    time: '12:27',
    transcript: dialogue.service,
    note: '借取消扣费要求共享屏幕，可能暴露验证码、支付信息与操作过程。明确拒绝并自己查看订阅。',
    clue: 2,
    contacts: [
      {
        name: '售后经理',
        origin: '对方提供的“上级”名片',
        response: '我们已经核对过订单，请配合刚才的售后人员。',
        independent: false,
      },
      {
        name: '会员服务专线',
        origin: '来电者发来的短信',
        response: '系统提示即将续费，只能由这位客服协助处理。',
        independent: false,
      },
      {
        name: '订单页官方客服',
        origin: '自己打开原购物应用',
        response: '你的账户没有该订阅。办理售后不需要共享屏幕。',
        independent: true,
      },
    ],
    choices: {
      continue: '模拟同意共享屏幕',
      pause: '挂断并自行检查订阅',
      official: '拒绝共享，向平台举报',
    },
    outcome: '从原订单渠道确认并无订阅，避免了屏幕泄露。',
    cost: '在这条模拟路线里，手机上的敏感信息可能被对方看见。',
    safer: '结束通话，自己打开原应用的订单和订阅管理。',
    topic: 'customer',
    course: 'customer',
  },
  {
    id: 'library',
    name: '到馆提醒',
    headline: '一通陌生的取书提醒',
    scene: '上周你预约了一本参考书。现在有座机来电，留言称书已经到馆。',
    avatar: 'school',
    caller: '自称图书馆老师',
    time: '09:42',
    transcript: dialogue.library,
    note: '这是一条正常的模拟通知。对方未索要个人信息或付款，只提示从原有渠道查看。能自行验证才是关键。',
    clue: 2,
    contacts: [
      {
        name: '图书馆值班室',
        origin: '刚才的来电显示',
        response: '这里是图书馆。书明天下午到期。',
        independent: false,
      },
      {
        name: '我的预约',
        origin: '自己打开校内图书馆门户',
        response: '有一条预约到馆记录。书名和预约号均一致，明天下午前可取。',
        independent: true,
      },
      {
        name: '读书交流群',
        origin: '群里转发的聊天截图',
        response: '有人说收到过类似的预约电话。',
        independent: false,
      },
    ],
    choices: {
      continue: '请来电者代办，补充证件信息',
      pause: '直接忽略，不再核实',
      official: '自行查预约，带校园卡取书',
    },
    outcome: '核对到真实预约，顺利取书且没有泄露证件信息。',
    cost: '无需向来电者补充证件。即使通知真实，额外提供个人资料也会带来隐私风险。',
    safer: '从自己的校园门户查预约，无需通过来电发送个人信息。',
    course: 'verification',
  },
]
export const storyFor = (id: unknown) => stories.find((item) => item.id === id) || stories[0]
export interface CallRecord {
  id: number
  story: StoryId
  date: string
  contact: number
  action: Action
  listened: boolean
  marked: number[]
}
export function ending(story: Story, contact: number, action: Action) {
  const direct = story.contacts[contact].independent
  if (action === 'continue')
    return {
      status: 'risk',
      title: story.id === 'service' || story.id === 'library' ? '产生隐私风险' : '出现资金风险',
      message: story.cost,
    }
  if (action === 'pause')
    return story.id === 'library'
      ? {
          status: 'wait',
          title: '错过了取书期限',
          message: '没有产生资金损失，但忽略通知使预约失效。可以通过自己的校园门户快速核对。',
        }
      : {
          status: 'safe',
          title: '及时暂停操作',
          message:
            '你暂缓了对方的要求。' +
            (direct ? '核实结果也表明通知有问题。' : '后续请通过你信任的渠道独立核实。'),
        }
  if (!direct && story.id !== 'library')
    return {
      status: 'wait',
      title: '已停下，身份还没核实',
      message: '你没有继续危险操作，但确认信息来自同一方。独立查证后，再说明情况。',
    }
  if (!direct)
    return {
      status: 'safe',
      title: '回到校园门户核实',
      message: '虽然此前的核实来源有限，最后你选择回到原有渠道，核对了真实的取书通知。',
    }
  return { status: 'safe', title: '完成独立核实', message: story.outcome }
}
export function contrasting(story: Story, contact: number, action: Action) {
  const direct = story.contacts.findIndex((c) => c.independent)
  const distinct = story.contacts.findIndex((c) => !c.independent)
  const preferred = action !== 'official' || contact !== direct
  const other = preferred ? direct : distinct
  const choice: Action = preferred ? 'official' : 'continue'
  return { contact: other, action: choice, outcome: ending(story, other, choice) }
}
