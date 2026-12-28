/**
 * The text below the play of why ice cream is creamy: `IcecreamModel`, `IcecreamComputed`, `IcecreamTrick`.
 *
 * Apart from `icecream-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `icecream-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HourView } from "./icecream-views";
import type { Setup } from "./simulate/icecream";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.icecream.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.icecream.${key}`), symbol };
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

export function IcecreamModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.answer")}</p>
      <p>{p("model.liquid")}</p>
      <p>{p("model.stirred")}</p>
      <Equation
        tex={String.raw`N = \frac{6\,m}{\pi\,\rho_E\,D^3}`}
        reads={p("model.number")}
        symbols={[
          symbol("N", "N", "1/g"),
          symbol("m", "m", "g/g"),
          symbol(String.raw`\rho_E`, "rhoE", "g/µm³"),
          symbol("D", "D", "µm"),
        ]}
      />
      <p>{p("model.ripening")}</p>
      <Equation
        tex={String.raw`D^3 = D_0^3 + K\,t`}
        reads={p("model.cube")}
        symbols={[symbol("D", "D", "µm"), symbol("D_0", "D0", "µm"), symbol("K", "K", "µm³/h"), symbol("t", "t", "h")]}
      />
      <p>{p("model.felt")}</p>
      <Linked text={p("model.link_saltice")} exhibit="saltice" />
      <Linked text={p("model.link_crystalgrow")} exhibit="crystalgrow" />
    </>
  );
}

export function IcecreamComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.mix")}</p>
      <Equation
        tex={String.raw`T = -\Delta T_S\!\left(\tfrac{100\,z}{W}\right) - \frac{2.37\,M}{W}`}
        reads={p("computed.freezing")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol(String.raw`\Delta T_S`, "dTS", "K"),
          symbol("z", "z", "g"),
          symbol("W", "W", "g"),
          symbol("M", "M", "g"),
        ]}
      />
      <Equation
        tex={String.raw`\rho = \frac{\rho_M}{1 + a}`}
        reads={p("computed.litre")}
        symbols={[symbol(String.raw`\rho`, "rho", "g/L"), symbol(String.raw`\rho_M`, "rhoM", "g/L"), symbol("a", "a")]}
      />
      <p>{p("computed.day")}</p>
      <p>{p("computed.fitted")}</p>
      <p>{p("computed.misses")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** What one warm hour does; `page` is the page's start, whose mix the bars are for. */
export function IcecreamTrick({ page }: { page: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {page && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <HourView page={page} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
    </>
  );
}
