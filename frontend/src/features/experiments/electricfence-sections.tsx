/**
 * The text below the electric fence's play: `ElectricfenceModel`, `ElectricfenceComputed`, `ElectricfenceTrick`.
 *
 * Apart from `electricfence-page.tsx` (the size limits): the page holds the state and the play, `electricfence-views.tsx`
 * the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useChartHue } from "@/shared/state/palette-store";
import { CurrentChart, LineKey } from "./electricfence-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Fence } from "./simulate/electricfence";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.electricfence.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.electricfence.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function ElectricfenceModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E = \tfrac12\,C\,U_0^2 \ \Rightarrow\ C = \frac{2E}{U_0^2}`}
        reads={p("model.capacitor")}
        symbols={[symbol("E", "E", "J"), symbol("C", "C", "F"), symbol("U_0", "U0", "V")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} I(t) &= \frac{U_0}{R_i + R}\;e^{-t/\tau} \\ \tau &= (R_i + R)\,C \end{aligned}`}
        reads={p("model.current")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("t", "t", "s"),
          symbol("U_0", "U0", "V"),
          symbol("R_i", "Ri", "Ω"),
          symbol("R", "R", "Ω"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <Equation
        tex={String.raw`Q = \int_0^\infty I\,dt = C\,U_0 = \frac{2E}{U_0}`}
        reads={p("model.charge")}
        symbols={[
          symbol("Q", "Q", "C"),
          symbol("I", "I", "A"),
          symbol("C", "C", "F"),
          symbol("U_0", "U0", "V"),
          symbol("E", "E", "J"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} E_R &= E\,\frac{R}{R_i + R} \\ T_{95} &= \tfrac12\,\tau\,\ln 20 \end{aligned}`}
        reads={p("model.body")}
        symbols={[
          symbol("E_R", "ER", "J"),
          symbol("E", "E", "J"),
          symbol("R", "R", "Ω"),
          symbol("R_i", "Ri", "Ω"),
          symbol("T_{95}", "T95", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("model.rules")}</p>
      <p>{p("model.limits")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function ElectricfenceComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} Q_F(t) = \max\big(&\min(Q_W + k\,t,\ Q_P), \\ &I_L\,t\big) \end{aligned}`}
        reads={p("computed.line")}
        symbols={[
          symbol("Q_F", "QF", "mC"),
          symbol("Q_W", "QW", "mC"),
          symbol("k", "k", "mC/ms"),
          symbol("t", "t", "ms"),
          symbol("Q_P", "QP", "mC"),
          symbol("I_L", "IL", "A"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} (1 + c + c\,x)\,e^{-x} &= c \\ x = \frac{t}{\tau}, \quad c &= \frac{k\,\tau}{Q_W} \end{aligned}`}
        reads={p("computed.nearest")}
        symbols={[
          symbol("x", "x"),
          symbol("c", "cc"),
          symbol("t", "t", "ms"),
          symbol(String.raw`\tau`, "tau", "ms"),
          symbol("k", "k", "mC/ms"),
          symbol("Q_W", "QW", "mC"),
        ]}
      />
      <p>{p("computed.joined")}</p>
    </>
  );
}

/** The trick's two fences: the same energy into the same body, the second at twice the volts. */
const TWO: readonly Fence[] = [
  { voltage_kv: 5, energy_j: 3, body_ohm: 500 },
  { voltage_kv: 10, energy_j: 3, body_ohm: 500 },
];

export function ElectricfenceTrick() {
  const { p } = useWords();
  const hue = useChartHue();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.time")}</p>
      <p>{p("sweet.volts")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <CurrentChart fences={TWO} label={p("view_trick")} />
        <figcaption className="space-y-1 text-center text-caption text-muted">
          <LineKey
            names={[
              { name: p("trick.low"), colour: hue(0) },
              { name: p("trick.high"), colour: hue(1), dashed: true },
            ]}
          />
          <span className="block">{p("trick.caption")}</span>
        </figcaption>
      </figure>
      <p>{p("sweet.harm")}</p>
      <Linked text={p("sweet.feel")} exhibit="feel" />
      <Linked text={p("sweet.defib")} exhibit="defib" />
      <Linked text={p("sweet.rcd")} exhibit="rcd" />
    </>
  );
}
