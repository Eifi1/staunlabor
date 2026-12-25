import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FirehoseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firehose";
import { ExhibitFrame } from "./exhibit-frame";
import { FirehoseComputed, FirehoseModel, FirehoseTrick } from "./firehose-sections";
import { MOST_LEAN_M, PushChart, SceneView } from "./firehose-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  HOSES_MM,
  JETS_MM,
  MOST_PEOPLE,
  PRESSURES_BAR,
  figures,
  type Nozzle,
  type NozzleFigures,
} from "./simulate/firehose";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The scene's units the drawn water moves a second for each metre a second: 100 to a metre, forty times slowed. */
const DRIFT = 100 / 40;
/** The preview's round, seconds: the pressure climbs, stays, falls; and the people who hold on. */
const PREVIEW = { climb: 3, stay: 3, fall: 2, people: 3 } as const;
/** The two German nozzles the buttons set: a C nozzle and a B nozzle, both without their tips, on their hoses. */
const NOZZLES = { c: { jet_mm: 12, hose_mm: 52 }, b: { jet_mm: 22, hose_mm: 75 } } as const;

type Translate = (key: string, values?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The nozzle a check case asks for, over the reader's. */
function nozzleFrom(now: Nozzle, setting: CheckSetting): Nozzle {
  const n = (key: "pressure_bar" | "jet_mm" | "hose_mm" | "people") => settingNumber(setting, key, now[key]);
  return {
    pressure_bar: clamp(n("pressure_bar"), PRESSURES_BAR),
    jet_mm: clamp(n("jet_mm"), JETS_MM),
    hose_mm: clamp(n("hose_mm"), HOSES_MM),
    people: Math.round(clamp(n("people"), [1, MOST_PEOPLE])),
    open: setting.valve !== "shut",
  };
}

/**
 * The hose that takes three people (`experiments.firehose`): the push of a fire hose's nozzle on the hands that hold it,
 * from the browser port (`simulate/firehose.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function FirehosePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.firehose as FirehoseRequest | undefined) ?? null;
  const [chosen, setNozzle] = useState<Nozzle | null>(null);
  const nozzle = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="firehose"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firehose.at.scene")}</p>
          <p>{t("experiments.firehose.at.page")}</p>
        </>
      }
      whatHappens={<FirehoseModel />}
      computed={<FirehoseComputed />}
      sweetSpot={<FirehoseTrick start={start} />}
    >
      {defaults.isPending || !nozzle ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FirehosePlay nozzle={nozzle} onNozzle={setNozzle} />
      )}
    </ExhibitFrame>
  );
}

/** The pressure `clock` seconds into the preview, between the slider's least and the page's start. */
function pressureAt(clock: number, most: number): number {
  const { climb, stay, fall } = PREVIEW;
  const at = clock % (climb + stay + fall);
  const share = at < climb ? at / climb : Math.min(1, (climb + stay + fall - at) / fall);
  return PRESSURES_BAR[0] + share * (most - PRESSURES_BAR[0]);
}

/** Three people who lean harder as the pressure climbs, for the overview. */
export function FirehosePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firehose as FirehoseRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const nozzle = { ...start, people: PREVIEW.people, pressure_bar: pressureAt(clock, start.pressure_bar) };
  return <SceneView nozzle={nozzle} shown={figures(nozzle)} drift={clock * 60} />;
}

/** What the reader is told: how much water goes forwards and what that pushes back, and whether it is more for each
 *  person than the rule of thumb; or that a shut nozzle pushes nobody. */
