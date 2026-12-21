import test from 'node:test'
import assert from 'node:assert/strict'
import {board,solver} from '../pocket-engine.js'
import {levels} from '../pocket-levels.js'
test('all pocket puzzles have a unique first move and the advertised shortest forced mate',()=>{
 assert.equal(new Set(levels).size,96)
 levels.forEach((rows,i)=>{
   const b=board(rows),sol=solver(b),n=1+Math.floor(i/24)
   let s=b.initial
   assert.equal(b.guards(s).length,0)
   if(n>1)assert.ok(!sol.wins(s,n-1))
   assert.equal(sol.options(s,n).length,1)
   for(let d=n;d;d--){
     s=sol.options(s,d)[0].next
     const reply=sol.defense(s,d)
     if(d===1){assert.ok(!reply);assert.ok(b.guards(s).length)}
     else s=reply.next
   }
 })
})
test('missing tiles block rook lines and knights can jump',()=>{
 const b=board('R#k/.../.N.')
 assert.deepEqual(b.guards(b.initial),[7])
})
test('a stalemate is not a win',()=>{
 const b=board('k../..Q/...')
 assert.equal(b.moves(b.initial,false).length,0)
 assert.equal(solver(b).forces(b.initial,1),false)
})
