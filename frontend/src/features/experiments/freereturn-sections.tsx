/**
 * The text below the play of the way round the Moon and home: `FreereturnModel`, `FreereturnComputed`, `FreereturnTrick`.
 *
 * Apart from `freereturn-page.tsx` (the size limits): the page holds the state and the play, `freereturn-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MirrorView } from "./freereturn-views";
import type { Setup } from "./simulate/freereturn";

/** The forces in the picture that turns with the Moon, and its mirror. */
function WayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.freereturn.model.${key}`);
  const s = (key: string) => t(`experiments.freereturn.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \ddot x &= 2\omega\dot y + \omega^2 x \\ &\quad - \frac{\mu_E\,(x - x_E)}{r_E^3} - \frac{\mu_M\,(x - x_M)}{r_M^3} \\ \ddot y &= -2\omega\dot x + \omega^2 y \\ &\quad - \frac{\mu_E\,y}{r_E^3} - \frac{\mu_M\,y}{r_M^3} \end{aligned}`}
        reads={m("forces")}
        symbols={[
          { tex: "x,\\ y", meaning: s("place"), unit: "km" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\mu_E,\ \mu_M`, meaning: s("mu"), unit: "km³/s²" },
          { tex: "x_E,\\ x_M", meaning: s("bodies"), unit: "km" },
          { tex: "r_E,\\ r_M", meaning: s("r"), unit: "km" },
        ]}
      />
      <p>{m("mirror_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &\big(x(t),\ y(t)\big) \\ &\Rightarrow\ \big(x(-t),\ -y(-t)\big) \end{aligned}`}
        reads={m("mirror")}
        symbols={[
          { tex: "x,\\ y", meaning: s("place"), unit: "km" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
    </>
  );
}

/** The arrival at the edge of the air, and the way without a Moon. */
function EndEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.freereturn.model.${key}`);
  const s = (key: string) => t(`experiments.freereturn.symbols.${key}`);
  return (
    <>
      <p>{m("air_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \cos\gamma = \frac{r_p\,v_p}{r_a\,v_a} \\ v_a^2 = v_p^2 + 2\mu_E\left(\frac{1}{r_a} - \frac{1}{r_p}\right) \end{gathered}`}
        reads={m("air")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
          { tex: "r_a,\\ v_a", meaning: s("air"), unit: "km, km/s" },
          { tex: "r_p,\\ v_p", meaning: s("lowest"), unit: "km, km/s" },
          { tex: String.raw`\mu_E`, meaning: s("mu_earth"), unit: "km³/s²" },
        ]}
      />
      <p>{m("corridor")}</p>
      <p>{m("alone_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{1}{a} = \frac{2}{r_0} - \frac{v_0^2}{\mu_E} \\ T = 2\pi\sqrt{\frac{a^3}{\mu_E}} \end{gathered}`}
        reads={m("alone")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "r_0,\\ v_0", meaning: s("start"), unit: "km, km/s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\mu_E`, meaning: s("mu_earth"), unit: "km³/s²" },
        ]}
      />
      <p>{m("real")}</p>
      <p>
        {m("to_lagrange")}{" "}
        <TextLink href={exhibitEntry("lagrange").path}>{t("experiments.exhibits.lagrange.title")}</TextLink>
      </p>
      <p>
        {m("to_moonlanding")}{" "}
        <TextLink href={exhibitEntry("moonlanding").path}>{t("experiments.exhibits.moonlanding.title")}</TextLink>
      </p>
    </>
  );
}

export function FreereturnModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.freereturn.model.intro")}</p>
      <WayEquations />
      <EndEquations />
    </>
  );
}

export function FreereturnComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.freereturn.computed.${key}`);
  const s = (key: string) => t(`experiments.freereturn.symbols.${key}`);
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p_{k+1} = p_k - \frac{F(p_k)}{F'(p_k)} \\ F = r_a v_a\,(\cos\gamma - \cos 6.5^\circ) \end{gathered}`}
        reads={c("newton")}
        symbols={[
          { tex: "p", meaning: s("push"), unit: "m/s" },
          { tex: "F", meaning: s("off"), unit: "km²/s" },
          { tex: "r_a,\\ v_a", meaning: s("air"), unit: "km, km/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function FreereturnTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.freereturn.sweet.mirror")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MirrorView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.freereturn.sweet.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.freereturn.sweet.early")}</p>
      <p>{t("experiments.freereturn.sweet.moon")}</p>
    </>
  );
}
