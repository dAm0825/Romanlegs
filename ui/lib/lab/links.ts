export const labs = [
  {
    name: '话术找茬',
    icon: 'chat',
    to: '/lab',
    intro: '找出可疑话术',
    hint: '点出消息里的可疑句子，看看对方用了什么手法。',
  },
  {
    name: '二维码透视',
    icon: 'code',
    to: '/lab/qr',
    intro: '核对真实域名',
    hint: '从图片里读出二维码，看看它把你引向哪里。全程不会打开目标网址。',
  },
  {
    name: '来电剧场',
    icon: 'ring',
    to: '/lab/call',
    intro: '练习核实来电',
    hint: '在模拟手机里核实来电。所有操作都在课堂内进行，不会拨打电话或转账。',
  },
] as const
export type LabPath = (typeof labs)[number]['to']
