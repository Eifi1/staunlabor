/**
 * The text below the play of the year's warmth sinking into the ground:
 * `CellarModel`, `CellarComputed`, `CellarTrick`.
 *
 * Apart from `cellar-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cellar-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cellar-views";
import type { Ground } from "./simulate/cellar";

export function CellarModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cellar.model.${key}`);
  const s = (key: string) => t(`experiments.cellar.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`T(z,t) = T_m + A\,e^{-z/d}\,\cos\!\Big(\omega\,(t-t_0) - \frac{z}{d}\Big)`}
        reads={m("wave")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T_m", meaning: s("Tm"), unit: "°C" },
          { tex: "A", meaning: s("A"), unit: "K" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
        ]}
      />
      <p>{m("cellar")}</p>
      <Equation
        tex={String.raw`d = \sqrt{\frac{\kappa\,P}{\pi}}`}
        reads={m("skin")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "m²/s" },
          { tex: "P", meaning: s("P"), unit: "s" },
        ]}
      />
      <p>{m("grounds")}</p>
      <Equation
        tex={String.raw`z_0 = d\,\ln\frac{A}{T_m}`}
        reads={m("frost")}
        symbols={[
          { tex: "z_0", meaning: s("z0"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "K" },
          { tex: "T_m", meaning: s("Tm"), unit: "°C" },
        ]}
      />
      <p>{m("davos")}</p>
    </>
  );
}

export function CellarComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cellar.computed.${key}`);
  const s = (key: string) => t(`experiments.cellar.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\partial T}{\partial t} = \kappa\,\frac{\partial^2 T}{\partial z^2}`}
        reads={c("balance")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "m²/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
      <p>{c("water")}</p>
    </>
  );
}

export function CellarTrick({ ground }: { ground: Ground | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cellar.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.cellar.sweet.trick")}</p>
      <p>{t("experiments.cellar.sweet.half")}</p>
      {ground && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView ground={ground} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.cellar.trick.caption")}
          </figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\frac{A(z)}{A} = e^{-2\pi\,\Delta t/P}`}
        reads={t("experiments.cellar.sweet.one")}
        symbols={[
          { tex: "A(z)", meaning: s("Az"), unit: "K" },
          { tex: "A", meaning: s("A"), unit: "K" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "P", meaning: s("P"), unit: "s" },
        ]}
      />
      <p>{t("experiments.cellar.sweet.edinburgh")}</p>
    </>
  );
}
