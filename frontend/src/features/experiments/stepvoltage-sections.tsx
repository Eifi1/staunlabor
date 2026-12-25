/**
 * The text below the play of the lightning in the ground: `StepvoltageModel`, `StepvoltageComputed`, `StepvoltageTrick`.
 *
 * Apart from `stepvoltage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `stepvoltage-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { FunnelView } from "./stepvoltage-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.stepvoltage.${part}.${key}`);
}

/** From the current's spreading to the voltage between two feet. */
function GroundEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const current = { tex: "I", meaning: s("I"), unit: "A" };
  const ground = { tex: String.raw`\varrho`, meaning: s("rho"), unit: "Ωm" };
  const distance = { tex: "r", meaning: s("r"), unit: "m" };
  return (
    <>
      <Equation
        tex={String.raw`J = \frac{I}{2\pi\,r^2}`}
        reads={m("density")}
        symbols={[{ tex: "J", meaning: s("J"), unit: "A/m²" }, current, distance]}
      />
      <Equation
        tex={String.raw`E = \varrho\,J`}
        reads={m("ohm")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "V/m" }, ground, { tex: "J", meaning: s("J"), unit: "A/m²" }]}
      />
      <Equation
        tex={String.raw`V(r) = \frac{\varrho\,I}{2\pi\,r}`}
        reads={m("potential")}
        symbols={[{ tex: "V", meaning: s("V"), unit: "V" }, ground, current, distance]}
      />
      <Equation
        tex={String.raw`U = \frac{\varrho\,I}{2\pi} \left(\frac{1}{r_1} - \frac{1}{r_2}\right)`}
        reads={m("step")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          ground,
          current,
          { tex: "r_1, r_2", meaning: s("r12"), unit: "m" },
        ]}
      />
    </>
  );
}

export function StepvoltageModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("spread")}</p>
      <GroundEquations />
      <p>{m("numbers")}</p>
      <p>{m("soil")}</p>
      <p>{m("harm")}</p>
      <p>{m("herd")}</p>
      <p>{m("advice")}</p>
      <p>
        {m("rod_link")}{" "}
        <TextLink href={exhibitEntry("lightningrod").path}>{t("experiments.exhibits.lightningrod.title")}</TextLink>
      </p>
    </>
  );
}

export function StepvoltageComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const far = { tex: "d", meaning: s("d"), unit: "m" };
  const apart = { tex: "s", meaning: s("s"), unit: "m" };
  const turned = { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`r_{1,2}^2 = d^2 \mp d\,s\cos\alpha + \frac{s^2}{4}`}
        reads={c("feet")}
        symbols={[{ tex: "r_1, r_2", meaning: s("r12"), unit: "m" }, far, apart, turned]}
      />
      <Equation
        tex={String.raw`U \approx \frac{\varrho\,I}{2\pi\,d^2}\;s\,\cos\alpha`}
        reads={c("short")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "Ωm" },
          { tex: "I", meaning: s("I"), unit: "A" },
          far,
          apart,
          turned,
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StepvoltageTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FunnelView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.stepvoltage.funnel.caption")}
        </figcaption>
      </figure>
      <p>{w("slope")}</p>
      <p>{w("turn")}</p>
    </>
  );
}
