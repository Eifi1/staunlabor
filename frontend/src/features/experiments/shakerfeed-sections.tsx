/**
 * The text below the play on the shaken track: `ShakerfeedModel`, `ShakerfeedComputed`, `ShakerfeedTrick`. The page holds the state and
 * the play, `shakerfeed-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DirectionChart } from "./shakerfeed-views";
import type { Setup } from "./simulate/shakerfeed";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.shakerfeed.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    press: { tex: "N", meaning: s("N"), unit: "N" },
    mass: { tex: "m", meaning: s("m"), unit: "kg" },
    gravity: { tex: "g", meaning: s("g"), unit: "m/s²" },
    slope: { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
    shake: { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
    swing: { tex: "r", meaning: s("r"), unit: "m" },
    omega: { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
    time: { tex: "t", meaning: s("t"), unit: "s" },
    friction: { tex: String.raw`\mu`, meaning: s("mu"), unit: "" },
  };
}

/** A sentence that leads to another exhibit, and its name. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How hard the part presses on the track, and when it takes off. */
function PressEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} N = m\,(&g\cos\alpha \\ &- \omega^2 r\,\sin\beta\,\sin\omega t) \end{aligned}`}
        reads={m("press")}
        symbols={[by.press, by.mass, by.gravity, by.slope, by.omega, by.swing, by.shake, by.time]}
      />
      <Equation
        tex={String.raw`\Gamma = \frac{\omega^2 r\,\sin\beta}{g\cos\alpha}`}
        reads={m("throw")}
        symbols={[
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "" },
          by.omega,
          by.swing,
          by.shake,
          by.gravity,
          by.slope,
        ]}
      />
    </>
  );
}

/** From which swing on the part slides forwards or back, and which comes first. */
function StartEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} r_+ &= \frac{g}{\omega^2}\,\frac{\mu\cos\alpha + \sin\alpha}{\cos\beta + \mu\sin\beta} \\[6pt] r_- &= \frac{g}{\omega^2}\,\frac{\mu\cos\alpha - \sin\alpha}{\cos\beta - \mu\sin\beta} \end{aligned}`}
        reads={m("starts")}
        symbols={[
          { tex: "r_+", meaning: s("rplus"), unit: "m" },
          { tex: "r_-", meaning: s("rminus"), unit: "m" },
          by.gravity,
          by.omega,
          by.friction,
          by.slope,
          by.shake,
        ]}
      />
      <Equation
        tex={String.raw`\tan\alpha < \mu^2\,\tan\beta`}
        reads={m("gentle")}
        symbols={[by.slope, by.friction, by.shake]}
      />
    </>
  );
}

export function ShakerfeedModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PressEquations />
      <p>{m("numbers")}</p>
      <StartEquations />
      <p>{m("limit")}</p>
      <p>{m("rate")}</p>
      <p>{m("trials")}</p>
      <Linked text={m("to_washboard")} exhibit="washboard" />
      <Linked text={m("to_spindryer")} exhibit="spindryer" />
    </>
  );
}

export function ShakerfeedComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{x} = {}&\omega^2 r\,\cos\beta\,\sin\omega t \\ &- g\sin\alpha - \frac{R}{m} \\[4pt] R = {}&\begin{cases} +\mu N & \dot{x} > 0 \\ -\mu N & \dot{x} < 0 \\ 0 & N = 0 \end{cases} \end{aligned}`}
        reads={c("system")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "N" },
          by.press,
          by.friction,
          by.mass,
          by.gravity,
          by.slope,
          by.omega,
          by.swing,
          by.shake,
          by.time,
        ]}
      />
      <p>{c("phases")}</p>
      <p>{c("steady")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ShakerfeedTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("along")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <DirectionChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("hops")}</p>
    </>
  );
}
