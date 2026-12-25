/**
 * The visitor's own settings on the page "The big moon on the horizon": `MoonMatch`, two moons in one picture, the upper one
 * to set until both look equally big, then the measure laid on; with a landscape and without.
 *
 * Apart from `moonillusion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Until the measure is laid on
 * the page does not name the lower moon's width: its number would do the eye's work. Nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Trash2 } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { SceneView } from "./moonillusion-views";
import { IconAction } from "./play-controls";
import { meanPct, ROUNDS } from "./simulate/moonillusion";
import { SIDE } from "./stage";

type Scene = "with" | "without";
const SCENES: readonly Scene[] = ["with", "without"];
const NO_TRIES: Record<Scene, readonly number[]> = { with: [], without: [] };
/** The upper moon's width, in the drawing's units: every lower one lies well inside. */
const SIZE = { lowest: 24, highest: 84 } as const;

interface Round {
  scene: Scene;
  low: number;
  high: number;
  told: boolean;
}

/** The scene's `k`-th round; the bare sky begins half the list further on, so that the sizes differ. */
function fresh(scene: Scene, k: number): Round {
  const [low, high] = ROUNDS[(k + (scene === "with" ? 0 : ROUNDS.length / 2)) % ROUNDS.length];
  return { scene, low, high, told: false };
}

/** What to do, or how the setting came out and what this picture's come to. */
function useStatus(round: Round, ratios: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.moonillusion.run.status.${key}`, values);
  if (!round.told) return s(ratios.length >= ROUNDS.length ? "full" : "set");
  const off = 100 * (round.high / round.low - 1);
  const way = off === 0 ? "exact" : off > 0 ? "wide" : "narrow";
  const one = s(way, { pct: formatNumber(Math.abs(off), 1, locale) });
  if (ratios.length < 2) return `${one} ${s("again")}`;
  const mean = formatNumber(100 + meanPct(ratios), 0, locale);
  return `${one} ${s("mean", { tries: String(ratios.length), mean })}`;
}

export function MoonMatch() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonillusion.run.${key}`);
  const [tries, setTries] = useState(NO_TRIES);
  const [round, setRound] = useState<Round>(() => fresh("with", 0));
  const { scene, low, high, told } = round;
  const ratios = tries[scene];
  const status = useStatus(round, ratios);
  const full = ratios.length >= ROUNDS.length;

  const tell = () => {
    setTries({ ...tries, [scene]: [...ratios, high / low] });
    setRound({ ...round, told: true });
  };
  const clear = () => {
    setTries(NO_TRIES);
    setRound(fresh(scene, 0));
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={told || full} onClick={tell}>
            {p("tell")}
          </Button>
          <IconAction
            icon={ArrowRight}
            variant={told && !full ? "default" : "secondary"}
            label={p("next")}
            disabled={!told || full}
            onClick={() => setRound(fresh(scene, ratios.length))}
          />
          <IconAction
            icon={Trash2}
            variant="secondary"
            label={p("clear")}
            disabled={SCENES.every((k) => tries[k].length === 0)}
            onClick={clear}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("scene")}
            labelPlacement="above"
            size="sm"
            value={scene}
            onChange={(next: Scene) => setRound(fresh(next, tries[next].length))}
            options={SCENES.map((k) => ({ value: k, label: p(k) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SceneView landscape={scene === "with"} low={low} high={high} told={told} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("size")}
            unit=""
            value={high}
            min={SIZE.lowest}
            max={SIZE.highest}
            step={0.5}
            digits={1}
            hint={p("size_hint")}
            disabled={told || full}
            onChange={(v) => setRound({ ...round, high: Math.min(SIZE.highest, Math.max(SIZE.lowest, v)) })}
          />
          <Figures
            tiles={SCENES.map((k) => ({
              key: k,
              label: p(`tile_${k}`),
              value: tries[k].length > 0 ? 100 + meanPct(tries[k]) : null,
              digits: 0,
              unit: "%",
            }))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
