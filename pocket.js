import {board,solver,white} from './pocket-engine.js'
import {levels} from './pocket-levels.js'
import {piece} from './pieces.js'

const $=q=>document.querySelector(q), tiles=$('#tiles'), dialog=$('dialog')
const names={r:'rook',n:'knight',q:'queen',b:'bishop',p:'pawn',k:'king'}
const type=p=>names[p.toLowerCase()]
const key='cheese-pocket-v1'
let data={at:0,results:{},sound:true}
try{Object.assign(data,JSON.parse(localStorage.getItem(key)))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{$('#score').title='Storage unavailable'}}
let audio
function chime(freq,delay=0){
 if(!data.sound||!window.AudioContext)return
 try{
   audio??=new AudioContext()
   audio.resume()
   const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay
   osc.connect(gain);gain.connect(audio.destination)
   osc.frequency.value=freq;gain.gain.setValueAtTime(.08,t)
   gain.gain.exponentialRampToValueAtTime(.001,t+.18)
   osc.start(t);osc.stop(t+.2)
 }catch{}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let game,solve,s,limit,history,selected,tip,usedHint,finished,busy,drag,last,reply
const remaining=()=>limit-history.length
const say=msg=>$('#coach').textContent=msg
const intro=()=>data.at===0?'Play White. Tap the rook, then a dot. Check the king where its own pawns trap it.':
 data.at===1?'Your queen moves straight or diagonally. Look for a check that covers the escape squares.':
 s.includes('#')?'Play White. Missing tiles stop sliding pieces. Knights can jump over gaps.':
 limit===1?'White to move. Give check and cover every escape.':'White to move. Find a forced mate in '+limit+' moves.'
function start(i){
 data.at=i;save()
 game=board(levels[i]);solve=solver(game);s=game.initial
 history=[];selected=tip=last=-1;usedHint=finished=busy=false;drag=reply=null
 limit=1+Math.floor(i/24)
 document.body.dataset.stage=limit
 tiles.style.setProperty('--w',game.w);tiles.style.setProperty('--h',game.h)
 say(intro());draw()
 if(!reduced.matches)tiles.animate([{opacity:0,transform:'translateY(14px) scale(.96)'},{}],{duration:270})
}
function draw(){
 $('#level').textContent='Level '+(data.at+1)
 tiles.setAttribute('aria-busy',String(busy))
 $('#replay').hidden=!reply
 $('#replay').disabled=$('#again').disabled=busy
 if(reply){
   $('#replay span').textContent=reply.label
   $('#replay').setAttribute('aria-label','Replay '+reply.label)
 }
 $('h1').textContent=busy&&reply?'Black moves':busy&&!remaining()?'Last move':finished==='win'?'Checkmate!':finished?'Try again':history.length?remaining()+' move'+(remaining()===1?'':'s')+' left':'Mate in '+limit
 $('#steps').innerHTML=Array.from({length:limit},(_,i)=>'<b class="'+(i<remaining()?'left':'')+'"></b>').join('')
 $('#score span').textContent=Object.keys(data.results).length
 $('#hint').hidden=!!finished
 $('#undo').hidden=finished==='win'
 $('#again').hidden=!finished
 $('#next').hidden=finished!=='win'
 $('#undo').disabled=!history.length||busy
 $('#hint').disabled=busy
 $('#menu').disabled=$('#score').disabled=busy
 const legal=selected<0?[]:game.moves(s,true).filter(m=>m.i===selected).map(m=>m.j)
 const check=game.guards(s).length>0
 tiles.innerHTML=Array.from(s,(p,i)=>{
   if(p==='#')return '<span></span>'
   const cls=['tile']
   if((i%game.w+Math.floor(i/game.w))%2)cls.push('dark')
   if(reply&&s===reply.move.next){
     if(i===reply.move.i)cls.push('depart')
     if(i===reply.move.j)cls.push('arrive')
   }else if(last===i)cls.push('last')
   if(i===selected)cls.push('selected')
   if(legal.includes(i))cls.push(p==='.'?'dot':'dot capture')
   if(i===tip)cls.push('tip')
   if(p==='k'&&check)cls.push('check')
   if(p==='k'&&finished==='win')cls.push('fallen')
   const label=game.name(i)+(p==='.'?'':(white(p)?' White ':' Black ')+type(p))
   return '<button data-square="'+game.name(i)+'" data-i="'+i+'" class="'+cls.join(' ')+'" aria-label="'+label+'">'+(p==='.'?'':piece({type:p.toLowerCase(),color:white(p)?'w':'b'}))+'</button>'
 }).join('')
}
function explain(){
 const king=s.indexOf('k'),checkers=game.guards(s),a=checkers[0]
 if(checkers.length>1)return 'Double check! Both attackers give check and the king has no safe square.'
 const cover=game.guards(s,a)[0]
 const check='The '+type(s[a])+' on '+game.name(a)
 if(cover!==undefined)return check+' gives mate. Your '+type(s[cover])+' on '+game.name(cover)+' protects it.'
 const vacant=s.replace('k','.')
 for(let j=0;j<s.length;j++){
   if(Math.abs(j%game.w-king%game.w)>1||Math.abs(Math.floor(j/game.w)-Math.floor(king/game.w))>1||j===king||s[j]==='#')continue
   if(s[j]!=='.'&&!white(s[j]))return check+' gives check. Black’s own '+type(s[j])+' blocks the escape on '+game.name(j)+'.'
   const guard=game.guards(vacant,j).find(x=>x!==a)
   if(guard!==undefined)return check+' gives check. Your '+type(s[guard])+' covers '+game.name(j)+'.'
 }
 return check+' checks the king and covers every escape. Black cannot block or capture it.'
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function animateMove(m,black=false,drop=null){
 const from=tiles.children[m.i],to=tiles.children[m.j]
 const el=from.firstElementChild,victim=to.firstElementChild
 const dx=to.offsetLeft-from.offsetLeft,dy=to.offsetTop-from.offsetTop
 const duration=black?510:drop?130:260
 if(black){
   from.classList.add('depart')
   await wait(reduced.matches?170:310)
   to.classList.add('arrive')
 }
 from.classList.add('moving')
 if(!reduced.matches){
   const x=drop?.x??0,y=drop?.y??0
   const lift=drop?0:from.offsetHeight*(s[m.i].toLowerCase()==='n' ? .38 : .13)
   const at=(x,y,k)=>'translate('+x+'px,'+y+'px) scale('+k+')'
   const frames=[at(x,y,1),at((dx+x)/2,(dy+y)/2-lift,1.09),at(dx,dy,1)]
   const opts={duration,easing:'cubic-bezier(.35,.04,.55,1)',fill:'forwards'}
   if(victim)victim.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.55)'}],
     {...opts,delay:duration*.55,duration:duration*.45})
   await el.animate({transform:frames},opts).finished.catch(()=>{})
 }
 chime(victim?200:black?295:470)
 s=m.next;last=m.j
}
function describe(m){
 const capture=white(s[m.j])?' takes your '+type(s[m.j]):''
 const promotion=m.next[m.j]!==s[m.i]?' and promotes to a '+type(m.next[m.j]):''
 return {before:s,move:m,label:'Black '+type(s[m.i])+'  '+game.name(m.i)+(capture?' × ':' → ')+game.name(m.j),
   detail:'Black’s '+type(s[m.i])+(capture?capture+' on ':' moves to ')+game.name(m.j)+promotion+'.'}
}
async function showReply(){
 say(reply.detail)
 draw()
 await animateMove(reply.move,true)
 draw()
 if(!reduced.matches){
   const target=tiles.children[last]
   target.animate([{outline:'4px solid #fff6cf',outlineOffset:'-4px'},{outline:'0px solid transparent',outlineOffset:'6px'}],{duration:440})
 }
 await wait(180)
}
$('#replay').onclick=async()=>{
 if(busy||!reply)return
 const message=$('#coach').textContent
 busy=true;selected=tip=-1;drag=null
 s=reply.before;last=reply.move.i
 await showReply()
 busy=false;draw();say(message)
}
async function play(m,drop){
 busy=true;history.push({s,last,reply});selected=tip=-1;reply=null
 draw()
 await animateMove(m,false,drop)
 const r=solve.defense(s,remaining()+1)
 if(!r&&game.guards(s).length){
   finished='win';say(explain())
   data.results[data.at]=Math.max(data.results[data.at]||0,usedHint?1:2)
   save();[523,659,784,1046].forEach((f,i)=>chime(f,i*.09))
   $('#next').firstChild.textContent=data.at===levels.length-1?'Levels ':'Next level '
 }else if(!r){
   finished='loss';say('Stalemate. Black has no legal move, but the king is not in check. Undo and give check instead.')
 }else{
   const checked=game.guards(s).length>0
   reply=describe(r)
   await showReply()
   if(!remaining()||!solve.wins(s,remaining())){
     finished='loss'
     say(!remaining()&&!checked?'Your last move didn’t give check. Undo and try another finish.':reply.detail+' Undo and try a different move.')
     chime(185)
   }else say(reply.detail+' '+(remaining()===1?'Find the final check.':'Look for a forcing move.'))
 }
 busy=false;draw()
}
function choose(i,drop){
 if(busy||finished||i<0)return
 const m=game.moves(s,true).find(m=>m.i===selected&&m.j===i)
 if(m)return play(m,drop)
 selected=white(s[i])&&selected!==i?i:-1;tip=-1;draw()
}
const indexOf=el=>Number(el?.closest('[data-i]')?.dataset.i??-1)
tiles.onpointerdown=e=>{
 if(drag||busy||finished||!e.isPrimary||e.button!==0)return
 const i=indexOf(e.target)
 if(i<0)return
 tiles.setPointerCapture(e.pointerId)
 drag={i,x:e.clientX,y:e.clientY,id:e.pointerId}
}
tiles.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||!white(s[drag.i]))return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(x,y)>6){
   drag.moved=true;selected=drag.i;draw()
 }
 if(drag.moved){
   const el=tiles.children[drag.i].firstElementChild
   el.style.cssText='z-index:5;transition:none;transform:translate('+x+'px,'+y+'px)'
 }
}
tiles.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const i=indexOf(document.elementFromPoint(e.clientX,e.clientY))
 const drop=drag.moved?{x:e.clientX-drag.x,y:e.clientY-drag.y}:null
 drag=null
 if(drop&&i<0){selected=-1;draw();return}
 choose(i,drop)
}
tiles.onpointercancel=()=>{if(drag&&!busy){drag=null;draw()}}
tiles.onclick=e=>{if(e.detail===0)choose(indexOf(e.target))}
$('#hint').onclick=()=>{
 const m=solve.options(s,remaining())[0]
 usedHint=true
 const reveal=tip===m.i||tip===m.j
 selected=m.i;tip=reveal?m.j:m.i
 say(reveal?'Move the '+type(s[m.i])+' to '+game.name(m.j)+'. '+(game.guards(m.next).length?'Notice the line of check.':'This quiet move sets up a threat.'):
 'Try the '+type(s[m.i])+' on '+game.name(m.i)+'. Tap Hint again for its destination.')
 draw()
}
$('#undo').onclick=()=>{
 const old=history.pop();s=old.s;last=old.last;reply=old.reply;finished=false;selected=tip=-1
 say(history.length?'Try a different continuation.':intro());draw()
}
$('#again').onclick=()=>start(data.at)
$('#next').onclick=()=>data.at===levels.length-1?menu():start(data.at+1)
function menu(){
 const results=Object.values(data.results)
 $('#stats').textContent=results.length+' / '+levels.length+' solved · '+results.filter(x=>x===2).length+' without hints ★'
 $('#list').innerHTML=[1,2,3,4].map(n=>'<h3>Mate in '+n+'</h3><div>'+Array.from({length:24},(_,j)=>{
   const i=(n-1)*24+j
   return '<button data-level="'+i+'" '+(i===data.at?'aria-current="true"':'')+' class="'+(data.results[i]===2?'star done':data.results[i]?'done':'')+'">'+(i+1)+'</button>'
 }).join('')+'</div>').join('')
 $('#sound').textContent=data.sound?'Sound on':'Sound off'
 dialog.showModal()
 $('[aria-current]').scrollIntoView({block:'nearest'})
}
$('#list').onclick=e=>{if(e.target.dataset.level!=null){dialog.close();start(+e.target.dataset.level)}}
$('#sound').onclick=e=>{data.sound=!data.sound;save();e.target.textContent=data.sound?'Sound on':'Sound off';chime(523)}
$('#menu').onclick=$('#score').onclick=menu
$('#close').onclick=()=>dialog.close()
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
lucide.createIcons()
start(data.at)
