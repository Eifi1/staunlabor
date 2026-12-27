/**
 * The text below the play of the old pane with the thick foot: `WindowglassModel`, `WindowglassComputed`,
 * `WindowglassTrick`.
 *
 * Apart from `windowglass-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `windowglass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./windowglass-views";

export function WindowglassModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.windowglass.model.${key}`);
  const s = (key: string) => t(`experiments.windowglass.symbols.${key}`);
  const eta = { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \log_{10} \eta &= -2.5835 \\ &\quad + \frac{4331.63}{\vartheta - 247.639} \end{aligned}`}
        reads={m("melt")}
        symbols={[eta, { tex: String.raw`\vartheta`, meaning: s("theta"), unit: "°C" }]}
      />
      <Equation
        tex={String.raw`\log_{10} \eta = \log_{10} \eta_g + b \left( \frac{1}{T} - \frac{1}{T_g} \right)`}
        reads={m("frozen")}
        symbols={[
          eta,
          { tex: String.raw`\eta_g`, meaning: s("etag"), unit: "Pa·s" },
          { tex: "b", meaning: s("b"), unit: "K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_g", meaning: s("Tg"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dA}{dt} = \frac{G}{3\,\eta}`}
        reads={m("grows")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "G", meaning: s("G"), unit: "N" },
          eta,
        ]}
      />
      <Equation
        tex={String.raw`d = d_0 \sqrt{1 + \frac{p\,t}{3\,\eta}}`}
        reads={m("thicker")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "d_0", meaning: s("d0"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "t", meaning: s("t"), unit: "s" },
          eta,
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("study")}</p>
    </>
  );
}

export function WindowglassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.windowglass.computed.${key}`);
  const s = (key: string) => t(`experiments.windowglass.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`t_{10} = \frac{3\,\eta\,(1.1^2 - 1)}{p}`}
        reads={c("noticed")}
        symbols={[
          { tex: "t_{10}", meaning: s("t10"), unit: "s" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \Delta H = \sum_i \frac{k_i}{1 + k_i}\,\Delta h \\ k_i = \frac{p_i\,t}{3\,\eta} \end{gathered}`}
        reads={c("lower")}
        symbols={[
          { tex: String.raw`\Delta H`, meaning: s("dH"), unit: "m" },
          { tex: String.raw`\Delta h`, meaning: s("dh"), unit: "m" },
          { tex: "k_i", meaning: s("ki"), unit: "" },
          { tex: "p_i", meaning: s("pi"), unit: "Pa" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
        ]}
      />
      <p>{c("line")}</p>
      <p>{c("fit")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WindowglassTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.windowglass.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("answer")}</p>
      <p>{s("foot")}</p>
    </>
  );
}
