/**
 * The text below the play of the car that backs into a gap: `ParkingModel`, `ParkingComputed`, `ParkingTrick`.
 *
 * Apart from `parking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `parking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./parking-views";
import type { Parking } from "./simulate/parking";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.parking.${part}.${key}`);
}

/** The circles of the rear wheel and of the front corner, and the least gap. */
function GapEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const rho = { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" };
  const corner = { tex: "R", meaning: s("R"), unit: "m" };
  const base = { tex: String.raw`\ell`, meaning: s("l"), unit: "m" };
  const nose = { tex: "k", meaning: s("k"), unit: "m" };
  return (
    <>
      <Equation
        tex={String.raw`\rho = \sqrt{r^2 - \ell^2}`}
        reads={m("wheel")}
        symbols={[rho, { tex: "r", meaning: s("r"), unit: "m" }, base]}
      />
      <Equation
        tex={String.raw`R = \sqrt{\rho^2 + (\ell + k)^2}`}
        reads={m("corner")}
        symbols={[corner, rho, base, nose]}
      />
      <p>{m("circles")}</p>
      <Equation
        tex={String.raw`\begin{aligned} G = L &+ \sqrt{R^2 - (\rho - b)^2} \\ &- (\ell + k) \end{aligned}`}
        reads={m("gap")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          corner,
          rho,
          { tex: "b", meaning: s("b"), unit: "m" },
          base,
          nose,
        ]}
      />
    </>
  );
}

export function ParkingModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <GapEquations />
      <p>{m("numbers")}</p>
      <p>{m("arcs")}</p>
      <Equation
        tex={String.raw`\begin{aligned} b + c &= 2m\,(1 - \cos\varphi) \\ m &= \rho - \frac{w}{2} \end{aligned}`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
        ]}
      />
      <p>{m("start")}</p>
      <p>{m("real")}</p>
      <p>
        {m("differential")}{" "}
        <TextLink href={exhibitEntry("differential").path}>{t("experiments.exhibits.differential.title")}</TextLink>
      </p>
    </>
  );
}

export function ParkingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x &= x_0 - m\sin\psi \\ y &= y_0 - m\,(1 - \cos\psi) \end{aligned}`}
        reads={c("arc")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "x_0, y_0", meaning: s("start"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ParkingTrick({ parking }: { parking: Parking | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("corner")}</p>
      {parking && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView parking={parking} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("backwards")}</p>
      <p>{w("tighter")}</p>
    </>
  );
}
