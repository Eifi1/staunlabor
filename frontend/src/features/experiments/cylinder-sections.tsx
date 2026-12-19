/**
 * The text below the two-shapes play: `CylinderModel`, `CylinderComputed`, `CylinderTrick`.
 *
 * Apart from `cylinder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cylinder-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { CutView } from "./cylinder-views";
import { figures, outlineM, point, type Wire } from "./simulate/cylinder";

/** The two lines of sight and where they meet. */
function MeetEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cylinder.model.${key}`);
  const s = (key: string) => t(`experiments.cylinder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`r = \rho_v(\varphi)\,\frac{D + z}{D}, \qquad r = \rho_h(\varphi)\,\frac{D - z}{D}`}
        reads={m("sight")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho_v, \rho_h`, meaning: s("rho"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`z = D\,\frac{\rho_h - \rho_v}{\rho_v + \rho_h}, \qquad r = \frac{2\,\rho_v\,\rho_h}{\rho_v + \rho_h}`}
        reads={m("meet")}
        symbols={[
          { tex: "z", meaning: s("z_wire"), unit: "m" },
          { tex: "r", meaning: s("r_wire"), unit: "m" },
        ]}
      />
    </>
  );
}

export function CylinderModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cylinder.model.${key}`);
  const s = (key: string) => t(`experiments.cylinder.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <MeetEquations />
      <p>{m("meet_numbers")}</p>
      <p>{m("outlines")}</p>
      <Equation
        tex={String.raw`\rho(\varphi) = \frac{r_P\,r_Q\,\sin\Delta}{r_P\sin\alpha + r_Q\sin(\Delta - \alpha)}`}
        reads={m("outline")}
        symbols={[
          { tex: "r_P, r_Q", meaning: s("rPQ"), unit: "m" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("seen")}</p>
      <Equation
        tex={String.raw`\mathbf{b} = |\mathbf{E}|\;\frac{\bigl(\mathbf{d}\cdot\mathbf{e}_r,\ \mathbf{d}\cdot\mathbf{e}_u\bigr)}{\mathbf{d}\cdot\mathbf{e}_f}, \qquad \mathbf{d} = \mathbf{p} - \mathbf{E}`}
        reads={m("pinhole")}
        symbols={[
          { tex: String.raw`\mathbf{b}`, meaning: s("b"), unit: "m" },
          { tex: String.raw`\mathbf{E}`, meaning: s("E"), unit: "m" },
          { tex: String.raw`\mathbf{p}`, meaning: s("p"), unit: "m" },
          { tex: String.raw`\mathbf{e}_f, \mathbf{e}_r, \mathbf{e}_u`, meaning: s("e") },
        ]}
      />
      <p>{m("perception")}</p>
      <p>{m("numbers")}</p>
    </>
  );
}

export function CylinderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cylinder.computed.${key}`);
  const s = (key: string) => t(`experiments.cylinder.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`L = \sum_{k=0}^{719} \bigl|\mathbf{p}_{k+1} - \mathbf{p}_k\bigr|, \qquad \mathbf{p}_{720} = \mathbf{p}_0`}
        reads={c("length")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\mathbf{p}_k`, meaning: s("pk"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`m = \max_k\,\Bigl|\,|\mathbf{b}_k| - \rho\bigl(\operatorname{atan2}(b_{k,y},\, b_{k,x})\bigr)\Bigr|`}
        reads={c("miss")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "m" },
          { tex: String.raw`\mathbf{b}_k`, meaning: s("bk"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho_one"), unit: "m" },
        ]}
      />
      <p>{c("window")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CylinderTrick({ wire }: { wire: Wire | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const nearest = useMemo(() => (wire ? figures(wire).nearest_deg : 0), [wire]);
  if (!wire) return <p>{t("experiments.cylinder.sweet.trick")}</p>;
  const phi = nearest * (Math.PI / 180);
  const p = point(wire, phi);
  const cm = (v: number) => formatNumber(100 * v, 1, locale);
  return (
    <>
      <p>{t("experiments.cylinder.sweet.trick")}</p>
      <p>{t("experiments.cylinder.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CutView wire={wire} phi={phi} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.cylinder.trick.caption", {
            phi: formatNumber(nearest, 1, locale),
            front: cm(outlineM(wire.front, wire.front_m, phi)),
            back: cm(outlineM(wire.back, wire.back_m, phi)),
            z: cm(p[2]),
            r: cm(Math.hypot(p[0], p[1])),
          })}
        </figcaption>
      </figure>
    </>
  );
}
