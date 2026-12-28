/**
 * The text below the play of steering eight minutes late: `DelayedroverModel`, `DelayedroverComputed`, `DelayedroverTrick`.
 *
 * Apart from `delayedrover-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `delayedrover-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WaysChart } from "./delayedrover-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/delayedrover";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.delayedrover.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.delayedrover.${key}`), symbol };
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

export function DelayedroverModel() {
  const { p, symbol } = useWords();
  const tau = symbol(String.raw`\tau`, "tau", "s");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tau = \frac{d}{c}`}
        reads={p("model.delay")}
        symbols={[tau, symbol("d", "d", "km"), symbol("c", "c", "km/s")]}
      />
      <p>{p("model.blind_intro")}</p>
      <Equation
        tex={String.raw`s = v \cdot 2\tau`}
        reads={p("model.blind")}
        symbols={[symbol("s", "s", "m"), symbol("v", "v", "m/s"), tau]}
      />
      <p>{p("model.limit_intro")}</p>
      <Equation
        tex={String.raw`s \le R \;\Rightarrow\; v_{\max} = \frac{R}{2\tau}`}
        reads={p("model.limit")}
        symbols={[symbol("s", "s", "m"), symbol(String.raw`v_{\max}`, "vmax", "m/s"), symbol("R", "R", "m"), tau]}
      />
      <Linked text={p("model.link_shower")} exhibit="shower" />
      <Linked text={p("model.link_mars")} exhibit="mars" />
    </>
  );
}

export function DelayedroverComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.distance_intro")}</p>
      <Equation
        tex={String.raw`d = \left|\,\vec r_M - \vec r_E\,\right|`}
        reads={p("computed.distance")}
        symbols={[
          symbol("d", "d", "km"),
          symbol(String.raw`\vec r_M`, "rM", "km"),
          symbol(String.raw`\vec r_E`, "rE", "km"),
        ]}
      />
      <p>{p("computed.stopgo_intro")}</p>
      <Equation
        tex={String.raw`\bar v = \frac{R}{\dfrac{R}{v} + 2\tau}`}
        reads={p("computed.stopgo")}
        symbols={[
          symbol(String.raw`\bar v`, "vbar", "m/s"),
          symbol("R", "R", "m"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("computed.auto")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DelayedroverTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaysChart setup={start} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.near")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
