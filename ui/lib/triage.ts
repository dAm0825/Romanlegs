import { isModel } from './api'
import type { Report } from './types'
import { clues, emergencySteps, leaked, linkedCases, tone, urgent, unsafeResponse } from './safety'
import { scenarioFor, themes } from './topics'

type Signal = ReturnType<typeof clues>[number]
function cautionBefore(text: string, mark: Signal) {
  const stem = text.slice(Math.max(0, mark.start - 13), mark.start)
  const end = text.slice(mark.start + mark.word.length, mark.start + mark.word.length + 12)
  return (
    /(?:不要|别|严禁|拒绝|切勿|不[会能可]|请勿|不能|禁止|谨防|避免|无需|请勿将|警惕)[^，。！？；\n]{0,9}$/.test(
      stem,
    ) || /^(?:绝对|一定|千万|也|请|都)?(?:别|请勿|不要|不得|不应|不可以|不能|不要提供|切勿)/.test(end)
  )
}
export function classify(text: string): Report['qualifier'] {
  const marks = clues(text)
  const actions = marks.filter((m) => ['诱导付款', '索取隐私'].includes(m.label))
  const isolation = marks.some((m) => m.label === '切断核验')
  const asks =
    /告诉我|转给我|发给我|立即支付|转到|告诉客服|发我|给我转|帮忙转|进群|保证金|加我|扫.{0,3}码|点.{0,3}链接|【链接已隐藏】|下载|安装|按我说的|领取福利/.test(
      text,
    )
  const reminder =
    actions.length > 0 && actions.every((m) => cautionBefore(text, m)) && !asks && !isolation
  if (reminder && !urgent.test(text)) return 'notice'
  if (urgent.test(text)) return 'money'
  if (leaked.test(text)) return 'access'
  if (actions.length || isolation || asks) return 'request'
  if (
    /(?:学校|官方|奖学金|助学金|退款|订单)/.test(text) &&
    !marks.length &&
    /查收|已到账|已发放|已入账|已取消|官网查询|已经到账/.test(text)
  )
    return 'context'
  return undefined
}
export function reportTone(r: Report) {
  if (r.qualifier === 'money' || r.qualifier === 'access') return 'danger'
  if (r.qualifier === 'notice' || r.qualifier === 'context') return 'sky'
  if (r.qualifier === 'request' && r.score < 55) return 'orange'
  return tone(r.score)
}
export function interpret(input: Report): Report {
  const text = input.source_message
  const qualifier = classify(text)
  const topic = scenarioFor(input.category, text)
  const r = { ...input, qualifier }
  delete r.model_error
  r.questions = []
  if ([r.summary, r.explanation, ...r.actions].some((s) => unsafeResponse.test(s))) {
    r.provider = '本地安全提示'
    r.summary = '先停止操作，不使用对方提供的联系方式。通过独立的官方渠道核实。'
    r.explanation = '回复中包含无法核实的联系方式或操作引导，已改为显示本地安全建议。'
    r.actions = [...emergencySteps.verify]
  }
  const raw = { category: r.category, score: r.score, level: r.level }
  // Keep the API's numerical rule score intact. Context affects the recommended
  // action and its priority, never the original score or the presence of evidence.
  if (qualifier === 'money' || qualifier === 'access') {
    r.level = qualifier === 'money' ? '优先止付' : '保护账户'
    r.category = qualifier === 'money' ? '疑似已付款' : '疑似信息泄露'
    r.summary = emergencySteps[qualifier][0]
    r.explanation =
      '原文提到可能已经发生的操作。即使没有匹配到特定诈骗类型，也请首先确认账户安全。如与实际情况不符，可以切换处置清单。'
    r.actions = [...emergencySteps[qualifier]]
  } else if (qualifier === 'notice' || qualifier === 'context') {
    r.level = '结合语境核实'
    r.category = qualifier === 'notice' ? '疑似安全提醒' : '疑似业务通知'
    r.summary =
      qualifier === 'notice'
        ? '这段话更像在提醒你不要进行危险操作。仅凭关键词无法判断发送者是否可信。'
        : '这段话提到业务结果，尚未看到明确的付款、授权或提供资料的要求。请通过原有渠道查询。'
    r.explanation =
      '关键词规则可能把提醒与索取混为一谈。留意对方是否附带陌生链接，或者在后续要求你转账、泄露隐私。'
    r.actions = [
      '不点击来历不明的链接，也不拨打消息里的电话。',
      '自己打开官方平台核对通知，联系本人或主管部门确认。',
    ]
  } else if (qualifier === 'request' && r.score < 55) {
    const context = clues(text)
    const privacy = context.some((m) => m.label === '索取隐私')
    const money = context.some((m) => m.label === '诱导付款')
    r.level = '暂停核验'
    r.category = topic ? themes[topic].tag : money ? '涉及资金' : privacy ? '涉及敏感权限' : '可疑操作'
    r.summary = money
      ? '消息提到资金操作。先不要转钱、充值或扫码，请独立确认对方和收款方身份。'
      : privacy
        ? '这段话涉及个人信息或设备权限。不要授权、安装应用或提供验证码。'
        : '不要使用陌生链接或按对方要求操作。请先离开这段对话，独立核实。'
    r.explanation =
      '原始规则分较低，但没有匹配典型诈骗模板并不表示安全。' +
      (context[0]?.tip || '先核实发送者和操作入口。')
    r.actions = [...emergencySteps.verify]
  }
  if (r.level !== raw.level) {
    if (isModel(r.provider)) r.modelNote = input.explanation
    r.raw = raw
    r.provider = '网页情境核验'
  }
  if (r.level === '低风险') r.level = '未见明显风险'
  r.evidence = r.evidence.filter(
    (doc) =>
      doc.category === r.category || doc.keywords.some((w) => text.includes(w)) || doc.score >= 15,
  )
  r.related_cases = linkedCases(r.related_cases, text, r.category)
  // Rebuild the downloadable version from what the reader actually sees.
  r.report_markdown = [
    '# 明辨 · 风险报告 ' + r.id,
    '',
    r.level + ' · ' + r.category,
    '原始规则分 ' + r.score + '/100（非诈骗概率）',
    '',
    r.summary,
    '',
    r.explanation,
    ...(r.modelNote ? ['', '## AI 补充分析', r.modelNote] : []),
    '',
    '## 处置建议',
    ...r.actions.map((a) => '- ' + a),
    '',
    '## 相关知识',
    ...r.evidence.map((d) => '- ' + d.title),
    '',
    r.boundary,
  ].join('\n')
  return r
}
