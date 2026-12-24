/**
 * The text below the play of the gaps that Jupiter sweeps: `KirkwoodModel`, `KirkwoodComputed`,
 * `KirkwoodTrick`.
 *
 * Apart from `kirkwood-page.tsx` from the first line (the size limits): the page holds the state and the
 * play, `kirkwood-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./kirkwood-views";
import type { Setup } from "./simulate/kirkwood";

/** A paragraph that ends in the way to another exhibit. */
function Onward({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function KirkwoodModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.kirkwood.model.${key}`);
  const s = (key: string) => t(`experiments.kirkwood.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`a = a_J\left(\frac{q}{p}\right)^{2/3}`}
        reads={m("place")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "au" },
          { tex: "a_J", meaning: s("aJ"), unit: "au" },
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <Onward text={m("places")} exhibit="areas" />
      <Equation
        tex={String.raw`\Delta\varphi = \frac{360^\circ}{T_J/T - 1}`}
        reads={m("meeting")}
        symbols={[
          { tex: String.raw`\Delta\varphi`, meaning: s("dphi"), unit: "°" },
          { tex: "T_J", meaning: s("TJ"), unit: "a" },
          { tex: "T", meaning: s("T"), unit: "a" },
        ]}
      />
      <p>{m("shape_intro")}</p>
      <Equation
        tex={String.raw`r_{\min} = a\,(1 - e) \le 1.67\ \text{au}`}
        reads={m("shape")}
        symbols={[
          { tex: String.raw`r_{\min}`, meaning: s("rmin"), unit: "au" },
          { tex: "a", meaning: s("a"), unit: "au" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("result")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function KirkwoodComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kirkwood.computed.${key}`);
  const s = (key: string) => t(`experiments.kirkwood.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{\vec r} = &-G M\,\frac{\vec r}{r^3} \\ &+ G m\left(\frac{\vec r_J - \vec r}{|\vec r_J - \vec r|^3} - \frac{\vec r_J}{r_J^3}\right) \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "au" },
          { tex: String.raw`\vec r_J`, meaning: s("rJ"), unit: "au" },
          { tex: "G", meaning: s("G"), unit: "au³/(M☉·a²)" },
          { tex: "M", meaning: s("M"), unit: "M☉" },
          { tex: "m", meaning: s("m"), unit: "M☉" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("chaos")}</p>
      <p>{c("counts")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KirkwoodTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.kirkwood.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("numbers")}</p>
      <Onward text={w("swing")} exhibit="resonance" />
    </>
  );
}
