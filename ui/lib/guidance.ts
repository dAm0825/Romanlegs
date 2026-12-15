import { request, isModel } from './api'
import { linkedCases, urgent, leaked, emergencySteps, unsafeResponse } from './safety'
import { scenarioFor, themes, type Topic } from './topics'
import { courses } from './courses'
import type { Advice, Message } from './types'

export interface Exchange extends Advice {
  question: string
  hidden: number
  topic?: Topic
  help: boolean
  matches: string[]
}
export function inferTopic(text: string): Topic | undefined {
  const match = scenarioFor('', text)
  if (match) return match
  const words: [RegExp, Topic][] = [
    [/兼职|佣金|刷单|垫付|返利/, 'part-time'],
    [/退款|退费|扣费|客服|共享屏幕|屏幕共享/, 'customer'],
    [/朋友|同学借|熟人|借钱|好友|室友/, 'friend'],
    [/贷款|征信/, 'loan'],
    [/理财|投资|稳赚/, 'investment'],
    [/公安|警察|保密|涉案|安全账户/, 'authority'],
    [/皮肤|游戏|装备|解冻费/, 'game'],
    [/周边|后援会|签名专辑/, 'merch'],
    [/补助|资助中心/, 'scholarship'],
  ]
  return words.find(([re]) => re.test(text))?.[1]
}

export async function guide(
  question: string,
  previous: Exchange[],
  hidden: number,
  signal: AbortSignal,
): Promise<Exchange> {
  const history = previous.slice(-3).flatMap<Message>((t) => [
    { role: 'user', content: t.question },
    { role: 'assistant', content: t.answer },
  ])
  const result = await request<Advice>('assistant', { question, history }, signal)
  const context =
    question +
    ' ' +
    previous
      .slice(-2)
      .map((t) => t.question)
      .join(' ')
  const topic = inferTopic(question) || previous.at(-1)?.topic
  const help =
    urgent.test(question) ||
    leaked.test(question) ||
    /止付|已经转账|转了钱|遭遇诈骗|已经泄露|如何报警/.test(question)
  const play = topic && themes[topic]
  const lesson = play && courses.find((c) => c.id === play.course)
  // Prefer evidence matching the current question over generic results from past turns.
  const weight = (words: string[]) =>
    words.reduce((score, w) => score + (question.includes(w) ? 3 : context.includes(w) ? 1 : 0), 0)
  const evidence = result.evidence
    .filter((d) => weight(d.keywords) > 0 || d.score >= 8)
    .sort((a, b) => weight(b.keywords) - weight(a.keywords) || b.score - a.score)
  const cases = linkedCases(result.cases, context, evidence[0]?.category)
  const matches = [
    ...new Set(evidence.flatMap((d) => d.keywords.filter((w) => context.includes(w)))),
  ].slice(0, 6)
  const useModel =
    isModel(result.provider) && !!result.answer.trim() && !unsafeResponse.test(result.answer)
  let answer = result.answer
  if (!useModel) {
    if (help)
      answer =
        emergencySteps[leaked.test(question) && !urgent.test(question) ? 'access' : 'money'].join('\n')
    else if (/怎么拒绝|如何拒绝|怎么回|怎样回|拒绝话术/.test(question)) {
      answer =
        '可以直接结束对话。如果需要一句回复，可以这样说：\n“我不会在这里转账、共享屏幕或提供个人信息。我会通过' +
        (play ? play.verify : '官方渠道') +
        '自行核实。”\n发出后无需等待对方同意。'
    } else if (/保护账户|撤销授权|修改密码/.test(question)) {
      answer = emergencySteps.access.join('\n')
    } else if (/证据|留证|截图要/.test(question)) {
      answer =
        '保留完整聊天、账号主页、通话记录和转账凭证，按时间顺序记下金额和操作。把原件交给警方，不要公开带个人信息的截图。'
    } else if (/验证|核实|核验|求证/.test(question) && play) {
      answer = '不要沿用对方发来的联系方式。请通过' + play.verify + '核实。\n' + lesson?.warning
    } else if (lesson && (topic === 'voice' || topic === 'tool')) {
      answer = lesson.summary + '\n' + lesson.principles.join('。\n') + '。'
    } else if (evidence.length || lesson) {
      const main = lesson?.warning || evidence[0]?.text
      const basis = evidence[0]?.text
      answer =
        '先停止操作。' +
        main +
        (main !== basis && basis ? '\n' + basis : '') +
        (play ? '\n请通过' + play.verify + '独立核实。' : '')
    } else {
      answer =
        '现有信息还不足以匹配具体套路。请补充对方自称谁、提出了什么要求。核实前不要转账、共享屏幕或提供验证码。'
    }
  }
  return {
    question,
    answer,
    evidence,
    cases,
    provider: useModel ? 'AI 辅助回答' : '本地知识库',
    hidden,
    topic,
    help,
    matches,
  }
}
