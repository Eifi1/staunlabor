/**
 * The text below the play of the parachute jump: `ParachuteModel`, `ParachuteComputed`, `ParachuteTrick`.
 *
 * Apart from `parachute-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `parachute-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./parachute-views";
import type { Jump } from "./simulate/parachute";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.parachute.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.parachute.${key}`), symbol };
}

const CB = String.raw`C_1`;
const CC = String.raw`C_2`;
const VE = String.raw`v_\mathrm{e}`;
const RHO = String.raw`\rho`;

/** The fall, the steady speed and what the body adds near the speed of sound. */
function FallEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,\frac{\mathrm d v}{\mathrm d t} = m g - F \\ F = \tfrac12\,\rho\,v^2\,C A \end{gathered}`}
        reads={p("model.fall")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol("F", "F", "N"),
          symbol(RHO, "rho", "kg/m³"),
          symbol("C", "C"),
          symbol("A", "A", "m²"),
        ]}
      />
      <Equation
        tex={String.raw`F = m g \ \Rightarrow\ ${VE} = \sqrt{\frac{2\,m g}{\rho\,C A}}`}
        reads={p("model.steady")}
        symbols={[symbol(VE, "ve", "m/s")]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`${CB} = \begin{cases} 0.60, \quad M \le 0.6 \\ 0.60 + 0.55\,(M - 0.6)^2, \\ \qquad M \le 1.1 \\ 0.74 - 0.32\,(M - 1.1), \\ \qquad M \le 1.25 \end{cases}`}
        reads={p("model.mach")}
        symbols={[symbol(CB, "C1"), symbol("M", "Mach")]}
      />
    </>
  );
}

/** The canopy as it opens, and the air's density with the height. */
function CanopyEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.canopy")}</p>
      <Equation
        tex={String.raw`\begin{gathered} C A = ${CB} A_1 + ${CC}\,\frac{\pi d^2}{4}\left(\frac{t'}{T}\right)^{2} \\ 0 \le t' \le T \end{gathered}`}
        reads={p("model.opening")}
        symbols={[
          symbol("A_1", "A1", "m²"),
          symbol(CC, "C2"),
          symbol("d", "d", "m"),
          symbol("t'", "tp", "s"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`\rho = \frac{p}{R\,\Theta}, \qquad \frac{\mathrm d p}{\mathrm d z} = -\rho\,g`}
        reads={p("model.air")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("R", "R", "J/(kg K)"),
          symbol(String.raw`\Theta`, "Theta", "K"),
          symbol("z", "z", "m"),
        ]}
      />
    </>
  );
}

export function ParachuteModel() {
  const { t, p } = useWords();
  return (
    <>
      <FallEquations />
      <CanopyEquations />
      <p>
        {p("model.to_raindrop")}{" "}
        <TextLink href={exhibitEntry("raindrop").path}>{t("experiments.exhibits.raindrop.title")}</TextLink>
      </p>
      <p>
        {p("model.to_meteor")}{" "}
        <TextLink href={exhibitEntry("meteor").path}>{t("experiments.exhibits.meteor.title")}</TextLink>
      </p>
    </>
  );
}

export function ParachuteComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm d z}{\mathrm d t} &= -v \\ \frac{\mathrm d v}{\mathrm d t} &= g\left(1 - \frac{F}{m g}\right) \end{aligned}`}
        reads={p("computed.system")}
        symbols={[
          symbol("z", "z", "m"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("g", "g", "m/s²"),
          symbol("F", "F", "N"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("computed.jumps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ParachuteTrick({ jump }: { jump: Jump | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.balance")}</p>
      <p>{p("sweet.twice")}</p>
      {jump && (
        <figure className="mx-auto w-full max-w-2xl space-y-1">
          <TrickView jump={jump} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.opening")}</p>
      <p>{p("sweet.thin")}</p>
    </>
  );
}
