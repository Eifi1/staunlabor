/**
 * The text below the two eggs' play: `EggspinModel`, `EggspinComputed`, `EggspinTrick`.
 *
 * Apart from `eggspin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `eggspin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ThicknessChart } from "./eggspin-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Egg } from "./simulate/eggspin";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.eggspin.${part}.${key}`);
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

export function EggspinModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial\omega}{\partial t} = \nu\left(\frac{\partial^2\omega}{\partial r^2} + \frac{4}{r}\,\frac{\partial\omega}{\partial r}\right)`}
        reads={m("layers")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} S(t) = \sum_{n} \frac{10}{x_n^2}\,e^{-x_n^2\,\nu t/R^2} \\ \tan x_n = x_n \end{gathered}`}
        reads={m("left")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "x_n", meaning: s("xn") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "t", meaning: s("th"), unit: "s" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("fade")}</p>
      <Equation
        tex={String.raw`\omega_\mathrm{e} = \omega_0\,A\,\frac{I_\mathrm{l}}{I_\mathrm{l} + I_\mathrm{s}}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\omega_\mathrm{e}`, meaning: s("we"), unit: "rad/s" },
          { tex: String.raw`\omega_0`, meaning: s("w0"), unit: "rad/s" },
          { tex: "A", meaning: s("A") },
          { tex: String.raw`I_\mathrm{l}`, meaning: s("Il"), unit: "kg·m²" },
          { tex: String.raw`I_\mathrm{s}`, meaning: s("Is"), unit: "kg·m²" },
        ]}
      />
      <p>{m("shell")}</p>
      <p>{m("fitted")}</p>
      <p>{m("thin")}</p>
      <Linked text={m("soup_link")} exhibit="souprace" />
      <Linked text={m("tippe_link")} exhibit="tippe" />
    </>
  );
}

export function EggspinComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("two")}</p>
      <Equation
        tex={String.raw`A = S(t_\mathrm{h}) - S(t_\mathrm{h} + t_\mathrm{v})`}
        reads={c("sum")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "S", meaning: s("S") },
          { tex: String.raw`t_\mathrm{h}`, meaning: s("th"), unit: "s" },
          { tex: String.raw`t_\mathrm{v}`, meaning: s("tv"), unit: "s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** `start`: the page's egg, for the chart; `null` until the defaults are there. */
export function EggspinTrick({ start }: { start: Egg | null }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("hand")}</p>
      <p>{w("short")}</p>
      <p>{w("thickness")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ThicknessChart egg={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.eggspin.thickness.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
