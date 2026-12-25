/**
 * The text below the play of the condensate: `CondensateModel`, `CondensateComputed`, `CondensateTrick`.
 *
 * Apart from `condensate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `condensate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RoomChart } from "./condensate-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Gas } from "./simulate/condensate";

const LINKS: readonly Exhibit[] = ["lasercooling", "helium", "whitedwarf"];

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.condensate.${part}.${key}`);
}

/** How many atoms a state holds, and how many all the higher ones. */
function StateEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\bar{n}(E) = \frac{1}{\frac{1}{z}\,e^{E/kT} - 1}, \qquad 0 < z < 1`}
        reads={m("bose")}
        symbols={[
          { tex: String.raw`\bar{n}`, meaning: s("nbar") },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <Equation
        tex={String.raw`N_\text{max} \approx \zeta(3)\left(\frac{kT}{hf}\right)^{3}`}
        reads={m("room")}
        symbols={[
          { tex: String.raw`N_\text{max}`, meaning: s("Nmax") },
          { tex: String.raw`\zeta(3)`, meaning: s("zeta3") },
          { tex: "h", meaning: s("h"), unit: "J s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
    </>
  );
}

/** Where it begins, how the share grows, and the waves that overlap. */
function OnsetEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`T_0 = \frac{hf}{k}\left(\frac{N}{\zeta(3)}\right)^{1/3}`}
        reads={m("onset")}
        symbols={[
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "N", meaning: s("N") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{N_0}{N} \approx 1 - \left(\frac{T}{T_0}\right)^{3}`}
        reads={m("share")}
        symbols={[
          { tex: "N_0", meaning: s("N0") },
          { tex: "N", meaning: s("N") },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \lambda &= \frac{h}{\sqrt{2\pi m k T}} \\ n\lambda^3 &= 2.612 \quad (T = T_0) \end{aligned}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "n", meaning: s("n"), unit: "1/m³" },
        ]}
      />
    </>
  );
}

export function CondensateModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <StateEquations />
      <OnsetEquations />
      <p>{m("measured")}</p>
      <p>{m("real")}</p>
      <p>
        {m("links")}
        {LINKS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 ? ", " : " "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function CondensateComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N &= N_0 + \sum_{j \ge 1} \frac{(j+1)(j+2)/2}{\frac{1}{z}\,e^{j\,hf/kT} - 1} \\ z &= \frac{N_0}{N_0 + 1} \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "j", meaning: s("j") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("picture")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CondensateTrick({ gas }: { gas: Gas | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("rest")}</p>
      {gas && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RoomChart gas={gas} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.condensate.room.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("why")}</p>
    </>
  );
}
