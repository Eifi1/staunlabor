/**
 * The text below the play of "Why mountains have roots": `IcebergModel`,
 * `IcebergComputed`, `IcebergTrick`.
 *
 * `iceberg-page.tsx` holds the state and the play, `iceberg-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { RaftView } from "./iceberg-views";
import type { Block } from "./simulate/iceberg";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.iceberg.model.${key}`),
    c: (key: string) => t(`experiments.iceberg.computed.${key}`),
    s: (key: string) => t(`experiments.iceberg.symbols.${key}`),
  };
}

/** What several formulas share, each symbol with its meaning and unit. */
function useSymbols() {
  const { s } = useWords();
  return {
    h: { tex: "h", meaning: s("h"), unit: "m" },
    b: { tex: "b", meaning: s("b"), unit: "m" },
    rho: { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    under: { tex: String.raw`\rho_\mathrm{u}`, meaning: s("under"), unit: "kg/m³" },
    mantle: { tex: String.raw`\rho_\mathrm{M}`, meaning: s("mantle"), unit: "kg/m³" },
    dent: { tex: "d", meaning: s("d"), unit: "m" },
    tau: { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
    t: { tex: "t", meaning: s("t"), unit: "s" },
  };
}

/** Afloat: how deep the root goes, and what a slice off the top does. */
function FloatEquations() {
  const { m, s } = useWords();
  const { h, b, rho, under } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`(h + b)\,\rho = b\,\rho_\mathrm{u} \quad\Rightarrow\quad b = h\,\frac{\rho}{\rho_\mathrm{u} - \rho}`}
        reads={m("balance")}
        symbols={[h, b, rho, under]}
      />
      <p>{m("balance_numbers")}</p>
      <Equation
        tex={String.raw`\frac{b}{h + b} = \frac{\rho}{\rho_\mathrm{u}}`}
        reads={m("share")}
        symbols={[h, b, rho, under]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`\Delta h = e\left(1 - \frac{\rho}{\rho_\mathrm{u}}\right)`}
        reads={m("slice")}
        symbols={[
          { tex: String.raw`\Delta h`, meaning: s("dh"), unit: "m" },
          { tex: "e", meaning: s("e"), unit: "m" },
          rho,
          under,
        ]}
      />
      <p>{m("slice_numbers")}</p>
      <p>{m("valleys")}</p>
    </>
  );
}

/** The mantle's time, the ice sheet's dent and how the land comes out of it. */
function TimeEquations() {
  const { m, s } = useWords();
  const { mantle, dent, tau, t } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\tau = \frac{4\pi\,\eta}{\rho_\mathrm{M}\,g\,\lambda}`}
        reads={m("time")}
        symbols={[
          tau,
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          mantle,
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("time_numbers")}</p>
      <Equation
        tex={String.raw`d = H\,\frac{\rho_\mathrm{E}}{\rho_\mathrm{M}}`}
        reads={m("dent")}
        symbols={[
          dent,
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: String.raw`\rho_\mathrm{E}`, meaning: s("ice"), unit: "kg/m³" },
          mantle,
        ]}
      />
      <p>{m("dent_numbers")}</p>
      <Equation
        tex={String.raw`v = \frac{d}{\tau}\,e^{-t/\tau}`}
        reads={m("rise")}
        symbols={[{ tex: "v", meaning: s("v"), unit: "m/s" }, dent, tau, t]}
      />
      <p>{m("rise_numbers")}</p>
    </>
  );
}

/** The real Alps, and Pratt's other way to balance. */
function RealMountains() {
  const { m, s } = useWords();
  const { h } = useSymbols();
  return (
    <>
      <p>{m("alps")}</p>
      <p>{m("alps_rise")}</p>
      <Equation
        tex={String.raw`\rho_1 = \rho\,\frac{c}{c + h}`}
        reads={m("pratt")}
        symbols={[
          { tex: String.raw`\rho_1`, meaning: s("rho1"), unit: "kg/m³" },
          { tex: String.raw`\rho`, meaning: s("rho_flat"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m" },
          h,
        ]}
      />
      <p>{m("pratt_numbers")}</p>
    </>
  );
}

export function IcebergModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <FloatEquations />
      <TimeEquations />
      <RealMountains />
    </>
  );
}

export function IcebergComputed() {
  const { c, s } = useWords();
  const { tau, t } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}w}{\mathrm{d}t} = -\frac{w}{\tau} \quad\Rightarrow\quad w(t) = w_0\,e^{-t/\tau}`}
        reads={c("equation")}
        symbols={[{ tex: "w", meaning: s("w"), unit: "m" }, { tex: "w_0", meaning: s("w0"), unit: "m" }, tau, t]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function IcebergTrick({ mountain }: { mountain: Block | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.iceberg.sweet.trick")}</p>
      <p>{t("experiments.iceberg.sweet.numbers")}</p>
      {mountain && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RaftView density={mountain.density} under={mountain.under} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.iceberg.sweet.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
