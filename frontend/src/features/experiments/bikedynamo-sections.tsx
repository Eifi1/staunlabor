/**
 * The text below the play of the light from the wheel: `BikedynamoModel`, `BikedynamoComputed`, `BikedynamoTrick`.
 *
 * Apart from `bikedynamo-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `bikedynamo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bikedynamo-views";

export function BikedynamoModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bikedynamo.model.${key}`);
  const s = (key: string) => t(`experiments.bikedynamo.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`U_q = k\,\omega, \qquad \omega = \frac{p}{2}\,\frac{v}{r}`}
        reads={m("source")}
        symbols={[
          { tex: "U_q", meaning: s("Uq"), unit: "V" },
          { tex: "k", meaning: s("k"), unit: "V·s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "p", meaning: s("p") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`X = \omega L`}
        reads={m("reactance")}
        symbols={[
          { tex: "X", meaning: s("X"), unit: "Ω" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "L", meaning: s("L"), unit: "H" },
        ]}
      />
      <Equation
        tex={String.raw`I = \frac{k\,\omega}{\sqrt{R^2 + \omega^2 L^2}} \;\to\; \frac{k}{L}`}
        reads={m("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "k", meaning: s("k"), unit: "V·s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "L", meaning: s("L"), unit: "H" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("filament")}</p>
    </>
  );
}

export function BikedynamoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bikedynamo.computed.${key}`);
  const s = (key: string) => t(`experiments.bikedynamo.symbols.${key}`);
  return (
    <>
      <p>{c("circuit")}</p>
      <Equation
        tex={String.raw`\frac{1}{R} = \frac{1}{R_\text{Fe}} + \frac{1}{R_i + R_L}`}
        reads={c("resistance")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: String.raw`R_\text{Fe}`, meaning: s("RFe"), unit: "Ω" },
          { tex: "R_i", meaning: s("Ri"), unit: "Ω" },
          { tex: "R_L", meaning: s("RL"), unit: "Ω" },
        ]}
      />
      <Equation
        tex={String.raw`U_L = \frac{U_\infty}{\sqrt{1 + (v_{1/2}/v)^2}}`}
        reads={c("curve")}
        symbols={[
          { tex: "U_L", meaning: s("UL"), unit: "V" },
          { tex: String.raw`U_\infty`, meaning: s("Uinf"), unit: "V" },
          { tex: "v_{1/2}", meaning: s("vhalf"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`P = I^2 R, \qquad F = \frac{P}{v}`}
        reads={c("power")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BikedynamoTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bikedynamo.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.bikedynamo.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("lossless")}</p>
      <p>{s("rear")}</p>
      <p>{s("brake")}</p>
    </>
  );
}
