/**
 * A picture sent in pieces, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/packet_routing.py`: the net, the routers' choice, the losses, the answers and the
 * sender's window, held to it by `simulate.test.ts`.
 *
 * Why here: the pieces run at the screen's pace, and the reader cuts lines meanwhile. The one difference: `advance` and
 * `toggle` give a new state and leave the old one as it is, as React wants it. A change to the model is made in Python first.
 */

export const PIECES = 144;
/** Twelve pieces side by side: the engine's `PIECES` as a picture. */
export const SIDE_PIECES = 12;
const SENDER = 0;
const RECEIVER = 7;
/** From, to, ms on the way, ms to send a piece. */
export const LINES: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 2, 1],
  [1, 2, 4, 3],
  [1, 3, 5, 3],
  [2, 3, 3, 3],
  [2, 4, 6, 3],
  [3, 5, 5, 3],
  [4, 5, 3, 3],
  [4, 6, 4, 3],
  [5, 6, 5, 3],
  [6, 7, 2, 1],
];
const WAITING = 4;
/** No answer for so long, ms, and all under way counts as lost; the sender waits twice as long the next time. */
export const TIMEOUT_MS = 100;
const LATER = 3;
const STEP = 0x6d2b79f5;

/** The engine's `Setup`. */
export interface Setup {
  loss_percent: number;
  most: number;
  seed: number;
}

/** The engine's `Flight`: a piece, or the answer to one, on a line. */
export interface Flight {
  piece: number;
  order: number;
  answer: boolean;
  start: number;
  end: number;
  enters: number;
  takes: number;
  hop: number;
  doom: number;
}

/** The engine's `Loss`. */
export interface Loss {
  ms: number;
  cause: string;
  start: number;
  end: number;
  share: number;
}

/** The engine's `Transfer`; `under_way` as a map from the piece to its sending's number and the later ones answered. */
export interface Transfer {
  setup: Setup;
  cut: boolean[];
  time: number;
  window: number;
  threshold: number;
  timeout: number;
  deadline: number;
  sent: number;
  mended: number;
  fresh: number;
  again: number[];
  under_way: Map<number, [number, number]>;
  answered: boolean[];
  arrived: boolean[];
  flights: Flight[];
  free: [number, number][];
  losses: Loss[];
  twice: number;
  whole_ms: number;
  history: [number, number][];
}

/** The engine's `Odds`. */
export interface Odds {
  in_pieces: number;
  whole_chance: number;
  as_whole: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!within(s.loss_percent, 0, 20)) throw new Error("the loss is from 0 to 20 percent");
  if (!within(s.most, 1, 64) || !Number.isInteger(s.most)) {
    throw new Error("at most 1 to 64 whole pieces are under way");
  }
  if (!within(s.seed, 0, 999_999) || !Number.isInteger(s.seed)) {
    throw new Error("the seed is a whole number from 0 to 999999");
  }
}

function checkLine(line: number): void {
  if (!Number.isInteger(line) || line < 1 || line > LINES.length - 2) {
    throw new Error("only the inner lines, 1 to 8, can be cut");
  }
}

