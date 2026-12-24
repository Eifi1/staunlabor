/**
 * The text below the play of yellow without yellow: `MetamerModel`, `MetamerComputed`, `MetamerTrick`.
 *
 * Apart from `metamer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `metamer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GamutView } from "./metamer-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.metamer.${part}.${key}`);
}

function ToExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>;
}

export function MetamerModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`L = \sum_\lambda P(\lambda)\,\bar l(\lambda)`}
        reads={m("sum")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\bar l`, meaning: s("lbar") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>{m("metamer")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r\,L_R + g\,L_G + b\,L_B &= L \\ r\,M_R + g\,M_G + b\,M_B &= M \\ r\,S_R + g\,S_G + b\,S_B &= S \end{aligned}`}
        reads={m("three")}
        symbols={[
          { tex: "r, g, b", meaning: s("rgb") },
          { tex: "L_R, M_R, S_R", meaning: s("lamp") },
          { tex: "L, M, S", meaning: s("LMS") },
        ]}
      />
      <p>{m("negative")}</p>
      <p>{m("two")}</p>
      <p>
        {m("sodium")} <ToExhibit exhibit="sodium" />
      </p>
      <p>
        {m("shadows")} <ToExhibit exhibit="shadows" />
      </p>
    </>
  );
}

export function MetamerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("data")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= 40.02\,X + 70.76\,Y - 8.08\,Z \\ M &= -22.63\,X + 116.53\,Y \\ &\quad + 4.57\,Z \\ S &= 91.82\,Z \end{aligned}`}
        reads={c("cones")}
        symbols={[
          { tex: "L, M, S", meaning: s("answers") },
          { tex: "X, Y, Z", meaning: s("XYZ") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} x &= \frac{X}{X + Y + Z} \\[8pt] y &= \frac{Y}{X + Y + Z} \end{aligned}`}
        reads={c("place")}
        symbols={[
          { tex: "x, y", meaning: s("xy") },
          { tex: "X, Y, Z", meaning: s("XYZ") },
        ]}
      />
      <p>{c("lamps")}</p>
      <p>{c("solve")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MetamerTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("lemon")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GamutView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("every")}</p>
    </>
  );
}
