import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SuspensionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/suspension";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GOLDEN_GATE,
  LOAD_KN_M,
  SAG,
  SPAN_M,
  figures,
  type Setup,
  type SuspensionFigures,
} from "./simulate/suspension";
import { SIDE } from "./stage";
import { SuspensionComputed, SuspensionModel, SuspensionTrick } from "./suspension-sections";
import { GapView, HangingView, forceParts, lengthParts, lengthText } from "./suspension-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the preview takes to lift the road off the rope and hang it on again, in seconds. */
const PREVIEW_S = 8;
/** Under this share of the sag between the two curves the status calls the rope flat. */
const FLAT = 0.002;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Chain line or parabola (`experiments.suspension`): a rope between two towers, bare or with a road hung on it, from
 * the browser port (`simulate/suspension.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SuspensionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.suspension as SuspensionRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="suspension"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.suspension.at.rope")}</p>
          <p>{t("experiments.suspension.at.road")}</p>
        </>
      }
      whatHappens={<SuspensionModel />}
      computed={<SuspensionComputed />}
      sweetSpot={<SuspensionTrick setup={setup ?? null} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SuspensionPlay setup={setup} chain={start} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The road lifted off the rope and hung on again, over and over, for the overview. */
export function SuspensionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.suspension as SuspensionRequest | undefined;
  return start ? <SuspensionLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SuspensionLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const setup = { ...start, road: (1 + Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2 };
  return <HangingView setup={setup} />;
}

/** Which curve it is, and how far from the other one. */
function useStatus(setup: Setup, shown: SuspensionFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.suspension.play.status.${key}`, values);
  const under = (metres: number) => lengthText(metres, locale) ?? s("tiny");
  const half = formatNumber(100 * shown.halfway, 1, locale);
  const chain = under(shown.gap_chain_m);
  if (shown.gap_chain_m < FLAT * shown.sag_m) return s("flat", { chain });
  if (setup.road === 0) return s("chain", { half, quarter: formatNumber(25, 0, locale) });
  if (setup.road === 1) return s("parabola", { half: formatNumber(25, 0, locale), chain });
  return s("between", { half, gap: under(shown.gap_m), chain });
}

function SuspensionSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.suspension.play.${key}`);
  return (
    <>
      <SliderField
        label={p("road")}
        unit="%"
        value={100 * setup.road}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[100 * GOLDEN_GATE.road]}
        hint={p("road_hint")}
        onChange={(v) => onChange({ road: clamp(v, [0, 100]) / 100 })}
      />
      <SliderField
        label={p("sag")}
        unit="%"
        value={100 * setup.sag}
        min={100 * SAG[0]}
        max={100 * SAG[1]}
        step={1}
        digits={setup.sag < 0.2 ? 1 : 0}
        marks={[100 * GOLDEN_GATE.sag]}
        hint={p("sag_hint")}
        onChange={(v) => onChange({ sag: clamp(v / 100, SAG) })}
      />
      <SliderField
        label={p("span")}
        unit="m"
        value={setup.span_m}
        min={SPAN_M[0]}
        max={SPAN_M[1]}
        step={1}
        digits={setup.span_m < 100 ? 1 : 0}
        log
        marks={[GOLDEN_GATE.span_m]}
        hint={p("span_hint")}
        onChange={(v) => onChange({ span_m: clamp(v, SPAN_M) })}
      />
      <SliderField
        label={p("load")}
        unit="kN/m"
        value={setup.load_kn_m}
        min={LOAD_KN_M[0]}
        max={LOAD_KN_M[1]}
        step={0.01}
        digits={setup.load_kn_m < 1 ? 2 : setup.load_kn_m < 100 ? 1 : 0}
        log
        marks={[GOLDEN_GATE.load_kn_m]}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_kn_m: clamp(v, LOAD_KN_M) })}
      />
    </>
  );
}

function SuspensionTiles({ shown }: { shown: SuspensionFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.suspension.play.${key}`);
  const gap = lengthParts(shown.gap_m);
  return (
    <Figures
      tiles={[
        { key: "halfway", label: p("halfway"), value: 100 * shown.halfway, digits: 1, unit: "%" },
        {
          key: "gap",
          label: p("gap"),
          ...(gap ?? { value: null, digits: 0 }),
          note: gap ? undefined : t("experiments.suspension.play.status.tiny"),
        },
        { key: "middle", label: p("middle"), ...forceParts(shown.middle_kn) },
        { key: "tower", label: p("tower"), ...forceParts(shown.tower_kn) },
        { key: "weight", label: p("weight"), ...forceParts(shown.weight_kn) },
        { key: "times", label: p("times"), value: shown.times, digits: shown.times < 10 ? 2 : 1 },
        { key: "length", label: p("length"), value: shown.length_m, digits: shown.length_m < 100 ? 2 : 0, unit: "m" },
      ]}
    />
  );
}

function SuspensionPlay({
  setup,
  chain,
  onSetup,
}: {
  setup: Setup;
  /** The page's start, what the button "Chain" brings back. */
  chain: Setup;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.suspension.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  // A check case's "Set it up": its span and sag, its road and what they weigh.
  useCheckSetting("suspension", (setting) => {
    onSetup({
      span_m: settingNumber(setting, "span_m", setup.span_m),
      sag: settingNumber(setting, "sag", setup.sag),
      road: settingNumber(setting, "road", setup.road),
      load_kn_m: settingNumber(setting, "load_kn_m", setup.load_kn_m),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onSetup(chain)}>
            {p("chain")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onSetup(GOLDEN_GATE)}>
            {p("gate")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <HangingView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <GapView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("gap_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SuspensionSliders setup={setup} onChange={(next) => onSetup({ ...setup, ...next })} />
          <SuspensionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
