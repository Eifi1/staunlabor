/**
 * The text below the slow clock's play: `MuonModel`, `MuonComputed`, `MuonTrick`.
 *
 * Apart from `muon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `muon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LightClockView } from "./muon-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.muon.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.muon.${key}`), symbol };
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

/** One tick of the light clock, and the factor that follows. */
function ClockEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \left(\frac{c\,T}{2}\right)^2 = L^2 + \left(\frac{v\,T}{2}\right)^2 \\ T_0 = \frac{2L}{c} \end{gathered}`}
        reads={p("model.tick")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("T_0", "T0", "s"),
          symbol("L", "mirrors", "m"),
          symbol("v", "v", "m/s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`T = \gamma\,T_0, \qquad \gamma = \frac{1}{\sqrt{1 - v^2/c^2}}`}
        reads={p("model.factor")}
        symbols={[
          symbol(String.raw`\gamma`, "gamma"),
          symbol("T", "T", "s"),
          symbol("T_0", "T0", "s"),
          symbol("v", "v", "m/s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.factor_numbers")}</p>
    </>
  );
}

/** How many arrive, told from the ground and from the muons. */
function MuonEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{N}{N_0} = e^{-t/(\gamma\tau)}, \qquad t = \frac{h}{v}`}
        reads={p("model.decay")}
        symbols={[
          symbol("N", "N"),
          symbol("N_0", "N0"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("h", "h", "m"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.decay_numbers")}</p>
      <Equation
        tex={String.raw`h' = \frac{h}{\gamma}`}
        reads={p("model.way")}
        symbols={[symbol("h'", "h_own", "m"), symbol("h", "h", "m"), symbol(String.raw`\gamma`, "gamma")]}
      />
      <p>{p("model.way_numbers")}</p>
    </>
  );
}

export function MuonModel() {
  const { p } = useWords();
  return (
    <>
      <ClockEquations />
      <MuonEquations />
      <Linked text={p("model.counted")} exhibit="cloud" />
      <p>{p("model.ring")}</p>
    </>
  );
}

export function MuonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_k = -\tau\,\ln\!\left(1 - \frac{k + \frac12}{100}\right) \\ k = 0, 1, \dots, 99 \end{gathered}`}
        reads={p("computed.hundred")}
        symbols={[symbol("t_k", "tk", "s"), symbol(String.raw`\tau`, "tau", "s"), symbol("k", "k")]}
      />
      <Linked text={p("computed.chance")} exhibit="decay" />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MuonTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LightClockView />
        <figcaption className="text-center text-caption text-muted">{p("clock.caption")}</figcaption>
      </figure>
      <p>{p("sweet.every")}</p>
      <p>{p("sweet.twins")}</p>
    </>
  );
}
