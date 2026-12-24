/**
 * The text below the play on sweating in hot air: `WetbulbModel`, `WetbulbComputed`, `WetbulbTrick`.
 *
 * Apart from `wetbulb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `wetbulb-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/wetbulb";
import { TrickView } from "./wetbulb-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.wetbulb.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.wetbulb.${key}`), symbol };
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

/** What has to go, what can go, and how much sweat that is. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`Q = M + \frac{A\,(T - T_s)}{I}`}
        reads={p("model.need")}
        symbols={[
          symbol("Q", "Q", "W"),
          symbol("M", "M", "W"),
          symbol("A", "A", "m²"),
          symbol("T", "T", "°C"),
          symbol("T_s", "Ts", "°C"),
          symbol("I", "I", "m²·K/W"),
        ]}
      />
      <p>{p("model.need_numbers")}</p>
      <Equation
        tex={String.raw`E_{\max} = \frac{A\,(p_s - p)}{R}`}
        reads={p("model.most")}
        symbols={[
          symbol(String.raw`E_{\max}`, "Emax", "W"),
          symbol("p_s", "ps", "kPa"),
          symbol("p", "p", "kPa"),
          symbol("R", "R", "m²·kPa/W"),
        ]}
      />
      <p>{p("model.most_numbers")}</p>
      <Equation
        tex={String.raw`S = \frac{E}{L}`}
        reads={p("model.sweat")}
        symbols={[symbol("S", "S", "kg/s"), symbol("E", "E", "W"), symbol("L", "L", "J/kg")]}
      />
      <p>{p("model.sweat_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta T_b}{\Delta t} = \frac{Q - E}{m\,c}`}
        reads={p("model.warm")}
        symbols={[
          symbol(String.raw`\Delta T_b`, "dT", "K"),
          symbol(String.raw`\Delta t`, "dt", "s"),
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
        ]}
      />
      <p>{p("model.warm_numbers")}</p>
    </>
  );
}

export function WetbulbModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <BalanceEquations />
      <Equation
        tex={String.raw`r(p) = r\big(p_{\text{sat}}(T_w)\big) - \beta\,(T - T_w)`}
        reads={p("model.wet")}
        symbols={[
          symbol("r", "r", "g/kg"),
          symbol(String.raw`p_{\text{sat}}`, "psat", "kPa"),
          symbol("T_w", "Tw", "°C"),
          symbol(String.raw`\beta`, "beta", "g/(kg·K)"),
        ]}
      />
      <Linked text={p("model.wet_numbers")} exhibit="bird" />
      <p>{p("model.deadly")}</p>
      <p>{p("model.measured")}</p>
      <p>{p("model.measured_dry")}</p>
      <p>{p("model.official")}</p>
    </>
  );
}

export function WetbulbComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`E = \begin{cases} 0 & Q \le 0 \\ \min(Q,\ E_{\max},\ L\,S_{\max}) & Q > 0 \end{cases}`}
        reads={p("computed.least")}
        symbols={[
          symbol("E", "E", "W"),
          symbol("Q", "Q", "W"),
          symbol(String.raw`E_{\max}`, "Emax", "W"),
          symbol("L", "L", "J/kg"),
          symbol(String.raw`S_{\max}`, "Smax", "kg/s"),
        ]}
      />
      <Equation
        tex={String.raw`\varphi_{\max} = \frac{p_s - Q\,R/A}{p_{\text{sat}}(T)}`}
        reads={p("computed.limit")}
        symbols={[
          symbol(String.raw`\varphi_{\max}`, "phi"),
          symbol("p_s", "ps", "kPa"),
          symbol("R", "R", "m²·kPa/W"),
          symbol("A", "A", "m²"),
          symbol(String.raw`p_{\text{sat}}`, "psat", "kPa"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WetbulbTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <Linked text={p("sweet.chill")} exhibit="chill" />
    </>
  );
}
