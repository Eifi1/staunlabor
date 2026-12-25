/**
 * The text below the play of music as a groove: `VinylModel`, `VinylComputed`, `VinylTrick`.
 *
 * Apart from `vinyl-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `vinyl-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Tone } from "./simulate/vinyl";
import { TrickView } from "./vinyl-views";

export function VinylModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.vinyl.model.${key}`);
  const s = (key: string) => t(`experiments.vinyl.symbols.${key}`);
  const speed = { tex: "v", meaning: s("v"), unit: "m/s" };
  const freq = { tex: "f", meaning: s("f"), unit: "Hz" };
  return (
    <>
      <p>{m("wave_intro")}</p>
      <Equation
        tex={String.raw`\lambda = \frac{u}{f}, \qquad u = 2\pi\,R\,n`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          freq,
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <p>{m("wave_numbers")}</p>
      <p>{m("swing_intro")}</p>
      <Equation
        tex={String.raw`A = \frac{v}{2\pi f}`}
        reads={m("swing")}
        symbols={[{ tex: "A", meaning: s("A"), unit: "m" }, speed, freq]}
      />
      <p>{m("swing_numbers")}</p>
      <p>{m("walls_intro")}</p>
      <Equation
        tex={String.raw`x = \frac{s_L + s_R}{\sqrt2}, \qquad y = \frac{s_L - s_R}{\sqrt2}`}
        reads={m("walls")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "s_L", meaning: s("sL"), unit: "m" },
          { tex: "s_R", meaning: s("sR"), unit: "m" },
        ]}
      />
      <p>{m("walls_numbers")}</p>
      <p>{m("needle_intro")}</p>
      <Equation
        tex={String.raw`\varrho = \frac{1}{A}\Big(\frac{\lambda}{2\pi}\Big)^{2} \ge r`}
        reads={m("needle")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("needle_numbers")}</p>
      <p>{m("out")}</p>
    </>
  );
}

export function VinylComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.vinyl.computed.${key}`);
  const s = (key: string) => t(`experiments.vinyl.symbols.${key}`);
  return (
    <>
      <p>{c("sources")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          &\frac{v(f)}{v(1000\ \text{Hz})} = \frac{H(f)}{H(1000\ \text{Hz})} \\
          &H(f) = \sqrt{\frac{(1 + \omega^2 T_1^2)(1 + \omega^2 T_3^2)}{1 + \omega^2 T_2^2}}
        \end{aligned}`}
        reads={c("curve")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "H", meaning: s("H") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "T_1", meaning: s("T1"), unit: "s" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
          { tex: "T_3", meaning: s("T3"), unit: "s" },
        ]}
      />
      <p>{c("trace")}</p>
      <p>{c("side_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          d &= d_0 + \sqrt2\,(A_L + A_R) \\
          \ell &= \frac{\pi\,(R_a^2 - R_i^2)}{d}
        \end{aligned}`}
        reads={c("side")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "d_0", meaning: s("d0"), unit: "m" },
          { tex: "A_L", meaning: s("AL"), unit: "m" },
          { tex: "A_R", meaning: s("AR"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "R_a", meaning: s("Ra"), unit: "m" },
          { tex: "R_i", meaning: s("Ri"), unit: "m" },
        ]}
      />
      <p>{c("side_numbers")}</p>
    </>
  );
}

export function VinylTrick({ start }: { start: Tone | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.vinyl.sweet.trick")}</p>
      <p>{t("experiments.vinyl.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.vinyl.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.vinyl.sweet.answer")}</p>
      <p>
        {t("experiments.vinyl.sweet.other")}{" "}
        <TextLink href={exhibitEntry("sampling").path}>{t("experiments.exhibits.sampling.title")}</TextLink>
      </p>
    </>
  );
}
