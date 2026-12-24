/**
 * The text below the helicopter's play: `HelicopterModel`, `HelicopterComputed`, `HelicopterTrick`.
 *
 * Apart from `helicopter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `helicopter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LayoutsView, PushChart } from "./helicopter-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.helicopter.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.helicopter.${key}`), symbol };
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

export function HelicopterModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`Q = \frac{P}{\Omega}`}
        reads={p("model.torque")}
        symbols={[symbol("Q", "Q", "N·m"), symbol("P", "P", "W"), symbol(String.raw`\Omega`, "Omega", "rad/s")]}
      />
      <Equation
        tex={String.raw`P = \kappa\,\sqrt{\frac{T^3}{2\rho A}} + \frac{\sigma c}{8}\,\rho A u^3`}
        reads={p("model.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("T", "T", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol(String.raw`\kappa`, "kappa"),
          symbol(String.raw`\sigma`, "sigma"),
          symbol("c", "c"),
          symbol("u", "u", "m/s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`F = \frac{Q}{\ell}`}
        reads={p("model.hold")}
        symbols={[symbol("F", "F", "N"), symbol("Q", "Q", "N·m"), symbol(String.raw`\ell`, "l", "m")]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PushChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("model.arm")}</p>
      <p>{p("model.no_engine")}</p>
      <Linked text={p("model.blade")} exhibit="wing" />
    </>
  );
}

export function HelicopterComputed() {
  const { p, symbol } = useWords();
  const turning = [
    symbol(String.raw`\omega`, "omega", "rad/s"),
    symbol("Q", "Q", "N·m"),
    symbol("F", "F", "N"),
    symbol(String.raw`\ell`, "l", "m"),
    symbol("I", "I", "kg·m²"),
    symbol("b", "b", "1/s"),
  ];
  return (
    <>
      <Equation
        tex={String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = Q - F\,\ell - b\,I\,\omega`}
        reads={p("computed.turn")}
        symbols={turning}
      />
      <Equation
        tex={String.raw`\begin{aligned} \omega(t + \Delta t) &= \omega_\infty + \left(\omega(t) - \omega_\infty\right) e^{-b\,\Delta t} \\ \omega_\infty &= \frac{Q - F\,\ell}{b\,I} \end{aligned}`}
        reads={p("computed.step")}
        symbols={[
          ...turning,
          symbol(String.raw`\omega_\infty`, "omega_end", "rad/s"),
          symbol(String.raw`\Delta t`, "dt", "s"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HelicopterTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LayoutsView />
        <figcaption className="text-center text-caption text-muted">{p("ways.caption")}</figcaption>
      </figure>
      <p>{p("sweet.pair")}</p>
      <Linked text={p("sweet.chair")} exhibit="swivel" />
    </>
  );
}
