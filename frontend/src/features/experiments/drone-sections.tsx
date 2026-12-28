/**
 * The text below the play of four propellers, four motions: `DroneModel`, `DroneComputed`, `DroneTrick`.
 *
 * Apart from `drone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `drone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PatternView } from "./drone-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.drone.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.drone.${key}`), symbol };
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

export function DroneModel() {
  const { p, symbol } = useWords();
  const lever = symbol("h", "h", "m");
  const four = symbol(String.raw`F_1 \ldots F_4`, "F1", "N");
  const kf = symbol("K_f", "Kf", "N·s²");
  const km = symbol("K_m", "Km", "N·m·s²");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = K_f\,\Omega^2`}
        reads={p("model.thrust")}
        symbols={[symbol("F", "F", "N"), kf, symbol(String.raw`\Omega`, "Omega", "rad/s")]}
      />
      <p>{p("model.tilt_intro")}</p>
      <Equation
        tex={String.raw`M = h\,(F_2 + F_3 - F_1 - F_4)`}
        reads={p("model.tilt")}
        symbols={[symbol("M", "M", "N·m"), lever, four]}
      />
      <p>{p("model.turn_intro")}</p>
      <Equation
        tex={String.raw`N = \frac{K_m}{K_f}\,(F_1 + F_3 - F_2 - F_4)`}
        reads={p("model.turn")}
        symbols={[symbol("N", "N", "N·m"), km, kf, four]}
      />
      <p>{p("model.flight_intro")}</p>
      <Equation
        tex={String.raw`a = g\,\tan\theta`}
        reads={p("model.flight")}
        symbols={[symbol("a", "a", "m/s²"), symbol("g", "g", "m/s²"), symbol(String.raw`\theta`, "theta", "°")]}
      />
      <Linked text={p("model.link_helicopter")} exhibit="helicopter" />
    </>
  );
}

export function DroneComputed() {
  const { p, symbol } = useWords();
  const kp = symbol("K_P", "KP", "1/s²");
  const kd = symbol("K_D", "KD", "1/s");
  return (
    <>
      <p>{p("computed.mix_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F_i = \tfrac14 \Bigl( T &\pm \frac{M}{h} \pm \frac{R}{h} \\ &\pm \frac{K_f}{K_m}\,N \Bigr) \end{aligned}`}
        reads={p("computed.mix")}
        symbols={[
          symbol("F_i", "Fi", "N"),
          symbol("T", "T", "N"),
          symbol("M", "M", "N·m"),
          symbol("R", "R", "N·m"),
          symbol("N", "N", "N·m"),
          symbol("h", "h", "m"),
          symbol("K_f", "Kf", "N·s²"),
          symbol("K_m", "Km", "N·m·s²"),
        ]}
      />
      <p>{p("computed.control_intro")}</p>
      <Equation
        tex={String.raw`M = I\,\bigl(K_P\,(\theta_0 - \theta) - K_D\,\dot\theta\bigr)`}
        reads={p("computed.control")}
        symbols={[
          symbol("M", "M", "N·m"),
          symbol("I", "I", "kg·m²"),
          kp,
          symbol(String.raw`\theta_0`, "theta0", "rad"),
          symbol(String.raw`\theta`, "theta", "rad"),
          kd,
          symbol(String.raw`\dot\theta`, "rate", "rad/s"),
        ]}
      />
      <p>{p("computed.edge_intro")}</p>
      <Equation
        tex={String.raw`K_D > K_P\,\tau`}
        reads={p("computed.edge")}
        symbols={[kd, kp, symbol(String.raw`\tau`, "tau", "s")]}
      />
      <Linked text={p("computed.link_autopilot")} exhibit="autopilot" />
      <p>{p("computed.data")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DroneTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PatternView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.count")}</p>
      <p>{p("sweet.lost")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
