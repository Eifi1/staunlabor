/**
 * The text below the play of the page on why the sun shines: `BindingModel`,
 * `BindingComputed`, `BindingTrick`.
 *
 * Apart from `binding-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `binding-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { DropChart } from "./binding-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.binding.${part}.${key}`);
}

/** Mass gone is energy out; how firmly a nucleus is bound. */
function MassEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`Q = (m_1 - m_2)\,c^2`}
        reads={m("energy")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\frac{B}{A} = \frac{(Z\,m_\mathrm{H} + N\,m_\mathrm{n} - M)\,c^2}{A}`}
        reads={m("bound")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "J" },
          { tex: "A", meaning: s("A") },
          { tex: "Z", meaning: s("Z") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`m_\mathrm{H}`, meaning: s("mH"), unit: "kg" },
          { tex: String.raw`m_\mathrm{n}`, meaning: s("mn"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** What the sun loses, and how long a tenth of it lasts. */
function SunEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{\Delta m}{\Delta t} = \frac{L}{c^2}`}
        reads={m("sun")}
        symbols={[
          { tex: String.raw`\Delta m`, meaning: s("dm"), unit: "kg" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "W" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{f\,\varepsilon\,M_\odot\,c^2}{L}`}
        reads={m("life")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`M_\odot`, meaning: s("Msun"), unit: "kg" },
          { tex: "L", meaning: s("L"), unit: "W" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
    </>
  );
}

export function BindingModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <MassEquations />
      <p>{m("summit")}</p>
      <p>{m("halves")}</p>
      <p>{m("fission")}</p>
      <SunEquations />
      <p>
        {m("middle")} <TextLink href={exhibitEntry("compost").path}>{t("experiments.exhibits.compost.title")}</TextLink>
      </p>
    </>
  );
}

export function BindingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{B}{A} \approx a_V - \frac{a_S}{A^{1/3}} - \frac{a_C\,Z(Z-1)}{A^{4/3}} \\ {} - \frac{a_A\,(N-Z)^2}{A^2} \pm \frac{a_P}{A^{3/2}} \end{gathered}`}
        reads={c("drop")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "MeV" },
          { tex: "A", meaning: s("A") },
          { tex: "Z", meaning: s("Z") },
          { tex: "N", meaning: s("N") },
          { tex: "a_V", meaning: s("aV"), unit: "MeV" },
          { tex: "a_S", meaning: s("aS"), unit: "MeV" },
          { tex: "a_C", meaning: s("aC"), unit: "MeV" },
          { tex: "a_A", meaning: s("aA"), unit: "MeV" },
          { tex: "a_P", meaning: s("aP"), unit: "MeV" },
        ]}
      />
      <p>{c("fits")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BindingTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("drop")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DropChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
