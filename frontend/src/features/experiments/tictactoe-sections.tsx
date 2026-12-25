/**
 * The text below the play of the opponent who never loses: `TictactoeModel` (what an end is worth, the largest and the smallest,
 * and when a branch is cut), `TictactoeComputed` (the games counted, who only guesses) and `TictactoeTrick`.
 *
 * Apart from `tictactoe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the game,
 * `tictactoe-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TreeView } from "./tictactoe-views";

const OTHERS: readonly Exhibit[] = ["nim", "perceptron", "turing"];

export function TictactoeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.tictactoe.model.${key}`);
  const s = (key: string) => t(`experiments.tictactoe.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`V = \begin{cases} 1 + f & \times \\ 0 & - \\ -(1 + f) & \circ \end{cases}`}
        reads={m("end")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\times,\ -,\ \circ`, meaning: s("ends") },
        ]}
      />
      <Equation
        tex={String.raw`V = \begin{cases} \max_i V_i & \times \\ \min_i V_i & \circ \end{cases}`}
        reads={m("minimax")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "V_i", meaning: s("Vi") },
          { tex: String.raw`\times,\ \circ`, meaning: s("movers") },
        ]}
      />
      <p>{m("least_bad")}</p>
      <Equation
        tex={String.raw`\alpha \ge \beta`}
        reads={m("cut")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <p>{m("draw")}</p>
      <p>{m("bigger")}</p>
      <p>{m("history")}</p>
      <p>
        {m("others")}{" "}
        {OTHERS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function TictactoeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tictactoe.computed.${key}`);
  const s = (key: string) => t(`experiments.tictactoe.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N = \sum_{i=1}^{Z} N_i`}
        reads={c("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "N_i", meaning: s("Ni") },
          { tex: "Z", meaning: s("Z") },
        ]}
      />
      <p>{c("cost")}</p>
      <Equation
        tex={String.raw`W = m\,\overline{W} + (1 - m)\,\overline{W}_{\text{b}}`}
        reads={c("guess")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\overline{W}`, meaning: s("Wall") },
          { tex: String.raw`\overline{W}_{\text{b}}`, meaning: s("Wbest") },
        ]}
      />
      <p>{c("results")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TictactoeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tictactoe.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TreeView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tictactoe.sweet.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.tictactoe.sweet.answer")}</p>
    </>
  );
}
