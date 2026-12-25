/**
 * The text below the play of saving up for a flash: `FlashchargeModel`, `FlashchargeComputed`, `FlashchargeTrick`.
 *
 * Apart from `flashcharge-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `flashcharge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./flashcharge-views";

export function FlashchargeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flashcharge.model.${key}`);
  const s = (key: string) => t(`experiments.flashcharge.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E = \tfrac{1}{2}\,C\,U^2`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "U", meaning: s("U"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{E}{P_\text{in}}`}
        reads={m("wait")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: String.raw`P_\text{in}`, meaning: s("Pin"), unit: "W" },
        ]}
      />
      <Equation
        tex={String.raw`\bar P = \frac{E}{RC}`}
        reads={m("flash")}
        symbols={[
          { tex: String.raw`\bar P`, meaning: s("Pmean"), unit: "W" },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "C", meaning: s("C"), unit: "F" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("early")}</p>
    </>
  );
}

export function FlashchargeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.flashcharge.computed.${key}`);
  const s = (key: string) => t(`experiments.flashcharge.symbols.${key}`);
  return (
    <>
      <p>{c("circuit")}</p>
      <Equation
        tex={String.raw`U(t) = \sqrt{\frac{2\,P_\text{in}\,t}{C}}`}
        reads={c("filling")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`P_\text{in}`, meaning: s("Pin"), unit: "W" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "C", meaning: s("C"), unit: "F" },
        ]}
      />
      <Equation
        tex={String.raw`P(t) = \frac{U_0^2}{R}\,e^{-2t/RC}`}
        reads={c("emptying")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "U_0", meaning: s("U0"), unit: "V" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "t", meaning: s("tflash"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`P_\text{max} = \frac{U_B^2}{4\,r}`}
        reads={c("battery")}
        symbols={[
          { tex: String.raw`P_\text{max}`, meaning: s("Pmax"), unit: "W" },
          { tex: "U_B", meaning: s("UB"), unit: "V" },
          { tex: "r", meaning: s("r"), unit: "Ω" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlashchargeTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.flashcharge.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.flashcharge.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("battery")}</p>
      <p>{s("light")}</p>
      <p>{s("charged")}</p>
    </>
  );
}