function statusOf(t: Translate, nozzle: Nozzle, shown: NozzleFigures, locale: string): string {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.firehose.play.status.${key}`, values);
  if (!nozzle.open) return s("shut", { t: n(shown.tension_n) });
  const push = s("push", { water: n(shown.flow_kg_s, 1), n: n(shown.push_n), kg: n(shown.push_kg) });
  return `${push} ${s(shown.within ? "within" : "over", { each: n(shown.each_n) })}`;
}

/** Whether the nozzle is open and how many hold it, above the views. */
function FirehoseChoices({ nozzle, onNozzle }: { nozzle: Nozzle; onNozzle: (next: Nozzle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.firehose.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("valve")}
        labelPlacement="above"
        size="sm"
        value={nozzle.open ? "open" : "shut"}
        onChange={(v: string) => onNozzle({ ...nozzle, open: v === "open" })}
        options={[
          { value: "open", label: p("open") },
          { value: "shut", label: p("shut") },
        ]}
      />
      <ToggleGroup
        label={p("people")}
        labelPlacement="above"
        size="sm"
        value={String(nozzle.people)}
        onChange={(v: string) => onNozzle({ ...nozzle, people: Number(v) })}
        options={Array.from({ length: MOST_PEOPLE }, (_, k) => ({ value: String(k + 1), label: String(k + 1) }))}
      />
    </div>
  );
}

/** Pressure, opening and hose, what the hose does and the figures, in the column beside the views. */
function FirehoseControls({
  nozzle,
  onNozzle,
  shown,
}: {
  nozzle: Nozzle;
  onNozzle: (next: Nozzle) => void;
  shown: NozzleFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.firehose.play.${key}`);
  /** What the three sliders share: their words, their ends and a typed number held to them. */
  const slider = (key: string, field: "pressure_bar" | "jet_mm" | "hose_mm", ends: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    value: nozzle[field],
    min: ends[0],
    max: ends[1],
    onChange: (v: number) => onNozzle({ ...nozzle, [field]: clamp(v, ends) }),
  });
  return (
    <>
      <SliderField
        {...slider("pressure", "pressure_bar", PRESSURES_BAR)}
        unit="bar"
        step={0.1}
        digits={1}
        marks={[5]}
      />
      <SliderField {...slider("jet", "jet_mm", JETS_MM)} unit="mm" step={0.5} digits={1} marks={[9, 12, 16, 22]} />
      <SliderField {...slider("hose", "hose_mm", HOSES_MM)} unit="mm" step={1} digits={0} marks={[42, 52, 75]} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, nozzle, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "push", label: p("push"), value: shown.push_n, digits: 0, unit: "N" },
          { key: "each", label: p("each"), value: shown.each_n, digits: 0, unit: "N" },
          {
            key: "lean",
            label: p("lean"),
            value: shown.lean_m * 100,
            digits: 0,
            unit: "cm",
            note: shown.lean_m > MOST_LEAN_M ? p("lean_far") : undefined,
          },
          { key: "needed", label: p("needed"), value: shown.needed, digits: 0 },
          { key: "flow", label: p("flow"), value: shown.flow_l_min, digits: 0, unit: "L/min" },
          { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
          { key: "plug", label: p("plug"), value: shown.plug_n, digits: 0, unit: "N" },
          { key: "tension", label: p("tension"), value: shown.tension_n, digits: 0, unit: "N" },
        ]}
      />
    </>
  );
}

function FirehosePlay({ nozzle, onNozzle }: { nozzle: Nozzle; onNozzle: (next: Nozzle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.firehose.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [drift, setDrift] = useState(0);
  const shown = figures(nozzle);
  useFrameLoop(running && nozzle.open, (dt) => setDrift((d) => d + dt * shown.speed_m_s * DRIFT));
  // A check case's "Set it up": its pressure, opening and hose, its people, the nozzle open.
  useCheckSetting("firehose", (setting) => {
    onNozzle(nozzleFrom(nozzle, setting));
    return true;
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={drift > 0} />
          <Button variant="secondary" size="sm" onClick={() => onNozzle({ ...nozzle, ...NOZZLES.c })}>
            {p("nozzle_c")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onNozzle({ ...nozzle, ...NOZZLES.b })}>
            {p("nozzle_b")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <FirehoseChoices nozzle={nozzle} onNozzle={onNozzle} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView nozzle={nozzle} shown={shown} drift={drift} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PushChart nozzle={nozzle} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.firehose.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FirehoseControls nozzle={nozzle} onNozzle={onNozzle} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
