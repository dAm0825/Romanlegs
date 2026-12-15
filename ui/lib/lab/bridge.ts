import { redact } from '../safety'
export const channels = ['聊天', '短信', '来电', '群聊', '网页', '二维码', '截图', '检测报告'] as const
export type Channel = (typeof channels)[number]
export interface Fragment {
  channel: Channel
  text: string
}
// Single-use, in-memory handoffs. Do not put messages or decoded URLs in the address bar.
let staged: Fragment[] = []
export function passFragment(channel: Channel, text: string) {
  staged = [{ channel, text: redact(text).text }]
}
export function passCall(lines: string[]) {
  staged = lines.map((text) => ({ channel: '来电', text: redact(text).text }))
}
export function receiveFragment() {
  const part = staged
  staged = []
  return part
}
