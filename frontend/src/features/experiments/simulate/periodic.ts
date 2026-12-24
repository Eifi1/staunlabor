/**
 * Why the table has such gaps, in the browser: a port of
 * `backend/staunlabor/domain/experiments/shell_filling.py` — the rooms and their seats, the
 * three orders they fill in, where the rows end, NIST's ground states and ionisation energies,
 * and the charge the outermost electron feels by Slater's rules — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every electron put in redraws the seats, the table and the energies at once. The
 * rooms are lists `[n, l, how many]` instead of the engine's dictionary. A change to the model
 * is made in Python first.
 */

export type Order = "rule" | "levels" | "measured";
/** A room: its level `n`, its shape `l`, and how many sit in it. */
export type Shell = [n: number, l: number, count: number];

export const RYDBERG_EV = 13.60569312299;
export const MOST = 118;
export const MOST_LISTED = 108;
export const SLATER_N: readonly number[] = [1, 2, 3, 3.7, 4, 4.2];
export const SAME = 0.35;
export const SAME_FIRST = 0.3;
export const NEXT_IN = 0.85;
export const LETTERS = "spdfg";

/** NIST's table as the engine holds it: symbol, ground shells, ionisation energy in eV. */
const NIST =
  "H 1s 13.598434599702; He 1s2 24.587389011; Li 1s2.2s 5.391714996; Be 1s2.2s2 9.322699; B 1s2.2s2.2p 8.298019; " +
  "C 1s2.2s2.2p2 11.2602880; N 1s2.2s2.2p3 14.53413; O 1s2.2s2.2p4 13.618055; F 1s2.2s2.2p5 17.42282; " +
  "Ne 1s2.2s2.2p6 21.564541; Na [Ne].3s 5.13907696; Mg [Ne].3s2 7.646236; Al [Ne].3s2.3p 5.985769; " +
  "Si [Ne].3s2.3p2 8.15168; P [Ne].3s2.3p3 10.486686; S [Ne].3s2.3p4 10.3600167; Cl [Ne].3s2.3p5 12.967633; " +
  "Ar [Ne].3s2.3p6 15.7596119; K [Ar].4s 4.34066373; Ca [Ar].4s2 6.1131549210; Sc [Ar].3d.4s2 6.56149; " +
  "Ti [Ar].3d2.4s2 6.828120; V [Ar].3d3.4s2 6.746187; Cr [Ar].3d5.4s 6.76651; Mn [Ar].3d5.4s2 7.4340380; " +
  "Fe [Ar].3d6.4s2 7.9024681; Co [Ar].3d7.4s2 7.88101; Ni [Ar].3d8.4s2 7.639878; Cu [Ar].3d10.4s 7.726380; " +
  "Zn [Ar].3d10.4s2 9.394197; Ga [Ar].3d10.4s2.4p 5.9993020; Ge [Ar].3d10.4s2.4p2 7.899435; " +
  "As [Ar].3d10.4s2.4p3 9.78855; Se [Ar].3d10.4s2.4p4 9.752368; Br [Ar].3d10.4s2.4p5 11.81381; " +
  "Kr [Ar].3d10.4s2.4p6 13.9996055; Rb [Kr].5s 4.1771281; Sr [Kr].5s2 5.69486745; Y [Kr].4d.5s2 6.21726; " +
  "Zr [Kr].4d2.5s2 6.634126; Nb [Kr].4d4.5s 6.75885; Mo [Kr].4d5.5s 7.09243; Tc [Kr].4d5.5s2 7.11938; " +
  "Ru [Kr].4d7.5s 7.36050; Rh [Kr].4d8.5s 7.45890; Pd [Kr].4d10 8.336839; Ag [Kr].4d10.5s 7.576234; " +
  "Cd [Kr].4d10.5s2 8.993820; In [Cd].5p 5.7863558; Sn [Cd].5p2 7.343918; Sb [Cd].5p3 8.608389; " +
  "Te [Cd].5p4 9.009808; I [Cd].5p5 10.451236; Xe [Cd].5p6 12.1298437; Cs [Xe].6s 3.89390572743; " +
  "Ba [Xe].6s2 5.2116646; La [Xe].5d.6s2 5.5769; Ce [Xe].4f.5d.6s2 5.5386; Pr [Xe].4f3.6s2 5.4702; " +
  "Nd [Xe].4f4.6s2 5.52475; Pm [Xe].4f5.6s2 5.58187; Sm [Xe].4f6.6s2 5.643722; Eu [Xe].4f7.6s2 5.670385; " +
  "Gd [Xe].4f7.5d.6s2 6.14980; Tb [Xe].4f9.6s2 5.8638; Dy [Xe].4f10.6s2 5.939061; Ho [Xe].4f11.6s2 6.0215; " +
  "Er [Xe].4f12.6s2 6.1077; Tm [Xe].4f13.6s2 6.184402; Yb [Xe].4f14.6s2 6.254160; Lu [Xe].4f14.5d.6s2 5.425871; " +
  "Hf [Xe].4f14.5d2.6s2 6.825070; Ta [Xe].4f14.5d3.6s2 7.549571; W [Xe].4f14.5d4.6s2 7.86403; " +
  "Re [Xe].4f14.5d5.6s2 7.83352; Os [Xe].4f14.5d6.6s2 8.43823; Ir [Xe].4f14.5d7.6s2 8.96702; " +
  "Pt [Xe].4f14.5d9.6s 8.95883; Au [Xe].4f14.5d10.6s 9.225554; Hg [Xe].4f14.5d10.6s2 10.437504; " +
  "Tl [Hg].6p 6.1082873; Pb [Hg].6p2 7.4166799; Bi [Hg].6p3 7.285516; Po [Hg].6p4 8.418070; At [Hg].6p5 9.31751; " +
  "Rn [Hg].6p6 10.74850; Fr [Rn].7s 4.0727411; Ra [Rn].7s2 5.2784239; Ac [Rn].6d.7s2 5.380235; " +
  "Th [Rn].6d2.7s2 6.30670; Pa [Rn].5f2.6d.7s2 5.89; U [Rn].5f3.6d.7s2 6.19405; Np [Rn].5f4.6d.7s2 6.265608; " +
  "Pu [Rn].5f6.7s2 6.02576; Am [Rn].5f7.7s2 5.97381; Cm [Rn].5f7.6d.7s2 5.992241; Bk [Rn].5f9.7s2 6.19785; " +
  "Cf [Rn].5f10.7s2 6.281878; Es [Rn].5f11.7s2 6.36840; Fm [Rn].5f12.7s2 6.50; Md [Rn].5f13.7s2 6.58; " +
  "No [Rn].5f14.7s2 6.62621; Lr [Rn].5f14.7s2.7p 4.96; Rf [Rn].5f14.6d2.7s2 6.02; Db [Rn].5f14.6d3.7s2 6.8; " +
  "Sg [Rn].5f14.6d4.7s2 7.8; Bh [Rn].5f14.6d5.7s2 7.7; Hs [Rn].5f14.6d6.7s2 7.6";
