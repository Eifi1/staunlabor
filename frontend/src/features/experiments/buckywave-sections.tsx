/**
 * The text below the play on the football that is a wave: `BuckywaveModel`, `BuckywaveComputed`, `BuckywaveTrick`. The page holds the state
 * and the play, `buckywave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./buckywave-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.buckywave.${part}.${key}`);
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

/** The wavelength, and where the grating sends it. */
function WaveEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{h}{m\,v}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "pm" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`x_n = n\,\frac{\lambda\,L}{d}`}
        reads={m("stripes")}
        symbols={[
          { tex: "x_n", meaning: s("x"), unit: "µm" },
          { tex: "n", meaning: s("n") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "nm" },
        ]}
      />
    </>
  );
}

/** What a slit's width and unequal speeds do to the stripes. */
function BlurEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`P_n = \left(\frac{\sin u}{u}\right)^{\!2}, \quad u = \frac{\pi\,n\,a}{d}`}
        reads={m("width")}
        symbols={[
          { tex: "P_n", meaning: s("P") },
          { tex: "u", meaning: s("u"), unit: "rad" },
          { tex: "a", meaning: s("a"), unit: "nm" },
          { tex: "d", meaning: s("d"), unit: "nm" },
        ]}
      />
      <p>{m("speeds")}</p>
      <Equation
        tex={String.raw`\ell = \lambda\,\frac{v}{\Delta v}`}
        reads={m("reach")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "pm" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
        ]}
      />
    </>
  );
}

export function BuckywaveModel() {
  const m = useWords("model");
  return (
    <>
      <WaveEquations />
      <BlurEquations />
      <p>{m("alone")}</p>
      <Linked text={m("to_electrons")} to="electrons" />
    </>
  );
}

export function BuckywaveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("sum")}</p>
      <Equation
        tex={String.raw`K = \frac{P_\text{max} - P_\text{min}}{P_\text{max} + P_\text{min}}`}
        reads={c("contrast")}
        symbols={[
          { tex: "K", meaning: s("K") },
          { tex: String.raw`P_\text{max}`, meaning: s("Pmax") },
          { tex: String.raw`P_\text{min}`, meaning: s("Pmin") },
        ]}
      />
      <p>{c("setup")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BuckywaveTrick() {
  const { t } = useTranslation();
  const sweet = useWords("sweet");
  return (
    <>
      <p>{sweet("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.buckywave.trick.caption")}
        </figcaption>
      </figure>
      <p>{sweet("near")}</p>
      <p>{sweet("football")}</p>
    </>
  );
}
