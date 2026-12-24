/**
 * The text below the play of the boost from Jupiter: `SlingshotModel`, `SlingshotComputed`,
 * `SlingshotTrick`.
 *
 * Apart from `slingshot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `slingshot-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Flyby } from "./simulate/slingshot";
import { TrickView } from "./slingshot-views";

/** The path round Jupiter, seen from Jupiter. */
function PathEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.slingshot.model.${key}`);
  const s = (key: string) => t(`experiments.slingshot.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a = \frac{GM}{v^2}\,, \qquad e = \sqrt{1 + \left(\frac{B}{a}\right)^2}\,, \qquad r_{\min} = a\,(e - 1)`}
        reads={m("path")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "GM", meaning: s("GM"), unit: "km³/s²" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "e", meaning: s("e") },
          { tex: "B", meaning: s("B"), unit: "km" },
          { tex: String.raw`r_{\min}`, meaning: s("rmin"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`\delta = 2\arcsin\frac{1}{e}`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "rad" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("path_numbers")}</p>
    </>
  );
}

/** The two arrows added, what the probe gains and what Jupiter loses. */
function GainEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.slingshot.model.${key}`);
  const s = (key: string) => t(`experiments.slingshot.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\vec w = \vec u + \vec v\,, \qquad \vec w\,' = \vec u + \vec v\,'\,, \qquad |\vec v\,'| = |\vec v|`}
        reads={m("sum")}
        symbols={[
          { tex: String.raw`\vec w,\ \vec w\,'`, meaning: s("w"), unit: "km/s" },
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "km/s" },
          { tex: String.raw`\vec v,\ \vec v\,'`, meaning: s("vv"), unit: "km/s" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{w'^2 - w^2}{2} = \frac{2\,u\,v}{e}\cos\varphi`}
        reads={m("gain")}
        symbols={[
          { tex: "w,\\ w'", meaning: s("w"), unit: "km/s" },
          { tex: "u", meaning: s("u"), unit: "km/s" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("gain_numbers")}</p>
      <Equation
        tex={String.raw`\Delta u = -\frac{m}{M}\,\Delta w_x`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\Delta u`, meaning: s("du"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\Delta w_x`, meaning: s("dwx"), unit: "m/s" },
        ]}
      />
      <p>{m("loss_numbers")}</p>
    </>
  );
}

export function SlingshotModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.slingshot.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PathEquations />
      <p>{m("sun")}</p>
      <GainEquations />
      <p>{m("voyager")}</p>
    </>
  );
}

export function SlingshotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.slingshot.computed.${key}`);
  const s = (key: string) => t(`experiments.slingshot.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot{\vec r} = -\frac{GM}{r^3}\,\vec r`}
        reads={c("system")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "km" },
          { tex: "GM", meaning: s("GM"), unit: "km³/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{v\,t}{a} = e\,\sinh H - H\,, \qquad r = a\,(e\cosh H - 1)`}
        reads={c("kepler")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "H", meaning: s("H") },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "e", meaning: s("e") },
          { tex: "r", meaning: s("r"), unit: "km" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SlingshotTrick({ flyby }: { flyby: Flyby | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.slingshot.sweet.${key}`);
  return (
    <>
      <p>{w("train")}</p>
      <p>{w("arrows")}</p>
      {flyby && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView flyby={flyby} shown={figures(flyby)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("payer")}</p>
    </>
  );
}
