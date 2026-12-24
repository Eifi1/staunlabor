/**
 * The text below the tuning fork in the watch: `QuartzModel`, `QuartzComputed`, `QuartzTrick`.
 *
 * Apart from `quartz-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quartz-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SteelView } from "./quartz-views";

/** A sentence that ends on a link to another exhibit. */
function Beside({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function QuartzModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.quartz.model.${key}`);
  const s = (key: string) => t(`experiments.quartz.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`f_0 = \frac{\alpha^2}{2\pi}\,\frac{a}{l^2}\,\sqrt{\frac{E}{12\,\rho}}, \qquad \alpha = 1.875104`}
        reads={m("fork")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("fork_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta f}{f_0} \approx -2\,\frac{\Delta l}{l}`}
        reads={m("length")}
        symbols={[
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\Delta l`, meaning: s("dl"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("length_numbers")}</p>
      <p>{m("chain_intro")}</p>
      <Equation
        tex={String.raw`f_n = \frac{f}{2^n}, \qquad 2^{15} = 32\,768`}
        reads={m("chain")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("chain_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta f}{f_0} = \beta\,(T - T_0)^2, \qquad \beta = -0.034 \cdot 10^{-6}\ \text{K}^{-2}`}
        reads={m("temperature")}
        symbols={[
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/K²" },
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
        ]}
      />
      <p>{m("temperature_numbers")}</p>
      <Beside text={m("beside_fork")} exhibit="tuningfork" />
      <Beside text={m("beside_clock")} exhibit="escapement" />
    </>
  );
}

export function QuartzComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.quartz.computed.${key}`);
  const s = (key: string) => t(`experiments.quartz.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N(t) = \left\lfloor \frac{f\,t}{2^n} \right\rfloor, \qquad G = \left(\frac{f}{2^n \cdot 1\ \text{Hz}} - 1\right) D`}
        reads={c("count")}
        symbols={[
          { tex: "N(t)", meaning: s("N") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "n", meaning: s("n") },
          { tex: "G", meaning: s("G"), unit: "s" },
          { tex: "D", meaning: s("D"), unit: "s" },
        ]}
      />
      <p>{c("real")}</p>
      <p>{c("factory")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function QuartzTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.quartz.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("top")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SteelView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}
