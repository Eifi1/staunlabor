/**
 * The text below the dominoes' play: `DominoesModel`, `DominoesComputed`, `DominoesTrick`.
 *
 * Apart from `dominoes-page.tsx` from the first line (the size limits): the page holds the state and the
 * play, `dominoes-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LimitView } from "./dominoes-views";
import type { Row } from "./simulate/dominoes";

/** What a stone takes and gives, and how both grow along the row. */
function EnergyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dominoes.model.${key}`);
  const s = (key: string) => t(`experiments.dominoes.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`E_\text{tip} = \frac{m\,g\,h}{2}\left(\sqrt{1 + d^2} - 1\right), \qquad E_\text{fall} = \frac{m\,g\,h}{2}\,(1 - d)`}
        reads={m("energy")}
        symbols={[
          { tex: String.raw`E_\text{tip}`, meaning: s("Etip"), unit: "J" },
          { tex: String.raw`E_\text{fall}`, meaning: s("Efall"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <p>{m("energy_numbers")}</p>
      <Equation
        tex={String.raw`h_n = h_1\,r^{\,n-1}, \qquad m_n = m_1\,r^{\,3(n-1)}, \qquad E_n = E_1\,r^{\,4(n-1)}`}
        reads={m("growth")}
        symbols={[
          { tex: "h_n", meaning: s("hn"), unit: "m" },
          { tex: "m_n", meaning: s("mn"), unit: "kg" },
          { tex: "E_n", meaning: s("En"), unit: "J" },
          { tex: "r", meaning: s("r") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("growth_numbers")}</p>
    </>
  );
}

/** The leaning row and the hit. */
function RowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dominoes.model.${key}`);
  const s = (key: string) => t(`experiments.dominoes.symbols.${key}`);
  return (
    <>
      <p>{m("lean_intro")}</p>
      <Equation
        tex={String.raw`\sin(\theta_{i+1} - \theta_i) = r\,\big((s + d)\cos\theta_i - d\big)`}
        reads={m("lean")}
        symbols={[
          { tex: String.raw`\theta_i`, meaning: s("thetai"), unit: "rad" },
          { tex: "i", meaning: s("i") },
          { tex: "s", meaning: s("s") },
          { tex: "r", meaning: s("r") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <Equation
        tex={String.raw`\sin\theta_c = r\,s \le 1`}
        reads={m("reach")}
        symbols={[
          { tex: String.raw`\theta_c`, meaning: s("thetac"), unit: "rad" },
          { tex: "r", meaning: s("r") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("hit_intro")}</p>
      <Equation
        tex={String.raw`\frac{K'}{K} = \frac{J - 1}{J}, \qquad J = \sum_i r^{-5i}\,w_i^2, \qquad w_i = \frac{\mathrm{d}\theta_i}{\mathrm{d}\theta_0}`}
        reads={m("hit")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "J" },
          { tex: "K'", meaning: s("Kp"), unit: "J" },
          { tex: "J", meaning: s("J") },
          { tex: "w_i", meaning: s("w") },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "rad" },
        ]}
      />
      <p>{m("hit_numbers")}</p>
      <p>{m("speed")}</p>
    </>
  );
}

export function DominoesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dominoes.model.intro")}</p>
      <EnergyEquations />
      <RowEquations />
    </>
  );
}

export function DominoesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dominoes.computed.${key}`);
  const s = (key: string) => t(`experiments.dominoes.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`H(\theta) + J(\theta)\,\tau^2\omega^2 = \text{const}, \qquad H = \sum_i r^{-4i}(\cos\theta_i + d\sin\theta_i), \qquad \tau^2 = \frac{h\,(1 + d^2)}{3\,g}`}
        reads={c("energy")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta0"), unit: "rad" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "H", meaning: s("H") },
          { tex: "J", meaning: s("J") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`J(0)\,\tau^2\omega_0^2 \ \ge\ \max_\theta H(\theta) - H(0)`}
        reads={c("limit")}
        symbols={[
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: "H", meaning: s("H") },
          { tex: "J", meaning: s("J") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("fuel")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DominoesTrick({ row }: { row: Row | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.dominoes.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("hit")}</p>
      {row && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LimitView row={row} />
          <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
        </figure>
      )}
      <p>{s("limit")}</p>
      <p>{s("tower")}</p>
    </>
  );
}
