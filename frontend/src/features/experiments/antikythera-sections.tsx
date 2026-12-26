/**
 * The text below the gears that know eclipses: `AntikytheraModel`, `AntikytheraComputed`, `AntikytheraTrick`. The page holds the
 * state and the play, `antikythera-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SlotView } from "./antikythera-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/antikythera";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.antikythera.${part}.${key}`);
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

/** The Moon's rounds as teeth, and the months between two new moons. */
function MonthEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} n = \frac{254}{19} = \frac{64}{38}\cdot\frac{48}{24}\cdot\frac{127}{32} \\ \approx 13.368 \end{gathered}`}
        reads={m("teeth")}
        symbols={[{ tex: "n", meaning: s("n"), unit: "1/a" }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} n - 1 = \frac{254 - 19}{19} = \frac{235}{19} \\ T = \frac{Y}{n - 1} = 29.5302\ \text{d} \end{gathered}`}
        reads={m("phase")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/a" },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "Y", meaning: s("Y"), unit: "d" },
        ]}
      />
      <p>{m("drift")}</p>
    </>
  );
}

/** The pin and slot, and the wheel that carries them round with the Moon's orbit. */
function WobbleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("uneven")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \delta = \arctan\frac{\rho\sin\theta}{1 - \rho\cos\theta} \\ \rho = \frac{d}{r}, \quad \sin\delta_{\max} = \rho \end{gathered}`}
        reads={m("slot")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: String.raw`\delta_{\max}`, meaning: s("deltamax"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} n_P = \frac{64}{38}\cdot\frac{53}{96}\cdot\frac{27}{223} \\ \approx 0.11258 \end{gathered}`}
        reads={m("perigee")}
        symbols={[{ tex: "n_P", meaning: s("nP"), unit: "1/a" }]}
      />
      <p>{m("real_moon")}</p>
    </>
  );
}

export function AntikytheraModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <MonthEquations />
      <WobbleEquations />
      <p>{m("eclipses")}</p>
      <Equation
        tex={String.raw`223\,T_S = 6585.32\ \text{d} \approx 18\ \text{a} + 11\ \text{d}`}
        reads={m("saros")}
        symbols={[{ tex: "T_S", meaning: s("TS"), unit: "d" }]}
      />
      <p>{m("doubt")}</p>
      <Linked text={m("gears")} exhibit="gears" />
      <Linked text={m("eclipse")} exhibit="eclipse" />
      <Linked text={m("easter")} exhibit="easter" />
    </>
  );
}

export function AntikytheraComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("pointers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f_k = 38\,(k - 1) + 17 \pmod{446} \\ |f_k - K| \le 20, \quad K = 66,\ 289 \end{gathered}`}
        reads={c("signs")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "f_k", meaning: s("f") },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{c("sun_signs")}</p>
      <p>{c("start")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: whole numbers of teeth, and the pin and slot of the start drawn to scale. */
export function AntikytheraTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("half_tooth")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SlotView shown={figures(start)} offsetMm={start.offset_mm} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
