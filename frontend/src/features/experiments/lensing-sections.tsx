/**
 * The text below the play of the star that shifts: `LensingModel`,
 * `LensingComputed`, `LensingTrick`.
 *
 * Apart from `lensing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lensing-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RaysView } from "./lensing-views";
import type { Setup } from "./simulate/lensing";

/** How far a ray is turned, and what a star on the plate does. */
function BendEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lensing.model.${key}`);
  const s = (key: string) => t(`experiments.lensing.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\alpha = \frac{4\,G M}{c^2\,b}, \qquad \alpha(R) = 1.75''`}
        reads={m("bend")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("bend_numbers")}</p>
      <Equation
        tex={String.raw`\alpha_\text{Newton} = \frac{2\,G M}{c^2\,b}`}
        reads={m("newton")}
        symbols={[
          { tex: String.raw`\alpha_\text{Newton}`, meaning: s("alphaN"), unit: "rad" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
    </>
  );
}

/** From where the rays round the sun meet, and how large the ring is. */
function RingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lensing.model.${key}`);
  const s = (key: string) => t(`experiments.lensing.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = \frac{R}{\alpha(R)} = \frac{c^2 R^2}{4\,G M} = 548\ \text{au}`}
        reads={m("focus")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\alpha(R)`, meaning: s("alphaR"), unit: "rad" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\theta_E = \sqrt{\frac{4\,G M}{c^2 D}} = \frac{R}{D}\sqrt{\frac{D}{F}}`}
        reads={m("ring")}
        symbols={[
          { tex: String.raw`\theta_E`, meaning: s("thetaE"), unit: "rad" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "m" },
        ]}
      />
      <p>{m("ring_numbers")}</p>
    </>
  );
}

export function LensingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lensing.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BendEquations />
      <p>{m("results")}</p>
      <p>{m("since")}</p>
      <RingEquations />
      <p>{m("galaxies")}</p>
      <p>
        {m("well")} <TextLink href={exhibitEntry("well").path}>{t("experiments.exhibits.well.title")}</TextLink>
      </p>
    </>
  );
}

export function LensingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lensing.computed.${key}`);
  const s = (key: string) => t(`experiments.lensing.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`r' = r + \frac{E}{r'} \ \Rightarrow\ r'_\pm = \frac{r \pm \sqrt{r^2 + 4E}}{2}, \qquad E = \frac{D}{F}`}
        reads={c("equation")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "R☉" },
          { tex: "r'", meaning: s("rp"), unit: "R☉" },
          { tex: "E", meaning: s("E") },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "F", meaning: s("F"), unit: "m" },
        ]}
      />
      <p>{c("stars")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LensingTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lensing.sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RaysView setup={start} label={t("experiments.lensing.view_rays")} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.lensing.sweet.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.lensing.sweet.numbers")}</p>
    </>
  );
}
