import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KnotholdRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/knothold";
import { ExhibitFrame } from "./exhibit-frame";
import { KnotholdComputed, KnotholdModel, KnotholdTrick } from "./knothold-sections";
import { HitchView, HoldChart, TensionBars } from "./knothold-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FRICTION,
  HAND_N,
  LOAD_N,
  POST_MM,
  ROPE_MM,
  figures,
  type KnotholdFigures,
  type Setup,
  type Way,
} from "./simulate/knothold";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: so many seconds a round, the post from thin, where the hitch holds, to thick, where it slips, and back. */
const PREVIEW = { round_s: 10, thin_mm: 60, thick_mm: 400 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isWay = (value: unknown): value is Way => value === "hitch" || value === "turns";
/** The whole newtons that hold it: rounded up, so that what the page names is enough. */
const enough = (shown: KnotholdFigures) => Math.ceil(shown.tensions_n[0]);

/**
 * The rope that pins itself down (`experiments.knothold`): a clove hitch round a post against the same rope only wound twice,
 * from the browser port (`simulate/knothold.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function KnotholdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knothold as KnotholdRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="knothold"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.knothold.at.rope")}</p>
          <p>{t("experiments.knothold.at.play")}</p>
        </>
      }
      whatHappens={<KnotholdModel />}
      computed={<KnotholdComputed />}
      sweetSpot={<KnotholdTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KnotholdPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The post growing until the hitch slips, and thin again, over and over, for the overview. */
export function KnotholdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.knothold as KnotholdRequest | undefined;
  return start ? <KnotholdLoop start={start} paused={paused} /> : <PreviewPending />;
}

function KnotholdLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const grown = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round_s)) / 2;
  const setup = { ...start, post_mm: PREVIEW.thin_mm + (PREVIEW.thick_mm - PREVIEW.thin_mm) * grown };
  return <HitchView setup={setup} shown={figures(setup)} />;
}

/** It holds by itself, by the hand, or slips; and what would hold it. */
function useStatus(setup: Setup, shown: KnotholdFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = shown.locks ? "locks" : `${shown.holds ? "held" : "slips"}_${setup.way}`;
  return t(`experiments.knothold.play.status.${key}`, {
    need: formatNumber(enough(shown), 0, locale),
    // Rounded up: at the friction named here it does hold.
    threshold: formatNumber(Math.ceil(100 * (shown.threshold ?? 0)) / 100, 2, locale),
  });
}

function KnotholdSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.knothold.play.${key}`);
  return (
    <>
      <SliderField
        label={p("friction")}
        unit=""
        value={setup.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("post")}
        unit="mm"
        value={setup.post_mm}
        min={POST_MM[0]}
        max={POST_MM[1]}
        step={10}
        digits={0}
        hint={p("post_hint")}
        onChange={(v) => onChange({ post_mm: clamp(v, POST_MM) })}
      />
      <SliderField
        label={p("rope")}
        unit="mm"
        value={setup.rope_mm}
        min={ROPE_MM[0]}
        max={ROPE_MM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ rope_mm: clamp(v, ROPE_MM) })}
      />
      <SliderField
        label={p("load")}
        unit="N"
        value={setup.load_n}
        min={LOAD_N[0]}
        max={LOAD_N[1]}
        step={100}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_n: clamp(v, LOAD_N) })}
      />
      <SliderField
        label={p("hand")}
        unit="N"
        value={setup.hand_n}
        min={HAND_N[0]}
        max={HAND_N[1]}
        step={1}
        digits={0}
        hint={p("hand_hint")}
        onChange={(v) => onChange({ hand_n: clamp(v, HAND_N) })}
      />
    </>
  );
}

function KnotholdTiles({ setup, shown }: { setup: Setup; shown: KnotholdFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.knothold.play.${key}`);
  const needed = shown.tensions_n[0];
  const tiles = [
    { key: "needed", label: p("needed"), value: needed, digits: needed > 0 && needed < 9.95 ? 1 : 0, unit: "N" },
  ];
  if (setup.way === "hitch") {
    tiles.push(
      { key: "gain", label: p("gain"), value: shown.gain, digits: 2, unit: "" },
      { key: "press", label: p("press"), value: shown.press_n, digits: 0, unit: "N" },
    );
    if (shown.threshold !== null)
      tiles.push({ key: "threshold", label: p("threshold"), value: shown.threshold, digits: 3, unit: "" });
    if (shown.post_most_mm !== null)
      tiles.push({ key: "most", label: p("most"), value: shown.post_most_mm / 10, digits: 0, unit: "cm" });
  }
  return <Figures tiles={tiles} />;
}

function KnotholdPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.knothold.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": the rope, the post and the pull.
  useCheckSetting("knothold", (setting) => {
    onSetup({
      way: isWay(setting.way) ? setting.way : setup.way,
      friction: settingNumber(setting, "friction", setup.friction),
      rope_mm: settingNumber(setting, "rope_mm", setup.rope_mm),
      post_mm: settingNumber(setting, "post_mm", setup.post_mm),
      load_n: settingNumber(setting, "load_n", setup.load_n),
      hand_n: settingNumber(setting, "hand_n", setup.hand_n),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.load_n >= LOAD_N[1]}
            onClick={() => change({ load_n: clamp(2 * setup.load_n, LOAD_N) })}
          >
            {p("harder")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.holds || enough(shown) > HAND_N[1]}
            onClick={() => change({ hand_n: enough(shown) })}
          >
            {p("hold")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <HitchView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <TensionBars setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.knothold.bars.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <HoldChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.knothold.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={setup.way}
            onChange={(way: string) => {
              if (isWay(way)) change({ way });
            }}
            options={[
              { value: "hitch", label: p("ways.hitch") },
              { value: "turns", label: p("ways.turns") },
            ]}
          />
          <KnotholdSliders setup={setup} onChange={change} />
          <KnotholdTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
