import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { AshcloudRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { AshcloudComputed, AshcloudModel, AshcloudTrick } from "./ashcloud-sections";
import { DensityView, SceneView, spanOf } from "./ashcloud-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ashcloud";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GAS_PCT,
  HEAT_C,
  RATE_KG_S,
  SPEED_M_S,
  climb,
  figures,
  type AshcloudFigures,
  type Vent,
} from "./simulate/ashcloud";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: what each changes of the page's start. */
const SCENES: readonly (readonly [string, Partial<Vent>])[] = [
  ["tall", {}],
  ["fallen", { speed_m_s: 90 }],
  ["small", { rate_kg_s: 1e6 }],
];
/** The whole picture, whatever it takes, plays in so many seconds. */
const PLAY_S = 8;
/** The preview: how long the finished column stands before it rises anew, s. */
const REST_S = 2.5;
/** Up to so much above the slowest jet that still rises the page says "only just". */
const NARROWLY = 1.1;
const KG_A_TONNE = 1000;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.ashcloud.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The slowest jet in whole metres a second that still rises; never more than the one that just did. */
function wholeNeed(vent: Vent, shown: AshcloudFigures): number | null {
  if (shown.needed_m_s === null) return null;
  const need = Math.ceil(shown.needed_m_s);
  return shown.rises ? Math.min(need, vent.speed_m_s) : need;
}

/**
 * The column that stays up (`experiments.ashcloud`): a volcano's jet of ash and steam draws in air, heats it and rises, or falls back,
 * from the browser port (`simulate/ashcloud.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AshcloudPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ashcloud as AshcloudRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ashcloud"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ashcloud.at.cloud")}</p>
          <p>{t("experiments.ashcloud.at.you")}</p>
        </>
      }
      whatHappens={<AshcloudModel />}
      computed={<AshcloudComputed />}
      sweetSpot={<AshcloudTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AshcloudPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The column at the page's start, standing and rising anew, for the overview. */
export function AshcloudPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ashcloud as AshcloudRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Vent } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const moments = useMemo(() => climb(start), [start]);
  const shown = useMemo(() => figures(start, moments), [start, moments]);
  // It begins with the column standing: the card's still.
  const [clock, setClock] = useState(PLAY_S);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PLAY_S + REST_S)));
  return <SceneView moments={moments} shown={shown} t_s={Math.min(1, clock / PLAY_S) * spanOf(shown)} />;
}

