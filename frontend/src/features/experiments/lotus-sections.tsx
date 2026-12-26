/**
 * The text below the play of the leaf that washes itself: `LotusModel`, `LotusComputed`, `LotusTrick`.
 *
 * Apart from `lotus-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lotus-views.tsx` the drawings.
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
    meaning: t(`experiments.lotus.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lotus.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LotusModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\cos\theta^* = \varphi\,(\cos\theta + 1) - 1`}
        reads={p("model.tops")}
        symbols={[
          symbol(String.raw`\theta^*`, "shown", "°"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\varphi`, "phi"),
        ]}
      />
      <Equation
        tex={String.raw`\cos\theta^* = r\,\cos\theta`}
        reads={p("model.soaked")}
        symbols={[
          symbol(String.raw`\theta^*`, "shown", "°"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("r", "r"),
        ]}
      />
      <p>{p("model.which")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F_K = k_F\,\gamma\,w\,\Delta \\ \Delta = \cos\theta_r - \cos\theta_a \end{gathered}`}
        reads={p("model.edge")}
        symbols={[
          symbol("F_K", "FK", "N"),
          symbol("k_F", "kF"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          symbol("w", "w", "m"),
          symbol(String.raw`\Delta`, "Delta"),
          symbol(String.raw`\theta_a`, "advancing", "°"),
          symbol(String.raw`\theta_r`, "receding", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\sin\alpha = \frac{F_K + F_S}{\varrho\,g\,V}`}
        reads={p("model.roll")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol("F_K", "FK", "N"),
          symbol("F_S", "FS", "N"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("V", "V", "m³"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_rainwindow")} exhibit="rainwindow" />
      <Linked text={p("model.to_waterstrider")} exhibit="waterstrider" />
    </>
  );
}

export function LotusComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\psi}{\mathrm{d}s} = \frac{2}{b} + \frac{\varrho\,g\,z}{\gamma} - \frac{\sin\psi}{x}`}
        reads={p("computed.shape")}
        symbols={[
          symbol(String.raw`\psi`, "psi", "rad"),
          symbol("s", "along", "m"),
          symbol("b", "b", "m"),
          symbol("z", "z", "m"),
          symbol("x", "x", "m"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta = \frac{a}{4}\,\varphi\,\ln\frac{\pi}{\varphi}`}
        reads={p("computed.spread")}
        symbols={[symbol(String.raw`\Delta`, "Delta"), symbol("a", "a"), symbol(String.raw`\varphi`, "phi")]}
      />
      <p>{p("computed.dirt")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LotusTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.flat")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tfrac{3}{2}\,\pi\,R\,\sigma\,\Delta\gamma < 2\,\pi\,R\,\gamma \\ \sigma < \frac{4\,\gamma}{3\,\Delta\gamma} = 0.88 \end{gathered}`}
        reads={p("sweet.grain")}
        symbols={[
          symbol("R", "R", "m"),
          symbol(String.raw`\sigma`, "sigma"),
          symbol(String.raw`\Delta\gamma`, "work", "N/m"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
        ]}
      />
      <p>{p("sweet.both")}</p>
      <p>{p("sweet.history")}</p>
    </>
  );
}
