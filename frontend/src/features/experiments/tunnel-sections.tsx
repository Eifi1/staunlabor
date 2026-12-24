/**
 * The text below the play through the wall: `TunnelModel`, `TunnelComputed`, `TunnelTrick`.
 *
 * Apart from `tunnel-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tunnel-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./tunnel-views";

/** The words of a part of the page and of the symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.tunnel.${part}.${key}`),
    s: (key: string) => t(`experiments.tunnel.symbols.${key}`),
  };
}

/** The wave's own equation, and what becomes of it inside the wall. */
function WaveEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`i\hbar\,\frac{\partial\psi}{\partial t} = -\frac{\hbar^2}{2m}\,\frac{\partial^2\psi}{\partial x^2} + V(x)\,\psi`}
        reads={m("schroedinger")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "1/√nm" },
          { tex: "V(x)", meaning: s("Vx"), unit: "eV" },
          { tex: "x", meaning: s("x"), unit: "nm" },
          { tex: "t", meaning: s("t"), unit: "fs" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "eV·fs" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("inside_intro")}</p>
      <Equation
        tex={String.raw`|\psi|^2 \propto e^{-2\kappa x}, \qquad \kappa = \frac{\sqrt{2m\,(V - E)}}{\hbar}`}
        reads={m("inside")}
        symbols={[
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/nm" },
          { tex: "V", meaning: s("V"), unit: "eV" },
          { tex: "E", meaning: s("E"), unit: "eV" },
        ]}
      />
    </>
  );
}

/** The share through, below the wall's top and above it, and of a packet. */
function ShareEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`T = \frac{1}{1 + \dfrac{V^2 \sinh^2(\kappa a)}{4E\,(V - E)}} \approx 16\,\frac{E}{V}\left(1 - \frac{E}{V}\right) e^{-2\kappa a}`}
        reads={m("share")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "a", meaning: s("a"), unit: "nm" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`T = \frac{1}{1 + \dfrac{V^2 \sin^2(k_1 a)}{4E\,(E - V)}}, \qquad k_1 = \frac{\sqrt{2m\,(E - V)}}{\hbar}`}
        reads={m("over")}
        symbols={[{ tex: "k_1", meaning: s("k1"), unit: "1/nm" }]}
      />
      <p>{m("packet_intro")}</p>
      <Equation
        tex={String.raw`\overline{T} = \int T(k)\,\frac{1}{\sigma_k\sqrt{2\pi}}\,e^{-(k - k_0)^2/(2\sigma_k^2)}\,\mathrm{d}k, \qquad \sigma_k = \frac{1}{2\sigma}`}
        reads={m("packet")}
        symbols={[
          { tex: String.raw`\overline{T}`, meaning: s("Tbar") },
          { tex: "k", meaning: s("k"), unit: "1/nm" },
          { tex: "k_0", meaning: s("k0"), unit: "1/nm" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "nm" },
          { tex: String.raw`\sigma_k`, meaning: s("sigmak"), unit: "1/nm" },
        ]}
      />
      <p>{m("packet_numbers")}</p>
    </>
  );
}

export function TunnelModel() {
  return (
    <>
      <WaveEquations />
      <ShareEquations />
    </>
  );
}

export function TunnelComputed() {
  const { m: c, s } = useWords("computed");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\left(1 + \frac{i\,\Delta t}{2\hbar} H\right)\psi^{\,n+1} = \left(1 - \frac{i\,\Delta t}{2\hbar} H\right)\psi^{\,n}`}
        reads={c("step")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "eV" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "fs" },
          { tex: String.raw`\psi^{\,n}`, meaning: s("psin"), unit: "1/√nm" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TunnelTrick() {
  const { t } = useTranslation();
  const sweet = (key: string) => t(`experiments.tunnel.sweet.${key}`);
  return (
    <>
      <p>{sweet("layers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.tunnel.trick.caption")}</figcaption>
      </figure>
      <p>{sweet("microscope")}</p>
      <p>{sweet("ball")}</p>
    </>
  );
}
