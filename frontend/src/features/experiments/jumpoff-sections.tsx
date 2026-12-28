/**
 * The text below the play of the jump off a small world: `JumpoffModel`, `JumpoffComputed`, `JumpoffTrick`.
 *
 * Apart from `jumpoff-page.tsx` (the size limits): the page holds the state and the play, `jumpoff-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.jumpoff.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.jumpoff.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function JumpoffModel() {
  const { p, symbol } = useWords();
  const escape = symbol("v_e", "ve", "m/s");
  const density = symbol(String.raw`\rho`, "rho", "kg/m³");
  const newton = symbol("G", "G", "m³/(kg·s²)");
  return (
    <>
      <p>{p("model.speed_intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,h}`}
        reads={p("model.speed")}
        symbols={[symbol("v", "v", "m/s"), symbol("g", "g", "m/s²"), symbol("h", "h", "m")]}
      />
      <p>{p("model.escape_intro")}</p>
      <Equation
        tex={String.raw`v_e = R\,\sqrt{\frac{8\pi}{3}\,G\,\rho}`}
        reads={p("model.escape")}
        symbols={[escape, symbol("R", "R", "m"), newton, density]}
      />
      <p>{p("model.widest_intro")}</p>
      <Equation
        tex={String.raw`D = \frac{2\,v}{\sqrt{\frac{8\pi}{3}\,G\,\rho}}`}
        reads={p("model.widest")}
        symbols={[symbol("D", "D", "m"), symbol("v", "v", "m/s"), newton, density]}
      />
      <p>{p("model.worlds")}</p>
      <p>{p("model.philae")}</p>
      <p>{p("model.left_out")}</p>
      <p>{p("model.legs")}</p>
      <Linked text={p("model.to_orbit")} exhibit="orbit" />
      <Linked text={p("model.to_rubblepile")} exhibit="rubblepile" />
      <Linked text={p("model.to_moon")} exhibit="moon" />
    </>
  );
}

export function JumpoffComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\sin\psi = \frac{v}{v_e} \\ H = R\,\tan^2\psi\end{gathered}`}
        reads={p("computed.top")}
        symbols={[
          symbol(String.raw`\psi`, "psi"),
          symbol("v", "v", "m/s"),
          symbol("v_e", "ve", "m/s"),
          symbol("H", "H", "m"),
          symbol("R", "R", "m"),
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{2R}{v_e}\,\frac{\psi + \sin\psi\,\cos\psi}{\cos^3\psi}`}
        reads={p("computed.air")}
        symbols={[symbol("T", "T", "s"), symbol(String.raw`\psi`, "psi_rad", "rad")]}
      />
      <p>{p("computed.left_intro")}</p>
      <Equation
        tex={String.raw`v_\infty = \sqrt{v^2 - v_e^2}`}
        reads={p("computed.left")}
        symbols={[symbol(String.raw`v_\infty`, "vinf", "m/s")]}
      />
      <p>{p("computed.moment")}</p>
    </>
  );
}

export function JumpoffTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.size")}</p>
      <p>{p("sweet.bike")}</p>
    </>
  );
}
