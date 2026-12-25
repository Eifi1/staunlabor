/**
 * The text below the crown's play: `CrownModel`, `CrownComputed`, `CrownTrick`.
 *
 * Apart from `crown-page.tsx` from the first line (the size limits); the drawings are in `crown-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./crown-views";
import { exhibitEntry } from "./exhibits";
import type { Crown } from "./simulate/crown";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.crown.model.${key}`),
    s: (key: string) => t(`experiments.crown.symbols.${key}`),
  };
}

/** The room a crown takes and what the water lifts of it. */
function RoomEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`V = m\left(\frac{1 - s}{\varrho_G} + \frac{s}{\varrho_M}\right) + V_L`}
        reads={m("room")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "cm³" },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\varrho_G`, meaning: s("rhoG"), unit: "g/cm³" },
          { tex: String.raw`\varrho_M`, meaning: s("rhoM"), unit: "g/cm³" },
          { tex: "V_L", meaning: s("VL"), unit: "cm³" },
        ]}
      />
      <p>{m("mixing")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m' &= m - \varrho_W V \\ \Delta &= \varrho_W\left(V - \frac{m}{\varrho_G}\right) \end{aligned}`}
        reads={m("lift")}
        symbols={[
          { tex: "m'", meaning: s("mw"), unit: "g" },
          { tex: String.raw`\varrho_W`, meaning: s("rhoW"), unit: "g/cm³" },
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "g" },
        ]}
      />
    </>
  );
}

/** The beam's tilt, and the story's way. */
function ShowingEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("beam_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tan\varphi &= \frac{\Delta\,L}{M\,h} \\ x &= L\,\sin\varphi \end{aligned}`}
        reads={m("beam")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "g" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <p>{m("beam_numbers")}</p>
      <Equation
        tex={String.raw`\Delta H = \frac{1}{A}\left(V - \frac{m}{\varrho_G}\right)`}
        reads={m("level")}
        symbols={[
          { tex: String.raw`\Delta H`, meaning: s("dH"), unit: "cm" },
          { tex: "A", meaning: s("A"), unit: "cm²" },
        ]}
      />
      <p>{m("level_numbers")}</p>
    </>
  );
}

export function CrownModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <RoomEquations />
      <ShowingEquations />
      <p>
        {m("to_diver")} <TextLink href={exhibitEntry("diver").path}>{t("experiments.exhibits.diver.title")}</TextLink>
      </p>
    </>
  );
}

export function CrownComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.crown.computed.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\varrho = \varrho_W\,\frac{m}{m - m'}`}
        reads={c("density")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "g/cm³" },
          { tex: String.raw`\varrho_W`, meaning: s("rhoW"), unit: "g/cm³" },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "m'", meaning: s("mw"), unit: "g" },
        ]}
      />
      <Equation
        tex={String.raw`s_S = \frac{1/\varrho - 1/\varrho_G}{1/\varrho_S - 1/\varrho_G}`}
        reads={c("silver")}
        symbols={[
          { tex: "s_S", meaning: s("sS") },
          { tex: String.raw`\varrho_S`, meaning: s("rhoS"), unit: "g/cm³" },
          { tex: String.raw`\varrho_G`, meaning: s("rhoG"), unit: "g/cm³" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function CrownTrick({ crown }: { crown: Crown | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.crown.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("same")}</p>
      {crown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView crown={crown} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.crown.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("limits")}</p>
    </>
  );
}
