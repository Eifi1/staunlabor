/**
 * The text below the bucket radio's play: `BucketModel`, `BucketComputed`, `BucketTrick`.
 *
 * Apart from `bucket-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bucket-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bucket-views";
import { figures, START_HZ, type Radio } from "./simulate/bucket";

/** A face's power and the piston's resistance in a wall. */
function PowerEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bucket.model.${key}`);
  const s = (key: string) => t(`experiments.bucket.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\Pi = \tfrac12\,\rho\,c\,S\,U^2\,r`}
        reads={m("power")}
        symbols={[
          { tex: String.raw`\Pi`, meaning: s("Pi"), unit: "W" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <Equation
        tex={String.raw`r_\text{wall} = 1 - \frac{J_1(2ka)}{ka} \;\approx\; \tfrac12\,(ka)^2 \ \text{for}\ ka \ll 1, \qquad k = \frac{2\pi f}{c}`}
        reads={m("wall")}
        symbols={[
          { tex: String.raw`r_\text{wall}`, meaning: s("rwall") },
          { tex: "J_1", meaning: s("J1") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("wall_numbers")}</p>
    </>
  );
}

/** In the open: half of it with the back closed, the short circuit with it open. */
function OpenEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bucket.model.${key}`);
  const s = (key: string) => t(`experiments.bucket.symbols.${key}`);
  return (
    <>
      <p>{m("open_intro")}</p>
      <Equation
        tex={String.raw`r_\text{closed} = \tfrac12\,r_\text{wall}`}
        reads={m("half")}
        symbols={[{ tex: String.raw`r_\text{closed}`, meaning: s("rclosed") }]}
      />
      <Equation
        tex={String.raw`r_\text{open} = r_\text{wall}\left(1 - \frac{\sin kd}{kd}\right), \qquad d = h + \frac{8a}{3\pi}`}
        reads={m("short")}
        symbols={[
          { tex: String.raw`r_\text{open}`, meaning: s("ropen") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("short_numbers")}</p>
    </>
  );
}

/** The level at 1 m and the gain deep in the bass. */
function LevelEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bucket.model.${key}`);
  const s = (key: string) => t(`experiments.bucket.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`L = 10\,\log_{10}\frac{\Pi}{P_0} - 10\,\log_{10}\frac{4\pi\,(1\ \text{m})^2}{1\ \text{m}^2}, \qquad P_0 = 1\ \text{pW}`}
        reads={m("level")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "P_0", meaning: s("P0"), unit: "W" },
        ]}
      />
      <p>{m("level_numbers")}</p>
      <Equation
        tex={String.raw`\Delta L \;\to\; 10\,\log_{10}\frac{D^2\cdot D^2}{d_s^2\cdot d_s^2} = 40\,\log_{10}\frac{D}{d_s}`}
        reads={m("gain")}
        symbols={[
          { tex: String.raw`\Delta L`, meaning: s("DL"), unit: "dB" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "d_s", meaning: s("ds"), unit: "m" },
        ]}
      />
      <p>{m("gain_numbers")}</p>
    </>
  );
}

export function BucketModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bucket.model.intro")}</p>
      <PowerEquations />
      <OpenEquations />
      <LevelEquations />
    </>
  );
}

export function BucketComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bucket.computed.${key}`);
  const s = (key: string) => t(`experiments.bucket.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`J_1(x) = \frac{1}{\pi}\int_0^\pi \cos(\tau - x\sin\tau)\,\mathrm{d}\tau \;\approx\; \frac{1}{N}\sum_{j=0}^{N-1}\cos(\tau_j - x\sin\tau_j), \quad \tau_j = \frac{\pi\,(j + \frac12)}{N}, \quad N = \lfloor x\rfloor + 40`}
        reads={c("bessel")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "rad" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BucketTrick({ radio }: { radio: Radio | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bucket.sweet.trick")}</p>
      <p>{t("experiments.bucket.sweet.numbers")}</p>
      {radio && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView radio={radio} shown={figures(radio, START_HZ)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.bucket.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
