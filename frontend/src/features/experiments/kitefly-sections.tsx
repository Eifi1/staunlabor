/**
 * The text below the kite's play: `KiteflyModel`, `KiteflyComputed`, `KiteflyTrick`.
 *
 * Apart from `kitefly-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `kitefly-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AngleChart } from "./kitefly-views";
import type { Setup } from "./simulate/kitefly";

/** The two bridles the trick compares, in degrees. */
const FLAT_DEG = 8;
const STEEP_DEG = 18;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.kitefly.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.kitefly.${key}`), symbol };
}

/** Lift and drag, and the balance with weight and line. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} L &= \tfrac{1}{2}\,\rho\,V^2 A\,C_L \\ D &= \tfrac{1}{2}\,\rho\,V^2 A\,C_D \end{aligned}`}
        reads={p("model.air")}
        symbols={[
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("V", "V", "m/s"),
          symbol("A", "A", "m²"),
          symbol("C_L", "CL"),
          symbol("C_D", "CD"),
        ]}
      />
      <p>{p("model.balance_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan\beta = \frac{L - W}{D} \\ T = \sqrt{(L - W)^2 + D^2} \end{gathered}`}
        reads={p("model.balance")}
        symbols={[
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("L", "L", "N"),
          symbol("W", "W", "N"),
          symbol("D", "D", "N"),
          symbol("T", "T", "N"),
        ]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

export function KiteflyModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <BalanceEquations />
      <Equation
        tex={String.raw`\begin{gathered} V_0 = \sqrt{\frac{2\,W}{\rho\,A\,C_L}} \\ \tan\beta_\infty = \frac{C_L}{C_D} \end{gathered}`}
        reads={p("model.ends")}
        symbols={[
          symbol("V_0", "V0", "m/s"),
          symbol(String.raw`\beta_\infty`, "betainf", "°"),
          symbol("W", "W", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol("C_L", "CL"),
          symbol("C_D", "CD"),
        ]}
      />
      <p>{p("model.felt_intro")}</p>
      <Equation
        tex={String.raw`\vec{V} = \vec{w} - \vec{v}`}
        reads={p("model.felt")}
        symbols={[
          symbol(String.raw`\vec{V}`, "Vvec", "m/s"),
          symbol(String.raw`\vec{w}`, "w", "m/s"),
          symbol(String.raw`\vec{v}`, "v", "m/s"),
        ]}
      />
      <p>{p("model.reel")}</p>
      <p>
        {p("model.to_wing")}{" "}
        <TextLink href={exhibitEntry("wing").path}>{t("experiments.exhibits.wing.title")}</TextLink>
      </p>
    </>
  );
}

export function KiteflyComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} C_L &= \frac{2\pi\,\alpha}{\sqrt{1 + (2/\Lambda)^2} + 2/\Lambda} \\ C_D &= 1.28\,\sin\alpha + \frac{C_L^2}{0.7\,\pi\,\Lambda} \end{aligned}`}
        reads={p("computed.plate")}
        symbols={[
          symbol("C_L", "CL"),
          symbol("C_D", "CD"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol(String.raw`\Lambda`, "Lambda"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,\frac{\mathrm{d}\vec{v}}{\mathrm{d}t} = \vec{L} + \vec{D} + \vec{W} + \vec{T} \\ T = k\,(r - s) + c\,(\dot{r} - \dot{s}) \end{gathered}`}
        reads={p("computed.motion")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol(String.raw`\vec{v}`, "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("r", "r", "m"),
          symbol("s", "s", "m"),
          symbol("k", "k", "N/m"),
          symbol("c", "c", "N·s/m"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KiteflyTrick({ start }: { start: Setup | null }) {
  const { t, p } = useWords();
  const kite = (key: string, tilt_deg: number, setup: Setup) => ({
    setup: { ...setup, tilt_deg },
    label: t(`experiments.kitefly.trick.${key}`, { deg: String(tilt_deg) }),
  });
  return (
    <>
      <p>{p("sweet.line")}</p>
      <p>{p("sweet.ratio")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <AngleChart name={p("view_trick")} kites={[kite("flat", FLAT_DEG, start), kite("steep", STEEP_DEG, start)]} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.bridle")}</p>
      <p>{p("sweet.hand")}</p>
    </>
  );
}
