/**
 * The text below the play of the page `silentchain`: `SilentchainModel`, `SilentchainComputed`, `SilentchainTrick`. The page holds
 * the state and the play, `silentchain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EdgeView } from "./silentchain-views";
import type { Setup } from "./simulate/silentchain";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.silentchain.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["ropewave", "to_ropewave"],
    ["bandgap", "to_bandgap"],
    ["silence", "to_silence"],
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

export function SilentchainModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const light = { tex: "m_L", meaning: s("mL"), unit: "kg" };
  const heavy = { tex: "m_S", meaning: s("mS"), unit: "kg" };
  const spring = { tex: "k", meaning: s("k"), unit: "N/m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,a = k\,(x_1 + x_2 - 2x) - \gamma\,m\,v \\[4pt] k = \frac{T}{d} \end{gathered}`}
        reads={m("pull")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "x_1, x_2", meaning: s("x12"), unit: "m" },
          spring,
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
        ]}
      />
      <p>{m("pull_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f_1 &= \frac{1}{2\pi}\sqrt{\frac{2k}{m_S}} \\[4pt] f_2 &= \frac{1}{2\pi}\sqrt{\frac{2k}{m_L}} \\[4pt] f_3 &= \sqrt{f_1^2 + f_2^2} \end{aligned}`}
        reads={m("edges")}
        symbols={[
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          { tex: "f_2", meaning: s("f2"), unit: "Hz" },
          { tex: "f_3", meaning: s("f3"), unit: "Hz" },
          spring,
          heavy,
          light,
        ]}
      />
      <p>{m("edges_numbers")}</p>
      <Equation
        tex={String.raw`q = \frac{m_L}{m_S}`}
        reads={m("middle")}
        symbols={[{ tex: "q", meaning: s("q") }, light, heavy]}
      />
      <p>{m("middle_numbers")}</p>
      <p>{m("tones")}</p>
      <Neighbours />
    </>
  );
}

export function SilentchainComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steady")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z + \frac{1}{z} = s_L\,s_S - 2 \\[4pt] s = 2 - \frac{m\,(\omega^2 - i\gamma\omega)}{k} \end{gathered}`}
        reads={c("pair")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "s_L, s_S", meaning: s("s") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{c("root")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SilentchainTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("edges")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EdgeView setup={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("echo")}</p>
      <p>{w("energy")}</p>
      <p>{w("sculpture")}</p>
    </>
  );
}