const CORES: Record<string, string> = {
  Ne: "1s2.2s2.2p6",
  Ar: "[Ne].3s2.3p6",
  Kr: "[Ar].3d10.4s2.4p6",
  Cd: "[Kr].4d10.5s2",
  Xe: "[Cd].5p6",
  Hg: "[Xe].4f14.5d10.6s2",
  Rn: "[Hg].6p6",
};
const UNLISTED = "Mt Ds Rg Cn Nh Fl Mc Lv Ts Og";

function parsed(text: string): Shell[] {
  return text.split(".").flatMap((part): Shell[] => {
    if (part.startsWith("[")) return parsed(CORES[part.slice(1, -1)]);
    return [[Number(part[0]), LETTERS.indexOf(part[1]), Number(part.slice(2) || 1)]];
  });
}

const ROWS = NIST.split("; ").map((entry) => entry.split(" "));
export const SYMBOLS: readonly string[] = [...ROWS.map((row) => row[0]), ...UNLISTED.split(" ")];
const GROUND: readonly Shell[][] = ROWS.map((row) => parsed(row[1]));
export const ENERGIES_EV: readonly number[] = ROWS.map((row) => Number(row[2]));
export const BRACKETED: readonly number[] = [1, 59, 91, 100, 101, 104, 105, 106, 107, 108];

/** The engine's `State`: how many electrons, and in which order the rooms fill. */
export interface State {
  electrons: number;
  order: Order;
}

/** The engine's `ShellFigures`. */
export interface ShellFigures {
  symbol: string;
  shells: Shell[];
  row: number;
  row_seats: number;
  free: number;
  energy_ev: number | null;
  estimate_ev: number | null;
  felt: number;
  agrees: boolean | null;
}

/** How many elements an order can seat: NIST lists no ground state beyond hassium. */
export const mostOf = (order: Order): number => (order === "rule" ? MOST : MOST_LISTED);

function checkState({ electrons, order }: State): void {
  if (!["rule", "levels", "measured"].includes(order)) {
    throw new Error("the order is the rule, the levels or the measured one");
  }
  const most = mostOf(order);
  if (!(Number.isInteger(electrons) && electrons >= 1 && electrons <= most)) {
    throw new Error(`1 to ${most} whole electrons`);
  }
}

/** `2(2l + 1)`: the seats of a room. */
export const seats = (shape: number): number => 2 * (2 * shape + 1);

type Room = readonly [n: number, l: number];

