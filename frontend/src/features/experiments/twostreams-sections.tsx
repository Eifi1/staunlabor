/**
 * The text below the play on one tune becoming two: `TwostreamsModel`, `TwostreamsComputed`, `TwostreamsTrick`. The page holds
 * the state and the play, `twostreams-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.twostreams.${part}.${key}`);
}

/** The boundary, and the same boundary read as a tempo. */
function BoundaryEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`I_c = \max\bigl(3,\ 0.15\,(T - 100)\bigr)`}
        reads={m("line")}
        symbols={[
          { tex: "I_c", meaning: s("Ic") },
          { tex: "T", meaning: s("T"), unit: "ms" },
        ]}
      />
      <Equation
        tex={String.raw`T_c = 100 + \frac{I}{0.15}`}
        reads={m("turned")}
        symbols={[
          { tex: "T_c", meaning: s("Tc"), unit: "ms" },
          { tex: "I", meaning: s("I") },
        ]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["cocktail", "to_cocktail"],
    ["neckercube", "to_neckercube"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function TwostreamsModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("two_things")}</p>
      <BoundaryEquations />
      <p>{m("beyond")}</p>
      <p>{m("lower")}</p>
      <p>{m("measured")}</p>
      <p>{m("time")}</p>
      <Neighbours />
    </>
  );
}

export function TwostreamsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`f_h = f_t \cdot 2^{\,I/12}`}
        reads={c("pitch")}
        symbols={[
          { tex: "f_h", meaning: s("fh"), unit: "Hz" },
          { tex: "f_t", meaning: s("ft"), unit: "Hz" },
          { tex: "I", meaning: s("I") },
        ]}
      />
      <p>{c("tones")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TwostreamsTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("rhythm")}</p>
      <p>{w("bach")}</p>
    </>
  );
}
