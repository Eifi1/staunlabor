/**
 * The text below the play on the board that sticks to the feet: `OllieModel`, `OllieComputed`, `OllieTrick`. The page holds the state and the
 * play, `ollie-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./ollie-views";
import type { Ollie } from "./simulate/ollie";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ollie.${part}.${key}`);
}

/** The blow, and what it does to the speed upwards and to the turning. */
function StrikeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const blow = { tex: "P", meaning: s("P"), unit: "N·s" };
  const mass = { tex: "m", meaning: s("m"), unit: "kg" };
  const lever = { tex: "L", meaning: s("L"), unit: "m" };
  const inertia = { tex: "I", meaning: s("I"), unit: "kg·m²" };
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} u_1 = u_0 + \frac{P}{m} \\[4pt] \omega_1 = \omega_0 - \frac{L\,P}{I} \end{gathered}`}
        reads={m("shares")}
        symbols={[
          { tex: "u_0, u_1", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\omega_0, \omega_1`, meaning: s("omega"), unit: "rad/s" },
          blow,
          mass,
          lever,
          inertia,
        ]}
      />
      <Equation
        tex={String.raw`P = \frac{(1 + e)\,v}{\frac{1}{m} + \frac{L^2}{I}}`}
        reads={m("blow")}
        symbols={[
          blow,
          { tex: "e", meaning: s("e") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          mass,
          lever,
          inertia,
        ]}
      />
    </>
  );
}

export function OllieModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <StrikeEquations />
      <p>{m("numbers")}</p>
      <p>{m("foot")}</p>
      <Equation
        tex={String.raw`F = N\,(\mu\,\sin\theta - \cos\theta)`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("grip")}</p>
      <p>{m("rider")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function OllieComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const time = { tex: "t", meaning: s("t"), unit: "s" };
  return (
    <>
      <Equation
        tex={String.raw`\theta(t) = \theta_1 + \omega_1\,t - \frac{N\,s}{2\,I}\,t^2`}
        reads={c("tilt")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "rad" },
          { tex: String.raw`\omega_1`, meaning: s("omega1"), unit: "rad/s" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          time,
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} y(t) &= y_1 + u_1\,t - \tfrac{1}{2}\,g\,t^2 \\ &\quad + \frac{1}{m}\int_0^t (t - \tau)\,F(\tau)\,\mathrm{d}\tau \end{aligned}`}
        reads={c("height")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "y_1", meaning: s("y1"), unit: "m" },
          { tex: "u_1", meaning: s("u1"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          time,
        ]}
      />
      <p>{c("catch")}</p>
      <p>{c("left_out")}</p>
      <p>{c("study")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["sweetspot", "wheelie"];

export function OllieTrick({ ollie }: { ollie: Ollie | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("force")}</p>
      {ollie && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView ollie={ollie} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.ollie.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("glue")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
