/**
 * The text below the leaning tower's play: `PisaModel`, `PisaComputed`, `PisaTrick`. The page holds the state and the
 * play, `pisa-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HistoryView } from "./pisa-views";

/** The weight that turns the tower over, the ground that turns it back, and the one over the other. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pisa.model.${key}`);
  const s = (key: string) => t(`experiments.pisa.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`M_o = W h \sin\alpha`}
        reads={m("over")}
        symbols={[
          { tex: "M_o", meaning: s("Mo"), unit: "Nm" },
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`M_s = \frac{E' D^3}{6}\,(\alpha - \alpha_0)`}
        reads={m("back")}
        symbols={[
          { tex: "M_s", meaning: s("Ms"), unit: "Nm" },
          { tex: "E'", meaning: s("E"), unit: "Pa" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`FS = \frac{E' D^3}{6\, W h}`}
        reads={m("safety")}
        symbols={[
          { tex: "FS", meaning: s("FS") },
          { tex: "E'", meaning: s("E"), unit: "Pa" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The other limit, the centre over the edge, and the push under the two edges. */
function EdgeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pisa.model.${key}`);
  const s = (key: string) => t(`experiments.pisa.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\tan\alpha_K = \frac{D}{2h}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\alpha_K`, meaning: s("alphaK"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} p_{S,N} = \frac{4W}{\pi D^2}\left(1 \pm \frac{8e}{D}\right) \\ e = h \sin\alpha \end{gathered}`}
        reads={m("push")}
        symbols={[
          { tex: "p_S", meaning: s("pS"), unit: "Pa" },
          { tex: "p_N", meaning: s("pN"), unit: "Pa" },
          { tex: "e", meaning: s("e"), unit: "m" },
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Where to read on: the ruler that gives way in the same manner, and the crane that tips over its base's edge. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["buckling", "to_buckling"],
    ["crane", "to_crane"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.pisa.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function PisaModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pisa.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <p>{m("nearly")}</p>
      <EdgeEquations />
      <p>{m("built")}</p>
      <p>{m("digging")}</p>
      <Neighbours />
    </>
  );
}

export function PisaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pisa.computed.${key}`);
  const s = (key: string) => t(`experiments.pisa.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`FS\,(\alpha - \alpha_0) = \sin\alpha`}
        reads={c("rest")}
        symbols={[
          { tex: "FS", meaning: s("FS") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`H_c = H \sqrt{FS}`}
        reads={c("critical")}
        symbols={[
          { tex: "H_c", meaning: s("Hc"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "FS", meaning: s("FS") },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PisaTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pisa.sweet.holds")}</p>
      <p>{t("experiments.pisa.sweet.nearly")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HistoryView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.pisa.history.caption")}</figcaption>
      </figure>
      <p>{t("experiments.pisa.sweet.saved")}</p>
    </>
  );
}
