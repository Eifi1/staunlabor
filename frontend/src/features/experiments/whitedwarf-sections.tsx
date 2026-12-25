/**
 * The text below the play of the white dwarf: `WhitedwarfModel`, `WhitedwarfComputed`, `WhitedwarfTrick`.
 *
 * Apart from `whitedwarf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `whitedwarf-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Dwarf } from "./simulate/whitedwarf";
import { CarryChart } from "./whitedwarf-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.whitedwarf.${part}.${key}`);
}

/** A sentence that ends in links to exhibits beside this one. */
function LinkLine({ text, to }: { text: string; to: readonly Exhibit[] }) {
  const { t } = useTranslation();
  return (
    <p>
      {text}
      {to.map((exhibit, k) => (
        <span key={exhibit}>
          {k > 0 ? ", " : " "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </span>
      ))}
    </p>
  );
}

/** What the electrons push with: their seats, and the two laws. */
function PressureEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\varrho = \frac{8\pi}{3}\,\mu_e m_u\left(\frac{m_e c}{h}\right)^{3} x^3`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\mu_e`, meaning: s("mue") },
          { tex: "m_u", meaning: s("mu"), unit: "kg" },
          { tex: "m_e", meaning: s("me"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "J s" },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`P \propto \begin{cases} \varrho^{5/3} & x \ll 1 \\ \varrho^{4/3} & x \gg 1 \end{cases}`}
        reads={m("pressure")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "x", meaning: s("x") },
        ]}
      />
    </>
  );
}

/** The balance at every depth, the law of the slow, and the limit. */
function StarEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}P}{\mathrm{d}r} &= -\frac{G\,m\,\varrho}{r^2} \\ \frac{\mathrm{d}m}{\mathrm{d}r} &= 4\pi r^2\varrho \end{aligned}`}
        reads={m("balance")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Pa" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg s²)" },
        ]}
      />
      <Equation
        tex={String.raw`R \propto M^{-1/3}`}
        reads={m("slow")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M_\text{max} &= 2.018\,\frac{\sqrt{3\pi}}{2}\left(\frac{\hbar c}{G}\right)^{3/2} \\ &\quad \cdot \frac{1}{(\mu_e m_u)^2} \\ &= 1.456\left(\frac{2}{\mu_e}\right)^{2} M_\odot \end{aligned}`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`M_\text{max}`, meaning: s("Mmax"), unit: "kg" },
          { tex: String.raw`\hbar`, meaning: s("hbar"), unit: "J s" },
          { tex: String.raw`\mu_e`, meaning: s("mue") },
          { tex: String.raw`M_\odot`, meaning: s("Msun"), unit: "kg" },
        ]}
      />
    </>
  );
}

export function WhitedwarfModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PressureEquations />
      <StarEquations />
      <p>{m("measured")}</p>
      <p>{m("real")}</p>
      <LinkLine text={m("links")} to={["starlife", "uncertainty", "pulsar"]} />
    </>
  );
}

export function WhitedwarfComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}y}{\mathrm{d}\zeta} &= -\frac{m}{\zeta^2} \\ \frac{\mathrm{d}m}{\mathrm{d}\zeta} &= \zeta^2\,(y^2 - 1)^{3/2} \\ y &= \sqrt{1 + x^2} \end{aligned}`}
        reads={c("scaled")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: "m", meaning: s("mscaled") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WhitedwarfTrick({ dwarf }: { dwarf: Dwarf | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("fast")}</p>
      {dwarf && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CarryChart dwarf={dwarf} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.whitedwarf.carry.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
