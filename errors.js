// Only display known categories and numeric codes. Never print API payloads or user credentials.
const business={
 46001:'请求缺少密钥，请重新填写。',46002:'平台未识别这把密钥，请使用 XMAX 全球平台的 API Key。',
 46003:'请求缺少模型名称。',46005:'平台未识别 X2.2 模型。',
 46012:'会话不存在，请重新进入。',46013:'会话与当前账号不匹配。',46014:'会话已关闭，请重新进入。',46015:'会话超时，请重新进入。',
 46017:'账户积分不足，请在 XMAX 平台查看余额。',46018:'临时密钥已过期，请换用新密钥。',46019:'临时密钥已达到积分上限。',
 40032:'参考图地址无效，请换一张素材。',40033:'平台无法识别参考图，请换一张素材。'
}
const http={401:'平台认证未通过，请核对密钥。',402:'请检查账户的支付状态和可用额度。',403:'平台拒绝访问，请核对账号权限。',429:'请求受到限制，请检查并发会话或稍后重试。'}
const codes={
 NO_VIDEO:"没有收到可播放的视频帧，已请求断开生成。请用 Chrome 打开重试。",
 INVALID_API_KEY:'密钥无效，请检查输入。',INVALID_CONFIGURATION:'SDK 配置无效，请检查模型和摄像头格式。',INVALID_STATE:'当前会话状态异常，请结束体验后重新打开。',
 NETWORK_ERROR:'未能连接平台，请检查网络或尝试 Chrome。',API_ERROR:'平台未能处理请求。',SESSION_ERROR:'实时会话异常，请结束体验后重新进入。',
 RTC_ERROR:'实时音视频连接失败，请用 Chrome 或切换网络重试。',MEDIA_ERROR:'视频流处理失败，请检查摄像头是否仍可用。',
 TIMEOUT:'等待平台响应超时，请稍后重试。',UNSAFE_IMAGE:'参考图未通过平台审核，请换一张。',DOWNLOAD_ERROR:'读取素材失败，请更换素材。',CAMERA_PERMISSION_DENIED:'请允许浏览器使用摄像头。'
}
export function describe(e,phase){
 const api=Number.isInteger(e?.apiCode)?e.apiCode:null
 const status=Number.isInteger(e?.httpStatus)?e.httpStatus:null
 const code=Object.hasOwn(codes,e?.code)?e.code:''
 const label=[code,api&&'API '+api,status&&'HTTP '+status].filter(Boolean).join(' · ')
 const reason=business[api]||http[status]||(status>=500?'平台服务暂时异常，请稍后重试。':codes[code])||'未收到可识别的错误码，请结束体验后重试。'
 return phase+'未完成。'+reason+(label?'（'+label+'）':'')
}
