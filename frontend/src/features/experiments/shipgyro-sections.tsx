/**
 * The text below the yacht's play: `ShipgyroModel`, `ShipgyroComputed`, `ShipgyroTrick`.
 *
 * Apart from `shipgyro-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `shipgyro-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { ShipgyroRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./shipgyro-views";
import { figures } from "./simulate/shipgyro";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shipgyro.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.shipgyro.${key}`), symbol };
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

/** The wave's push on the hull. */
function WaveEquation() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tau_0 &= m\,g\,GM\,\beta \\ \beta &= \frac{\pi H}{\lambda}, \quad \lambda = \frac{g\,T^2}{2\pi} \end{aligned}`}
        reads={p("model.wave")}
        symbols={[
          symbol(String.raw`\tau_0`, "tau0", "N·m"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("GM", "GM", "m"),
          symbol(String.raw`\beta`, "beta", "rad"),
          symbol("H", "H", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("T", "T", "s"),
        ]}
      />
      <p>{p("model.wave_numbers")}</p>
    </>
  );
}

/** What the wheel can hold, from the spin it lays along the ship. */
function HoldEquation() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.hold_intro")}</p>
      <Equation
        tex={String.raw`K \sin\alpha_0 = \frac{\tau_0}{\omega}, \qquad \alpha_0 \le 60^\circ`}
        reads={p("model.hold")}
        symbols={[
          symbol("K", "K", "N·m·s"),
          symbol(String.raw`\alpha_0`, "alpha0", "rad"),
          symbol(String.raw`\tau_0`, "tau0", "N·m"),
          symbol(String.raw`\omega`, "omega", "1/s"),
        ]}
      />
      <p>{p("model.hold_numbers")}</p>
    </>
  );
}

export function ShipgyroModel() {
  const { p } = useWords();
  return (
    <>
      <WaveEquation />
      <HoldEquation />
      <p>{p("model.brake")}</p>
      <p>{p("model.energy")}</p>
      <p>{p("model.stops")}</p>
      <Linked text={p("model.ship")} exhibit="ship" />
      <Linked text={p("model.gyroscope")} exhibit="gyroscope" />
      <Linked text={p("model.damper")} exhibit="damper" />
    </>
  );
}

export function ShipgyroComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} I\ddot\varphi + B\dot\varphi + C\varphi &= \tau_0 \sin\omega t \\ &\quad - K\dot\alpha\cos\alpha \\ J\ddot\alpha + b\dot\alpha + c\sin\alpha &= K\dot\varphi\cos\alpha \end{aligned}`}
        reads={p("computed.pair")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("I", "I", "kg·m²"),
          symbol("B", "B", "N·m·s"),
          symbol("C", "C", "N·m"),
          symbol("K", "K", "N·m·s"),
          symbol("J", "J", "kg·m²"),
          symbol("b", "b", "N·m·s"),
          symbol("c", "c", "N·m"),
          symbol(String.raw`\tau_0`, "tau0", "N·m"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\varphi_0 = \frac{\tau_0}{\sqrt{(C - I\omega^2)^2 + (B\omega)^2}}`}
        reads={p("computed.locked")}
        symbols={[
          symbol(String.raw`\varphi_0`, "phi0", "rad"),
          symbol(String.raw`\tau_0`, "tau0", "N·m"),
          symbol("C", "C", "N·m"),
          symbol("I", "I", "kg·m²"),
          symbol("B", "B", "N·m·s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShipgyroTrick() {
  const { p } = useWords();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shipgyro as ShipgyroRequest | undefined;
  const tip = start ? figures(start).needed : null;
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.back")}</p>
      {tip !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView tip={tip} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.limit")}</p>
    </>
  );
}
