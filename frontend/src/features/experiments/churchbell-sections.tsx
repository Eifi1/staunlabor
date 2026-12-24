/**
 * The text below the play of the note the bell does not have:
 * `ChurchbellModel`, `ChurchbellComputed`, `ChurchbellTrick`.
 *
 * Apart from `churchbell-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `churchbell-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RowsView } from "./churchbell-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.churchbell.${part}.${key}`),
    s: (key: string) => t(`experiments.churchbell.symbols.${key}`),
  };
}

/** Other exhibits this one leans on. */
const NEAR: readonly Exhibit[] = ["timbre", "consonance", "vacuum"];

export function ChurchbellModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`f_1 : f_2 : f_3 \approx 2 : 3 : 4`}
        reads={m("row")}
        symbols={[{ tex: String.raw`f_1, f_2, f_3`, meaning: s("f123"), unit: "Hz" }]}
      />
      <Equation
        tex={String.raw`f_S = \frac{f_1}{2}`}
        reads={m("half")}
        symbols={[
          { tex: "f_S", meaning: s("fS"), unit: "Hz" },
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
        ]}
      />
      <p>{m("founders")}</p>
      <p>{m("freiburg")}</p>
      <p>{m("size")}</p>
      <p>{m("minor")}</p>
      <p>
        {m("links")}{" "}
        {NEAR.map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function ChurchbellComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \left|\,1200 \log_2 \tfrac{f_2}{f_1} - 1200 \log_2 \tfrac{3}{2}\,\right| &\le 75 \\ \left|\,1200 \log_2 \tfrac{f_3}{f_1} - 1200\,\right| &\le 75 \end{aligned}`}
        reads={m("fits")}
        symbols={[{ tex: String.raw`f_1, f_2, f_3`, meaning: s("f123"), unit: "Hz" }]}
      />
      <p>{m("region")}</p>
      <Equation
        tex={String.raw`L(t) = L_0 + 20 \log_{10}(0.6)\,\frac{t}{\tau}`}
        reads={m("level")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "L_0", meaning: s("L0"), unit: "dB" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("strengths")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function ChurchbellTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.churchbell.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-3xl space-y-1" data-no-dock>
        <RowsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.churchbell.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.churchbell.sweet.ear")}</p>
    </>
  );
}
