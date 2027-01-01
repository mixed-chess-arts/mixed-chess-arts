// Tested example: ffish running inside a Cloudflare Durable Object with SQLite storage.
// It shows loading, storing and replaying. It is not the finished game server.
import Module from 'ffish-es6'; // patched first by scripts/patch-ffish.mjs
import wasm from './ffish.wasm'; // copied from node_modules/ffish-es6/ffish.wasm
import { DurableObject } from 'cloudflare:workers';

// One copy per worker, shared by every game on it. Each copy uses about 48 MB, so never load one per game.
let ready;
const loadFfish = () =>
  (ready ??= new Promise((resolve, reject) => {
    Module({
      instantiateWasm(imports, done) {
        WebAssembly.instantiate(wasm, imports).then((instance) => done(instance), reject);
        return {};
      }
    }).then((m) => {
      delete m.then; // the module looks like a promise, which would make await loop forever
      resolve(m);
    }, reject);
  }));

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('create table if not exists moves (n integer primary key, uci text not null)');
  }

  // Plays a few legal moves, saves them, rebuilds the game from storage and compares.
  async fetch(request) {
    const ffish = await loadFfish();
    const variant = new URL(request.url).searchParams.get('v') ?? 'atomic';
    const live = new ffish.Board(variant);
    const rebuilt = new ffish.Board(variant);
    try {
      const start = live.legalMoves().split(' ').length;
      this.ctx.storage.sql.exec('delete from moves');
      for (let n = 0; n < 40 && !live.isGameOver(true); n++) {
        const legal = live.legalMoves().split(' ');
        const move = legal[(n * 7 + 3) % legal.length];
        live.push(move);
        this.ctx.storage.sql.exec('insert into moves values (?, ?)', n, move);
      }
      for (const { uci } of this.ctx.storage.sql.exec('select uci from moves order by n')) rebuilt.push(uci);
      return Response.json({ variant, start, same: live.fen() === rebuilt.fen(), illegalRefused: live.push('a1a1') === false });
    } finally {
      live.delete();
      rebuilt.delete();
    }
  }
}

export default {
  fetch(request, env) {
    const name = new URL(request.url).searchParams.get('v') ?? 'atomic';
    return env.GAMES.get(env.GAMES.idFromName(name)).fetch(request);
  }
};
