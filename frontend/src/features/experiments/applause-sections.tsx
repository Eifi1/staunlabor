/**
 * The text below the applause's play: `ApplauseModel`, `ApplauseComputed`, `ApplauseTrick`.
 *
 * Apart from `applause-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `applause-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TradeView } from "./applause-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Hall } from "./simulate/applause";

/** Every symbol of the page's formulas; its meaning is `experiments.applause.symbols.<key>`. */
const SYMBOLS = {
  theta: { tex: String.raw`\theta_i` },
  t: { tex: "t" },
  s: { tex: "s" },
  omega: { tex: String.raw`\omega_i` },
  K: { tex: "K" },
  r: { tex: "r" },
  psi: { tex: String.raw`\psi` },
  N: { tex: "N" },
  Kc: { tex: String.raw`K_{\mathrm{c}}` },
  sigma: { tex: String.raw`\sigma` },
  g: { tex: "g" },
  angle: { tex: String.raw`\theta` },
  now: { tex: String.raw`\theta(t)` },
  h: { tex: "h" },
  k: { tex: "k_1, k_2, k_3, k_4" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.applause.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.applause.symbols.${key}`) }))}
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

export function ApplauseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.applause.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\frac{d\theta_i}{dt} = s\,\omega_i + K r \sin(\psi - \theta_i)`}
        reads="model.turning"
        symbols={["theta", "t", "s", "omega", "K", "r", "psi"]}
      />
      <Formula
        tex={String.raw`r\,e^{i\psi} = \frac{1}{N} \sum_{j=1}^{N} e^{i\theta_j}`}
        reads="model.order"
        symbols={["r", "psi", "N", "theta"]}
      />
      <p>{m("limit_intro")}</p>
      <Formula
        tex={String.raw`K_{\mathrm{c}} = \sqrt{\frac{8}{\pi}}\; s\,\sigma`}
        reads="model.limit"
        symbols={["Kc", "s", "sigma"]}
      />
      <Formula
        tex={String.raw`1 = K \int_{-\pi/2}^{\pi/2} \cos^2\theta\; g(K r \sin\theta)\, d\theta`}
        reads="model.settled"
        symbols={["K", "r", "g", "angle"]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

export function ApplauseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.applause.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} \theta(t + h) &= \theta(t) \\ &\quad + \tfrac{h}{6}\,(k_1 + 2k_2 + 2k_3 + k_4) \end{aligned}`}
        reads="computed.step"
        symbols={["now", "h", "k"]}
      />
      <p>{c("evening")}</p>
      <p>{c("paper")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ApplauseTrick({ hall }: { hall: Hall }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.applause.sweet.${key}`);
  return (
    <>
      <p>{s("half")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TradeView hall={hall} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.applause.trade.caption")}
        </figcaption>
      </figure>
      <p>{s("again")}</p>
      <p>{s("learnt")}</p>
      <Linked text={s("metronomes")} exhibit="metronomes" />
      <Linked text={s("firefly")} exhibit="firefly" />
    </>
  );
}
