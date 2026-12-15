import { courses } from './courses'
import { courseFor, courseLink, topicIDs, practiceLink, themes, isTopic } from './topics'
import type { Progress } from './types'

export function activity(p: Progress) {
  const times = [
    ...p.practice.map((r) => r.date),
    ...(p.calls || []).map((r) => r.date),
    ...p.reports.map((r) => r.created_at),
    ...p.challenges.map((r) => r.date),
    ...Object.values(p.learnedAt),
  ]
  return Array.from({ length: 14 }, (_, i) => {
    const day = new Date()
    day.setHours(12, 0, 0, 0)
    day.setDate(day.getDate() - (13 - i))
    const count = times.filter((t) => new Date(t).toDateString() === day.toDateString()).length
    return { day: day.getDate(), label: day.getMonth() + 1 + ' 月 ' + day.getDate() + ' 日', count }
  })
}
export function recommend(p: Progress) {
  const practice = p.practice[0]
  const miss = p.challenges[0]?.details.find(
    (d) =>
      !d.correct && !p.learning.includes(courseFor(d.category, d.category === '虚假购物' ? '门票' : '')),
  )
  if (miss) {
    const course = courses.find(
      (c) => c.id === courseFor(miss.category, miss.category === '虚假购物' ? '门票' : ''),
    )!
    return {
      title: '复习「' + course.title + '」',
      reason: '上次挑战中，这类问题还需要巩固。',
      link: courseLink(course.id),
      label: '查看短课',
    }
  }
  if (practice && practice.missed.length && isTopic(practice.scenario)) {
    return {
      title: '再练一次「' + themes[practice.scenario].title + '」',
      reason: '上次演练第 ' + practice.missed.map((i) => i + 1).join('、') + ' 轮还可以改进。',
      link: practiceLink(practice.scenario),
      label: '重新练习',
    }
  }
  const topic = [...p.profile.interests.filter(isTopic), ...topicIDs].find(
    (id) => !p.practice.some((item) => item.scenario === id),
  )
  if (topic)
    return {
      title: '试试「' + themes[topic].title + '」',
      reason: themes[topic].hint + '在三轮对话里，练习识别和拒绝。',
      link: practiceLink(topic),
      label: '开始演练',
    }
  return {
    title: '测测今天的反诈能力',
    reason: '全部演练已经完成，试着把知识用在不同情境里。',
    link: '/challenge',
    label: '每日挑战',
  }
}
export function milestones(p: Progress) {
  const unique = new Set(p.practice.map((t) => t.scenario)).size
  return [
    { icon: 'shield', label: '初次识别', desc: '保存首份检测报告', active: p.reports.length > 0 },
    { icon: 'ring', label: '听声辨意', desc: '完成一通来电复盘', active: !!p.calls?.length },
    {
      icon: 'contact',
      label: '多方求证',
      desc: '完成 4 个来电剧本',
      active: new Set(p.calls?.map((r) => r.story)).size >= 4,
    },
    { icon: 'chat', label: '冷静应答', desc: '完成一场演练', active: unique > 0 },
    { icon: 'school', label: '勤学善思', desc: '完成 5 节短课', active: p.learning.length >= 5 },
    { icon: 'ticket', label: '举一反三', desc: '练习 3 个不同场景', active: unique >= 3 },
    {
      icon: 'trophy',
      label: '反诈先锋',
      desc: '挑战成绩达到 90 分',
      active: p.challenges.some((c) => c.score >= 90),
    },
    { icon: 'gift', label: '案例收藏家', desc: '收藏 3 个案例', active: p.favorites.length >= 3 },
    {
      icon: 'growth',
      label: '全勤课堂',
      desc: '完成所有短课',
      active: p.learning.length >= courses.length,
    },
    { icon: 'job', label: '全能守护', desc: '练完所有场景', active: unique >= topicIDs.length },
  ]
}
