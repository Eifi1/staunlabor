/**
 * The text below the play of the ground that never thaws: `PermafrostModel`, `PermafrostComputed`, `PermafrostTrick`.
 *
 * Apart from `permafrost-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `permafrost-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SnowChart } from "./permafrost-views";
import type { Setup } from "./simulate/permafrost";

const DEGREE_DAYS = "°C·d";
const CONDUCTS = "W/(m·K)";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.permafrost.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.permafrost.${key}`), symbol };
}

export function PermafrostModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.what")}</p>
      <p>{p("model.warmth_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I_t &= \frac{P}{\pi}\,\big(A\sin a + T_m\,a\big) \\ \cos a &= -\frac{T_m}{A} \end{aligned}`}
        reads={p("model.warmth")}
        symbols={[
          symbol("I_t", "It", DEGREE_DAYS),
          symbol("P", "P", "d"),
          symbol("A", "A", "K"),
          symbol("T_m", "Tm", "°C"),
          symbol("a", "a", "rad"),
        ]}
      />
      <p>{p("model.thaw_intro")}</p>
      <Equation
        tex={String.raw`\xi_t = \sqrt{\frac{2\,k_t\,I_t}{L\,\varphi\,\rho}}`}
        reads={p("model.thaw")}
        symbols={[
          symbol(String.raw`\xi_t`, "xi", "m"),
          symbol("k_t", "kt", CONDUCTS),
          symbol("I_t", "It", DEGREE_DAYS),
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\varphi`, "phi"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <p>
        {p("model.to_ice")} <TextLink href={exhibitEntry("ice").path}>{t("experiments.exhibits.ice.title")}</TextLink>
      </p>
      <p>{p("model.below_intro")}</p>
      <Equation
        tex={String.raw`T_u = \frac{1}{P}\left(\frac{k_t}{k_f}\,I_t - n\,I_f\right)`}
        reads={p("model.below")}
        symbols={[
          symbol("T_u", "Tu", "°C"),
          symbol("P", "P", "d"),
          symbol("k_t", "kt", CONDUCTS),
          symbol("k_f", "kf", CONDUCTS),
          symbol("I_t", "It", DEGREE_DAYS),
          symbol("n", "n"),
          symbol("I_f", "If", DEGREE_DAYS),
        ]}
      />
      <p>{p("model.deep_intro")}</p>
      <Equation
        tex={String.raw`z = \xi_t + \frac{K\,(-T_u)}{q}`}
        reads={p("model.deep")}
        symbols={[
          symbol("z", "z", "m"),
          symbol(String.raw`\xi_t`, "xi", "m"),
          symbol("K", "K", CONDUCTS),
          symbol("T_u", "Tu", "°C"),
          symbol("q", "q", "W/m²"),
        ]}
      />
      <p>{p("model.bay")}</p>
      <p>{p("model.time")}</p>
      <p>
        {p("model.to_cellar")}{" "}
        <TextLink href={exhibitEntry("cellar").path}>{t("experiments.exhibits.cellar.title")}</TextLink>
      </p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function PermafrostComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.front_intro")}</p>
      <Equation
        tex={String.raw`L\,\varphi\,\rho\,\frac{\mathrm{d}\xi}{\mathrm{d}t} = k_t\,\frac{T}{\xi}`}
        reads={p("computed.front")}
        symbols={[
          symbol("L", "L", "J/kg"),
          symbol(String.raw`\varphi`, "phi"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\xi`, "x", "m"),
          symbol("t", "t", "s"),
          symbol("k_t", "kt", CONDUCTS),
          symbol("T", "T", "°C"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.numbers")}</p>
    </>
  );
}

export function PermafrostTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.brake")}</p>
      <p>{p("sweet.balance")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SnowChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("snow.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.snow")}</p>
      <p>{p("sweet.soil")}</p>
    </>
  );
}
