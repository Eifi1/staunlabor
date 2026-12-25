/**
 * The text below the dark's play: `DarkadaptModel`, `DarkadaptComputed`, `DarkadaptTrick`. The page
 * (`darkadapt-page.tsx`) holds the state and the play, `darkadapt-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./darkadapt-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The pigment: bleached by the light, made anew no faster than its missing part arrives. */
function PigmentEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkadapt.model.${key}`);
  const s = (key: string) => t(`experiments.darkadapt.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}O}{\mathrm{d}t} = \frac{I}{Q}\,(1 - O) - v\,(1 + K)\,\frac{O}{O + K}`}
        reads={m("pigment")}
        symbols={[
          { tex: "O", meaning: s("O") },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "I", meaning: s("I"), unit: "Td" },
          { tex: "Q", meaning: s("Q"), unit: "Td·min" },
          { tex: "v", meaning: s("v"), unit: "1/min" },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{m("rates")}</p>
    </>
  );
}

/** The two thresholds: what the opsin left does to the rods and to the cones. */
function ThresholdEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkadapt.model.${key}`);
  const s = (key: string) => t(`experiments.darkadapt.symbols.${key}`);
  return (
    <>
      <p>{m("threshold_intro")}</p>
      <Equation
        tex={String.raw`T_\mathrm{s} = (1 + k\,O)^{0.9}, \qquad k = 38\,700`}
        reads={m("rods")}
        symbols={[
          { tex: String.raw`T_\mathrm{s}`, meaning: s("Ts") },
          { tex: "k", meaning: s("k") },
          { tex: "O", meaning: s("O") },
        ]}
      />
      <Equation
        tex={String.raw`T_\mathrm{z} = 10^{3.7}\,(1 + 19\,O_\mathrm{z})`}
        reads={m("cones")}
        symbols={[
          { tex: String.raw`T_\mathrm{z}`, meaning: s("Tz") },
          { tex: String.raw`O_\mathrm{z}`, meaning: s("Oz") },
        ]}
      />
      <p>{m("takeover")}</p>
    </>
  );
}

/** Why the lamp's colour matters. */
function LampEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkadapt.model.${key}`);
  const s = (key: string) => t(`experiments.darkadapt.symbols.${key}`);
  return (
    <>
      <p>{m("lamp_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &I = R\,L\,\frac{\pi d^2}{4}, \\ &R_\mathrm{w} = 1.41, \quad R_\mathrm{r} = 0.0157 \end{aligned}`}
        reads={m("lamp")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "Td" },
          { tex: "R", meaning: s("R") },
          { tex: "L", meaning: s("L"), unit: "cd/m²" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <p>{m("lamp_numbers")}</p>
    </>
  );
}

/** Where to read on: the pupil's small share, and the pigment's other trace. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["pupil", "to_pupil"],
    ["afterimage", "to_afterimage"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.darkadapt.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function DarkadaptModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkadapt.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PigmentEquations />
      <ThresholdEquations />
      <LampEquation />
      <p>{m("doubt")}</p>
      <Neighbours />
    </>
  );
}

export function DarkadaptComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.darkadapt.computed.${key}`);
  const s = (key: string) => t(`experiments.darkadapt.symbols.${key}`);
  return (
    <>
      <p>{c("dark")}</p>
      <Equation
        tex={String.raw`t = \frac{(O_0 - O) + K\,\ln(O_0/O)}{(1 + K)\,v}`}
        reads={c("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "O_0", meaning: s("O0") },
          { tex: "O", meaning: s("O") },
          { tex: "K", meaning: s("K") },
          { tex: "v", meaning: s("v"), unit: "1/min" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DarkadaptTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.darkadapt.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.darkadapt.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.darkadapt.sweet.red")}</p>
    </>
  );
}
