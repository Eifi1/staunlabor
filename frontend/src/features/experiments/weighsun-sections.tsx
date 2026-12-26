/**
 * The text below the Sun on the scales: `WeighsunModel`, `WeighsunComputed`, `WeighsunTrick`. The page holds the state and the play,
 * `weighsun-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LawChart } from "./weighsun-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.weighsun.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The law's symbols, as every formula below uses them. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    M: { tex: "M", meaning: s("M"), unit: "kg" },
    a: { tex: "a", meaning: s("a"), unit: "m" },
    T: { tex: "T", meaning: s("T"), unit: "s" },
    G: { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
  };
}

export function WeighsunModel() {
  const m = useWords("model");
  const { s, M, a, T, G } = useSymbols();
  return (
    <>
      <p>{m("answer")}</p>
      <Equation
        tex={String.raw`\frac{G\,M}{a^2} = \left(\frac{2\pi}{T}\right)^2 a`}
        reads={m("falls")}
        symbols={[G, M, a, T]}
      />
      <Equation
        tex={String.raw`\begin{gathered} M = \frac{4\pi^2\,a^3}{G\,T^2} \\ = 1.988\cdot 10^{30}\ \text{kg} \end{gathered}`}
        reads={m("mass")}
        symbols={[M, a, T, G]}
      />
      <p>{m("ellipse")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{M_S}{M_E} = \left(\frac{a_S}{a_M}\right)^3 \left(\frac{T_M}{T_S}\right)^2 \\ = 389.2^3 \cdot 0.0748^2 \approx 330\,000 \end{gathered}`}
        reads={m("earths")}
        symbols={[
          { tex: "M_S", meaning: s("MS"), unit: "kg" },
          { tex: "M_E", meaning: s("ME"), unit: "kg" },
          { tex: String.raw`a_S,\ T_S`, meaning: s("aS"), unit: "m, s" },
          { tex: String.raw`a_M,\ T_M`, meaning: s("aM"), unit: "m, s" },
        ]}
      />
      <p>{m("kilograms")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M + m = \frac{4\pi^2\,a^3}{G\,T^2} \\ \frac{m}{M + m} = \frac{r}{a} \end{gathered}`}
        reads={m("double")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("hole")}</p>
      <Linked text={m("weighearth")} exhibit="weighearth" />
      <Linked text={m("areas")} exhibit="areas" />
      <Linked text={m("wobble")} exhibit="wobble" />
      <Linked text={m("darkmatter")} exhibit="darkmatter" />
    </>
  );
}

export function WeighsunComputed() {
  const c = useWords("computed");
  const { s, M, a, T, G } = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`T_P = 2\pi\sqrt{\frac{a^3}{G\,M_P}}, \quad n = \sqrt{\frac{M_P}{M}}`}
        reads={c("trial")}
        symbols={[
          { tex: "T_P", meaning: s("TP"), unit: "s" },
          { tex: "M_P", meaning: s("MP"), unit: "kg" },
          { tex: "n", meaning: s("n") },
          M,
          a,
          G,
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{1}{2}\left(\frac{2\pi}{T}\right)^2 a\,t^2`}
        reads={c("fall")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }, { tex: "t", meaning: s("t"), unit: "s" }, T, a]}
      />
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WeighsunTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LawChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.weighsun.chart.caption")}
        </figcaption>
      </figure>
      <p>{w("cube")}</p>
      <p>{w("newton")}</p>
    </>
  );
}
