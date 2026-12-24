/**
 * The text below the play of the picture one can look round: `HologramModel`, `HologramComputed`,
 * `HologramTrick`.
 *
 * Apart from `hologram-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `hologram-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./hologram-views";
import type { Setup } from "./simulate/hologram";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hologram.${part}.${key}`);
}

function ToExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>;
}

export function HologramModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>
        {m("intro")} {m("slits")} <ToExhibit exhibit="slits" />
      </p>
      <Equation
        tex={String.raw`I = |R + O|^2 = R^2 + O^2 + 2RO\cos(\varphi_R - \varphi_O)`}
        reads={m("bright")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "R", meaning: s("R") },
          { tex: "O", meaning: s("O") },
          { tex: String.raw`\varphi_R, \varphi_O`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{|\sin\theta_R - \sin\theta_O|}{\lambda}`}
        reads={m("stripes")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "1/mm" },
          { tex: String.raw`\theta_R`, meaning: s("thetaR"), unit: "°" },
          { tex: String.raw`\theta_O`, meaning: s("thetaO"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "mm" },
        ]}
      />
      <p>
        {m("numbers")} {m("rings")} <ToExhibit exhibit="rings" />
      </p>
      <p>{m("replay")}</p>
      <Equation
        tex={String.raw`\sin\theta_Z = 2\sin\theta_R - \sin\theta_O`}
        reads={m("twin")}
        symbols={[
          { tex: String.raw`\theta_Z`, meaning: s("thetaZ"), unit: "°" },
          { tex: String.raw`\theta_R`, meaning: s("thetaR"), unit: "°" },
          { tex: String.raw`\theta_O`, meaning: s("thetaO"), unit: "°" },
        ]}
      />
      <p>{m("tilt")}</p>
      <Equation
        tex={String.raw`\delta \approx \frac{\lambda z}{L}`}
        reads={m("piece")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "mm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "mm" },
          { tex: "z", meaning: s("z"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{m("pupil")}</p>
    </>
  );
}

export function HologramComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("place")}</p>
      <Equation
        tex={String.raw`x + D\tan\theta = x_A`}
        reads={c("eye")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "x_A", meaning: s("xA"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\theta = \sin\theta_R + \frac{\lambda'}{\lambda}\,(\sin\theta_O - \sin\theta_R)`}
        reads={c("colour")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\theta_R`, meaning: s("thetaR"), unit: "°" },
          { tex: String.raw`\theta_O`, meaning: s("thetaO"), unit: "°" },
          { tex: String.raw`\lambda'`, meaning: s("lambda2"), unit: "nm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>{c("white")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HologramTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("photo")}</p>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView beamDeg={start.beam_deg} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("broken")}</p>
      <p>{w("cards")}</p>
    </>
  );
}
