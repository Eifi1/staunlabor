/**
 * The text below the bike in the bend: `LeanoffModel`, `LeanoffComputed`, `LeanoffTrick`. The page holds the state and the
 * play, `leanoff-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./leanoff-views";
import type { Setup } from "./simulate/leanoff";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.leanoff.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LeanoffModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <Equation
        tex={String.raw`\tan\varphi = \frac{v^2}{g\,r}`}
        reads={m("line")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("grip")}</p>
      <p>{m("tyre_intro")}</p>
      <Equation
        tex={String.raw`\mu_0 = \varphi + \arcsin\frac{t\,\sin\varphi}{h - t}`}
        reads={m("tyre")}
        symbols={[
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("body_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mu = \varphi + \arcsin\frac{t\,\sin\varphi}{\varrho} \\ {} - \arctan\frac{d}{h - t} \\ \varrho = \sqrt{(h-t)^2 + d^2}, \quad d = \tfrac{1}{3}\,s \end{gathered}`}
        reads={m("body")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("racing")}</p>
      <p>{m("real")}</p>
      <Linked text={m("countersteer")} exhibit="countersteer" />
      <Linked text={m("wheelie")} exhibit="wheelie" />
    </>
  );
}

export function LeanoffComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("backwards")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = \sqrt{g\,r\,x/y} \\ x = (h-t)\sin\mu_0 + d\cos\mu_0 \\ y = t + (h-t)\cos\mu_0 - d\sin\mu_0 \end{gathered}`}
        reads={c("reads")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "°" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's three riders in the start's bend. */
export function LeanoffTrick({ start, shifts }: { start: Setup | null; shifts: Readonly<Record<string, number>> }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} shifts={shifts} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("not_grip")}</p>
    </>
  );
}