export function odds(s: Setup): Odds {
  checkSetup(s);
  const through = 1 - s.loss_percent / 100;
  const chance = through ** PIECES;
  return { in_pieces: PIECES / through, whole_chance: chance, as_whole: PIECES / chance };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function least(cut: boolean[], goal: number, without: number, answer: boolean): number[] {
  const found = Array.from({ length: RECEIVER + 1 }, (_, node) => (node === goal ? 0 : Infinity));
  for (let round = 0; round < RECEIVER; round++) {
    LINES.forEach(([a, b, way, send], i) => {
      if (cut[i] || without === a || without === b) return;
      const takes = answer ? way : way + send;
      found[a] = Math.min(found[a], found[b] + takes);
      found[b] = Math.min(found[b], found[a] + takes);
    });
  }
  return found;
}

/** The next line and node, or null if no line leads on or none has room. */
function choice(state: Transfer, node: number, cameFrom: number, answer: boolean): [number, number] | null {
  if (node === SENDER) return [0, 1];
  if (node === RECEIVER) return [LINES.length - 1, RECEIVER - 1];
  const onward = least(state.cut, answer ? SENDER : RECEIVER, node, answer);
  let best = Infinity;
  let bestBack = true;
  let found: [number, number] | null = null;
  for (const [i, [a, b, way, send]] of LINES.entries()) {
    if (state.cut[i] || (node !== a && node !== b)) continue;
    const to = node === a ? b : a;
    const wait = answer ? 0 : Math.max(0, state.free[i][node === b ? 1 : 0] - state.time);
    const time = wait + way + (answer ? 0 : send) + onward[to];
    if (wait > WAITING * send || time === Infinity) continue;
    const back = to === cameFrom;
    if (back === bestBack ? time < best : bestBack) {
      best = time;
      bestBack = back;
      found = [i, to];
    }
  }
  return found;
}

function launch(state: Transfer, node: number, cameFrom: number, flight: Flight): boolean {
  const next = choice(state, node, cameFrom, flight.answer);
  if (next === null) return false;
  const [line, to] = next;
  const [a, , way, send] = LINES[line];
  const back = node === a ? 0 : 1;
  const enters = flight.answer ? state.time : Math.max(state.time, state.free[line][back]);
  if (!flight.answer) state.free[line][back] = enters + send;
  state.flights.push({ ...flight, start: node, end: to, enters, takes: flight.answer ? way : way + send });
  return true;
}

function note(state: Transfer, size: number): void {
  state.window = Math.min(size, state.setup.most);
  state.history.push([state.time, state.window]);
}

function shrink(state: Transfer, order: number, flying: number): void {
  if (order < state.mended) return;
  state.threshold = Math.max(flying / 2, 2);
  state.mended = state.sent;
  note(state, state.threshold);
}

function answer(state: Transfer, piece: number, order: number): void {
  if (state.answered[piece]) return;
  state.answered[piece] = true;
  state.under_way.delete(piece);
  state.again = state.again.filter((other) => other !== piece);
  state.timeout = TIMEOUT_MS;
  state.deadline = state.time + state.timeout;
  if (order >= state.mended) {
    note(state, state.window + (state.window < state.threshold ? 1 : 1 / state.window));
  }
  const flying = state.under_way.size;
  for (const [other, [sending, later]] of [...state.under_way].sort(([a], [b]) => a - b)) {
    if (sending >= order) continue;
    if (later + 1 < LATER) {
      state.under_way.set(other, [sending, later + 1]);
      continue;
    }
    state.under_way.delete(other);
    state.again.push(other);
    shrink(state, sending, flying);
  }
  state.again.sort((a, b) => a - b);
}

function land(state: Transfer, flight: Flight): void {
  if (flight.hop === flight.doom) {
    state.losses.push({ ms: state.time, cause: "chance", start: flight.start, end: flight.end, share: 0.5 });
    return;
  }
  const node = flight.end;
  if (flight.answer && node === SENDER) {
    answer(state, flight.piece, flight.order);
    return;
  }
  if (!flight.answer && node === RECEIVER) {
    if (state.arrived[flight.piece]) state.twice += 1;
    state.arrived[flight.piece] = true;
    if (state.whole_ms < 0 && state.arrived.every(Boolean)) state.whole_ms = state.time;
    launch(state, node, -1, { ...flight, answer: true, hop: 0, doom: -1 });
    return;
  }
  if (!launch(state, node, flight.start, { ...flight, hop: flight.hop + 1 }) && !flight.answer) {
    state.losses.push({ ms: state.time, cause: "router", start: node, end: node, share: 0 });
  }
}

function send(state: Transfer): void {
  const chance = state.setup.loss_percent / 100;
  while (state.under_way.size < Math.floor(state.window)) {
    let piece = state.again.shift();
    if (piece === undefined) {
      if (state.fresh >= PIECES) return;
      piece = state.fresh;
      state.fresh += 1;
    }
    if (state.under_way.size === 0) state.deadline = state.time + state.timeout;
    const drawn = draw(state.setup.seed, state.sent);
    const doom = drawn < chance ? 1 + Math.floor((3 * drawn) / chance) : -1;
    state.under_way.set(piece, [state.sent, 0]);
    const flight = { piece, order: state.sent, answer: false, start: 0, end: 0, enters: 0, takes: 0, hop: 0, doom };
    launch(state, SENDER, -1, flight);
    state.sent += 1;
  }
}

/** A state of its own to write into; a flight is never written into, so the list alone is copied. */
function copy(state: Transfer): Transfer {
  return {
    ...state,
    cut: [...state.cut],
    again: [...state.again],
    under_way: new Map(state.under_way),
    answered: [...state.answered],
    arrived: [...state.arrived],
    flights: [...state.flights],
    free: state.free.map(([there, back]) => [there, back]),
    losses: [...state.losses],
    history: [...state.history],
  };
}

export function begin(setup: Setup, cut: readonly number[] = []): Transfer {
  checkSetup(setup);
  cut.forEach(checkLine);
  const state: Transfer = {
    setup,
    cut: LINES.map((_, i) => cut.includes(i)),
    time: 0,
    window: 1,
    threshold: 64,
    timeout: TIMEOUT_MS,
    deadline: TIMEOUT_MS,
    sent: 0,
    mended: 0,
    fresh: 0,
    again: [],
    under_way: new Map(),
    answered: Array.from({ length: PIECES }, () => false),
    arrived: Array.from({ length: PIECES }, () => false),
    flights: [],
    free: LINES.map(() => [0, 0]),
    losses: [],
    twice: 0,
    whole_ms: -1,
    history: [[0, 1]],
  };
  send(state);
  return state;
}

export const finished = (state: Transfer): boolean => state.answered.every(Boolean);

function tick(state: Transfer): void {
  state.time += 1;
  const flights = state.flights;
  state.flights = [];
  const landing: Flight[] = [];
  for (const f of flights) {
    const there = f.enters + (f.hop === f.doom ? Math.floor(f.takes / 2) : f.takes);
    (there <= state.time ? landing : state.flights).push(f);
  }
  for (const flight of landing) land(state, flight);
  if (state.under_way.size > 0 && state.time >= state.deadline) {
    if (state.timeout === TIMEOUT_MS) state.threshold = Math.max(state.under_way.size / 2, 2);
    state.again = [...state.again, ...state.under_way.keys()].sort((a, b) => a - b);
    state.under_way = new Map();
    state.mended = state.sent;
    state.timeout *= 2;
    note(state, 1);
  }
  send(state);
}

/** The transfer `ms` milliseconds on, or to its end. */
export function advance(state: Transfer, ms: number): Transfer {
  if (ms < 1 || finished(state)) return state;
  const next = copy(state);
  for (let i = 0; i < ms && !finished(next); i++) tick(next);
  return next;
}

/** An inner line cut, with all that is on it or waits for it, or mended. */
export function toggle(state: Transfer, line: number): Transfer {
  checkLine(line);
  const next = copy(state);
  next.cut[line] = !state.cut[line];
  if (!next.cut[line]) return next;
  const [a, b] = LINES[line];
  const there = (f: Flight) => (f.start === a && f.end === b) || (f.start === b && f.end === a);
  for (const f of state.flights) {
    if (f.answer || !there(f)) continue;
    const share = Math.max(0, state.time - f.enters) / f.takes;
    next.losses.push({ ms: state.time, cause: "cut", start: f.start, end: f.end, share });
  }
  next.flights = state.flights.filter((f) => !there(f));
  next.free[line] = [state.time, state.time];
  return next;
}
