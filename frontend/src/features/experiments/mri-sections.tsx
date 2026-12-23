/**
 * The text below the play of the echo out of the water: `MriModel`, `MriComputed`, `MriTrick`.
 *
 * Apart from `mri-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mri-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AheadChart } from "./mri-views";
import type { Scan } from "./simulate/mri";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.mri.symbols.${key}`);
}

/** The pitch, the few more along the field, and the pulse that tips them. */
function CrowdEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.mri.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`f = \frac{\gamma}{2\pi}\,B`}
        reads={m("pitch")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "MHz" },
          { tex: String.raw`\gamma/2\pi`, meaning: s("gamma"), unit: "MHz/T" },
          { tex: "B", meaning: s("B"), unit: "T" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{N_\uparrow - N_\downarrow}{N_\uparrow + N_\downarrow} = \tanh\frac{h f}{2 k T}`}
        reads={m("excess")}
        symbols={[
          { tex: String.raw`N_\uparrow`, meaning: s("Nup") },
          { tex: String.raw`N_\downarrow`, meaning: s("Ndown") },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("excess_numbers")}</p>
      <Equation
        tex={String.raw`B_1 = \frac{1/4}{(\gamma/2\pi)\,t_1}`}
        reads={m("pulse")}
        symbols={[
          { tex: "B_1", meaning: s("B1"), unit: "T" },
          { tex: String.raw`\gamma/2\pi`, meaning: s("gamma"), unit: "Hz/T" },
          { tex: "t_1", meaning: s("t1"), unit: "s" },
        ]}
      />
      <p>{m("pulse_numbers")}</p>
    </>
  );
}

/** The fan in an uneven field, and the echo. */
function EchoEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.mri.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S(t) = \left|\frac{\sin(\pi W t)}{\pi W t}\right| e^{-t/T_2}`}
        reads={m("fan")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "W", meaning: s("W"), unit: "Hz" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
        ]}
      />
      <p>{m("fan_numbers")}</p>
      <Equation
        tex={String.raw`S_{\text{E}} = \sin^2\!\frac{\theta}{2}\; e^{-2\tau/T_2}`}
        reads={m("echo")}
        symbols={[
          { tex: String.raw`S_{\text{E}}`, meaning: s("SE") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
        ]}
      />
      <p>{m("echo_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

/** From the echo to the picture: place as pitch, tissue as brightness. */
function PictureEquations() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.mri.model.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Delta f = \frac{\gamma}{2\pi}\,G\,x`}
        reads={m("place")}
        symbols={[
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: String.raw`\gamma/2\pi`, meaning: s("gamma"), unit: "Hz/T" },
          { tex: "G", meaning: s("G"), unit: "T/m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <p>{m("place_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} H = \sin^2\!\frac{\theta}{2}\,\left(1 - e^{-T_R/T_1}\right) e^{-T_E/T_2} \\ T_E = 2\tau \end{gathered}`}
        reads={m("bright")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "T_R", meaning: s("TR"), unit: "ms" },
          { tex: "T_1", meaning: s("T1"), unit: "ms" },
          { tex: "T_E", meaning: s("TE"), unit: "ms" },
          { tex: "T_2", meaning: s("T2"), unit: "ms" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "ms" },
        ]}
      />
      <p>{m("bright_numbers")}</p>
    </>
  );
}

export function MriModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mri.model.${key}`);
  return (
    <>
      <p>
        {m("intro")} <TextLink href={exhibitEntry("spin").path}>{t("experiments.exhibits.spin.title")}</TextLink>
      </p>
      <CrowdEquations />
      <EchoEquations />
      <PictureEquations />
      <p>{m("real")}</p>
    </>
  );
}

export function MriComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.mri.computed.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \dot x = -2\pi\delta\,y - \frac{x}{T_2} \\ \dot y = 2\pi\delta\,x - \frac{y}{T_2} \\ \dot z = \frac{1 - z}{T_1} \end{gathered}`}
        reads={c("bloch")}
        symbols={[
          { tex: "x, y", meaning: s("xy") },
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "Hz" },
          { tex: "T_1", meaning: s("T1"), unit: "s" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`H(x) = c_0 + \sum_{n=1}^{50} c_n \cos\frac{2\pi n x}{L}`}
        reads={c("fourier")}
        symbols={[
          { tex: "H(x)", meaning: s("Hx") },
          { tex: "c_n", meaning: s("cn") },
          { tex: "n", meaning: s("n") },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{c("fourier_numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MriTrick({ scan }: { scan: Scan | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mri.sweet.trick")}</p>
      {scan && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AheadChart scan={scan} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.mri.ahead.caption")}</figcaption>
        </figure>
      )}
      <p>{t("experiments.mri.sweet.limits")}</p>
    </>
  );
}
