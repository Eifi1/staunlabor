/**
 * The text below the play of the river that winds: `MeanderModel`, `MeanderComputed`, `MeanderTrick`.
 *
 * Apart from `meander-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `meander-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GrowthChart } from "./meander-views";
import type { Setup } from "./simulate/meander";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.meander.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.meander.${key}`), symbol };
}

/** The bank's rate from the bends, and how far a bend is felt. */
function RateEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.water")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = k\,W\,\left(-C + 2.5\,\overline{C}\right) \\ \overline{C}(s) = \frac{1}{\ell} \int_0^\infty C(s - \xi)\,e^{-\xi/\ell}\,\mathrm{d}\xi \end{gathered}`}
        reads={p("model.rate")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("k", "k", "m/s"),
          symbol("W", "W", "m"),
          symbol("C", "C", "1/m"),
          symbol(String.raw`\overline{C}`, "Cbar", "1/m"),
          symbol("s", "s", "m"),
          symbol(String.raw`\xi`, "xi", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\ell = \frac{D}{2\,C_\mathrm{f}}`}
        reads={p("model.memory")}
        symbols={[symbol(String.raw`\ell`, "ell", "m"), symbol("D", "D", "m"), symbol(String.raw`C_\mathrm{f}`, "Cf")]}
      />
    </>
  );
}

/** Which bends grow, and which grow fastest. */
function GrowthEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \sigma = k\,W\,q^2 \left(\frac{2.5}{1 + q^2 \ell^2} - 1\right) \\ q = \frac{2\pi}{\lambda} \end{gathered}`}
        reads={p("model.growth")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "1/s"),
          symbol("q", "q", "1/m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("k", "k", "m/s"),
          symbol("W", "W", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \lambda_\mathrm{max} = \frac{2\pi\,\ell}{\sqrt{\sqrt{2.5} - 1}} \approx 8.24\,\ell \\ \lambda_0 = \frac{2\pi\,\ell}{\sqrt{1.5}} \approx 5.13\,\ell \end{gathered}`}
        reads={p("model.fastest")}
        symbols={[
          symbol(String.raw`\lambda_\mathrm{max}`, "lmax", "m"),
          symbol(String.raw`\lambda_0`, "l0", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <p>{p("model.widths")}</p>
      <Equation
        tex={String.raw`S = \frac{L}{L_\mathrm{valley}}`}
        reads={p("model.sinuosity")}
        symbols={[symbol("S", "S"), symbol("L", "L", "m"), symbol(String.raw`L_\mathrm{valley}`, "Lv", "m")]}
      />
      <p>{p("model.oxbow")}</p>
    </>
  );
}

export function MeanderModel() {
  const { t, p } = useWords();
  const links = [
    ["teacup", "to_teacup"],
    ["washboard", "to_washboard"],
  ] as const;
  return (
    <>
      <RateEquations />
      <GrowthEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function MeanderComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.points")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \overline{C}_i = e^{-d_i/\ell}\,\overline{C}_{i-1} \\ {} + \left(1 - e^{-d_i/\ell}\right) \frac{C_i + C_{i-1}}{2} \end{gathered}`}
        reads={p("computed.chain")}
        symbols={[
          symbol(String.raw`\overline{C}_i`, "Cbari", "1/m"),
          symbol("C_i", "Ci", "1/m"),
          symbol("d_i", "di", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <Equation
        tex={String.raw`x_i' = x_i + S^{-2/3}\,v_i\,n_i\,\Delta t`}
        reads={p("computed.step")}
        symbols={[
          symbol("x_i", "xi_point", "m"),
          symbol("n_i", "ni"),
          symbol("v_i", "vi", "m/s"),
          symbol("S", "S"),
          symbol(String.raw`\Delta t`, "dt", "s"),
        ]}
      />
      <p>{p("computed.neck")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MeanderTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.push")}</p>
      <p>{p("sweet.memory")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GrowthChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.never")}</p>
    </>
  );
}
