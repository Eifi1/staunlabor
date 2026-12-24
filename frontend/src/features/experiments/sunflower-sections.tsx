/**
 * The text below the sunflower's play: `SunflowerModel`, `SunflowerComputed`,
 * `SunflowerTrick`.
 *
 * Apart from `sunflower-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sunflower-views.tsx` its
 * drawings and `sunflower-charts.tsx` the charts that stand here.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CountedView, RoomView, SettleView } from "./sunflower-charts";

export function SunflowerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sunflower.model.${key}`);
  const s = (key: string) => t(`experiments.sunflower.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`r_n = c \sqrt{n}, \qquad \theta_n = n\,\alpha`}
        reads={m("place")}
        symbols={[
          { tex: "r_n", meaning: s("r") },
          { tex: String.raw`\theta_n`, meaning: s("theta"), unit: "°" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\alpha = 360^\circ \left(1 - \frac{1}{\varphi}\right) = 137.508^\circ, \qquad \varphi = \frac{1 + \sqrt{5}}{2} = 1.618`}
        reads={m("golden")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("golden"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{m("spirals")}</p>
      <Equation
        tex={String.raw`d_m^2 \approx c^2 \left( \frac{m^2}{4n} + 4\pi^2 n\,\delta_m^2 \right), \qquad \delta_m = \frac{m\,\alpha}{360^\circ} - k`}
        reads={m("apart")}
        symbols={[
          { tex: "d_m", meaning: s("d") },
          { tex: "m", meaning: s("m") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\delta_m`, meaning: s("delta") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`|\delta_m| \approx \frac{1}{\sqrt{5}\,m} \quad (m = 21, 34, 55, \ldots)`}
        reads={m("fibonacci")}
        symbols={[
          { tex: String.raw`\delta_m`, meaning: s("delta") },
          { tex: "m", meaning: s("m_fib") },
        ]}
      />
      <Equation
        tex={String.raw`n^* = \frac{\sqrt{5}}{4\pi}\,m^2, \qquad \frac{d_m}{d_0} = \sqrt[4]{\frac{3}{5}} = 0.88`}
        reads={m("closest")}
        symbols={[
          { tex: "n^*", meaning: s("n_star") },
          { tex: "d_0", meaning: s("d0") },
        ]}
      />
      <p>{m("plant")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function SunflowerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sunflower.computed.${key}`);
  const s = (key: string) => t(`experiments.sunflower.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`d^2 = c^2 \left( 2n - m - 2\sqrt{n\,(n - m)}\,\cos(m\,\alpha) \right)`}
        reads={c("exact")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: "n", meaning: s("n") },
          { tex: "m", meaning: s("back") },
        ]}
      />
      <Equation
        tex={String.raw`E(\psi) = \sum_k \frac{1}{d_k^3} \to \min, \qquad r_k \to r_k\,e^{G}`}
        reads={c("settle")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "d_k", meaning: s("d_k") },
          { tex: "r_k", meaning: s("r_k") },
          { tex: "G", meaning: s("G") },
        ]}
      />
      <p>{c("order")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function Chart({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      {children}
      <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
    </figure>
  );
}

export function SunflowerTrick({ angle }: { angle: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.sunflower.sweet.${key}`);
  return (
    <>
      <p>{w("gaps")}</p>
      <Chart caption={w("caption_room")}>
        <RoomView angle={angle} />
      </Chart>
      <p>{w("fine")}</p>
      <Chart caption={w("caption_close")}>
        <RoomView angle={angle} close />
      </Chart>
      <p>{w("found")}</p>
      <Chart caption={w("caption_settle")}>
        <SettleView />
      </Chart>
      <p>{w("real")}</p>
      <Chart caption={w("caption_counted")}>
        <CountedView />
      </Chart>
    </>
  );
}
