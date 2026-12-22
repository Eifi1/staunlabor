/**
 * The text below the yeast's play: `YeastModel`, `YeastComputed`, `YeastTrick`.
 *
 * Apart from `yeast-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `yeast-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./yeast-views";
import type { Flask } from "./simulate/yeast";

/** The growth without a limit, with one, and the curve it draws. */
function GrowthEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.yeast.model.${key}`);
  const s = (key: string) => t(`experiments.yeast.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}N}{\mathrm{d}t} = r\,N \ \Rightarrow\ N(t) = N_0\,e^{r\,t}, \qquad t_2 = \frac{\ln 2}{r}`}
        reads={m("free")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "r", meaning: s("r"), unit: "1/h" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: "t_2", meaning: s("t2"), unit: "h" },
        ]}
      />
      <p>{m("free_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}N}{\mathrm{d}t} = r\,N\left(1 - \frac{N}{K}\right)`}
        reads={m("logistic")}
        symbols={[{ tex: "K", meaning: s("K") }]}
      />
      <p>{m("alcohol")}</p>
      <Equation
        tex={String.raw`N(t) = \frac{K}{1 + \left(\frac{K}{N_0} - 1\right)e^{-r\,t}}, \qquad t_{1/2} = \frac{1}{r}\,\ln\!\left(\frac{K}{N_0} - 1\right)`}
        reads={m("curve")}
        symbols={[{ tex: "t_{1/2}", meaning: s("thalf"), unit: "h" }]}
      />
      <p>{m("curve_numbers")}</p>
    </>
  );
}

/** The harvest: the most that lasts, and the two levels below it. */
function HarvestEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.yeast.model.${key}`);
  const s = (key: string) => t(`experiments.yeast.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}N}{\mathrm{d}t} = r\,N\left(1 - \frac{N}{K}\right) - H, \qquad H_{\max} = \frac{r\,K}{4}`}
        reads={m("harvest")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "1/h" },
          { tex: String.raw`H_{\max}`, meaning: s("Hmax"), unit: "1/h" },
        ]}
      />
      <p>{m("harvest_numbers")}</p>
      <Equation
        tex={String.raw`N_\pm = \frac{K}{2}\left(1 \pm \sqrt{1 - \frac{H}{H_{\max}}}\right)`}
        reads={m("levels")}
        symbols={[
          { tex: "N_+", meaning: s("Nplus") },
          { tex: "N_-", meaning: s("Nminus") },
        ]}
      />
      <p>{m("levels_numbers")}</p>
    </>
  );
}

export function YeastModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.yeast.model.intro")}</p>
      <GrowthEquations />
      <HarvestEquations />
      <p>{t("experiments.yeast.model.stock")}</p>
    </>
  );
}

export function YeastComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.yeast.computed.${key}`);
  const s = (key: string) => t(`experiments.yeast.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}s} = -\frac{r}{K}\,(u^2 - w^2) \ \Rightarrow\ u(s) = \frac{u_0 + w^2\,\tau}{1 + u_0\,\tau}, \quad \tau = \frac{1}{w}\tanh\frac{r\,w\,s}{K}, \quad w^2 = \frac{K^2}{4} - \frac{H\,K}{r}`}
        reads={c("solution")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "u_0", meaning: s("u0") },
          { tex: "s", meaning: s("s"), unit: "h" },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\Delta = \sqrt{\frac{1}{19}\sum_{h=0}^{18}\bigl(N(h) - C_h\bigr)^2}`}
        reads={c("misses")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta") },
          { tex: "C_h", meaning: s("C") },
          { tex: "h", meaning: s("h"), unit: "h" },
        ]}
      />
      <p>{c("fit_numbers")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function YeastTrick({ f }: { f: Flask | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.yeast.sweet.trick")}</p>
      <p>{t("experiments.yeast.sweet.numbers")}</p>
      {f && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView f={f} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.yeast.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
