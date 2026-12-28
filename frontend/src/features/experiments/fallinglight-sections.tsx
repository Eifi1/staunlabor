/**
 * The text below the play of falling light: `FallinglightModel`, `FallinglightComputed`, `FallinglightTrick`.
 *
 * Apart from `fallinglight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `fallinglight-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FlankView } from "./fallinglight-views";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function FallinglightModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fallinglight.model.${key}`);
  const s = (key: string) => t(`experiments.fallinglight.symbols.${key}`);
  const place = [
    { tex: "g", meaning: s("g"), unit: "m/s²" },
    { tex: "h", meaning: s("h"), unit: "m" },
    { tex: "c", meaning: s("c"), unit: "m/s" },
  ];
  return (
    <>
      <p>{m("lift")}</p>
      <Equation
        tex={String.raw`z = \frac{g\,h}{c^2}`}
        reads={m("shift")}
        symbols={[{ tex: "z", meaning: s("z") }, ...place]}
      />
      <p>{m("clocks")}</p>
      <Equation
        tex={String.raw`v = z\,c = \frac{g\,h}{c}`}
        reads={m("undo")}
        symbols={[{ tex: "v", meaning: s("v"), unit: "m/s" }, { tex: "z", meaning: s("z") }, ...place]}
      />
      <p>{m("nuclei")}</p>
      <p>{m("history")}</p>
      <p>{m("raw")}</p>
      <Leads says={m("to_gps")} to="gps" />
      <Leads says={m("to_doppler")} to="doppler" />
      <Leads says={m("to_blackhole")} to="blackhole" />
    </>
  );
}

export function FallinglightComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.fallinglight.computed.${key}`);
  const s = (key: string) => t(`experiments.fallinglight.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`A(\delta) = \frac{D}{1 + (2\delta/W)^2}`}
        reads={c("line")}
        symbols={[
          { tex: String.raw`A(\delta)`, meaning: s("A") },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "D", meaning: s("D") },
          { tex: "W", meaning: s("W") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{N_+ - N_-}{N_+ + N_-} = \frac{A_- - A_+}{2 - A_- - A_+} \\ A_\pm = A(u/c \pm \delta) \end{gathered}`}
        reads={c("counts")}
        symbols={[
          { tex: "N_+, N_-", meaning: s("N") },
          { tex: "A_+, A_-", meaning: s("Apm") },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\delta`, meaning: s("delta") },
        ]}
      />
      <p>{c("chance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FallinglightTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.fallinglight.sweet.answer")}</p>
      <p>{t("experiments.fallinglight.sweet.clock")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FlankView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.fallinglight.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.fallinglight.sweet.flanks")}</p>
    </>
  );
}
