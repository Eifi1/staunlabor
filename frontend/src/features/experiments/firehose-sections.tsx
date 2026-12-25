/**
 * The text below the play of the hose that takes three people: `FirehoseModel`, `FirehoseComputed`, `FirehoseTrick`.
 *
 * Apart from `firehose-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `firehose-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./firehose-views";
import type { Nozzle } from "./simulate/firehose";

/** Where to read on: the push that lifts a bottle, and the hose nobody holds. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["rocket", "to_rocket"],
    ["hose", "to_hose"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.firehose.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** The jet's momentum a second, and the pressure that gives its speed. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.firehose.model.${key}`);
  const s = (key: string) => t(`experiments.firehose.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`R = \rho\,Q\,v = \frac{\rho\,Q^2}{A_2}`}
        reads={m("push")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "A_2", meaning: s("A2"), unit: "m²" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <p>{m("speed_intro")}</p>
      <Equation
        tex={String.raw`p = \frac{\rho}{2}\left(v^2 - v_1^2\right), \qquad A_1\,v_1 = A_2\,v`}
        reads={m("speed")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "v_1", meaning: s("v1"), unit: "m/s" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{2\,p\,A_2}{1 - (A_2/A_1)^2}`}
        reads={m("twice")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "A_2", meaning: s("A2"), unit: "m²" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
        ]}
      />
      <p>{m("twice_numbers")}</p>
    </>
  );
}

export function FirehoseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.firehose.model.${key}`);
  const s = (key: string) => t(`experiments.firehose.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <p>{m("hose_intro")}</p>
      <Equation
        tex={String.raw`T = p\,A_1 + \frac{\rho\,Q^2}{A_1}`}
        reads={m("tension")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "A_1", meaning: s("A1"), unit: "m²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
        ]}
      />
      <p>{m("shut")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function FirehoseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.firehose.computed.${key}`);
  const s = (key: string) => t(`experiments.firehose.symbols.${key}`);
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`x = \frac{R}{n}\cdot\frac{h}{m\,g}`}
        reads={c("lean")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "n", meaning: s("n") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FirehoseTrick({ start }: { start: Nozzle | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.firehose.sweet.trick")}</p>
      <p>{t("experiments.firehose.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.firehose.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.firehose.sweet.three")}</p>
    </>
  );
}
