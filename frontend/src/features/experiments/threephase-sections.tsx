/**
 * The text below the play of three wires instead of six: `ThreephaseModel`, `ThreephaseComputed`,
 * `ThreephaseTrick`.
 *
 * Apart from `threephase-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `threephase-views.tsx` the drawings.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.threephase.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.threephase.${key}`), symbol };
}

export function ThreephaseModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.sum_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \cos\varphi + \cos\!\left(\varphi - \tfrac{2\pi}{3}\right) \\[0.3em] {} + \cos\!\left(\varphi - \tfrac{4\pi}{3}\right) = 0 \end{gathered}`}
        reads={p("model.sum")}
        symbols={[symbol(String.raw`\varphi`, "phi", "rad")]}
      />
      <p>{p("model.sum_numbers")}</p>
      <p>{p("model.back_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I_N^2 = {} & I_1^2 + I_2^2 + I_3^2 \\ & - I_1 I_2 - I_1 I_3 - I_2 I_3 \end{aligned}`}
        reads={p("model.back")}
        symbols={[symbol("I_N", "IN", "A"), symbol(String.raw`I_1,\, I_2,\, I_3`, "I", "A")]}
      />
      <p>{p("model.back_numbers")}</p>
      <p>{p("model.power_intro")}</p>
      <Equation
        tex={String.raw`P(t) = \frac{3\,U^2}{R}`}
        reads={p("model.power")}
        symbols={[symbol("P(t)", "P", "W"), symbol("U", "U", "V"), symbol("R", "R", "Ω")]}
      />
      <p>{p("model.between_intro")}</p>
      <Equation
        tex={String.raw`U_{12} = \sqrt{3}\;U`}
        reads={p("model.between")}
        symbols={[symbol("U_{12}", "U12", "V"), symbol("U", "U", "V")]}
      />
      <p>{p("model.history")}</p>
      <p>
        {p("model.others")}{" "}
        <TextLink href={exhibitEntry("rotor").path}>{t("experiments.exhibits.rotor.title")}</TextLink>
        {", "}
        <TextLink href={exhibitEntry("powerline").path}>{t("experiments.exhibits.powerline.title")}</TextLink>
        {", "}
        <TextLink href={exhibitEntry("mains").path}>{t("experiments.exhibits.mains.title")}</TextLink>
      </p>
    </>
  );
}

export function ThreephaseComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.arrows")}</p>
      <Equation
        tex={String.raw`U_S = \frac{\dfrac{U_1}{R_1} + \dfrac{U_2}{R_2} + \dfrac{U_3}{R_3}}{\dfrac{1}{R_1} + \dfrac{1}{R_2} + \dfrac{1}{R_3}}`}
        reads={p("computed.shift")}
        symbols={[
          symbol("U_S", "US", "V"),
          symbol(String.raw`U_1,\, U_2,\, U_3`, "Uk", "V"),
          symbol(String.raw`R_1,\, R_2,\, R_3`, "Rk", "Ω"),
        ]}
      />
      <p>{p("computed.heat")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ThreephaseTrick({ chain }: { chain: ReactNode }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {chain}
      <p>{p("sweet.pylon")}</p>
      <p>{p("sweet.house")}</p>
    </>
  );
}
