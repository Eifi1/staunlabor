/**
 * The text below the house of cards' play: `CardhouseModel`, `CardhouseComputed`, `CardhouseTrick`. The page holds the
 * state and the play, `cardhouse-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cardhouse-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** One pair under a load: the weight on a foot, the push outwards, and the friction the two ask for. */
function PairEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cardhouse.model.${key}`);
  const s = (key: string) => t(`experiments.cardhouse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N = G + \tfrac12 A`}
        reads={m("press")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "G", meaning: s("G"), unit: "N" },
          { tex: "A", meaning: s("A"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`R\,L\cos\theta = \tfrac12\,(G + A)\,L\sin\theta`}
        reads={m("turning")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\mu_{\text{n}} = \frac{R}{N} = \frac{G + A}{2G + A}\,\tan\theta`}
        reads={m("need")}
        symbols={[
          { tex: String.raw`\mu_{\text{n}}`, meaning: s("need") },
          { tex: String.raw`\tan\theta`, meaning: s("tan") },
        ]}
      />
      <Equation
        tex={String.raw`\tfrac12\tan\theta \le \mu_{\text{n}} < \tan\theta`}
        reads={m("between")}
        symbols={[
          { tex: String.raw`\mu_{\text{n}}`, meaning: s("need") },
          { tex: String.raw`\tan\theta`, meaning: s("tan") },
        ]}
      />
    </>
  );
}

/** Where to read on: one leaning ladder, and the other house that needs no glue. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["ladder", "to_ladder"],
    ["overhang", "to_overhang"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.cardhouse.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function CardhouseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cardhouse.model.${key}`);
  const s = (key: string) => t(`experiments.cardhouse.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <PairEquations />
      <p>{m("upstairs")}</p>
      <Equation
        tex={String.raw`2\,L\sin\theta \le L \;\Rightarrow\; \theta \le 30^\circ`}
        reads={m("reach")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Neighbours />
    </>
  );
}

export function CardhouseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cardhouse.computed.${key}`);
  const s = (key: string) => t(`experiments.cardhouse.symbols.${key}`);
  return (
    <>
      <p>{c("down")}</p>
      <Equation
        tex={String.raw`A_i = \left(N_{i-1} + \tfrac12 G\right) + \left(N_i + \tfrac12 G\right)`}
        reads={c("ridge")}
        symbols={[
          { tex: "A_i", meaning: s("Ai"), unit: "N" },
          { tex: "N_{i-1},\\ N_i", meaning: s("Ni"), unit: "N" },
          { tex: "G", meaning: s("G"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`Z = \frac{n\,(3n + 1)}{2}`}
        reads={c("count")}
        symbols={[
          { tex: "Z", meaning: s("Z") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CardhouseTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.cardhouse.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cardhouse.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("steep")}</p>
      <p>{w("berg")}</p>
    </>
  );
}
