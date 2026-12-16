/**
 * The text below the depth amplifier's play: `DepthModel`, `DepthTrick`,
 * `DepthComputed`.
 *
 * Apart from `depth-page.tsx` from the first line, as every page since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `depth-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { type Build, ReachChart } from "./depth-views";
import { figures } from "./simulate/depth";

/** The symbols' words, `experiments.depth.symbols.<key>`. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.depth.symbols.${key}`);
}

export function DepthModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.depth.model.${key}`);
  const gamma = { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "rad" };
  const base = { tex: "b", meaning: s("b"), unit: "m" };
  const eyes = { tex: "e", meaning: s("e"), unit: "m" };
  const distance = { tex: "D", meaning: s("D"), unit: "m" };
  const eta = { tex: String.raw`\eta`, meaning: s("eta"), unit: "rad" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\gamma = 2\arctan\frac{b}{2D} \approx \frac{b}{D}`}
        reads={m("angle")}
        symbols={[gamma, base, distance]}
      />
      <Equation
        tex={String.raw`\delta = \gamma(D_1) - \gamma(D_2) \approx b\left(\frac{1}{D_1} - \frac{1}{D_2}\right)`}
        reads={m("disparity")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "D_1, D_2", meaning: s("D12"), unit: "m" },
          base,
        ]}
      />
      <Equation
        tex={String.raw`D_s = \frac{e}{2\tan(\gamma/2)} = D\,\frac{e}{b}`}
        reads={m("seen")}
        symbols={[{ tex: "D_s", meaning: s("D_s"), unit: "m" }, eyes, gamma, distance, base]}
      />
      <Equation
        tex={String.raw`h_s = h\,\frac{D_s}{D} = h\,\frac{e}{b}`}
        reads={m("size")}
        symbols={[
          { tex: "h_s", meaning: s("h_s"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "D_s", meaning: s("D_s"), unit: "m" },
          distance,
          eyes,
          base,
        ]}
      />
      <Equation
        tex={String.raw`D_{\max} = \frac{b}{2\tan(\eta/2)} \approx \frac{b}{\eta}`}
        reads={m("reach")}
        symbols={[{ tex: String.raw`D_{\max}`, meaning: s("D_max"), unit: "m" }, base, eta]}
      />
      <Equation
        tex={String.raw`\Delta z = D - \frac{b}{2\tan\bigl((\gamma + \eta)/2\bigr)} \approx \frac{\eta\,D^2}{b}`}
        reads={m("step")}
        symbols={[{ tex: String.raw`\Delta z`, meaning: s("dz"), unit: "m" }, distance, base, gamma, eta]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The trick: the brain knows only its own eyes' distance; and how far
 *  stereo vision reaches against the base, for the reader's acuity. */
export function DepthTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(build.device, build.scene), [build]);
  return (
    <>
      <p>{t("experiments.depth.sweet.ruler")}</p>
      <p>{t("experiments.depth.sweet.model")}</p>
      <p>{t("experiments.depth.sweet.far")}</p>
      <p className="text-sm text-secondary">{t("experiments.depth.sweet.chart_hint")}</p>
      <ReachChart build={build} shown={shown} />
    </>
  );
}

export function DepthComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.depth.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
