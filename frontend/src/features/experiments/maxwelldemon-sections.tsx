/**
 * The text below the play of the molecules' doorman: `MaxwelldemonModel`, `MaxwelldemonComputed`, `MaxwelldemonTrick`. The page
 * holds the state and the play, `maxwelldemon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CourseChart } from "./maxwelldemon-views";

/** The price of a wiped note, the worth of the sorting, and where the sorting ends. */
function Equations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.maxwelldemon.model.${key}`);
  const s = (key: string) => t(`experiments.maxwelldemon.symbols.${key}`);
  const k = { tex: "k", meaning: s("k"), unit: "J/K" };
  const T0 = { tex: "T_0", meaning: s("T0"), unit: "K" };
  return (
    <>
      <Equation
        tex={String.raw`Q \ge n \cdot k\,T_0 \ln 2`}
        reads={m("price")}
        symbols={[{ tex: "Q", meaning: s("Q"), unit: "J" }, { tex: "n", meaning: s("n") }, k, T0]}
      />
      <Equation
        tex={String.raw`\begin{gathered} W = T_0\,\Delta S \\[4pt] \Delta S = -k \sum_{i} N_i \ln \frac{30\,T_i}{N_i\,T_0} \end{gathered}`}
        reads={m("worth")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: String.raw`\Delta S`, meaning: s("dS"), unit: "J/K" },
          k,
          { tex: "N_i", meaning: s("Ni") },
          { tex: "T_i", meaning: s("Ti"), unit: "K" },
          T0,
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T_{\mathrm r} = T_0\,(1 + \theta) \\[4pt] T_{\mathrm l} = T_0 \left(1 - \frac{\theta}{e^{\theta} - 1}\right) \end{gathered}`}
        reads={m("ends")}
        symbols={[
          { tex: String.raw`T_{\mathrm r}`, meaning: s("Tr"), unit: "K" },
          { tex: String.raw`T_{\mathrm l}`, meaning: s("Tl"), unit: "K" },
          T0,
          { tex: String.raw`\theta`, meaning: s("theta") },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["entropy", "to_entropy"],
    ["heatpump", "to_heatpump"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.maxwelldemon.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function MaxwelldemonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.maxwelldemon.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equations />
      <p>{m("measured")}</p>
      <p>{m("disputed")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function MaxwelldemonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.maxwelldemon.computed.${key}`);
  return (
    <>
      <p>{c("gas")}</p>
      <p>{c("steps")}</p>
      <p>{c("starts")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MaxwelldemonTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.maxwelldemon.sweet.${key}`);
  return (
    <>
      <p>{w("notes")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CourseChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("wipe")}</p>
      <p>{w("answer")}</p>
    </>
  );
}
