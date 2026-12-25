/**
 * The text below the megaphone play: `MegaphoneModel`, `MegaphoneComputed`, `MegaphoneTrick`. The page holds the state and the
 * play, `megaphone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShapesChart } from "./megaphone-views";
import type { Funnel } from "./simulate/megaphone";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.megaphone.${part}.${key}`);
};

/** What the bare mouth throws back, and what a funnel gains at most. */
function LoadEquations() {
  const [m, s] = [useWords("model"), useWords("symbols")];
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \tau \approx 2\,(k a)^2 \\[4pt] k = \frac{2\pi}{\lambda} = \frac{2\pi f}{c} \end{gathered}`}
        reads={m("bare")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("funnel")}</p>
    </>
  );
}

/** The beam of the wide opening. */
function BeamEquation() {
  const [m, s] = [useWords("model"), useWords("symbols")];
  return (
    <Equation
      tex={String.raw`\begin{gathered} D(\alpha) = \frac{2 J_1(x)}{x} \\[4pt] x = k b \sin\alpha \end{gathered}`}
      reads={m("beam")}
      symbols={[
        { tex: "D", meaning: s("D") },
        { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        { tex: "J_1", meaning: s("J") },
        { tex: "k", meaning: s("k"), unit: "1/m" },
        { tex: "b", meaning: s("b"), unit: "m" },
      ]}
    />
  );
}

/** The flared funnel and the pitch it stops at. */
function FlareEquation() {
  const [m, s] = [useWords("model"), useWords("symbols")];
  return (
    <Equation
      tex={String.raw`\begin{gathered} S(x) = S_0\, e^{m x} \\[4pt] f_c = \frac{m c}{4\pi} \end{gathered}`}
      reads={m("flare")}
      symbols={[
        { tex: "S", meaning: s("S"), unit: "m²" },
        { tex: "S_0", meaning: s("S0"), unit: "m²" },
        { tex: "x", meaning: s("x"), unit: "m" },
        { tex: "m", meaning: s("m"), unit: "1/m" },
        { tex: "f_c", meaning: s("fc"), unit: "Hz" },
        { tex: "c", meaning: s("c"), unit: "m/s" },
      ]}
    />
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["loudspeaker", "to_loudspeaker"],
    ["soundbeam", "to_soundbeam"],
    ["whisper", "to_whisper"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function MegaphoneModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LoadEquations />
      <BeamEquation />
      <p>{m("both")}</p>
      <FlareEquation />
      <p>{m("shapes")}</p>
      <p>{m("voice")}</p>
      <p>{m("history")}</p>
      <Neighbours />
    </>
  );
}

export function MegaphoneComputed() {
  const [c, s] = [useWords("computed"), useWords("symbols")];
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q'' + \beta^2 Q = 0, \quad Q = r\,p \\[4pt] \beta^2 = k^2 - \tfrac{m^2}{4} \end{gathered}`}
        reads={c("webster")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "Pa m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "m", meaning: s("m"), unit: "1/m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} R = 1 - \frac{J_1(2kb)}{kb} \\[4pt] X = \frac{H_1(2kb)}{kb} \\[4pt] \tau = \frac{4R}{(1 + R)^2 + X^2} \end{gathered}`}
        reads={c("piston")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "X", meaning: s("X") },
          { tex: "J_1", meaning: s("J") },
          { tex: "H_1", meaning: s("H") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MegaphoneTrick({ start }: { start: Funnel | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShapesChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("rule")}</p>
      <p>{w("reverse")}</p>
    </>
  );
}
