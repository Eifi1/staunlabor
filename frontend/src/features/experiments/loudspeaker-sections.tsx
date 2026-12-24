/**
 * The text below the singing coil's play: `LoudspeakerModel`, `LoudspeakerComputed`, `LoudspeakerTrick`.
 *
 * Apart from `loudspeaker-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `loudspeaker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./loudspeaker-views";
import type { Setup } from "./simulate/loudspeaker";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.loudspeaker.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.loudspeaker.${key}`), symbol };
}

const RE = String.raw`R_\mathrm{e}`;
const KS = String.raw`k_\mathrm{s}`;
const FC = String.raw`f_\mathrm{c}`;

/** The coil in the magnet, both ways round, and what it does to the cone. */
function CoilEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = B\,l\,i, \qquad u = B\,l\,v`}
        reads={p("model.both_ways")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("B", "B", "T"),
          symbol("l", "l", "m"),
          symbol("i", "i", "A"),
          symbol("u", "u", "V"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`i = \frac{U - B\,l\,v}{${RE}}`}
        reads={p("model.current")}
        symbols={[symbol("U", "U", "V"), symbol(RE, "Re", "Ω")]}
      />
      <Equation
        tex={String.raw`M\,\ddot x + R\,\dot x + k\,x = B\,l\,i`}
        reads={p("model.motion")}
        symbols={[symbol("x", "x", "m"), symbol("M", "M", "kg"), symbol("R", "R", "kg/s"), symbol("k", "k", "N/m")]}
      />
    </>
  );
}

/** The box's spring and the sound. */
function BoxEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} k = ${KS} + \frac{\rho\,c^2 S^2}{V} \\ ${FC} = \frac{1}{2\pi}\sqrt{\frac{k}{M}} \end{gathered}`}
        reads={p("model.box")}
        symbols={[
          symbol(KS, "ks", "N/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c", "c", "m/s"),
          symbol("S", "S", "m²"),
          symbol("V", "V", "m³"),
          symbol(FC, "fc", "Hz"),
        ]}
      />
      <p>{p("model.box_numbers")}</p>
      <Equation
        tex={String.raw`p = \frac{\rho\,S\,a}{2\pi\,r}`}
        reads={p("model.sound")}
        symbols={[symbol("p", "p", "Pa"), symbol("a", "a", "m/s²"), symbol("r", "r", "m")]}
      />
    </>
  );
}

export function LoudspeakerModel() {
  const { t, p } = useWords();
  const links = [
    ["resonance", "to_resonance"],
    ["bottles", "to_bottles"],
    ["coil", "to_coil"],
  ] as const;
  return (
    <>
      <CoilEquations />
      <BoxEquations />
      <p>{p("model.share")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function LoudspeakerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steady")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{p}{p_\infty} = \frac{n^2}{\sqrt{(1 - n^2)^2 + n^2/Q^2}} \\ n = \frac{f}{${FC}}, \quad Q = \frac{\sqrt{k\,M}}{R + (B\,l)^2/${RE}} \end{gathered}`}
        reads={p("computed.response")}
        symbols={[
          symbol(String.raw`p_\infty`, "p_inf", "Pa"),
          symbol("n", "n"),
          symbol("f", "f", "Hz"),
          symbol("Q", "Q"),
        ]}
      />
      <p>{p("computed.driver")}</p>
      <p>{p("computed.disagree")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LoudspeakerTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.octave")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.box")}</p>
      <p>{p("sweet.magnet")}</p>
      <p>{p("sweet.least")}</p>
      <p>{p("sweet.microphone")}</p>
    </>
  );
}