function StatusLine({ vent, shown }: { vent: Vent; shown: AshcloudFigures }) {
  const { p, n } = useWords();
  const need = wholeNeed(vent, shown);
  const near = need !== null && vent.speed_m_s < NARROWLY * need;
  const key = !shown.rises ? "falls" : near ? "barely" : "rises";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${key}`, {
        top: shown.rises ? n(shown.top_m / 1000, 1) : n(Math.round(shown.top_m / 10) * 10, 0),
        lift: n(shown.lift_m ?? 0, 0),
        need: n(need ?? 0, 0),
      })}
    </p>
  );
}

function Controls({ vent, onChange }: { vent: Vent; onChange: (change: Partial<Vent>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="t/s"
        value={vent.rate_kg_s / KG_A_TONNE}
        min={RATE_KG_S[0] / KG_A_TONNE}
        max={RATE_KG_S[1] / KG_A_TONNE}
        step={1}
        digits={0}
        log
        hint={p("rate_hint")}
        readoutClassName="w-40"
        onChange={(v) => onChange({ rate_kg_s: clamp(Math.round(v) * KG_A_TONNE, RATE_KG_S) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={vent.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: Math.round(clamp(v, SPEED_M_S)) })}
      />
      <SliderField
        label={p("gas")}
        unit="%"
        value={vent.gas_pct}
        min={GAS_PCT[0]}
        max={GAS_PCT[1]}
        step={0.1}
        digits={1}
        hint={p("gas_hint")}
        onChange={(v) => onChange({ gas_pct: clamp(v, GAS_PCT) })}
      />
      <SliderField
        label={p("heat")}
        unit="°C"
        value={vent.heat_c}
        min={HEAT_C[0]}
        max={HEAT_C[1]}
        step={10}
        digits={0}
        onChange={(v) => onChange({ heat_c: clamp(v, HEAT_C) })}
      />
    </>
  );
}

function Tiles({ vent, shown }: { vent: Vent; shown: AshcloudFigures }) {
  const { p, n } = useWords();
  const need = wholeNeed(vent, shown);
  const km = (m: number) =>
    m < 1000 ? { value: m, digits: 0, unit: "m" } : { value: m / 1000, digits: 1, unit: "km" };
  const tiles: Tile[] = [
    {
      key: "top",
      label: p("top_tile"),
      ...km(shown.top_m),
      note: shown.rises ? p("usual_note", { usual: n(shown.usual_m / 1000, 1) }) : undefined,
    },
    { key: "throw", label: p("throw_tile"), ...km(shown.throw_m), note: p("throw_note") },
    {
      key: "lift",
      label: p("lift_tile"),
      value: shown.lift_m,
      digits: 0,
      unit: "m",
      note: shown.lift_m === null ? p("never") : undefined,
    },
    {
      key: "air",
      label: p("air_tile"),
      value: shown.air,
      digits: shown.air < 1 ? 2 : shown.air < 100 ? 1 : 0,
      unit: "kg",
      note: p("air_note"),
    },
    {
      key: "need",
      label: p("need_tile"),
      value: need,
      digits: 0,
      unit: "m/s",
      note: need === null ? p("any_speed", { least: n(SPEED_M_S[0], 0) }) : undefined,
    },
    { key: "vent", label: p("vent_tile"), value: shown.vent_m, digits: 0, unit: "m" },
  ];
  return <Figures tiles={tiles} />;
}

/** A check case's vent. */
function ventFrom(was: Vent, setting: CheckSetting): Vent {
  return {
    rate_kg_s: clamp(settingNumber(setting, "rate_kg_s", was.rate_kg_s), RATE_KG_S),
    speed_m_s: clamp(settingNumber(setting, "speed_m_s", was.speed_m_s), SPEED_M_S),
    gas_pct: clamp(settingNumber(setting, "gas_pct", was.gas_pct), GAS_PCT),
    heat_c: clamp(settingNumber(setting, "heat_c", was.heat_c), HEAT_C),
  };
}

function AshcloudPlay({ start }: { start: Vent }) {
  const { p } = useWords();
  // The finished column stands from the start; its rise plays when the reader asks for it.
  const { running, setRunning } = useRunning({ initially: false });
  const [vent, setVent] = useState<Vent>(start);
  /** How much of the picture has played, 0 to 1. */
  const [played, setPlayed] = useState(1);
  const moments = useMemo(() => climb(vent), [vent]);
  const shown = useMemo(() => figures(vent, moments), [vent, moments]);
  const t_s = played * spanOf(shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, played + dt / PLAY_S);
    setPlayed(next);
    if (next >= 1) setRunning(false);
  });

  /** Run and Pause; a finished picture begins anew. */
  const go = (on: boolean) => {
    if (on && played >= 1) setPlayed(0);
    setRunning(on);
  };
  /** Another vent: its finished column at once. */
  const change = (next: Partial<Vent>) => {
    setVent((was) => ({ ...was, ...next }));
    setPlayed(1);
    setRunning(false);
  };
  /** One of the three eruptions, from its first second. */
  const scene = (of: Partial<Vent>) => {
    setVent({ ...start, ...of });
    setPlayed(0);
    setRunning(true);
  };

  useCheckSetting("ashcloud", (setting) => {
    change(ventFrom(vent, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={played > 0 && played < 1} onRunningChange={go} />
          <RestartButton onClick={() => setPlayed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SCENES.map(([key, of]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => scene(of)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView moments={moments} shown={shown} t_s={t_s} />
            <figcaption className="text-center text-caption text-muted">
              {p(shown.rises ? "caption_rises" : "caption_falls")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <DensityView moments={moments} t_s={t_s} />
            <figcaption className="text-center text-caption text-muted">{p("caption_density")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine vent={vent} shown={shown} />
          <Controls vent={vent} onChange={change} />
          <Tiles vent={vent} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
