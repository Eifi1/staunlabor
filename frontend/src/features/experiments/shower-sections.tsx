/**
 * The text below the shower's play: `ShowerModel`, `ShowerComputed`, `ShowerTrick`.
 * The page holds the state and the play, `shower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./shower-views";
import { figures, type Shower } from "./simulate/shower";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shower.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.shower.${key}`), symbol };
}

export function ShowerModel() {
  const { p, symbol } = useWords();
  const late = symbol(String.raw`\tau`, "tau", "s");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tau = \frac{V}{Q}`}
        reads={p("model.delay")}
        symbols={[late, symbol("V", "V", "l"), symbol("Q", "Q", "l/s")]}
      />
      <Equation
        tex={String.raw`T(t) = u(t - \tau)`}
        reads={p("model.felt")}
        symbols={[symbol("T", "T", "°C"), symbol("u", "u", "°C"), symbol("t", "t", "s"), late]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}t} = -k\,(T - T^*)`}
        reads={p("model.hand")}
        symbols={[
          symbol("u", "u", "°C"),
          symbol("t", "t", "s"),
          symbol("k", "k", "1/s"),
          symbol("T", "T", "°C"),
          symbol("T^*", "wish", "°C"),
        ]}
      />
      <p>{p("model.together")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}x}{\mathrm{d}t}(t) = -k\,x(t - \tau)`}
        reads={p("model.equation")}
        symbols={[symbol("x", "x", "°C"), symbol("t", "t", "s"), symbol("k", "k", "1/s"), late]}
      />
      <p>{p("model.first_order")}</p>
      <p>{p("model.limits")}</p>
      <p>{p("model.numbers")}</p>
    </>
  );
}

export function ShowerComputed() {
  const { p, symbol } = useWords();
  const late = symbol(String.raw`\tau`, "tau", "s");
  return (
    <>
      <p>{p("computed.loop")}</p>
      <p>{p("computed.root_intro")}</p>
      <Equation
        tex={String.raw`\lambda = -k\,e^{-\lambda\tau}`}
        reads={p("computed.root")}
        symbols={[symbol(String.raw`\lambda`, "lambda", "1/s"), symbol("k", "k", "1/s"), late]}
      />
      <p>{p("computed.period")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}u}{\mathrm{d}t}(t) = -k\,\bigl(T(t) + u(t) - u(t - \tau) - T^*\bigr)`}
        reads={p("computed.remembers")}
        symbols={[
          symbol("u", "u", "°C"),
          symbol("T", "T", "°C"),
          symbol("t", "t", "s"),
          late,
          symbol("k", "k", "1/s"),
          symbol("T^*", "wish", "°C"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShowerTrick({ shower }: { shower: Shower | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {shower && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shower={shower} patient={Math.floor(figures(shower).patient * 1000) / 1000} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.ways")}</p>
      <p>{p("sweet.elsewhere")}</p>
    </>
  );
}
