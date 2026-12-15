import {Chess} from './chess.js'
import {piece} from './pieces.js'
const $=s=>document.querySelector(s),board=$('#board'),panel=$('article'),dlg=$('dialog')
const icon=n=>'<i data-lucide="'+n+'"></i>',btn=(a,t,i='',c='',d=false)=>'<button data-a="'+a+'" title="'+(t.includes('<')?a:t||a)+'" class="'+c+'" '+(d?'disabled':'')+'>'+(i?icon(i):'')+t+'</button>',row=(a,b)=>'<div class="row">'+a+b+'</div>',group=s=>'<div class="group">'+s+'</div>',icons=()=>lucide.createIcons(),read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x))}catch{volatile=true}}
let volatile=false,prefs=read('cheese-options',{sound:true,dots:true,eval:false,auto:false,theme:0}),games=read('cheese-games',[]),g=read('cheese-active',null),mode=g?'live':'setup',level=g?.level??3,side='w',tc=g?.tc??0,game=new Chess(),idx=0,flip=false,selected='',hint='',drag,interval,epoch=0,start=Date.now(),elapsed=0,thinking=false,busy=false,ctx
const names=['Curd','Brie','Gouda','Cheddar','Parmesan','Asiago','Gruyère'],strength=['Rookie','Beginner','Intermediate','Skilled','Advanced','Expert','Master'],ratings=[400,800,1200,1500,1800,2100,2400],times=[0,60,180,300,600,900,1800],value={p:1,n:3,b:3,r:5,q:9,k:0},letters='abcdefgh'
function tone(capture=false){if(!prefs.sound||!window.AudioContext)return;try{ctx??=new AudioContext();ctx.resume();let o=ctx.createOscillator(),v=ctx.createGain();o.connect(v);v.connect(ctx.destination);o.frequency.value=capture?420:620;o.frequency.exponentialRampToValueAtTime(100,ctx.currentTime+.075);v.gain.value=.12;v.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.11);o.start();o.stop(ctx.currentTime+.12)}catch{}}
const uci=m=>m.from+m.to+(m.promotion||''),obj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})
let worker,chain=Promise.resolve(),cache=new Map(),fallback=false
function search(fen,depth=10){
 let key=fen+depth
 if(cache.has(key))return cache.get(key)
 let task=chain.then(()=>new Promise(resolve=>{
 let lines=[],done=false,timer=setTimeout(fail,15000)
 function fail(){if(done)return;done=true;clearTimeout(timer);worker?.terminate();worker=null;fallback=true;cache.delete(key);let b=new Chess(fen),s=b.turn()=='w'?1:-1
 resolve(b.moves({verbose:true}).map(m=>{let c=new Chess(m.after);return {u:uci(m),cp:c.isCheckmate()?9999:c.board().flat().reduce((a,p)=>a+(p?100*value[p.type]*(p.color==b.turn()?1:-1):0),0)+(c.inCheck()?25:0)+Math.random()*10,weak:true}}).sort((a,b)=>b.cp-a.cp))}
 try{if(!worker){worker=new Worker('stockfish-17.1-lite-single-03e3232.js');worker.postMessage('uci');worker.postMessage('setoption name MultiPV value 4');worker.postMessage('isready')}
 worker.onerror=fail;worker.onmessage=e=>{let m=e.data.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (\w+)/)
 if(m)lines[m[1]-1]={u:m[4],pv:e.data.split(' pv ')[1].trim().split(' ').slice(0,5),cp:m[2]=='mate'?Math.sign(+m[3])*10000-Number(m[3]):+m[3]}
 if(e.data.startsWith('bestmove')){if(!lines[0])return fail();clearTimeout(timer);done=true;fallback=false;resolve(lines.filter(Boolean))}}
 worker.postMessage('position fen '+fen);worker.postMessage('go depth '+depth)}catch{fail()}
 }))
 chain=task;cache.set(key,task);if(cache.size>300)cache.delete(cache.keys().next().value);return task
}
function rebuild(){game=new Chess();for(const m of g.moves)game.move(m.san);idx=g.moves.length;flip=g.color=='b'}
if(g)rebuild()
const moves=()=>g?.moves||[],at=()=>moves()[idx-1],pos=()=>idx==moves().length?game:new Chess(at()?.fen),isLive=()=>mode=='live'&&idx==moves().length,turn=()=>isLive()&&game.turn()==g.color
function draw(anim=false){
 let b=pos(),last=at(),options=selected?b.moves({square:selected,verbose:true}):[],html='',check=b.inCheck()
 for(let i=0;i<64;i++){
 let j=flip?63-i:i,x=j%8,y=8-(j>>3),s=letters[x]+y,p=b.get(s)
 let cl=['sq',(x+y)%2?'dark':'',last?.u.includes(s)?'last':'',s==selected?'selected':'',prefs.dots&&options.some(m=>m.to==s)?'legal':'',check&&p?.color==b.turn()&&p.type=='k'?'check':'',hint.includes(s)?'hint':''].join(' ')
 html+='<div class="'+cl+'" data-s="'+s+'">'+(i%8?'':'<em>'+y+'</em>')+(i<56?'':'<i>'+letters[x]+'</i>')+(p?piece(p):'')+'</div>'}
 board.innerHTML=html
 if(anim&&last){let a=$('[data-s="'+last.u.slice(0,2)+'"]'),z=$('[data-s="'+last.u.slice(2,4)+'"]');z.querySelector('svg')?.animate([{transform:'translate('+(a.offsetLeft-z.offsetLeft)+'px,'+(a.offsetTop-z.offsetTop)+'px)'},{transform:'none'}],{duration:165})}
 let bar=$('#bar');bar.style.display=(prefs.eval||mode=='review')&&g?'block':'none';bar.innerHTML='<div style="height:'+prob(last?.score||0)+'%"></div>';bar.style.transform=flip?'rotate(180deg)':''
}
function players(){
 for(let top of [true,false]){
 let color=top!=flip?'b':'w',bot=color!=(g?.color||(side=='b'?'b':'w')),cap=moves().slice(0,idx).filter(m=>m.color==color&&m.cap).map(m=>piece({type:m.cap,color:color=='w'?'b':'w'})).join('')
 $(top?'#top':'#bottom').innerHTML='<div class="av '+(bot?'bot':'')+'">'+(bot?'':icon('user-round'))+'</div><div>'+(bot?names[level-1]+' <small>('+ratings[level-1]+')</small>':'You')+'<div class="capt">'+cap+'</div></div><div class="clock '+(isLive()&&game.turn()==color?'active':'')+'">'+icon('clock-3')+'<span id="t'+color+'">'+(tc?'':icon('infinity'))+'</span></div>'}
 clocks()
}
function clocks(){if(!tc)return;for(const c of ['w','b']){let n=Math.ceil(Math.max(0,(g?(at()?.time?.[c]??tc):tc)-(isLive()&&game.turn()==c?(Date.now()-start)/1000+elapsed:0)));$('#t'+c).textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}}
function header(){
 $('#nav').innerHTML=btn('home','Play','swords',mode!='review'?'on':'')+btn('history','History','history',mode=='review'?'on':'')+btn('stats','Stats','chart-no-axes-column')
 $('#tools').innerHTML=btn('Sound','',prefs.sound?'volume-2':'volume-x')+btn('Settings','','settings')
 board.style.setProperty('--dark',['#73917b','#788fa9','#af805f'][prefs.theme])
}
function setup(){
 let i=level-1
 panel.innerHTML='<h2>'+icon('bot')+'Play vs Bot</h2><div class="hero"><b>'+names[i]+'</b><span>Rating · '+ratings[i]+'</span><small>'+strength[i]+'</small></div><div>'+row('<label for="level">Difficulty</label>','<b class="accent">Level '+level+'</b>')+'<input id="level" type="range" min="1" max="7" value="'+level+'">'+row('<small>Easy</small>','<small>Master</small>')+'</div><div><label>Play as</label>'+group(['White','Random','Black'].map((t,k)=>btn('side'+('wrb'[k]),'<span class="disc '+t.toLowerCase()+'"></span>'+t,'',side=='wrb'[k]?'on':'')).join(''))+'</div><div><label for="time">Time control</label><div class="select">'+icon('clock-3')+'<select id="time">'+times.map(t=>'<option value="'+t+'" '+(tc==t?'selected':'')+'>'+(t?t/60+' min':'Unlimited')+'</option>').join('')+'</select>'+icon('chevron-down')+'</div></div>'+btn('start','Start Game','play','primary')
 $('#level').oninput=e=>{level=+e.target.value;let j=level-1;$('.hero b').textContent=names[j];$('.hero span').textContent='Rating · '+ratings[j];$('.hero small').textContent=strength[j];$('.accent').textContent='Level '+level;players();icons()}
 $('#time').onchange=e=>{tc=+e.target.value;players();icons()}
}
function render(anim=false){
 header();players();draw(anim);panel.className=mode=='setup'?'':'compact'
 if(mode=='setup')setup();else playPanel()
 icons();let el=$('.moves .on');if(el)el.parentNode.parentNode.scrollTop=el.parentNode.offsetTop-el.parentNode.parentNode.offsetTop-68
}
function reset(){epoch++;thinking=busy=false;clearInterval(interval);interval=null;selected=hint='';elapsed=0;idx=0;game=new Chess();g=null;mode='setup';flip=side=='b';save('cheese-active',null)}
function begin(){reset();mode='live';g={id:Date.now(),level,tc,color:side=='r'?Math.random()<.5?'w':'b':side,moves:[],hints:0,undos:0};flip=g.color=='b';start=Date.now();persist();render();bot()}
function persist(){if(mode=='live')save('cheese-active',g);else if(g){games=[g,...games.filter(x=>x.id!=g.id)].sort((a,b)=>b.id-a.id).slice(0,100);save('cheese-games',games)}}
function end(reason,winner){clearInterval(interval);interval=null;
 epoch++;thinking=busy=false;g.result=winner?winner==g.color?'Win':'Loss':'Draw';g.reason=reason;mode='review';idx=moves().length;hint=selected='';dlg.close();save('cheese-active',null);persist();render();analyze()
}
function move(u,animate=true){
 if(mode!='live'||timeout())return
 let m=game.move(obj(u)),secs=(Date.now()-start)/1000+elapsed,time={...(moves().at(-1)?.time||{w:tc,b:tc})}
 time[m.color]-=secs;g.moves.push({san:m.san,u,fen:game.fen(),color:m.color,cap:m.captured,secs,time});idx=moves().length;selected=hint='';elapsed=0;start=Date.now();tone(m.captured);persist()
 if(game.isCheckmate())return end('Checkmate',m.color)
 if(game.isDraw())return end(game.isStalemate()?'Stalemate':game.isThreefoldRepetition()?'Threefold repetition':game.isInsufficientMaterial()?'Insufficient material':'50-move rule')
 render(animate);bot();if(prefs.eval)analyze()
}
function timeout(){if(mode!='live'||!tc)return false;let c=game.turn();if((moves().at(-1)?.time[c]??tc)<=elapsed+(Date.now()-start)/1000){end('Time expired',c=='w'?'b':'w');return true}return false}
setInterval(()=>{if(mode=='live'&&tc&&!timeout())clocks()},150)
async function bot(){
 if(mode!='live'||game.turn()==g.color||thinking)return
 let id=epoch;thinking=true
 let [list]=await Promise.all([search(game.fen(),[2,3,4,6,8,10,13][level-1]),new Promise(r=>setTimeout(r,550+Math.random()*450))])
 if(id!=epoch)return
 let pick=list[0].u,r=Math.random(),pool=game.moves({verbose:true})
 if(r<[.72,.42,.19,.08,.025,0,0][level-1])pick=uci(pool[Math.floor(Math.random()*pool.length)])
 else if(r<[.95,.85,.63,.41,.22,.08,0][level-1]&&list[0].cp<9000)pick=list[Math.floor(Math.random()*list.length)].u
 thinking=false;move(pick)
}
function attempt(to,animate){
 let m=game.moves({square:selected,verbose:true}).find(m=>m.to==to)
 if(!m)return false
 if(m.promotion&&!prefs.auto)modal('Promote pawn',group(['q','r','b','n'].map(t=>btn('promote'+selected+to+t,piece({type:t,color:g.color}))).join('')))
 else move(uci(m),animate)
 return true
}
board.onpointerdown=e=>{
 if(!turn()||e.button!=0||!e.isPrimary)return
 let s=e.target.closest('.sq')?.dataset.s;if(!s)return
 e.preventDefault();if(selected&&attempt(s,true))return
 let same=selected==s;selected=game.get(s)?.color==g.color?s:'';draw()
 if(selected)drag={x:e.clientX,y:e.clientY,same,el:$('.selected svg')}
}
window.onpointermove=e=>{if(!drag)return
 if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){let f=drag.ghost=drag.el.cloneNode(true);f.classList.add('float');f.style.width=drag.el.getBoundingClientRect().width+'px';document.body.append(f);drag.el.style.opacity=.2}
 if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px'}}
