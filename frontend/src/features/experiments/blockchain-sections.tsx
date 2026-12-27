/**
 * The text below the chain of blocks' play: `BlockchainModel` (the fingerprint, the work, the forger's blocks, his race),
 * `BlockchainComputed` (how his chance is counted out, what is left out) and `BlockchainTrick` (the crack that moves on, and how many
 * blocks make an entry safe).
 *
 * Apart from `blockchain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `blockchain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { blocksToWait } from "./simulate/blockchain";

/** Every symbol of the page's formulas; its meaning is `experiments.blockchain.symbols.<key>`. */
const SYMBOLS = {
  h: { tex: "h_i" },
  before: { tex: "h_{i-1}" },
  H: { tex: "H" },
  i: { tex: "i" },
  e: { tex: "e_i" },
  x: { tex: "x_i" },
  w: { tex: "w" },
  b: { tex: "b", unit: "bit" },
  N: { tex: String.raw`\bar N` },
  Nk: { tex: String.raw`\bar N_k` },
  n: { tex: "n" },
  k: { tex: "k" },
  a: { tex: "a_d" },
  d: { tex: "d" },
  q: { tex: "q" },
  p: { tex: "p" },
  P: { tex: "P(z)" },
  z: { tex: "z" },
  j: { tex: "j" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.blockchain.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.blockchain.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BlockchainModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.blockchain.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`h_i = H(i,\ e_i,\ h_{i-1},\ x_i)`}
        reads="model.print"
        symbols={["h", "H", "i", "e", "before", "x"]}
      />
      <p>{m("work_intro")}</p>
      <Formula tex={String.raw`w = 2^{-b}, \quad \bar N = 2^b`} reads="model.work" symbols={["w", "b", "N"]} />
      <Formula tex={String.raw`\bar N_k = (n - k + 1)\,2^b`} reads="model.remake" symbols={["Nk", "n", "k", "b"]} />
      <p>{m("race_intro")}</p>
      <Formula
        tex={String.raw`a_d = \left(\frac{q}{p}\right)^{d}, \quad p = 1 - q`}
        reads="model.ruin"
        symbols={["a", "q", "p", "d"]}
      />
      <p>{m("energy")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function BlockchainComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blockchain.computed.${key}`);
  return (
    <>
      <p>{c("steps")}</p>
      <Formula
        tex={String.raw`P(z) = 2\,q^z \sum_{j=0}^{z-1} \binom{z+j-1}{j}\,p^{\,j}`}
        reads="computed.chance"
        symbols={["P", "q", "p", "z", "j"]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The forger's shares the table compares. */
const COMPARED = [0.1, 0.2, 0.3, 0.4, 0.45];

/** How many blocks have to follow an entry until a forger's chance is below a thousandth. */
function WaitTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = (key: string) => t(`experiments.blockchain.sweet.table.${key}`);
  const share = (value: number) => `${formatNumber(100 * value, 0, locale)}\u00a0%`;
  return (
    <table className="mx-auto w-full max-w-md text-sm tabular-nums">
      <caption className="pb-1 text-caption text-muted">{g("caption")}</caption>
      <thead className="text-right text-caption text-muted">
        <tr>
          <th className="py-1 pr-3 text-left font-normal">{g("share")}</th>
          <th className="py-1 font-normal">{g("blocks")}</th>
        </tr>
      </thead>
      <tbody>
        {COMPARED.map((value) => (
          <tr key={value} className="border-t border-subtle text-right">
            <td className="py-1 pr-3 text-left">{share(value)}</td>
            <td className="py-1">{formatNumber(blocksToWait(value), 0, locale)}</td>
          </tr>
        ))}
        <tr className="border-t border-subtle text-right">
          <td className="py-1 pr-3 text-left">{share(0.5)}</td>
          <td className="py-1">{g("never")}</td>
        </tr>
      </tbody>
    </table>
  );
}

export function BlockchainTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.blockchain.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("crack")}</p>
      <p>{s("wait")}</p>
      <WaitTable />
      <p>{s("limits")}</p>
      <Linked text={s("ruin_link")} exhibit="ruin" />
      <Linked text={s("padlock_link")} exhibit="padlock" />
    </>
  );
}
