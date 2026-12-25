/**
 * The text below the dunes' play: `DunesModel`, `DunesComputed`, `DunesTrick`.
 *
 * Apart from `dunes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dunes-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SlicesView, SpeedChart } from "./dunes-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.dunes.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dunes.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function DunesModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`q = c\,H \quad\Rightarrow\quad c = \frac{q}{H}`}
        reads={p("model.balance")}
        symbols={[symbol("q", "q", "m²/a"), symbol("c", "c", "m/a"), symbol("H", "H", "m")]}
      />
      <Equation
        tex={String.raw`c = \frac{Q}{H_0 + H}`}
        reads={p("model.speed")}
        symbols={[symbol("Q", "Q", "m²/a"), symbol("H_0", "H0", "m")]}
      />
      <Equation
        tex={String.raw`T = \frac{L}{c}`}
        reads={p("model.turnover")}
        symbols={[symbol("T", "T", "a"), symbol("L", "L", "m")]}
      />
      <p>{p("model.meeting")}</p>
      <p>
        {p("model.heap")} <ExhibitLink to="sandpile" />
      </p>
      <p>
        {p("model.song")} <ExhibitLink to="singingsand" />
      </p>
    </>
  );
}

export function DunesComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.direct")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= 10.8\,\mathrm{m} + 5.5\,H \\ W &= 8.8\,\mathrm{m} + 8.6\,H \\ L_\mathrm{h} &= 9.1\,H \end{aligned}`}
        reads={p("computed.shape")}
        symbols={[
          symbol("L", "L", "m"),
          symbol("W", "W", "m"),
          symbol(String.raw`L_\mathrm{h}`, "Lh", "m"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.grains")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DunesTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.small")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SpeedChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.crescent")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SlicesView />
        <figcaption className="text-center text-caption text-muted">{p("cone.caption")}</figcaption>
      </figure>
    </>
  );
}
