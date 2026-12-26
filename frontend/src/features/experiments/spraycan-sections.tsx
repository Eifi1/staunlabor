/**
 * The text below the play of a spray can growing cold: `SpraycanModel`, `SpraycanComputed`, `SpraycanTrick`.
 *
 * Apart from `spraycan-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `spraycan-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Can } from "./simulate/spraycan";
import { FillingChart } from "./spraycan-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spraycan.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.spraycan.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function SpraycanTrick({ start }: { start: Can | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.emptier")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FillingChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.filling_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.liquid")}</p>
      <p>{p("sweet.floor")}</p>
    </>
  );
}

export function SpraycanModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`L\,\Delta m = C\,\Delta T`}
        reads={p("model.balance")}
        symbols={[
          symbol("L", "L", "J/g"),
          symbol(String.raw`\Delta m`, "dm", "g"),
          symbol("C", "C", "J/K"),
          symbol(String.raw`\Delta T`, "dT", "K"),
        ]}
      />
      <Equation
        tex={String.raw`C = m\,c + m_\mathrm{s}\,c_\mathrm{s}`}
        reads={p("model.capacity")}
        symbols={[
          symbol("m", "m", "g"),
          symbol("c", "c", "J/(g·K)"),
          symbol(String.raw`m_\mathrm{s}`, "ms", "g"),
          symbol(String.raw`c_\mathrm{s}`, "cs", "J/(g·K)"),
        ]}
      />
      <Linked text={p("model.to_clay")} to="claycooler" />
      <p>{p("model.pressure")}</p>
      <Linked text={p("model.to_pump")} to="heatpump" />
      <Equation
        tex={String.raw`\Delta m_\mathrm{v} = \Delta m\,\frac{\rho_\mathrm{v}}{\rho_\mathrm{l} - \rho_\mathrm{v}}`}
        reads={p("model.liquid")}
        symbols={[
          symbol(String.raw`\Delta m_\mathrm{v}`, "dmv", "g"),
          symbol(String.raw`\Delta m`, "dm_liquid", "g"),
          symbol(String.raw`\rho_\mathrm{v}`, "rho_v", "g/L"),
          symbol(String.raw`\rho_\mathrm{l}`, "rho_l", "g/L"),
        ]}
      />
      <p>{p("model.outside")}</p>
      <p>{p("model.frost")}</p>
      <Linked text={p("model.to_dew")} to="fogmirror" />
    </>
  );
}

export function SpraycanComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}E}{\mathrm{d}t} = K\,(T_\mathrm{a} - T) - \dot m\,h`}
        reads={p("computed.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("t", "t", "s"),
          symbol("K", "K", "W/K"),
          symbol(String.raw`T_\mathrm{a}`, "Ta", "°C"),
          symbol("T", "T", "°C"),
          symbol(String.raw`\dot m`, "flow", "g/s"),
          symbol("h", "h", "J/g"),
        ]}
      />
      <p>{p("computed.tables")}</p>
      <p>{p("computed.nozzle")}</p>
      <Equation
        tex={String.raw`t_{1/2} = \ln 2\;\frac{C}{K}`}
        reads={p("computed.half")}
        symbols={[symbol(String.raw`t_{1/2}`, "half", "s"), symbol("C", "C", "J/K"), symbol("K", "K", "W/K")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
