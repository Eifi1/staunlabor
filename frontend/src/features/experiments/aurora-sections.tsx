/**
 * The text below the play of green below, red above: `AuroraModel`, `AuroraComputed`, `AuroraTrick`.
 *
 * Apart from `aurora-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `aurora-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ShareChart } from "./aurora-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.aurora.symbols.<key>`. */
const SYMBOLS = {
  P: { tex: "P" },
  A: { tex: "A", unit: "1/s" },
  L: { tex: "L", unit: "1/s" },
  k: { tex: "k_i", unit: "cm³/s" },
  n: { tex: "n_i", unit: "1/cm³" },
  q: { tex: "q", unit: "1/km" },
  R: { tex: "R", unit: "1/km" },
  G: { tex: "G", unit: "1/km" },
  mO: { tex: String.raw`m_\mathrm{O}` },
  mN: { tex: String.raw`m_\mathrm{N_2}` },
  W: { tex: "W" },
  b: { tex: "b" },
  E: { tex: "E", unit: "keV" },
  y: { tex: "y" },
  f: { tex: "f" },
  rho: { tex: String.raw`\rho`, unit: "g/cm³" },
  H: { tex: "H", unit: "cm" },
  eps: { tex: String.raw`\varepsilon`, unit: "keV" },
  N: { tex: "N" },
  Z: { tex: "Z" },
  a: { tex: "a", unit: "1/s" },
  g: { tex: "g", unit: "1/s" },
  t: { tex: "t", unit: "s" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and its symbols with meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.aurora.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.aurora.symbols.${key}`) }))}
    />
  );
}

export function AuroraModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.aurora.model.${key}`);
  const links = [
    ["terrella", "to_terrella"],
    ["balmer", "to_balmer"],
  ] as const;
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`P = \frac{A}{A + L}`} reads="model.share" symbols={["P", "A", "L"]} />
      <Formula tex={String.raw`L = \sum_i k_i\,n_i`} reads="model.loss" symbols={["L", "k", "n"]} />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`\begin{aligned} y &= \frac{2}{E}\left(\frac{\rho H}{6\cdot10^{-6}}\right)^{0.7} \\ q &= \frac{f(y)}{H\,\varepsilon} \end{aligned}`}
        reads="model.energy"
        symbols={["y", "E", "rho", "H", "q", "f", "eps"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} R &= q\,m_\mathrm{O}\,P_\mathrm{red} \\ G &= q\,m_\mathrm{N_2}\,W\,P_\mathrm{green}\,b \end{aligned}`}
        reads="model.light"
        symbols={["R", "G", "q", "mO", "mN", "W", "P", "b"]}
      />
      <p>{m("assumed")}</p>
      <p>{m("edge")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function AuroraComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.aurora.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} \frac{\mathrm dN}{\mathrm dt} &= -a\,N \\ \frac{\mathrm dZ}{\mathrm dt} &= a\,N - g\,Z \end{aligned}`}
        reads="computed.balance"
        symbols={["N", "Z", "a", "g", "t"]}
      />
      <Formula
        tex={String.raw`\frac{Z(t)}{Z(0)} = \frac{a\,e^{-g t} - g\,e^{-a t}}{a - g}`}
        reads="computed.solved"
        symbols={["Z", "a", "g", "t"]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AuroraTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.aurora.sweet.trick")}</p>
      <p>{t("experiments.aurora.sweet.height")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.aurora.chart.caption")}</figcaption>
      </figure>
    </>
  );
}
