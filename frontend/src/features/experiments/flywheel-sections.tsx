/**
 * The text below the flywheel's play: `FlywheelModel`, `FlywheelComputed`, `FlywheelTrick`.
 *
 * Apart from `flywheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `flywheel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MaterialsChart } from "./flywheel-views";

export function FlywheelModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flywheel.model.${key}`);
  const s = (key: string) => t(`experiments.flywheel.symbols.${key}`);
  const strength = [
    { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
    { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E = \tfrac12\,I\,\omega^2 = \tfrac12\,m\,v^2, \qquad I = m\,r^2, \quad v = \omega\,r`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma = \rho\,v^2`}
        reads={m("tension")}
        symbols={[...strength, { tex: "v", meaning: s("v"), unit: "m/s" }]}
      />
      <p>{m("tension_numbers")}</p>
      <Equation
        tex={String.raw`\frac{E}{m} = \frac{\sigma}{2\,\rho}`}
        reads={m("per_kg")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "J" }, { tex: "m", meaning: s("m"), unit: "kg" }, ...strength]}
      />
      <p>{m("per_kg_numbers")}</p>
      <Equation
        tex={String.raw`\frac{E}{m} = K\,\frac{\sigma}{\rho}`}
        reads={m("shape")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "K", meaning: s("K") },
          ...strength,
        ]}
      />
      <p>{m("shape_numbers")}</p>
      <Equation
        tex={String.raw`E(t) = E_0\,(1 - q)^{t/T}`}
        reads={m("standing")}
        symbols={[
          { tex: "E(t)", meaning: s("Et"), unit: "J" },
          { tex: "E_0", meaning: s("E0"), unit: "J" },
          { tex: "q", meaning: s("q") },
          { tex: "T", meaning: s("T"), unit: "h" },
          { tex: "t", meaning: s("t"), unit: "h" },
        ]}
      />
      <p>{m("standing_numbers")}</p>
      <p>{m("bus")}</p>
      <p>
        {m("lake")}{" "}
        <TextLink href={exhibitEntry("reservoir").path}>{t("experiments.exhibits.reservoir.title")}</TextLink>
      </p>
    </>
  );
}

export function FlywheelComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.flywheel.computed.${key}`);
  const s = (key: string) => t(`experiments.flywheel.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`E_\text{R} = \min\!\left(\eta \cdot \tfrac12\,M\,(u_0^2 - u^2),\; a\,\frac{\sigma}{2\,\rho}\,m\right)`}
        reads={c("in")}
        symbols={[
          { tex: String.raw`E_\text{R}`, meaning: s("ER"), unit: "J" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`u_1 = \sqrt{\frac{2\,\eta\,E_\text{R}}{M}}`}
        reads={c("out")}
        symbols={[
          { tex: "u_1", meaning: s("u1"), unit: "m/s" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: String.raw`E_\text{R}`, meaning: s("ERfull"), unit: "J" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlywheelTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.flywheel.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MaterialsChart />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("light")}</p>
      <p>{s("real")}</p>
    </>
  );
}
