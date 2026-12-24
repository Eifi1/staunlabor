/**
 * The text below the bowed string's play: `BowedstringModel`, `BowedstringComputed`, `BowedstringTrick`.
 *
 * Apart from `bowedstring-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bowedstring-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bowedstring-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bowedstring.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.bowedstring.${key}`), symbol };
}

const VB = String.raw`v_\mathrm{b}`;
const VS = String.raw`v_\mathrm{s}`;
const VH = String.raw`v_\mathrm{h}`;
const DMU = String.raw`\Delta\mu`;

/** The ideal motion: the slip's speed, the way with the bow and the lens. */
function IdealEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`${VS} = ${VB}\left(\frac{1}{\beta} - 1\right)`}
        reads={p("model.slip")}
        symbols={[symbol(VS, "vs", "m/s"), symbol(VB, "vb", "m/s"), symbol(String.raw`\beta`, "beta")]}
      />
      <Equation
        tex={String.raw`A = \frac{${VB}\,(1 - \beta)}{f}, \qquad y_\mathrm{m} = \frac{${VB}}{8\,\beta\,f}`}
        reads={p("model.way")}
        symbols={[symbol("A", "A", "m"), symbol("f", "f", "Hz"), symbol(String.raw`y_\mathrm{m}`, "ym", "m")]}
      />
    </>
  );
}

/** Schelleng's two limits of the bow's force. */
function LimitEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.limits")}</p>
      <Equation
        tex={String.raw`F_{\max} = \frac{2\,Z\,${VB}}{\beta\,${DMU}}`}
        reads={p("model.most")}
        symbols={[symbol(String.raw`F_{\max}`, "Fmax", "N"), symbol("Z", "Z", "kg/s"), symbol(DMU, "dmu")]}
      />
      <Equation
        tex={String.raw`F_{\min} = \frac{Z^2\,${VB}}{2\,R\,\beta^2\,${DMU}}`}
        reads={p("model.least")}
        symbols={[symbol(String.raw`F_{\min}`, "Fmin", "N"), symbol("R", "R", "kg/s")]}
      />
      <p>{p("model.closer")}</p>
      <p>{p("model.measured")}</p>
    </>
  );
}

export function BowedstringModel() {
  const { t, p } = useWords();
  const links = [
    ["pluck", "to_pluck"],
    ["string", "to_string"],
  ] as const;
  return (
    <>
      <IdealEquations />
      <LimitEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function BowedstringComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.waves")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = ${VH} + \frac{F_\mathrm{R}}{2\,Z} \\ v = ${VB}\,: \quad |F_\mathrm{R}| \le 1.2\,F \\ v < ${VB}\,: \quad F_\mathrm{R} = \mu(${VB} - v)\,F \end{gathered}`}
        reads={p("computed.step")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(VH, "vh", "m/s"),
          symbol(String.raw`F_\mathrm{R}`, "FR", "N"),
          symbol("F", "F", "N"),
          symbol(String.raw`\mu`, "mu"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mu(s) = 0.35 + 0.45\,e^{-s/s_1} + 0.40\,e^{-s/s_2} \\ s_1 = 0.1\ \text{m/s}, \quad s_2 = 0.01\ \text{m/s} \end{gathered}`}
        reads={p("computed.friction")}
        symbols={[symbol("s", "s", "m/s"), symbol("s_1,\\ s_2", "s12", "m/s")]}
      />
      <p>{p("computed.run")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BowedstringTrick({ place }: { place: number | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.clock")}</p>
      {place !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView place={place} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.energy")}</p>
      <p>{p("sweet.force")}</p>
      <p>{p("sweet.bridge")}</p>
    </>
  );
}
