/**
 * The text below the boat lift's play: `BoatliftModel`, `BoatliftComputed`, `BoatliftTrick`.
 *
 * Apart from `boatlift-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `boatlift-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { BoatliftRequest } from "@/shared/types/experiments";
import { TrickView } from "./boatlift-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures } from "./simulate/boatlift";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.boatlift.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.boatlift.${key}`), symbol };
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

/** What a trough weighs, with its gates open and shut. */
function TroughEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m &= \rho\,V \\ M &= M_0 + (\rho A z - \rho V) + m \\ &= M_0 + \rho A z \end{aligned}`}
        reads={p("model.open")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("V", "V", "m³"),
          symbol("M", "M", "kg"),
          symbol("M_0", "M0", "kg"),
          symbol("A", "A", "m²"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.open_numbers")}</p>
      <Equation
        tex={String.raw`M = M_0 + \rho A z + m, \qquad \Delta z = \frac{m}{\rho A}`}
        reads={p("model.shut")}
        symbols={[
          symbol("M", "M", "kg"),
          symbol("M_0", "M0", "kg"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol("z", "z", "m"),
          symbol("m", "m", "kg"),
          symbol(String.raw`\Delta z`, "dz", "m"),
        ]}
      />
      <p>{p("model.shut_numbers")}</p>
    </>
  );
}

/** What a difference between the troughs gives or takes. */
function EnergyEquation() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.energy_intro")}</p>
      <Equation
        tex={String.raw`E = E_R - \Delta m\,g\,h`}
        reads={p("model.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("E_R", "ER", "J"),
          symbol(String.raw`\Delta m`, "dm", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
        ]}
      />
      <p>{p("model.energy_numbers")}</p>
    </>
  );
}

export function BoatliftModel() {
  const { p } = useWords();
  return (
    <>
      <TroughEquations />
      <EnergyEquation />
      <p>{p("model.real")}</p>
      <Linked text={p("model.ship")} exhibit="ship" />
    </>
  );
}

export function BoatliftComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.even")}</p>
      <Equation
        tex={String.raw`P(t) = P_R - \Delta m\,g\,h\;\frac{\pi}{2T}\,\sin\frac{\pi t}{T}`}
        reads={p("computed.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("P_R", "PR", "W"),
          symbol(String.raw`\Delta m`, "dm", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
          symbol("T", "T", "s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BoatliftTrick({ start }: { start: BoatliftRequest | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.balance")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView
            without={figures({ ...start, rising_t: 0 }).rising}
            open={figures({ ...start, gates: "open" }).rising}
            shut={figures({ ...start, gates: "shut" }).rising}
          />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
    </>
  );
}
