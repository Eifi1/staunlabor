/**
 * The text below the play on the pole vault: `PolevaultModel`, `PolevaultComputed`, `PolevaultTrick`. The page holds the state and the play,
 * `polevault-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SpeedView } from "./polevault-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.polevault.${part}.${key}`);
}

/** The bare estimate, and the whole account up to the highest point. */
function AccountEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`H_0 = \frac{v^2}{2\,g} + h_0`}
        reads={m("bare")}
        symbols={[
          { tex: "H_0", meaning: s("H0"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h_0", meaning: s("h0"), unit: "m" },
        ]}
      />
      <p>{m("losses")}</p>
      <Equation
        tex={String.raw`H = H_0 - A + W - Q - R`}
        reads={m("account")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "H_0", meaning: s("H0"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: "Q", meaning: s("Q"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
    </>
  );
}

export function PolevaultModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <AccountEquations />
      <p>{m("numbers")}</p>
      <p>{m("arms")}</p>
      <p>{m("fit")}</p>
      <p>{m("study")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function PolevaultComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{P}{P_E} &= \Bigl(\frac{2\,K}{\pi}\Bigr)^2 \\[4pt] \frac{s}{L} &= \frac{2\,E}{K} - 1 \end{aligned}`}
        reads={c("pole")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "N" },
          { tex: "P_E", meaning: s("PE"), unit: "N" },
          { tex: "K", meaning: s("K") },
          { tex: "E", meaning: s("E") },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} m\,\vec a &= P\,\vec e + m\,\vec g \\[4pt] m\,g\,W &= \int P\,e_y\,\dot\ell\,\mathrm{d}t \end{aligned}`}
        reads={c("body")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec a`, meaning: s("a"), unit: "m/s²" },
          { tex: "P", meaning: s("P"), unit: "N" },
          { tex: String.raw`\vec e`, meaning: s("e") },
          { tex: "e_y", meaning: s("ey") },
          { tex: String.raw`\vec g`, meaning: s("gvec"), unit: "m/s²" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: String.raw`\dot\ell`, meaning: s("ldot"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("takeoff")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["highjump", "bow", "longjump"];

export function PolevaultTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SpeedView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.polevault.speed.caption")}
        </figcaption>
      </figure>
      <p>{w("record")}</p>
      <p>{w("bend")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
