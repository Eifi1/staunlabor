/**
 * The text below the play of "Where does the sound come from?": `LocateModel`,
 * `LocateComputed`, `LocateTrick`.
 *
 * Apart from `locate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `locate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { PlaceChart } from "./locate-views";
import type { Listening } from "./simulate/locate";

/** The click: the way round the head, the two places, the smallest angle. */
function ClickEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.locate.model.${key}`);
  const s = (key: string) => t(`experiments.locate.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta t = \frac{a}{c}\,(\theta + \sin\theta)`}
        reads={m("click")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("click_numbers")}</p>
      <Equation
        tex={String.raw`\Delta t(180^\circ - \varphi) = \Delta t(\varphi)`}
        reads={m("mirror")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("cone")}</p>
      <Equation
        tex={String.raw`\delta = \frac{c\,\Delta t_{\min}}{a\,(1 + \cos\theta)}\,, \qquad \Delta t_{\min} = 10\ \text{µs}`}
        reads={m("smallest")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: String.raw`\Delta t_{\min}`, meaning: s("dtmin"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("smallest_numbers")}</p>
    </>
  );
}

/** The steady tone: its delay, its swings, its loudness. */
function ToneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.locate.model.${key}`);
  const s = (key: string) => t(`experiments.locate.symbols.${key}`);
  return (
    <>
      <p>{m("tone_intro")}</p>
      <Equation
        tex={String.raw`\psi = 360^\circ \cdot f\,\Delta t`}
        reads={m("phase")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{m("phase_numbers")}</p>
      <Equation
        tex={String.raw`\Delta L = 20\,\log_{10}\frac{|p_1|}{|p_2|}`}
        reads={m("level")}
        symbols={[
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "dB" },
          { tex: "p_1", meaning: s("p1"), unit: "Pa" },
          { tex: "p_2", meaning: s("p2"), unit: "Pa" },
        ]}
      />
      <p>{m("level_numbers")}</p>
      <p>{m("measured")}</p>
    </>
  );
}

export function LocateModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.locate.model.intro")}</p>
      <ClickEquations />
      <ToneEquations />
      <p>{t("experiments.locate.model.ear")}</p>
      <p>{t("experiments.locate.model.owl")}</p>
    </>
  );
}

export function LocateComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.locate.computed.${key}`);
  const s = (key: string) => t(`experiments.locate.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{p}{p_0} =\! \sum_{m=0}^{\infty}\! \frac{(-i)^{m-1}(2m+1)P_m(\cos\gamma)}{(ka)^2\,h_m'(ka)}, \\[0.4em] k = \frac{2\pi f}{c} \end{gathered}`}
        reads={c("sum")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
          { tex: "P_m", meaning: s("Pm") },
          { tex: "h_m'", meaning: s("hm") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta t \to \frac{3a}{c}\,\sin\theta \quad (ka \to 0)`}
        reads={c("deep")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LocateTrick({ start, turnDeg }: { start: Listening | null; turnDeg: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.locate.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("turn")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaceChart listening={start} turnDeg={turnDeg} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("people")}</p>
    </>
  );
}
