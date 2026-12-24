/**
 * The text below the play of the dance that shows the way: `WaggleModel`,
 * `WaggleComputed`, `WaggleTrick`.
 *
 * Apart from `waggle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `waggle-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TurnView } from "./waggle-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.waggle.${part}.${key}`);
}

export function WaggleModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\alpha = \beta - A`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{m("sun")}</p>
      <Equation
        tex={String.raw`t = \begin{cases} 0.29 + 1.43\,d & d \le 1.03 \\ 1.08 + 0.67\,d & d > 1.03 \end{cases}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`s = 2\,D\,\sin\frac{\sigma}{2}`}
        reads={m("aside")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "D", meaning: s("D") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("arrive")}</p>
      <p>{m("proof")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function WaggleComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`\tan A = \frac{-\sin H}{\tan\delta\,\cos\varphi - \sin\varphi\,\cos H}`}
        reads={c("azimuth")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "H", meaning: s("H") },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{c("spread")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WaggleTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("up")}</p>
      <p>{w("turn")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TurnView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("speed")}</p>
      <p>{w("clock")}</p>
    </>
  );
}
