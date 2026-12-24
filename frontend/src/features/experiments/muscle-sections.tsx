/**
 * The text below the muscle's play: `MuscleModel`, `MuscleComputed`, `MuscleTrick`.
 *
 * Apart from `muscle-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `muscle-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GearChart } from "./muscle-views";

export function MuscleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.muscle.model.${key}`);
  const s = (key: string) => t(`experiments.muscle.symbols.${key}`);
  const constants = [
    { tex: "F_0", meaning: s("F0"), unit: "g" },
    { tex: "a", meaning: s("a"), unit: "g" },
    { tex: "b", meaning: s("b"), unit: "cm/s" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`(F + a)\,(v + b) = (F_0 + a)\,b`}
        reads={m("hill")}
        symbols={[{ tex: "F", meaning: s("F"), unit: "g" }, { tex: "v", meaning: s("v"), unit: "cm/s" }, ...constants]}
      />
      <p>{m("hill_numbers")}</p>
      <Equation
        tex={String.raw`P = F\,v`}
        reads={m("power")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "mW" },
          { tex: "F", meaning: s("F"), unit: "g" },
          { tex: "v", meaning: s("v"), unit: "cm/s" },
        ]}
      />
      <p>{m("power_numbers")}</p>
      <Equation
        tex={String.raw`F^* = a\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`}
        reads={m("best")}
        symbols={[{ tex: "F^*", meaning: s("best"), unit: "g" }, ...constants.slice(0, 2)]}
      />
      <p>{m("best_numbers")}</p>
      <Equation
        tex={String.raw`F = i\,W, \qquad u = i\,v`}
        reads={m("gear")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "g" },
          { tex: "i", meaning: s("i") },
          { tex: "W", meaning: s("W"), unit: "g" },
          { tex: "u", meaning: s("u"), unit: "cm/s" },
          { tex: "v", meaning: s("v"), unit: "cm/s" },
        ]}
      />
      <p>{m("gear_numbers")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function MuscleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.muscle.computed.${key}`);
  const s = (key: string) => t(`experiments.muscle.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`v = \frac{b\,(F_0 - F)}{F + a}, \qquad t = \frac{s}{v}`}
        reads={c("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "cm/s" },
          { tex: "F", meaning: s("F"), unit: "g" },
          { tex: "F_0", meaning: s("F0"), unit: "g" },
          { tex: "a", meaning: s("a"), unit: "g" },
          { tex: "b", meaning: s("b"), unit: "cm/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "s", meaning: s("s"), unit: "cm" },
        ]}
      />
      <p>{c("fit")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MuscleTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.muscle.sweet.${key}`);
  return (
    <>
      <p>{s("thirds")}</p>
      <p>{s("gears")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GearChart />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("bicycle")}</p>
      <p>
        {s("near")} <TextLink href={exhibitEntry("pedal").path}>{t("experiments.exhibits.pedal.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("pulleys").path}>{t("experiments.exhibits.pulleys.title")}</TextLink>
      </p>
    </>
  );
}
