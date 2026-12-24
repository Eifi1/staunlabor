/**
 * The text below the play of the energy in food: `FoodenergyModel`, `FoodenergyComputed`, `FoodenergyTrick`.
 *
 * Apart from `foodenergy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `foodenergy-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GramView } from "./foodenergy-views";
import type { Setup } from "./simulate/foodenergy";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.foodenergy.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.foodenergy.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function FoodenergyModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E = 17\,m_P + 37\,m_F + 17\,m_K`}
        reads={p("model.label")}
        symbols={[symbol("E", "E", "kJ"), symbol("m_P", "mP", "g"), symbol("m_F", "mF", "g"), symbol("m_K", "mK", "g")]}
      />
      <p>{p("model.label_numbers")}</p>
      <Equation
        tex={String.raw`h = \frac{\eta\,E}{m\,g}`}
        reads={p("model.height")}
        symbols={[
          symbol("h", "h", "m"),
          symbol(String.raw`\eta`, "eta"),
          symbol("E", "E", "J"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.height_numbers")}</p>
      <Linked text={p("model.muscle_link")} exhibit="muscle" />
      <p>{p("model.bomb_intro")}</p>
      <Equation
        tex={String.raw`\Delta T = \frac{q}{c\,m_W}`}
        reads={p("model.bomb")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "°C"),
          symbol("q", "q", "kJ"),
          symbol("c", "c", "kJ/(kg·°C)"),
          symbol("m_W", "mW", "kg"),
        ]}
      />
      <p>{p("model.bomb_numbers")}</p>
      <p>{p("model.body")}</p>
      <Linked text={p("model.shrew_link")} exhibit="shrew" />
    </>
  );
}

export function FoodenergyComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`h_R = h\,\frac{P/\eta}{P/\eta + P_R}`}
        reads={p("computed.rest")}
        symbols={[
          symbol("h_R", "hR", "m"),
          symbol("h", "h", "m"),
          symbol("P", "P", "W"),
          symbol(String.raw`\eta`, "eta"),
          symbol("P_R", "PR", "W"),
        ]}
      />
      <p>{p("computed.rest_numbers")}</p>
      <p>{p("computed.table")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FoodenergyTrick({ start }: { start: Setup | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`h_1 = \frac{c \cdot 1\,^\circ\mathrm{C}}{g}`}
        reads={p("sweet.water")}
        symbols={[symbol("h_1", "h1", "m"), symbol("c", "c", "J/(kg·°C)"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("sweet.bath")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GramView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("gram.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.air")}</p>
      <Linked text={p("sweet.pedal_link")} exhibit="pedal" />
    </>
  );
}
