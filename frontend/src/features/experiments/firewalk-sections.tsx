/**
 * The text below the play of the page on embers underfoot: `FirewalkModel`, `FirewalkComputed`, `FirewalkTrick`.
 *
 * Apart from `firewalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `firewalk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeatChart } from "./firewalk-views";
import type { Setup } from "./simulate/firewalk";

const EFFUSIVITY = "W·s½/(m²·K)";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.firewalk.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.firewalk.${key}`), symbol };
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

export function FirewalkModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`e = \sqrt{k\,\varrho\,c}`}
        reads={p("model.effusivity")}
        symbols={[
          symbol("e", "e", EFFUSIVITY),
          symbol("k", "k", "W/(m·K)"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("c", "c", "J/(kg·K)"),
        ]}
      />
      <p>{p("model.poor")}</p>
      <Equation
        tex={String.raw`T_m = \frac{e_1 T_1 + e_2 T_2}{e_1 + e_2}`}
        reads={p("model.touching")}
        symbols={[
          symbol("T_m", "Tm", "°C"),
          symbol("T_1", "T1", "°C"),
          symbol("T_2", "T2", "°C"),
          symbol("e_1", "e1", EFFUSIVITY),
          symbol("e_2", "e2", EFFUSIVITY),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`Q = 2\,e_2\,(T_m - T_2)\sqrt{\frac{t}{\pi}}`}
        reads={p("model.heat")}
        symbols={[
          symbol("Q", "Q", "J/m²"),
          symbol("e_2", "e2", EFFUSIVITY),
          symbol("T_m", "Tm", "°C"),
          symbol("T_2", "T2", "°C"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.share")}</p>
      <p>{p("model.depth")}</p>
    </>
  );
}

export function FirewalkComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= T_2 + (T_m - T_2) \\ &\quad\cdot\operatorname{erfc}\frac{x}{2\sqrt{\alpha\,t}} \end{aligned}`}
        reads={p("computed.profile")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_2", "T2", "°C"),
          symbol("T_m", "Tm", "°C"),
          symbol(String.raw`\operatorname{erfc}`, "erfc"),
          symbol("x", "x", "m"),
          symbol(String.raw`\alpha`, "alpha", "m²/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\delta \approx 2\sqrt{\alpha\,t}, \quad \alpha = \frac{k}{\varrho\,c}`}
        reads={p("computed.reach")}
        symbols={[
          symbol(String.raw`\delta`, "delta", "m"),
          symbol(String.raw`\alpha`, "alpha", "m²/s"),
          symbol("t", "t", "s"),
          symbol("k", "k", "W/(m·K)"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("c", "c", "J/(kg·K)"),
        ]}
      />
      <p>{p("computed.ember")}</p>
      <p>{p("computed.others")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.tested")}</p>
    </>
  );
}

export function FirewalkTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <HeatChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.burns")}</p>
      <p>{p("sweet.london")}</p>
      <Linked text={p("sweet.link_contact")} exhibit="contact" />
      <Linked text={p("sweet.link_sauna")} exhibit="sauna" />
    </>
  );
}
