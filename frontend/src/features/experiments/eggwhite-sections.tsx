/**
 * The text below the play on egg white: `EggwhiteModel`, `EggwhiteComputed`, `EggwhiteTrick`. The page holds the state and the play,
 * `eggwhite-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { DropsChart } from "./eggwhite-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.eggwhite.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["beerfoam", "to_beerfoam"],
    ["mayonnaise", "to_mayonnaise"],
    ["oilfilm", "to_oilfilm"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function EggwhiteModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("skin")}</p>
      <Equation
        tex={String.raw`S = \frac{3\,V}{R}`}
        reads={m("surface")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("little")}</p>
      <p>{m("crowd")}</p>
      <Equation
        tex={String.raw`\tau = 0.5\,\frac{\gamma}{R}\,(\varphi - 0.64)^2`}
        reads={m("stress")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("yolk")}</p>
      <p>{m("whole")}</p>
      <p>{m("kitchen")}</p>
      <Neighbours />
    </>
  );
}

export function EggwhiteComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\varphi = \frac{0.853\,t}{t + 53.5}`}
        reads={c("air")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("radius")}</p>
      <Equation
        tex={String.raw`A = \frac{m_F}{\varrho\,d}`}
        reads={c("fat")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "m_F", meaning: s("mF"), unit: "kg" },
          { tex: String.raw`\varrho`, meaning: s("rhoF"), unit: "kg/m³" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`h = \frac{2\,\tau}{\rho\,g}`}
        reads={c("lump")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function EggwhiteTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <DropsChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("drop")}</p>
      <p>{w("harder")}</p>
    </>
  );
}