function roomsOf(order: Order): Room[] {
  const upTo = order === "levels" ? 6 : 7;
  const all = Array.from({ length: upTo }, (_, i) => i + 1).flatMap((n) =>
    Array.from({ length: n }, (_, l): Room => [n, l]),
  );
  if (order === "levels") return all;
  return all.filter(([n, l]) => n + l <= 8).sort(([n, l], [m, k]) => n + l - (m + k) || n - m);
}

const ROOMS: Record<Order, readonly Room[]> = {
  rule: roomsOf("rule"),
  levels: roomsOf("levels"),
  measured: roomsOf("measured"),
};
/** The rooms in the order they fill. */
export const rooms = (order: Order): readonly Room[] => ROOMS[order];

/** Who sits where: the rooms with somebody in them, in the order they fill. */
export function shells(state: State): Shell[] {
  checkState(state);
  const { electrons, order } = state;
  if (order === "measured") {
    const found = GROUND[electrons - 1];
    return ROOMS.rule.flatMap(([n, l]) => found.filter((shell) => shell[0] === n && shell[1] === l));
  }
  const out: Shell[] = [];
  let left = electrons;
  for (const [n, l] of ROOMS[order]) {
    if (left === 0) break;
    const count = Math.min(left, seats(l));
    out.push([n, l, count]);
    left -= count;
  }
  return out;
}

/** How many electrons fill the first row, the first two, and so on. */
export function closings(order: Order): number[] {
  const out: number[] = [];
  let taken = 0;
  for (const [, l] of ROOMS[order]) {
    if (l === 0 && taken > 0) out.push(taken);
    taken += seats(l);
  }
  return [...out, taken];
}

/** The ground state: NIST's, or the rule's where NIST lists none. */
const ground = (electrons: number): Shell[] =>
  shells({ electrons, order: electrons <= MOST_LISTED ? "measured" : "rule" });

/** Slater's groups, from the inside out: s and p of a level together (as shape 1), d and f each its own. */
function groupsOf(held: readonly Shell[]): Shell[] {
  const out: Shell[] = [];
  for (const [n, l, count] of held) {
    const shape = Math.max(l, 1);
    const there = out.find((group) => group[0] === n && group[1] === shape);
    if (there) there[2] += count;
    else out.push([n, shape, count]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** `Z − s` for an electron of the group at `of`. */
function feltBy(charge: number, groups: readonly Shell[], of: number): number {
  const [level, shape, own] = groups[of];
  let shield = (own - 1) * (level === 1 ? SAME_FIRST : SAME);
  for (const [n, , count] of groups.slice(0, of)) {
    shield += count * (shape === 1 && n === level - 1 ? NEXT_IN : 1);
  }
  return charge - shield;
}

/** `Σ ((Z − s)/n*)²`: Slater's energy of an atom or ion, rydbergs. */
function totalRy(charge: number, held: readonly Shell[]): number {
  const groups = groupsOf(held);
  return groups.reduce((sum, [n, , count], i) => sum + count * (feltBy(charge, groups, i) / SLATER_N[n - 1]) ** 2, 0);
}

/** What it costs to take the outermost electron away, by Slater's rules; none from francium on. */
function estimateEv(electrons: number): number | null {
  const held = ground(electrons);
  const outermost = held.reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a));
  if (outermost[0] > SLATER_N.length) return null;
  const left = held
    .map((shell): Shell => (shell === outermost ? [shell[0], shell[1], shell[2] - 1] : shell))
    .filter((shell) => shell[2] > 0);
  return RYDBERG_EV * (totalRy(electrons, held) - totalRy(electrons, left));
}

const same = (a: readonly Shell[], b: readonly Shell[]) => JSON.stringify(a) === JSON.stringify(b);

/** The element's row and its column in the long table of 32 columns, by the rule's rooms. */
export function place(electrons: number): [row: number, column: number] {
  const row = closings("rule").findIndex((end) => electrons <= end) + 1;
  const held = shells({ electrons, order: "rule" });
  const [, l, count] = held[held.length - 1];
  return [row, electrons === 2 ? 32 : [0, 26, 16, 2][l] + count];
}

/** The page's numbers for `state`. */
export function figures(state: State): ShellFigures {
  const held = shells(state);
  const z = state.electrons;
  const ends = closings(state.order);
  const row = ends.findIndex((end) => z <= end);
  const listed = z <= MOST_LISTED;
  const groups = groupsOf(ground(z));
  return {
    symbol: SYMBOLS[z - 1],
    shells: held,
    row: row + 1,
    row_seats: ends[row] - (row > 0 ? ends[row - 1] : 0),
    free: ends[row] - z,
    energy_ev: listed ? ENERGIES_EV[z - 1] : null,
    estimate_ev: estimateEv(z),
    felt: feltBy(z, groups, groups.length - 1),
    agrees: listed ? same(ground(z), shells({ electrons: z, order: "rule" })) : null,
  };
}
