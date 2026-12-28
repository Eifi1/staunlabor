/**
 * The text below the giant swing's play: `GiantswingModel`, `GiantswingComputed`, `GiantswingTrick`.
 *
 * Apart from `giantswing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `giantswing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickChart } from "./giantswing-views";
import type { Giant } from "./simulate/giantswing";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.giantswing.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.giantswing.${key}`), symbol };
}

export function GiantswingModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I = m\,r^2 + I_c`}
        reads={p("model.inertia")}
        symbols={[
          symbol("I", "I", "kg·m²"),
          symbol("m", "m", "kg"),
          symbol("r", "r", "m"),
          symbol("I_c", "Ic", "kg·m²"),
        ]}
      />
      <p>{p("model.body")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L = I\,\omega \\ \frac{\mathrm{d}L}{\mathrm{d}t} = m\,g\,r\sin\theta - \tau \end{gathered}`}
        reads={p("model.momentum")}
        symbols={[
          symbol("L", "L", "kg·m²/s"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\tau`, "tau", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`\omega_1 = \omega_0\,\frac{I_0}{I_1}`}
        reads={p("model.skater")}
        symbols={[
          symbol(String.raw`\omega_0`, "omega0", "rad/s"),
          symbol(String.raw`\omega_1`, "omega1", "rad/s"),
          symbol("I_0", "I0", "kg·m²"),
          symbol("I_1", "I1", "kg·m²"),
        ]}
      />
      <p>{p("model.skater_numbers")}</p>
      <p>{p("model.force")}</p>
      <p>{p("model.measured")}</p>
      <p>
        {p("model.pumping")}{" "}
        <TextLink href={exhibitEntry("pumping").path}>{t("experiments.exhibits.pumping.title")}</TextLink>
      </p>
    </>
  );
}

export function GiantswingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}(L^2)}{\mathrm{d}\theta} = 2\,I\,(m\,g\,r\sin\theta - \tau)`}
        reads={p("computed.angle")}
        symbols={[
          symbol("L", "L", "kg·m²/s"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("I", "I", "kg·m²"),
          symbol("r", "r", "m"),
          symbol(String.raw`\tau`, "tau", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta E &= 2\,m\,g\,(r_0 - q\,r_1) \\ &\quad - \tfrac{1}{2}\,(1 + q)\,W \\ q &= \frac{I_1}{I_0} \end{aligned}`}
        reads={p("computed.gain")}
        symbols={[
          symbol(String.raw`\Delta E`, "dE", "J"),
          symbol("r_0", "r0", "m"),
          symbol("r_1", "r1", "m"),
          symbol("W", "W", "J"),
          symbol("q", "q"),
        ]}
      />
      <p>{p("computed.gain_numbers")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GiantswingTrick({ giant }: { giant: Giant | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.top")}</p>
      {giant && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart giant={giant} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.real")}</p>
    </>
  );
}
