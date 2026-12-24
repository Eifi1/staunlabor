/**
 * The text below the play of "The channel that carries the whale's song": `WhalesongModel`,
 * `WhalesongComputed`, `WhalesongTrick`.
 *
 * `whalesong-page.tsx` holds the state and the play, `whalesong-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/whalesong";
import { SpreadChart } from "./whalesong-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.whalesong.${part}.${key}`);
}

/** Why there is a slowest depth: warmth above, pressure below. */
function WaterEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const depth = { tex: "z", meaning: s("z"), unit: "m" };
  const warmth = { tex: "T", meaning: s("T"), unit: "°C" };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} c &= 1448.96 + 4.591\,T \\ &\quad - 0.05304\,T^2 + 0.0002374\,T^3 \\ &\quad + 0.0163\,z + 1.675\cdot 10^{-7} z^2 \\ &\quad - 7.139\cdot 10^{-13}\,T z^3 \end{aligned}`}
        reads={m("mackenzie")}
        symbols={[{ tex: "c", meaning: s("c"), unit: "m/s" }, warmth, depth]}
      />
      <Equation
        tex={String.raw`T = 2 + (T_0 - 2)\,e^{-z/500}`}
        reads={m("warmth")}
        symbols={[warmth, { tex: "T_0", meaning: s("T0"), unit: "°C" }, depth]}
      />
      <p>{m("water_numbers")}</p>
    </>
  );
}

/** Why a flat ray stays in. */
function RayEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const theta = { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" };
  const limit = { tex: String.raw`\theta_\text{m}`, meaning: s("thetam"), unit: "°" };
  const surface = { tex: "c_0", meaning: s("c0"), unit: "m/s" };
  const source = { tex: String.raw`c_\text{s}`, meaning: s("cs"), unit: "m/s" };
  return (
    <>
      <Equation
        tex={String.raw`\frac{\cos\theta}{c} = \text{const.}`}
        reads={m("snell")}
        symbols={[theta, { tex: "c", meaning: s("c"), unit: "m/s" }]}
      />
      <p>{m("snell_numbers")}</p>
      <Equation
        tex={String.raw`\cos\theta_\text{m} = \frac{c_\text{s}}{c_0}`}
        reads={m("limit")}
        symbols={[limit, source, surface]}
      />
      <p>{m("limit_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{I}{I_1} &= \frac{1}{r^2} && \text{(1)} \\ \frac{I}{I_1} &= \frac{2\sin\theta_\text{m}}{r\,D} && \text{(2)} \end{aligned}`}
        reads={m("spread")}
        symbols={[
          { tex: "I/I_1", meaning: s("I") },
          { tex: "r", meaning: s("r"), unit: "m" },
          limit,
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
    </>
  );
}

export function WhalesongModel() {
  const m = useWords("model");
  const { t } = useTranslation();
  return (
    <>
      <p>{m("intro")}</p>
      <WaterEquations />
      <RayEquations />
      <p>{m("spread_numbers")}</p>
      <p>{m("whale")}</p>
      <p>{m("real")}</p>
      <p>
        {m("jet")} <TextLink href={exhibitEntry("jet").path}>{t("experiments.exhibits.jet.title")}</TextLink>
      </p>
    </>
  );
}

export function WhalesongComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const theta = { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" };
  const depth = { tex: "z", meaning: s("z"), unit: "m" };
  const speed = { tex: "c", meaning: s("c"), unit: "m/s" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{dx}{ds} &= \cos\theta, \quad \frac{dz}{ds} = \sin\theta \\ \frac{d\theta}{ds} &= -\frac{\cos\theta}{c}\,\frac{dc}{dz} \end{aligned}`}
        reads={c("ray")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          depth,
          { tex: "s", meaning: s("s"), unit: "m" },
          theta,
          speed,
        ]}
      />
      <Equation
        tex={String.raw`L = 2\int_{z_1}^{z_2} \frac{\cos\theta}{\sin\theta}\,dz`}
        reads={c("swing")}
        symbols={[{ tex: "L", meaning: s("L"), unit: "m" }, { tex: "z_1, z_2", meaning: s("turns"), unit: "m" }, theta]}
      />
      <p>{c("lead")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WhalesongTrick({ setup }: { setup: Setup }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpreadChart setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.whalesong.chart.caption")}
        </figcaption>
      </figure>
      <p>{s("order")}</p>
    </>
  );
}
