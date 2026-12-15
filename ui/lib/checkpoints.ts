// A single transfer question for each lesson. Stored independently of the scored server quiz.
export const checks: Record<string, [string, boolean]> = {
  brush: ['小额佣金已经到账，说明这份垫资兼职有保障。', false],
  authority: ['即使对方展示了证件，遇到“安全账户”也要停止操作并另行核实。', true],
  customer: ['只共享退款页面、不输入密码，就不会泄露支付信息。', false],
  loan: ['注销校园贷前必须先借出剩余额度。', false],
  ticket: ['转卖方要求重新付款来解冻门票，应停止交易。', true],
  game: ['官方平台显示没有收到钱时，买家的付款截图也能作为交付依据。', false],
  recruitment: ['入职前被要求转一笔押金到个人账户，应暂停并找招聘平台核实。', true],
  'red-lines': ['只告诉对方最后一条短信验证码也可能造成资金损失。', true],
  emergency: ['被骗后，最好先委托网络追款团队追钱，追不回再报警。', false],
  verification: ['核实身份时，应从原本就知道的入口重新联系。', true],
  investment: ['群里多数人都晒出盈利截图，就能证明这款投资软件可信。', false],
  acquaintance: ['收到借钱消息，应该拨打自己早已保存的号码确认。', true],
  'training-refund': ['退费需要向专员支付保证金时，可以先交小额测试。', false],
  'financial-aid': ['奖学金涉及收费时，应该向学校资助中心核实。', true],
  'fan-benefit': ['后援会代领免费周边需要支付密码，属于正常核验。', false],
  voice: ['声音像本人也不能证明对方的身份。', true],
  tool: ['写作助手申请读取短信时，即使标注“校园版”也应该先拒绝。', true],
}
export const groups = [
  { name: '校园生活', ids: ['brush', 'recruitment', 'ticket', 'game', 'fan-benefit', 'financial-aid'] },
  {
    name: '身份与金钱',
    ids: ['authority', 'customer', 'loan', 'acquaintance', 'investment', 'training-refund'],
  },
  { name: 'AI 与隐私', ids: ['voice', 'tool', 'red-lines'] },
  { name: '核验与止损', ids: ['verification', 'emergency'] },
]
