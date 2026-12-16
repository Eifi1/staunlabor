/**
 * The text and the trick's chart of the inverted pendulum's page:
 * `CartPoleModel` (the mathematical background), `CartPoleComputed` (how it is
 * computed) and `CartPoleTrick` (the same nudge, the cart's work for one, two
 * and three links).
 *
 * Apart from `cartpole-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cartpole-charts.tsx`
 * the play card's figures and charts, `cartpole-views.tsx` the drawing. Every
 * number here is the port's (`simulate/cartpole*.ts`), held to the engine by
 * `simulate.test.ts`.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CartPoleExhibitRequest } from "@/shared/types/experiments";
import { LINK_HUES } from "./cartpole-charts";
import { run } from "./simulate/cartpole-run";

/** The trick's run after the nudge, s. */
const TRICK_S = 1.5;

export function CartPoleModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cartpole.model.${key}`);
  const s = (key: string) => t(`experiments.cartpole.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\mathbf M(\boldsymbol\theta)\,\ddot{\boldsymbol\theta} + \mathbf C(\boldsymbol\theta,\dot{\boldsymbol\theta})\,\dot{\boldsymbol\theta} - \mathbf G(\boldsymbol\theta) = -\mathbf b(\boldsymbol\theta)\,a, \quad M_{kj} = \mu_{kj}\,l^2\cos(\theta_k - \theta_j),\ G_k = g\,\mu_k\,l\sin\theta_k,\ b_k = \mu_k\,l\cos\theta_k`}
        reads={m("lagrange")}
        symbols={[
          { tex: String.raw`\theta_k`, meaning: s("theta"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\mu_k, \mu_{kj}`, meaning: s("mu"), unit: "kg" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\mathbf C`, meaning: s("c"), unit: "kg·m²/s" },
        ]}
      />
      <p>{m("top")}</p>
      <Equation
        tex={String.raw`\mathbf M_0\,\ddot{\boldsymbol\theta} = \mathbf G_0\,\boldsymbol\theta - \mathbf b_0\,a, \qquad \det\!\left(\mathbf G_0 - \lambda^2\,\mathbf M_0\right) = 0`}
        reads={m("poles")}
        symbols={[
          {
            tex: String.raw`\mathbf M_0, \mathbf G_0, \mathbf b_0`,
            meaning: s("upright"),
            unit: "kg·m², kg·m²/s², kg·m",
          },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/s" },
        ]}
      />
      <p>{m("sample")}</p>
      <Equation
        tex={String.raw`\mathbf z_{k+1} = \boldsymbol\Phi\,\mathbf z_k + \boldsymbol\Gamma\,u_k, \qquad \exp\!\left(\begin{bmatrix}\mathbf A & \mathbf B\\ 0 & 0\end{bmatrix} T\right) = \begin{bmatrix}\boldsymbol\Phi & \boldsymbol\Gamma\\ 0 & 1\end{bmatrix}`}
        reads={m("hold")}
        symbols={[
          { tex: String.raw`\mathbf z`, meaning: s("z"), unit: "m, rad, m/s, rad/s" },
          { tex: "u_k", meaning: s("u"), unit: "m/s²" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\mathbf A, \mathbf B`, meaning: s("ab"), unit: "1/s, 1/s²" },
        ]}
      />
      <p>{m("lqr_intro")}</p>
      <Equation
        tex={String.raw`\mathbf P = \boldsymbol\Phi^{\mathsf T}\mathbf P\boldsymbol\Phi - \boldsymbol\Phi^{\mathsf T}\mathbf P\boldsymbol\Gamma\left(R + \boldsymbol\Gamma^{\mathsf T}\mathbf P\boldsymbol\Gamma\right)^{-1}\boldsymbol\Gamma^{\mathsf T}\mathbf P\boldsymbol\Phi + \mathbf Q, \qquad \mathbf K = \left(R + \boldsymbol\Gamma^{\mathsf T}\mathbf P\boldsymbol\Gamma\right)^{-1}\boldsymbol\Gamma^{\mathsf T}\mathbf P\boldsymbol\Phi`}
        reads={m("lqr")}
        symbols={[
          { tex: String.raw`\mathbf Q, R`, meaning: s("qr"), unit: "1/(m², rad², …), s⁴/m²" },
          { tex: String.raw`\mathbf P`, meaning: s("p"), unit: "–" },
          { tex: String.raw`\mathbf K`, meaning: s("k"), unit: "1/s², m/s² per rad, …" },
        ]}
      />
      <p>{m("late_intro")}</p>
      <Equation
        tex={String.raw`u_k = -\mathbf K\left(\boldsymbol\Phi^{d}\,\mathbf z_k + \sum_{i=0}^{d-1}\boldsymbol\Phi^{\,d-1-i}\,\boldsymbol\Gamma\,u_{k-d+i}\right)`}
        reads={m("late")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "–" }]}
      />
      <p>{m("swing_intro")}</p>
      <Equation
        tex={String.raw`a = \operatorname{sat}\!\big(k\,(E - E_0)\big)\,\operatorname{sign}\!\big(\dot\theta\cos\theta\big) - k_x\,x - k_v\,v, \qquad E = \tfrac12\,m\,l^2\dot\theta^2 + m\,g\,l\cos\theta`}
        reads={m("energy")}
        symbols={[
          { tex: "E, E_0", meaning: s("e"), unit: "J" },
          { tex: "k", meaning: s("k_e"), unit: "1/(kg·m)" },
          { tex: "k_x, k_v", meaning: s("centre"), unit: "1/s², 1/s" },
          { tex: "x, v", meaning: s("xv"), unit: "m, m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("path_intro")}</p>
      <Equation
        tex={String.raw`a(t) = \sum_i p_i \sin\frac{h_i\,\pi\,t}{T_s}: \quad \boldsymbol\theta(0) = \pi,\ \dot{\boldsymbol\theta}(0) = 0 \ \longrightarrow\ \boldsymbol\theta(T_s) = 0,\ \dot{\boldsymbol\theta}(T_s) = 0,\ x(T_s) = v(T_s) = 0`}
        reads={m("path")}
        symbols={[
          { tex: "p_i", meaning: s("p_i"), unit: "m/s²" },
          { tex: "h_i", meaning: s("h_i"), unit: "–" },
          { tex: "T_s", meaning: s("T_s"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\mathbf K_j = \left(R + \boldsymbol\Gamma_j^{\mathsf T}\mathbf P_{j+1}\boldsymbol\Gamma_j\right)^{-1}\boldsymbol\Gamma_j^{\mathsf T}\mathbf P_{j+1}\boldsymbol\Phi_j, \qquad u_j = a^*_j - \mathbf K_j\left(\mathbf z_j - \mathbf z^*_j\right)`}
        reads={m("track")}
        symbols={[
          { tex: String.raw`\boldsymbol\Phi_j, \boldsymbol\Gamma_j`, meaning: s("phi_j"), unit: "–, s" },
          { tex: String.raw`\mathbf z^*_j, a^*_j`, meaning: s("star"), unit: "m, rad, …; m/s²" },
        ]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function CartPoleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cartpole.computed.${key}`);
  const s = (key: string) => t(`experiments.cartpole.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\mathbf y = (x, \boldsymbol\theta, v, \boldsymbol\omega), \qquad \dot{\mathbf y} = \Big(v,\ \boldsymbol\omega,\ u_{k-d},\ \mathbf M^{-1}\big(\mathbf G - \mathbf C\,\boldsymbol\omega - \mathbf b\,u_{k-d}\big)\Big), \quad kT \le t < (k+1)T`}
        reads={c("stepped")}
        symbols={[
          { tex: String.raw`\boldsymbol\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "u_{k-d}", meaning: s("held"), unit: "m/s²" },
        ]}
      />
      <p>{c("riccati")}</p>
      <Equation
        tex={String.raw`\rho(\mathbf F) = \lim_{k\to\infty}\left\lVert \mathbf F^{k}\right\rVert^{1/k}, \qquad k = 2^{30}`}
        reads={c("gelfand")}
        symbols={[
          { tex: String.raw`\mathbf F`, meaning: s("f"), unit: "–" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "–" },
        ]}
      />
      <p>{c("paths")}</p>
      <p>{c("map")}</p>
    </>
  );
}

/** The trick: the same nudge asks more of the cart for every link. Its
 *  acceleration after the nudge for one, two and three links, at the page's
 *  controller. */
export function CartPoleTrick({ data }: { data: CartPoleExhibitRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.cartpole.trick.${key}`);
  const rows = useMemo(() => {
    const ctrl = { rate_hz: data.rate_hz, latency_s: data.latency_s };
    const runs = [1, 2, 3].map((links) =>
      run({ links, length_m: data.chain.length_m, weight_kg: data.chain.weight_kg }, ctrl, "upright", TRICK_S),
    );
    return runs[0].t.map((time, i) => ({
      t: time,
      one: runs[0].accel[i],
      two: runs[1].accel[i],
      three: runs[2].accel[i],
    }));
  }, [data]);
  const series = (["one", "two", "three"] as const).map((key, i) => ({
    key,
    label: t(`experiments.cartpole.links.${i + 1}`),
    color: hue(LINK_HUES[i]),
    curve: "linear" as const,
  }));
  return (
    <>
      <p>{k("intro")}</p>
      <figure className="space-y-2">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[{ id: "y", title: `${k("accel")} (m/s²)`, format: (v) => formatNumber(v, 0, locale) }]}
          x={{ key: "t", title: `${k("time")} (s)`, format: (v) => formatNumber(v, 1, locale) }}
          valueFormat={(v) => `${formatNumber(v, 1, locale)} m/s²`}
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">{k("caption")}</figcaption>
      </figure>
      <p>{k("why")}</p>
    </>
  );
}
