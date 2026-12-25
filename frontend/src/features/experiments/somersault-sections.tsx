/**
 * The text below the tucked somersault's play: `SomersaultModel`, `SomersaultComputed`, `SomersaultTrick`.
 *
 * The page holds the state and the play, `somersault-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { SomersaultRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PostureView } from "./somersault-views";

/** A sentence that ends in another exhibit's name. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function SomersaultModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.somersault.model.${key}`);
  const s = (key: string) => t(`experiments.somersault.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\omega = \frac{L}{I}`}
        reads={m("rate")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
        ]}
      />
      <Equation
        tex={String.raw`I = \sum_k m_k\,\left(i_k^2 + r_k^2\right)`}
        reads={m("inertia")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "k", meaning: s("k") },
          { tex: "m_k", meaning: s("mk"), unit: "kg" },
          { tex: "i_k", meaning: s("ik"), unit: "m" },
          { tex: "r_k", meaning: s("rk"), unit: "m" },
        ]}
      />
      <p>{m("pieces")}</p>
      <Equation
        tex={String.raw`E = \frac{L^2}{2\,I}`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
        ]}
      />
      <p>{m("muscles")}</p>
      <p>{m("filmed")}</p>
      <Linked text={m("platform")} exhibit="platform" />
      <Linked text={m("twist")} exhibit="twist" />
      <Linked text={m("cat")} exhibit="cat" />
    </>
  );
}

export function SomersaultComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.somersault.computed.${key}`);
  const s = (key: string) => t(`experiments.somersault.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T = \frac{v + \sqrt{v^2 + 2\,g\,H}}{g}`}
        reads={c("flight")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi = L \int_0^{T} \frac{\mathrm{d}t}{I(t)}`}
        reads={c("turned")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "I(t)", meaning: s("It"), unit: "kg·m²" },
        ]}
      />
      <p>{c("fold")}</p>
      <p>{c("trunk")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SomersaultTrick({ start }: { start: SomersaultRequest | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.somersault.sweet.answer")}</p>
      <p>{t("experiments.somersault.sweet.open")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PostureView diver={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.somersault.sweet.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
