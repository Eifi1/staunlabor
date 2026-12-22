/**
 * The text below the zebra's play: `ZebraModel`, `ZebraComputed`, `ZebraTrick`.
 *
 * Apart from `zebra-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `zebra-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Coat } from "./simulate/zebra";
import { TrickView } from "./zebra-views";

/** The reaction and the cells it runs in. */
function ReactionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.zebra.model.${key}`);
  const s = (key: string) => t(`experiments.zebra.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}t} = A - u + u^2 v, \qquad \frac{\mathrm{d}v}{\mathrm{d}t} = B - u^2 v`}
        reads={m("reaction")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "v", meaning: s("v") },
          { tex: "A, B", meaning: s("AB") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{m("reaction_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u_k}{\mathrm{d}t} = A - u_k + u_k^2 v_k + D_u \sum_{j} (u_j - u_k), \qquad \frac{\mathrm{d}v_k}{\mathrm{d}t} = B - u_k^2 v_k + D_v \sum_{j} (v_j - v_k)`}
        reads={m("cells")}
        symbols={[
          { tex: "u_k, v_k", meaning: s("uk") },
          { tex: "j", meaning: s("j") },
          { tex: "D_u, D_v", meaning: s("D") },
        ]}
      />
      <p>{m("cells_numbers")}</p>
    </>
  );
}

/** A wave's growth, Turing's condition, the ring's peaks and the tail. */
function WaveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.zebra.model.${key}`);
  const s = (key: string) => t(`experiments.zebra.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\bigl(p - f_u + D_u\,q\bigr)\bigl(p - g_v + D_v\,q\bigr) = f_v\,g_u, \qquad q = 4\sin^2\frac{\pi}{\lambda}`}
        reads={m("wave")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "f_u, f_v, g_u, g_v", meaning: s("rates") },
        ]}
      />
      <p>{m("wave_numbers")}</p>
      <Equation
        tex={String.raw`D_v f_u + D_u g_v > 2\sqrt{D_u D_v\,(f_u g_v - f_v g_u)}`}
        reads={m("turing")}
        symbols={[
          { tex: "D_u, D_v", meaning: s("D") },
          { tex: "f_u, f_v, g_u, g_v", meaning: s("rates") },
        ]}
      />
      <p>{m("turing_numbers")}</p>
      <Equation
        tex={String.raw`n \approx \frac{N}{\lambda^{*}}`}
        reads={m("ring")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\lambda^{*}`, meaning: s("lambda_star") },
        ]}
      />
      <p>{m("ring_numbers")}</p>
      <Equation
        tex={String.raw`4\sin^2\frac{\pi}{2w} > q_+`}
        reads={m("tail")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "q_+", meaning: s("q_top") },
        ]}
      />
      <p>{m("tail_numbers")}</p>
    </>
  );
}

export function ZebraModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.zebra.model.intro")}</p>
      <ReactionEquations />
      <WaveEquations />
    </>
  );
}

export function ZebraComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.zebra.computed.${key}`);
  const s = (key: string) => t(`experiments.zebra.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`u_k' = u_k + \Delta t\,\bigl(A - u_k + u_k^2 v_k + D_u\,(u_{\mathrm{E}} + u_{\mathrm{W}} + u_{\mathrm{S}} + u_{\mathrm{N}} - 4u_k)\bigr), \qquad \Delta t = \min\Bigl(0.05,\ \frac{0.2}{\max(D_u, D_v)}\Bigr)`}
        reads={c("step")}
        symbols={[
          { tex: "u_k'", meaning: s("u_new") },
          { tex: String.raw`u_{\mathrm{E}}, u_{\mathrm{W}}, u_{\mathrm{S}}, u_{\mathrm{N}}`, meaning: s("neighbours") },
          { tex: String.raw`\Delta t`, meaning: s("dt") },
        ]}
      />
      <p>{c("noise")}</p>
      <p>{c("pattern")}</p>
      <p>{c("cost")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function ZebraTrick({ coat }: { coat: Coat | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.zebra.sweet.trick")}</p>
      <p>{t("experiments.zebra.sweet.numbers")}</p>
      {coat && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView coat={coat} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.zebra.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
