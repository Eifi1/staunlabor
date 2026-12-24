/**
 * The text below the play of the mains' frequency: `MainsModel`, `MainsComputed`, `MainsTrick`.
 *
 * Apart from `mains-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `mains-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MassesView } from "./mains-views";
import type { Setup } from "./simulate/mains";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.mains.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.mains.${key}`), symbol };
}

/** The balance of the wheel, and what stays without the second reserve. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{T_a\,P}{f_0}\,\frac{\mathrm{d}x}{\mathrm{d}t} = R_1 + R_2 - k\,P\,x - \Delta P`}
        reads={p("model.balance")}
        symbols={[
          symbol("x", "x", "Hz"),
          symbol("t", "t", "s"),
          symbol("T_a", "Ta", "s"),
          symbol("P", "P", "GW"),
          symbol("f_0", "f0", "Hz"),
          symbol(String.raw`\Delta P`, "dP", "GW"),
          symbol("k", "k", "1/Hz"),
          symbol("R_1", "R1", "GW"),
          symbol("R_2", "R2", "GW"),
        ]}
      />
      <p>{p("model.balance_numbers")}</p>
      <p>{p("model.reserve_intro")}</p>
      <Equation
        tex={String.raw`x = -\frac{\Delta P}{\lambda}, \qquad \lambda = \frac{R}{0.2\ \text{Hz}} + k\,P`}
        reads={p("model.stays")}
        symbols={[
          symbol("x", "x", "Hz"),
          symbol(String.raw`\Delta P`, "dP", "GW"),
          symbol(String.raw`\lambda`, "lambda", "GW/Hz"),
          symbol("R", "R", "GW"),
          symbol("k", "k", "1/Hz"),
          symbol("P", "P", "GW"),
        ]}
      />
      <p>{p("model.stays_numbers")}</p>
    </>
  );
}

export function MainsModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <BalanceEquations />
      <Equation
        tex={String.raw`\frac{\mathrm{d}R_2}{\mathrm{d}t} = -\frac{\lambda\,x}{T_N}`}
        reads={p("model.second")}
        symbols={[
          symbol("R_2", "R2", "GW"),
          symbol(String.raw`\lambda`, "lambda", "GW/Hz"),
          symbol("x", "x", "Hz"),
          symbol("T_N", "TN", "s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.clock_intro")}</p>
      <Equation
        tex={String.raw`\tau = \frac{f_0 - \bar f}{f_0}\,t`}
        reads={p("model.clock")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("f_0", "f0", "Hz"),
          symbol(String.raw`\bar f`, "fbar", "Hz"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.clock_numbers")}</p>
      <p>{p("model.real")}</p>
      <p>
        {p("model.governor")}{" "}
        <TextLink href={exhibitEntry("governor").path}>{t("experiments.exhibits.governor.title")}</TextLink>
      </p>
    </>
  );
}

export function MainsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}R_1}{\mathrm{d}t} = \frac{-R\,x/0.2\ \text{Hz} - R_1}{1\ \text{s}}, \qquad \left|\frac{\mathrm{d}R_1}{\mathrm{d}t}\right| \le \frac{R}{T_R}, \qquad |R_1| \le R`}
        reads={p("computed.first")}
        symbols={[
          symbol("R_1", "R1", "GW"),
          symbol("R", "R", "GW"),
          symbol("T_R", "TR", "s"),
          symbol("x", "x", "Hz"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MainsTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.lamp")}</p>
      <p>{p("sweet.masses")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MassesView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.masses_caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
