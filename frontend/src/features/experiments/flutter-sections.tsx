/**
 * The text below the bridge's play: `FlutterModel`, `FlutterComputed`, `FlutterTrick`.
 *
 * Apart from `flutter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `flutter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { FlutterRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./flutter-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.flutter.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.flutter.${key}`), symbol };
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

/** How the swings grow or die, and what the air adds to it. */
function DampingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\hat\alpha(t) = \hat\alpha_0\, e^{-(\zeta - \zeta_L)\,\omega t}`}
        reads={p("model.growth")}
        symbols={[
          symbol(String.raw`\hat\alpha`, "size", "rad"),
          symbol(String.raw`\hat\alpha_0`, "size0", "rad"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(String.raw`\zeta_L`, "zetaL"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.growth_numbers")}</p>
      <Equation
        tex={String.raw`\zeta_L = \frac{\rho B^4}{2I}\,A_2^*(v), \qquad v = \frac{U}{n\,B}`}
        reads={p("model.air")}
        symbols={[
          symbol(String.raw`\zeta_L`, "zetaL"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("B", "B", "m"),
          symbol("I", "I", "kg·m"),
          symbol("A_2^*", "A2"),
          symbol("v", "v"),
          symbol("U", "U", "m/s"),
          symbol("n", "n", "1/s"),
        ]}
      />
      <p>{p("model.curve")}</p>
    </>
  );
}

/** The critical wind, and the vortices that keep another time. */
function WindEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`U_c = v_c\,n\,B, \qquad n = \frac{1}{2\pi}\sqrt{\frac{\kappa}{I}}`}
        reads={p("model.critical")}
        symbols={[
          symbol("U_c", "Uc", "m/s"),
          symbol("v_c", "vc"),
          symbol("n", "n", "1/s"),
          symbol("B", "B", "m"),
          symbol(String.raw`\kappa`, "kappa", "N/rad"),
          symbol("I", "I", "kg·m"),
        ]}
      />
      <p>{p("model.critical_numbers")}</p>
      <p>{p("model.vortex_intro")}</p>
      <Equation
        tex={String.raw`f_s = \frac{S\,U}{D}`}
        reads={p("model.vortex")}
        symbols={[symbol("f_s", "fs", "1/s"), symbol("S", "S"), symbol("U", "U", "m/s"), symbol("D", "D", "m")]}
      />
      <p>{p("model.vortex_numbers")}</p>
    </>
  );
}

export function FlutterModel() {
  const { p } = useWords();
  return (
    <>
      <DampingEquations />
      <WindEquations />
      <Linked text={p("model.street")} exhibit="vortex" />
      <Linked text={p("model.footbridge")} exhibit="footbridge" />
    </>
  );
}

export function FlutterComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} I\,(\ddot\alpha &+ 2\zeta\omega\dot\alpha + \omega^2\alpha) \\ &= \rho B^4 \omega\,A_2^*\,\dot\alpha \end{aligned}`}
        reads={p("computed.motion")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("I", "I", "kg·m"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("B", "B", "m"),
          symbol("A_2^*", "A2"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.kept")}</p>
      <p>{p("computed.limits")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FlutterTrick() {
  const { p } = useWords();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flutter as FlutterRequest | undefined;
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.swirls")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.myth")}</p>
      <p>{p("sweet.cure")}</p>
      <p>{p("sweet.open")}</p>
    </>
  );
}
