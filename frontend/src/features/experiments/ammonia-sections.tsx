/**
 * The text below the play of bread from the air: `AmmoniaModel`,
 * `AmmoniaComputed`, `AmmoniaTrick`.
 *
 * Apart from `ammonia-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ammonia-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MeasuredView, TimesView } from "./ammonia-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ammonia.${part}.${key}`);
}

/** How much ammonia there can be: the balance, the pressure, the heat. */
function BalanceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{N_2} + 3\,\mathrm{H_2}\ \rightleftharpoons\ 2\,\mathrm{NH_3}`}
        reads={m("scheme")}
        symbols={[
          { tex: String.raw`\mathrm{N_2}`, meaning: s("N2") },
          { tex: String.raw`\mathrm{H_2}`, meaning: s("H2") },
          { tex: String.raw`\mathrm{NH_3}`, meaning: s("NH3") },
        ]}
      />
      <Equation
        tex={String.raw`K = \frac{p_\mathrm{Z}}{p_\mathrm{N}^{1/2}\,p_\mathrm{H}^{3/2}} \quad\Rightarrow\quad \frac{z}{(1 - z)^2} = \sqrt{\tfrac{27}{256}}\;K\,P`}
        reads={m("balance")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "1/atm" },
          { tex: String.raw`p_\mathrm{N},\ p_\mathrm{H},\ p_\mathrm{Z}`, meaning: s("p"), unit: "atm" },
          { tex: "z", meaning: s("z") },
          { tex: "P", meaning: s("P"), unit: "atm" },
        ]}
      />
      <p>{m("pressure")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\ln K}{\mathrm{d}(1/T)} = -\frac{\Delta H}{R}`}
        reads={m("heat")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "1/atm" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`\Delta H`, meaning: s("dH"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
    </>
  );
}

/** How fast it comes, and how often the gas goes round. */
function SpeedEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`r = k_1\,p_\mathrm{N}\left(\frac{p_\mathrm{H}^3}{p_\mathrm{Z}^2}\right)^{\alpha} - k_2\left(\frac{p_\mathrm{Z}^2}{p_\mathrm{H}^3}\right)^{1 - \alpha}`}
        reads={m("rate")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "mol/(m³·s)" },
          { tex: "k_1,\\ k_2", meaning: s("k") },
          { tex: String.raw`p_\mathrm{N},\ p_\mathrm{H},\ p_\mathrm{Z}`, meaning: s("p"), unit: "atm" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <p>{m("iron")}</p>
      <Equation
        tex={String.raw`(1 - X)^n \le 0.02`}
        reads={m("rounds")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("rounds_numbers")}</p>
    </>
  );
}

export function AmmoniaModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <SpeedEquations />
    </>
  );
}

export function AmmoniaComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\log_{10} K = a\log_{10}T + b\,T + c\,T^2 + \frac{d}{T} + e + P\,g(T, z)`}
        reads={c("constant")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "1/atm" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`a,\ b,\ c,\ d,\ e`, meaning: s("abc") },
          { tex: "g", meaning: s("g"), unit: "1/atm" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">{c("measured_caption")}</figcaption>
      </figure>
      <p>{c("measured")}</p>
      <p>{c("haber")}</p>
      <Equation
        tex={String.raw`\tau = \int_0^X \frac{n_0}{2\,r(x)}\,\mathrm{d}x`}
        reads={c("time")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "X", meaning: s("X") },
          { tex: "n_0", meaning: s("n0"), unit: "mol/m³" },
          { tex: "r", meaning: s("r"), unit: "mol/(m³·s)" },
        ]}
      />
      <p>{c("iron")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AmmoniaTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TimesView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("iron")}</p>
      <p>{w("world")}</p>
    </>
  );
}
