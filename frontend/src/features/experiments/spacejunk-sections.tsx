/**
 * The text below the space junk's play: `SpacejunkModel`, `SpacejunkComputed`, `SpacejunkTrick`. The page
 * (`spacejunk-page.tsx`) holds the state and the play, `spacejunk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Shell } from "./simulate/spacejunk";
import { ThresholdChart } from "./spacejunk-views";

/** Where junk comes from and where it goes. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spacejunk.model.${key}`);
  const s = (key: string) => t(`experiments.spacejunk.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}F}{\mathrm{d}t} &= \frac{N_0\,v}{U}\left(\sigma_i N^2 + \sigma_f N F\right) \\ &\quad - \frac{F}{\tau} \end{aligned}`}
        reads={m("balance")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "N", meaning: s("N") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "U", meaning: s("U"), unit: "m³" },
          { tex: String.raw`\sigma_i`, meaning: s("si"), unit: "m²" },
          { tex: String.raw`\sigma_f`, meaning: s("sf"), unit: "m²" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("square")}</p>
      <Equation
        tex={String.raw`\tau = \frac{W\,d\,(m/A)}{a\,\varrho\,c_D\,v_0}`}
        reads={m("lifetime")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "m/A", meaning: s("mA"), unit: "kg/m²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c_D", meaning: s("cD") },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "W", meaning: s("W") },
        ]}
      />
      <p>{m("air")}</p>
      <Equation
        tex={String.raw`F_\infty = N\,\frac{\sigma_i}{\sigma_f}\,\frac{R}{1 - R} \qquad (R < 1)`}
        reads={m("ceiling")}
        symbols={[
          { tex: String.raw`F_\infty`, meaning: s("Finf") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** Where to read on: two other things that breed, and why a satellite stays up at all. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["epidemic", "to_epidemic"],
    ["reactor", "to_reactor"],
    ["orbit", "to_orbit"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.spacejunk.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SpacejunkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.spacejunk.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <p>{m("then")}</p>
      <p>{m("today")}</p>
      <Neighbours />
    </>
  );
}

export function SpacejunkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.spacejunk.computed.${key}`);
  const s = (key: string) => t(`experiments.spacejunk.symbols.${key}`);
  return (
    <>
      <p>{c("linear")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F(t) &= F(0)\,e^{kt} + Q\,\frac{e^{kt} - 1}{k} \\ k &= \frac{R - 1}{\tau}, \qquad Q = \frac{N_0\,v\,\sigma_i N^2}{U} \end{aligned}`}
        reads={c("solution")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "k", meaning: s("k"), unit: "1/s" },
          { tex: "Q", meaning: s("Q"), unit: "1/s" },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("stretches")}</p>
      <p>{c("compared")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpacejunkTrick({ shell }: { shell: Shell }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.spacejunk.sweet.${key}`);
  const s = (key: string) => t(`experiments.spacejunk.symbols.${key}`);
  return (
    <>
      <p>{w("one")}</p>
      <p>{w("crash")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThresholdChart shell={shell} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.spacejunk.limit.caption")}
        </figcaption>
      </figure>
      <Equation
        tex={String.raw`R = \frac{N_0\,v\,\sigma_f N\,\tau}{U} = \frac{N}{N_c}`}
        reads={w("offspring")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\sigma_f`, meaning: s("sf"), unit: "m²" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "U", meaning: s("U"), unit: "m³" },
          { tex: "N_c", meaning: s("Nc") },
        ]}
      />
      <p>{w("slow")}</p>
    </>
  );
}
