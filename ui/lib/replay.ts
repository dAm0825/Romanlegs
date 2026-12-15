import type { Topic } from './topics'
import { redact } from './safety'

// Single-use hand-off. Only the topic travels in the URL; the excerpt is never
// written into history, practice scores, analytics, or another user's storage.
let transfer: { topic: Topic; message: string } | undefined
export function handOff(topic: Topic, text: string) {
  transfer = { topic, message: redact(text).text.slice(0, 400) }
}
export function takeExcerpt(topic: Topic) {
  const message = transfer?.topic === topic ? transfer.message : ''
  transfer = undefined
  return message
}
export function excerptAt(text: string, at: number) {
  let start = at,
    end = at
  const separator = /[。；？！\n]/
  while (start > 0 && at - start < 100 && !separator.test(text[start - 1])) start--
  while (end < text.length && end - at < 180 && !separator.test(text[end])) end++
  return text.slice(start, end + 1).trim()
}
