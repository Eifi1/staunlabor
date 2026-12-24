/**
 * The text below the play of two on the ice and a rope: `TugofwarModel`, `TugofwarComputed`,
 * `TugofwarTrick`.
 *
 * Apart from `tugofwar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `tugofwar-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/tugofwar";
import { SpotChart } from "./tugofwar-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tugofwar.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tugofwar.${key}`), symbol };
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

/** One rope, one force; the spot where the two meet; and the energies. */
function IceEquations() {
  const { p, symbol } = useWords();
  const masses = symbol("m_1, m_2", "m", "kg");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m_1\,a_1 = F = m_2\,a_2`}
        reads={p("model.force")}
        symbols={[masses, symbol("a_1, a_2", "a", "m/s²"), symbol("F", "F", "N")]}
      />
      <Equation
        tex={String.raw`s_1 = D\,\frac{m_2}{m_1 + m_2}`}
        reads={p("model.meet")}
        symbols={[symbol("s_1", "s1", "m"), symbol("D", "D", "m"), masses]}
      />
      <p>{p("model.meet_numbers")}</p>
      <Linked text={p("model.rocket_link")} exhibit="rocket" />
      <Equation
        tex={String.raw`F\,D = E_1 + E_2, \qquad \frac{E_1}{E_2} = \frac{m_2}{m_1}`}
        reads={p("model.energy")}
        symbols={[symbol("F", "F", "N"), symbol("D", "D", "m"), symbol("E_1, E_2", "E", "J"), masses]}
      />
      <p>{p("model.energy_numbers")}</p>
      <Linked text={p("model.cannon_link")} exhibit="cannon" />
    </>
  );
}

export function TugofwarModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <IceEquations />
      <Equation
        tex={String.raw`F \le \mu_\text{s}\,m\,g`}
        reads={p("model.hold")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`\mu_\text{s}`, "mus"),
          symbol("m", "m1", "kg"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.hold_numbers")}</p>
      <Equation
        tex={String.raw`a = \frac{F}{m} - \mu_\text{k}\,g`}
        reads={p("model.slide")}
        symbols={[
          symbol("a", "a1", "m/s²"),
          symbol("F", "F", "N"),
          symbol("m", "m1", "kg"),
          symbol(String.raw`\mu_\text{k}`, "muk"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.slide_numbers")}</p>
      <p>{p("model.table")}</p>
    </>
  );
}

export function TugofwarComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`T = \sqrt{\frac{2\,D}{a_1 + a_2}}, \qquad s_1 = \frac{a_1\,T^2}{2}`}
        reads={p("computed.time")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("D", "D", "m"),
          symbol("a_1, a_2", "a", "m/s²"),
          symbol("s_1", "s1", "m"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.real")}</p>
    </>
  );
}

export function TugofwarTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.spot")}</p>
      <p>{p("sweet.ground")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SpotChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("spot.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
