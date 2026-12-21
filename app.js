import {toggleSettings} from './frames.js?v=13'
import {describe} from './errors.js?v=14'
import catalog from './catalog.js'
let popup=null,localCamera=null
const $=id=>document.getElementById(id)||popup&&panel.querySelector("#"+id)
const reel=$('reel'),source=$('source'),output=$('output'),panel=$('panel')
const path=(m,id)=>'media/'+(m?'virtual-try-on':'live-transform')+'-'+id
const videoPath=(m,id)=>path(m,id)+(id==='baseball-uniform'?'.webm':'.mp4')
function play(v,url){
 v.srcObject=null
 v.src=url

 return v.play()
}
function option(name,parent,cb,on=false){
 const btn=document.createElement('button')
 btn.type='button';btn.textContent=name;btn.classList.toggle('on',on)
 btn.onclick=cb;parent.append(btn);return btn
}
const extraSampleTopics=[
 [['anime','otome-character','real-person'],['otome-character','yellow-creature','capybara']],
 [['frog-costume','mecha','baseball-uniform'],['mecha','sportswear','frog-costume']]
]
const samples=[
 [['real-person','金发少女',0,0],['anime','动漫少女',0,1],['otome-character','银发少年',1,1],['capybara','水豚',2,2],['yellow-creature','小黄鸟',2,1]],
 [['suit','白色西装',1,2],['mecha','机甲战衣',1,2],['frog-costume','青蛙套装',2,1],['sportswear','运动套装',1,0],['baseball-uniform','棒球服',1,0]]
]
let playing=true
;[[0,'default','原画'],[0,'anime','二次元'],[0,'real-person','换人'],[1,'mecha','机甲'],[1,'suit','换装']].forEach(([m,id,name],i)=>{
 const btn=option('',$('strip'),()=>{
  for(const b of $('strip').children)b.classList.toggle('on',b===btn)
  reel.poster=path(m,id)+'.webp'
  play(reel,videoPath(m,id)).then(()=>{if(!playing)reel.pause()}).catch(()=>{})
 })
 btn.style.backgroundImage='url('+path(m,id)+'.webp)'
 btn.innerHTML='<span>'+name+'</span>'
 if(i===1)btn.click()
})
$('pause').onclick=()=>{playing=!playing;playing?reel.play():reel.pause();$('pause').textContent=playing?'Ⅱ':'▷';$('pause').ariaLabel=playing?'暂停预览':'播放预览'}
$('eye').onclick=()=>{const hide=$('key').type==='text';$('key').type=hide?'password':'text';$('eye').ariaLabel=hide?'显示密钥':'隐藏密钥'}
const cdn=p=>'https://cdn-xmaxai-overseas-1256661457.cos.accelerate.myqcloud.com'+p+'?v=32&presetVersion=20260909'
const sets=[
 [[3,1,5,8,14,21,4,2,6,7,15,16,22],[8,21,14,7,22,15],[1,5,14,2,16,15],[1,2,14,15,16,8,7],[14,15,16,8,7,22]],
 [[1,2,3,6,11,14,23,4,5,7,8,12,15,16,17,18,19,20,21,22,24],[6,9,10,14,4,7,21],[1,3,23,5,7,15,24],[3,24,6,4,1,7],[14,7,2,3,24,21]]
]
const girls=[[1,3,5,8,14,21],[1,2,3,6,9,10,11,13,14,23]]
let view,sdk,rt,stream,live=false,mode=0,sex=2,topic=0,selected=null,busy=false,version=0,stopping=Promise.resolve()
let open=true,turn=[0,0],position=[0,0],drag
let messageTimer
function say(msg=''){
 clearTimeout(messageTimer)
 $('state').textContent=msg
 if(msg)messageTimer=setTimeout(()=>say(),30000)
}
function preview(){
 $('stage').classList.toggle('closeup',!live && !localCamera && mode===0)
 say()
 $('stage').classList.remove('busy')
 if(!live&&!localCamera)play(source,videoPath(mode,'default')).catch(()=>{})
}
function clearEffect(){
 if(view){view.track=undefined;$('screen').hidden=true}
 const active=busy||selected!==null
 version++;selected=null;busy=false;output.hidden=true;output.pause();output.srcObject=null;output.removeAttribute('src');output.load()
 if(rt&&active){const r=rt;stopping=r.disconnect().catch(()=>{if(rt===r)say('连接未正常断开，请结束体验')})}
 preview();render()
}
function showFilter(show){
 $('genderList').hidden=!show
 $('filter').setAttribute('aria-expanded',show)
}
$('filter').onclick=()=>showFilter($('genderList').hidden)
for(const b of $('genderList').children)b.onclick=()=>{
 sex=Number(b.dataset.id);showFilter(false);render();$('filter').focus()
}
document.addEventListener('pointerdown',e=>{if(!$('sex').contains(e.target))showFilter(false)})
$('sex').onfocusout=e=>{if(!$('sex').contains(e.relatedTarget))showFilter(false)}
function render(){
 $('stopEffect').disabled=!busy&&selected===null
 function group(id,labels,val,set){
  const el=$(id);el.replaceChildren()
  labels.forEach((name,i)=>option(name,el,()=>{if(i!==val)set(i)},i===val))
 }
 group('modes',['换人','换装'],mode,i=>{mode=i;topic=0;sex=2;clearEffect()})
 $('filter').firstElementChild.textContent=['女生','男生','全部性别'][sex]
 for(const b of $('genderList').children)b.setAttribute('aria-pressed',Number(b.dataset.id)===sex)
 group('topics',['热门','二次元','影视','角色扮演','游戏'],topic,i=>{topic=i;render()})
 const cards=$('cards');cards.replaceChildren()
 const data=live?sets[mode][topic].map(i=>{
  const [name,img,ref]=catalog[i-1+24*mode]
  return {id:i,name,img:cdn(img),ref:cdn(ref),gender:girls[mode].includes(i)?0:1}
 }):samples[mode].filter(a=>!topic||a[3]===topic||extraSampleTopics[mode][topic-3]?.includes(a[0])).map(([id,name,gender])=>({id,name,gender,img:path(mode,id)+'-reference.webp'}))
 for(const item of data.filter(a=>sex===2||sex===a.gender)){
  const b=option('',cards,()=>apply(item),selected===item.id)
  b.classList.add('card');b.title=item.name;b.disabled=busy
  const img=new Image();img.alt='';img.src=item.img;img.onerror=()=>{img.hidden=true}
  const label=document.createElement('span');label.textContent=item.name
  b.append(img,label)
 }
 fitCards()
}
let lastFailure,connectionPhase='连接实时服务'
function report(error,phase){
 const message=describe(error,phase)
 $('err').textContent='上次错误 · '+message
 say(message)
}
let region='china'
const regions=document.querySelectorAll('#regions button')
for(const button of regions)button.onclick=()=>{
 if(button.dataset.region===region)return
 region=button.dataset.region
 const china=region==='china'
 for(const b of regions)b.setAttribute('aria-pressed',String(b===button))
 $('platform').href=china?'https://platform.xmaxai.com/':'https://platform.xmax.ai/model?mode=CharX&tab=realtime'
 $('platform').textContent=china?'打开国内站 ↗':'打开海外站 ↗'
 $('key').placeholder=china?'请输入国内站 API Key':'请输入海外站 API Key'
 $('key').value=$('result').textContent=$('err').textContent=''
 $('key').type='password'
 $('eye').ariaLabel='显示密钥'
}
function lockGate(locked){
 for(const control of $('gate').querySelectorAll('button,input'))control.disabled=locked
}
function clientFor(key){
 return new sdk.XmaxClient(new sdk.XmaxConfiguration({apiKey:key,environment:sdk.XmaxEnvironment[region],loggerOptions:sdk.XmaxLoggerOption.none}))
}
$('key').oninput=()=>{$('result').textContent='';$('err').textContent=''}
$('verify').onclick=async()=>{
 const key=$('key').value.trim()
 if(!key){$('key').focus();$('result').textContent='请先输入 API Key';return}
 lockGate(true)
 $('result').textContent='正在向 XMAX 查询积分…'
 try{
  sdk=await import('./sdk/index.js')
  const {currentBalance}=await clientFor(key).getCreditBalance()
  $('result').textContent=currentBalance>0?'余额查询成功，剩余 '+currentBalance+' 积分。实时连接需选择素材后验证。':'账户积分为 0，请先充值或使用样片。'
 }catch(e){$('result').textContent=describe(e,'余额查询')}
 finally{
  if(key!==$('key').value.trim())$('result').textContent=''
  lockGate(false)
 }
}
function waitForVideo(video){
 return new Promise((resolve,reject)=>{
  let id
  const timeout=setTimeout(()=>{cleanup();reject({code:'NO_VIDEO'})},12000)
  function cleanup(){
   clearTimeout(timeout)
   video.removeEventListener('timeupdate',ready)
   if(id!==undefined)video.cancelVideoFrameCallback(id)
  }
  function ready(){if(video.videoWidth&&video.readyState>=2){cleanup();resolve()}}
  if(video.requestVideoFrameCallback)id=video.requestVideoFrameCallback(ready)
  video.addEventListener('timeupdate',ready)
 })
}
async function apply(item){
 if(localCamera){say('仅预览摄像头。实时生成请退出后输入 XMAX API Key。');return}
 if(busy)return
 if(selected===item.id){clearEffect();return}
 let phase='准备素材'
 lastFailure=null
 const v=++version
 busy=true;selected=item.id;render()
 say();$('stage').classList.add('busy')
 try{
  if(live){
   await stopping;if(v!==version)return
   const context=new sdk.RealtimeContext({prompt:mode?'视频中人物衣服替换成参考图中衣服，保留原人物面部和发型':'视频中角色替换成参考图中角色',referencePath:item.ref})
   phase="实时生成"
   say("正在连接 XMAX…")
   const remote=await rt.startGeneration({localStream:stream,context})
   if(v!==version)return
   phase='播放生成结果'
   say('正在接收视频…')
   $('screen').hidden=false
   if(!remote.videoTrack)throw {code:'NO_VIDEO'}
   view.track=remote.videoTrack
   await waitForVideo(view.videoElement)
   if(v!==version)return
   say('已收到实时视频 · '+item.name)
   clearTimeout(messageTimer)
   messageTimer=setTimeout(()=>say(),2300)
  }else{
   await play(output,videoPath(mode,item.id))
   if(v!==version)return
   output.currentTime=source.currentTime%output.duration
  }
  if(v!==version)return
  if(live)$('err').textContent=''
  output.hidden=live
  $('stage').classList.remove('busy')
 }catch(e){
  if(v!==version)return
  const failure=e?.apiCode?e:(lastFailure||e)
  clearEffect()
  if(live)report(failure,phase==='实时生成'?connectionPhase:phase)
  else say('样片播放失败，请换用 Chrome')
 }finally{if(v===version){busy=false;render()}}
}
function enter(){
 $('flip').hidden=!live&&!localCamera
 $('result').textContent='';reel.pause();$('gate').reset();$('key').type='password';$('home').hidden=true;$('stage').hidden=false
 document.body.classList.add('playing')
 mode=topic=0;sex=2;turn=[0,0];open=true
 panel.style.width=Math.min(790,innerWidth-24)+'px'
 panel.style.height=Math.min(222,innerHeight-90)+'px'
 preview();render();resetPanel()
}
$('sample').onclick=()=>{live=false;enter()}
$('gate').onsubmit=async e=>{
 e.preventDefault()
 const key=$('key').value.trim()
 if(!key)return
 lockGate(true);$('err').textContent='请允许浏览器使用摄像头…'
 try{
  sdk=await import('./sdk/index.js')
  const client=clientFor(key)
  rt=client.createRealtimeManager(new sdk.RealtimeConfiguration({model:sdk.RealtimeModel.x2_2}))
  const manager=rt
  await manager.setStateListener(state=>{
   if(manager!==rt)return
   if(state.reason?.kind!=='failure'){
    const label={Connecting:'连接实时服务',Connected:'建立视频通道',Starting:'等待模型返回画面',Generating:'更新生成视频'}[state.connectionState]
    if(label){connectionPhase=label;if(busy&&state.connectionState==='Starting')say('等待模型返回画面…')}
    return
   }
   lastFailure=state.reason.error
   if(!busy&&selected!==null){
    clearEffect()
    report(lastFailure,connectionPhase)
   }
  })
  stream=await rt.createLocalCameraStream({videoFormat:sdk.RealtimeCameraFormat.resolution1920x1080,camera:sdk.RealtimeCamera.position(/PICO|Android|Quest/i.test(navigator.userAgent)?sdk.CameraPosition.back:sdk.CameraPosition.front)})
  source.srcObject=new MediaStream([stream.videoTrack.mediaStreamTrack])
  await source.play()
  view=new sdk.XmaxRealtimeVideoView({isInteractionEnabled:false,videoContentMode:sdk.VideoContentMode.fill,fadeInDurationMs:0})
  $('screen').hidden=true
  live=true;enter();view.attach($('screen'));$('err').textContent=''
 }catch(e){
  if(view){view.detach();view=null}
  await rt?.close().catch(()=>{});rt=stream=null
  $('err').textContent=cameraError(e)
 }finally{lockGate(false)}
}
function finish(){
 dock()
 localCamera?.getTracks().forEach(t=>t.stop());localCamera=null
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 toggleSettings(false)
 version++;if(view){view.track=undefined;view.detach();view=null}$('screen').hidden=true;rt?.close().catch(()=>{});stream=rt=null
 for(const v of [source,output]){v.pause();v.srcObject=null;v.removeAttribute('src');v.load()}
 output.hidden=true;selected=null;busy=live=false
 $('stage').hidden=true;$('home').hidden=false;document.body.classList.remove('playing')
 $('gate').reset()
 if(playing)reel.play().catch(()=>{})
}
$('stopEffect').onclick=clearEffect
$('exit').onclick=finish
addEventListener('pagehide',()=>{if(rt||localCamera||popup)finish()})
$('dismiss').onclick=()=>{if(popup)dock();open=false;layout()}
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('stage').hidden){
  if(document.fullscreenElement)return
  if(!$('settings').hidden){toggleSettings(false);$('gear').focus()}
  else if(!$('genderList').hidden){showFilter(false);$('filter').focus()}
  else finish()
 }
})
// Match the original clip to the transformed clip while both are looping.
output.addEventListener('timeupdate',()=>{
 if(!live&&!output.hidden&&source.readyState>=2&&Math.abs(source.currentTime-output.currentTime)>.13)
  source.currentTime=output.currentTime%source.duration
})
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
function fitCards(){
 const cards=$('cards')
 if(!cards.clientWidth)return
 const cols=Math.max(2,Math.floor(cards.clientWidth/88))
 const rows=Math.max(1,Math.round(cards.clientHeight/102))
 const count=cards.querySelectorAll('.card').length
 const slots=Math.max(cols*rows,Math.ceil(count/cols)*cols)
 cards.style.setProperty('--cols',cols)
 cards.style.setProperty('--cell',Math.max(60,cards.clientHeight/rows-10)+'px')
 while(cards.childElementCount>slots)cards.lastChild.remove()
 while(cards.childElementCount<slots){
  const slot=document.createElement('div')
  slot.className='empty'
  cards.append(slot)
 }
}
new ResizeObserver(fitCards).observe($('cards'))
function layout(){
 if(!open)showFilter(false)
 if(popup)return
 panel.hidden=!open
 $('toggle').setAttribute('aria-expanded',String(open))
 $('toggle').ariaLabel=open?'收起面板':'打开面板'
 panel.style.left=position[0]-turn[0]+'px'
 panel.style.top=position[1]-turn[1]+'px'
}
function resetPanel(){
 if(popup)return
 panel.hidden=false
 position=[turn[0]+(innerWidth-panel.offsetWidth)/2,turn[1]+innerHeight-78-panel.offsetHeight]
 layout();fitCards()
}
$('toggle').onclick=()=>{if(popup){dock();return}open=!open;if(open)resetPanel();else layout()}
for(const el of [$('grip'),$('room'),...document.querySelectorAll('.size')]){
 el.onpointerdown=e=>{
  if(e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,box:panel.getBoundingClientRect(),type:el.id||el.classList[1],start:turn}
  el.setPointerCapture(e.pointerId)
 }
 el.onlostpointercapture=()=>drag=null
}
onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 const {box:b,type,start}=drag,dx=e.clientX-drag.x,dy=e.clientY-drag.y
 const right=innerWidth-8,bottom=innerHeight-75
 if(type==='room'){
  turn=[clamp(start[0]-dx,-innerWidth,innerWidth),clamp(start[1]-dy,-innerHeight,innerHeight)]
 }else if(type==='grip'){
  position=[turn[0]+clamp(b.left+dx,8,right-b.width),turn[1]+clamp(b.top+dy,8,bottom-b.height)]
 }else{
  let {left,top}=b,w=b.width,h=b.height
  const minW=Math.min(398,innerWidth-16),minH=Math.min(196,innerHeight-84)
  if(type.endsWith('w')){w=clamp(w-dx,minW,b.right-8);left=b.right-w}
  else w=clamp(w+dx,minW,right-left)
  if(type.startsWith('n')){h=clamp(h-dy,minH,b.bottom-8);top=b.bottom-h}
  else h=clamp(h+dy,minH,bottom-top)
  panel.style.width=w+'px';panel.style.height=h+'px'
  position=[left+turn[0],top+turn[1]]
 }
 layout()
}
$('room').ondblclick=()=>{turn=[0,0];layout()}
onresize=()=>{
 if($('stage').hidden||popup)return
 panel.style.width=Math.min(parseFloat(panel.style.width),innerWidth-20)+'px'
 panel.style.height=Math.min(parseFloat(panel.style.height),innerHeight-90)+'px'
 turn=[0,0];resetPanel()
}

