/**
 * The text below the camera's play: `CameraModel`, `CameraComputed`, `CameraTrick`.
 *
 * `camera-page.tsx` holds the state and the play, `camera-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ConeView } from "./camera-views";
import type { Shot } from "./simulate/camera";

export function CameraModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.camera.model.${key}`);
  const s = (key: string) => t(`experiments.camera.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{1}{f} = \frac{1}{s} + \frac{1}{v}`}
        reads={m("lens")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "v", meaning: s("v"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`b = A\,\frac{v}{s}\,\frac{|d - s|}{d}, \qquad A = \frac{f}{N}`}
        reads={m("disc")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: "A", meaning: s("A"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "v", meaning: s("v"), unit: "mm" },
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("disc_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} H = \frac{f^2}{N\,c} + f \\ s_\text{near} = \frac{s\,(H - f)}{H + s - 2f}, \quad s_\text{far} = \frac{s\,(H - f)}{H - s} \end{gathered}`}
        reads={m("limits")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "mm" },
          { tex: "c", meaning: s("c"), unit: "mm" },
          { tex: String.raw`s_\text{near},\, s_\text{far}`, meaning: s("limits"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("limits_numbers")}</p>
      <Equation
        tex={String.raw`b_\lambda = 2.44\,\lambda\,\frac{v}{A}`}
        reads={m("spread")}
        symbols={[
          { tex: String.raw`b_\lambda`, meaning: s("airy"), unit: "mm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "mm" },
          { tex: "v", meaning: s("v"), unit: "mm" },
          { tex: "A", meaning: s("A"), unit: "mm" },
        ]}
      />
      <p>{m("spread_numbers")}</p>
      <Equation
        tex={String.raw`b = A\left(1 + \frac{v}{d}\right), \qquad A_\text{best} = \sqrt{2.44\,\lambda\,v}`}
        reads={m("open")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: "A", meaning: s("A"), unit: "mm" },
          { tex: "v", meaning: s("v_open"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: String.raw`A_\text{best}`, meaning: s("best"), unit: "mm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "mm" },
        ]}
      />
      <p>{m("open_numbers")}</p>
      <p>{m("light")}</p>
      <p>{m("phone")}</p>
    </>
  );
}

export function CameraComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.camera.computed.${key}`);
  const s = (key: string) => t(`experiments.camera.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`b_\text{all} = \sqrt{b^2 + b_\lambda^2}`}
        reads={c("sum")}
        symbols={[
          { tex: String.raw`b_\text{all}`, meaning: s("all"), unit: "mm" },
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: String.raw`b_\lambda`, meaning: s("airy"), unit: "mm" },
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CameraTrick({ shot }: { shot: Shot | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.camera.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {shot && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ConeView shot={shot} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.camera.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("hole")}</p>
      <p>{w("phone")}</p>
    </>
  );
}
