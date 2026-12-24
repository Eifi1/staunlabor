/**
 * The text below the siphon's play: `SiphonModel`, `SiphonComputed`, `SiphonTrick`.
 * The page holds the state and the play, `siphon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Hose } from "./simulate/siphon";
import { CupView, WallView } from "./siphon-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.siphon.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.siphon.${key}`), symbol };
}

export function SiphonModel() {
  const { p, symbol } = useWords();
  const v = symbol("v", "v", "m/s");
  const g = symbol("g", "g", "m/s²");
  const h = symbol("h", "h", "m");
  const f = symbol("f", "f");
  const bore = symbol("D", "D", "m");
  const rho = symbol(String.raw`\rho`, "rho", "kg/m³");
  const air = symbol("p_0", "p0", "Pa");
  const rise = symbol("H", "H", "m");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v_0 = \sqrt{2\,g\,h}`}
        reads={p("model.free")}
        symbols={[symbol("v_0", "v0", "m/s"), g, h]}
      />
      <p>{p("model.friction_intro")}</p>
      <Equation
        tex={String.raw`g\,h = \frac{v^2}{2}\left(1 + f\,\frac{L}{D}\right)`}
        reads={p("model.friction")}
        symbols={[g, h, v, f, symbol("L", "L", "m"), bore]}
      />
      <Equation
        tex={String.raw`\begin{gathered} f = \max\!\left(\frac{64}{\mathrm{Re}},\ \frac{0.3164}{\mathrm{Re}^{1/4}}\right), \\[0.4em] \mathrm{Re} = \frac{\rho\,v\,D}{\eta} \end{gathered}`}
        reads={p("model.factor")}
        symbols={[f, symbol(String.raw`\mathrm{Re}`, "Re"), rho, v, bore, symbol(String.raw`\eta`, "eta", "Pa·s")]}
      />
      <p>{p("model.crest_intro")}</p>
      <Equation
        tex={String.raw`p = p_0 - \rho\,g\,H - \frac{\rho\,v^2}{2}\left(1 + f\,\frac{L_1}{D}\right)`}
        reads={p("model.crest")}
        symbols={[symbol("p", "p", "Pa"), air, rho, g, rise, v, f, symbol("L_1", "L1", "m"), bore]}
      />
      <Equation
        tex={String.raw`H_{\max} = \frac{p_0 - p_v}{\rho\,g}`}
        reads={p("model.limit")}
        symbols={[symbol(String.raw`H_{\max}`, "Hmax", "m"), air, symbol("p_v", "pv", "Pa"), rho, g]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.chamber")}</p>
      <p>{p("model.beyond")}</p>
    </>
  );
}

export function SiphonComputed() {
  const { p, symbol } = useWords();
  const v = symbol("v", "v", "m/s");
  return (
    <>
      <p>{p("computed.speed")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}h}{\mathrm{d}t} = -\frac{a}{A}\,v(h)`}
        reads={p("computed.level")}
        symbols={[symbol("h", "h", "m"), symbol("t", "t", "s"), symbol("a", "a", "m²"), symbol("A", "A", "m²"), v]}
      />
      <p>{p("computed.boils_intro")}</p>
      <Equation
        tex={String.raw`\frac{v^2}{2}\left(1 + f\,\frac{L_1}{D}\right) = \frac{p_0 - p_v}{\rho} - g\,H`}
        reads={p("computed.boils")}
        symbols={[
          v,
          symbol("f", "f"),
          symbol("L_1", "L1", "m"),
          symbol("D", "D", "m"),
          symbol("p_0", "p0", "Pa"),
          symbol("p_v", "pv", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SiphonTrick({ hose }: { hose: Hose | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.air")}</p>
      {hose && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WallView hose={hose} />
          <figcaption className="text-center text-caption text-muted">{p("wall.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.dispute")}</p>
      <p>{p("sweet.cup")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CupView />
        <figcaption className="text-center text-caption text-muted">{p("cup.caption")}</figcaption>
      </figure>
    </>
  );
}
