const $=id=>document.getElementById(id)
const styles=[['open','底部出血'],['camera','四角取景'],['glass','玻璃悬窗'],['soft','柔边窗口'],['photo','实体相纸'],['portal','椭圆传送门'],['rift','破壁窗口']]
const room=$('room'),settings=$('settings'),gear=$('gear')
const defaults=i=>({dim:i===3?0:35,inset:i===6?11:7,feather:6,rough:68,thickness:55})
const profiles=styles.map((_,i)=>defaults(i))
let index=3,light=false
const lightLevels=styles.map(()=>35)
const darkLevels=profiles.map(p=>p.dim)
function theme(next){
 if(next===light)return
 const previous=light?lightLevels:darkLevels
 const levels=next?lightLevels:darkLevels
 profiles.forEach((p,i)=>{previous[i]=p.dim;p.dim=levels[i]})
 light=next
 $('stage').classList.toggle('light',light)
 $('lightMode').setAttribute('aria-pressed',String(light))
 $('darkMode').setAttribute('aria-pressed',String(!light))
 $('dimName').textContent=light?'框外提白':'框外压暗'
 select(index)
}
$('lightMode').onclick=()=>theme(true)
$('darkMode').onclick=()=>theme(false)
function paint(){
 const {dim,inset,feather}=profiles[index]
 const kind=styles[index][0]
 const x=kind==='portal'?inset+12:inset,y=inset*.72
 room.dataset.style=kind
 const vars={x:x+'%',y:y+'%',dim:dim/100,fx:feather+'%',fy:feather+'%'}
 for(const [k,v] of Object.entries(vars))room.style.setProperty('--'+k,v)
 if(kind==='rift')drawRift(inset,profiles[index].rough)
 else $('rim').replaceChildren()
 // Rotate only the aperture. Keep the video registered with the full camera image.
 if(kind==='photo'){
  const w=room.clientWidth,h=room.clientHeight,angle=-1.4*Math.PI/180
  const a=w*(.5-x/100),b=h*(.5-y/100)
  const points=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>
   (w/2+u*Math.cos(angle)-v*Math.sin(angle))+'px '+(h/2+v*Math.cos(angle)+u*Math.sin(angle))+'px')
  room.style.setProperty('--photo','polygon('+points.join(',')+')')
 }
}
function select(i){
 index=(i+styles.length)%styles.length
 Array.from($('styles').children).forEach((b,n)=>b.setAttribute('aria-pressed',n===index))
 $('softLabel').hidden=index!==3
 $('roughLabel').hidden=$('thicknessLabel').hidden=index!==6
 for(const [k,v] of Object.entries(profiles[index])){
  $(k).value=v;$(k+'Value').value=v+'%'
 }
 paint()
}
styles.forEach(([kind,name],n)=>{
 const b=document.createElement('button')
 b.dataset.style=kind
 b.innerHTML='<span aria-hidden="true"></span>'+name
 b.onclick=()=>select(n)
 $('styles').append(b)
})
for(const name of Object.keys(defaults(0))){
 $(name).oninput=e=>{
  profiles[index][name]=e.target.valueAsNumber
  $(name+'Value').value=e.target.value+'%'
  paint()
 }
}
const compare=$('compare')
function original(on){
 room.classList.toggle('original',on)
 compare.classList.toggle('held',on)
}
compare.onpointerdown=e=>{if(e.button===0){compare.setPointerCapture(e.pointerId);original(true)}}
compare.onpointerup=compare.onpointercancel=compare.onlostpointercapture=compare.onblur=()=>original(false)
compare.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();original(true)}}
compare.onkeyup=()=>original(false)
window.addEventListener('blur',()=>original(false))
export function toggleSettings(on){
 original(false)
 settings.hidden=!on
 gear.setAttribute('aria-expanded',String(on))
}
gear.onclick=()=>toggleSettings(settings.hidden)
$('hideSettings').onclick=()=>toggleSettings(false)
$('resetFrame').onclick=()=>{profiles[index]=defaults(index);if(light)profiles[index].dim=35;select(index)}
document.addEventListener('pointerdown',e=>{
 if(!settings.hidden&&!settings.contains(e.target)&&!gear.contains(e.target))toggleSettings(false)
})
document.addEventListener('keydown',e=>{
 if(settings.hidden||e.target.tagName==='INPUT'||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1))
})
new ResizeObserver(paint).observe(room)
select(index)

