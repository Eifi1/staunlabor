/**
 * The text below the play of the two doors' page: `RevolvingdoorModel`, `RevolvingdoorComputed`, `RevolvingdoorTrick`.
 *
 * Apart from `revolvingdoor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `revolvingdoor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MeasuredChart } from "./revolvingdoor-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.revolvingdoor.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.revolvingdoor.${key}`), symbol };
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

export function RevolvingdoorModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q = \frac{C}{3}\,W H\,\sqrt{g' H} \\ g' = g\,\frac{\Delta T}{T} \end{gathered}`}
        reads={p("model.open")}
        symbols={[
          symbol("Q", "Q", "m³/s"),
          symbol("C", "C"),
          symbol("W", "W", "m"),
          symbol("H", "H", "m"),
          symbol("g'", "gp", "m/s²"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.stairwell")}</p>
      <p>{p("model.drum")}</p>
      <Equation
        tex={String.raw`V = \frac{V_D}{2} \cdot \frac{\varepsilon}{2 - \varepsilon}`}
        reads={p("model.half_turn")}
        symbols={[symbol("V", "V", "m³"), symbol("V_D", "VD", "m³"), symbol(String.raw`\varepsilon`, "eps")]}
      />
      <p>{p("model.speed")}</p>
      <Linked text={p("model.link_draft")} exhibit="chimneydraft" />
    </>
  );
}

export function RevolvingdoorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.level")}</p>
      <Equation
        tex={String.raw`v(y) = \sqrt{2 g'\,|z - y|}`}
        reads={p("computed.speed")}
        symbols={[symbol("v(y)", "v", "m/s"), symbol("g'", "gp", "m/s²"), symbol("z", "z", "m"), symbol("y", "y", "m")]}
      />
      <p>{p("computed.passage")}</p>
      <Equation
        tex={String.raw`\varepsilon = 1 - e^{-Q_K\,t/V_K}`}
        reads={p("computed.bay")}
        symbols={[
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("Q_K", "QK", "m³/s"),
          symbol("t", "t", "s"),
          symbol("V_K", "VK", "m³"),
        ]}
      />
      <Equation
        tex={String.raw`P = \rho\,c_p\,\Delta T\,\dot V`}
        reads={p("computed.heat")}
        symbols={[
          symbol("P", "P", "W"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol(String.raw`\dot V`, "Vdot", "m³/s"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <MeasuredChart />
        <figcaption className="text-center text-caption text-muted">{p("measured.caption")}</figcaption>
      </figure>
      <p>{p("computed.ours")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RevolvingdoorTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.tight")}</p>
      <p>{p("sweet.crowd")}</p>
      <p>{p("sweet.mit")}</p>
      <p>{p("sweet.history")}</p>
      <Linked text={p("sweet.link_bridge")} exhibit="thermalbridge" />
    </>
  );
}