window.onpointerup=e=>{if(!drag)return;let d=drag;drag=null;d.ghost?.remove();let to=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sq')?.dataset.s
 if(d.ghost&&to&&turn()&&attempt(to,false))return
 if(d.same)selected='';draw()}
window.onpointercancel=()=>{drag?.ghost?.remove();drag=null;draw()}
function prob(cp){return 100/(1+Math.exp(-cp/285))}
const labels=['Best','Excellent','Good','Inaccuracy','Mistake','Blunder'],colors=['#83d9a0','#9bdcc8','#9fc7ff','#ffd15b','#ffa466','#ff7979'],fmt=n=>Math.abs(n)>9000?(n<0?'-':'')+'M'+(10000-Math.abs(n)):(n>0?'+':'')+(n/100).toFixed(2)
async function analyze(){
 if(busy||!g)return;busy=true;render();let id=epoch
 for(let i=0;i<moves().length;i++){
 let m=moves()[i];if(m.grade!=null)continue
 let b=new Chess(moves()[i-1]?.fen),after=new Chess(m.fen),best=(await search(b.fen()))[0]
 if(id!=epoch)return
 let next=after.isGameOver()||m==moves().at(-1)&&g.result=='Draw'?{cp:after.isCheckmate()?-9999:0}:(await search(m.fen))[0]
 if(id!=epoch)return
 let loss=m.u==best.u?0:Math.max(0,prob(best.cp)-prob(-next.cp))
 m.score=next.cp*(m.color=='w'?-1:1);m.loss=m.u==best.u?0:Math.max(0,Math.round(best.cp+next.cp));m.acc=100*Math.exp(-loss/20);m.grade=m.u==best.u?0:loss<1?1:loss<4?2:loss<9?3:loss<19?4:5;m.variation=(best.pv||[best.u]).map(u=>b.move(obj(u)).san).join(' ');m.best=m.variation.split(' ')[0];m.line=best.u;m.weak=best.weak||next.weak
 persist();if(!drag)render()
 }
 busy=false;if(!drag)render()
}
function mean(ms,key){let v=ms.filter(m=>m[key]!=null);return v.length?(v.reduce((a,m)=>a+m[key],0)/v.length).toFixed(1):'—'}
function phases(){
 let line=moves().map(m=>m.san).join(' ')+' ',name='Unclassified opening'
 let book={'e4':'King’s Pawn','d4':'Queen’s Pawn','c4':'English Opening','Nf3':'Réti Opening','e4 c5':'Sicilian Defense','e4 c6':'Caro-Kann Defense','e4 e6':'French Defense','e4 d5':'Scandinavian Defense','e4 b6':'Owen’s Defense','e4 Nf6':'Alekhine Defense','e4 e5':'Open Game','d4 Nf6':'Indian Game','d4 d5 c4':'Queen’s Gambit','d4 d5 c4 e6':'Queen’s Gambit Declined','d4 d5 c4 dxc4':'Queen’s Gambit Accepted','d4 d5 c4 c6':'Slav Defense','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6':'King’s Indian Defense','e4 e5 Nf3 Nc6 Bc4':'Italian Game','e4 e5 Nf3 Nc6 Bb5':'Ruy López','e4 e5 Nf3 Nc6 d4':'Scotch Game','e4 e5 Nf3 Nf6':'Petrov Defense','e4 e5 f4':'King’s Gambit','e4 e5 Nc3':'Vienna Game'}
 for(let key in book)if(line.startsWith(key+' '))name=book[key]
 let groups=[[],[],[]]
 moves().forEach((m,i)=>{let material=[...m.fen.split(' ')[0]].reduce((v,t)=>v+(value[t.toLowerCase()]||0),0);groups[material<=26?2:i<20?0:1].push(m)})
 return '<h3>'+name+'</h3><div class="stats"><b>Accuracy %</b><b>White</b><b>Black</b>'+groups.map((ms,i)=>'<span>'+['Opening','Middlegame','Endgame'][i]+'</span>'+['w','b'].map(c=>'<b>'+mean(ms.filter(m=>m.color==c),'acc')+'</b>').join('')).join('')+'</div>'
}
function summary(ms){
 let data=['<b>Game report</b>','<b>White</b>','<b>Black</b>']
 for(let [k,name] of ['Accuracy %','Avg. loss (cp)','Seconds / move',...labels].entries()){
 data.push('<span style="color:'+(colors[k-3]||'#ccc')+'">'+name+'</span>')
 for(let c of ['w','b']){let subset=ms.filter(m=>m.color==c);data.push('<b>'+(k<3?mean(subset,['acc','loss','secs'][k]):subset.filter(m=>m.grade==k-3).length)+'</b>')}
 }return '<div class="stats">'+data.join('')+'</div>'
}
function graph(){
 let points='0,40 '+moves().map((m,i)=>((i+1)*320/moves().length)+','+(80-.8*prob(m.score||0))).join(' ')
 return '<svg viewBox="0 0 320 80" preserveAspectRatio="none" class="graph"><polygon points="'+points+' 320,80 0,80" fill="#ffffff22"/><path d="M0 40H320" stroke="#ffffff44" stroke-dasharray="3 3"/><polyline points="'+points+'" stroke="#ffcc48" stroke-width="2" fill="none"/><path stroke="white" d="M'+idx*320/Math.max(1,moves().length)+' 0v80"/></svg>'
}
function playPanel(){
 let rev=mode=='review',ms=moves(),m=at(),show=rev||prefs.eval,back=idx<ms.length,status=rev?g.result+' · '+g.reason:back?'Viewing history':turn()?'Your move':names[level-1]+' is thinking…'
 let html=row('<h2>'+icon(rev?'chart-spline':'swords')+(rev?'Game Review':'vs '+names[level-1])+'</h2>',btn('Flip','','refresh-cw','flat'))+row('<b>'+status+'</b>',show&&m?.score!=null?'<b class="accent">'+fmt(m.score)+'</b>':pos().inCheck()?'<b class="accent">Check</b>':'')
 if(fallback||ms.some(m=>m.weak))html+='<small>Engine unavailable · basic material estimates</small>'
 if(rev)html+=graph()+row('<small>'+(busy?'Analyzing '+ms.filter(m=>m.grade!=null).length+'/'+ms.length:'Accuracy · '+mean(ms.filter(x=>x.color==g.color),'acc')+'%')+'</small>',btn('report','Report','chart-column','',busy))
 html+='<div class="moves">'+(ms.length?ms.map((x,i)=>(i%2?'':'<div><small>'+(i/2+1)+'.</small>')+btn('jump'+(i+1),x.san+(show&&x.grade!=null?'<small style="color:'+colors[x.grade]+'">'+['★','!','✓','?!','?','??'][x.grade]+'</small>':''),'',idx==i+1?'on':'')+(i%2||i==ms.length-1?'</div>':'')).join(''):'<p>Moves will appear here.</p>')+'</div>'
 html+=group(btn('First','','chevrons-left','',!idx)+btn('Previous','','chevron-left','',!idx)+btn('Replay','',interval?'pause':'play','',!ms.length)+btn('Next','','chevron-right','',!back)+btn('Last','','chevrons-right','',!back))
 if(rev){
 if(m)html+=row('<b style="color:'+(colors[m.grade]||'white')+'">'+m.san+' · '+(labels[m.grade]||'Analyzing…')+'</b>','<small>'+m.secs.toFixed(1)+'s</small>')+(m.best?'<p>Best was '+m.best+' · '+m.loss+' cp lost</p><small>Engine line · '+(m.variation||m.best)+'</small>':'')
 html+=group(btn('high','Highlights','sparkles')+btn('retry','Retry move','rotate-ccw','',!m||m.color!=g.color))+btn('new','New Game','plus','primary')
 }else{
 if(hint)html+='<p class="accent">Try '+hint.slice(0,2)+' to '+hint.slice(2,4)+'</p>'
 html+=group(btn('hint','Hint','lightbulb','',!turn())+btn('undo','Undo','undo-2','',!ms.some(x=>x.color==g.color)))+(back?btn('Last','Back to game','','primary'):'')+row(btn('resign','Resign','flag','flat'),btn('new','New Game','plus','flat'))
 }
 panel.innerHTML=html
 if(rev)$('.graph').onclick=e=>jump(Math.round(e.offsetX/e.currentTarget.clientWidth*ms.length))
}
function modal(title,body){dlg.innerHTML=row('<h2>'+title+'</h2>',btn('close','','x','flat'))+body;icons();dlg.showModal()}
function jump(i,auto=false){if(!auto||i>=moves().length){clearInterval(interval);interval=null}idx=Math.max(0,Math.min(i,moves().length));hint=selected='';render(auto);if(auto)tone(at()?.cap)}
function undo(i){epoch++;busy=thinking=false;g.moves.splice(i);g.undos++;g.result=g.reason=null;mode='live';rebuild();start=Date.now();elapsed=0;persist();jump(idx)}
function settings(){modal('Settings',['Sound effects','Show legal moves','Live evaluation','Auto-queen'].map((s,i)=>{let k=['sound','dots','eval','auto'][i];return row('<label for="'+k+'">'+s+'</label>','<input type="checkbox" id="'+k+'" '+(prefs[k]?'checked':'')+'>')}).join('')+'<label>Board color</label>'+group(['Sage','Blue','Walnut'].map((s,i)=>btn('theme'+i,s,'',prefs.theme==i?'on':'')).join(''))+'<p>Bot ratings are estimates. Analysis uses Stockfish 17.1 Lite at depth 10. Accuracy measures estimated winning chances lost per move.</p><small><a href="licenses.txt" target="_blank">Licenses</a> · <a href="https://github.com/nmrugg/stockfish.js/tree/v17.1.0" target="_blank">Stockfish source</a></small>')}
dlg.onchange=e=>{prefs[e.target.id]=e.target.checked;save('cheese-options',prefs);render();if(prefs.eval)analyze()}
function download(){
 let r=g.result=='Draw'?'1/2-1/2':(g.result=='Win')==(g.color=='w')?'1-0':'0-1'
 game.header('Event','Cheese training','Date',new Date(g.id).toISOString().slice(0,10).replaceAll('-','.'),'White',g.color=='w'?'You':names[level-1],'Black',g.color=='b'?'You':names[level-1],'Result',r)
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([game.pgn()],{type:'application/x-chess-pgn'}));a.download='Cheese-'+g.id+'.pgn';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
document.onclick=async e=>{
 let a=e.target.closest('button')?.dataset.a;if(!a)return
 dlg.close()
 if(a.startsWith('side')){side=a.at(-1);flip=side=='b';render()}
 if(a.startsWith('theme')){prefs.theme=+a.at(-1);save('cheese-options',prefs);render();settings()}
 if(a.startsWith('promote'))move(a.slice(7))
 if(a.startsWith('jump'))jump(+a.slice(4))
 if(a=='start'){
   begin()
   if(matchMedia('(max-width: 960px), (pointer: coarse)').matches){
     requestAnimationFrame(()=>{
       const section=board.closest('section')
       const target=section.offsetHeight<=window.innerHeight?section:board
       target.scrollIntoView({block:'center',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
     })
   }
 }
 if(a=='home'&&mode=='live')jump(moves().length)
 if(a=='new'||a=='home'&&mode=='review'){if(mode=='live'&&moves().length)modal('Leave this game?','<p>Your unfinished game will be discarded.</p>'+btn('reset','Discard game','','primary'));else a='reset'}
 if(a=='reset'){reset();render()}
 if(a=='Settings')settings()
 if(a=='Sound'){prefs.sound=!prefs.sound;save('cheese-options',prefs);header();icons();tone()}
 if(a=='Next')jump(idx+1)
 if(a=='Previous')jump(idx-1)
 if(a=='First')jump(0)
 if(a=='Last')jump(moves().length)
 if(a=='Replay'){if(interval)jump(idx);else{if(idx==moves().length)jump(0);interval=setInterval(()=>jump(idx+1,true),1050);render()}}
 if(a=='Flip'){flip=!flip;render()}
 if(a=='undo')undo(moves().findLastIndex(x=>x.color==g.color))
 if(a=='retry'){g=structuredClone(g);g.id=Date.now();undo(idx-1)}
 if(a=='hint'&&turn()){let id=epoch,fen=game.fen();let list=await search(fen);if(id==epoch&&fen==game.fen()){hint=list[0].u;g.hints++;persist();render()}}
 if(a=='resign')modal('Resign game?',btn('finish','Resign and review','','primary'))
 if(a=='finish')end('Resignation',g.color=='w'?'b':'w')
 if(a=='report')modal('Game report',summary(moves())+phases()+'<p>'+g.hints+' hints · '+g.undos+' takebacks · '+(moves().some(m=>m.weak)?'Basic estimates':'Stockfish depth 10')+'</p><p>Accuracy averages move scores of 100 × exp(−L / 20), where L is the drop in estimated winning chances in percentage points. Scores are approximate.</p>'+btn('pgn','Export PGN','download','primary'))
 if(a=='pgn')download()
 if(a=='high'){jump(idx);let list=moves().map((m,i)=>({...m,i})).filter(m=>m.grade>=3||m.san.includes('+')||m.san.includes('#')||m.cap&&value[m.cap]>=3);modal('Highlights','<div class="scroll">'+(list.map(m=>btn('jump'+(m.i+1),(1+(m.i>>1))+(m.color=='w'?'. ':'… ')+m.san+' <small style="color:'+(colors[m.grade]||'white')+'">'+(labels[m.grade]||'Tactic')+'</small>')).join('')||'<p>No checks, major captures or mistakes found so far.</p>')+'</div>')}
 if(a=='history')modal('Game history','<p>'+(volatile?'Storage unavailable. Games last for this session.':'Up to 100 finished games saved in this browser.')+'</p><div class="scroll">'+(games.map((x,i)=>btn('open'+i,x.result+' · '+names[x.level-1]+' <small>'+new Date(x.id).toLocaleDateString()+' · '+Math.ceil(x.moves.length/2)+(x.moves.length<=2?' move':' moves')+'</small>')).join('')||'<p>Finish a game to review it here.</p>')+'</div>')
 if(a.startsWith('open')&&mode=='live')modal('Leave this game?','<p>Opening a replay discards your unfinished game.</p>'+btn('load'+a.slice(4),'Discard and open','','primary'))
 else if(a.startsWith('open')||a.startsWith('load')){reset();g=games[+a.slice(4)];level=g.level;tc=g.tc;mode='review';rebuild();render();analyze()}
 if(a=='stats'){let all=games.flatMap(x=>x.moves.filter(m=>m.color==x.color)),by=r=>games.filter(x=>x.result==r).length
 modal('Your stats','<p>'+games.length+' completed games · '+by('Win')+' wins · '+by('Loss')+' losses · '+by('Draw')+' draws</p>'+row('Average accuracy',mean(all,'acc')+'%')+row('Average loss (cp)',mean(all,'loss'))+row('Seconds per move',mean(all,'secs'))+labels.map((l,i)=>row('<span style="color:'+colors[i]+'">'+l+'</span>',all.filter(m=>m.grade==i).length)).join('')+'<p>Based on your saved games. Only analyzed moves count toward accuracy.</p>')}
}
window.onkeydown=e=>{if(!g||dlg.open)return;if(e.key=='ArrowRight')jump(idx+1);if(e.key=='ArrowLeft')jump(idx-1)}
render();bot();if(prefs.eval)analyze()
