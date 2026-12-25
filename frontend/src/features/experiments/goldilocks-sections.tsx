/**
 * The text below the play on where water could be liquid: `GoldilocksModel`, `GoldilocksComputed`, `GoldilocksTrick`.
 *
 * Apart from `goldilocks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `goldilocks-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.goldilocks.${part}.${key}`);
}

export function GoldilocksModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s = \frac{L}{d^2} \\ T_\mathrm{eq} = \Bigl[\frac{s\,S\,(1 - \alpha)}{4\,\sigma}\Bigr]^{1/4} \end{gathered}`}
        reads={m("balance")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "L", meaning: s("L") },
          { tex: "d", meaning: s("d"), unit: "au" },
          { tex: String.raw`T_\mathrm{eq}`, meaning: s("Teq"), unit: "K" },
          { tex: "S", meaning: s("S"), unit: "W/m²" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
        ]}
      />
      <p>{m("balance_numbers")}</p>
      <Equation
        tex={String.raw`T_\mathrm{s} = T_\mathrm{eq}\;g^{1/4}`}
        reads={m("air")}
        symbols={[
          { tex: String.raw`T_\mathrm{s}`, meaning: s("Ts"), unit: "K" },
          { tex: String.raw`T_\mathrm{eq}`, meaning: s("Teq"), unit: "K" },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <p>{m("inner")}</p>
      <p>{m("outer")}</p>
      <Equation
        tex={String.raw`d_\mathrm{e} = \sqrt{\frac{L}{s_\mathrm{e}}}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`d_\mathrm{e}`, meaning: s("de"), unit: "au" },
          { tex: "L", meaning: s("L") },
          { tex: String.raw`s_\mathrm{e}`, meaning: s("se") },
        ]}
      />
      <p>{m("traces")}</p>
      <p>{m("models")}</p>
      <p>{m("stars")}</p>
      <p>
        {m("greenhouse_link")}{" "}
        <TextLink href={exhibitEntry("greenhouse").path}>{t("experiments.exhibits.greenhouse.title")}</TextLink>
      </p>
      <p>
        {m("transit_link")}{" "}
        <TextLink href={exhibitEntry("transit").path}>{t("experiments.exhibits.transit.title")}</TextLink>
      </p>
    </>
  );
}

export function GoldilocksComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s_\mathrm{e} &= s_\odot + a\,T + b\,T^2 \\ &\quad + c\,T^3 + d\,T^4 \\ T &= T_\mathrm{eff} - 5780\ \mathrm{K} \end{aligned}`}
        reads={c("fit")}
        symbols={[
          { tex: String.raw`s_\mathrm{e}`, meaning: s("se") },
          { tex: String.raw`s_\odot`, meaning: s("ssun") },
          { tex: "a, b, c, d", meaning: s("abcd"), unit: "1/K, 1/K², 1/K³, 1/K⁴" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`T_\mathrm{eff}`, meaning: s("Teff"), unit: "K" },
        ]}
      />
      <p>{c("apart")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GoldilocksTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("air")}</p>
      <p>{w("mars")}</p>
    </>
  );
}
