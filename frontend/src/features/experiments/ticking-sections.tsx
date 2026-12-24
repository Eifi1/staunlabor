/**
 * The text below the play of what makes something tick: `TickingModel`, `TickingComputed`,
 * `TickingTrick`.
 *
 * Apart from `ticking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `ticking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { figures, type Setup } from "./simulate/ticking";
import { GoalsView } from "./ticking-views";

/** The exhibits that tick in their own way, and the one that swings without a threshold. */
const RELATED = ["geyser", "firefly", "nerve", "escapement", "circuit"] as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ticking.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.ticking.${key}`), symbol };
}

/** The store that heads for a goal, and its two goals. */
function StoreEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tau\,\frac{\mathrm{d}v}{\mathrm{d}t} = g - v`}
        reads={p("model.filling")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("v", "v", "V"),
          symbol("g", "g", "V"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} g_\mathrm{d} &= V_\mathrm{s}, & \tau_\mathrm{d} &= R\,C \\ g_\mathrm{h} &= V_\mathrm{s}\,\frac{r}{R + r}, & \tau_\mathrm{h} &= \frac{R\,r}{R + r}\,C \end{aligned}`}
        reads={p("model.goals")}
        symbols={[
          symbol(String.raw`g_\mathrm{d}`, "gd", "V"),
          symbol(String.raw`g_\mathrm{h}`, "gl", "V"),
          symbol(String.raw`\tau_\mathrm{d}`, "taud", "s"),
          symbol(String.raw`\tau_\mathrm{h}`, "taul", "s"),
          symbol(String.raw`V_\mathrm{s}`, "Vs", "V"),
          symbol("R", "R", "Ω"),
          symbol("r", "r", "Ω"),
          symbol("C", "C", "F"),
        ]}
      />
    </>
  );
}

/** One beat, and when there is one at all. */
function BeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} T = {}&\tau_\mathrm{d}\,\ln\frac{g_\mathrm{d} - V_1}{g_\mathrm{d} - V_2} \\ &+ \tau_\mathrm{h}\,\ln\frac{V_2 - g_\mathrm{h}}{V_1 - g_\mathrm{h}} \end{aligned}`}
        reads={p("model.period")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("V_1", "lo", "V"),
          symbol("V_2", "hi", "V"),
          symbol(String.raw`g_\mathrm{d}`, "gd", "V"),
          symbol(String.raw`g_\mathrm{h}`, "gl", "V"),
          symbol(String.raw`\tau_\mathrm{d}`, "taud", "s"),
          symbol(String.raw`\tau_\mathrm{h}`, "taul", "s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`g_\mathrm{h} < V_1 < V_2 < g_\mathrm{d}`}
        reads={p("model.condition")}
        symbols={[
          symbol(String.raw`g_\mathrm{h}`, "gl", "V"),
          symbol("V_1", "lo", "V"),
          symbol("V_2", "hi", "V"),
          symbol(String.raw`g_\mathrm{d}`, "gd", "V"),
        ]}
      />
      <p>{p("model.heart")}</p>
      <p>{p("model.pulses")}</p>
    </>
  );
}

/** Van der Pol's equation, and how long its swing takes at either end. */
function PolEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.pol_intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}^2x}{\mathrm{d}t^2} - \mu\,(1 - x^2)\,\frac{\mathrm{d}x}{\mathrm{d}t} + x = 0`}
        reads={p("model.pol")}
        symbols={[symbol("x", "x"), symbol("t", "tpol"), symbol(String.raw`\mu`, "mu")]}
      />
      <Equation
        tex={String.raw`T \approx \begin{cases} 2\pi & \mu \ll 1 \\ (3 - 2\ln 2)\,\mu & \mu \gg 1 \end{cases}`}
        reads={p("model.limits")}
        symbols={[symbol("T", "Tp"), symbol(String.raw`\mu`, "mu")]}
      />
      <p>{p("model.pol_numbers")}</p>
    </>
  );
}

export function TickingModel() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <StoreEquations />
      <BeatEquations />
      <PolEquations />
      <p>{p("model.real")}</p>
      <p>{p("model.more")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {RELATED.map((exhibit) => (
          <li key={exhibit}>
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

export function TickingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`v(t + h) = g + \big(v(t) - g\big)\,e^{-h/\tau}`}
        reads={p("computed.exact")}
        symbols={[
          symbol("v", "v", "V"),
          symbol("g", "g", "V"),
          symbol("h", "h", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TickingTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GoalsView setup={start} shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("goals.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.slower")}</p>
    </>
  );
}
