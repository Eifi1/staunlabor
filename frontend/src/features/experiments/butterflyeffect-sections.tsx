/**
 * The text below the play of the butterfly's wing: `ButterflyeffectModel`, `ButterflyeffectComputed`, `ButterflyeffectTrick`. The page
 * holds the state and the play, `butterflyeffect-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ClimateView, PrecisionView } from "./butterflyeffect-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.butterflyeffect.${part}.${key}`);
}

/** Lorenz's three equations, and what they do when the heating is weak. */
function AirEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const sigma = { tex: String.raw`\sigma`, meaning: s("sigma") };
  const b = { tex: "b", meaning: s("b") };
  const r = { tex: "r", meaning: s("r") };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{dx}{dt} &= \sigma\,(y - x) \\[2pt] \frac{dy}{dt} &= x\,(r - z) - y \\[2pt] \frac{dz}{dt} &= x\,y - b\,z \end{aligned}`}
        reads={m("lorenz")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: "z", meaning: s("z") },
          { tex: "t", meaning: s("t") },
          sigma,
          r,
          b,
        ]}
      />
      <Equation
        tex={String.raw`x_0 = \pm\sqrt{b\,(r - 1)}`}
        reads={m("steady")}
        symbols={[{ tex: "x_0", meaning: s("x_steady") }, b, r]}
      />
      <Equation
        tex={String.raw`r_H = \frac{\sigma\,(\sigma + b + 3)}{\sigma - b - 1}`}
        reads={m("limit")}
        symbols={[{ tex: "r_H", meaning: s("r_limit") }, sigma, b]}
      />
    </>
  );
}

/** How a small distance grows, and how long that takes. */
function GapEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const start = { tex: String.raw`\varepsilon_0`, meaning: s("e0") };
  const rate = { tex: String.raw`\lambda`, meaning: s("lambda") };
  return (
    <>
      <Equation
        tex={String.raw`\varepsilon(t) \approx \varepsilon_0\, e^{\lambda t}`}
        reads={m("growth")}
        symbols={[{ tex: String.raw`\varepsilon`, meaning: s("e") }, start, rate, { tex: "t", meaning: s("t") }]}
      />
      <Equation
        tex={String.raw`T \approx \frac{1}{\lambda}\,\ln\frac{d}{\varepsilon_0}`}
        reads={m("horizon")}
        symbols={[{ tex: "T", meaning: s("T") }, rate, { tex: "d", meaning: s("d") }, start]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["forecast", "to_forecast"],
    ["waterwheel", "to_waterwheel"],
    ["chaos", "to_chaos"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function ButterflyeffectModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <AirEquations />
      <GapEquations />
      <p>{m("name")}</p>
      <Neighbours />
    </>
  );
}

export function ButterflyeffectComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("steps")}</p>
      <p>{c("own")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ButterflyeffectTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <PrecisionView />
        <figcaption className="text-center text-caption text-muted">{w("precision_caption")}</figcaption>
      </figure>
      <p>{w("precision")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <ClimateView />
        <figcaption className="text-center text-caption text-muted">{w("climate_caption")}</figcaption>
      </figure>
      <p>{w("climate")}</p>
      <p>{w("real")}</p>
    </>
  );
}
