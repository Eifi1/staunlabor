import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RubyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ruby";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RubyComputed, RubyModel, RubyTrick } from "./ruby-sections";
import { SpectrumView, StoneView } from "./ruby-views";
import {
  FIELD_EV,
  HOSTS,
  HOST_FIELD_EV,
  LIGHTS,
  PER_THOUSAND,
  THICK_MM,
  figures,
  type Host,
  type Light,
  type Stone,
  type StoneFigures,
} from "./simulate/ruby";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's way from ruby to emerald and back, s: slow, for the whole stone changes its colour. */
const PREVIEW_S = 14;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** Another crystal brings its own field along. */
const inHost = (stone: Stone, host: Host): Stone => ({ ...stone, host, field_ev: HOST_FIELD_EV[host] });

/** The stone a check case asks for, over the reader's. */
function stoneFrom(current: Stone, setting: CheckSetting): Stone {
  const n = (key: "field_ev" | "per_thousand" | "thick_mm") => settingNumber(setting, key, current[key]);
  return {
    host: HOSTS.find((host) => host === setting.host) ?? current.host,
    field_ev: n("field_ev"),
    per_thousand: n("per_thousand"),
    thick_mm: n("thick_mm"),
    light: LIGHTS.find((light) => light === setting.light) ?? current.light,
  };
}

/**
 * Why the ruby is red (`experiments.ruby`): a clear crystal gets its colour from the chromium in it, red in corundum and green in beryl, from
 * the browser port (`simulate/ruby.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RubyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ruby as RubyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ruby"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ruby.at.stone")}</p>
          <p>{t("experiments.ruby.at.same")}</p>
        </>
      }
      whatHappens={<RubyModel />}
      computed={<RubyComputed />}
      sweetSpot={<RubyTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RubyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ruby that turns into an emerald and back, for the overview. */
export function RubyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ruby as RubyRequest | undefined;
  return start ? <RubySweep start={start} paused={paused} /> : <PreviewPending />;
}

function RubySweep({ start, paused = false }: { start: RubyRequest; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((now) => (now + dt) % PREVIEW_S));
  const share = (1 - Math.cos((2 * Math.PI * time) / PREVIEW_S)) / 2;
  const [ruby, emerald] = HOSTS.map((host) => figures(inHost(start, host)).depth);
  return (
    <StoneView
      fieldEv={HOST_FIELD_EV.corundum + share * (HOST_FIELD_EV.beryl - HOST_FIELD_EV.corundum)}
      depth={ruby * (emerald / ruby) ** share}
      perThousand={start.per_thousand}
      light={start.light}
    />
  );
}

/** What colour the stone has, and how much of its brightness is yellow to red light. */
function useStatus(stone: Stone, shown: StoneFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.ruby.play.status.${key}`, values);
  if (stone.per_thousand === 0) return s("none");
  if (shown.tone === "dark") return s("dark");
  const share = s("share", {
    red: formatNumber(shown.red_pct, 0, locale),
    lamp: formatNumber(shown.lamp_red_pct, 0, locale),
  });
  return `${s(shown.tone)} ${share}`;
}

type Edit = (next: Partial<Stone>) => void;

function RubySliders({ stone, onEdit }: { stone: Stone; onEdit: Edit }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ruby.play.${key}`);
  return (
    <>
      <SliderField
        label={p("field")}
        unit="eV"
        value={stone.field_ev}
        min={FIELD_EV[0]}
        max={FIELD_EV[1]}
        step={0.01}
        digits={2}
        marks={[HOST_FIELD_EV.beryl, HOST_FIELD_EV.corundum]}
        hint={p("field_hint")}
        onChange={(v) => onEdit({ field_ev: clamp(v, FIELD_EV) })}
      />
      <SliderField
        label={p("amount")}
        unit=""
        value={stone.per_thousand}
        min={PER_THOUSAND[0]}
        max={PER_THOUSAND[1]}
        step={1}
        digits={0}
        hint={p("amount_hint")}
        onChange={(v) => onEdit({ per_thousand: clamp(Math.round(v), PER_THOUSAND) })}
      />
      <SliderField
        label={p("thick")}
        unit="mm"
        value={stone.thick_mm}
        min={THICK_MM[0]}
        max={THICK_MM[1]}
        step={0.5}
        digits={1}
        hint={p("thick_hint")}
        onChange={(v) => onEdit({ thick_mm: clamp(v, THICK_MM) })}
      />
    </>
  );
}

function RubyTiles({ shown }: { shown: StoneFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ruby.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "first", label: p("first"), value: shown.first_nm, digits: 0, unit: "nm" },
        { key: "second", label: p("second"), value: shown.second_nm, digits: 0, unit: "nm" },
        { key: "window", label: p("window"), value: shown.window_nm, digits: 0, unit: "nm" },
        { key: "bright", label: p("bright"), value: shown.bright_pct, digits: 1, unit: "%" },
        { key: "depth", label: p("depth"), value: shown.depth, digits: 1 },
      ]}
    />
  );
}

/** The crystal and the lamp. */
function RubyChoices({ stone, onChange }: { stone: Stone; onChange: (next: Stone) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ruby.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("host")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={stone.host}
        onChange={(host: Host) => onChange(inHost(stone, host))}
        options={HOSTS.map((host) => ({ value: host, label: p(`hosts.${host}`) }))}
      />
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={stone.light}
        onChange={(light: Light) => onChange({ ...stone, light })}
        options={LIGHTS.map((light) => ({ value: light, label: p(`lights.${light}`) }))}
      />
    </>
  );
}

function RubyPlay({ start }: { start: RubyRequest }) {
  const { t } = useTranslation();
  const [stone, setStone] = useState<Stone>(start);
  const shown = figures(stone);
  const status = useStatus(stone, shown);

  // A check case's "Set it up".
  useCheckSetting("ruby", (setting) => {
    setStone(stoneFrom(stone, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.ruby.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setStone(inHost(start, "corundum"))}>
            {p("ruby")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setStone(inHost(start, "beryl"))}>
            {p("emerald")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setStone({ ...stone, per_thousand: 0 })}>
            {p("clear")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RubyChoices stone={stone} onChange={setStone} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StoneView
              fieldEv={stone.field_ev}
              depth={shown.depth}
              perThousand={stone.per_thousand}
              light={stone.light}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SpectrumView fieldEv={stone.field_ev} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ruby.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RubySliders stone={stone} onEdit={(next) => setStone({ ...stone, ...next })} />
          <RubyTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
