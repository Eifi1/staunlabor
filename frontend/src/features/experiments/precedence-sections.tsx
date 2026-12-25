/**
 * The text below the play of the page `precedence`: `PrecedenceModel`, `PrecedenceComputed`, `PrecedenceTrick`. The page holds the
 * state and the play, `precedence-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MapChart } from "./precedence-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.precedence.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["stereo", "to_stereo"],
    ["locate", "to_locate"],
    ["reverb", "to_reverb"],
    ["echo", "to_echo"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function PrecedenceModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("haas")}</p>
      <Equation
        tex={String.raw`s = c\, t`}
        reads={m("detour")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta L = 10 \lg\!\left(1 + 10^{L/10}\right)`}
        reads={m("louder")}
        symbols={[
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "dB" },
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <p>{m("ten")}</p>
      <p>{m("critical")}</p>
      <p>{m("syllable")}</p>
      <p>{m("clicks")}</p>
      <p>{m("names")}</p>
      <Neighbours />
    </>
  );
}

export function PrecedenceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const critical = { tex: "t_k", meaning: s("tk"), unit: "ms" };
  return (
    <>
      <p>{c("read")}</p>
      <p>{c("edge")}</p>
      <Equation
        tex={String.raw`t_k = \frac{t_k(L)\; t_k(v)}{68\ \mathrm{ms}}`}
        reads={c("product")}
        symbols={[
          critical,
          { tex: "t_k(L)", meaning: s("tkL"), unit: "ms" },
          { tex: "t_k(v)", meaning: s("tkv"), unit: "ms" },
        ]}
      />
      <Equation
        tex={String.raw`p = \Phi\!\left(\frac{t/t_k - 1}{0.3}\right)`}
        reads={c("share")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\Phi`, meaning: s("phi") },
          { tex: "t", meaning: s("t"), unit: "ms" },
          critical,
        ]}
      />
      <p>{c("rooms")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PrecedenceTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("early")}</p>
      <p>{w("useful")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MapChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("hall")}</p>
    </>
  );
}
