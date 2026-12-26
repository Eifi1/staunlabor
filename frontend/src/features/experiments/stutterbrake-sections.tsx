/**
 * The text below the play of the page on braking without a skid: `StutterbrakeModel`, `StutterbrakeComputed`,
 * `StutterbrakeTrick`.
 *
 * Apart from `stutterbrake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `stutterbrake-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Drive } from "./simulate/stutterbrake";
import { ShareChart } from "./stutterbrake-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stutterbrake.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stutterbrake.${key}`), symbol };
}

/** How the grip is shared between braking and steering. */
function ShareEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.shares_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s_L &= 1 - u\cos\alpha, \qquad s_S = u\sin\alpha \\ s &= \sqrt{s_L^2 + s_S^2} \end{aligned}`}
        reads={p("model.slips")}
        symbols={[
          symbol("s_L", "sL"),
          symbol("s_S", "sS"),
          symbol("s", "s"),
          symbol("u", "u"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mu_L = \mu(s)\,\frac{s_L}{s}, \qquad \mu_S = \mu(s)\,\frac{s_S}{s} \\ \mu(s) = D\sin\bigl(C\arctan\varphi\bigr) \\ \varphi = Bs - E\,(Bs - \arctan Bs) \end{gathered}`}
        reads={p("model.shares")}
        symbols={[
          symbol(String.raw`\mu_L`, "muL"),
          symbol(String.raw`\mu_S`, "muS"),
          symbol(String.raw`\mu`, "mu"),
          symbol("s_L", "sL"),
          symbol("s_S", "sS"),
          symbol("s", "s"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("B, C, D, E", "BCDE"),
        ]}
      />
      <p>{p("model.shares_numbers")}</p>
    </>
  );
}

export function StutterbrakeModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.wheel_intro")}</p>
      <Equation
        tex={String.raw`J\,\dot\omega = r\,F - M`}
        reads={p("model.wheel")}
        symbols={[
          symbol("J", "J", "kg·m²"),
          symbol(String.raw`\dot\omega`, "omegadot", "rad/s²"),
          symbol("r", "r", "m"),
          symbol("F", "F", "N"),
          symbol("M", "M", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`\kappa = 1 - \frac{\omega\,r}{v}`}
        reads={p("model.slip")}
        symbols={[
          symbol(String.raw`\kappa`, "kappa"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("r", "r", "m"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.runaway")}</p>
      <ShareEquations />
      <p>{p("model.gravel")}</p>
      <p>
        {p("model.to_brakes")}{" "}
        <TextLink href={exhibitEntry("brakes").path}>{t("experiments.exhibits.brakes.title")}</TextLink>
      </p>
    </>
  );
}

export function StutterbrakeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \dot v = -g\,\mu_L, \qquad \dot\theta = \frac{g\,\mu_S}{v} \\ \dot x = v\cos\theta, \qquad \dot y = v\sin\theta \end{gathered}`}
        reads={p("computed.way")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("x", "x", "m"),
          symbol("y", "y", "m"),
          symbol(String.raw`\mu_L`, "muL"),
          symbol(String.raw`\mu_S`, "muS"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`\dot M = \begin{cases} +12\,000, & \kappa \downarrow 0.10 \\ -24\,000, & \kappa \uparrow 0.18 \end{cases}`}
        reads={p("computed.valve")}
        symbols={[symbol(String.raw`\dot M`, "Mdot", "N·m/s"), symbol(String.raw`\kappa`, "kappa")]}
      />
      <p>{p("computed.driver")}</p>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function StutterbrakeTrick({ drive }: { drive: Drive | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.share")}</p>
      {drive && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart drive={drive} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.pedal")}</p>
      <p>{p("sweet.way")}</p>
    </>
  );
}
