/**
 * The text below the play of "Four atoms of silver": `DarkroomModel`, `DarkroomComputed`, `DarkroomTrick`.
 *
 * Apart from `darkroom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `darkroom-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./darkroom-views";
import { exhibitEntry } from "./exhibits";

/** The hits on a grain and the share of grains with enough of them. */
function HitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkroom.model.${key}`);
  const s = (key: string) => t(`experiments.darkroom.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\lambda = H\,a^2`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda") },
          { tex: "H", meaning: s("H"), unit: "1/µm²" },
          { tex: "a", meaning: s("a"), unit: "µm" },
        ]}
      />
      <p>{m("chance")}</p>
      <Equation
        tex={String.raw`P = 1 - \sum_{k=0}^{n-1} \frac{\lambda^k}{k!}\,e^{-\lambda}`}
        reads={m("share")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("share_numbers")}</p>
    </>
  );
}

/** The developer's gain, the blackness and the print. */
function SilverEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkroom.model.${key}`);
  const s = (key: string) => t(`experiments.darkroom.symbols.${key}`);
  return (
    <>
      <p>{m("developer")}</p>
      <Equation
        tex={String.raw`N = \frac{\varrho\,a^3}{M}\,N_A, \qquad V = \frac{N}{n}`}
        reads={m("gain")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "V", meaning: s("V") },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "g/cm³" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "N_A", meaning: s("NA"), unit: "1/mol" },
        ]}
      />
      <p>{m("black_intro")}</p>
      <Equation
        tex={String.raw`D = -\log_{10} T = \frac{c\,P}{\ln 10}`}
        reads={m("density")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "T", meaning: s("T") },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("curve")}</p>
      <p>{m("print_intro")}</p>
      <Equation
        tex={String.raw`\lambda' = \lambda_{1/2}\cdot 10^{\,D_{1/2} - D}`}
        reads={m("print")}
        symbols={[
          { tex: String.raw`\lambda'`, meaning: s("lambda_print") },
          { tex: String.raw`\lambda_{1/2}`, meaning: s("lambda_half") },
          { tex: String.raw`D_{1/2}`, meaning: s("D_half") },
        ]}
      />
      <p>{m("print_numbers")}</p>
    </>
  );
}

export function DarkroomModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.darkroom.model.intro")}</p>
      <HitEquations />
      <SilverEquations />
      <p>{t("experiments.darkroom.model.left_out")}</p>
      <Neighbours />
    </>
  );
}

/** Where to read on: the lens before the film, and a picture made of single hits. */
function Neighbours() {
  const { t } = useTranslation();
  const links = [
    ["camera", "to_camera"],
    ["electrons", "to_electrons"],
  ] as const;
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {t(`experiments.darkroom.model.${key}`)}{" "}
      <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function DarkroomComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.darkroom.computed.${key}`);
  const s = (key: string) => t(`experiments.darkroom.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}P_1}{\mathrm{d}H} = a^2\,(1 - P_1) \ \Rightarrow\ P_1 = 1 - e^{-H a^2}`}
        reads={c("one_hit")}
        symbols={[
          { tex: "P_1", meaning: s("P1") },
          { tex: "H", meaning: s("H"), unit: "1/µm²" },
          { tex: "a", meaning: s("a"), unit: "µm" },
        ]}
      />
      <p>{c("drawn")}</p>
    </>
  );
}

export function DarkroomTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.darkroom.sweet.amplifier")}</p>
      <p>{t("experiments.darkroom.sweet.threshold")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.darkroom.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
