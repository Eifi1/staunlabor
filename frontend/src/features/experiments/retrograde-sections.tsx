/**
 * The text below the play of the planet that turns back: `RetrogradeModel`,
 * `RetrogradeComputed`, `RetrogradeTrick`.
 *
 * Apart from `retrograde-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `retrograde-views.tsx` the drawings.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SliderField } from "@/shared/ui/slider-field";
import { TrickView } from "./retrograde-views";
import { circles, type Loop, type Planet } from "./simulate/retrograde";

/** The line of sight and how often the earth overtakes. */
function SightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.retrograde.model.${key}`);
  const s = (key: string) => t(`experiments.retrograde.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\tan\lambda = \frac{y_P - y_E}{x_P - x_E}`}
        reads={m("sight")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
          { tex: String.raw`x_P,\, y_P`, meaning: s("xP"), unit: "au" },
          { tex: String.raw`x_E,\, y_E`, meaning: s("xE"), unit: "au" },
        ]}
      />
      <p>{m("sight_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{S} = \left|\frac{1}{T_E} - \frac{1}{T_P}\right|`}
        reads={m("synodic")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "T_E", meaning: s("TE"), unit: "d" },
          { tex: "T_P", meaning: s("TP"), unit: "d" },
        ]}
      />
      <p>{m("synodic_numbers")}</p>
    </>
  );
}

/** Where a planet stands still, how long it goes back, and what the ellipses change. */
function LoopEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.retrograde.model.${key}`);
  const s = (key: string) => t(`experiments.retrograde.symbols.${key}`);
  return (
    <>
      <p>{m("still_intro")}</p>
      <Equation
        tex={String.raw`\cos\theta = \frac{\sqrt{a}}{a - \sqrt{a} + 1}`}
        reads={m("still")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "au" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta t = \frac{\theta}{180°}\,S`}
        reads={m("lasts")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "d" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "S", meaning: s("S"), unit: "d" },
        ]}
      />
      <p>{m("circle_numbers")}</p>
      <p>{m("ellipses")}</p>
      <p>{m("nearest")}</p>
      <p>{m("venus")}</p>
    </>
  );
}

export function RetrogradeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.retrograde.model.intro")}</p>
      <SightEquations />
      <LoopEquations />
    </>
  );
}

export function RetrogradeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.retrograde.computed.${key}`);
  const s = (key: string) => t(`experiments.retrograde.symbols.${key}`);
  return (
    <>
      <p>{c("elements")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M = E - e\,\sin E \\ r = a\,(1 - e\,\cos E) \end{gathered}`}
        reads={c("kepler")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "rad" },
          { tex: "E", meaning: s("E"), unit: "rad" },
          { tex: "e", meaning: s("e") },
          { tex: "a", meaning: s("a"), unit: "au" },
          { tex: "r", meaning: s("r"), unit: "au" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The moment drawn twice, its day set by hand over the time from one overtaking to the next. */
function TrickFigure({ planet, loop }: { planet: Planet; loop: Loop }) {
  const { t } = useTranslation();
  const [after, setAfter] = useState(-60);
  const half = Math.floor(circles(planet).synodic / 2);
  const shown = Math.min(half, Math.max(-half, after));
  return (
    <figure className="mx-auto w-full max-w-xl space-y-2">
      <TrickView planet={planet} loop={loop} day={loop.middle + shown} />
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.retrograde.trick.caption")}
      </figcaption>
      <SliderField
        label={t("experiments.retrograde.play.day")}
        unit="d"
        value={shown}
        min={-half}
        max={half}
        step={1}
        digits={0}
        marks={[0]}
        onChange={setAfter}
      />
    </figure>
  );
}

export function RetrogradeTrick({ chosen }: { chosen: { planet: Planet; loop: Loop } | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.retrograde.sweet.${key}`);
  const s = (key: string) => t(`experiments.retrograde.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("two")}</p>
      {chosen && <TrickFigure planet={chosen.planet} loop={chosen.loop} />}
      <Equation
        tex={String.raw`\vec{P} - \vec{E} = \vec{P} + (-\vec{E})`}
        reads={w("sum")}
        symbols={[
          { tex: String.raw`\vec{P}`, meaning: s("vecP"), unit: "au" },
          { tex: String.raw`\vec{E}`, meaning: s("vecE"), unit: "au" },
        ]}
      />
      <p>{w("history")}</p>
    </>
  );
}
