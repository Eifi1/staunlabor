/**
 * The text below the rider on the wall: `WallriderModel`, `WallriderComputed`, `WallriderTrick`. The page holds the state and
 * the play, `wallrider-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/wallrider";
import { TrickView } from "./wallrider-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.wallrider.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function WallriderModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("push_intro")}</p>
      <Equation
        tex={String.raw`n = \frac{v^2\,r}{R^2\,g}, \quad r = R - h\cos\varphi`}
        reads={m("push")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`n \ge \frac{1}{\mu}, \quad v_0 = R\,\sqrt{\frac{g}{\mu\,r}}`}
        reads={m("least")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\tan\varphi = \frac{1}{n}`}
        reads={m("lean")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`n_\text{F} = \sqrt{1 + n^2}`}
        reads={m("felt")}
        symbols={[
          { tex: String.raw`n_\text{F}`, meaning: s("nF") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("record")}</p>
      <p>{m("real")}</p>
      <Linked text={m("road")} exhibit="leanoff" />
      <Linked text={m("habitat")} exhibit="spinhabitat" />
    </>
  );
}

export function WallriderComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("halving")}</p>
      <Equation
        tex={String.raw`a = g\left(1 - \frac{v^2}{v_0^2}\right)`}
        reads={c("slide")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's three walls, each ridden as slowly as it holds. */
export function WallriderTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("mass")}</p>
    </>
  );
}
