/**
 * The text below the governor's play: `GovernorModel`, `GovernorComputed`, `GovernorTrick`.
 *
 * Apart from `governor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `governor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { RunsView } from "./governor-views";
import type { Setup } from "./simulate/governor";

/** Where the balls circle, what steam that lets in and what the steam does. */
function LoopEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.governor.model.${key}`);
  const s = (key: string) => t(`experiments.governor.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\cos\varphi = \frac{g}{l\,\omega^2}`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <p>{m("angle_numbers")}</p>
      <Equation
        tex={String.raw`u = \tfrac12 - k\,h, \qquad h = 2l\,(\cos\varphi_n - \cos\varphi)`}
        reads={m("valve")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\varphi_n`, meaning: s("phin"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\dot\omega = \frac{\omega_n}{S}\,(u - L)`}
        reads={m("engine")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\omega_n`, meaning: s("omegan"), unit: "rad/s" },
          { tex: "S", meaning: s("S"), unit: "s" },
          { tex: "u", meaning: s("u") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <p>{m("engine_numbers")}</p>
    </>
  );
}

/** The offset another load leaves, and how much of it calm asks for. */
function OffsetEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.governor.model.${key}`);
  const s = (key: string) => t(`experiments.governor.symbols.${key}`);
  return (
    <>
      <p>{m("offset_intro")}</p>
      <Equation
        tex={String.raw`\delta = \left|\frac{\mathrm{d}\omega}{\mathrm{d}L}\right| = \frac{\omega}{4\,l\,k\,\cos\varphi}`}
        reads={m("offset")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "L", meaning: s("L") },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("offset_numbers")}</p>
      <Equation
        tex={String.raw`c \cdot S \cdot \frac{\delta}{\omega_n} > 1`}
        reads={m("calm")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "1/s" },
          { tex: "S", meaning: s("S"), unit: "s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad/s" },
          { tex: String.raw`\omega_n`, meaning: s("omegan"), unit: "rad/s" },
        ]}
      />
      <p>{m("calm_numbers")}</p>
    </>
  );
}

export function GovernorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.governor.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LoopEquations />
      <OffsetEquations />
      <p>{m("history")}</p>
      <p>{m("today")}</p>
    </>
  );
}

export function GovernorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.governor.computed.${key}`);
  const s = (key: string) => t(`experiments.governor.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \ddot\varphi = \omega^2\sin\varphi\cos\varphi - \frac{g}{l}\sin\varphi - c\,\dot\varphi, \\[4pt] \dot\omega = \frac{\omega_n}{S}\,(u - L) \end{gathered}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "1/s" },
          { tex: String.raw`\omega_n`, meaning: s("omegan"), unit: "rad/s" },
          { tex: "S", meaning: s("S"), unit: "s" },
          { tex: "u", meaning: s("u") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <p>{c("small")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \lambda^3 + c\,\lambda^2 + p\,\lambda + q = 0, \\[4pt] p = \omega^2\sin^2\varphi, \\[4pt] q = \frac{4\,l\,k\,\omega_n}{S}\,\omega\,\sin^2\varphi\,\cos\varphi \end{gathered}`}
        reads={c("cubic")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" },
          { tex: "c", meaning: s("c"), unit: "1/s" },
          { tex: "p", meaning: s("p"), unit: "1/s²" },
          { tex: "q", meaning: s("q"), unit: "1/s³" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GovernorTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.governor.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("late")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RunsView start={start} />
          <figcaption className="text-center text-caption text-muted">{s("runs_caption")}</figcaption>
        </figure>
      )}
      <p>{s("price")}</p>
    </>
  );
}
