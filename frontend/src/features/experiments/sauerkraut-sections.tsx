/**
 * The text below the play on sauerkraut: `SauerkrautModel`, `SauerkrautComputed`, `SauerkrautTrick`. The page holds the state and the
 * play, `sauerkraut-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./sauerkraut-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sauerkraut.${part}.${key}`);
}

/** Growth, and the acid that comes of it. */
function GrowthEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{C_6H_{12}O_6} \rightarrow 2\,\mathrm{C_3H_6O_3}`}
        reads={m("ferment")}
        symbols={[
          { tex: String.raw`\mathrm{C_6H_{12}O_6}`, meaning: s("glucose") },
          { tex: String.raw`\mathrm{C_3H_6O_3}`, meaning: s("lactic") },
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}N}{\mathrm{d}t} = \mu\,N`}
        reads={m("growth")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "1/mL" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1/h" },
        ]}
      />
    </>
  );
}

/** What the acid does: the pH, and the brake. */
function AcidEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const acid = { tex: "L", meaning: s("L"), unit: "mmol/L" };
  const ph = { tex: String.raw`\mathrm{pH}`, meaning: s("ph") };
  return (
    <>
      <Equation
        tex={String.raw`\frac{L}{1 + 10^{3.86 - \mathrm{pH}}} = B\,(6 - \mathrm{pH})`}
        reads={m("ph")}
        symbols={[acid, ph, { tex: "B", meaning: s("B"), unit: "mmol/L" }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} H = \frac{L}{1 + 10^{\mathrm{pH} - 3.86}} \\[4pt] \mu = \mu_0\left(1 - \frac{H}{H_{\max}}\right) \end{gathered}`}
        reads={m("brake")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "mmol/L" },
          acid,
          ph,
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1/h" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "1/h" },
          { tex: String.raw`H_{\max}`, meaning: s("Hmax"), unit: "mmol/L" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["cabbage", "to_cabbage"],
    ["yeast", "to_yeast"],
    ["titration", "to_titration"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function SauerkrautModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("who")}</p>
      <GrowthEquations />
      <p>{m("acid")}</p>
      <AcidEquations />
      <p>{m("barrel")}</p>
      <p>{m("relay")}</p>
      <Neighbours />
    </>
  );
}

export function SauerkrautComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const shared = [
    { tex: "a", meaning: s("a") },
    { tex: "T", meaning: s("T"), unit: "°C" },
    { tex: String.raw`\mathrm{pH}`, meaning: s("ph") },
  ];
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`a = 0.997 - 0.006\,s`}
        reads={c("water")}
        symbols={[shared[0], { tex: "s", meaning: s("s"), unit: "%" }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \mu_f &= 0.00235\,(a - 0.926) \\ &\quad\cdot (\mathrm{pH} - 4.23)(9.53 - \mathrm{pH}) \\ &\quad\cdot (T + 3.32)^2 \end{aligned}`}
        reads={c("early")}
        symbols={[{ tex: String.raw`\mu_f`, meaning: s("mu_f"), unit: "1/h" }, ...shared]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \mu_u &= c\,(a - 0.934)\,(T - 4)^2 \\ &\quad\cdot \left(1 - 10^{3.9 - \mathrm{pH}}\right) \\ &\quad\cdot \left(1 - \frac{H}{10.7}\right)\left(1 - \frac{L - H}{823.4}\right) \end{aligned}`}
        reads={c("others")}
        symbols={[
          { tex: String.raw`\mu_u`, meaning: s("mu_u"), unit: "1/h" },
          { tex: "c", meaning: s("c"), unit: "1/(h·°C²)" },
          ...shared,
          { tex: "H", meaning: s("H"), unit: "mmol/L" },
          { tex: "L", meaning: s("L"), unit: "mmol/L" },
        ]}
      />
      <p>{c("late")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SauerkrautTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("salt")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("careful")}</p>
    </>
  );
}
