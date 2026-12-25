/**
 * The text below the play of "The cube that flips by itself": `NeckercubeModel`, `NeckercubeComputed`, `NeckercubeTrick`.
 *
 * Apart from `neckercube-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the model's card, `neckercube-run.tsx` the visitor's minute, `neckercube-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CausesView } from "./neckercube-views";
import { RUN_S, run, type Rivalry } from "./simulate/neckercube";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.neckercube.symbols.<key>`. */
const SYMBOLS = {
  xy: { tex: "x, y" },
  XYZ: { tex: "X, Y, Z" },
  cd: { tex: "c, d" },
  r1: { tex: "r_1, r_2" },
  a1: { tex: "a_1, a_2" },
  n1: { tex: "n_1, n_2" },
  I0: { tex: "I_0" },
  beta: { tex: String.raw`\beta` },
  phi: { tex: String.raw`\varphi` },
  F: { tex: "F" },
  k: { tex: "k" },
  tr: { tex: String.raw`\tau_r`, unit: "s" },
  ta: { tex: String.raw`\tau_a`, unit: "s" },
  tn: { tex: String.raw`\tau_n`, unit: "s" },
  t: { tex: "t", unit: "s" },
  sigma: { tex: String.raw`\sigma` },
  p: { tex: "p", unit: "1/s" },
  alpha: { tex: String.raw`\alpha` },
  theta: { tex: String.raw`\theta`, unit: "s" },
  Gamma: { tex: String.raw`\Gamma` },
  m: { tex: "m", unit: "s" },
  s: { tex: "s", unit: "s" },
  n: { tex: "n, n'" },
  q: { tex: "q" },
  dt: { tex: String.raw`\Delta t`, unit: "s" },
  xi: { tex: String.raw`\xi` },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.neckercube.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.neckercube.symbols.${key}`) }))}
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

export function NeckercubeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.neckercube.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} x &= X + c\,Z = (X + c) - c\,(1 - Z) \\ y &= Y + d\,Z = (Y + d) - d\,(1 - Z) \end{aligned}`}
        reads="model.picture"
        symbols={["xy", "XYZ", "cd"]}
      />
      <p>{m("rivals")}</p>
      <Formula
        tex={String.raw`\begin{aligned} \tau_r\,\frac{\mathrm{d}r_1}{\mathrm{d}t} &= -r_1 + F(u_1) \\ u_1 &= I_0 - \beta\,r_2 - \varphi\,a_1 + n_1 \end{aligned}`}
        reads="model.active"
        symbols={["r1", "I0", "beta", "phi", "a1", "n1", "F", "tr", "t"]}
      />
      <Formula tex={String.raw`F(u) = \frac{1}{1 + e^{-u/k}}`} reads="model.soft" symbols={["F", "k"]} />
      <Formula
        tex={String.raw`\tau_a\,\frac{\mathrm{d}a_1}{\mathrm{d}t} = -a_1 + r_1`}
        reads="model.tired"
        symbols={["a1", "r1", "ta", "t"]}
      />
      <p>{m("numbers")}</p>
      <p>{m("waits")}</p>
      <Formula
        tex={String.raw`p(t) = \frac{t^{\alpha - 1}\,e^{-t/\theta}}{\Gamma(\alpha)\,\theta^{\alpha}}`}
        reads="model.gamma"
        symbols={["p", "t", "alpha", "theta", "Gamma"]}
      />
      <Formula
        tex={String.raw`\alpha = \frac{m^2}{s^2}, \qquad \theta = \frac{s^2}{m}`}
        reads="model.shape"
        symbols={["alpha", "theta", "m", "s"]}
      />
      <p>{m("measured")}</p>
      <p>{m("limits")}</p>
    </>
  );
}

export function NeckercubeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.neckercube.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} n' = q\,n + \sigma\sqrt{1 - q^2}\;\xi \\ q = e^{-\Delta t/\tau_n} \end{gathered}`}
        reads="computed.jolt"
        symbols={["n", "q", "sigma", "xi", "dt", "tn"]}
      />
      <p>{c("flip")}</p>
      <p>{c("yours")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NeckercubeTrick({ start, seed }: { start: Rivalry; seed: number }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.neckercube.sweet.${key}`);
  const rows = useMemo(
    () =>
      [
        { key: "fatigue", rivalry: { ...start, noise: 0 } },
        { key: "jolts", rivalry: { ...start, fatigue: 0 } },
        { key: "both", rivalry: start },
      ].map(({ key, rivalry }) => ({ key, seconds: RUN_S, flips: run(rivalry, seed, RUN_S).flips })),
    [start, seed],
  );
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CausesView rows={rows} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.neckercube.causes.caption")}
        </figcaption>
      </figure>
      <p>{s("why")}</p>
      <p>{s("will")}</p>
      <Linked text={s("impossible")} exhibit="impossible" />
      <Linked text={s("decay")} exhibit="decay" />
    </>
  );
}
