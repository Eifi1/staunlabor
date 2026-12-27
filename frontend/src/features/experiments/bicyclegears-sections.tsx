/**
 * The text below the bicycle's gears: `BicyclegearsModel`, `BicyclegearsComputed`, `BicyclegearsTrick`. The page holds the
 * state and the play, `bicyclegears-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LegsView } from "./bicyclegears-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/bicyclegears";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bicyclegears.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What a gear does: metres for force. */
function GearEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`D = \pi\,d\,\frac{z_1}{z_2}`}
        reads={m("development")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "z_1", meaning: s("z1") },
          { tex: "z_2", meaning: s("z2") },
        ]}
      />
      <p>{m("twenty")}</p>
      <Equation
        tex={String.raw`F = \frac{R}{\eta}\,\frac{D}{2\pi L}`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
    </>
  );
}

/** What the road takes and what the legs give. */
function RideEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} R = m g\,(\sin\alpha + C_r\cos\alpha) \\ {} + \tfrac{1}{2}\,\rho\,A\,v^2 \end{gathered}`}
        reads={m("road")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "C_r", meaning: s("Cr") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("legs_intro")}</p>
      <Equation
        tex={String.raw`P = n\,(b - a\,n), \qquad n^* = \frac{b}{2a}`}
        reads={m("legs")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "n", meaning: s("n"), unit: "1/min" },
          { tex: "b", meaning: s("b"), unit: "W·min" },
          { tex: "a", meaning: s("a"), unit: "W·min²" },
          { tex: "n^*", meaning: s("nbest"), unit: "1/min" },
        ]}
      />
    </>
  );
}

export function BicyclegearsModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("answer")}</p>
      <GearEquations />
      <RideEquations />
      <p>{m("numbers")}</p>
      <p>{m("racers")}</p>
      <p>{m("real")}</p>
      <Linked text={m("planetary")} exhibit="planetary" />
      <Linked text={m("pedal")} exhibit="pedal" />
    </>
  );
}

export function BicyclegearsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("balance")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \eta\,(b - a\,n) = \frac{D}{60}\,\big(R_0 + k\,v^2\big) \\ v = \frac{D\,n}{60}, \quad k = \tfrac{1}{2}\,\rho\,A \end{gathered}`}
        reads={c("reads")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "b", meaning: s("b"), unit: "W·min" },
          { tex: "a", meaning: s("a"), unit: "W·min²" },
          { tex: "n", meaning: s("n"), unit: "1/min" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "R_0", meaning: s("R0"), unit: "N" },
          { tex: "k", meaning: s("k"), unit: "kg/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("fit")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's three gears on the start's slope: the start's own, the right one, and the lowest. */
export function BicyclegearsTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  const shown = start && figures(start);
  return (
    <>
      <p>{w("trick")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LegsView setup={start} shown={shown} gears={[0, shown.best, shown.chosen]} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("flat_top")}</p>
    </>
  );
}
