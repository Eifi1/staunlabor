/**
 * The text below the play on the hair-raising ball: `HairraiserModel`, `HairraiserComputed`, `HairraiserTrick`. The page holds the state and
 * the play, `hairraiser-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { InsideView } from "./hairraiser-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hairraiser.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    current: { tex: "I", meaning: s("I"), unit: "A" },
    voltage: { tex: "U", meaning: s("U"), unit: "V" },
    charge: { tex: "Q", meaning: s("Q"), unit: "C" },
    capacity: { tex: "C", meaning: s("C"), unit: "F" },
    epsilon: { tex: String.raw`\varepsilon_0`, meaning: s("eps"), unit: "F/m" },
    radius: { tex: "r", meaning: s("r"), unit: "m" },
    leak: { tex: "R", meaning: s("R"), unit: "Ω" },
    speed: { tex: "v", meaning: s("v"), unit: "m/s" },
    time: { tex: "t", meaning: s("t"), unit: "s" },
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

/** What the belt brings, what the ball makes of it, and where it ends. */
function BallEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`I = \sigma\,w\,v`}
        reads={m("belt")}
        symbols={[
          by.current,
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "C/m²" },
          { tex: "w", meaning: s("w"), unit: "m" },
          by.speed,
        ]}
      />
      <Equation
        tex={String.raw`U = \frac{Q}{C}, \qquad C = 4\pi\varepsilon_0\,r`}
        reads={m("ball")}
        symbols={[by.voltage, by.charge, by.capacity, by.epsilon, by.radius]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`C\,\frac{\mathrm{d}U}{\mathrm{d}t} = I - \frac{U}{R}`}
        reads={m("leak")}
        symbols={[by.capacity, by.voltage, by.time, by.current, by.leak]}
      />
      <Equation
        tex={String.raw`U_{\max} = r\,E_{\max}`}
        reads={m("spark")}
        symbols={[
          { tex: String.raw`U_{\max}`, meaning: s("Umax"), unit: "V" },
          by.radius,
          { tex: String.raw`E_{\max}`, meaning: s("Emax"), unit: "V/m" },
        ]}
      />
    </>
  );
}

/** Where the energy comes from, and what lifts a hair. */
function HairEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`P = I\,U = F\,v`}
        reads={m("motor")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          by.current,
          by.voltage,
          { tex: "F", meaning: s("F"), unit: "N" },
          by.speed,
        ]}
      />
      <p>{m("hair_intro")}</p>
      <Equation
        tex={String.raw`\frac{\varepsilon_0}{2\,n}\left(\frac{U}{r}\right)^{2} > m\,g`}
        reads={m("hair")}
        symbols={[
          by.epsilon,
          { tex: "n", meaning: s("n"), unit: "1/m²" },
          by.voltage,
          by.radius,
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

export function HairraiserModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <BallEquations />
      <HairEquations />
      <p>{m("head")}</p>
      <Linked text={m("to_kelvin")} exhibit="kelvin" />
      <Linked text={m("to_doorhandle")} exhibit="doorhandle" />
    </>
  );
}

export function HairraiserComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} U(t) = R\,I + (U_0 - R\,I)\,e^{-t/\tau} \\[4pt] \tau = R\,C \end{gathered}`}
        reads={c("climb")}
        symbols={[
          by.voltage,
          { tex: "U_0", meaning: s("U0"), unit: "V" },
          by.leak,
          by.current,
          by.time,
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          by.capacity,
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HairraiserTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <InsideView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("motor")}</p>
    </>
  );
}
