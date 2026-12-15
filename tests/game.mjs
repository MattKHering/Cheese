import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { Chess } from '../chess.js'

test('a checkmate survives PGN export and replay', () => {
  const board = new Chess()
  for (const san of ['f3', 'e5', 'g4', 'Qh4#']) board.move(san)
  assert.ok(board.isCheckmate())
  const replay = new Chess()
  replay.loadPgn(board.pgn())
  assert.equal(replay.fen(), board.fen())
  replay.undo()
  assert.ok(!replay.isGameOver())
})

test('the bundled Stockfish worker returns a legal reply', {timeout: 15000}, async t => {
  const file = fileURLToPath(new URL('../stockfish-17.1-lite-single-03e3232.js', import.meta.url))
  const engine = spawn(process.execPath, [file], {stdio: ['pipe','pipe','inherit']})
  t.after(() => engine.kill())
  const board = new Chess()
  board.move('e4')
  let output = ''
  engine.stdout.on('data', chunk => {
    output += chunk
    if (output.includes('bestmove ')) engine.stdin.end('quit\n')
  })
  engine.stdin.write('uci\nisready\nposition fen ' + board.fen() + '\ngo depth 5\n')
  const [exit] = await once(engine, 'exit')
  assert.equal(exit, 0)
  assert.match(output, /readyok/)
  const [, from, to] = output.match(/bestmove ([a-h][1-8])([a-h][1-8])/)
  assert.ok(board.move({from, to}))
})
