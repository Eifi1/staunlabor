import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { StaircaseswitchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/staircaseswitch";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { FEWEST, figures, flipped, lit, MOST, WIRINGS, type Setup, type Wiring } from "./simulate/staircaseswitch";
import { SIDE } from "./stage";
import { StaircaseswitchComputed, StaircaseswitchModel, StaircaseswitchTrick } from "./staircaseswitch-sections";
import { BoardView, CircuitView } from "./staircaseswitch-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the lower and the upper switch thrown by turns, so long apart, s. */
const PREVIEW_START: Setup = { wiring: "stairs", count: 2, down: 0 };
const PREVIEW_STEP_S = 1.6;

/**
 * Two switches, one lamp (`experiments.staircaseswitch`): the staircase's circuit with two to six
 * switches, and plain switches in a row or side by side for comparison. All from the browser port
 * (`simulate/staircaseswitch.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function StaircaseswitchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.staircaseswitch as StaircaseswitchRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="staircaseswitch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.staircaseswitch.at.stairs")}</p>
          <p>{t("experiments.staircaseswitch.at.play")}</p>
        </>
      }
      whatHappens={<StaircaseswitchModel />}
      computed={<StaircaseswitchComputed />}
      sweetSpot={<StaircaseswitchTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StaircaseswitchPlay request={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two switches thrown by turns: the lamp changes every time. */
export function StaircaseswitchPreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!defaults.data?.staircaseswitch) return <PreviewPending />;
  const flips = Math.floor(clock / PREVIEW_STEP_S);
  let setup = PREVIEW_START;
  for (let made = 0; made < flips % 4; made++) setup = flipped(setup, made % 2);
  return <CircuitView setup={setup} label={t("experiments.staircaseswitch.view_circuit")} />;
}

/** The switches as they stand, how often one was thrown, how often that changed the lamp, and whether it did last. */
interface Play {
  setup: Setup;
  flips: number;
  changed: number;
  worked: boolean;
}

const begin = (setup: Setup): Play => ({ setup, flips: 0, changed: 0, worked: true });

function thrown(play: Play, k: number): Play {
  const setup = flipped(play.setup, k);
  const worked = lit(setup) !== lit(play.setup);
  return { setup, flips: play.flips + 1, changed: play.changed + Number(worked), worked };
}

function StaircaseswitchPlay({ request }: { request: StaircaseswitchRequest }) {
  const { t } = useTranslation();
  const [play, setPlay] = useState<Play>(() => begin(request));
  const { setup } = play;
  const { wiring, count } = setup;
  const f = useMemo(() => figures(setup), [setup]);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.staircaseswitch.play.${key}`, o);

  useCheckSetting("staircaseswitch", (setting) => {
    setPlay(
      begin({
        wiring: WIRINGS.find((name) => name === setting.wiring) ?? "stairs",
        count: settingNumber(setting, "count", count),
        down: settingNumber(setting, "down", setup.down),
      }),
    );
    return true;
  });

  /** Another wiring or another number of switches: those that stay keep their position, the count begins anew. */
  const rewire = (next: Partial<Setup>) => {
    const { down, ...rest } = { ...setup, ...next };
    setPlay(begin({ ...rest, down: down % 2 ** rest.count }));
  };
  const flip = (k: number) => setPlay((now) => thrown(now, k));
  const status = p(`status.${wiring}_${f.lit ? "on" : "off"}`, { n: String(f.down) });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction
            icon={Shuffle}
            label={p("someone")}
            variant="secondary"
            onClick={() => flip(Math.floor(Math.random() * count))}
          />
          <RestartButton
            onClick={() => setPlay(begin(request))}
            disabled={
              play.flips === 0 && setup.down === request.down && wiring === request.wiring && count === request.count
            }
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <p className="text-sm font-medium text-primary" role="status">
            {play.worked ? status : `${status} ${p("status.idle")}`}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CircuitView setup={setup} label={t("experiments.staircaseswitch.view_circuit")} onFlip={flip} />
            <figcaption className="text-center text-caption text-muted">{p(`caption.${wiring}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <BoardView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.staircaseswitch.map_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={p("wiring")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={wiring}
            onChange={(next: Wiring) => rewire({ wiring: next })}
            options={WIRINGS.map((value) => ({ value, label: p(`wirings.${value}`) }))}
          />
          <SliderField
            label={p("count")}
            unit=""
            value={count}
            min={FEWEST}
            max={MOST}
            step={1}
            digits={0}
            onChange={(v) => rewire({ count: Math.min(MOST, Math.max(FEWEST, Math.round(v))) })}
          />
          <Figures
            tiles={[
              { key: "flips", label: p("flips"), value: play.flips, digits: 0 },
              { key: "changed", label: p("changed"), value: play.changed, digits: 0 },
              { key: "working", label: p("working"), value: f.working, digits: 0, note: p("of", { n: String(count) }) },
            ]}
          />
          <Figures
            title={p("this_wiring")}
            tiles={[
              { key: "share", label: p("share"), value: 100 * f.works_share, digits: 1, unit: "%" },
              {
                key: "light",
                label: p("light"),
                value: f.lit_positions,
                digits: 0,
                note: p("of", { n: String(f.positions) }),
              },
              { key: "contacts", label: p("contacts"), value: f.contacts, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
