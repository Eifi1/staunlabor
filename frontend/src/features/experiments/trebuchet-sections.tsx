/**
 * The text below the trebuchet's play: `TrebuchetModel`, `TrebuchetComputed`, `TrebuchetTrick`.
 *
 * Apart from `trebuchet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `trebuchet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Setup } from "./simulate/trebuchet";
import { SlingChart } from "./trebuchet-views";

/** What the machine can give, how much of it the ball gets and how far that carries. */
function EnergyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.trebuchet.model.${key}`);
  const s = (key: string) => t(`experiments.trebuchet.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta U = (M L_2 - m_b L_{\mathrm{CM}})\,g\,(1 + \cos\theta_i)`}
        reads={m("invested")}
        symbols={[
          { tex: String.raw`\Delta U`, meaning: s("DU"), unit: "J" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "L_2", meaning: s("L2"), unit: "m" },
          { tex: "m_b", meaning: s("mb"), unit: "kg" },
          { tex: String.raw`L_{\mathrm{CM}}`, meaning: s("LCM"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\theta_i`, meaning: s("thetai"), unit: "°" },
        ]}
      />
      <p>{m("invested_numbers")}</p>
      <Equation
        tex={String.raw`\varepsilon = \frac{\tfrac12 m v^2 + m g h}{\Delta U}, \qquad R \approx \frac{2\,\varepsilon\,\Delta U}{m\,g}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\Delta U`, meaning: s("DU"), unit: "J" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("share_numbers")}</p>
    </>
  );
}

export function TrebuchetModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.trebuchet.model.${key}`);
  const s = (key: string) => t(`experiments.trebuchet.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <EnergyEquations />
      <Equation
        tex={String.raw`\varphi - \theta = \alpha`}
        reads={m("hook")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("hook_numbers")}</p>
      <p>{m("real")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function TrebuchetComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.trebuchet.computed.${key}`);
  const s = (key: string) => t(`experiments.trebuchet.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}}{\mathrm{d}t}\frac{\partial L}{\partial \dot q} = \frac{\partial L}{\partial q}, \qquad L = T - U, \qquad q = \theta,\ \psi,\ \varphi`}
        reads={c("lagrange")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "J" },
          { tex: "T", meaning: s("T"), unit: "J" },
          { tex: "U", meaning: s("U"), unit: "J" },
          { tex: "q", meaning: s("q"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
        ]}
      />
      <p>{c("trough")}</p>
      <Equation
        tex={String.raw`R = \frac{v^2}{2g}\left(\sin 2A + \sqrt{\sin^2 2A + \frac{8 g h}{v^2}\cos^2 A}\right) + x`}
        reads={c("range")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "A", meaning: s("A"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("air")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TrebuchetTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.trebuchet.sweet.${key}`);
  return (
    <>
      <p>{s("slow")}</p>
      <p>{s("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SlingChart start={start} />
          <figcaption className="text-center text-caption text-muted">{s("sling_caption")}</figcaption>
        </figure>
      )}
      <p>{s("light")}</p>
    </>
  );
}
