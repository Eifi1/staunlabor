/**
 * The text below the play of the wind without a fan: `IonwindModel`, `IonwindComputed`, `IonwindTrick`.
 *
 * Apart from `ionwind-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `ionwind-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./ionwind-views";
import { figures, type Blower } from "./simulate/ionwind";

/** The symbols every formula here draws on, each with its meaning and unit. */
function useSymbols() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.ionwind.symbols.${key}`),
    unit,
  });
  return {
    I: symbol("I", "I", "A"),
    mu: symbol(String.raw`\mu`, "mu", "m²/(V·s)"),
    eps: symbol(String.raw`\varepsilon_0`, "eps", "F/m"),
    V: symbol("V", "V", "V"),
    V0: symbol("V_0", "V0", "V"),
    d: symbol("d", "d", "m"),
    A: symbol("A", "A", "m²"),
    F: symbol("F", "F", "N"),
    v: symbol("v", "v", "m/s"),
    rho: symbol(String.raw`\rho`, "rho", "kg/m³"),
    P: symbol("P", "P", "W"),
    eta: symbol(String.raw`\eta`, "eta"),
    e: symbol("e", "e", "C"),
    m: symbol("m", "m", "kg"),
    pair: symbol(String.raw`p_\text{air}`, "pair", "N·s"),
    pvac: symbol(String.raw`p_\text{vac}`, "pvac", "N·s"),
  };
}

export function IonwindModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ionwind.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`I = \frac{9\,\mu\,\varepsilon_0\,(V - V_0)^2}{8\,d^3}\,A`}
        reads={m("current")}
        symbols={[s.I, s.mu, s.eps, s.V, s.V0, s.d, s.A]}
      />
      <Equation tex={String.raw`F = \frac{I\,d}{\mu}`} reads={m("push")} symbols={[s.F, s.I, s.d, s.mu]} />
      <Equation tex={String.raw`v = \sqrt{\frac{2\,F}{\rho\,A}}`} reads={m("wind")} symbols={[s.v, s.F, s.rho, s.A]} />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = I\,V, \qquad \frac{F}{P} = \frac{d}{\mu\,V} \\[4pt] \eta = \frac{F\,v}{2\,P} \end{gathered}`}
        reads={m("cost")}
        symbols={[s.P, s.I, s.V, s.F, s.d, s.mu, s.eta, s.v]}
      />
      <p>{m("cost_numbers")}</p>
      <p>{m("measured")}</p>
    </>
  );
}

export function IonwindComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ionwind.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\frac{F}{A} = \frac{9\,\varepsilon_0}{8}\left(\frac{V - V_0}{d}\right)^2`}
        reads={c("pressure")}
        symbols={[s.F, s.A, s.eps, s.V, s.V0, s.d]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function IonwindTrick({ start }: { start: Blower | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.ionwind.sweet.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.ionwind.trick.caption")}
          </figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`p_\text{air} = \frac{e\,d}{\mu}, \qquad p_\text{vac} = \sqrt{2\,e\,m\,V}`}
        reads={w("ion")}
        symbols={[s.pair, s.pvac, s.e, s.d, s.mu, s.m, s.V]}
      />
      <p>{w("price")}</p>
      <p>{w("plane")}</p>
      <p>
        {w("links")}{" "}
        <TextLink href={exhibitEntry("iondrive").path}>{t("experiments.exhibits.iondrive.title")}</TextLink>
      </p>
    </>
  );
}
