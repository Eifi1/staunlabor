/**
 * The text below the play on Faraday's waves: `FaradaywavesModel`, `FaradaywavesComputed`, `FaradaywavesTrick`. The page holds the state and
 * the play, `faradaywaves-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./faradaywaves-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.faradaywaves.${part}.${key}`);
}

/** The ripple as an oscillator whose spring changes with the shaking, and its own swing. */
function OscillatorEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \ddot\zeta &+ 2\sigma\,\dot\zeta + \bigl[\omega_0^2 \\ &+ a\,k\tanh(kh)\cos\Omega t\bigr]\,\zeta = 0 \end{aligned}`}
        reads={m("oscillator")}
        symbols={[
          { tex: String.raw`\zeta`, meaning: s("zeta"), unit: "m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \omega_0^2 = \Bigl(g\,k + \frac{T}{\rho}\,k^3\Bigr)\tanh(kh) \\[4pt] \omega_0 = \frac{\Omega}{2} \end{gathered}`}
        reads={m("own")}
        symbols={[
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "T", meaning: s("T"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
        ]}
      />
    </>
  );
}

export function FaradaywavesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <OscillatorEquations />
      <p>{m("lengths")}</p>
      <Equation
        tex={String.raw`a_c = \frac{4\,\sigma\,\omega_0}{k\tanh(kh)}`}
        reads={m("threshold")}
        symbols={[
          { tex: "a_c", meaning: s("ac"), unit: "m/s²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("friction")}</p>
      <p>{m("patterns")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function FaradaywavesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sigma = \tfrac{1}{2}\,\omega_0\,(X_1 + X_2 + X_3) \\[4pt] \begin{aligned} X_1 &= \frac{\sqrt{\varepsilon/2}}{\sinh kh\,\cosh kh} \\ X_2 &= \varepsilon\,(3 + c^2) \\ X_3 &= \frac{\varepsilon^{3/2}}{2\sqrt{2}}\Bigl(5c + 2c^3 - \frac{15}{c}\Bigr) \end{aligned} \\[4pt] \varepsilon = \frac{\nu\,k^2}{\omega_0} \qquad c = \coth kh \end{gathered}`}
        reads={c("damping")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "X_1", meaning: s("X1") },
          { tex: "X_2", meaning: s("X2") },
          { tex: "X_3", meaning: s("X3") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <Equation
        tex={String.raw`r = \sigma\Bigl(\frac{a}{a_c} - 1\Bigr)`}
        reads={c("growth")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "1/s" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1/s" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "a_c", meaning: s("ac"), unit: "m/s²" },
        ]}
      />
      <p>{c("tested")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["pumping", "chladni", "kapitza"];

export function FaradaywavesTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("full")}</p>
      <p>{w("start")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
