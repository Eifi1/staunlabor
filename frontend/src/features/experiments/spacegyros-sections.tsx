/**
 * The text below the play on the space station and its gyros: `SpacegyrosModel`, `SpacegyrosComputed`, `SpacegyrosTrick`. The page holds
 * the state and the play, `spacegyros-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { course, type Turn } from "./simulate/spacegyros";
import { NeedChart, PartsChart } from "./spacegyros-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spacegyros.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    held: { tex: "H", meaning: s("H"), unit: "N·m·s" },
    one: { tex: "h", meaning: s("h"), unit: "N·m·s" },
    count: { tex: "N", meaning: s("N") },
    tilt: { tex: String.raw`\delta`, meaning: s("delta") },
    pull: { tex: "M", meaning: s("M"), unit: "N·m" },
    inertia: { tex: "J", meaning: s("J"), unit: "kg·m²" },
    angle: { tex: String.raw`\theta`, meaning: s("theta") },
    whole: { tex: String.raw`\Theta`, meaning: s("Theta"), unit: "rad" },
    time: { tex: "t", meaning: s("t"), unit: "s" },
    length: { tex: "T", meaning: s("T"), unit: "s" },
  };
}

/** A sentence that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SpacegyrosModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`H = N\,h\,\sin\delta`}
        reads={m("held")}
        symbols={[by.held, by.count, by.one, by.tilt]}
      />
      <p>{m("limit")}</p>
      <Equation
        tex={String.raw`M = \tfrac{3}{2}\,n^2\,\Delta J\,\sin 2\theta`}
        reads={m("gravity")}
        symbols={[
          by.pull,
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: String.raw`\Delta J`, meaning: s("dJ"), unit: "kg·m²" },
          by.angle,
        ]}
      />
      <p>{m("why")}</p>
      <Equation
        tex={String.raw`H = \int_0^t M\,dt - J\,\dot\theta`}
        reads={m("balance")}
        symbols={[
          by.held,
          by.pull,
          by.time,
          by.inertia,
          { tex: String.raw`\dot\theta`, meaning: s("dtheta"), unit: "rad/s" },
        ]}
      />
      <p>{m("empty")}</p>
      <p>{m("real")}</p>
      <Linked text={m("to_wheel")} exhibit="reactionwheel" />
      <Linked text={m("to_swivel")} exhibit="swivel" />
    </>
  );
}

export function SpacegyrosComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{c("numbers")}</p>
      <Equation
        tex={String.raw`\theta = \Theta\left(\frac{t}{T} - \frac{1}{2\pi}\sin\frac{2\pi t}{T}\right)`}
        reads={c("path")}
        symbols={[by.angle, by.whole, by.time, by.length]}
      />
      <p>{c("integral")}</p>
      <Equation
        tex={String.raw`T_{\min} = \frac{2\,J\,\Theta}{N\,h}`}
        reads={c("without")}
        symbols={[{ tex: String.raw`T_{\min}`, meaning: s("Tmin"), unit: "s" }, by.inertia, by.whole, by.count, by.one]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpacegyrosTrick({ turn }: { turn: Turn | null }) {
  const w = useWords("sweet");
  const plan = useMemo(() => (turn ? course(turn) : null), [turn]);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("gravity")}</p>
      {turn && plan && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PartsChart turn={turn} plan={plan} />
          <figcaption className="text-center text-caption text-muted">{w("parts")}</figcaption>
        </figure>
      )}
      <p>{w("window")}</p>
      {turn && plan && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <NeedChart turn={turn} plan={plan} />
          <figcaption className="text-center text-caption text-muted">{w("need")}</figcaption>
        </figure>
      )}
      <p>{w("flown")}</p>
    </>
  );
}
