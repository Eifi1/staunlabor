/**
 * The text below the play of the boat that is fastest while nobody pulls: `RowingboatModel`, `RowingboatComputed`, `RowingboatTrick`.
 * The page holds the state and the play, `rowingboat-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { StillChart } from "./rowingboat-views";
import type { Setup } from "./simulate/rowingboat";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rowingboat.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.rowingboat.${key}`),
    crew: symbol("m_c", "mc", "kg"),
    hull: symbol("m_b", "mb", "kg"),
    speed: symbol("v", "v", "m/s"),
    both: symbol("V", "V", "m/s"),
    slide: symbol("w", "w", "m/s"),
    drag: symbol("k", "k", "kg/m"),
    symbol,
  };
}

export function RowingboatModel() {
  const { t } = useTranslation();
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m_c\,v_c = m_b\,v_b`}
        reads={p("model.share")}
        symbols={[w.crew, w.symbol("v_c", "vc", "m/s"), w.hull, w.symbol("v_b", "vb", "m/s")]}
      />
      <p>{p("model.share_numbers")}</p>
      <p>
        {p("model.to_boatwalk")}{" "}
        <TextLink href={exhibitEntry("boatwalk").path}>{t("experiments.exhibits.boatwalk.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`R = k\,v^2`}
        reads={p("model.drag")}
        symbols={[w.symbol("R", "R", "N"), w.drag, w.speed]}
      />
      <Equation
        tex={String.raw`P = k\,\overline{v^3} \ge k\,\bar v^{\,3}`}
        reads={p("model.power")}
        symbols={[
          w.symbol("P", "P", "W"),
          w.drag,
          w.symbol(String.raw`\overline{v^3}`, "cubes", "m³/s³"),
          w.symbol(String.raw`\bar v`, "mean", "m/s"),
        ]}
      />
      <p>{p("model.power_numbers")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.robots")}</p>
    </>
  );
}

export function RowingboatComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} (m_c + m_b)\,\dot V &= F - k\,v^2 \\[4pt] v &= V - \frac{m_c}{m_c + m_b}\,w \end{aligned}`}
        reads={p("computed.system")}
        symbols={[w.crew, w.hull, w.both, w.symbol("F", "F", "N"), w.drag, w.speed, w.slide]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RowingboatTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StillChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.still")}</p>
      <p>{p("sweet.cost")}</p>
    </>
  );
}
