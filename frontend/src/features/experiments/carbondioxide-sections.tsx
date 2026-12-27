/**
 * The text below the play on the gas that swallows heat: `CarbondioxideModel`, `CarbondioxideComputed`, `CarbondioxideTrick`.
 *
 * Apart from `carbondioxide-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `carbondioxide-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ModesView } from "./carbondioxide-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.carbondioxide.${part}.${key}`);
}

/** The symbols more than one formula has. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    charge: { tex: "q", meaning: s("q"), unit: "C" },
    mass: { tex: "M", meaning: s("M"), unit: "kg" },
    light: { tex: "c", meaning: s("c"), unit: "m/s" },
    strength: { tex: "S", meaning: s("S"), unit: "m" },
    note: { tex: String.raw`\tilde\nu`, meaning: s("nu"), unit: "1/m" },
  };
}

export function CarbondioxideModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const { s, charge, mass, light, strength, note } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \omega_\mathrm{b}^2 &= \frac{2\,k_\mathrm{b}}{m_\mathrm{O}}\Bigl(1 + \frac{2\,m_\mathrm{O}}{m_\mathrm{C}}\Bigr) \\ \omega_\mathrm{g}^2 &= \frac{k - k'}{m_\mathrm{O}}\Bigl(1 + \frac{2\,m_\mathrm{O}}{m_\mathrm{C}}\Bigr) \\ \omega_\mathrm{s}^2 &= \frac{k + k'}{m_\mathrm{O}} \end{aligned}`}
        reads={m("springs")}
        symbols={[
          {
            tex: String.raw`\omega_\mathrm{b}, \omega_\mathrm{g}, \omega_\mathrm{s}`,
            meaning: s("omegas"),
            unit: "1/s",
          },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "k'", meaning: s("kp"), unit: "N/m" },
          { tex: String.raw`k_\mathrm{b}`, meaning: s("kb"), unit: "N/m" },
          { tex: String.raw`m_\mathrm{O}, m_\mathrm{C}`, meaning: s("masses"), unit: "kg" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("isotope")}</p>
      <Equation
        tex={String.raw`S = \frac{g\,(2\,q)^2}{12\,\varepsilon_0\,c^2\,M}`}
        reads={m("charge")}
        symbols={[
          strength,
          { tex: "g", meaning: s("g") },
          charge,
          { tex: String.raw`\varepsilon_0`, meaning: s("eps"), unit: "F/m" },
          light,
          mass,
        ]}
      />
      <p>{m("charge_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P &= 2\pi\,S\,B \\ B &= \frac{2\,h\,c^2\,\tilde\nu^3}{e^{h c \tilde\nu/(k_\mathrm{B} T)} - 1} \end{aligned}`}
        reads={m("heat")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          strength,
          { tex: "B", meaning: s("B"), unit: "W/(m²·sr·m⁻¹)" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          light,
          note,
          { tex: String.raw`k_\mathrm{B}`, meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("heat_numbers")}</p>
      <p>{m("air")}</p>
      <p>{m("others")}</p>
      <p>
        {m("links")}{" "}
        <TextLink href={exhibitEntry("greenhouse").path}>{t("experiments.exhibits.greenhouse.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("coupled").path}>{t("experiments.exhibits.coupled.title")}</TextLink>
      </p>
    </>
  );
}

export function CarbondioxideComputed() {
  const c = useWords("computed");
  const { s, charge, mass } = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\ddot x + \gamma\,\dot x + \omega_0^2\,x = \frac{2\,q\,E}{M}\cos\omega t`}
        reads={c("driven")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "1/s" },
          charge,
          { tex: "E", meaning: s("E"), unit: "V/m" },
          mass,
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CarbondioxideTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ModesView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.carbondioxide.modes_view.caption")}
        </figcaption>
      </figure>
      <p>{w("weak")}</p>
      <p>{w("on")}</p>
    </>
  );
}
