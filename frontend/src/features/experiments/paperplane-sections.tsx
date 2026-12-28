/**
 * The text below the play on the paper plane and its nose weight: `PaperplaneModel`, `PaperplaneComputed`, `PaperplaneTrick`. The page
 * holds the state and the play, `paperplane-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./paperplane-views";
import { balance } from "./simulate/paperplane";

/** The clip of the trick's chart whose balance is marked, g. */
const MARKED_G = 0.5;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.paperplane.${part}.${key}`);
}

/** The centre of mass, the centre of lift, and the glide. */
function BalanceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`r = \frac{1}{2}\,\frac{m_K}{m_P + m_K}`}
        reads={m("mass")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "m_K", meaning: s("clip"), unit: "g" },
          { tex: "m_P", meaning: s("paper"), unit: "g" },
        ]}
      />
      <Equation
        tex={String.raw`p(\alpha) = 0.3 - 3.5\,\alpha^2`}
        reads={m("lift")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`p(\alpha) = r, \qquad G = \frac{c_A(\alpha)}{c_W(\alpha)}`}
        reads={m("balance")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "r", meaning: s("r") },
          { tex: "G", meaning: s("G") },
          { tex: "c_A", meaning: s("cA") },
          { tex: "c_W", meaning: s("cW") },
        ]}
      />
    </>
  );
}

export function PaperplaneModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <p>{m("numbers")}</p>
      <p>{m("modes")}</p>
      <p>{m("waves")}</p>
      <Equation
        tex={String.raw`T = \sqrt{2}\,\pi\,\frac{v}{g}`}
        reads={m("wave")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

export function PaperplaneComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`I\,\dot\omega = F\,\ell\,(p - r) - M_D`}
        reads={c("turning")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\dot\omega`, meaning: s("omega"), unit: "1/s²" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\ell`, meaning: s("chord"), unit: "m" },
          { tex: "p", meaning: s("p") },
          { tex: "r", meaning: s("r") },
          { tex: "M_D", meaning: s("MD"), unit: "N·m" },
        ]}
      />
      <p>{c("fitted")}</p>
      <p>{c("kinds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PaperplaneTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("moves")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView balanceDeg={balance(MARKED_G).wind_deg} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.paperplane.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("folded")}</p>
      <p>
        {w("wing")} <TextLink href={exhibitEntry("wing").path}>{t("experiments.exhibits.wing.title")}</TextLink>
      </p>
    </>
  );
}