function cameraError(e){
 if(!isSecureContext)return '摄像头需要 HTTPS 或本机地址，请使用 USB 预览或 HTTPS 站点。'
 if(!navigator.mediaDevices?.getUserMedia)return '当前浏览器未提供网页摄像头接口。'
 if(e.name==='NotFoundError')return '浏览器未提供可用摄像头。头显透视画面可能未对网页开放。'
 if(e.name==='NotAllowedError')return '摄像头权限被拒绝，请查看浏览器与系统权限。'
 if(e.name==='NotReadableError')return '摄像头可能正被其他应用使用。'
 return describe(e,'启动摄像头')
}
$('cameraOnly')?.addEventListener('click',async()=>{
 lockGate(true)
 $('err').textContent='请允许浏览器使用摄像头…'
 try{
  localCamera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
  source.srcObject=localCamera;await source.play()
  $('err').textContent='';enter();open=false;layout()
  say('摄像头预览 · 未连接模型')
 }catch(e){
  localCamera?.getTracks().forEach(t=>t.stop());localCamera=null
  $('err').textContent=cameraError(e)
 }finally{lockGate(false)}
})
$('flip').onclick=async()=>{
 if(busy){say('请等待生成完成或先暂停');return}
 const manager=rt,previous=source.srcObject
 $('flip').disabled=true
 try{
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')
  const current=previous.getVideoTracks()[0].getSettings().deviceId
  if(devices.length<2){say('浏览器只提供一路摄像头，无法切换');return}
  if(manager){
   await stopping
   if(rt!==manager)return
   const next=await manager.switchCamera()
   if(rt!==manager)return
   stream=next;source.srcObject=new MediaStream([next.videoTrack.mediaStreamTrack])
  }else{
   const id=devices[(devices.findIndex(d=>d.deviceId===current)+1)%devices.length].deviceId
   const next=await navigator.mediaDevices.getUserMedia({video:{deviceId:{exact:id}},audio:false})
   if(localCamera!==previous){next.getTracks().forEach(t=>t.stop());return}
   previous.getTracks().forEach(t=>t.stop());source.srcObject=localCamera=next
  }
  await source.play()
  const active=source.srcObject.getVideoTracks()[0].getSettings().deviceId
  say(active===current?'未能切换到其他镜头':'已切换摄像头')
 }catch(e){say('无法切换镜头，请确认设备向网页开放了前后摄像头。')}
 finally{$('flip').disabled=false}
}
$('fullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{say('当前浏览器不允许网页全屏，请使用系统窗口的放大功能。')}
}
document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement)))

