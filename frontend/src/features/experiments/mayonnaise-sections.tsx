/**
 * The text below the mayonnaise play: `MayonnaiseModel`, `MayonnaiseComputed`, `MayonnaiseTrick`. The page holds the state and
 * the play, `mayonnaise-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LitresChart } from "./mayonnaise-views";
import type { Bowl } from "./simulate/mayonnaise";

/** The coat's reach, the pressed drops' stiffness and the water's limit. */
function BowlEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mayonnaise.model.${key}`);
  const s = (key: string) => t(`experiments.mayonnaise.symbols.${key}`);
  return (
    <>
      <p>{m("coat")}</p>
      <Equation
        tex={String.raw`D = \frac{6\,V\,\Gamma}{m}`}
        reads={m("coat_reads")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "g/m²" },
          { tex: "m", meaning: s("m"), unit: "g" },
        ]}
      />
      <p>{m("press")}</p>
      <Equation
        tex={String.raw`G = 1.6\,\varphi\,(\varphi - 0.64)\,\frac{\gamma}{R}`}
        reads={m("press_reads")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "Pa" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "N/m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`V_{\max} = \frac{0.84}{0.16}\,V_{\mathrm w}`}
        reads={m("ceiling_reads")}
        symbols={[
          { tex: String.raw`V_{\max}`, meaning: s("Vmax"), unit: "mL" },
          { tex: String.raw`V_{\mathrm w}`, meaning: s("Vw"), unit: "mL" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["soap", "to_soap"],
    ["packing", "to_packing"],
    ["ketchup", "to_ketchup"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.mayonnaise.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function MayonnaiseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mayonnaise.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BowlEquations />
      <p>{m("broken")}</p>
      <Neighbours />
    </>
  );
}

export function MayonnaiseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mayonnaise.computed.${key}`);
  const s = (key: string) => t(`experiments.mayonnaise.symbols.${key}`);
  return (
    <>
      <p>{c("merging")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm d d}{\mathrm d t} = \frac{d}{3}\left(1 - \frac{d}{D}\right)`}
        reads={c("merging_reads")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "t", meaning: s("t") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MayonnaiseTrick({ start }: { start: Bowl }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.mayonnaise.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LitresChart bowl={start} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("rule")}</p>
    </>
  );
}
