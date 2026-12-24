/**
 * The text below the play of the page `flamecolour`: `FlamecolourModel`,
 * `FlamecolourComputed`, `FlamecolourTrick`.
 *
 * Apart from `flamecolour-page.tsx` from the first line (the size limits): the page holds
 * the state and the play, `flamecolour-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EyeView } from "./flamecolour-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.flamecolour.${part}.${key}`);
}

function ToExhibit({ exhibit }: { exhibit: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>;
}

export function FlamecolourModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>
        {m("intro")} {m("balmer")} <ToExhibit exhibit="balmer" />
      </p>
      <Equation
        tex={String.raw`\frac{N^*}{N} = \frac{g}{g_0}\,e^{-E/(k\,T)}`}
        reads={m("lifted")}
        symbols={[
          { tex: "N^*", meaning: s("Nstar") },
          { tex: "N", meaning: s("N") },
          { tex: "g, g_0", meaning: s("g") },
          { tex: "E", meaning: s("E"), unit: "eV" },
          { tex: "k", meaning: s("k"), unit: "eV/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("lifted_numbers")}</p>
      <p>{m("bright_intro")}</p>
      <Equation
        tex={String.raw`H \propto \frac{N^*}{N}\,A\,\frac{V(\lambda)}{\lambda}`}
        reads={m("bright")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: "N^*/N", meaning: s("share") },
          { tex: "A", meaning: s("A"), unit: "1/s" },
          { tex: "V", meaning: s("V") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>{m("bright_numbers")}</p>
      <p>{m("molecules")}</p>
    </>
  );
}

export function FlamecolourComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`s' = \frac{\sum_\text{Na} b_i\,\tau_i^{\,n}}{\sum_\text{all} b_i\,\tau_i^{\,n}}`}
        reads={c("share")}
        symbols={[
          { tex: "s'", meaning: s("sprime") },
          { tex: "b_i", meaning: s("b") },
          { tex: String.raw`\tau_i`, meaning: s("tau") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("glass_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlamecolourTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("fireworks")}</p>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EyeView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.flamecolour.eye.caption")}
        </figcaption>
      </figure>
      <p>{w("glass")}</p>
      <p>
        {w("history")} {w("sodium")} <ToExhibit exhibit="sodium" />
      </p>
    </>
  );
}
