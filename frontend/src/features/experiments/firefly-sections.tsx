/**
 * The text below the fireflies' play: `FireflyModel`, `FireflyComputed`, `FireflyTrick`.
 *
 * Apart from `firefly-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `firefly-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { JumpView, PairView } from "./firefly-views";
import type { FireflyFigures, Swarm } from "./simulate/firefly";

/** Every symbol of the page's formulas; its meaning is `experiments.firefly.symbols.<key>`. */
const SYMBOLS = {
  x: { tex: "x" },
  phi: { tex: String.raw`\varphi` },
  after: { tex: String.raw`\varphi'` },
  b: { tex: "b" },
  eps: { tex: String.raw`\varepsilon` },
  E: { tex: "E" },
  k: { tex: "k" },
  n: { tex: "n" },
  phin: { tex: String.raw`\varphi_r` },
  r: { tex: "r" },
  still: { tex: String.raw`\varphi^*` },
  wait: { tex: String.raw`\Delta t` },
  phimax: { tex: String.raw`\varphi_{\max}` },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.firefly.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.firefly.symbols.${key}`) }))}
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

export function FireflyModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.firefly.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`x = \frac{1}{b}\,\ln\!\big(1 + (e^{b} - 1)\,\varphi\big)`}
        reads="model.rise"
        symbols={["x", "phi", "b"]}
      />
      <p>{m("push_intro")}</p>
      <Formula
        tex={String.raw`\varphi' = e^{b\varepsilon}\,\varphi + \frac{e^{b\varepsilon} - 1}{e^{b} - 1}, \qquad \varepsilon = E\,\frac{k}{n}`}
        reads="model.push"
        symbols={["phi", "after", "b", "eps", "E", "k", "n"]}
      />
      <p>{m("pair_intro")}</p>
      <Formula
        tex={String.raw`\varphi_{r+1} - \varphi^* = e^{2bE}\,(\varphi_r - \varphi^*)`}
        reads="model.pair"
        symbols={["phin", "r", "still", "b", "E"]}
      />
      <Formula
        tex={String.raw`\varphi^* = \frac{e^{b(1+E)} - 1}{(e^{b} - 1)\,(e^{bE} + 1)}`}
        reads="model.still"
        symbols={["still", "b", "E"]}
      />
      <p>{m("crowd")}</p>
      <p>{m("proof")}</p>
    </>
  );
}

export function FireflyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.firefly.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula tex={String.raw`\Delta t = 1 - \varphi_{\max}`} reads="computed.wait" symbols={["wait", "phimax"]} />
      <p>{c("paper")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FireflyTrick({ swarm, shown }: { swarm: Swarm; shown: FireflyFigures }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.firefly.sweet.${key}`);
  return (
    <>
      <p>{s("nobody")}</p>
      <p>{s("later")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <JumpView swarm={swarm} shown={shown} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.firefly.jump.caption")}</figcaption>
      </figure>
      <p>{s("pair")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PairView swarm={swarm} standoff={shown.standoff} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.firefly.pair.caption")}</figcaption>
      </figure>
      <p>{s("groups")}</p>
      <p>{s("real")}</p>
      <Linked text={s("metronomes")} exhibit="metronomes" />
      <Linked text={s("flock")} exhibit="flock" />
    </>
  );
}