// One fixed contour drives both the video mask and the broken wall cross-section.
function drawRift(margin,rough){
 const w=room.clientWidth,h=room.clientHeight
 if(!w||!h)return
 const scale=Math.min(w,h),depth=rough/100
 const x=w*margin/100,y=h*margin*.0072
 const corners=[[x,y],[w-x,y],[w-x,h-y],[x,h-y]]
 let seed=5962
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pts=[]
 for(let side=0;side<4;side++){
  const [a,b]=corners[side],[c,d]=corners[(side+1)%4]
  const length=Math.abs(c-a)+Math.abs(d-b)
  const nx=(b-d)/length,ny=(c-a)/length
  const point=(t,z)=>{
   const offset=z*depth*scale*Math.min(1,length/scale)
   pts.push([a+(c-a)*t+nx*offset,b+(d-b)*t+ny*offset])
  }
  let t=.035
  point(t,.018)
  while(t<.90){
   const end=Math.min(.965,t+(.055+rand()*.135)*Math.min(1,scale/length))
   const f=end-t
   const bias=side%2===0&&t>.31&&t<.67?.35:1
   point(t+f*.41,(rand()-.32)*.064*bias)
   if(rand()>.26){
    point(t+f*.68,(rand()>.35?1:-.48)*(.04+rand()*.077)*bias)
    point(t+f*.73,(rand()-.5)*.052*bias)
   }
   point(end,(rand()-.35)*.05*bias)
   t=end
  }
  point(.987,.023)
 }
 const text=([a,b])=>a.toFixed(2)+' '+b.toFixed(2)
 const polygon=pts.map(([a,b])=>a.toFixed(2)+'px '+b.toFixed(2)+'px').join(',')
 room.style.setProperty('--rift','polygon('+polygon+')')
 const line='M'+pts.map(text).join('L')+'Z'
 // Project each broken edge into the opening toward one vanishing point.
 const thickness=profiles[index].thickness/100
 const extent=scale*.055*thickness
 const k=extent/Math.max(scale*.3,Math.min(w/2-x,h/2-y))
 const back=pts.map(([a,b])=>[a+(w*.54-a)*k,b+(h*.56-b)*k])
 const wall=pts.map(([a,b],i)=>{
  const j=(i+1)%pts.length
  const dx=pts[j][0]-a,dy=pts[j][1]-b
  // Back-facing surfaces are occluded by the front of the wall.
  if(dx*(back[i][1]-b)-dy*(back[i][0]-a)<=0)return ''
  const length=Math.hypot(dx,dy)
  const light=(.48*dy-.88*dx)/length
  const tone=Math.round(113+light*44+(rand()-.5)*9)
  const color=n=>'rgb('+n+','+(n-3)+','+(n-6)+')'
  const mx=(a+pts[j][0])/2,my=(b+pts[j][1])/2
  const reach=((back[i][1]-b)*dx-(back[i][0]-a)*dy)/length
  const gradient='<linearGradient id="face'+i+'" gradientUnits="userSpaceOnUse" x1="'+mx+'" y1="'+my+'" x2="'+(mx-reach*dy/length)+'" y2="'+(my+reach*dx/length)+'"><stop stop-color="'+color(tone+16)+'"/><stop offset="1" stop-color="'+color(tone-18)+'"/></linearGradient>'
  const face='<path d="M'+[pts[i],pts[j],back[j],back[i]].map(text).join('L')+'Z" fill="url(#face'+i+')" stroke="url(#face'+i+')" stroke-width=".65" stroke-linejoin="round"/>'
  return gradient+face
 }).join('')
 const shadow='<filter id="wallDepth" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="'+extent*.15+'" dy="'+extent*.27+'" stdDeviation="'+extent*.29+'" flood-color="#100e0d" flood-opacity=".53"/></filter>'
 const shade='<path fill-rule="evenodd" fill="var(--outside-color,#090e1a)" fill-opacity="'+profiles[index].dim/100+'" d="M0 0H'+w+'V'+h+'H0Z'+line+'"/>'
 $('rim').innerHTML='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+shade+'<defs><clipPath id="opening"><path d="'+line+'"/></clipPath>'+shadow+'</defs><g clip-path="url(#opening)"><g filter="url(#wallDepth)">'+wall+'</g></g></svg>'
}
