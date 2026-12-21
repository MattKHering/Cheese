// Uppercase attackers, lowercase defenders. Missing tiles stop sliding pieces.
const straight=[[1,0],[-1,0],[0,1],[0,-1]]
const diagonal=[[1,1],[1,-1],[-1,1],[-1,-1]]
const all=straight.concat(diagonal)
const directions={k:all,q:all,b:diagonal,r:straight,n:diagonal.flatMap(([x,y])=>[[2*x,y],[x,2*y]]),p:[[-1,1],[1,1]]}
export const white=p=>p>='A'&&p<='Z'
export function board(rows){
 const w=rows.indexOf('/'), initial=rows.replaceAll('/',''), h=initial.length/w
 const name=i=>'abcdefghi'[i%w]+(h-Math.floor(i/w))
 const rays=Array.from(initial,(_,i)=>Object.fromEntries(Object.entries(directions).map(([t,dirs])=>[t,dirs.map(([dx,dy])=>{
   const line=[]
   let x=i%w,y=Math.floor(i/w)
   while(true){
     x+=dx;y+=dy
     if(x<0||x>=w||y<0||y>=h||initial[y*w+x]==='#')break
     line.push(y*w+x)
     if(!'qrb'.includes(t))break
   }
   return line
 })])))
 function attacks(s,i,j){
   for(const ray of rays[i][s[i].toLowerCase()])for(const x of ray){
     if(x===j)return true
     if(s[x]!=='.')break
   }
   return false
 }
 function guards(s,j=s.indexOf('k')){
   const hits=[]
   for(let i=0;i<s.length;i++)if(white(s[i])&&attacks(s,i,j))hits.push(i)
   return hits
 }
 function moves(s,player){
   const out=[]
   function add(i,j,p){
     const a=s.split('');a[i]='.';a[j]=p
     const next=a.join('')
     if(player||!guards(next).length)out.push({i,j,next})
   }
   for(let i=0;i<s.length;i++){
     const p=s[i]
     if(p==='.'||p==='#'||white(p)!==player)continue
     if(p==='p'){
       const targets=[i+w,...rays[i].p.flat().filter(j=>white(s[j]))]
       for(const j of targets)if(j===i+w?s[j]==='.':true){
         for(const t of j>=s.length-w?'qrbn':'p')add(i,j,t)
       }
       continue
     }
     for(const ray of rays[i][p.toLowerCase()])for(const j of ray){
       if(s[j]==='.')add(i,j,p)
       else{
         if(s[j]!=='k'&&white(s[j])!==player)add(i,j,p)
         break
       }
     }
   }
   return out
 }
 return {w,h,initial,name,guards,moves}
}

// Search alternating turns. A solution must work against every legal reply.
export function solver({moves,guards}){
 const memo=new Map()
 function wins(s,n){
   const key=n+s
   if(!memo.has(key))memo.set(key,moves(s,true).some(m=>forces(m.next,n)))
   return memo.get(key)
 }
 function forces(s,n){
   if(n===1&&!guards(s).length)return false
   const replies=moves(s,false)
   if(!replies.length)return guards(s).length>0
   return n>1&&replies.every(m=>wins(m.next,n-1))
 }
 function options(s,n){return moves(s,true).filter(m=>forces(m.next,n))}
 function defense(s,n){
   const replies=moves(s,false)
   // Prefer the first defense that avoids mate, otherwise delay it as long as possible.
   for(let d=n-1;d>=1;d--){
     const reply=replies.find(m=>!wins(m.next,d))
     if(reply)return reply
   }
   return replies[0]
 }
 return {wins,forces,options,defense}
}
