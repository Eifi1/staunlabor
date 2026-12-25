import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DiaperRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/diaper";
import { DiaperComputed, DiaperModel, DiaperTrick } from "./diaper-sections";
import { GlassView, NetView } from "./diaper-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, POWDER_G, SALT_G_L, WATER_ML, type Gel, type Glass, type GlassFigures } from "./simulate/diaper";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const CHOICES: Gel[] = ["loose", "medium", "tight"];
/** g of table salt a litre: as much as in the salt water that stands for urine in the sources. */
const URINE_G_L = 9;
/** How long the glass takes to turn, seconds. */
const TURN_S = 1.6;
/** The preview: over after a second, up again after 5.5, over at 8. */
const PREVIEW = { over: 1, up: 5.5, loop: 8 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How far the glass is turned at `clock` seconds of the preview. */
function previewTurn(clock: number): number {
  const at = clock % PREVIEW.loop;
  return clamp(at < PREVIEW.up ? (at - PREVIEW.over) / TURN_S : 1 - (at - PREVIEW.up) / TURN_S, [0, 1]);
}

/** The glass a check case asks for, over the visitor's. */
function glassFrom(current: Glass, setting: CheckSetting): Glass {
  const n = (key: "powder_g" | "water_ml" | "salt_g_l") => settingNumber(setting, key, current[key]);
  return {
    gel: CHOICES.find((gel) => gel === setting.gel) ?? current.gel,
    powder_g: n("powder_g"),
    water_ml: n("water_ml"),
    salt_g_l: n("salt_g_l"),
  };
}

/**
 * A glass of water in a spoon of powder (`experiments.diaper`): sodium polyacrylate swells to a gel that stays in the
 * glass turned over, and lets water go when salt is added; from the browser port (`simulate/diaper.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DiaperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.diaper as DiaperRequest | undefined;
  /** The visitor's glass, held here so that the trick's chart shows it too; null until something is set. */
  const [set, setGlass] = useState<Glass | null>(null);
  const glass = set ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="diaper"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.diaper.at.story")}</p>
          <p>{t("experiments.diaper.at.you")}</p>
        </>
      }
      whatHappens={<DiaperModel />}
      computed={<DiaperComputed />}
      sweetSpot={<DiaperTrick glass={glass} />}
    >
      {defaults.isPending || !glass ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DiaperPlay glass={glass} onGlass={setGlass} />
      )}
    </ExhibitFrame>
  );
}

/** The glass turned over and set up again, nothing running out, for the overview. */
export function DiaperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.diaper as DiaperRequest | undefined;
  return start ? <PreviewGlass glass={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewGlass({ glass, preview = true, paused = false }: { glass: Glass } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <GlassView now={figures(glass)} turn={previewTurn(clock)} />;
}

/** Which of the status lines holds: whether the gel has all the water, and how the glass stands. */
function statusKind(turn: number, now: GlassFigures): string {
  if (turn > 0 && turn < 1) return "moving";
  const over = turn === 1;
  if (now.all_held) return over ? "over_held" : "up_held";
  if (now.free_ml < 1) return over ? "over_drops" : "up_drops";
  return over ? "over_free" : "up_free";
}

function Status({ glass, turn, now }: { glass: Glass; turn: number; now: GlassFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.diaper.play.status.${statusKind(turn, now)}`, {
        water: n(glass.water_ml, 0),
        held: n(now.held_ml, 0),
        free: n(now.free_ml, 0),
      })}
    </p>
  );
}

function Sliders({ glass, onChange }: { glass: Glass; onChange: (next: Partial<Glass>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.diaper.play.${key}`);
  return (
    <>
      <SliderField
        label={p("salt")}
        unit="g/L"
        value={glass.salt_g_l}
        min={SALT_G_L[0]}
        max={SALT_G_L[1]}
        step={0.5}
        digits={1}
        marks={[URINE_G_L, 35]}
        hint={p("salt_hint")}
        onChange={(v) => onChange({ salt_g_l: clamp(v, SALT_G_L) })}
      />
      <SliderField
        label={p("powder")}
        unit="g"
        value={glass.powder_g}
        min={POWDER_G[0]}
        max={POWDER_G[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("powder_hint")}
        onChange={(v) => onChange({ powder_g: clamp(v, POWDER_G) })}
      />
      <SliderField
        label={p("water")}
        unit="mL"
        value={glass.water_ml}
        min={WATER_ML[0]}
        max={WATER_ML[1]}
        step={10}
        digits={0}
        marks={[200]}
        onChange={(v) => onChange({ water_ml: clamp(v, WATER_ML) })}
      />
    </>
  );
}

function Tiles({ glass, now }: { glass: Glass; now: GlassFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.diaper.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "per_gram",
          label: p("per_gram"),
          value: now.per_gram,
          digits: 1,
          unit: "g",
          note: now.all_held ? p("per_gram_more") : p("per_gram_full"),
        },
        { key: "least", label: p("least"), value: now.least_g, digits: 2, unit: "g", note: p("least_note") },
        { key: "ions", label: p("ions"), value: now.ion_kpa, digits: 1, unit: "kPa" },
        { key: "mixing", label: p("mixing"), value: now.mixing_kpa, digits: 1, unit: "kPa" },
        {
          key: "pull",
          label: p("pull"),
          value: now.net_kpa,
          digits: 1,
          unit: "kPa",
          note: now.all_held ? p("pull_less") : p("pull_even"),
        },
        {
          key: "outside",
          label: p("outside"),
          value: now.all_held ? null : now.outside_g_l,
          digits: 1,
          unit: "g/L",
          note: now.all_held ? p("outside_none") : glass.salt_g_l > 0 ? p("outside_note") : undefined,
        },
      ]}
    />
  );
}

function DiaperPlay({ glass, onGlass }: { glass: Glass; onGlass: (next: Glass) => void }) {
  const { t } = useTranslation();
  /** Whether the glass is to stand on its head, and how far it is turned. */
  const [over, setOver] = useState(false);
  const [turn, setTurn] = useState(0);
  const target = over ? 1 : 0;

  useFrameLoop(turn !== target, (dt) => {
    setTurn((was) => (over ? Math.min(1, was + dt / TURN_S) : Math.max(0, was - dt / TURN_S)));
  });

  /** Over or upright again; for a reader who asked for reduced motion at once. */
  const turnTo = (next: boolean) => {
    setOver(next);
    if (!startsRunning()) setTurn(next ? 1 : 0);
  };

  // A check case's "Set it up": its glass, on its head, so that the free water shows.
  useCheckSetting("diaper", (setting) => {
    onGlass(glassFrom(glass, setting));
    setOver(true);
    setTurn(1);
    return true;
  });

  const p = (key: string) => t(`experiments.diaper.${key}`);
  const now = figures(glass);
  const salty = glass.salt_g_l > 0;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <Button size="sm" onClick={() => turnTo(!over)}>
            {p(over ? "play.upright" : "play.turn")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onGlass({ ...glass, salt_g_l: salty ? 0 : URINE_G_L })}>
            {p(salty ? "play.unsalt" : "play.add_salt")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.gel")}
            labelPlacement="above"
            size="sm"
            value={glass.gel}
            onChange={(gel: Gel) => onGlass({ ...glass, gel })}
            options={CHOICES.map((gel) => ({ value: gel, label: p(`gels.${gel}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GlassView now={now} turn={turn} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NetView glass={glass} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("net.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status glass={glass} turn={turn} now={now} />
          <Sliders glass={glass} onChange={(next) => onGlass({ ...glass, ...next })} />
          <Tiles glass={glass} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
