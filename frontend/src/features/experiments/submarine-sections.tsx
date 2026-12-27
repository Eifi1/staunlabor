/**
 * The text below the play of the submarine that does not hold its depth: `SubmarineModel`, `SubmarineComputed`, `SubmarineTrick`.
 *
 * Apart from `submarine-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `submarine-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/submarine";
import { BalanceChart } from "./submarine-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.submarine.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.submarine.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SubmarineModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.balance")}</p>
      <p>{p("model.squeeze")}</p>
      <Equation
        tex={String.raw`\Delta m = w + (s - c)\,(z - z_0)`}
        reads={p("model.excess")}
        symbols={[
          symbol(String.raw`\Delta m`, "dm", "kg"),
          symbol("w", "w", "kg"),
          symbol("s", "s", "kg/m"),
          symbol("c", "c", "kg/m"),
          symbol("z", "z", "m"),
          symbol("z_0", "z0", "m"),
        ]}
      />
      <p>{p("model.grows")}</p>
      <Equation
        tex={String.raw`t_2 = \ln 2\,\sqrt{\frac{I}{(s - c)\,g}}`}
        reads={p("model.doubling")}
        symbols={[
          symbol("t_2", "t2", "s"),
          symbol("I", "I", "kg"),
          symbol("s", "s", "kg/m"),
          symbol("c", "c", "kg/m"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.pump")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_diver")} exhibit="diver" />
    </>
  );
}

export function SubmarineComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`I\,\ddot{z} = \Delta m\,g - b\,v\,|v|`}
        reads={p("computed.motion")}
        symbols={[
          symbol("I", "I", "kg"),
          symbol("z", "z", "m"),
          symbol(String.raw`\Delta m`, "dm", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("b", "b", "N·s²/m²"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SubmarineTrick({ start }: { start: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.hill")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BalanceChart
            curves={[
              { key: "steel", setup: start, ballast_kg: 0, hue: 1, label: p("sweet.steel") },
              { key: "rigid", setup: { ...start, squeeze_kg_m: 0 }, ballast_kg: 0, hue: 2, label: p("sweet.rigid") },
              { key: "layer", setup: { ...start, layer_kg_m3: 1 }, ballast_kg: 0, hue: 0, label: p("sweet.layered") },
            ]}
          />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.water")}</p>
      <p>{p("sweet.layer")}</p>
      <Equation
        tex={String.raw`\frac{K\,\Delta\varrho}{h} > s - c`}
        reads={p("sweet.condition")}
        symbols={[
          symbol("K", "K", "m³"),
          symbol(String.raw`\Delta\varrho`, "drho", "kg/m³"),
          symbol("h", "h", "m"),
          symbol("s", "s", "kg/m"),
          symbol("c", "c", "kg/m"),
        ]}
      />
      <p>{p("sweet.used")}</p>
      <Linked text={p("sweet.to_lake")} exhibit="lakefreeze" />
    </>
  );
}
