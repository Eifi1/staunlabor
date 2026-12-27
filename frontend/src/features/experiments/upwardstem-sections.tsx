/**
 * The text below the play on the stem that finds its way up: `UpwardstemModel`, `UpwardstemComputed`, `UpwardstemTrick`. The page
 * holds the state and the play, `upwardstem-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./upwardstem-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.upwardstem.${part}.${key}`);
}

/** The two things every piece of the stem feels. */
function FeelEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const angle = { tex: "A", meaning: s("A"), unit: "rad" };
  const bend = { tex: "C", meaning: s("C"), unit: "rad/cm" };
  const beta = { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad/(cm·h)" };
  const gamma = { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/h" };
  return (
    <>
      <Equation
        tex={String.raw`\frac{\partial C}{\partial t} = -\beta\,\sin A`}
        reads={m("sine")}
        symbols={[bend, { tex: "t", meaning: s("t"), unit: "h" }, beta, angle]}
      />
      <Equation
        tex={String.raw`\frac{\partial C}{\partial t} = -\beta\,\sin A - \gamma\,C`}
        reads={m("both")}
        symbols={[bend, { tex: "t", meaning: s("t"), unit: "h" }, beta, angle, gamma]}
      />
      <p>{m("lever")}</p>
      <Equation
        tex={String.raw`B = \frac{\beta\,L}{\gamma}`}
        reads={m("bending")}
        symbols={[{ tex: "B", meaning: s("B") }, beta, { tex: "L", meaning: s("L"), unit: "cm" }, gamma]}
      />
      <Equation
        tex={String.raw`\tan\frac{A_L}{2} = \tan\frac{A_0}{2}\;e^{-B}`}
        reads={m("rest")}
        symbols={[
          { tex: "A_L", meaning: s("AL"), unit: "rad" },
          { tex: "A_0", meaning: s("A0"), unit: "rad" },
          { tex: "B", meaning: s("B") },
        ]}
      />
    </>
  );
}

export function UpwardstemModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("grains")}</p>
      <p>{m("side")}</p>
      <FeelEquations />
      <p>{m("disc")}</p>
      <p>{m("real")}</p>
      <p>
        {m("to_sunflower")}{" "}
        <TextLink href={exhibitEntry("sunflower").path}>{t("experiments.exhibits.sunflower.title")}</TextLink>
      </p>
    </>
  );
}

export function UpwardstemComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("stepped")}</p>
      <Equation
        tex={String.raw`A(s, t) = A_0 + \int_0^s C(s', t)\,\mathrm{d}s'`}
        reads={c("angle")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "rad" },
          { tex: "s", meaning: s("s"), unit: "cm" },
          { tex: "s'", meaning: s("s1"), unit: "cm" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: "A_0", meaning: s("A0"), unit: "rad" },
          { tex: "C", meaning: s("C"), unit: "rad/cm" },
        ]}
      />
      <p>{c("turning")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function UpwardstemTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("bend")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
    </>
  );
}
