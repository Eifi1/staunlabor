/**
 * The text below the geese's play: `VformationModel`, `VformationComputed`, `VformationTrick`.
 *
 * Apart from `vformation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `vformation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Flock } from "./simulate/vformation";
import { AirView, ShareChart } from "./vformation-views";

const FAR = String.raw`w_\infty`;
const FRONT = "S_1";
const REAR = "S_2";

function useWords() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vformation.${key}`);
  const symbol = (tex: string, key: string, unit?: string) => ({ tex, meaning: p(`symbols.${key}`), unit });
  return { t, p, symbol };
}

/** The wing and the air far behind it. */
function AirEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Gamma(y) &= \Gamma_0\sqrt{1 - \left(\frac{2y}{b}\right)^2} \\ w_0 &= \frac{\Gamma_0}{2b} \end{aligned}`}
        reads={p("model.wing")}
        symbols={[
          symbol(String.raw`\Gamma`, "Gamma", "m²/s"),
          symbol(String.raw`\Gamma_0`, "Gamma0", "m²/s"),
          symbol("y", "y", "m"),
          symbol("b", "b", "m"),
          symbol("w_0", "w0", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{${FAR}(u)}{2\,w_0} = \begin{cases} -1 & u < 1 \\ \dfrac{u}{\sqrt{u^2 - 1}} - 1 & u > 1 \end{cases}`}
        reads={p("model.air")}
        symbols={[symbol(FAR, "wfar", "m/s"), symbol("u", "u"), symbol("w_0", "w0", "m/s")]}
      />
    </>
  );
}

/** What the air spares the second goose, and what two spare together. */
function SavingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.tilt")}</p>
      <Equation
        tex={String.raw`S = \frac{2}{\pi}\int_{-1}^{1}\sqrt{1 - t^2}\;\frac{w(t + d)}{w_0}\,\mathrm{d}t`}
        reads={p("model.saving")}
        symbols={[
          symbol("S", "S"),
          symbol("t", "t"),
          symbol("d", "d"),
          symbol("w", "w", "m/s"),
          symbol("w_0", "w0", "m/s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`${FRONT}(x, d) + ${REAR}(x, d) = S_\infty(d)`}
        reads={p("model.munk")}
        symbols={[
          symbol(FRONT, "Sfront"),
          symbol(REAR, "Srear"),
          symbol(String.raw`S_\infty`, "Sfar"),
          symbol("x", "x"),
          symbol("d", "d"),
        ]}
      />
      <p>{p("model.nature")}</p>
    </>
  );
}

export function VformationModel() {
  const { t, p } = useWords();
  const links = [
    ["wing", "to_wing"],
    ["flock", "to_flock"],
    ["penguins", "to_penguins"],
  ] as const;
  return (
    <>
      <AirEquations />
      <SavingEquations />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function VformationComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w(x, u) &= ${FAR}(u) \\ &\quad + \frac{w_0}{\pi}\int_0^\pi \frac{v\,\cos\theta\ \mathrm{d}\theta}{x\left(\sqrt{x^2 + v^2} + x\right)} \\ v &= u - \cos\theta \end{aligned}`}
        reads={p("computed.near")}
        symbols={[
          symbol("w", "w", "m/s"),
          symbol(FAR, "wfar", "m/s"),
          symbol("x", "x"),
          symbol("u", "u"),
          symbol("v", "v"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <p>{p("computed.sums")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function VformationTrick({ flock }: { flock: Flock | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.air")}</p>
      {flock && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AirView flock={flock} />
          <figcaption className="text-center text-caption text-muted">{p("air.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.share")}</p>
      {flock && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart flock={flock} />
          <figcaption className="text-center text-caption text-muted">{p("share.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
