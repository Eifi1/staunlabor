import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AmesRoomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RoomBuild, RoomComputed, RoomModel, RoomTrick } from "./room-sections";
import { type Build, PeepholeView, PlanView, RATIO, type Who, along, clamp, realRoom } from "./room-views";
import { makeRoom, seen, type Person } from "./simulate/room";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the adult walks from the far corner towards the child and back
 *  in this long, s, and stops this far short of the near corner, m, so the two
 *  stay apart. */
const PREVIEW_WALK_S = 8;
const PREVIEW_SHORT_M = 0.8;

function buildFrom(data: AmesRoomRequest): Build {
  const { adult, child, ...room } = data;
  return { room: makeRoom(room), distorted: true, adult, child };
}

/**
 * The distorted room (`experiments.room`): a room seen through a peephole, the
 * rectangular one the eye takes it for and the real one with its back wall
 * slanting away, an adult and a child at the back wall; from the browser port
 * (`simulate/room.ts`, held to the engine by `simulate.test.ts`). No route:
 * the room comes with the defaults.
 */
export function RoomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Build | null>(null);
  const data = defaults.data?.room;
  const b = built ?? (data ? buildFrom(data) : null);
  const held = useHeld();
  const change = (next: Build) => {
    setBuilt(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="room"
      atTheExhibit={
        <>
          <p>{t("experiments.room.at.look")}</p>
          <p>{t("experiments.room.at.people")}</p>
          <p>{t("experiments.room.at.outside")}</p>
        </>
      }
      whatHappens={<RoomModel />}
      computed={<RoomComputed />}
      sweetSpot={b ? <RoomTrick b={b} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !b ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RoomPlay b={b} onBuild={change} held={held} />
          <RoomBuild b={b} onBuild={change} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The adult walking along the back wall, growing and shrinking in the peephole's view. */
export function RoomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.room;
  return data ? <RoomPlay b={buildFrom(data)} preview paused={paused} /> : <PreviewPending />;
}

/** What the eye makes of the two people, in words. */
function statusKey(b: Build, adult: number, child: number): string {
  if (!b.distorted || b.room.ratio === 1) return "true";
  if (Math.abs(child - adult) < 0.005) return "equal";
  return child > adult ? "child_taller" : "adult_taller";
}

function RoomPlay({
  b,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { b: Build; onBuild?: (next: Build) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  // Only a preview runs a clock: the adult walks to the near corner and back.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  // A check case's "Set it up": the room distorted to the case's slant, the
  // adult and the child where the case puts them.
  useCheckSetting("room", (setting) => {
    if (preview) return false;
    const ratio = clamp(settingNumber(setting, "ratio", b.room.ratio), RATIO.min, RATIO.max);
    const room = makeRoom({ ...b.room, ratio });
    onBuild?.({
      room,
      distorted: true,
      adult: { ...b.adult, along_m: along(room, settingNumber(setting, "adult_along_m", b.adult.along_m)) },
      child: { ...b.child, along_m: along(room, settingNumber(setting, "child_along_m", b.child.along_m)) },
    });
    return true;
  });
  const shown: Build = useMemo(() => {
    if (!preview) return b;
    const half = b.room.width_m / 2;
    const reach = (b.room.width_m - PREVIEW_SHORT_M) / 2;
    const x = -half + reach * (1 - Math.cos((2 * Math.PI * time) / PREVIEW_WALK_S));
    return { ...b, adult: { ...b.adult, along_m: x } };
  }, [preview, b, time]);
  const move = (who: Who, alongM: number) => onBuild?.({ ...b, [who]: { ...b[who], along_m: alongM } });
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <PeepholeView b={shown} onMove={onBuild ? move : undefined} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.room.play.caption_peep")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <PlanView b={shown} onMove={onBuild ? move : undefined} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.room.play.caption_plan")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const room = realRoom(b);
  const adult = seen(room, b.adult);
  const child = seen(room, b.child);
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    {
      key: "adult",
      label: t("experiments.room.figures.adult_seems"),
      value: adult.apparent_m,
      digits: 2,
      unit: "m",
      held: answer,
    },
    {
      key: "child",
      label: t("experiments.room.figures.child_seems"),
      value: child.apparent_m,
      digits: 2,
      unit: "m",
      held: answer,
    },
    {
      key: "ratio",
      label: t("experiments.room.figures.child_over_adult"),
      value: child.apparent_m / adult.apparent_m,
      digits: 2,
      unit: "×",
      held: answer,
    },
    {
      key: "adult_distance",
      label: t("experiments.room.figures.adult_distance"),
      value: adult.distance_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "child_distance",
      label: t("experiments.room.figures.child_distance"),
      value: child.distance_m,
      digits: 2,
      unit: "m",
    },
  ];
  const fromFar = (p: Person) => p.along_m + b.room.width_m / 2;
  return (
    <WidgetCard title={t("experiments.room.play.title")} hint={t("experiments.room.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.room.status.${statusKey(b, adult.apparent_m, child.apparent_m)}`, {
                  adult: formatNumber(adult.apparent_m, 2, locale),
                  child: formatNumber(child.apparent_m, 2, locale),
                })}
              </p>
            </HeldAnswer>
          )}
          <Switch
            label={t("experiments.room.play.distorted")}
            description={t("experiments.room.play.distorted_hint")}
            checked={b.distorted}
            onCheckedChange={(on) => onBuild?.({ ...b, distorted: on })}
          />
          {(["adult", "child"] as const).map((who) => (
            <SliderField
              key={who}
              label={t(`experiments.room.play.${who}`)}
              unit="m"
              value={fromFar(b[who])}
              min={0}
              max={b.room.width_m}
              step={0.05}
              digits={2}
              hint={t("experiments.room.play.place_hint")}
              onChange={(v) => move(who, along(room, v - b.room.width_m / 2))}
            />
          ))}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
