/**
 * The text below the branching ink's play: `InkModel`, `InkComputed`, `InkTrick`.
 *
 * Apart from `ink-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ink-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { FingerView } from "./ink-views";
import {
  GAP_RANGE_M,
  OIL_TENSION_N_M,
  OIL_VISCOSITY_PA_S,
  SPEED_RANGE_M_S,
  fastestWavelengthM,
  grow,
  newestPlaces,
} from "./simulate/ink";

/** The cell the trick computes for: the plates' gap, mm, and the boundary's speed, mm/s. */
export type Cell = { gap_mm: number; speed_mm_s: number };

export function InkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ink.model.${key}`);
  const s = (key: string) => t(`experiments.ink.symbols.${key}`);
  const gap = { tex: "b", meaning: s("b"), unit: "m" };
  const viscosity = { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\mathbf{u} = -\frac{b^2}{12\,\mu}\,\nabla p, \qquad \nabla^2 p = 0`}
        reads={m("darcy")}
        symbols={[
          { tex: String.raw`\mathbf{u}`, meaning: s("u"), unit: "m/s" },
          gap,
          viscosity,
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{m("unstable")}</p>
      <Equation
        tex={String.raw`s(k) = k\,V - \frac{\sigma\,b^2}{12\,\mu}\,k^3`}
        reads={m("rate")}
        symbols={[
          { tex: "s(k)", meaning: s("s"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
        ]}
      />
      <p>{m("channel")}</p>
      <figure className="space-y-1">
        <FingerView />
        <figcaption className="text-center text-caption text-muted">{m("finger_caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`x = \frac{2(1-\lambda)}{\pi}\,\ln\cos\frac{\pi y}{2\lambda}, \qquad \lambda = \tfrac{1}{2}`}
        reads={m("finger")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "1" },
          { tex: "y", meaning: s("y"), unit: "1" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1" },
        ]}
      />
      <p>{m("walkers")}</p>
      <Equation
        tex={String.raw`N \propto R_g^{\,D}, \qquad D \approx 1.71, \qquad 2^{D} \approx 3.3`}
        reads={m("mass")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "1" },
          { tex: "R_g", meaning: s("Rg"), unit: s("lattice") },
          { tex: "D", meaning: s("D"), unit: "1" },
        ]}
      />
      <p>{m("lattice")}</p>
    </>
  );
}

export function InkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ink.computed.${key}`);
  const s = (key: string) => t(`experiments.ink.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`R_l^2 \le x^2 + y^2 < (R_l + 1)^2, \qquad R_l = \lfloor r_{\max} \rfloor + 6`}
        reads={c("ring")}
        symbols={[
          { tex: "x, y", meaning: c("xy"), unit: s("lattice") },
          { tex: "R_l", meaning: c("Rl"), unit: s("lattice") },
          { tex: String.raw`r_{\max}`, meaning: c("rmax"), unit: s("lattice") },
        ]}
      />
      <p>{c("walk")}</p>
      <p>{c("far")}</p>
      <Equation
        tex={String.raw`\Delta(x+y) = 2B_1 - k, \quad \Delta(x-y) = 2B_2 - k, \qquad B_1, B_2 \sim \mathrm{Bin}\!\left(k, \tfrac{1}{2}\right)`}
        reads={c("jump")}
        symbols={[
          { tex: "k", meaning: c("k"), unit: c("steps") },
          { tex: "B_1, B_2", meaning: c("B"), unit: "1" },
        ]}
      />
      <p>{c("fit")}</p>
      <Equation
        tex={String.raw`D = \frac{\sum_j (\xi_j - \bar\xi)(\eta_j - \bar\eta)}{\sum_j (\xi_j - \bar\xi)^2}, \qquad \xi_j = \ln R_g(N_j), \quad \eta_j = \ln N_j`}
        reads={c("least")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "1" },
          { tex: "N_j", meaning: c("Nj"), unit: "1" },
          { tex: "R_g(N_j)", meaning: c("RgN"), unit: s("lattice") },
        ]}
      />
      <p>{c("random")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Where the exhibit's newest tenth stuck, against where the whole cluster lies. */
function NewestFigures({ particles, seed }: { particles: number; seed: number }) {
  const { t } = useTranslation();
  const places = useMemo(() => {
    const run = grow(particles, 1, seed);
    return newestPlaces(run.xs, run.ys);
  }, [particles, seed]);
  return (
    <Figures
      title={t("experiments.ink.sweet.newest_title", { particles })}
      tiles={[
        {
          key: "all",
          label: t("experiments.ink.sweet.all_inside"),
          value: 100 * places.allInside,
          digits: 0,
          unit: "%",
        },
        { key: "inside", label: t("experiments.ink.sweet.inside"), value: 100 * places.inside, digits: 0, unit: "%" },
        {
          key: "outside",
          label: t("experiments.ink.sweet.outside"),
          value: 100 * places.outside,
          digits: 0,
          unit: "%",
        },
      ]}
    />
  );
}

/** The fastest-growing wavelength for the gap and the speed as set. */
function FingerWidth({ cell, onChange }: { cell: Cell; onChange: (next: Cell) => void }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.ink.sweet.${key}`);
  const fastest = 1000 * fastestWavelengthM(cell.gap_mm / 1000, cell.speed_mm_s / 1000);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <SliderField
        label={w("gap")}
        unit="mm"
        value={cell.gap_mm}
        min={1000 * GAP_RANGE_M[0]}
        max={1000 * GAP_RANGE_M[1]}
        step={0.01}
        digits={3}
        log
        onChange={(v) => onChange({ ...cell, gap_mm: v })}
      />
      <SliderField
        label={w("speed")}
        unit="mm/s"
        value={cell.speed_mm_s}
        min={1000 * SPEED_RANGE_M_S[0]}
        max={1000 * SPEED_RANGE_M_S[1]}
        step={0.1}
        digits={2}
        log
        onChange={(v) => onChange({ ...cell, speed_mm_s: v })}
      />
      <div className="md:col-span-2">
        <Figures
          tiles={[
            { key: "fastest", label: w("fastest"), value: fastest, digits: 1, unit: "mm" },
            { key: "split", label: w("split"), value: 2 * fastest, digits: 1, unit: "mm" },
          ]}
        />
      </div>
    </div>
  );
}

/** The trick: the tips catch the walkers; in the ink, a finger too wide splits. */
export function InkTrick({
  particles,
  seed,
  cell,
  onCell,
}: {
  particles: number;
  seed: number;
  cell: Cell;
  onCell: (next: Cell) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.ink.sweet.${key}`);
  const s = (key: string) => t(`experiments.ink.symbols.${key}`);
  return (
    <>
      <p>{w("tips")}</p>
      <NewestFigures particles={particles} seed={seed} />
      <p>{w("ink")}</p>
      <Equation
        tex={String.raw`\lambda_c = \pi\, b\,\sqrt{\frac{\sigma}{\mu\, V}}`}
        reads={w("fastest_reads")}
        symbols={[
          { tex: String.raw`\lambda_c`, meaning: s("lambda_c"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
        ]}
      />
      <p>
        {t("experiments.ink.sweet.oil", {
          viscosity: formatNumber(1000 * OIL_VISCOSITY_PA_S, 1, locale),
          tension: formatNumber(1000 * OIL_TENSION_N_M, 1, locale),
        })}
      </p>
      <FingerWidth cell={cell} onChange={onCell} />
      <p>{w("walkers")}</p>
    </>
  );
}
