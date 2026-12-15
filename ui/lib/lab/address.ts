import { parse } from 'tldts'

export const posters = [
  {
    id: 'aid',
    label: '助学金登记',
    heading: '秋季助学金补录',
    copy: '扫码核对领取资格',
    icon: 'university',
    tone: 'sky',
  },
  {
    id: 'jump',
    label: '社团报名',
    heading: '社团开放周',
    copy: '扫码填写报名表',
    icon: 'gift',
    tone: 'iris',
  },
  {
    id: 'campus',
    label: '图书借阅',
    heading: '校园图书馆',
    copy: '扫码查询馆藏',
    icon: 'school',
    tone: 'mint',
  },
] as const
export type Poster = (typeof posters)[number]

function httpAddress(text: string) {
  const value = text.trim()
  if (!value || value.length > 8192 || /[\s\u0000-\u001f\u007f\\]/.test(value)) return
  try {
    // Bare hosts are accepted for comparison. Other schemes never become links.
    const input = /^https?:\/\//i.test(value)
      ? value
      : value.startsWith('//')
        ? 'https:' + value
        : /^[^/:@?#]+\.[^/:@?#]+(?::\d+)?(?:[/?#]|$)/u.test(value)
          ? 'https://' + value
          : ''
    if (!input) return
    const url = new URL(input)
    return url.hostname ? url : undefined
  } catch {
    return
  }
}
function hostOf(url: URL) {
  return url.hostname.toLowerCase().replace(/\.+$/, '')
}
const parseHost = (host: string) => parse(host, { allowPrivateDomains: true, extractHostname: false })
export function reference(value: string) {
  const url = httpAddress(value)
  if (!url || url.username || url.password) return ''
  const host = hostOf(url)
  const result = parseHost(host)
  if (
    !result.domain ||
    result.isIp ||
    (!result.isIcann && !result.isPrivate && !host.endsWith('.example'))
  )
    return ''
  return host
}
function hidden(value: string) {
  if (/^wifi:/i.test(value))
    return {
      title: '无线网络配置',
      copy: '这个码可能包含网络名称和密码，已隐藏。通过学校信息中心核实名称，避免连接不明热点。',
    }
  if (/^(?:weixin:\/\/wxpay|alipay|wxp:|unionpay:|000201)/i.test(value))
    return {
      title: '疑似支付指令',
      copy: '请在支付平台内独立核对收款人、用途及金额。此处无法确认收款方身份。',
    }
  if (/^(?:weixin:|dingtalk:|intent:|taobao:|tel:|sms:|mailto:)/i.test(value))
    return {
      title: '应用或通信指令',
      copy: '内容可能唤起其他应用、拨号或发信息。未执行该指令。请自行打开官方应用核对。',
    }
  if (/^(?:javascript:|data:|file:|blob:)/i.test(value))
    return {
      title: '非常规地址',
      copy: '包含文件或脚本类指令。请勿复制到地址栏运行，也不要按要求安装程序。',
    }
  return {
    title: '未提取到网页地址',
    copy: '内容可能是普通文字、登录凭据或不完整的链接。已隐藏原文，不要把登录码转发给他人。',
  }
}
const compactors = new Set([
  't.cn',
  'bit.ly',
  'tinyurl.com',
  'suo.im',
  'url.cn',
  'dwz.cn',
  'is.gd',
  't.co',
  'shorturl.at',
  'qrco.de',
])
const knownPay = ['qr.alipay.com', 'wx.tenpay.com', 'payapp.weixin.qq.com']
function outside(url: URL, domain: string) {
  // Inspect one embedded destination statically. Never issue a network request, even for short links.
  for (const [key, v] of url.searchParams) {
    if (
      !/url|next|to$|return|dest|redirect|goto|continue|target|link|^u$/i.test(key) &&
      !/^https?:\/\//i.test(v)
    )
      continue
    let dest = v
    try {
      if (!/^https?:\/\//i.test(v)) dest = decodeURIComponent(v)
    } catch {
      continue
    }
    const found = httpAddress(dest)
    if (!found) continue
    const other = hostOf(found)
    if ((parseHost(other).domain || other) !== domain) return other
  }
  return ''
}
export interface Notice {
  label: string
  tip: string
  tone: 'risk' | 'attention' | 'context'
}
export function inspect(raw: string, known: string) {
  const url = httpAddress(raw)
  const valid = reference(known)
  if (!url) return { kind: 'other' as const, ...hidden(raw.trim()) }
  const host = hostOf(url)
  const parsed = parseHost(host)
  const domain = parsed.domain || host
  const part = parsed.domain ? host.slice(0, -domain.length) : ''
  const hop = outside(url, domain)
  const claim = valid ? (host === valid || host.endsWith('.' + valid) ? 'match' : 'mismatch') : 'unknown'
  const notes: Notice[] = []
  function risk(label: string, tip: string) {
    notes.push({ label, tip, tone: 'risk' })
  }
  function caution(label: string, tip: string) {
    notes.push({ label, tip, tone: 'attention' })
  }
  function fact(label: string, tip: string) {
    notes.push({ label, tip, tone: 'context' })
  }
  if (claim === 'mismatch')
    risk(
      '与参照域名不一致',
      host.includes(valid)
        ? '熟悉的字样出现在其他位置，实际站点不属于填写的参照域名。'
        : '主机名既不等于参照域名，也不是它的下级域名。应从原有官方入口重新查找。',
    )
  if (url.username || url.password)
    risk('网址含有身份字段', '已隐藏 @ 左侧内容。真正的主机名在 @ 右侧，不要被前面的名称误导。')
  if (hop)
    risk(
      '参数含有其他站点',
      '地址中嵌入了 ' + hop + '。页面可能把你带离当前站点，是否实际跳转无法离线验证。',
    )
  if (parsed.isIp || host === 'localhost' || !parsed.domain)
    caution('无法核对常规站点域名', '可能是数字地址、设备名或不完整的域名。请从原始官方入口重新访问。')
  else if (!parsed.isIcann && !parsed.isPrivate && !host.endsWith('.example'))
    caution('后缀不明', '本机后缀表无法确认该地址的注册边界，页面仅展示推测的分段。')
  if (host.includes('xn--'))
    caution('含国际化域名编码', '浏览器可能显示相似的字符。请核对完整的 ASCII 域名，避免仅凭外观判断。')
  if (compactors.has(domain) || compactors.has(host))
    caution('疑似短链接', '离线无法得知最后落到哪个网站。可请对方给出官方发布位置。')
  if (url.port)
    caution('使用了自定义端口', '普通校园业务不一定需要额外端口。请以学校公开的完整访问地址为准。')
  if (!/^https?:\/\//i.test(raw.trim()))
    caution('未提供完整协议', '已按主机名拆解，无法判断原始地址是否使用加密连接。')
  else if (url.protocol === 'http:')
    caution('未使用 HTTPS', '不要在此类页面输入密码、身份证号或验证码。')
  if (knownPay.includes(host))
    caution('可能涉及支付', '支付平台的域名无法证明具体收款人可信。先核对收款方和用途。')
  if (claim === 'match')
    fact('符合参照域名范围', '这只能说明主机名符合你填写的范围。子站内容、接收人和业务仍需核实。')
  if (!notes.length)
    fact('仅完成地址拆解', '尚未提供可独立核实的参照。即使使用 HTTPS，也不能证明运营者身份。')
  const level = notes.some((n) => n.tone === 'risk')
    ? 'risk'
    : notes.some((n) => n.tone === 'attention')
      ? 'attention'
      : 'context'
  const title =
    level === 'risk'
      ? '先暂停，独立核实'
      : level === 'attention'
        ? '还有信息需要核对'
        : claim === 'match'
          ? '域名相符，内容待核实'
          : '已读出地址'
  return {
    kind: 'web' as const,
    domain,
    host,
    part,
    scheme: /^https?:\/\//i.test(raw.trim()) ? url.protocol.slice(0, -1).toUpperCase() : '未标明',
    port: url.port,
    claim,
    notes,
    title,
    level,
    hop,
    brief:
      '二维码指向一个网页。' +
      notes.map((n) => n.label + '。').join('') +
      (hop ? '有诱导跳转的可能。' : ''),
  }
}
