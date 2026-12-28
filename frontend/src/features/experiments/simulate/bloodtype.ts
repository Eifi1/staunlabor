/**
 * Who can give blood to whom, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/abo_groups.py`: a couple's four equally
 * likely children, the groups' shares in a population, whose blood suits whom, and how often an O is hidden; held to it by `simulate.test.ts`.
 *
 * Why here: the square, the table and the bars follow every choice at once. A change to the model is made in Python first.
 */

export type Genotype = "AA" | "AO" | "BB" | "BO" | "AB" | "OO";
export type Group = "O" | "A" | "B" | "AB";
export type Product = "cells" | "plasma";

export const GENOTYPES: readonly Genotype[] = ["AA", "AO", "BB", "BO", "AB", "OO"];
export const GROUPS: readonly Group[] = ["O", "A", "B", "AB"];
export const PRODUCTS: readonly Product[] = ["cells", "plasma"];
export const A_PCT: readonly [number, number] = [1, 60];
export const B_PCT: readonly [number, number] = [1, 39];
/** The groups of 122,925 recruits of the Swiss army, 2004–2015, %. */
export const COUNTED_PCT: Record<Group, number> = { O: 40.9, A: 45.2, B: 9.8, AB: 4.1 };

/** The engine's `Setup`. */
export interface Setup {
  mother: Genotype;
  father: Genotype;
  receiver: Group;
  product: Product;
  a_pct: number;
  b_pct: number;
}

/** The engine's `BloodtypeFigures`. */
export interface BloodtypeFigures {
  mother_group: Group;
  father_group: Group;
  children: string[];
  child_groups: Group[];
  chances_pct: Record<Group, number>;
  shares_pct: Record<Group, number>;
  donors: Group[];
  donors_pct: number;
  hidden_a_pct: number;
  hidden_b_pct: number;
  unknown_pct: number;
  two_genes_pct: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!GENOTYPES.includes(s.mother) || !GENOTYPES.includes(s.father)) {
    throw new Error("a parent carries AA, AO, BB, BO, AB or OO");
  }
  if (!GROUPS.includes(s.receiver)) throw new Error("the groups are O, A, B and AB");
  if (!PRODUCTS.includes(s.product)) throw new Error("cells or plasma are given");
  const bounds: [string, number, readonly [number, number]][] = [
    ["A", s.a_pct, A_PCT],
    ["B", s.b_pct, B_PCT],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`the share of ${name}, %, is from ${least} to ${most}`);
  }
}

/** The blood group of someone with these two forms of the gene. */
function groupOf(pair: string): Group {
  const [a, b] = [pair.includes("A"), pair.includes("B")];
  if (a && b) return "AB";
  if (a) return "A";
  return b ? "B" : "O";
}

/** Whether the receiver has no antibody against the donor's red cells, or the donor's plasma none against the receiver's. */
export function suits(donor: Group, receiver: Group, product: Product): boolean {
  const [carrier, other] = product === "cells" ? [donor, receiver] : [receiver, donor];
  return ["A", "B"].every((mark) => !carrier.includes(mark) || other.includes(mark));
}

/** The page's numbers for `s`. */
export function figures(s: Setup): BloodtypeFigures {
  checkSetup(s);
  const children = [...s.mother].flatMap((m) => [...s.father].map((f) => m + f));
  const groups = children.map(groupOf);
  const chance = (name: Group) => 25 * groups.filter((group) => group === name).length;
  const p = s.a_pct / 100;
  const q = s.b_pct / 100;
  const r = 1 - p - q;
  const shares: Record<Group, number> = {
    O: 100 * r * r,
    A: 100 * (p * p + 2 * p * r),
    B: 100 * (q * q + 2 * q * r),
    AB: 100 * 2 * p * q,
  };
  const donors = GROUPS.filter((donor) => suits(donor, s.receiver, s.product));
  const hiddenA = (2 * r) / (p + 2 * r);
  const hiddenB = (2 * r) / (q + 2 * r);
  return {
    mother_group: groupOf(s.mother),
    father_group: groupOf(s.father),
    children,
    child_groups: groups,
    chances_pct: { O: chance("O"), A: chance("A"), B: chance("B"), AB: chance("AB") },
    shares_pct: shares,
    donors,
    donors_pct: donors.reduce((sum, donor) => sum + shares[donor], 0),
    hidden_a_pct: 100 * hiddenA,
    hidden_b_pct: 100 * hiddenB,
    // Someone who hides an O hands it on every other time.
    unknown_pct: 100 * (hiddenA / 2) * (hiddenB / 2),
    two_genes_pct: ((shares.A + shares.AB) * (shares.B + shares.AB)) / 100,
  };
}
