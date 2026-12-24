/**
 * The text below the play of "The jet that bends": `PolarwaterModel`,
 * `PolarwaterComputed`, `PolarwaterTrick`.
 *
 * `polarwater-page.tsx` holds the state and the play, `polarwater-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./polarwater-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.polarwater.${part}.${key}`);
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

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    charge: { tex: "q/m", meaning: s("charge"), unit: "C/kg" },
    field: { tex: "E", meaning: s("field"), unit: "V/m" },
    eps0: { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
    eps: { tex: String.raw`\varepsilon`, meaning: s("eps") },
    rho: { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    r: { tex: "r", meaning: s("r"), unit: "m" },
  };
}

/** The two pulls: on the dipoles and on the charge. */
function PullEquations() {
  const m = useWords("model");
  const { s, charge, field, eps0, eps, rho, r } = useSymbols();
  return (
    <>
      <Linked text={m("dipole")} exhibit="molecules" />
      <Equation
        tex={String.raw`a_\text{D} = 6\varepsilon_0\,\frac{\varepsilon - 1}{\varepsilon + 2}\,\frac{E^2}{\rho\,r}`}
        reads={m("dipole_pull")}
        symbols={[{ tex: String.raw`a_\text{D}`, meaning: s("a_dipole"), unit: "m/s²" }, eps0, eps, field, rho, r]}
      />
      <p>{m("dipole_numbers")}</p>
      <Equation
        tex={String.raw`a_\text{L} = \frac{q}{m}\,E`}
        reads={m("charge_pull")}
        symbols={[{ tex: String.raw`a_\text{L}`, meaning: s("a_charge"), unit: "m/s²" }, charge, field]}
      />
      <Equation
        tex={String.raw`\frac{q}{m} = S\,\frac{k\,E_0}{\rho}`}
        reads={m("charge")}
        symbols={[
          charge,
          { tex: "S", meaning: s("share") },
          { tex: "k", meaning: s("k"), unit: "C/(V·m²)" },
          { tex: "E_0", meaning: s("E0"), unit: "V/m" },
          rho,
        ]}
      />
      <Linked text={m("charge_numbers")} exhibit="kelvin" />
    </>
  );
}

/** The share of the charge, and how far apart ions come free. */
function IonEquations() {
  const m = useWords("model");
  const { s, eps0, eps } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`S = \frac{t}{t + RC}, \qquad RC = \frac{2\varepsilon_0\,\ell^2}{\sigma\,a^2\,\ln(\ell/a)}`}
        reads={m("share")}
        symbols={[
          { tex: "S", meaning: s("share") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "RC", meaning: s("RC"), unit: "s" },
          eps0,
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "S/m" },
          { tex: String.raw`\ell, a`, meaning: s("thread"), unit: "m" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{e^2}{4\pi\varepsilon_0\,\varepsilon\,k_\text{B}T}`}
        reads={m("ions")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "e", meaning: s("e"), unit: "C" },
          eps0,
          eps,
          { tex: String.raw`k_\text{B}`, meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <Linked text={m("ions_numbers")} exhibit="soap" />
    </>
  );
}

export function PolarwaterModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PullEquations />
      <IonEquations />
      <p>{m("measured")}</p>
      <p>{m("fire")}</p>
    </>
  );
}

export function PolarwaterComputed() {
  const c = useWords("computed");
  const { s, charge, field, eps0, r } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`E = \frac{|Q|}{4\pi\varepsilon_0\,r^2}`}
        reads={c("field")}
        symbols={[field, { tex: "Q", meaning: s("Q"), unit: "C" }, eps0, r]}
      />
      <Equation
        tex={String.raw`\ddot{\vec x} = \vec g + \left(\frac{q}{m}\,E + a_\text{D}\right)\vec n`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\ddot{\vec x}`, meaning: s("acceleration"), unit: "m/s²" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          charge,
          field,
          { tex: String.raw`a_\text{D}`, meaning: s("a_dipole"), unit: "m/s²" },
          { tex: String.raw`\vec n`, meaning: s("n") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PolarwaterTrick() {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.polarwater.chart.caption")}
        </figcaption>
      </figure>
    </>
  );
}
