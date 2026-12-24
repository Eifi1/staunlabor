/**
 * The text below the play about half seats: `SeatsModel`, `SeatsComputed`,
 * `SeatsTrick`.
 *
 * Apart from `seats-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `seats-views.tsx` the
 * drawings that stand here.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { BiasView, CantonsView, StatesView } from "./seats-views";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.seats.${part}.${key}`);
};

function Drawn({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      {children}
      <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
    </figure>
  );
}

export function SeatsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const share = { tex: "q_i", meaning: s("q") };
  const votes = { tex: "v_i", meaning: s("v") };
  const seats = { tex: "s_i", meaning: s("s") };
  return (
    <>
      <Equation
        tex={String.raw`q_i = \frac{v_i}{V}\,h`}
        reads={m("share")}
        symbols={[share, votes, { tex: "V", meaning: s("V") }, { tex: "h", meaning: s("h") }]}
      />
      <Equation
        tex={String.raw`s_i = \lfloor q_i \rfloor + e_i, \quad e_i \in \{0, 1\}`}
        reads={m("remainder")}
        symbols={[seats, { tex: String.raw`\lfloor q_i \rfloor`, meaning: s("down") }, { tex: "e_i", meaning: s("e") }]}
      />
      <Equation
        tex={String.raw`\frac{v_i}{s_i + 1} \,, \qquad \frac{v_i}{2 s_i + 1}`}
        reads={m("quotients")}
        symbols={[votes, { tex: "s_i", meaning: s("so_far") }]}
      />
      <Equation
        tex={String.raw`b_k = \frac{1}{2} \left( \sum_{i=k}^{4} \frac{1}{i} - 1 \right)`}
        reads={m("bias")}
        symbols={[
          { tex: "b_k", meaning: s("b") },
          { tex: "k", meaning: s("k") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <Drawn caption={m("bias_caption")}>
        <BiasView />
      </Drawn>
      <p>{m("outside")}</p>
      <p>{m("swiss")}</p>
      <p>{m("council")}</p>
      <Drawn caption={m("cantons_caption")}>
        <CantonsView />
      </Drawn>
      <p>{m("basel")}</p>
    </>
  );
}

export function SeatsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("sizes")}</p>
      <Equation
        tex={String.raw`v_i\,d_j > v_j\,d_i`}
        reads={c("crosswise")}
        symbols={[
          { tex: "v_i, v_j", meaning: s("two") },
          { tex: "d_i, d_j", meaning: s("d") },
        ]}
      />
      <p>{c("random")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: why one seat more can cost a list one, and what the rules that never do so pay for it. */
export function SeatsTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("growth")}</p>
      <Drawn caption={w("states_caption")}>
        <StatesView />
      </Drawn>
      <p>{w("overtaken")}</p>
      <p>{w("one_by_one")}</p>
      <p>{w("proof")}</p>
    </>
  );
}
