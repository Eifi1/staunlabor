import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CocktailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cocktail";
import { CocktailComputed, CocktailModel, CocktailTrick } from "./cocktail-sections";
import { useCrowd } from "./cocktail-sound";
import { AroundChart, PartyView, PitchChart } from "./cocktail-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures as figuresOf,
  KINDS,
  LEVEL_DB,
  PITCH_HZ,
  type CocktailFigures,
  type Party,
  type PartyKind,
} from "./simulate/cocktail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the noise walks round the listener, degrees a second. */
const WALK_DEG_S = 12;
const EARS = ["one", "both"] as const;
type Ears = (typeof EARS)[number];
/** Below this a gain is written as naught. */
const NONE_DB = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The same direction from −180 to 180 degrees. */
const around = (deg: number) => (deg > 180 ? deg - 360 : deg);

/**
 * One voice in the crowd (`experiments.cocktail`): a tone in a noise, each from its own side, and how much weaker the tone
 * may be when both ears are compared, from the browser port (`simulate/cocktail.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until the reader asks, and nothing is
 * stored.
 */
export function CocktailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cocktail as CocktailRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="cocktail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cocktail.at.party")}</p>
          <p>{t("experiments.cocktail.at.you")}</p>
        </>
      }
      whatHappens={<CocktailModel />}
      computed={<CocktailComputed />}
      sweetSpot={<CocktailTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CocktailPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The noise walking round the listener, for the overview. */
export function CocktailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cocktail as CocktailRequest | undefined;
  return start ? <CocktailPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence holds: whether one ear is enough, and if not, what the second one makes of it. */
function statusKind(party: Party, figures: CocktailFigures, ears: Ears) {
  if (party.level_db >= 0) return "loud";
  if (ears === "one") return "one_lost";
  if (figures.spare_db >= 0) return "both_heard";
  return figures.gain_db < NONE_DB ? "no_gain" : "both_lost";
}

function CocktailSliders({ party, onChange }: { party: Party; onChange: (next: Partial<Party>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cocktail.play.${key}`);
  const room = party.kind === "room";
  return (
    <>
      {room &&
        (["noise", "voice"] as const).map((who) => (
          <SliderField
            key={who}
            label={p(who)}
            unit="°"
            value={Math.round(party[`${who}_deg`])}
            min={-180}
            max={180}
            step={1}
            digits={0}
            marks={[-90, 0, 90]}
            hint={p(`${who}_hint`)}
            onChange={(v) => {
              const deg = clamp(v, [-180, 180]);
              onChange(who === "noise" ? { noise_deg: deg } : { voice_deg: deg });
            }}
          />
        ))}
      <SliderField
        label={p("level")}
        unit="dB"
        value={party.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_db: clamp(v, LEVEL_DB) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={party.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[200, 500, 1000, 2000]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_hz: Math.round(clamp(v, PITCH_HZ)) })}
      />
      <SliderField
        label={p("alike")}
        unit="%"
        value={Math.round(party.alike * 100)}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("alike_hint")}
        onChange={(v) => onChange({ alike: clamp(v, [0, 100]) / 100 })}
      />
    </>
  );
}

function CocktailTiles({ party, figures }: { party: Party; figures: CocktailFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cocktail.play.${key}`);
  const room = party.kind === "room";
  const delay = (us: number) => ({
    value: room ? Math.abs(us) : null,
    digits: 0,
    unit: "µs",
    note: room ? undefined : p("phones_note"),
  });
  return (
    <Figures
      tiles={[
        { key: "gain", label: p("gain_tile"), value: figures.gain_db, digits: 1, unit: "dB" },
        { key: "weaker", label: p("weaker_tile"), value: figures.weaker, digits: 1, unit: "×" },
        { key: "most", label: p("most_tile"), value: figures.most_db, digits: 1, unit: "dB" },
        { key: "apart", label: p("apart_tile"), value: figures.apart_deg, digits: 0, unit: "°" },
        { key: "voice", label: p("voice_tile"), ...delay(figures.voice_us) },
        { key: "noise", label: p("noise_tile"), ...delay(figures.noise_us) },
      ]}
    />
  );
}

/** Where one listens, and with how many ears. */
function CocktailChoices({
  kind,
  onKind,
  ears,
  onEars,
}: {
  kind: PartyKind;
  onKind: (kind: PartyKind) => void;
  ears: Ears;
  onEars: (ears: Ears) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cocktail.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("ears")}
        labelPlacement="above"
        size="sm"
        value={ears}
        onChange={onEars}
        options={EARS.map((value) => ({ value, label: p(`ears_${value}`) }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={kind}
        onChange={onKind}
        options={KINDS.map((value) => ({ value, label: p(`kind_${value}`) }))}
      />
    </div>
  );
}

function CocktailPlay({ start, preview = false, paused = false }: { start: Party } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [party, setParty] = useState<Party>(start);
  const [ears, setEars] = useState<Ears>("both");
  const [soundOn, setSound] = useState(false);
  const figures = useMemo(() => figuresOf(party), [party]);
  const both = ears === "both";
  const crowd = useCrowd(soundOn && !preview, { party, figures, both });
  const room = party.kind === "room";

  // In headphones nothing walks: there is no room.
  useFrameLoop(running && room, (dt) =>
    setParty((was) => ({ ...was, noise_deg: around(was.noise_deg + dt * WALK_DEG_S) })),
  );

  /** The reader's own direction for the noise, or the headphones, end its walk. */
  const change = (next: Partial<Party>) => {
    if (next.noise_deg !== undefined || next.kind === "flipped") setRunning(false);
    setParty({ ...party, ...next });
  };

  // A check case's "Set it up": its voice, noise, tone and room, heard with both ears.
  useCheckSetting("cocktail", (setting) => {
    if (preview) return false;
    setEars("both");
    change({
      kind: KINDS.find((kind) => kind === setting.kind) ?? party.kind,
      voice_deg: settingNumber(setting, "voice_deg", party.voice_deg),
      noise_deg: settingNumber(setting, "noise_deg", party.noise_deg),
      pitch_hz: settingNumber(setting, "pitch_hz", party.pitch_hz),
      level_db: settingNumber(setting, "level_db", party.level_db),
      alike: settingNumber(setting, "alike", party.alike),
    });
    return true;
  });

  const scene = <PartyView party={party} figures={figures} both={both} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.cocktail.${key}`, o);
  const db = (value: number) => formatNumber(Math.abs(value), 1, locale);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <RunPauseButton
          running={running && room}
          onRunningChange={(on) => {
            setRunning(on);
            if (on) setParty({ ...party, kind: "room" });
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <CocktailChoices kind={party.kind} onKind={(kind) => change({ kind })} ears={ears} onEars={setEars} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {room && (
              <figure className="space-y-1">
                <AroundChart party={party} figures={figures} />
                <figcaption className="text-center text-caption text-muted">{p("chart.around_caption")}</figcaption>
              </figure>
            )}
            <figure className="space-y-1">
              <PitchChart party={party} figures={figures} />
              <figcaption className="text-center text-caption text-muted">{p("chart.pitch_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <StatusLine>
            {p(`play.status.${statusKind(party, figures, ears)}`, {
              l: db(party.level_db),
              g: db(figures.gain_db),
              s: db(figures.spare_db),
            })}
          </StatusLine>
          <CocktailSliders party={party} onChange={change} />
          <CocktailTiles party={party} figures={figures} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={crowd.available} hint={p("play.sound_hint")} />
        </div>
      </div>
    </WidgetCard>
  );
}
