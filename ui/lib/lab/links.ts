export const labs = [
  {
    name: '线索拼图',
    icon: 'puzzle',
    to: '/lab',
    intro: '串起消息，找出转折点',
    hint: '把分散的消息放在一起，看看对方从哪一句开始改变要求。',
  },
  {
    name: '二维码透视',
    icon: 'code',
    to: '/lab/qr',
    intro: '不跳转，先看真实域名',
    hint: '从图片里读出二维码，看看它把你引向哪里。全程不会打开目标网址。',
  },
  {
    name: '来电剧场',
    icon: 'ring',
    to: '/lab/call',
    intro: '接听、挂断，改写结局',
    hint: '在模拟手机里核实来电。所有操作都在课堂内进行，不会拨打电话或转账。',
  },
] as const
export type LabPath = (typeof labs)[number]['to']
