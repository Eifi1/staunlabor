/**
 * The text below the bow's play: `BowModel`, `BowComputed`, `BowTrick`.
 *
 * Apart from `bow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `bow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { MassChart } from "./bow-views";
import type { Setup } from "./simulate/bow";

export function BowModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bow.model.${key}`);
  const s = (key: string) => t(`experiments.bow.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`W = \int_0^{D} F(x)\,\mathrm{d}x`}
        reads={m("stored")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "F(x)", meaning: s("F"), unit: "N" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("stored_numbers")}</p>
      <Equation
        tex={String.raw`W = \tfrac12\,(m + K)\,v^2`}
        reads={m("balance")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "K", meaning: s("K"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("balance_numbers")}</p>
      <Equation
        tex={String.raw`\varepsilon = \frac{m}{m + K}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "K", meaning: s("K"), unit: "kg" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <p>{m("kinds")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function BowComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bow.computed.${key}`);
  const s = (key: string) => t(`experiments.bow.symbols.${key}`);
  return (
    <>
      <p>{c("curves")}</p>
      <Equation
        tex={String.raw`\Delta t = \frac{2\,\Delta x}{v_1 + v_2}`}
        reads={c("slices")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
          { tex: "v_1", meaning: s("v1"), unit: "m/s" },
          { tex: "v_2", meaning: s("v2"), unit: "m/s" },
        ]}
      />
      <p>{c("slices_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\vec v}{\mathrm{d}t} = \vec g - \kappa\,|\vec v|\,\vec v`}
        reads={c("flight")}
        symbols={[
          { tex: String.raw`\vec v`, meaning: s("vec"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
        ]}
      />
      <p>{c("flight_numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BowTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bow.sweet.${key}`);
  return (
    <>
      <p>{s("javelin")}</p>
      <p>{s("hand")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MassChart start={start} />
          <figcaption className="text-center text-caption text-muted">{s("mass_caption")}</figcaption>
        </figure>
      )}
      <p>{s("light")}</p>
    </>
  );
}
