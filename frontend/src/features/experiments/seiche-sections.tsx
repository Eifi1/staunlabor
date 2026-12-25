/**
 * The text below the play of the lake that rocks: `SeicheModel`, `SeicheComputed`, `SeicheTrick`.
 *
 * Apart from `seiche-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `seiche-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TimesView } from "./seiche-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.seiche.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.seiche.${key}`), symbol };
}

/** The wave, there and back, and the swings with more nodes. */
function BeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{g\,h}`}
        reads={p("model.speed")}
        symbols={[symbol("c", "c", "m/s"), symbol("g", "g", "m/s²"), symbol("h", "h", "m")]}
      />
      <Equation
        tex={String.raw`T = \frac{2L}{c}`}
        reads={p("model.period")}
        symbols={[symbol("T", "T", "s"), symbol("L", "L", "m"), symbol("c", "c", "m/s")]}
      />
      <Equation
        tex={String.raw`T_n = \frac{T}{n}`}
        reads={p("model.nodes")}
        symbols={[symbol("T_n", "Tn", "s"), symbol("T", "T", "s"), symbol("n", "n")]}
      />
      <p>{p("model.across")}</p>
      <Equation
        tex={String.raw`T = 2\left(\frac{L_1}{c_1} + \frac{L_2}{c_2}\right)`}
        reads={p("model.basins")}
        symbols={[
          symbol("T", "T", "s"),
          symbol(String.raw`L_1,\, L_2`, "L1", "m"),
          symbol(String.raw`c_1,\, c_2`, "c1", "m/s"),
        ]}
      />
      <p>{p("model.bath")}</p>
    </>
  );
}

/** How far the wind tilts the water, and what that says and does not. */
function WindEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`S = \frac{\kappa\,U^2}{g\,h}\,L`}
        reads={p("model.tilt")}
        symbols={[
          symbol("S", "S", "m"),
          symbol(String.raw`\kappa`, "kappa"),
          symbol("U", "U", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.heights")}</p>
      <p>{p("model.erie")}</p>
    </>
  );
}

export function SeicheModel() {
  const { t, p } = useWords();
  const links = [
    ["fundy", "to_fundy"],
    ["tsunami", "to_tsunami"],
    ["resonance", "to_resonance"],
  ] as const;
  return (
    <>
      <BeatEquations />
      <WindEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SeicheComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial u}{\partial t} = -g\,\frac{\partial \eta}{\partial x} - \lambda u \\ \frac{\partial \eta}{\partial t} = -h\,\frac{\partial u}{\partial x} \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol(String.raw`\eta`, "eta", "m"),
          symbol("x", "x", "m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\lambda`, "lambda", "1/s"),
          symbol("g", "g", "m/s²"),
          symbol("h", "h", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \eta = -\sum_{n\,=\,1,3,5\dots} \frac{4S}{(n\pi)^2}\,\cos\frac{n\pi x}{L} \\ {} \cdot e^{-t/\tau}\left(\cos\omega_n t + \frac{\sin\omega_n t}{\omega_n \tau}\right) \\ \omega_n = \sqrt{\left(\frac{n\pi c}{L}\right)^2 - \frac{1}{\tau^2}} \end{gathered}`}
        reads={p("computed.solution")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "m"),
          symbol("n", "n"),
          symbol("S", "S", "m"),
          symbol("x", "x", "m"),
          symbol("L", "L", "m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol(String.raw`\omega_n`, "omega", "1/s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SeicheTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.yes")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TimesView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.both")}</p>
    </>
  );
}
