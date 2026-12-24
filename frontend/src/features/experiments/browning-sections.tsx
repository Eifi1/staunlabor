/**
 * The text below the bowls' play: `BrowningModel`, `BrowningComputed`, `BrowningTrick`.
 *
 * Apart from `browning-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `browning-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ActivityChart, HelpersChart } from "./browning-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/browning";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.browning.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.browning.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function BrowningModel() {
  const { p, symbol } = useWords();
  const shade = symbol(String.raw`\Delta E`, "shade");
  const extent = symbol("B", "extent");
  const rate = symbol("k", "rate", "1/min");
  const speed = symbol("s", "speed");
  const hold = symbol("t_h", "hold", "min");
  const time = symbol("t", "time", "min");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta E = B\,\bigl(1 - e^{-k\,t}\bigr)`}
        reads={p("model.bare")}
        symbols={[shade, extent, rate, time]}
      />
      <p>{p("model.bare_numbers")}</p>
      <Equation
        tex={String.raw`t_h = \frac{A}{s\,k\,P}`}
        reads={p("model.hold")}
        symbols={[hold, symbol("A", "vitamin", "mmol"), symbol("P", "phenol", "mmol"), rate, speed]}
      />
      <p>{p("model.hold_numbers")}</p>
      <Equation
        tex={String.raw`s = \frac{a(\mathrm{pH})}{a(\mathrm{pH}_0)}`}
        reads={p("model.speed")}
        symbols={[
          speed,
          symbol("a", "activity"),
          symbol(String.raw`\mathrm{pH}`, "ph"),
          symbol(String.raw`\mathrm{pH}_0`, "ph_apple"),
        ]}
      />
      <p>{p("model.speed_numbers")}</p>
      <Equation
        tex={String.raw`\Delta E = B\,\bigl(1 - e^{-s\,k\,(t - t_h)}\bigr), \quad t > t_h`}
        reads={p("model.after")}
        symbols={[shade, extent, speed, rate, time, hold]}
      />
      <p>{p("model.apples")}</p>
    </>
  );
}

export function BrowningComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`[\mathrm{K^+}] + [\mathrm{H^+}] = \sum_i c_i\,z_i(\mathrm{pH})`}
        reads={p("computed.balance")}
        symbols={[
          symbol(String.raw`[\mathrm{K^+}]`, "potassium", "mol/l"),
          symbol(String.raw`[\mathrm{H^+}]`, "hydrogen", "mol/l"),
          symbol("c_i", "acid", "mol/l"),
          symbol("z_i", "charge"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BrowningTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  const shown = start && figures(start);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.two")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HelpersChart setup={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("helpers.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.acid")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ActivityChart shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("activity.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.slice")}</p>
      <Linked text={p("sweet.enzyme")} exhibit="enzyme" />
      <Linked text={p("sweet.buffer")} exhibit="buffer" />
    </>
  );
}