const slot=panel.parentElement
let watch
function dock(){
 if(!popup)return
 const old=popup
 clearInterval(watch)
 slot.insertBefore(panel,$('fullscreen'))
 popup=null
 $('detach').title=$('detach').ariaLabel='独立窗口'
 $('toggle').title=''
 open=true;resetPanel()
 if(!old.closed)old.close()
}
$('detach').onclick=()=>{
 if(popup){dock();return}
 const win=window.open('','_blank','popup=yes,width=820,height=330')
 if(!win){say('弹窗被拦截，请允许此站点打开新窗口。');return}
 popup=win
 const doc=win.document
 doc.title='XMAX · 分类面板'
 for(const link of document.querySelectorAll('link[rel=stylesheet]')){
  const copy=doc.createElement('link');copy.rel='stylesheet';copy.href=link.href;doc.head.append(copy)
 }
 doc.body.className='playing separate'
 const stage=doc.createElement('section');stage.id='stage'
 const sync=()=>stage.classList.toggle('light',$('stage').classList.contains('light'))
 sync()
 doc.body.append(stage)
 stage.append(panel)
 $('detach').title=$('detach').ariaLabel='收回主窗口'
 $('toggle').title='收回分类面板'
 doc.addEventListener('pointerdown',e=>{if(popup===win&&!$('sex').contains(e.target))showFilter(false)})
 win.addEventListener('keydown',e=>{if(e.key==='Escape')dock()})
 win.addEventListener('resize',fitCards)
 win.addEventListener('load',fitCards)
 watch=setInterval(()=>{if(win.closed)dock();else{sync();fitCards()}},400)
}
