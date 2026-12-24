/**
 * The text below the thin shield's play: `OzoneModel`, `OzoneComputed`, `OzoneTrick`.
 *
 * Apart from `ozone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `ozone-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { TrickView } from "./ozone-views";
import { CHLORINE_2020, figures } from "./simulate/ozone";

/** Chapman's four reactions and the balance they come to. */
function ChapmanEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ozone.model.${key}`);
  const s = (key: string) => t(`experiments.ozone.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} (1)\quad & \mathrm{O_2} + h\nu \to \mathrm{O} + \mathrm{O} \\ (2)\quad & \mathrm{O} + \mathrm{O_2} + \mathrm{M} \to \mathrm{O_3} + \mathrm{M} \\ (3)\quad & \mathrm{O_3} + h\nu \to \mathrm{O_2} + \mathrm{O} \\ (4)\quad & \mathrm{O} + \mathrm{O_3} \to 2\,\mathrm{O_2} \end{aligned}`}
        reads={m("four")}
        symbols={[
          { tex: String.raw`h\nu`, meaning: s("hnu") },
          { tex: String.raw`\mathrm{M}`, meaning: s("M_body") },
          { tex: String.raw`\mathrm{O}`, meaning: s("O") },
        ]}
      />
      <p>{m("fast")}</p>
      <Equation
        tex={String.raw`[\mathrm{O_3}] = [\mathrm{O_2}]\,\sqrt{\frac{J_1\,k_2}{J_3\,k_4}\,[\mathrm{M}]}`}
        reads={m("chapman")}
        symbols={[
          { tex: String.raw`[\mathrm{O_3}]`, meaning: s("O3"), unit: "cm⁻³" },
          { tex: String.raw`[\mathrm{O_2}]`, meaning: s("O2"), unit: "cm⁻³" },
          { tex: String.raw`[\mathrm{M}]`, meaning: s("M"), unit: "cm⁻³" },
          { tex: "J_1", meaning: s("J1"), unit: "s⁻¹" },
          { tex: "J_3", meaning: s("J3"), unit: "s⁻¹" },
          { tex: "k_2", meaning: s("k2"), unit: "cm⁶/s" },
          { tex: "k_4", meaning: s("k4"), unit: "cm³/s" },
        ]}
      />
      <p>{m("twice")}</p>
    </>
  );
}

export function OzoneModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ozone.model.${key}`);
  const s = (key: string) => t(`experiments.ozone.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <ChapmanEquations />
      <Equation
        tex={String.raw`\begin{aligned} \mathrm{Cl} + \mathrm{O_3} &\to \mathrm{ClO} + \mathrm{O_2} \\ \mathrm{ClO} + \mathrm{O} &\to \mathrm{Cl} + \mathrm{O_2} \end{aligned}`}
        reads={m("cycle")}
        symbols={[
          { tex: String.raw`\mathrm{Cl}`, meaning: s("Cl") },
          { tex: String.raw`\mathrm{ClO}`, meaning: s("ClO") },
          { tex: String.raw`\mathrm{O}`, meaning: s("O") },
        ]}
      />
      <p>{m("cycle_numbers")}</p>
      <p>{m("count")}</p>
      <Equation
        tex={String.raw`I = I_0\,e^{-\sigma N / \sin h}`}
        reads={m("beer")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "W/m²" },
          { tex: "I_0", meaning: s("I0"), unit: "W/m²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "cm²" },
          { tex: "N", meaning: s("N"), unit: "cm⁻²" },
          { tex: "h", meaning: s("h"), unit: "°" },
        ]}
      />
      <p>{m("beer_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function OzoneComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ozone.computed.${key}`);
  const s = (key: string) => t(`experiments.ozone.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}x}{\mathrm{d}t} = {} & \tfrac{1}{2} \cdot 2 J_1 [\mathrm{O_2}] - \tfrac{1}{2} \cdot \frac{2 J_3 \sum k_Z [Z]}{k_2 [\mathrm{O_2}][\mathrm{M}]}\,x \\ & {} - \frac{x}{\tau} - \tfrac{1}{2} \cdot \frac{2 J_3\,k_4}{k_2 [\mathrm{O_2}][\mathrm{M}]}\,x^2 \end{aligned}`}
        reads={c("equation")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "cm⁻³" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "J_1", meaning: s("J1"), unit: "s⁻¹" },
          { tex: "J_3", meaning: s("J3"), unit: "s⁻¹" },
          { tex: "k_Z", meaning: s("kz"), unit: "cm³/s" },
          { tex: "[Z]", meaning: s("Z"), unit: "cm⁻³" },
          { tex: "k_2", meaning: s("k2"), unit: "cm⁶/s" },
          { tex: "k_4", meaning: s("k4"), unit: "cm³/s" },
          { tex: String.raw`[\mathrm{O_2}]`, meaning: s("O2"), unit: "cm⁻³" },
          { tex: String.raw`[\mathrm{M}]`, meaning: s("M"), unit: "cm⁻³" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("data")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OzoneTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures({ air: "real", chlorine_ppb: CHLORINE_2020, sun_deg: 60 }), []);
  return (
    <>
      <p>{t("experiments.ozone.sweet.back")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView shown={shown} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.ozone.trick.caption", {
            split: formatNumber(shown.split_s / 60, 1, locale),
            rejoin: formatNumber(shown.rejoin_s, 1, locale),
          })}
        </figcaption>
      </figure>
      <p>{t("experiments.ozone.sweet.chlorine")}</p>
      <p>{t("experiments.ozone.sweet.hole")}</p>
    </>
  );
}
