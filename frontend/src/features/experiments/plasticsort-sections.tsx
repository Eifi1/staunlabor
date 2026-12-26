/**
 * The text below the play of the plastics sorted in a tub: `PlasticsortModel`, `PlasticsortComputed`, `PlasticsortTrick`.
 *
 * Apart from `plasticsort-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `plasticsort-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LineView } from "./plasticsort-views";
import { figures, type Tub } from "./simulate/plasticsort";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.plasticsort.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.plasticsort.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function PlasticsortModel() {
  const { p, symbol } = useWords();
  const plastic = symbol(String.raw`\rho_\mathrm{K}`, "rho_K", "g/cm³");
  const bath = symbol(String.raw`\rho_\mathrm{B}`, "rho_B", "g/cm³");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\rho_\mathrm{K} < \rho_\mathrm{B}`}
        reads={p("model.floats")}
        symbols={[plastic, bath]}
      />
      <p>{p("model.kinds")}</p>
      <p>{p("model.bubble_intro")}</p>
      <Equation
        tex={String.raw`a = \frac{\rho_\mathrm{K}}{\rho_\mathrm{B}} - 1`}
        reads={p("model.bubble")}
        symbols={[symbol("a", "a"), plastic, bath]}
      />
      <p>{p("model.talc_intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{\rho} = \frac{w}{\rho_\mathrm{T}} + \frac{1 - w}{\rho_\mathrm{PP}}`}
        reads={p("model.talc")}
        symbols={[
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("w", "w"),
          symbol(String.raw`\rho_\mathrm{T}`, "rho_T", "g/cm³"),
          symbol(String.raw`\rho_\mathrm{PP}`, "rho_PP", "g/cm³"),
        ]}
      />
      <p>{p("model.plant")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="heavywater" />, <ExhibitLink to="diver" />, <ExhibitLink to="sorting" />
      </p>
    </>
  );
}

export function PlasticsortComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\rho_\mathrm{B} = \rho_0 + (\rho_1 - \rho_0)\,\frac{x - x_0}{x_1 - x_0}`}
        reads={p("computed.bath")}
        symbols={[
          symbol(String.raw`\rho_\mathrm{B}`, "rho_B", "g/cm³"),
          symbol("x", "x", "%"),
          symbol(String.raw`x_0,\ x_1`, "x01", "%"),
          symbol(String.raw`\rho_0,\ \rho_1`, "rho01", "g/cm³"),
        ]}
      />
      <Equation
        tex={String.raw`v = \sqrt{\frac{4\,|\rho_\mathrm{K} - \rho_\mathrm{B}|\,g\,d}{3\,c\,\rho_\mathrm{B}}}`}
        reads={p("computed.speed")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol(String.raw`\rho_\mathrm{K}`, "rho_K", "g/cm³"),
          symbol(String.raw`\rho_\mathrm{B}`, "rho_B", "g/cm³"),
          symbol("g", "g", "m/s²"),
          symbol("d", "d", "m"),
          symbol("c", "c"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The four baths of the trick: alcohol, plain water, weak and strong brine. */
const BATHS: readonly Tub[] = [
  { additive: "alcohol", share_pct: 40, talc_pct: 0 },
  { additive: "salt", share_pct: 0, talc_pct: 0 },
  { additive: "salt", share_pct: 7.9, talc_pct: 0 },
  { additive: "salt", share_pct: 14, talc_pct: 0 },
];

export function PlasticsortTrick() {
  const { p, symbol } = useWords();
  const cuts = BATHS.map((tub) => figures(tub).bath_g_cm3);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <LineView pieces={figures(BATHS[1]).pieces} cuts={cuts} numbered />
        <figcaption className="text-center text-caption text-muted">{p("cuts_caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`G \le n + 1`}
        reads={p("sweet.groups")}
        symbols={[symbol("G", "G"), symbol("n", "n")]}
      />
      <p>{p("sweet.stuck")}</p>
    </>
  );
}
