/**
 * The text below the standby page's play: `StandbypowerModel`, `StandbypowerComputed`, `StandbypowerTrick`.
 *
 * Apart from `standbypower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `standbypower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/standbypower";
import { PowerChart } from "./standbypower-views";

const WARMING = String.raw`\Delta T`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.standbypower.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.standbypower.${key}`), symbol };
}

export function StandbypowerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E = P\,t`}
        reads={p("model.energy")}
        symbols={[symbol("E", "E", "J"), symbol("P", "P", "W"), symbol("t", "t", "s")]}
      />
      <p>{p("model.unit")}</p>
      <Equation
        tex={String.raw`Q = m\,c\,\Delta T`}
        reads={p("model.water")}
        symbols={[
          symbol("Q", "Q", "J"),
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
          symbol(WARMING, "dT", "K"),
        ]}
      />
      <p>{p("model.homes")}</p>
      <p>{p("model.limits")}</p>
    </>
  );
}

export function StandbypowerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`E = n\,P\,(t_\text{d} - t_\text{u})\,d`}
        reads={p("computed.standby")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("n", "n"),
          symbol("P", "P", "W"),
          symbol(String.raw`t_\text{d}`, "td", "s"),
          symbol(String.raw`t_\text{u}`, "tu", "s"),
          symbol("d", "d"),
        ]}
      />
      <Equation
        tex={String.raw`m = \dot m\,t`}
        reads={p("computed.shower")}
        symbols={[symbol("m", "m", "kg"), symbol(String.raw`\dot m`, "flow", "kg/s"), symbol("t", "t", "s")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the three things by power and time, and what one watt could boil. */
export function StandbypowerTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "pedal" | "lumens" | "heatpump") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PowerChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.time")}</p>
      <Equation
        tex={String.raw`m = \frac{P\,t}{c\,\Delta T}`}
        reads={p("sweet.cup")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("P", "P", "W"),
          symbol("t", "t", "s"),
          symbol("c", "c", "J/(kg·K)"),
          symbol(WARMING, "dT", "K"),
        ]}
      />
      <p>{p("sweet.both")}</p>
      <p>
        {p("sweet.links")} {link("pedal")}, {link("lumens")}, {link("heatpump")}
      </p>
    </>
  );
}
