import type {News} from './types'

// Apply the same browser-side privacy filter to text, OCR, follow-ups and rehearsal turns.
const filters:[string,RegExp][]=[
 ['邮箱',/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi],
 ['证件号',/(?<!\d)\d{17}[\dxX](?!\d)/g],
 ['卡号',/(?<!\d)(?:\d[ -]?){15,18}\d(?!\d)/g],
 ['手机号',/(?<!\d)(?:\+?86[ -]?)?1[3-9](?:[ -]?\d){9}(?!\d)/g],
 ['链接',/(?:https?:\/\/|www\.)[a-zA-Z0-9.:%_/?=&#+~-]+/gi],
 ['数字串',/(?<!\d)\d{5,}(?!\d|[ ]?[万千]?元)/g],
]
export function redact(input:string){
 const counts=new Map<string,number>()
 function mask(kind:string){counts.set(kind,(counts.get(kind)||0)+1);return '【'+kind+'已隐藏】'}
 let text=input.replace(/[Ａ-Ｚａ-ｚ０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).trim().replace(/(验证码|动态码|校验码|密码|口令|PIN)([是为:： \t]*)([a-zA-Z0-9_@#!$%^&*.-]{3,})/gi,(_,a,b)=>a+b+mask('密文'))
 for(const [kind,pattern] of filters)text=text.replace(pattern,()=>mask(kind))
 return {text,items:[...counts].map(([kind,count])=>({kind,count}))}
}
export const urgent=/已经?(?:给.{0,8})?(?:转[了过账钱]|付[了过款]|汇款|被盗刷|泄露|被骗|发[过了]验证码|开[了启]共享)|钱转[了过]|被[骗盗][了刷]|刚(?:才)?[转付汇给]了|如何止付/
export const emergencySteps={
 money:['立即停止继续付款，联系银行或支付平台的官方客服申请紧急止付，尽快拨打 110 报警。','保留收款账户、转账时间、金额、订单和聊天记录，交给警方。','告诉辅导员或可信赖的亲友。警惕要求先付费的“追款服务”。'],
 access:['立即退出屏幕共享和远程控制，必要时先断开网络。不要在被共享的设备上输入密码。','用另一台可信设备联系银行和相关平台，申请冻结异常账户并修改密码，退出陌生设备。','保存通话、短信和登录通知。如有资金损失或被威胁，立即拨打 110。'],
 verify:['停止当前对话，不点链接、不扫码、不提供验证码。','自己打开官方 App 或使用原来保存的号码核实，避开对方提供的联系方式。','保存对话记录，在原平台举报可疑账号。遇到威胁可拨打 110。'],
}
export type EmergencyMode=keyof typeof emergencySteps
export const emergencyLabels:Record<EmergencyMode,string>={money:'已经转账',access:'信息已泄露',verify:'尚未操作'}
export const modes=Object.keys(emergencySteps) as EmergencyMode[]
export function linkedCases(items:News[],text:string,category=''){
 // API may return its two default articles even when nothing matched.
 return items.filter(item=>item.category===category||item.tags.some(tag=>text.includes(tag)))
}
export const warnings=[
 {label:'索取隐私',regex:/验证码|银行卡密码|支付密码|共享屏幕|屏幕共享|远程控制|身份证号|会议软件/g,tip:'共享屏幕可能暴露短信、支付页面和账户。不要提供验证码或密码，也不要让对方远程操作。'},
 {label:'诱导付款',regex:/安全账户|取保候审保证金|保证金|垫付|先转账|转入|解冻费|收款码|刷流水|手续费|转账|交押金|充值|交钱|贷款|扫码付款/g,tip:'把付款包装成验证或解冻步骤，会让你在没有交易保障的情况下把钱转出去。先停止付款。'},
 {label:'催促施压',regex:/马上|立即|否则|超时|限时|影响征信|冻结|逮捕|最后.{0,3}名额|涉案|截止|紧急用钱|自动扣费/g,tip:'时间压力容易让人跳过查证。退出当前对话，从独立渠道确认是否确实存在这笔业务。'},
 {label:'切断核验',regex:/不能告诉|保密|别打电话|不要告诉|不要联系|私下交易|绕过平台|不走平台|不要走平台|不要挂断/g,tip:'阻止你找别人核实，或要求绕开平台担保，会让你失去外部帮助。请直接联系本人或官方渠道。'},
 {label:'利益诱导',regex:/返利|返款|佣金|连单|点赞员|高收益|稳赚|免费领取|内部票|内部消息|提现|日赚/g,tip:'对方可能用小额好处或稀缺名额吸引你。到账截图、收益承诺和首次返款都不能证明后续交易安全。'},
]
export function clues(text:string){
 const matches=warnings.flatMap(rule=>Array.from(text.matchAll(rule.regex),m=>({start:m.index!,word:m[0],label:rule.label,tip:rule.tip})))
 return matches.sort((a,b)=>a.start-b.start||b.word.length-a.word.length).filter((m,i,list)=>!i||m.start>=list[i-1].start+list[i-1].word.length)
}
export const tone=(score:number)=>score>=75?'danger':score>=55?'orange':score>=30?'caution':'calm'
