/**
 * The text below the play of the hand on the wall: `MazeModel` (the islands, the round, the
 * counter, the marks and the walk at random), `MazeComputed` (how many mazes there are and how
 * they are drawn) and `MazeTrick`.
 *
 * Apart from `maze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `maze-views.tsx` and `maze-charts.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./maze-charts";

const OTHERS: readonly Exhibit[] = ["wander", "bridges", "salesman"];

/** The islands, once round with the hand, and the counter. */
function HandEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.maze.model.${key}`);
  const s = (key: string) => t(`experiments.maze.symbols.${key}`);
  return (
    <>
      <Equation
        tex="K = P - C + 1"
        reads={m("islands")}
        symbols={[
          { tex: "K", meaning: s("K") },
          { tex: "P", meaning: s("P") },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <p>{m("islands_numbers")}</p>
      <Equation
        tex="s = 2\,(C - 1)"
        reads={m("round")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <Equation
        tex={String.raw`z = n_\mathrm{L} - n_\mathrm{R} = \pm\frac{360^\circ}{90^\circ} = \pm 4`}
        reads={m("counter")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: String.raw`n_\mathrm{L}`, meaning: s("nL") },
          { tex: String.raw`n_\mathrm{R}`, meaning: s("nR") },
        ]}
      />
      <p>{m("pledge")}</p>
      <p>{m("pledge_in")}</p>
    </>
  );
}

export function MazeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.maze.model.${key}`);
  const s = (key: string) => t(`experiments.maze.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <HandEquations />
      <p>{m("marks")}</p>
      <p>{m("water")}</p>
      <Equation
        tex={String.raw`\bar n_{1\to 2} + \bar n_{2\to 1} = 2\,P\,d`}
        reads={m("random")}
        symbols={[
          { tex: String.raw`\bar n_{1\to 2}`, meaning: s("n12") },
          { tex: String.raw`\bar n_{2\to 1}`, meaning: s("n21") },
          { tex: "P", meaning: s("P") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <p>{m("random_numbers")}</p>
      <p>{m("real")}</p>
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

export function MazeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.maze.computed.${key}`);
  const s = (key: string) => t(`experiments.maze.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N = \frac{1}{a^2}\prod_{(i,j)\neq(0,0)}\left(4 - 2\cos\frac{\pi i}{a} - 2\cos\frac{\pi j}{a}\right)`}
        reads={c("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "a", meaning: s("a") },
          { tex: "i, j", meaning: s("ij") },
        ]}
      />
      <p>{c("kinds")}</p>
      <Equation
        tex={String.raw`p = \frac{8}{\pi^2}\left(1 - \frac{2}{\pi}\right) = 0.2945`}
        reads={c("dead_ends")}
        symbols={[{ tex: "p", meaning: s("p") }]}
      />
      <p>{c("islands")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MazeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.maze.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.maze.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.maze.sweet.answer")}</p>
    </>
  );
}
