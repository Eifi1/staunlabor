/**
 * The text below the play of "The tone of two black holes": `ChirpModel`,
 * `ChirpComputed`, `ChirpTrick`.
 *
 * `chirp-page.tsx` holds the state and the play, `chirp-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./chirp-views";
import { exhibitEntry } from "./exhibits";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.chirp.model.${key}`),
    c: (key: string) => t(`experiments.chirp.computed.${key}`),
    s: (key: string) => t(`experiments.chirp.symbols.${key}`),
  };
}

/** The tone of an orbit, how fast it rises, and the one mass that sets it. */
function OrbitEquations() {
  const { m, s } = useWords();
  const constants = [
    { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
    { tex: "c", meaning: s("c"), unit: "m/s" },
  ];
  const chirp = { tex: String.raw`\mathcal{M}`, meaning: s("Mc"), unit: "kg" };
  return (
    <>
      <Equation
        tex={String.raw`f = \frac{1}{\pi}\sqrt{\frac{G\,M}{r^3}}`}
        reads={m("tone")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("tone_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}f}{\mathrm{d}t} = \frac{96}{5}\,\pi^{8/3}\left(\frac{G\,\mathcal{M}}{c^3}\right)^{5/3} f^{11/3}`}
        reads={m("rise")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "s" },
          chirp,
          ...constants,
        ]}
      />
      <p>{m("rise_numbers")}</p>
      <Equation
        tex={String.raw`\mathcal{M} = \frac{(m_1 m_2)^{3/5}}{(m_1 + m_2)^{1/5}}`}
        reads={m("chirp")}
        symbols={[chirp, { tex: "m_1, m_2", meaning: s("m"), unit: "kg" }]}
      />
      <p>{m("chirp_numbers")}</p>
    </>
  );
}

/** How strongly the wave stretches, by how much the arms differ, and the energy it carries off. */
function WaveEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`h = \frac{4}{d}\left(\frac{G\,\mathcal{M}}{c^2}\right)^{5/3}\left(\frac{\pi f}{c}\right)^{2/3}`}
        reads={m("strength")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\mathcal{M}`, meaning: s("Mc"), unit: "kg" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta L = h\,L`}
        reads={m("arms")}
        symbols={[
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "m" },
          { tex: "h", meaning: s("h") },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("arms_numbers")}</p>
      <Equation
        tex={String.raw`E = \frac{G\,m_1 m_2}{2\,r}`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "m_1, m_2", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("energy_numbers")}</p>
    </>
  );
}

export function ChirpModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <OrbitEquations />
      <WaveEquations />
      <p>{m("hear")}</p>
      <p>{m("more")}</p>
      <p>
        {m("blackhole")}{" "}
        <TextLink href={exhibitEntry("blackhole").path}>{t("experiments.exhibits.blackhole.title")}</TextLink>
      </p>
      <p>
        {m("stairs")} <TextLink href={exhibitEntry("stairs").path}>{t("experiments.exhibits.stairs.title")}</TextLink>
      </p>
    </>
  );
}

export function ChirpComputed() {
  const { c, s } = useWords();
  const bodies = [
    { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
    { tex: "c", meaning: s("c"), unit: "m/s" },
  ];
  const chirp = { tex: String.raw`\mathcal{M}`, meaning: s("Mc"), unit: "kg" };
  const tone = { tex: "f", meaning: s("f"), unit: "Hz" };
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`f^{-8/3} = \frac{(8\pi)^{8/3}}{5}\left(\frac{G\,\mathcal{M}}{c^3}\right)^{5/3} t`}
        reads={c("line")}
        symbols={[tone, { tex: "t", meaning: s("left"), unit: "s" }, chirp, ...bodies]}
      />
      <Equation
        tex={String.raw`N = \frac{1}{32\pi}\left(\frac{\pi\,G\,\mathcal{M}\,f}{c^3}\right)^{-5/3}`}
        reads={c("waves")}
        symbols={[{ tex: "N", meaning: s("N") }, tone, chirp, ...bodies]}
      />
      <Equation
        tex={String.raw`\begin{gathered} r_\text{last} = \frac{6\,G\,M}{c^2} \\ r_\text{end} = \frac{2\,G\,M}{c^2} \end{gathered}`}
        reads={c("ends")}
        symbols={[
          { tex: String.raw`r_\text{last}`, meaning: s("r_last"), unit: "m" },
          { tex: String.raw`r_\text{end}`, meaning: s("r_end"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          ...bodies,
        ]}
      />
      <p>{c("end")}</p>
      <p>{c("slow")}</p>
      <p>{c("redshift")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChirpTrick() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chirp.sweet.${key}`);
  return (
    <>
      <p>{p("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
      </figure>
      <p>{p("numbers")}</p>
    </>
  );
}
