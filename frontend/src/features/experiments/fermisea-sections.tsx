/**
 * The text below the play on the Fermi sea in a metal: `FermiseaModel`, `FermiseaComputed`, `FermiseaTrick`. The page holds the state
 * and the play, `fermisea-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./fermisea-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fermisea.${part}.${key}`);
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The edge, and the speed there. */
function EdgeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`E_F = \frac{\hbar^2}{2m}\left(3\pi^2 n\right)^{2/3}`}
        reads={m("edge")}
        symbols={[
          { tex: "E_F", meaning: s("edge"), unit: "J" },
          { tex: "n", meaning: s("density"), unit: "1/m³" },
          { tex: "m", meaning: s("mass"), unit: "kg" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J·s" },
        ]}
      />
      <Equation
        tex={String.raw`v_F = \sqrt{\frac{2E_F}{m}}`}
        reads={m("speed")}
        symbols={[
          { tex: "v_F", meaning: s("top"), unit: "m/s" },
          { tex: "E_F", meaning: s("edge"), unit: "J" },
          { tex: "m", meaning: s("mass"), unit: "kg" },
        ]}
      />
    </>
  );
}

/** How heat softens the edge. */
function FillingEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`f(E) = \frac{1}{e^{(E-\mu)/kT} + 1}`}
      reads={m("filling")}
      symbols={[
        { tex: "f", meaning: s("filled") },
        { tex: "E", meaning: s("energy"), unit: "J" },
        { tex: String.raw`\mu`, meaning: s("middle"), unit: "J" },
        { tex: "k", meaning: s("boltzmann"), unit: "J/K" },
        { tex: "T", meaning: s("kelvin"), unit: "K" },
      ]}
    />
  );
}

/** The heat an electron takes up per degree. */
function HeatEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`c = \frac{\pi^2}{2}\,k\,\frac{kT}{E_F}`}
      reads={m("heat")}
      symbols={[
        { tex: "c", meaning: s("heat"), unit: "J/K" },
        { tex: "k", meaning: s("boltzmann"), unit: "J/K" },
        { tex: "T", meaning: s("kelvin"), unit: "K" },
        { tex: "E_F", meaning: s("edge"), unit: "J" },
      ]}
    />
  );
}

export function FermiseaModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <EdgeEquations />
      <p>{m("numbers")}</p>
      <FillingEquation />
      <p>{m("softened")}</p>
      <HeatEquation />
      <p>{m("heat_numbers")}</p>
      <p>{m("real")}</p>
      <p>{m("current")}</p>
      <Linked text={m("to_bandgap")} to="bandgap" />
    </>
  );
}

export function FermiseaComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\frac{\bar v}{v_F} = \frac34\left(\frac{\mu}{E_F}\right)^{\!2} + \frac{\pi^2}{4}\left(\frac{kT}{E_F}\right)^{\!2}`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\bar v`, meaning: s("mean"), unit: "m/s" },
          { tex: "v_F", meaning: s("top"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("middle"), unit: "J" },
          { tex: "E_F", meaning: s("edge"), unit: "J" },
          { tex: "k", meaning: s("boltzmann"), unit: "J/K" },
          { tex: "T", meaning: s("kelvin"), unit: "K" },
        ]}
      />
      <p>{c("levels")}</p>
      <p>{c("gas")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FermiseaTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.fermisea.trick.caption")}
        </figcaption>
      </figure>
      <Linked text={w("to_periodic")} to="periodic" />
      <Linked text={w("to_whitedwarf")} to="whitedwarf" />
    </>
  );
}
