/**
 * The text below the play on where the air has gone: `AirlessModel`, `AirlessComputed`, `AirlessTrick`.
 *
 * Apart from `airless-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `airless-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.airless.${part}.${key}`);
}

export function AirlessModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const escape = { tex: String.raw`v_\mathrm{e}`, meaning: s("ve"), unit: "m/s" };
  const probable = { tex: String.raw`v_\mathrm{p}`, meaning: s("vp"), unit: "m/s" };
  const jeans = { tex: String.raw`\lambda`, meaning: s("lambda") };
  const radius = { tex: "r", meaning: s("r"), unit: "m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v_\mathrm{e} = \sqrt{\frac{2\,G\,M}{r}}`}
        reads={m("escape")}
        symbols={[
          escape,
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          radius,
        ]}
      />
      <Equation
        tex={String.raw`v_\mathrm{p} = \sqrt{\frac{2\,k\,T}{m}}`}
        reads={m("probable")}
        symbols={[
          probable,
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\lambda = \Bigl(\frac{v_\mathrm{e}}{v_\mathrm{p}}\Bigr)^2`}
        reads={m("jeans")}
        symbols={[jeans, escape, probable]}
      />
      <p>{m("tail")}</p>
      <Equation
        tex={String.raw`\begin{aligned} t &= \frac{H}{w}, \quad H = \frac{r}{\lambda} \\ w &= \frac{v_\mathrm{p}}{2\sqrt{\pi}}\,(1 + \lambda)\,e^{-\lambda} \end{aligned}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          radius,
          jeans,
          probable,
        ]}
      />
      <p>{m("layer")}</p>
      <p>{m("earth")}</p>
      <p>{m("helium")}</p>
      <p>{m("titan")}</p>
      <p>
        {m("orbit_link")} <TextLink href={exhibitEntry("orbit").path}>{t("experiments.exhibits.orbit.title")}</TextLink>
      </p>
    </>
  );
}

export function AirlessComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p &= \operatorname{erfc}\sqrt{\lambda} \\ &\quad + 2\sqrt{\tfrac{\lambda}{\pi}}\;e^{-\lambda} \end{aligned}`}
        reads={c("share")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\operatorname{erfc}`, meaning: s("erfc") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AirlessTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("tail")}</p>
      <p>{w("sun")}</p>
    </>
  );
}
