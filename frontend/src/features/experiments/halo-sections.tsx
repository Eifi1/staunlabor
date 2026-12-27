/**
 * The text below the play of the ring round the Sun: `HaloModel`, `HaloComputed`, `HaloTrick`.
 *
 * Apart from `halo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `halo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TurnChart } from "./halo-views";
import type { Setup } from "./simulate/halo";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.halo.${part}.${key}`);
}

export function HaloModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const index = { tex: "n", meaning: s("n") };
  return (
    <>
      <p>{m("prism")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sin i &= n\,\sin r \\ \sin i' &= n\,\sin(60^\circ - r) \\ \Delta &= i + i' - 60^\circ \end{aligned}`}
        reads={m("way")}
        symbols={[
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "°" },
          { tex: "i'", meaning: s("out"), unit: "°" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "°" },
          index,
        ]}
      />
      <p>{m("symmetry")}</p>
      <Equation
        tex={String.raw`\Delta_{\min} = 2\arcsin\frac{n}{2} - 60^\circ`}
        reads={m("least")}
        symbols={[{ tex: String.raw`\Delta_{\min}`, meaning: s("least"), unit: "°" }, index]}
      />
      <p>{m("colours")}</p>
      <p>{m("ring")}</p>
      <p>{m("flat")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n' = \frac{\sqrt{n^2 - \sin^2 h}}{\cos h} \\ \sin\frac{s}{2} = \cos h\,\sin\frac{\Delta}{2} \end{gathered}`}
        reads={m("slanting")}
        symbols={[
          { tex: "n'", meaning: s("bravais") },
          index,
          { tex: "h", meaning: s("h"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "°" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{m("dogs")}</p>
      <p>{m("open")}</p>
      <p>
        {m("to_rainbow")}{" "}
        <TextLink href={exhibitEntry("rainbow").path}>{t("experiments.exhibits.rainbow.title")}</TextLink>
      </p>
      <p>
        {m("to_snowflake")}{" "}
        <TextLink href={exhibitEntry("snowflake").path}>{t("experiments.exhibits.snowflake.title")}</TextLink>
      </p>
    </>
  );
}

export function HaloComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("drawn")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w &= \cos e\,\cos i\;g \\ g &= \begin{cases} 2q - 1 & q \le 1 \\ 2 - q & q > 1 \end{cases} \\ q &= \frac{\cos(60^\circ - r)}{\cos r} \end{aligned}`}
        reads={c("weight")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "e", meaning: s("e"), unit: "°" },
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "g", meaning: s("g") },
          { tex: "q", meaning: s("q") },
          { tex: "r", meaning: s("r"), unit: "°" },
        ]}
      />
      <p>{c("near")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HaloTrick({ start }: { start: Setup }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("least")}</p>
      <p>{w("bunch")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <TurnChart setup={start} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("hole")}</p>
    </>
  );
}
