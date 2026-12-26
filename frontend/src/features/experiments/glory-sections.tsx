/**
 * The text below the play of the shadow with a halo: `GloryModel`, `GloryComputed`, `GloryTrick`.
 *
 * Apart from `glory-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glory-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ColourChart } from "./glory-views";
import type { Setup } from "./simulate/glory";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.glory.${part}.${key}`);
}

export function GloryModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const radius = { tex: "r", meaning: s("r"), unit: "µm" };
  return (
    <>
      <p>{m("wave")}</p>
      <Equation
        tex={String.raw`\Delta = 2r\,\sin\theta`}
        reads={m("detour")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("detour"), unit: "µm" },
          radius,
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("size")}</p>
      <Equation
        tex={String.raw`\theta_G \approx \frac{21}{r} \qquad \theta_S \approx \frac{16}{r}`}
        reads={m("rule")}
        symbols={[
          { tex: String.raw`\theta_G`, meaning: s("theta_glory"), unit: "°" },
          { tex: String.raw`\theta_S`, meaning: s("theta_sun"), unit: "°" },
          radius,
        ]}
      />
      <p>{m("photo")}</p>
      <p>{m("corona")}</p>
      <p>{m("edge")}</p>
      <p>{m("shadow")}</p>
      <Equation
        tex={String.raw`\alpha = \arctan\frac{s}{D}`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "D", meaning: s("cloud"), unit: "m" },
        ]}
      />
      <p>{m("names")}</p>
      <p>
        {m("to_halo")} <TextLink href={exhibitEntry("halo").path}>{t("experiments.exhibits.halo.title")}</TextLink>
      </p>
      <p>
        {m("to_rainbow")}{" "}
        <TextLink href={exhibitEntry("rainbow").path}>{t("experiments.exhibits.rainbow.title")}</TextLink>
      </p>
    </>
  );
}

export function GloryComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const size = { tex: "x", meaning: s("x") };
  const terms = { tex: "a_n,\\ b_n", meaning: s("ab") };
  return (
    <>
      <p>{c("mie")}</p>
      <Equation
        tex={String.raw`\begin{aligned} S_1 &= \sum_n g_n\,(a_n\pi_n + b_n\tau_n) \\ S_2 &= \sum_n g_n\,(a_n\tau_n + b_n\pi_n) \\ g_n &= \frac{2n+1}{n(n+1)} \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "S_1,\\ S_2", meaning: s("amplitudes") },
          { tex: "n", meaning: s("term") },
          { tex: "g_n", meaning: s("weight") },
          terms,
          { tex: String.raw`\pi_n,\ \tau_n`, meaning: s("angular") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} a_n &= \frac{p_n}{p_n - \mathrm{i}\,q_n} \\ p_n &= u_n\,\psi_n - \psi_{n-1} \\ q_n &= u_n\,\chi_n - \chi_{n-1} \\ u_n &= \frac{D_n}{m} + \frac{n}{x} \end{aligned}`}
        reads={c("coefficients")}
        symbols={[
          terms,
          { tex: "p_n,\\ q_n,\\ u_n", meaning: s("parts") },
          { tex: String.raw`\psi_n,\ \chi_n`, meaning: s("waves") },
          { tex: "D_n", meaning: s("slope") },
          { tex: "m", meaning: s("m") },
          size,
          { tex: String.raw`\mathrm{i}`, meaning: s("i") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L &= \frac{\lambda^2}{8\pi^2}\left(|S_1|^2 + |S_2|^2\right) \\ x &= \frac{2\pi r}{\lambda} \end{aligned}`}
        reads={c("light")}
        symbols={[
          { tex: "L", meaning: s("light"), unit: "µm²/sr" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "µm" },
          { tex: "S_1,\\ S_2", meaning: s("amplitudes") },
          size,
          { tex: "r", meaning: s("r"), unit: "µm" },
        ]}
      />
      <p>{c("colours")}</p>
      <p>{c("rings")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GloryTrick({ start }: { start: Setup }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("droplet")}</p>
      <p>{w("yours")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ColourChart setup={start} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("colours")}</p>
      <p>{w("read")}</p>
    </>
  );
}
