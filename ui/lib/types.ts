export interface News {
  id: string
  title: string
  category: string
  source: string
  published: string
  loss: string
  summary: string
  lesson: string
  tags: string[]
  url: string
}
export interface Knowledge {
  id: string
  category: string
  title: string
  text: string
  keywords: string[]
  score: number
}
export interface Scenario {
  id: string
  title: string
  label: string
  opening: string
  goal: string
  steps: string[]
}
export interface Message {
  role: 'user' | 'assistant'
  content: string
}
export interface Feedback {
  reply: string
  feedback: string
  risk_delta: number
  safer_reply: string
  provider: string
  finished: boolean
}
export interface Advice {
  answer: string
  evidence: Knowledge[]
  cases: News[]
  provider: string
}
export interface RiskReport {
  id: string
  created_at: string
  provider: string
  category: string
  score: number
  level: string
  summary: string
  explanation: string
  signals: { keyword: string; quote: string }[]
  urgency_words: string[]
  critical_actions: { title: string; explanation: string }[]
  actions: string[]
  questions: string[]
  related_cases: News[]
  evidence: Knowledge[]
  redactions: { kind: string; count: number }[]
  model_error?: string
  duration_ms: number
  boundary: string
  report_markdown: string
}
export interface Report extends RiskReport {
  source_message: string
  input: 'text' | 'image'
  done: string[]
  modelNote?: string
  qualifier?: 'money' | 'access' | 'notice' | 'request' | 'context'
  raw?: { score: number; category: string; level: string }
  private?: boolean
}
export interface Question {
  id: string
  category: string
  question: string
  options: string[]
}
export interface Detail {
  id: string
  category: string
  correct: boolean
  selected: number
  answer: number
  explanation: string
}
export interface Grade {
  score: number
  level: string
  correct: number
  total: number
  details: Detail[]
}
export interface TestRecord extends Grade {
  id: number
  date: string
}
export interface PracticeRecord {
  id: number
  scenario: string
  score: number
  date: string
  missed: number[]
}
export interface Profile {
  nickname: string
  role: string
  interests: string[]
  save: boolean
}
export interface Progress {
  campus?: string[]
  calls?: import('./lab/calls').CallRecord[]
  profile: Profile
  reports: Report[]
  practice: PracticeRecord[]
  learning: string[]
  challenges: TestRecord[]
  favorites: string[]
  learnedAt: Record<string, string>
}
export interface Account {
  id: string
  name: string
  nickname: string
  guest?: boolean
}
