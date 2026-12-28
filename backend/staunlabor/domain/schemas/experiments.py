"""The wire shape of the experiments: what each page sends and what the engine answers.

Mirrors the dataclasses in ``domain/experiments/`` field for field, by name —
the router hands each model to its dataclass as ``**model_dump()``, so a name
that differs fails the API tests at once. Every input carries bounds
well outside the page's sliders, so a value past them is a typo or a script and
is refused here with the field's name. What the bounds cannot catch alone (a
ball as big as its sphere, a coil longer than the flat) the engine refuses with
a ``ValueError``, which ``main.py`` answers as a 400.

There is no route for the time simulations: the pages run them in the
browser, held to the engine by ``simulate/cases`` (``docs/experiments.md``).
"""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import Field

from staunlabor.domain.experiments import (
    ArchShape,
    Ball,
    BallKind,
    BallStack,
    Body,
    Coil,
    CoilExhibit,
    CurveKind,
    Drum,
    Elephant,
    FigureKind,
    FloatingBall,
    Idle,
    Jet,
    Magnet,
    Platform,
    RaceBall,
    Room,
    Shape,
    SmokeExhibit,
    Track,
    Verdict,
)
from staunlabor.domain.schemas._base import _In, _Out

#: A solid's stiffness and density, from rubber to tungsten: each field keeps
#: its own default (steel's, or stone's).
YoungsGpa = Annotated[float, Field(ge=1, le=500)]
Density = Annotated[float, Field(ge=500, le=20000)]


# ── the ball in the sphere ───────────────────────────────────────────────────


class SphereIn(_In):
    shell_radius_m: float = Field(ge=0.05, le=1.0, default=0.20)
    ball_radius_m: float = Field(ge=0.002, le=0.2, default=0.02)
    ball: BallKind = BallKind.SOLID
    rolling_resistance: float = Field(ge=0, le=0.1, default=0.005)


class OrbitOut(_Out):
    rate_hz: float
    angle_deg: float
    depth_below_equator_m: float
    height_above_bottom_m: float
    speed_m_s: float
    wobble_hz: float
    normal_per_weight: float
    friction_needed: float
    energy_j_per_kg: float
    drive_radius_needed_m: float


class SwingPointOut(_Out):
    amplitude_deg: float
    rate_hz: float


class SphereFiguresOut(_Out):
    path_radius_m: float
    gravity_share: float
    lowest_orbit_hz: float
    backbone: list[OrbitOut]
    swing: list[SwingPointOut]


# ── the magnet car and the coil ──────────────────────────────────────────────


class MagnetIn(_In):
    remanence_t: float = Field(ge=0.05, le=1.5, default=1.3)
    diameter_m: float = Field(ge=0.002, le=0.1, default=0.020)
    length_m: float = Field(ge=0.001, le=0.1, default=0.010)


class CoilIn(_In):
    turns: int = Field(ge=1, le=20_000, default=1600)
    mean_diameter_m: float = Field(ge=0.005, le=0.3, default=0.060)
    length_m: float = Field(ge=0.005, le=0.3, default=0.050)
    resistance_ohm: float = Field(ge=0.1, le=10_000, default=94.0)


class TrackIn(_In):
    car_mass_kg: float = Field(ge=0.01, le=20, default=0.15)
    flat_length_m: float = Field(ge=0.05, le=2, default=0.20)
    ramp_length_m: float = Field(ge=0.05, le=2, default=0.30)
    ramp_radius_m: float = Field(ge=0.1, le=10, default=0.90)
    rolling_resistance: float = Field(ge=0, le=0.1, default=0.005)


class CoilExhibitIn(_In):
    magnet: MagnetIn = MagnetIn()
    coil: CoilIn = CoilIn()
    track: TrackIn = TrackIn()
    supply_v: float = Field(ge=0.5, le=48, default=9.0)
    idle: Idle = Idle.CLOSED

    def to_domain(self) -> CoilExhibit:
        return CoilExhibit(
            magnet=Magnet(**self.magnet.model_dump()),
            coil=Coil(**self.coil.model_dump()),
            track=Track(**self.track.model_dump()),
            supply_v=self.supply_v,
            idle=self.idle,
        )


class CoilFiguresOut(_Out):
    moment_a_m2: float
    inductance_h: float
    time_constant_s: float
    full_current_a: float
    peak_flux_wb: float
    peak_coupling_v_s_per_m: float
    peak_coupling_at_m: float
    top_speed_m_s: float
    ideal_gain_per_pass_j: float
    top_height_m: float
    speed_for_top_m_s: float
    coasting_current_a: float
    between_peaks_s: float


class CoilCurveOut(_Out):
    x_m: list[float]
    flux_wb: list[float]
    coupling_v_s_per_m: list[float]


class CoilAnalysisOut(_Out):
    figures: CoilFiguresOut
    curve: CoilCurveOut


# ── the chair ────────────────────────────────────────────────────────────────


class SegmentOut(_Out):
    #: Metres from the hole: x to the right, y up, z into the box.
    a: list[float]
    b: list[float]


class FigureOut(_Out):
    kind: FigureKind
    segments: list[SegmentOut]


class BoxOut(_Out):
    left_m: float
    right_m: float
    floor_m: float
    ceiling_m: float
    depth_m: float


class PeepholeOut(_Out):
    figure: FigureOut
    box: BoxOut
    sight_lines: list[SegmentOut]


class ChairAnalysisOut(_Out):
    boxes: list[PeepholeOut]
    joint_count: int
    tolerance_m: float
    binocular_gap_rad: float
    acuity_rad: float
    eye_baseline_m: float


# ── the spinning platform ────────────────────────────────────────────────────


class BodyIn(_In):
    mass_kg: float = Field(ge=20, le=150, default=70.0)
    arm_share: float = Field(ge=0.01, le=0.1, default=0.05)
    trunk_share: float = Field(ge=0.3, le=0.7, default=0.55)
    trunk_gyration_m: float = Field(ge=0, le=0.3, default=0.12)
    legs_gyration_m: float = Field(ge=0, le=0.3, default=0.08)
    shoulder_m: float = Field(ge=0.05, le=0.4, default=0.20)


class PlatformIn(_In):
    mass_kg: float = Field(ge=0, le=200, default=15.0)
    radius_m: float = Field(ge=0.1, le=1.5, default=0.30)
    friction_n_m: float = Field(ge=0, le=5, default=0.2)


class PlatformExhibitIn(_In):
    """The visitor and the platform: the engine takes them as two arguments."""

    body: BodyIn = BodyIn()
    platform: PlatformIn = PlatformIn()

    def to_domain(self) -> tuple[Body, Platform]:
        return Body(**self.body.model_dump()), Platform(**self.platform.model_dump())


class SpinOut(_Out):
    lean_m: float
    inertia_kg_m2: float
    rev_per_s: float
    energy_j: float
    pull_n: float


class CurvePointOut(_Out):
    lean_m: float
    inertia_kg_m2: float
    rev_per_s: float


class PlatformFiguresOut(_Out):
    momentum_kg_m2_s: float
    leaning: SpinOut
    upright: SpinOut
    speed_ratio: float
    work_to_stand_up_j: float
    lean_curve: list[CurvePointOut]
    stops_after_s: float | None


# ── the race ─────────────────────────────────────────────────────────────────


class RaceIn(_In):
    drop_m: float = Field(ge=0.1, le=2, default=0.5)
    run_m: float = Field(ge=0.1, le=5, default=1.2)
    ball: RaceBall = RaceBall.SOLID


class PathOut(_Out):
    x_m: list[float]
    y_m: list[float]
    t_s: list[float]


class TrackMotionOut(_Out):
    vx_m_s: list[float]
    vy_m_s: list[float]
    ax_m_s2: list[float]
    ay_m_s2: list[float]


class BasinOut(_Out):
    left_x_m: float
    right_x_m: float
    rim_y_m: float
    top_y_m: float
    bottom_x_m: float
    bottom_y_m: float
    bottom_radius_m: float
    slope_rad: float


class RaceTrackOut(_Out):
    kind: CurveKind
    path: PathOut
    time_s: float
    length_m: float
    lowest_m: float
    top_speed_m_s: float
    motion: TrackMotionOut


class RaceRunOut(_Out):
    tracks: list[RaceTrackOut]
    gravity_share: float
    rolling_factor: float
    cycloid_dips: bool
    cycloid_lowest_m: float
    finish_speed_m_s: float
    basin: BasinOut
    ball_radius_m: float
    inertia: float


class ValleyStartOut(_Out):
    height_m: float
    cycloid: PathOut
    circle: PathOut
    cycloid_time_s: float
    circle_time_s: float


class ValleyOut(_Out):
    radius_m: float
    bowl_radius_m: float
    tautochrone_s: float
    starts: list[ValleyStartOut]


class RaceAnalysisOut(_Out):
    """The race and the valley, for the ball the race asks for: the router puts
    the engine's two answers side by side."""

    race: RaceRunOut
    valley: ValleyOut


# ── the Bernoulli elephant ───────────────────────────────────────────────────


class JetIn(_In):
    opening_m: float = Field(ge=0.02, le=0.3, default=0.10)
    #: At least a breath: a still jet has no lift-off speed to state.
    speed_m_s: float = Field(ge=1, le=60, default=14.5)


class FloatingBallIn(_In):
    diameter_m: float = Field(ge=0.03, le=0.5, default=0.15)
    mass_kg: float = Field(ge=0.001, le=0.5, default=0.030)


class ElephantIn(_In):
    jet: JetIn = JetIn()
    ball: FloatingBallIn = FloatingBallIn()
    coanda: float = Field(ge=0, le=3, default=1.0)

    def to_domain(self) -> Elephant:
        return Elephant(
            jet=Jet(**self.jet.model_dump()), ball=FloatingBall(**self.ball.model_dump()), coanda=self.coanda
        )


class LiftPointOut(_Out):
    height_m: float
    lift_n: float


class SidePointOut(_Out):
    offset_m: float
    side_n: float
    lift_n: float


class TiltPointOut(_Out):
    tilt_deg: float
    height_m: float
    offset_m: float


class ElephantFiguresOut(_Out):
    weight_n: float
    buoyancy_n: float
    rest_height_m: float
    rest_lift_n: float
    lift_off_m_s: float
    jet_thrust_n: float
    flow_m3_s: float
    float_height_m: float | None
    air_m_s: float | None
    centre_m_s: float | None
    reynolds: float | None
    bob_hz: float | None
    sway_hz: float | None
    tilt_limit_deg: float | None
    lift_curve: list[LiftPointOut]
    side_curve: list[SidePointOut]
    tilt_curve: list[TiltPointOut]


# ── the smoke ring ───────────────────────────────────────────────────────────


class DrumIn(_In):
    diameter_m: float = Field(ge=0.5, le=4, default=1.9)
    depth_m: float = Field(ge=0.1, le=1, default=0.30)
    hole_m: float = Field(ge=0.05, le=1, default=0.30)
    ring_m: float = Field(ge=0.06, le=1.5, default=0.40)
    stroke_m: float = Field(ge=0.01, le=0.3, default=0.08)
    tension_n_m: float = Field(ge=0, le=2000, default=150.0)


class RoomIn(_In):
    draught_m_s: float = Field(ge=0, le=3, default=0.6)
    turbulent_reynolds: float = Field(ge=1e3, le=1e7, default=1.9e5)


class SmokeExhibitIn(_In):
    drum: DrumIn = DrumIn()
    room: RoomIn = RoomIn()

    def to_domain(self) -> SmokeExhibit:
        return SmokeExhibit(drum=Drum(**self.drum.model_dump()), room=Room(**self.room.model_dump()))


class RingOut(_Out):
    duration_s: float
    stroke_m: float
    stroke_ratio: float
    trailing: bool
    circulation_m2_s: float
    reynolds: float
    radius_m: float
    speed_m_s: float
    peak_jet_m_s: float
    peak_force_n: float
    verdict: Verdict


class PressPointOut(_Out):
    duration_s: float
    reynolds: float
    speed_m_s: float
    peak_jet_m_s: float
    peak_force_n: float
    verdict: Verdict


class SmokeFiguresOut(_Out):
    effective_area_m2: float
    area_ratio: float
    stroke_m: float
    stroke_ratio: float
    stiffness_n_m: float
    fastest_s: float | None
    slowest_s: float | None
    best_s: float | None
    best: RingOut | None
    presses: list[PressPointOut]
    open_fast: bool
    open_slow: bool


# ── the ball cannon ──────────────────────────────────────────────────────────


class CannonBallIn(_In):
    diameter_m: float = Field(ge=0.01, le=0.40)
    density_kg_m3: float = Field(ge=50, le=20000, default=1100.0)


def _exhibit_balls() -> list[CannonBallIn]:
    return [CannonBallIn(diameter_m=d) for d in (0.10, 0.07, 0.05)]


class BallStackIn(_In):
    #: Bottom first.
    balls: list[CannonBallIn] = Field(min_length=1, max_length=5, default_factory=_exhibit_balls)
    drop_m: float = Field(ge=0.05, le=3.0, default=1.0)
    gap_m: float = Field(ge=0, le=0.10, default=0.0)
    floor_restitution: float = Field(ge=0.3, le=1, default=0.85)
    ball_restitution: float = Field(ge=0.3, le=1, default=0.85)
    youngs_mpa: float = Field(ge=0.5, le=200, default=3.0)

    def to_domain(self) -> BallStack:
        return BallStack(
            balls=tuple(Ball(**ball.model_dump()) for ball in self.balls),
            **self.model_dump(exclude={"balls"}),
        )


class LaunchOut(_Out):
    balls: int
    launch_m_s: float
    launch_height_m: float
    apex_m: float
    times_drop: float
    sequential_launch_m_s: float
    ideal_launch_m_s: float
    textbook_launch_m_s: float


class ContactOut(_Out):
    contact: int
    start_s: float
    end_s: float | None
    closing_m_s: float
    parting_m_s: float
    peak_force_n: float
    peak_overlap_m: float
    impulse_n_s: float


class ImpactOut(_Out):
    t_ms: list[float]
    force_n: list[list[float]]
    overlap_mm: list[list[float]]
    y_m: list[list[float]]


class CannonFiguresOut(_Out):
    masses_kg: list[float]
    impact_m_s: float
    launches: list[LaunchOut]
    energy_share: float
    contacts: list[ContactOut]
    impact: ImpactOut


# ── the pendulum wave ────────────────────────────────────────────────────────


class WaveIn(_In):
    count: int = Field(ge=3, le=30, default=15)
    cycle_s: float = Field(ge=5, le=600, default=60.0)
    longest_swings: int = Field(ge=1, le=500, default=51)
    tuned_deg: float = Field(ge=0, le=89, default=15.0)
    amplitude_deg: float = Field(ge=0, le=89, default=15.0)
    spacing_m: float = Field(ge=0.005, le=1.0, default=0.05)


class WavePendulumOut(_Out):
    swings: int
    length_m: float
    small_period_s: float
    period_s: float
    lag_deg: float


class SpreadPointOut(_Out):
    amplitude_deg: float
    spread_deg: float


class GroupPointOut(_Out):
    fraction: int
    time_s: float
    groups: int


class WaveFiguresOut(_Out):
    pendulums: list[WavePendulumOut]
    longest_m: float
    shortest_m: float
    spread_deg: float
    spread_curve: list[SpreadPointOut]
    textbook_spread_deg: float
    groups: list[GroupPointOut]


# ── the harmonograph ─────────────────────────────────────────────────────────
# No route: the page draws in the browser and reads its figures off the port
# (``simulate/harmonograph.ts``); the build comes with the defaults.


class HarmonographPendulumIn(_In):
    length_m: float = Field(ge=0.05, le=5.0, default=0.8)
    amplitude_deg: float = Field(ge=0, le=45, default=12.0)
    phase_deg: float = Field(ge=0, le=360, default=0.0)
    damping_per_s: float = Field(ge=0, le=1, default=0.02)


class HarmonographIn(_In):
    pen: HarmonographPendulumIn
    board: HarmonographPendulumIn


# ── the double cone ──────────────────────────────────────────────────────────
# No route either: the page rolls the cone and reads its figures off the port
# (``simulate/cone.ts``).


class DoubleConeIn(_In):
    radius_m: float = Field(ge=0.01, le=0.3, default=0.06)
    cone_deg: float = Field(ge=5, le=45, default=20.0)


class RailsIn(_In):
    spread_deg: float = Field(ge=2, le=45, default=20.0)
    slope_deg: float = Field(ge=0, le=20, default=4.0)
    start_half_gap_m: float = Field(ge=0, le=1, default=0.03)
    length_m: float = Field(gt=0, le=3, default=0.30)


class ConeExhibitIn(_In):
    cone: DoubleConeIn
    rails: RailsIn


# ── the water parabola ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/parabola.ts``).


class VesselIn(_In):
    radius_m: float = Field(ge=0.02, le=2.0, default=0.15)
    height_m: float = Field(gt=0, le=4.0, default=0.30)
    fill_m: float = Field(gt=0, le=4.0, default=0.10)


# ── the coupled pendulums ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coupled.ts``).


class BobIn(_In):
    length_m: float = Field(ge=0.05, le=5.0, default=0.5)
    mass_kg: float = Field(ge=0.01, le=20.0, default=0.2)


class CoupledPendulumsIn(_In):
    left: BobIn
    right: BobIn
    spring_n_m: float = Field(ge=0, le=100, default=1.0)
    spring_at_m: float = Field(gt=0, le=5.0, default=0.25)
    damping_per_s: float = Field(ge=0, le=1, default=0.0)


# ── Galileo's interrupted pendulum ───────────────────────────────────────────
# No route: the page asks the port (``simulate/peg.ts``).


class PegPendulumIn(_In):
    length_m: float = Field(ge=0.1, le=10.0, default=1.0)
    peg_depth_m: float = Field(gt=0, le=10.0, default=0.5)
    start_deg: float = Field(gt=0, le=90, default=30.0)


# ── Maxwell's wheel ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/maxwell.ts``).


class MaxwellWheelIn(_In):
    mass_kg: float = Field(ge=0.01, le=50, default=0.5)
    wheel_radius_m: float = Field(gt=0, le=1.0, default=0.065)
    axle_radius_m: float = Field(gt=0, le=1.0, default=0.005)
    shape: Shape = Shape.DISC
    drop_m: float = Field(ge=0.05, le=5.0, default=0.6)
    loss: float = Field(ge=0, lt=0.5, default=0.03)
    stiffness_n_m: float = Field(ge=10, le=1e7, default=10000.0)


# ── the chaotic pendulum ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chaos.ts``).


class DoublePendulumIn(_In):
    length1_m: float = Field(ge=0.05, le=3, default=0.3)
    length2_m: float = Field(ge=0.05, le=3, default=0.3)
    mass1_kg: float = Field(ge=0.01, le=20, default=0.5)
    mass2_kg: float = Field(ge=0.01, le=20, default=0.5)
    damping_per_s: float = Field(ge=0, le=1, default=0.0)


# ── Kapitza's pendulum ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kapitza.ts``).


class KapitzaPendulumIn(_In):
    length_m: float = Field(ge=0.05, le=2, default=0.2)
    #: At most :data:`~staunlabor.domain.experiments.kapitza.MAX_SHARE` of the
    #: length, which the engine checks against the length it comes with.
    amplitude_m: float = Field(ge=0, le=0.6, default=0.01)
    frequency_hz: float = Field(ge=0, le=200, default=40.0)
    damping_per_s: float = Field(ge=0, le=5, default=0.3)


# ── the chaotic waterwheel ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/waterwheel.ts``).


class WaterWheelIn(_In):
    sigma: float = Field(ge=2.5, le=50, default=10.0)
    rho: float = Field(ge=0, le=200, default=28.0)
    leak_per_s: float = Field(ge=0.01, le=10, default=0.2)


# ── Foucault's pendulum ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/foucault.ts``).


class FoucaultPendulumIn(_In):
    length_m: float = Field(ge=1, le=100, default=12.0)
    amplitude_m: float = Field(gt=0, le=10, default=0.5)
    latitude_deg: float = Field(ge=-90, le=90, default=47.5)


# ── the Coriolis carousel ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coriolis.ts``).


class CarouselIn(_In):
    radius_m: float = Field(ge=0.5, le=10, default=2.0)
    rpm: float = Field(ge=-60, le=60, default=6.0)


# ── Newton's cradle ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cradle.ts``).


class CradleIn(_In):
    count: int = Field(ge=2, le=9, default=5)
    diameter_m: float = Field(ge=0.005, le=0.1, default=0.025)
    string_m: float = Field(ge=0.05, le=1.0, default=0.15)
    gap_m: float = Field(ge=0, le=0.005, default=0.0)
    restitution: float = Field(ge=0.5, le=1, default=0.95)
    youngs_gpa: YoungsGpa = 200.0
    density_kg_m3: Density = 7850.0


# ── the gravity well ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/well.ts``).


class FunnelIn(_In):
    k_m2: float = Field(ge=0.001, le=0.05, default=0.01)
    rim_m: float = Field(ge=0.1, le=2, default=0.4)
    hole_m: float = Field(ge=0.005, le=0.5, default=0.03)
    rolling_resistance: float = Field(ge=0, le=0.05, default=0.002)


# ── resonance ────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/resonance.ts``).

RodLength = Annotated[float, Field(ge=0.1, le=2)]


class ResonanceRackIn(_In):
    lengths_m: list[RodLength] = Field(min_length=1, max_length=8, default=[1.0, 0.9, 0.8, 0.7, 0.6, 0.5])
    diameter_m: float = Field(ge=0.0005, le=0.02, default=0.002)
    youngs_gpa: YoungsGpa = 200.0
    density_kg_m3: Density = 7850.0
    damping_ratio: float = Field(ge=0.0005, le=0.5, default=0.01)
    table_m: float = Field(gt=0, le=0.01, default=0.001)


# ── the gyroscope wheel ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gyroscope.ts``).


class GyroWheelIn(_In):
    mass_kg: float = Field(ge=0.1, le=20, default=2.0)
    radius_m: float = Field(ge=0.05, le=1, default=0.3)
    axle_m: float = Field(ge=0.02, le=1, default=0.15)
    rpm: float = Field(ge=0, le=3000, default=200.0)


# ── the chain and the arch ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/arch.ts``).


class StoneArchIn(_In):
    shape: ArchShape = "semicircle"
    span_m: float = Field(ge=0.5, le=50, default=2.0)
    thickness_m: float = Field(gt=0, le=25, default=0.25)
    blocks: int = Field(ge=4, le=200, multiple_of=2, default=16)
    density_kg_m3: Density = 2400.0
    depth_m: float = Field(gt=0, le=10, default=0.3)


# ── Chladni figures ──────────────────────────────────────────────────────────


class ChladniPlateIn(_In):
    side_m: float = Field(ge=0.05, le=2, default=0.24)
    thickness_m: float = Field(ge=0.0002, le=0.1, default=0.001)
    youngs_gpa: YoungsGpa = 200.0
    density_kg_m3: Density = 7850.0
    damping_ratio: float = Field(ge=0.0001, le=0.1, default=0.002)


class ChladniModeOut(_Out):
    #: λ = ω·a²·√(ρh/D).
    lam: float
    #: The deflection as Σ c·p_m(ξ)·p_n(η), p the normalised Legendre
    #: polynomials, scaled to 1 at its largest.
    m: list[int]
    n: list[int]
    c: list[float]


class ChladniModesOut(_Out):
    """The modes a shaker at the plate's middle drives, lowest first; the
    page scales them to its plate and sums them for the sand."""

    degree: int
    modes: list[ChladniModeOut]


# ── the floating top ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/levitation.ts``).


class LevitationBaseIn(_In):
    inner_radius_m: float = Field(ge=0, le=0.5, default=0.015)
    outer_radius_m: float = Field(gt=0, le=0.5, default=0.05)
    height_m: float = Field(gt=0, le=0.2, default=0.015)
    magnetisation_a_m: float = Field(gt=0, le=2e6, default=3.2e5)


class LevitationTopIn(_In):
    moment_a_m2: float = Field(gt=0, le=50, default=0.64)
    mass_kg: float = Field(gt=0, le=1, default=0.0235)


class LevitationIn(_In):
    base: LevitationBaseIn
    top: LevitationTopIn


# ── the slow LC circuit ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/circuit.ts``).


class CircuitIn(_In):
    inductance_h: float = Field(gt=0, le=1000, default=200.0)
    capacitance_f: float = Field(gt=0, le=0.1, default=125e-6)
    resistance_ohm: float = Field(gt=0, le=1e5, default=90.0)
    voltage_v: float = Field(gt=0, le=1000, default=10.0)


# ── the falling plates ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/plates.ts``).


class PlateColumnIn(_In):
    field_t: float = Field(gt=0, le=1.5, default=0.15)
    pitch_m: float = Field(ge=0.005, le=0.5, default=0.04)
    drop_m: float = Field(ge=0.05, le=5, default=0.9)


class PlateIn(_In):
    material: Literal["copper", "aluminium", "brass", "plastic"] = "aluminium"
    thickness_m: float = Field(gt=0, le=0.05, default=0.003)
    tooth_m: float = Field(ge=0, le=0.5, default=0.0)
    width_m: float = Field(ge=0.005, le=0.5, default=0.10)
    height_m: float = Field(ge=0.005, le=0.5, default=0.12)
    slot_m: float = Field(gt=0, le=0.02, default=0.002)


class PlatesIn(_In):
    column: PlateColumnIn
    #: The four the exhibit has, in its order, and the one the page lets the reader build.
    exhibit: list[PlateIn]
    plate: PlateIn


# ── the draining vessel ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vessel.ts``).


class DrainingVesselIn(_In):
    diameter_m: float = Field(ge=0.01, le=1, default=0.08)
    height_m: float = Field(ge=0.1, le=5, default=1.0)
    fill_m: float = Field(gt=0, le=5, default=0.9)
    holes_m: list[Annotated[float, Field(ge=0, lt=5)]] = Field(min_length=1, max_length=6, default=[0.05, 0.35, 0.65])
    hole_diameter_m: float = Field(gt=0, le=0.25, default=0.008)
    discharge: float = Field(gt=0, le=1, default=0.61)
    stand_m: float = Field(ge=0, le=5, default=0.2)


# ── the dancing drop ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/leidenfrost.ts``).


class LeidenfrostIn(_In):
    """The exhibit's hot plate, bounded as the engine's ``Hotplate``: its
    Leidenfrost point and the drops it lets fall; and the plate's temperature
    the page starts at, within the engine's plates."""

    leidenfrost_c: float = Field(ge=120, le=350, default=193.0)
    radius_m: float = Field(ge=0.0002, le=0.003, default=0.002)
    plate_c: float = Field(ge=101, le=500, default=250.0)


# ── the bouncing ball ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bounce.ts``).


class BouncingBallIn(_In):
    mass_kg: float = Field(gt=0, le=10, default=0.0329)
    diameter_m: float = Field(ge=0.005, le=0.3, default=0.020)
    restitution: float = Field(ge=0.1, le=0.99, default=0.95)


class BounceIn(_In):
    #: The exhibit's two, steel first.
    balls: list[BouncingBallIn]
    height_m: float = Field(ge=0.01, le=2, default=0.30)


# ── the overhang ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/overhang.ts``).


class OverhangIn(_In):
    blocks: int = Field(ge=1, le=20, default=9)
    length_m: float = Field(gt=0, le=1, default=0.20)
    height_m: float = Field(gt=0, le=1, default=0.04)


# ── the Galton board ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/galton.ts``).


class GaltonIn(_In):
    rows: int = Field(ge=1, le=24, default=12)
    #: The share of turns to the right at every pin: a half on a level board.
    p: float = Field(ge=0, le=1, default=0.5)
    balls: int = Field(ge=1, le=5000, default=500)
    seed: int = Field(ge=0, le=2**32 - 1, default=1874)


# ── the soap film between two rings ──────────────────────────────────────────
# No route: the page asks the port (``simulate/film.ts``).


class FilmIn(_In):
    radius_m: float = Field(ge=0.001, le=1, default=0.05)
    distance_m: float = Field(ge=0.0001, le=2, default=0.01)


# ── the Cartesian diver ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/diver.ts``).


class DiverIn(_In):
    glass_kg: float = Field(gt=0, le=0.1, default=0.003)
    glass_m3: float = Field(gt=0, le=1e-4, default=1.2e-6)
    air_m3: float = Field(gt=0, le=1e-4, default=2.0e-6)
    diameter_m: float = Field(ge=0.002, le=0.05, default=0.012)


class DiverExhibitIn(_In):
    diver: DiverIn
    depth_m: float = Field(ge=0.05, le=2, default=0.30)


# ── the ship that rights itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/ship.ts``).


class ShipHullIn(_In):
    beam_m: float = Field(ge=0.05, le=1, default=0.20)
    depth_m: float = Field(ge=0.02, le=1, default=0.12)
    length_m: float = Field(ge=0.1, le=5, default=0.50)
    mass_kg: float = Field(gt=0, le=100, default=2.0)
    centre_m: float = Field(ge=0, le=1, default=0.05)
    gyration_m: float = Field(gt=0, le=1, default=0.07)


class ShipWeightIn(_In):
    mass_kg: float = Field(ge=0, le=100, default=1.0)
    #: Above the hull's bottom; below zero, down in the keel.
    height_m: float = Field(ge=-0.15, le=0.40, default=0.12)


class ShipIn(_In):
    hull: ShipHullIn
    weight: ShipWeightIn
    damping_per_s: float = Field(ge=0, le=10, default=0.5)


# ── the balancing forks ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/forks.ts``).


class ForksForkIn(_In):
    """One table fork, bounded as the engine's ``TableFork``: its length, its
    mass, its head and the head's height seen from the side."""

    length_m: float = Field(ge=0.05, le=0.5, default=0.205)
    mass_kg: float = Field(ge=0.001, le=0.5, default=0.038)
    head_m: float = Field(gt=0, lt=0.5, default=0.06)
    head_height_m: float = Field(ge=0, le=0.05, default=0.01)


class ForksToothpickIn(_In):
    length_m: float = Field(ge=0.02, le=0.3, default=0.065)
    mass_kg: float = Field(ge=0, le=0.01, default=0.00013)


class ForkBalanceIn(_In):
    """The engine's ``ForkBalance``: the forks, the toothpick, how far out from
    the rim the forks hold it and their angle below it, and whether it is
    burnt back to the rim."""

    fork: ForksForkIn = ForksForkIn()
    toothpick: ForksToothpickIn = ForksToothpickIn()
    crossing_m: float = Field(ge=0.01, le=0.3, default=0.05)
    angle_deg: float = Field(ge=-30, le=100, default=60.0)
    burnt: bool = False


# ── the glass-bead rainbow ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rainbow.ts``).


class BeadIn(_In):
    index: float = Field(ge=1.3, le=1.95, default=1.52)
    dispersion_nm2: float = Field(ge=0, le=10000, default=4200.0)


class RainbowIn(_In):
    glass: BeadIn
    water: BeadIn


# ── why the sky is blue ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sky.ts``).


class SkyTubeIn(_In):
    length_m: float = Field(ge=0.1, le=5, default=1.0)
    radius_m: float = Field(ge=0.005, le=0.2, default=0.03)
    cloudiness_per_m: float = Field(gt=0, le=10, default=1.5)


# ── the double slit ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slits.ts``).


class SlitsIn(_In):
    spacing_m: float = Field(gt=0, le=2e-3, default=0.25e-3)
    width_m: float = Field(ge=0.02e-3, le=0.5e-3, default=0.05e-3)
    distance_m: float = Field(ge=0.2, le=10, default=2.0)


# ── the third polarising filter ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/polarizer.ts``).


class PolarizerSheetIn(_In):
    """A real filter's sheet: the share along its axis, and the extinction ratio across."""

    transmission: float = Field(ge=0.1, le=1, default=0.76)
    extinction: float = Field(ge=0, le=0.5, default=0.002)


# ── the light in the water jet ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/jet.ts``).


class WaterJetIn(_In):
    """The exhibit's jet, bounded as the engine's ``Jet``."""

    level_m: float = Field(ge=0.005, le=0.5, default=0.15)
    hole_m: float = Field(ge=0.002, le=0.01, default=0.006)
    drop_m: float = Field(ge=0.1, le=1.0, default=0.4)
    index: float = Field(ge=1.2, le=1.6, default=1.333)


# ── beats ────────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/beats.ts``).


class ForkIn(_In):
    frequency_hz: float = Field(ge=100, le=2000, default=440.0)
    prong_kg: float = Field(ge=0.002, le=1, default=0.020)
    decay_s: float = Field(ge=0.5, le=60, default=6.0)


class RiderIn(_In):
    mass_kg: float = Field(ge=0, le=0.005, default=0.001)
    position: float = Field(ge=0, le=1, default=0.3)


class BeatsIn(_In):
    fork: ForkIn
    rider: RiderIn


# ── the Wilberforce spring ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spring.ts``).


class WilberforceSpringIn(_In):
    mass_kg: float = Field(ge=0.05, le=5.0, default=0.5164)
    stiffness_n_m: float = Field(ge=0.5, le=50.0, default=2.80)
    torsion_n_m: float = Field(ge=1e-5, le=1e-2, default=7.86e-4)
    coupling_n: float = Field(ge=0, le=0.05, default=9.27e-3)
    body_inertia_kg_m2: float = Field(ge=1e-6, le=1e-2, default=1.29e-4)
    nut_kg: float = Field(ge=0, le=0.1, default=0.010)
    nut_radius_m: float = Field(ge=0, le=0.1, default=0.020)
    damping_per_s: float = Field(ge=0, le=1, default=0.0)


# ── the standing string ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/string.ts``).


class StringCordIn(_In):
    length_m: float = Field(ge=0.2, le=5, default=1.0)
    tension_n: float = Field(ge=0.05, le=100, default=3.0)
    density_kg_m: float = Field(ge=0.0002, le=0.1, default=0.0005)
    damping_per_s: float = Field(ge=0.01, le=20, default=12.0)
    drive_m: float = Field(gt=0, le=0.01, default=0.002)


# ── the metronomes ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/metronomes.ts``).


class MetronomesIn(_In):
    count: int = Field(ge=1, le=7, default=5)
    board_kg: float = Field(ge=0, le=10, default=0.058)
    spread: float = Field(ge=0, le=0.1, default=0.004)
    free: bool = True


# ── Doppler and the sonic boom ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/doppler.ts``).


class DopplerPassIn(_In):
    """The exhibit's car and listener, bounded as the engine's ``Pass`` (which
    also refuses a car faster than twice its sound)."""

    speed_m_s: float = Field(ge=0, le=4000, default=100 / 3.6)
    tone_hz: float = Field(ge=20, le=5000, default=440.0)
    distance_m: float = Field(ge=0, le=500, default=20.0)
    sound_m_s: float = Field(ge=100, le=2000, default=343.0)


# ── cold or warm? ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/contact.ts``).

ContactMaterialName = Literal["aluminium", "steel", "glass", "plastic", "wood", "foam"]


class ContactMaterialIn(_In):
    """A block's stuff, bounded as the engine's ``Material``."""

    conductivity: float = Field(ge=0.01, le=500)
    density: float = Field(ge=10, le=25000)
    heat_capacity: float = Field(ge=100, le=5000)


class ContactTableIn(_In):
    """The exhibit's table, bounded as the engine's ``Table``, and its blocks by name."""

    room_c: float = Field(ge=5, le=40, default=21.0)
    hand_c: float = Field(ge=20, le=42, default=33.0)
    cube_m: float = Field(ge=0.01, le=0.06, default=0.03)
    skin: ContactMaterialIn
    materials: dict[ContactMaterialName, ContactMaterialIn]


# ── milk now or later? ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coffee.ts``).


class CoffeeIn(_In):
    """The exhibit's two mugs, bounded as the engine's ``Cups`` (which also
    keeps the coffee 10 °C over the room and the fridge 2 °C under it)."""

    coffee_kg: float = Field(ge=0.05, le=0.5, default=0.2)
    milk_kg: float = Field(ge=0.005, le=0.2, default=0.05)
    coffee_c: float = Field(ge=20, le=100, default=90.0)
    fridge_c: float = Field(ge=0, le=33, default=5.0)
    room_c: float = Field(ge=10, le=35, default=20.0)
    wait_s: float = Field(ge=60, le=3600, default=600.0)
    mug_w_k: float = Field(ge=0.05, le=5, default=0.5)
    milk_half_s: float = Field(ge=30, le=7200, default=1200.0)
    milk: Literal["fridge", "table", "room"] = "fridge"


# ── the buckling ruler ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/buckling.ts``).


class BucklingRulerIn(_In):
    """The exhibit's ruler, bounded as the engine's ``Ruler`` (which also
    refuses one thicker than it is wide)."""

    length_m: float = Field(ge=0.05, le=2, default=0.30)
    width_m: float = Field(ge=0.002, le=0.2, default=0.025)
    thickness_m: float = Field(ge=0.0001, le=0.01, default=0.0008)
    youngs_gpa: float = Field(ge=1, le=1000, default=200.0)


# ── the Faraday cage ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cage.ts``).


class CageIn(_In):
    """The exhibit's cage, bounded as the engine's ``Cage`` (which also
    refuses a count of bars its grid cannot hold)."""

    radius_m: float = Field(ge=0.2, le=5, default=1.0)
    bars: int = Field(ge=4, le=120, default=12)
    field_v_m: float = Field(ge=1e3, le=1e7, default=1e5)


# ── the stroboscope ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/strobe.ts``).


class StrobeIn(_In):
    """The exhibit's wheel and lamp, bounded as the engine's ``Strobe``."""

    rpm: float = Field(ge=0, le=6000, default=300.0)
    flash_hz: float = Field(ge=0.5, le=1000, default=30.5)
    spokes: int = Field(ge=1, le=24, default=6)


# ── the Pulfrich pendulum ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pulfrich.ts``).


class PulfrichIn(_In):
    """The pendulum, the glass and the eye behind it, bounded as the engine's
    ``Pulfrich`` (which also keeps the dark eye's lag under the eyes' distance)."""

    length_m: float = Field(ge=0.2, le=10, default=1.0)
    amplitude_m: float = Field(gt=0, le=5, default=0.2)
    distance_m: float = Field(ge=0.5, le=20, default=2.0)
    density: float = Field(ge=0, le=4, default=1.0)
    eye: Literal["none", "left", "right"] = "left"


# ── moiré ────────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moire.ts``).


class MoireIn(_In):
    """The exhibit's two sheets, bounded as the engine's ``Moire``."""

    period_m: float = Field(ge=0.1e-3, le=10e-3, default=1.0e-3)
    top_period_m: float = Field(ge=0.1e-3, le=10e-3, default=1.0e-3)
    angle_deg: float = Field(ge=-90, le=90, default=5.0)
    x_m: float = Field(ge=-1, le=1, default=0.0)
    y_m: float = Field(ge=-1, le=1, default=0.0)


# ── Buffon's needle ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/needle.ts``).


class BuffonNeedleIn(_In):
    """The exhibit's needles and its first throw, bounded as the engine's
    ``drop``: the needle's length in line spacings, and the seed."""

    ratio: float = Field(gt=0, le=3, default=1.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1777)


# ── the Stirling engine ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stirling.ts``).


class StirlingEngineIn(_In):
    """The exhibit's engine, bounded as the engine's ``StirlingEngine`` (which
    also refuses a piston as wide as the chamber)."""

    plate_c: float = Field(ge=-40, le=150, default=80.0)
    room_c: float = Field(ge=0, le=40, default=20.0)
    chamber_m: float = Field(ge=0.02, le=0.5, default=0.10)
    displacer_stroke_m: float = Field(gt=0, le=0.05, default=0.008)
    clearance_m: float = Field(ge=0, le=0.02, default=0.001)
    bore_m: float = Field(gt=0, lt=0.5, default=0.016)
    stroke_m: float = Field(gt=0, le=0.1, default=0.016)
    phase_deg: float = Field(ge=0, le=180, default=90.0)
    inertia_kg_m2: float = Field(ge=1e-6, le=1, default=1e-3)
    friction_n_m: float = Field(ge=0, le=0.1, default=5e-4)
    damping_n_m_s: float = Field(ge=1e-7, le=0.1, default=3.5e-4)


# ── unstirring ───────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/unstir.ts``).


class CouetteIn(_In):
    """The exhibit's two cylinders, its liquid and its drop of ink, bounded as
    the engine's ``Couette`` (which also refuses an inner cylinder not inside
    the outer and a drop wider than half the gap)."""

    inner_m: float = Field(ge=0.005, le=0.5, default=0.03)
    outer_m: float = Field(ge=0.005, le=0.5, default=0.045)
    viscosity_pa_s: float = Field(ge=1e-4, le=100, default=1.412)
    density_kg_m3: float = Field(ge=500, le=3000, default=1261.0)
    drop_m: float = Field(gt=0, le=0.25, default=0.004)
    particles: int = Field(ge=1, le=4000, default=800)
    seed: int = Field(ge=0, le=2**32 - 1, default=1960)


# ── the convection cells ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/convection.ts``).


class ConvectionIn(_In):
    """The exhibit's layer of oil, bounded as the engine's ``Layer``: its
    depth, the heating the page starts at, the oil and the top."""

    depth_m: float = Field(ge=0.002, le=0.02, default=0.005)
    heating_k: float = Field(ge=0, le=40, default=10.0)
    oil: Literal["thin", "medium", "thick"] = "medium"
    top: Literal["lid", "open"] = "lid"


# ── square wheels ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wheels.ts``).


class SquareWheelIn(_In):
    """The tricycle's wheel, bounded as the engine's ``Wheel``; the road is
    the page's choice, the bumps made for it to start with."""

    sides: int = Field(ge=3, le=12, default=4)
    inradius_m: float = Field(ge=0.02, le=2.0, default=0.20)


# ── rollers of constant width ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rollers.ts``).


class RollerIn(_In):
    """The roller under the board, bounded as the engine's ``Roller``: the
    Reuleaux triangle to start with, the page offers the rest."""

    shape: Literal["circle", "triangle", "pentagon", "oval"] = "triangle"
    width_m: float = Field(ge=0.02, le=2.0, default=0.20)


# ── the hyperbolic slot ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slot.ts``).


class SlotRodIn(_In):
    """The rod on the axle, bounded as the engine's ``Rod`` (which also keeps
    its slot inside the pane and without a fold at the waist)."""

    distance_m: float = Field(ge=0.03, le=0.30, default=0.10)
    slant_deg: float = Field(ge=5.0, le=75.0, default=40.0)
    thickness_m: float = Field(ge=0.002, le=0.05, default=0.02)


# ── the oloid ────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oloid.ts``).


class OloidIn(_In):
    """The body on the floor, bounded as the engine's ``Body``: the oloid to
    start with, the page offers the two-circle roller too."""

    shape: Literal["oloid", "two_circle"] = "oloid"
    radius_m: float = Field(ge=0.01, le=1.0, default=0.10)


# ── the water bell ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bell.ts``).


class WaterBellIn(_In):
    """The exhibit's bell, bounded as the engine's ``Bell`` (which also keeps
    the disc wider than the pipe it stands on)."""

    flow_l_min: float = Field(ge=0.5, le=12, default=5.0)
    disc_m: float = Field(ge=0.01, le=0.08, default=0.03)
    angle_deg: float = Field(ge=-60, le=45, default=0.0)
    nozzle_m: float = Field(ge=0.003, le=0.015, default=0.008)
    tension_n_m: float = Field(ge=0.02, le=0.08, default=0.0728)
    gravity_m_s2: float = Field(ge=0, le=10, default=9.80665)


# ── the window to the sky ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/window.ts``).


class SkyWindowIn(_In):
    """The pool and the eye in it, bounded as the engine's ``Pool`` (which also
    keeps the eye at least 10 cm under the surface and above the bottom)."""

    eye_m: float = Field(ge=0.1, le=9.9, default=2.0)
    bottom_m: float = Field(ge=0.5, le=10, default=4.0)
    index: float = Field(ge=1.1, le=2.5, default=1.333)
    dispersion_nm2: float = Field(ge=0, le=20000, default=3140.0)


# ── the floating image ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mirage.ts``).


class MirageCoinIn(_In):
    """The coin, bounded as the engine's ``Coin`` (which also keeps it well
    inside the lower mirror's rim and its stand under half a focal length)."""

    x_m: float = Field(ge=-0.4, le=0.4, default=0.0)
    width_m: float = Field(ge=0.005, le=0.25, default=0.023)
    raised_m: float = Field(ge=0, le=0.25, default=0.0)


class MirageIn(_In):
    """The exhibit's two mirrors and its coin, bounded as the engine's
    ``Mirage`` (which also keeps the hole between a tenth and one and a half
    focal lengths wide and the lift under one)."""

    focal_m: float = Field(ge=0.02, le=0.5, default=0.0806)
    hole_m: float = Field(ge=0.002, le=0.75, default=0.0622)
    lift_m: float = Field(ge=0, le=0.5, default=0.0)
    coin: MirageCoinIn = MirageCoinIn()


# ── Brownian motion ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/brownian.ts``).


class BrownianIn(_In):
    """The exhibit's droplet, its water and its first run, bounded as the
    engine's ``figures`` and ``walk``: the radius in µm, the temperature in
    °C (the table of measured viscosities' range), and the seed."""

    radius_um: float = Field(ge=0.2, le=2.0, default=0.5)
    celsius: float = Field(ge=10, le=90, default=20.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1905)


# ── Kelvin's thunderstorm ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kelvin.ts``).


class KelvinDropperIn(_In):
    """The exhibit's two jets, its gap and its cans, bounded as the engine's
    ``Dropper`` (which also refuses a drop's coupling above its can's
    capacitance)."""

    drops_per_s: float = Field(gt=0, le=1000, default=50.0)
    gap_m: float = Field(ge=1e-4, le=0.1, default=0.005)
    coupling_f: float = Field(gt=0, le=1e-9, default=0.2e-12)
    can_f: float = Field(gt=0, le=1e-9, default=10e-12)
    drop_kg: float = Field(gt=0, le=1e-3, default=5e-5)
    fall_m: float = Field(gt=0, le=5, default=0.3)


# ── Rubens' flame tube ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rubens.ts``).

RubensGasName = Literal["propane", "methane", "air"]


class RubensTubeIn(_In):
    """The exhibit's pipe, bounded as the engine's ``Tube``; the tone is the
    page's, its start the port's."""

    length_m: float = Field(ge=0.5, le=5, default=1.5)
    gas: RubensGasName = "propane"
    damping_per_s: float = Field(ge=1, le=400, default=40.0)
    drive_pa: float = Field(gt=0, le=2000, default=25.0)
    gas_pa: float = Field(ge=10, le=5000, default=150.0)


# ── the singing glass ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glass.ts``).


class SingingGlassIn(_In):
    """The exhibit's glass, bounded as the engine's ``Glass`` (which also keeps
    the wall under an eighth of the rim's radius and the bowl at least as tall
    as that radius); how full it is, is the page's."""

    radius_m: float = Field(ge=0.02, le=0.06, default=0.035)
    wall_m: float = Field(ge=0.0005, le=0.004, default=0.0012)
    height_m: float = Field(ge=0.04, le=0.16, default=0.09)
    liquid_kg_m3: float = Field(ge=600, le=1600, default=1000.0)


# ── the whispering dishes ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/whisper.ts``).


class WhisperDishesIn(_In):
    """The exhibit's two dishes, bounded as the engine's ``Dishes`` (which also
    keeps the depth between a sixteenth and a quarter of the width); what the
    mouth says and where it is, is the page's."""

    diameter_m: float = Field(ge=0.3, le=4, default=1.6)
    depth_m: float = Field(ge=0.01875, le=1, default=0.32)
    efficiency: float = Field(ge=0.1, le=1, default=0.55)
    distance_m: float = Field(ge=5, le=200, default=40.0)


# ── the endless scale ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shepard.ts``).


class ShepardEnvelopeIn(_In):
    """The exhibit's envelope, bounded as the engine's ``Envelope``: its peak
    (C5 by default) and its width in whole octaves; which key sounds, is the
    page's."""

    peak_hz: float = Field(ge=250, le=1000, default=523.2511306011972)
    octaves: int = Field(ge=2, le=10, default=6)


# ── the hot-air organ ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rijke.ts``).


class RijkeTubeIn(_In):
    """The exhibit's tube, bounded as the engine's ``Tube`` (which also keeps it
    at least five times as long as it is wide); and the grid's place and the
    warming the page starts at, within the engine's."""

    length_m: float = Field(ge=0.5, le=3.0, default=0.8)
    diameter_m: float = Field(ge=0.01, le=0.15, default=0.035)
    air_c: float = Field(ge=-30, le=50, default=20.0)
    losses_per_s: float = Field(ge=1, le=100, default=10.0)
    grid_m: float = Field(ge=0, le=2.25, default=0.6)
    warming_k: float = Field(ge=20, le=800, default=500.0)


# ── the falling slinky ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slinky.ts``).


class SlinkyIn(_In):
    """The exhibit's slinky, bounded as the engine's ``Slinky`` (which also
    keeps the pull that parts its turns under four fifths of its weight)."""

    mass_kg: float = Field(ge=0.02, le=2.0, default=0.2155)
    stiffness_n_m: float = Field(ge=0.05, le=20.0, default=0.69)
    closed_m: float = Field(ge=0.01, le=0.5, default=0.058)
    pretension_n: float = Field(ge=0, le=16.0, default=0.24)


# ── decay with dice ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/decay.ts``).


class DiceDecayIn(_In):
    """The exhibit's box and its first run, bounded as the engine's ``throw``
    (which also keeps at least one face of the die in): the dice, the die's
    faces, the faces taken out, and the seed."""

    dice: int = Field(ge=1, le=1000, default=100)
    sides: Literal[4, 6, 8, 10, 12, 20] = 6
    marked: int = Field(ge=1, le=19, default=1)
    seed: int = Field(ge=0, le=2**32 - 1, default=1907)


# ── Efron's dice ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dice.ts``).


class EfronDiceIn(_In):
    """The die the reader starts with and the first games' seed, bounded as
    the engine's ``duel``."""

    die: Literal["A", "B", "C", "D"] = "A"
    seed: int = Field(ge=0, le=2**32 - 1, default=1970)


# ── the dice snake ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/snake.ts``).


class DiceSnakeIn(_In):
    """The exhibit's row, its starts and its first row's seed, bounded as the
    engine's ``throw`` and ``apart`` (which also keep every start on one of the
    first dice, as many as the die has faces, and in the row)."""

    dice: int = Field(ge=4, le=200, default=60)
    sides: Literal[4, 6, 8, 10, 12] = 6
    starts: list[Annotated[int, Field(ge=1, le=12)]] = Field(min_length=1, max_length=12, default=[1, 5])
    seed: int = Field(ge=0, le=2**32 - 1, default=1975)


# ── the three doors ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/doors.ts``).


class MontyHallIn(_In):
    """The exhibit's doors, how many the host opens, who he is, and its first
    games' seed, bounded as the engine's ``play`` (which also keeps the pick
    and one other door closed)."""

    doors: int = Field(ge=3, le=10, default=3)
    opened: int = Field(ge=1, le=8, default=1)
    host: Literal["knows", "random"] = "knows"
    seed: int = Field(ge=0, le=2**32 - 1, default=1975)


# ── the sticker album ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/album.ts``).


class StickerAlbumIn(_In):
    """The exhibit's album: its stickers, a packet's, the collectors who swap,
    a packet's price and the first collection's seed, bounded as the engine's
    ``collect``."""

    stickers: int = Field(ge=50, le=1000, default=680)
    packet: int = Field(ge=1, le=10, default=5)
    collectors: int = Field(ge=1, le=20, default=1)
    price_chf: float = Field(gt=0, le=100, default=1.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=2010)


# ── the heart in the coffee cup ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/caustic.ts``).


class CausticIn(_In):
    """The cup's light, bounded as the engine's ``Caustic``: the sun or a lamp,
    where it comes from, the lamp's distance in the cup's radius, and the
    reflections followed."""

    light: Literal["sun", "lamp"] = "sun"
    from_deg: float = Field(ge=-360, le=360, default=180.0)
    distance: float = Field(ge=1, le=1000, default=1.0)
    reflections: int = Field(ge=1, le=2, default=1)


# ── the mirror angle ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kaleidoscope.ts``).


class KaleidoscopeIn(_In):
    """The two hinged mirrors, bounded as the engine's ``Hinge`` (which also
    keeps the block and the eye between the mirrors): their angle, the block's
    place and where the eye stands."""

    angle_deg: float = Field(ge=10, le=180, default=60.0)
    block_deg: float = Field(gt=0, lt=180, default=20.0)
    block_m: float = Field(gt=0, le=0.40, default=0.20)
    eye_deg: float = Field(gt=0, lt=180, default=30.0)


# ── Newton's cannon ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/orbit.ts``).


class OrbitCannonIn(_In):
    """The mountain and the shot, bounded as the engine's ``Cannon``: up to the
    top of a low orbit's heights, and past the escape speed from the ground."""

    height_m: float = Field(ge=0, le=2_000_000, default=200_000.0)
    speed_m_s: float = Field(ge=0, le=15_000, default=6000.0)


# ── the pulsing reaction ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/reaction.ts``).


class ReactionIn(_In):
    """The stirred beaker, bounded as the engine's ``Reaction``: the
    stoichiometric factor and the organic step's rate constant, 1/(M·s)."""

    f: float = Field(ge=0.1, le=4.0, default=1.0)
    kc: float = Field(ge=1e-6, le=10.0, default=1.0)


# ── the jumping ring ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ring.ts``).


class JumpingRingCoilIn(_In):
    """The coil on its core and the mains, bounded as the engine's ``Coil``."""

    voltage_v: float = Field(gt=0, le=400, default=230.0)
    frequency_hz: float = Field(ge=5, le=1000, default=50.0)
    inductance_h: float = Field(ge=1e-4, le=10, default=0.06)
    resistance_ohm: float = Field(ge=0.01, le=100, default=2.0)
    coupling: float = Field(gt=0, lt=1, default=0.5)
    reach_m: float = Field(ge=0.005, le=0.5, default=0.04)


class JumpingRingIn(_In):
    material: Literal["aluminium", "copper"] = "aluminium"
    cold: bool = False
    slit: bool = False
    mean_radius_m: float = Field(ge=0.005, le=0.2, default=0.022)
    width_m: float = Field(ge=0.001, le=0.2, default=0.008)
    height_m: float = Field(ge=0.001, le=0.2, default=0.020)


class JumpingRingExhibitIn(_In):
    coil: JumpingRingCoilIn
    #: The exhibit's four, in its order: aluminium, copper, slit, cooled.
    rings: list[JumpingRingIn]


# ── the bent electron beam ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/beam.ts``).


class BeamTubeIn(_In):
    """The fine-beam tube between its coils, bounded as the engine's ``Tube``
    (which also keeps the bulb inside the coils and the gun in its lower
    part)."""

    voltage_v: float = Field(ge=10, le=1000, default=200.0)
    current_a: float = Field(ge=0, le=3, default=1.5)
    tilt_deg: float = Field(ge=0, le=90, default=0.0)
    turns: int = Field(ge=1, le=1000, default=130)
    coil_radius_m: float = Field(ge=0.05, le=0.5, default=0.15)
    bulb_radius_m: float = Field(ge=0.03, le=0.5, default=0.08)
    gun_drop_m: float = Field(ge=0, le=0.4, default=0.05)


class BeamMagnetIn(_In):
    """The bar magnet the page holds to the glass, bounded as the engine's
    ``Magnet``; where it may be held is the bulb's."""

    x_m: float = Field(ge=-0.5, le=0.5, default=0.02)
    y_m: float = Field(ge=-0.5, le=0.5, default=-0.05)
    gap_m: float = Field(ge=0.002, le=0.3, default=0.01)
    moment_a_m2: float = Field(ge=0.01, le=50, default=6.0)
    length_m: float = Field(ge=0.01, le=0.3, default=0.06)
    north_in: bool = True


class BeamIn(_In):
    tube: BeamTubeIn
    magnet: BeamMagnetIn


# ── current from the Earth's field ───────────────────────────────────────────
# No route: the page asks the port (``simulate/inductor.ts``).


class InductorCoilIn(_In):
    """The coil on its axle, bounded as the engine's ``Coil``."""

    turns: int = Field(ge=1, le=5000, default=300)
    diameter_m: float = Field(ge=0.05, le=5, default=1.0)
    wire_diameter_m: float = Field(ge=1e-4, le=0.01, default=0.001)


class InductorMeterIn(_In):
    """The meter and its needle, bounded as the engine's ``Meter``."""

    resistance_ohm: float = Field(ge=0, le=1e5, default=40.0)
    full_scale_a: float = Field(gt=0, le=10, default=0.001)
    period_s: float = Field(ge=0.05, le=20, default=1.0)
    damping: float = Field(ge=0.05, le=5, default=0.7)


class InductorAxleIn(_In):
    """Where the axle points, bounded as the engine's ``Axle``."""

    azimuth_deg: float = Field(ge=-360, le=360, default=0.0)
    dip_deg: float = Field(ge=-90, le=90, default=90.0)


class InductorIn(_In):
    coil: InductorCoilIn
    meter: InductorMeterIn
    axle: InductorAxleIn
    #: How fast the page starts the crank, turns a second.
    turns_per_s: float = Field(ge=0, le=20, default=1.0)


# ── the lasso chain ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lasso.ts``).


class LassoIn(_In):
    """The exhibit's chain and wheel, bounded as the engine's ``Lasso``: the
    rim's speed, the chain's mass per metre, gravity and the air's drag."""

    speed_m_s: float = Field(ge=0, le=10, default=6.0)
    density_kg_m: float = Field(ge=0.02, le=1.0, default=0.1)
    gravity_m_s2: float = Field(ge=0, le=20, default=9.80665)
    drag_per_s: float = Field(ge=0, le=1, default=0.1)


# ── the water rocket ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rocket.ts``).


class WaterRocketIn(_In):
    """The bottle and its filling, bounded as the engine's ``Rocket`` (which
    also keeps the neck to a third of the bottle's width)."""

    volume_m3: float = Field(ge=2.5e-4, le=5e-3, default=0.0015)
    fill: float = Field(ge=0, le=0.95, default=0.5)
    gauge_pa: float = Field(gt=0, le=1e6, default=4e5)
    nozzle_m: float = Field(ge=0.002, le=0.1, default=0.022)
    dry_kg: float = Field(ge=0.01, le=2, default=0.1)
    diameter_m: float = Field(ge=0.03, le=0.3, default=0.09)
    drag: float = Field(ge=0, le=2, default=0.5)
    exponent: float = Field(ge=1, le=1.4, default=1.4)


# ── the siren ────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/siren.ts``).


class SirenRingIn(_In):
    """One ring of holes, bounded as the engine's ``Ring`` (which also wants an
    even number of holes where the gaps alternate)."""

    holes: int = Field(ge=2, le=120)
    shift: float = Field(ge=0, le=0.25, default=0.0)


class SirenDiscIn(_In):
    """The exhibit's disc, bounded as the engine's ``Disc`` (whose rings each
    have their own number of holes), and the speed the page starts at; which
    ring the nozzle blows, is the page's."""

    rings: list[SirenRingIn] = Field(min_length=1, max_length=8)
    hole: float = Field(ge=0.05, le=0.5, default=0.2)
    nozzle: float = Field(ge=0, le=0.5, default=0.1)
    turns_per_s: float = Field(ge=0, le=40, default=11.0)


# ── the theremin ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/theremin.ts``).


class ThereminIn(_In):
    """The instrument, bounded as the engine's ``Theremin`` (``theremin.py``),
    and where the hand starts: from the antenna to the hand's near side."""

    coil_h: float = Field(ge=1e-4, le=1e-2, default=1.35e-3)
    tank_f: float = Field(ge=10e-12, le=2e-9, default=220e-12)
    antenna_f: float = Field(ge=1e-12, le=50e-12, default=12e-12)
    hand_m: float = Field(ge=0.01, le=0.1, default=0.05)
    gap_m: float = Field(ge=5e-3, le=0.8, default=0.3)


# ── Mozart's dice game ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mozart.ts``).


class MozartDiceIn(_In):
    """The first waltz's seed, bounded as the engine's ``throws``, and how long
    the page plays a bar (the print gives no tempo)."""

    seed: int = Field(ge=0, le=2**32 - 1, default=1787)
    bar_s: float = Field(ge=0.3, le=2.0, default=0.75)


# ── Euler's disk ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/disk.ts``).


class EulerDiskIn(_In):
    """The toy's disc and its start tilt, bounded as the engine's ``Disc``; the
    page scales the disc, its mass with the cube of its radius."""

    radius_m: float = Field(ge=0.005, le=0.2, default=0.0375)
    mass_kg: float = Field(ge=0.001, le=50, default=0.4)
    tilt_deg: float = Field(ge=1, le=20, default=10.0)


# ── the chair and the wheel ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/swivel.ts``).


class SwivelWheelIn(_In):
    """The wheel, bounded as the engine's ``Wheel``: its rim, its radius, its spin."""

    rim_kg: float = Field(ge=0.2, le=10, default=2.0)
    radius_m: float = Field(ge=0.1, le=0.5, default=0.33)
    turns_per_s: float = Field(ge=0, le=10, default=3.0)


class SwivelChairIn(_In):
    """The chair and the person on it, bounded as the engine's ``Chair``: the
    seated body without the arms, the arms, where the hands hold the hub, and
    the bearing's friction."""

    seated_kg_m2: float = Field(ge=0.5, le=10, default=2.0)
    arm_kg: float = Field(ge=0, le=10, default=3.5)
    shoulder_m: float = Field(ge=0, le=0.4, default=0.20)
    reach_m: float = Field(ge=0.45, le=0.7, default=0.50)
    friction_n_m: float = Field(ge=0, le=2, default=0.1)


class SwivelIn(_In):
    """The wheel and the chair: the engine takes them as two arguments."""

    wheel: SwivelWheelIn = SwivelWheelIn()
    chair: SwivelChairIn = SwivelChairIn()


# ── your birthday in π ───────────────────────────────────────────────────────
# A route: the million decimals live on the server, computed once a process
# (``pi_digits.million``); the page sends a date, never asks for the digits.


class PiDateIn(_In):
    """A date, bounded as the calendar's; a day it does not have (31 April)
    the engine's ``date_strings`` refuses."""

    day: int = Field(ge=1, le=31, default=15)
    month: int = Field(ge=1, le=12, default=7)
    year: int = Field(ge=1, le=9999, default=1970)


class PiFindOut(_Out):
    string: str
    first: int | None
    count: int
    positions: list[int]
    before: str
    after: str


class PiDateOut(_Out):
    decimals: int
    short: PiFindOut
    long: PiFindOut
    examples: list[PiFindOut]


# ── the electrostatic dance ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dance.ts``).


class ElectrostaticDanceIn(_In):
    """The rubbed plate, the beads and the gap, bounded as the engine's ``Box``
    (which also keeps the largest bead a millimetre to hop and the plate's
    field under air's breakdown)."""

    plate_charge_c: float = Field(gt=0, le=1.1e-6, default=100e-9)
    radius_m: float = Field(ge=2e-4, le=5e-3, default=0.0015)
    gap_m: float = Field(gt=0, le=0.1, default=0.03)
    held: bool = False
    air: bool = True
    beads: int = Field(ge=1, le=60, default=25)
    plate_area_m2: float = Field(ge=1e-3, le=1.0, default=0.04)
    foam_kg_m3: float = Field(ge=5, le=8000, default=20.0)
    restitution: float = Field(ge=0, le=0.95, default=0.5)


# ── the millstone in a circle ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mill.ts``).


class EdgeMillIn(_In):
    """The mill and its turn, bounded as the engine's ``Mill``: one wheel's
    radius, its middle's distance from the shaft, its mass, disc or ring, and
    the shaft's turns a minute (below naught, the other way round)."""

    radius_m: float = Field(ge=0.05, le=2.0, default=0.5)
    track_m: float = Field(ge=0.1, le=5.0, default=0.8)
    mass_kg: float = Field(ge=0.1, le=100_000, default=1000.0)
    shape: Literal["disc", "ring"] = "disc"
    rpm: float = Field(ge=-600, le=600, default=30.0)


# ── Leonardo's bridge ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/leonardo.ts``).


class LeonardoBridgeIn(_In):
    """The bridge and its walker, bounded as the engine's ``Bridge`` (which
    also keeps a stick ten times as long as thick and the arch within a half
    circle): the crossbars, the sticks' length and thickness, the wood's
    density (0: weightless), the walker's mass and where the walker stands,
    −1 over the left bank to 1 over the right."""

    crossbars: int = Field(ge=2, le=16, default=4)
    length_m: float = Field(ge=0.2, le=4.0, default=2.0)
    thickness_m: float = Field(ge=0.005, le=0.15, default=0.08)
    wood_kg_m3: float = Field(ge=0, le=1200, default=500.0)
    walker_kg: float = Field(ge=0, le=150, default=70.0)
    walker_at: float = Field(ge=-1, le=1, default=0.0)


# ── the plucked string ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pluck.ts``).


class PluckedStringIn(_In):
    """The string, bounded as the engine's ``PluckedString`` (the open length
    from nut to bridge, the tension, the mass per metre), and where and how high
    the page plucks it first, bounded as its ``Pluck`` (which also keeps the
    string's slope under a tenth); the fret is the page's."""

    length_m: float = Field(ge=0.3, le=2.0, default=1.0)
    tension_n: float = Field(ge=10, le=500, default=121.0)
    density_kg_m: float = Field(ge=0.0002, le=0.05, default=0.0025)
    at: float = Field(ge=0.05, le=0.95, default=0.2)
    height_m: float = Field(ge=-0.01, le=0.01, default=0.005)


# ── the trapezoid window ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/trapezoid.ts``).


class TrapezoidIn(_In):
    """The window and the eye, bounded as the engine's ``Trapezoid`` (which also
    keeps the eye outside the circle the window's ends turn on): its width, its
    tall end's height, the short end's share of it, the eye's distance from
    the thread, and its turns a minute."""

    width_m: float = Field(ge=0.1, le=3, default=0.6)
    tall_m: float = Field(ge=0.05, le=3, default=0.4)
    taper: float = Field(ge=0.1, le=1, default=0.5)
    distance_m: float = Field(gt=0.05, le=50, default=1.2)
    rpm: float = Field(gt=0, le=60, default=5.0)


# ── the distorted room ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/room.ts``).


class RoomPersonIn(_In):
    """A person at the back wall, bounded as the engine's ``Person`` is used:
    where the eye sees them along it, from the middle line, and how tall (the
    engine also keeps them inside the room and under its ceiling)."""

    along_m: float = Field(ge=-4, le=4)
    height_m: float = Field(gt=0, le=2.5)


class AmesRoomIn(_In):
    """The room, bounded as the engine's ``AmesRoom``: the rectangular room the
    eye sees (its width, the back wall's distance, its height, the peephole's
    height), the far corner's distance over the near one's, and the page's
    two people, the adult in the far corner and the child in the near one."""

    width_m: float = Field(ge=2, le=8, default=4.0)
    depth_m: float = Field(ge=1.5, le=8, default=3.0)
    height_m: float = Field(ge=2, le=5, default=3.0)
    eye_m: float = Field(gt=0, lt=5, default=1.5)
    ratio: float = Field(ge=1, le=4, default=2.0)
    adult: RoomPersonIn
    child: RoomPersonIn


# ── the organ pipes ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pipes.ts``).


class OrganPipeIn(_In):
    """A pipe, bounded as the engine's ``Pipe`` (which also keeps it at least
    four times as long as it is wide): its length from the mouth to the top,
    its diameter, capped or open, the cut-up as a share of the mouth's width,
    the air."""

    length_m: float = Field(ge=0.1, le=1.2, default=0.5)
    diameter_m: float = Field(ge=0.01, le=0.08, default=0.06)
    stopped: bool = False
    cut_up: float = Field(ge=0.15, le=0.45, default=0.25)
    air_c: float = Field(ge=-10, le=40, default=20.0)


class OrganPipesIn(_In):
    """The wooden pipe the page starts with, the four tin pipes it offers and
    the bellows' pressure it starts at."""

    pipe: OrganPipeIn
    tin: list[OrganPipeIn] = Field(min_length=4, max_length=4)
    pressure_pa: float = Field(gt=0, le=3000, default=80.0)


# ── the moon walk ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moon.ts``).


class MoonWalkerIn(_In):
    """The walker, bounded as the engine's ``Walker``: its world's gravity, its
    leg from hip to ground, its speed over the top of the arc, and a jump's
    push straight up."""

    gravity_m_s2: float = Field(ge=1.0, le=25.0, default=9.80665)
    leg_m: float = Field(ge=0.3, le=1.3, default=0.9)
    speed_m_s: float = Field(ge=0.05, le=5.0, default=1.4)
    jump_m_s: float = Field(ge=0.1, le=3.0, default=1.5)


# ── the heat picture ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thermal.ts``).

ThermalCupName = Literal["black", "metal", "white", "glass"]


class ThermalBandIn(_In):
    """The camera's band, bounded as the engine's ``Band`` (which also keeps
    its short end first)."""

    low_m: float = Field(ge=1e-6, le=30e-6, default=8e-6)
    high_m: float = Field(ge=1e-6, le=30e-6, default=14e-6)


class ThermalCupIn(_In):
    """A cup's face, bounded as the engine's ``Cup``."""

    emissivity: float = Field(gt=0, le=1)


class ThermalSceneIn(_In):
    """The table, bounded as the engine's ``Scene``, and its cups by name."""

    water_c: float = Field(ge=0, le=100, default=60.0)
    room_c: float = Field(ge=0, le=40, default=21.0)
    hand_c: float = Field(ge=20, le=42, default=34.0)
    skin: float = Field(gt=0, le=1, default=0.98)
    water: float = Field(gt=0, le=1, default=0.96)
    band: ThermalBandIn
    cups: dict[ThermalCupName, ThermalCupIn]


# ── the breakfast egg ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/egg.ts``).


class BoiledEggIn(_In):
    """The egg and its pot, bounded as the engine's ``Egg`` (``boiled_egg.py``)."""

    mass_g: float = Field(ge=30, le=100, default=58.0)
    start_c: float = Field(ge=0, le=30, default=4.0)
    altitude_m: float = Field(ge=0, le=5000, default=408.0)


# ── the forest fire ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/forest.ts``).


class ForestFireIn(_In):
    """The exhibit's forest: its grid, its size, its density and its seed,
    bounded as the engine's ``burn`` (``forest_fire.py``)."""

    lattice: Literal["square", "triangular"] = "square"
    size: int = Field(ge=1, le=100, default=50)
    density: float = Field(ge=0, le=1, default=0.55)
    seed: int = Field(ge=0, le=2**32 - 1, default=1957)


# ── the random walk ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wander.ts``).


class RandomWalkIn(_In):
    """The exhibit's walk: its steps, its seed and the crowd sent out, bounded
    as the engine's ``walk`` and ``crowd`` (``random_walk.py``)."""

    steps: int = Field(ge=1, le=4000, default=1000)
    seed: int = Field(ge=0, le=2**32 - 1, default=1921)
    walkers: int = Field(ge=1, le=10_000, default=1000)


# ── the bicycle that steers itself ───────────────────────────────────────────
# No route: the page asks the port (``simulate/bicycle.ts``).


class BicycleWheelIn(_In):
    """A wheel, bounded as the engine's ``Wheel`` (``bicycle.py``, which also
    keeps the axle's inertia at most twice the diameter's): a skate's radius
    is naught."""

    radius_m: float = Field(ge=0, le=2)
    mass_kg: float = Field(ge=0, le=50)
    diameter_kg_m2: float = Field(ge=0, le=50)
    axle_kg_m2: float = Field(ge=0, le=100)


class BicycleBodyIn(_In):
    """A frame, bounded as the engine's ``Body``: its centre of mass from the
    rear contact, ``z`` down, its mass and its inertias in the bicycle's plane."""

    x_m: float = Field(ge=-3, le=3)
    z_m: float = Field(ge=-3, le=0)
    mass_kg: float = Field(ge=0, le=500)
    xx_kg_m2: float = Field(ge=0, le=500)
    xz_kg_m2: float = Field(ge=-500, le=500)
    zz_kg_m2: float = Field(ge=0, le=500)


class BicycleIn(_In):
    """The engine's ``Bicycle``: the benchmark's 25 parameters and gravity."""

    wheelbase_m: float = Field(ge=0.2, le=3)
    trail_m: float = Field(ge=-0.5, le=0.5)
    steer_tilt_rad: float = Field(gt=-1.5707963, lt=1.5707963)
    gravity_m_s2: float = Field(gt=0, le=30)
    rear: BicycleWheelIn
    frame: BicycleBodyIn
    fork: BicycleBodyIn
    front: BicycleWheelIn


class BicycleExhibitIn(_In):
    """The page's two bicycles, the benchmark's and the two-mass-skate one,
    the speed it starts at and the push's lean rate."""

    benchmark: BicycleIn
    skate: BicycleIn
    speed_m_s: float = Field(ge=0, le=10, default=5.0)
    push_rad_s: float = Field(gt=0, le=2, default=0.5)


# ── the blind spot ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/blindspot.ts``).


class BlindSpotIn(_In):
    """The test card: the dot's distance from the cross and its width, and
    the open eye, bounded as the engine's ``BlindSpot`` (``blind_spot.py``,
    which also keeps the dot clear of the cross)."""

    separation_mm: float = Field(ge=10, le=300, default=80.0)
    dot_mm: float = Field(ge=0, le=60, default=6.0)
    eye: Literal["right", "left"] = "right"


# ── how many in the jar ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/guess.ts``).


class CrowdGuessIn(_In):
    """The exhibit's jar, its count one of the four the page offers, and its
    first crowd's seed, bounded as the engine's ``guesses``
    (``crowd_guess.py``)."""

    jar: Literal[54, 139, 659, 5897] = 659
    seed: int = Field(ge=0, le=2**32 - 1, default=1906)


# ── when the ice holds ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ice.ts``).


class LakeIceIn(_In):
    """The frost on the lake, bounded as the engine's ``Lake``
    (``lake_ice.py``): the air, the days, the snow on the ice and the air's
    heat transfer, the wind's."""

    air_c: float = Field(ge=-30, le=-1, default=-10.0)
    days: float = Field(ge=1, le=60, default=7.0)
    snow_m: float = Field(ge=0, le=0.2, default=0.0)
    wind_w_m2_k: float = Field(ge=10, le=25, default=17.5)


# ── the dancing hose ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hose.ts``).


class HoseIn(_In):
    """The hanging hose, bounded as the engine's ``Hose`` (``water_hose.py``):
    its length below the clamp, its bore, its bending stiffness, its own mass
    per metre and gravity (naught for a hose swinging in a horizontal plane)."""

    length_m: float = Field(ge=0.05, le=5)
    inner_m: float = Field(ge=0.001, le=0.1)
    stiffness_n_m2: float = Field(ge=1e-6, le=1e3)
    mass_kg_m: float = Field(gt=0, le=100)
    gravity_m_s2: float = Field(ge=0, le=30)


class HoseExhibitIn(_In):
    """The page's hose and the flow it starts at, L/min."""

    hose: HoseIn
    flow_l_min: float = Field(ge=0, le=150, default=40.0)


# ── the spikes in the ferrofluid ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/ferrofluid.ts``).


class FerrofluidDishIn(_In):
    """The page's dish, bounded as the engine's ``Dish`` (``ferrofluid.py``):
    which of its three fluids, and the applied field in mT."""

    fluid: Literal["thick", "medium", "thin"] = "thick"
    field_mt: float = Field(ge=0, le=40, default=10.0)


# ── the hollow face ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mask.ts``).


class MaskIn(_In):
    """The hollow face, bounded as the engine's ``Mask`` (``hollow_face.py``):
    the eye's distance from the mask in m, its hollow side or a raised face to
    compare, and the lamp above or below the face."""

    distance_m: float = Field(ge=1, le=20, default=2.0)
    hollow: bool = True
    light: Literal["above", "below"] = "below"


# ── Coriolis at the billiard table ───────────────────────────────────────────
# No route: the page asks the port (``simulate/billiards.ts``).


class BilliardsShotIn(_In):
    """The shot, bounded as the engine's ``Shot`` (``billiards.py``): the cut
    angle in degrees, the cue's height over the ball's radius, the cue ball's
    speed at the hit and the cloth's sliding friction."""

    cut_deg: float = Field(ge=0, le=85, default=30.0)
    tip: float = Field(ge=-0.5, le=0.5, default=0.4)
    speed_m_s: float = Field(ge=0.1, le=6, default=2.0)
    friction: float = Field(ge=0.05, le=0.6, default=0.2)


# ── Galileo's bells ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ramp.ts``).


class RampIn(_In):
    """The track, bounded as the engine's ``Ramp`` (``galileo_ramp.py``, which
    also keeps the groove under 0.9 of the ball's diameter): the slope in
    degrees, the track's length, the ball's diameter, the groove's width and the
    ball's mass; and how many bells the page starts with."""

    angle_deg: float = Field(ge=0.5, le=10, default=2.0)
    length_m: float = Field(ge=0.5, le=6, default=2.0)
    ball_m: float = Field(ge=0.01, le=0.1, default=0.04)
    groove_m: float = Field(ge=0, le=0.09, default=0.0)
    mass_kg: float = Field(ge=0.01, le=5, default=0.26)
    count: int = Field(ge=1, le=7, default=6)


# ── the warm front ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/front.ts``).


class WarmFrontIn(_In):
    """The channel and its air, bounded as the engine's ``Front``
    (``warm_front.py``, which also keeps the dew point at most the warm air's
    temperature and at most 20 K below it)."""

    depth_m: float = Field(ge=0.1, le=5000, default=2000.0)
    warm_c: float = Field(ge=0, le=35, default=20.0)
    contrast_k: float = Field(ge=0.5, le=20, default=8.0)
    dew_c: float = Field(ge=-20, le=35, default=15.0)


# ── the felt temperature ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chill.ts``).


class WindChillIn(_In):
    """The weather, bounded as the engine's ``Chill`` (``wind_chill.py``): the
    air from −50 to 10 °C, the index's warmest, and the wind at 10 m from the
    index's calmest, 4.8 km/h, to a storm's 100 km/h."""

    air_c: float = Field(ge=-50, le=10, default=-5.0)
    wind_kmh: float = Field(ge=4.8, le=100, default=30.0)


# ── the slanting mortar lines ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tiles.ts``).


class CafeWallIn(_In):
    """The wall, bounded as the engine's ``Wall`` (``cafe_wall.py``): how far
    the row below is shifted, in tiles (up to a whole cycle of two), the
    mortar's grey from black to white, and its width in tile heights."""

    offset: float = Field(ge=0, le=2, default=0.5)
    grey: float = Field(ge=0, le=1, default=0.5)
    mortar: float = Field(ge=0.005, le=0.15, default=0.04)


# ── the ball launcher ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/launcher.ts``).


class LauncherIn(_In):
    """The machine and its throw, bounded as the engine's ``Launcher``
    (``ball_launcher.py``, which also wants the rims' mean at 1 m/s at least):
    the two rims' speeds, the wheels side by side or one above the other, the
    throw's angle and height, where the bend is read, and the air's density."""

    wheel1_m_s: float = Field(ge=0, le=50, default=30.0)
    wheel2_m_s: float = Field(ge=0, le=50, default=20.0)
    layout: Literal["side", "stacked"] = "side"
    elevation_deg: float = Field(ge=0, le=45, default=10.0)
    height_m: float = Field(ge=0, le=2, default=1.0)
    distance_m: float = Field(ge=1, le=60, default=15.0)
    air_kg_m3: float = Field(ge=0, le=1.5, default=1.23)


# ── the compass needles ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/compass.ts``).


class CompassDiscIn(_In):
    """The disc, bounded as the engine's ``Disc`` (``compass_needles.py``): its
    lattice and the needles' spacing in m."""

    lattice: Literal["square", "triangular"] = "square"
    spacing_m: float = Field(ge=0.025, le=0.08, default=0.025)


# ── the coloured shadows ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shadows.ts``).


class ShadowsLampIn(_In):
    """One lamp, bounded as the engine's ``Lamp`` (``coloured_shadows.py``):
    along the wall and before it, in m, and its brightness, a share of its
    full light."""

    x_m: float = Field(ge=-1.5, le=1.5)
    distance_m: float = Field(ge=0.5, le=3.0)
    brightness: float = Field(ge=0, le=1, default=1.0)


class ShadowsSceneIn(_In):
    """The exhibit, bounded as the engine's ``Scene`` (which also keeps the
    object at least 0.2 m before every lamp): the red, green and blue lamps,
    their discs across in m, and the object, a hand or a rod, along the wall
    and before it in m."""

    red: ShadowsLampIn
    green: ShadowsLampIn
    blue: ShadowsLampIn
    lamp_m: float = Field(ge=0, le=0.2, default=0.02)
    shape: Literal["hand", "rod"] = "hand"
    object_x_m: float = Field(ge=-0.5, le=0.5, default=0.0)
    object_distance_m: float = Field(ge=0.1, le=2.8, default=0.35)


# ── the vibrating drumhead ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/drum.ts``).


class DrumMembraneIn(_In):
    """The membrane, bounded as the engine's ``Membrane`` (``drum_membrane.py``):
    its radius, its tension per metre of edge and its mass per area; and how the
    page starts, the mode ``(m, n)`` it swings in (on the ladder: ``m`` to 7,
    ``n`` to 4) under the lamp's flashes a second."""

    radius_m: float = Field(ge=0.05, le=1, default=0.15)
    tension_n_m: float = Field(ge=10, le=10_000, default=400.0)
    density_kg_m2: float = Field(ge=0.01, le=5, default=0.25)
    m: int = Field(ge=0, le=7, default=2)
    n: int = Field(ge=1, le=4, default=1)
    lamp_hz: float = Field(ge=0.5, le=5000, default=217.0)


# ── the inverted pendulum ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cartpole.ts``).


class CartPoleChainIn(_In):
    """The page's links, bounded as the engine's ``Chain`` (``cart_pole.py``):
    their length and the weight at each end."""

    length_m: float = Field(ge=0.05, le=1, default=0.2)
    weight_kg: float = Field(ge=0.01, le=1, default=0.1)


class CartPolePathIn(_In):
    """A swing-up path (``cart_pole_swing.SwingPath``) for ``links`` links:
    ``a(t) = Σ pᵢ·sin(hᵢ·π·t/T)``."""

    links: int = Field(ge=2, le=3)
    duration_s: float = Field(ge=0.5, le=10)
    harmonics: list[int] = Field(min_length=1, max_length=20)
    coefficients: list[float] = Field(min_length=1, max_length=20)


class CartPoleLimitIn(_In):
    """One point of the map: the most latency ``links`` links hold at a sample
    rate, ``None`` where not even none."""

    links: int = Field(ge=1, le=3)
    rate_hz: float = Field(gt=0, le=1000)
    latency_s: float | None = Field(ge=0, le=1)


class CartPoleExhibitIn(_In):
    """The page's links, the controller's start (``cart_pole_control.py``), the
    nudge, the stored swing-up paths and the map of the controller's limits
    (``cart_pole_paths.py``)."""

    chain: CartPoleChainIn
    rate_hz: float = Field(ge=2, le=200, default=100.0)
    latency_s: float = Field(ge=0, le=0.2, default=0.01)
    nudge_n_s: float = Field(gt=0, le=0.1, default=0.005)
    paths: list[CartPolePathIn] = Field(max_length=2)
    limits: list[CartPoleLimitIn] = Field(max_length=100)


# ── the tea leaves in the cup ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/teacup.ts``).


class TeacupIn(_In):
    """The cup, bounded as the engine's ``Cup`` (``tea_leaves.py``): how fast a
    stir or the cup turns, turns a minute, and how deep the water stands."""

    speed_rpm: float = Field(ge=10, le=90, default=30.0)
    depth_m: float = Field(ge=0.02, le=0.2, default=0.1)


# ── the birthday paradox ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/birthday.ts``).


class BirthdayIn(_In):
    """The page's first room, bounded as the engine's (``birthday.py``): what
    counts as a match, how birthdays fall, the room's seed, and the people in
    it as the page starts."""

    variant: Literal["pair", "triple", "you"] = "pair"
    births: Literal["even", "real"] = "even"
    seed: int = Field(ge=0, le=2**32 - 1, default=1939)
    people: int = Field(ge=0, le=2000, default=0)


# ── Caesar's shift ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/caesar.ts``).


class CaesarIn(_In):
    """The page's start, bounded as the engine's (``caesar_cipher.py``): the
    language whose letter shares crack the text (and whose book's first lines
    it starts with), the wheel's shift, and the seed of the first run of
    random texts."""

    language: Literal["de", "en", "fr", "es", "it"] = "de"
    shift: int = Field(ge=0, le=25, default=3)
    seed: int = Field(ge=0, le=2**32 - 1, default=1883)


# ── the rattleback ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rattleback.ts``).


class RattlebackIn(_In):
    """The stone, bounded as the engine's ``Stone`` (``rattleback.py``): its
    centre of mass above its lowest point, its curvatures across and along as
    shares of that height over the radii, their skew against the axes of
    inertia, and Bondi's α, β, γ; the engine's own checks (φ < θ, β < α, the
    triangle inequality, pitching faster than rolling) stay its own."""

    height_m: float = Field(ge=0.005, le=0.5, default=0.01)
    across: float = Field(ge=0.005, le=0.95, default=0.6429)
    along: float = Field(ge=0.005, le=0.95, default=0.036)
    skew_deg: float = Field(ge=-45, le=45, default=-1.72)
    alpha: float = Field(gt=1, le=100, default=13.04)
    beta: float = Field(gt=1, le=100, default=1.522)
    gamma: float = Field(gt=0, le=100, default=12.28)


# ── the talking tubes ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vowels.ts``).


class VowelsIn(_In):
    """The page's start, bounded as the engine's (``vowel_tubes.py``): which
    tube for which vowel, the air's temperature, the buzz's pitch, and the open
    end, corrected or ideal."""

    kind: Literal["straight", "plates", "mri"] = "plates"
    vowel: Literal["a", "e", "i", "o", "u"] = "a"
    temperature_c: float = Field(ge=-30, le=60, default=20.0)
    pitch_hz: float = Field(ge=50, le=500, default=120.0)
    end: Literal["corrected", "ideal"] = "corrected"


# ── the tuning fork's pure tone ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/tuningfork.ts``).


class TuningForkIn(_In):
    """The fork, bounded as the engine's ``Fork`` (``tuning_fork.py``): a tine's
    length and its thickness along its swing, the metal's modulus and density
    (the engine's own check, a tine five times as long as it is thick, stays its
    own); and how the page starts: where the blow lands, a share of the tine
    from the yoke, the mallet, the ear's distance and its direction from the
    line through the tines."""

    length_m: float = Field(ge=0.05, le=2, default=0.5)
    thickness_m: float = Field(ge=0.001, le=0.2, default=0.04)
    youngs_pa: float = Field(ge=1e9, le=1e12, default=200e9)
    density_kg_m3: float = Field(ge=500, le=25_000, default=7900.0)
    at: float = Field(ge=0.05, le=1, default=1.0)
    mallet: Literal["hard", "soft"] = "hard"
    distance_m: float = Field(ge=0.01, le=10, default=0.05)
    turn_deg: float = Field(ge=-360, le=360, default=0.0)


# ── the sounding bars ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/xylophone.ts``).


class XylophoneIn(_In):
    """The bar, bounded as the engine's ``Bar`` (``xylophone.py``): its length
    and thickness, the cut's depth (a share of the thickness) and width (of the
    length), the wood's modulus and density (the engine's own check, a bar five
    times as long as it is thick, stays its own); and how the page starts: where
    the bar is struck, a share of its length, the run's slope and its tune."""

    length_m: float = Field(ge=0.05, le=2, default=0.4)
    thickness_m: float = Field(ge=0.001, le=0.1, default=0.02)
    depth: float = Field(ge=0, le=0.9, default=0.0)
    width: float = Field(ge=0.1, le=1, default=0.6)
    youngs_pa: float = Field(ge=1e8, le=1e12, default=22e9)
    density_kg_m3: float = Field(ge=100, le=25_000, default=1025.0)
    at: float = Field(ge=0, le=1, default=0.5)
    angle_deg: float = Field(ge=1, le=30, default=3.0)
    melody: Literal["scale", "jacques"] = "scale"


# ── the cloud chamber ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cloud.ts``).


class CloudChamberBoxIn(_In):
    """The chamber, bounded as the engine's ``Chamber`` (``cloud_chamber.py``):
    the plate's side and the height to the lid, the lid's and the plate's
    temperatures, the saturation a track needs and the air's radon; the
    engine's own check (the plate 5 °C colder than the lid) stays its own."""

    side_m: float = Field(ge=0.05, le=1, default=0.2)
    height_m: float = Field(ge=0.02, le=0.5, default=0.1)
    top_c: float = Field(ge=-60, le=40, default=20.0)
    plate_c: float = Field(ge=-60, le=40, default=-30.0)
    threshold: float = Field(gt=1, le=10, default=3.0)
    radon_bq_m3: float = Field(ge=0, le=10_000, default=48.0)


class CloudDescentIn(_In):
    """The muon's way down, bounded as the engine's ``Descent``: where it is
    made, its energy at the ground and what it loses a metre."""

    production_m: float = Field(ge=100, le=30_000, default=15_000.0)
    ground_mev: float = Field(gt=105.6583755, le=1e6, default=4_000.0)
    loss_mev_m: float = Field(ge=0, le=1, default=2_000.0 / 15_000.0)


class CloudChamberIn(_In):
    """The page's start: the chamber, the muon's descent and the first run's seed."""

    chamber: CloudChamberBoxIn = CloudChamberBoxIn()
    descent: CloudDescentIn = CloudDescentIn()
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1963)


# ── vortices in the gap ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/couette.ts``).


class TaylorCouetteIn(_In):
    """The cylinders, bounded as the engine's ``Cylinders`` (``taylor_couette.py``):
    the inner and the outer radius, the water's height and its viscosity; and how
    the page starts, the inner and the outer cylinder's turns a minute. The
    engine's own check (the inner radius 0.5 to 0.99 of the outer) stays its own."""

    inner_radius_m: float = Field(ge=0.0025, le=0.99, default=0.04)
    outer_radius_m: float = Field(ge=0.005, le=1, default=0.05)
    height_m: float = Field(ge=0.01, le=2, default=0.3)
    viscosity_m2_s: float = Field(ge=1e-7, le=1e-3, default=1.0016e-3 / 998.2)
    inner_rpm: float = Field(ge=0, le=10_000, default=1.5)
    outer_rpm: float = Field(ge=-10_000, le=10_000, default=0.0)


# ── kites and darts ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/penrose.ts``).


class PenroseIn(_In):
    """The page's start, bounded as the engine's (``penrose.py``): the patch the
    cuts start from, the sun or the star, and how often it is cut."""

    start: Literal["sun", "star"] = "sun"
    steps: int = Field(ge=0, le=7, default=3)


# ── conic sections of light ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/conics.ts``).


class ConicsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``laser_conics.py``):
    the beam's angle from the cone's axis, the screen's angle to the axis (90°
    straight across it) and the screen's axle's distance from the laser."""

    half_angle_deg: float = Field(ge=10, le=60, default=30.0)
    tilt_deg: float = Field(ge=10, le=90, default=60.0)
    distance_m: float = Field(ge=0.3, le=1.5, default=1.0)


# ── one shadow for every triangle ────────────────────────────────────────────
# No route: the page asks the port (``simulate/triangles.ts``).


class TrianglesIn(_In):
    """The page's start, bounded as the engine's ``Setup``
    (``central_projection.py``): the lamp's distance from the wall, the
    cardboard triangle, and the plane it is held in, tilted, turned and crossing
    the lamp's perpendicular (no farther than the wall, which the engine holds)."""

    lamp_m: float = Field(ge=0.5, le=4.0, default=2.0)
    triangle: Literal["equilateral", "right", "thin", "obtuse"] = "thin"
    tilt_deg: float = Field(ge=-89, le=89, default=0.0)
    turn_deg: float = Field(ge=-89, le=89, default=0.0)
    distance_m: float = Field(ge=0.02, le=4.0, default=1.0)


# ── the chain fountain ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chain.ts``).


class ChainFountainIn(_In):
    """The page's start, bounded as the engine's ``Fountain``
    (``chain_fountain.py``): the drop from the pile to the floor, the pile's
    push α and the floor's pull β, and the chain's length. The engine's own
    checks (α naught or from 0.01, α + β at most ½, the chain a metre longer
    than the drop) stay its own."""

    drop_m: float = Field(ge=0.25, le=10, default=1.0)
    alpha: float = Field(ge=0, le=0.5, default=0.12)
    beta: float = Field(ge=0, le=0.5, default=0.11)
    chain_m: float = Field(ge=10, le=200, default=50.0)


# ── floating over graphite ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/graphite.ts``).


class GraphiteIn(_In):
    """The page's start, bounded as the engine's ``Levitator``
    (``diamagnetic_levitation.py``): the cube's edge, the floor under it, and
    the ring's face over the floor."""

    edge_m: float = Field(ge=0.003, le=0.01, default=0.005)
    floor: Literal["pyrolytic", "bismuth", "edge", "none"] = "pyrolytic"
    ring_m: float = Field(ge=0.09, le=0.2, default=0.16)


# ── the vortex street ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vortex.ts``).


class VortexStreetIn(_In):
    """The page's start, bounded as the engine's ``Rod`` (``vortex_street.py``):
    the rod's diameter, the stream's speed and the liquid. The engine's own
    check (the Reynolds number at most 10,000) stays its own."""

    diameter_m: float = Field(ge=0.001, le=0.1, default=0.02)
    speed_m_s: float = Field(ge=0.001, le=1.0, default=0.05)
    liquid: Literal["water", "oil"] = "water"


# ── the Magdeburg hemispheres ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/magdeburg.ts``).


class MagdeburgIn(_In):
    """The page's start, bounded as the engine's ``Hemispheres``
    (``magdeburg.py``): across the inside, the pump's stroke and its dead space
    in litres, the height above the sea; and the strokes pumped, the horses on
    a side and whether two teams pull or one against a tree. The engine's own
    check (the dead space at most a stroke) stays its own."""

    diameter_m: float = Field(ge=0.05, le=2, default=0.5)
    stroke_l: float = Field(ge=0.01, le=100, default=2.0)
    dead_l: float = Field(ge=0, le=100, default=0.02)
    altitude_m: float = Field(ge=0, le=11_000, default=0.0)
    strokes: int = Field(ge=0, le=100_000, default=0)
    horses: int = Field(ge=0, le=1_000, default=8)
    teams: Literal["two", "tree"] = "two"


# ── floating on air ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hover.ts``).


class AirCushionIn(_In):
    """The page's start, bounded as the engine's ``Disc`` (``air_cushion.py``):
    the disc's diameter, mass and thickness; the table's pressure and the
    push."""

    diameter_m: float = Field(ge=0.01, le=0.5, default=0.06)
    mass_kg: float = Field(ge=1e-4, le=2.0, default=0.015)
    thickness_m: float = Field(ge=5e-5, le=0.05, default=0.005)
    supply_pa: float = Field(ge=1.0, le=2000.0, default=150.0)
    push_m_s: float = Field(ge=0.0, le=5.0, default=1.0)


# ── power from the legs ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pedal.ts``).


class PedalIn(_In):
    """The page's start, bounded as the engine's ``Cup`` and ``Loads``
    (``pedal_generator.py``): the water in the cup and how warm it is poured;
    the heater and the two lamps switched on or off; the rider whose power
    sets the pedals' cadence."""

    water_kg: float = Field(ge=0.05, le=2, default=0.25)
    start_c: float = Field(ge=0, le=100, default=15.0)
    heater: bool = True
    bulb: bool = False
    led: bool = False
    rider: Literal["labourer", "fit", "cyclist"] = "fit"


# ── the tablecloth trick ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tablecloth.ts``).


class TableclothIn(_In):
    """The page's start, bounded as the engine's ``Tablecloth``
    (``tablecloth.py``): the pull's speed, the dish's friction on the cloth and
    on the bare table, how far the cloth's far edge and the table's edge are
    from the dish, and the dish."""

    speed_m_s: float = Field(ge=0.1, le=20, default=1.5)
    cloth_mu: float = Field(ge=0.02, le=1, default=0.16)
    table_mu: float = Field(ge=0.02, le=1, default=0.4)
    behind_m: float = Field(ge=0.02, le=1.5, default=0.4)
    edge_m: float = Field(ge=0.02, le=1.5, default=0.4)
    dish: Literal["plate", "glass", "bottle"] = "plate"


# ── solar cells in a row ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/solar.ts``).


class SolarIn(_In):
    """The page's start, bounded as the engine's (``solar_cell.py``): the light,
    the lamp's or the sun's; the lamp's distance from the cells; the covered
    share of each of the row's four cells; the bypass diodes in or out."""

    source: Literal["lamp", "sun"] = "lamp"
    distance_m: float = Field(ge=0.25, le=1.0, default=0.3)
    covers: list[Annotated[float, Field(ge=0, le=1)]] = Field(min_length=4, max_length=4, default=[0.0] * 4)
    bypass: bool = False


# ── the pupil and the light ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pupil.ts``).


class PupilIn(_In):
    """The page's start, bounded as the engine's (``pupil.py``): the luminance
    in cd/m², the observer's age (the formula's 20 to 83 years), the bright
    field's diameter in degrees, and the eyes the light falls in."""

    luminance_cd_m2: float = Field(ge=1e-6, le=1e8, default=1.0)
    age_years: float = Field(ge=20, le=83, default=30.0)
    field_deg: float = Field(ge=0.4, le=60, default=60.0)
    eyes: int = Field(ge=1, le=2, default=2)


# ── the mirror's hot spot ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hotspot.ts``).


class HotspotIn(_In):
    """The page's start, bounded as the engine's ``Mirror`` and ``Lamp``
    (``concave_heat.py``): the mirror's diameter, focal length and
    reflectance; the lamp's power, face and distance; the light (the lamp's or
    the sun's) and the hand's distance from the mirror. The engine's own checks
    (the mirror at most twice its focal length across, the lamp at least its
    face's width away) stay its own."""

    diameter_m: float = Field(ge=0.1, le=10, default=1.2)
    focal_m: float = Field(ge=0.2, le=5, default=1.0)
    reflectance: float = Field(gt=0, le=1, default=0.9)
    power_w: float = Field(ge=10, le=2000, default=250.0)
    face_m: float = Field(ge=0.01, le=0.5, default=0.125)
    distance_m: float = Field(ge=0.01, le=1000, default=3.0)
    source: Literal["lamp", "sun"] = "lamp"
    hand_m: float = Field(gt=0, le=100, default=1.0)


# ── the terrella ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/terrella.ts``).


class TerrellaIn(_In):
    """The magnet and the electrons, bounded as the engine's ``Terrella``
    (``terrella.py``): the field at the globe's equator, the electrons' energy
    and the magnet's tilt towards the stream."""

    field_t: float = Field(ge=0.005, le=0.06, default=0.034)
    energy_ev: float = Field(ge=250, le=5000, default=1000.0)
    tilt_deg: float = Field(ge=-60, le=60, default=0.0)


# ── the sparkling grid ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hermann.ts``).


class HermannGridIn(_In):
    """The grid, bounded as the engine's ``Grid`` (``hermann_grid.py``, which
    also keeps a line no wider than a square): a square's side and a line's
    width in degrees of visual angle, how far from where one looks the field
    is read, and the discs and the waves."""

    square_deg: float = Field(ge=0.5, le=4, default=1.5)
    line_deg: float = Field(ge=0.05, le=1, default=0.3)
    eccentricity_deg: float = Field(ge=0, le=20, default=2.0)
    discs: bool = False
    wavy: bool = False


# ── the depth amplifier ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/depth.ts``).


class DepthThingIn(_In):
    """A thing of the scene, bounded as the engine's ``Thing``
    (``depth_amplifier.py``): what it is, how far away, how tall."""

    kind: Literal["post", "tree", "house", "tower", "mountain"]
    distance_m: float = Field(ge=2, le=50_000)
    height_m: float = Field(gt=0, le=2_000)


class DepthIn(_In):
    """The mirrors and the scene, bounded as the engine's ``Device``: the
    viewpoints' distance, the stereoacuity in arcseconds, the scene's things and
    the one the page starts looking at."""

    base_m: float = Field(ge=0.065, le=3, default=3.0)
    acuity_arcsec: float = Field(ge=5, le=300, default=30.0)
    scene: list[DepthThingIn] = Field(min_length=1, max_length=5)
    chosen: Literal["post", "tree", "house", "tower", "mountain"] = "house"


# ── the sundial you stand in ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sundial.ts``).


class SundialIn(_In):
    """The dial and where the page starts, bounded as the engine's ``Dial`` and
    ``Moment`` (``analemmatic_sundial.py``): half the ellipse's width, the
    raised hand's height, the dial's latitude and longitude; the year, the day
    of the year and the Swiss clock's time."""

    half_width_m: float = Field(ge=0.5, le=10, default=2.0)
    hand_m: float = Field(ge=0.3, le=5, default=2.1)
    latitude_deg: float = Field(ge=25, le=80)
    longitude_deg: float = Field(ge=-180, le=180)
    year: int = Field(ge=1996, le=2100, default=2026)
    day: int = Field(ge=1, le=366, default=172)
    clock_h: float = Field(ge=0, le=24, default=12.0)


# ── the echo tube ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/echo.ts``).


class EchoTubeIn(_In):
    """The tube, bounded as the engine's ``Tube`` (``echo_tube.py``): its length
    and diameter, the air's temperature; and how the page starts, the frequency
    its figures are for, the call and where it is made."""

    length_m: float = Field(ge=10, le=100, default=50.0)
    diameter_m: float = Field(ge=0.05, le=0.6, default=0.4)
    air_c: float = Field(ge=-10, le=40, default=20.0)
    hz: float = Field(ge=20, le=4000, default=250.0)
    call: Literal["clap", "shout", "whistle"] = "clap"
    place: Literal["rim", "middle"] = "rim"


# ── the branching ink ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ink.ts``).


class InkFractalIn(_In):
    """The exhibit's run and its cell, bounded as the engine's ``grow`` and
    ``fastest_wavelength_m`` (``ink_fractal.py``): the particles, the sticking
    probability and the seed; the plates' gap and the boundary's speed."""

    particles: int = Field(ge=1, le=5000, default=2000)
    sticking: float = Field(ge=0.05, le=1, default=1.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1981)
    gap_mm: float = Field(ge=0.05, le=2, default=0.508)
    speed_mm_s: float = Field(ge=0.1, le=100, default=2.5)


# ── the floating superconductor ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/superconductor.ts``).


class SuperconductorIn(_In):
    """The page's exhibit, bounded as the engine's ``Setup``
    (``superconductor.py``): the gap at the cooling, m; the disc's mass, kg;
    floating above the magnet or hanging below it; its temperature, K."""

    cooling_gap_m: float = Field(ge=0.002, le=0.02, default=0.01)
    mass_kg: float = Field(ge=0.005, le=0.1, default=0.02)
    side: Literal["above", "below"] = "above"
    temperature_k: float = Field(ge=77, le=100, default=77.0)


# ── the drinking bird ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bird.ts``).


class BirdIn(_In):
    """The room, bounded as the engine's ``Air`` (``drinking_bird.py``): the
    air's temperature, °C, and its relative humidity, %."""

    air_c: float = Field(ge=10, le=35, default=22.5)
    humidity_pct: float = Field(ge=0, le=100, default=50.0)


# ── the coin sorter ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coins.ts``).


class CoinSorterIn(_In):
    """The page's exhibit, bounded as the engine's ``Sorter``
    (``eddy_sorter.py``): how fast the magnet sweeps under the coins, m/s."""

    sweep_m_s: float = Field(ge=5, le=40, default=10.0)


# ── sinking with closed eyes ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sinking.ts``).


class SinkingPlatformIn(_In):
    """The platform, bounded as the engine's ``Platform`` (``vestibular.py``):
    how far it sinks, how fast it starts and brakes, its top speed, and whether
    the visitor's eyes are open."""

    drop_m: float = Field(ge=0.1, le=3.0, default=0.6)
    accel_m_s2: float = Field(ge=0.01, le=2.0, default=0.3)
    top_m_s: float = Field(ge=0.02, le=1.0, default=0.1)
    eyes_open: bool = False


# ── the fire whirl ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tornado.ts``).


class FireWhirlIn(_In):
    """The slats and the fire, bounded as the engine's ``Whirl``
    (``fire_whirl.py``): the slats' angle from the radius, degrees, and the
    fire's heat release, kW, up to the measurements' 1.9 kW."""

    angle_deg: float = Field(ge=0, le=70, default=55.0)
    power_kw: float = Field(ge=0.4, le=1.9, default=1.5)


# ── the wire through the ice ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wire.ts``).

WireMaterial = Literal["copper", "aluminium", "steel", "stainless", "nylon"]


class WireIn(_In):
    """The page's start, bounded as the engine's ``Wire`` (``regelation.py``):
    the two wires' materials, side by side in one block, and what they share,
    their diameter, the mass hanging from each and the block's thickness along
    them."""

    left: WireMaterial = "copper"
    right: WireMaterial = "stainless"
    diameter_m: float = Field(ge=5e-5, le=5e-3, default=0.0005)
    load_kg: float = Field(ge=0.01, le=100, default=5.0)
    width_m: float = Field(ge=0.005, le=1.0, default=0.10)


# ── the bathtub vortex ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/drain.ts``).


class DrainIn(_In):
    """The page's start, bounded as the engine's ``Drain`` (``bathtub.py``):
    the outflow, the water's speed round the axis along the wall, the drain
    across and the water's depth. The engine's own check (no more outflow than
    the drain takes in free fall) stays its own."""

    outflow_l_min: float = Field(ge=0.1, le=200, default=4.0)
    swirl_m_s: float = Field(ge=0, le=1, default=0.05)
    drain_m: float = Field(ge=0.005, le=0.1, default=0.02)
    depth_m: float = Field(ge=0.05, le=2, default=0.5)


# ── feeling a current ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/feel.ts``).


class FeelIn(_In):
    """The page's start, bounded as the engine's ``Touch``
    (``feel_current.py``): the knob's voltage, dry or wet fingertips, and
    alternating or direct current."""

    volts: float = Field(ge=0, le=25, default=0.0)
    skin: Literal["dry", "wet"] = "dry"
    kind: Literal["ac", "dc"] = "ac"


# ── the floating ring magnets ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stack.ts``).


class StackIn(_In):
    """The page's start, bounded as the engine's ``Ring`` and ``Stack``
    (``ring_magnets.py``): the ring's outer diameter, its hole and its
    thickness, m, its remanence, T, and material; how many rings, and the
    hand's push on the top one, N. The hole's bound follows the ring's in the
    engine (four fifths of it, a wall of 1 mm left); here only its widest."""

    outer_m: float = Field(ge=0.003, le=0.06, default=0.032)
    inner_m: float = Field(ge=0, le=0.048, default=0.017)
    thickness_m: float = Field(ge=0.001, le=0.02, default=0.006)
    remanence_t: float = Field(ge=0.1, le=1.5, default=0.385)
    material: Literal["ferrite", "neodymium"] = "ferrite"
    rings: int = Field(ge=2, le=8, default=5)
    push_n: float = Field(ge=0, le=20, default=0.0)


# ── three balls on a string ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/whirl.ts``).


class WhirlIn(_In):
    """The page's start, bounded as the page offers the engine's ``Balls``
    (``whirl.py``): one to three balls, each piece of string 0.5 to 1.2 m, the
    motor's speed in turns a minute. The balls and the crank are the
    engine's own; with these the string keeps a whirl that lasts (its tests)."""

    count: int = Field(ge=1, le=3, default=3)
    link_m: float = Field(ge=0.5, le=1.2, default=0.8)
    rpm: float = Field(ge=0, le=150, default=0.0)


# ── the jumping water arcs ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/arcs.ts``).


class ArcsIn(_In):
    """The page's start, bounded as the engine's ``Jet`` (``water_arcs.py``):
    the head at the nozzle, its angle, its bore and how long the valve stays
    open for a piece; and whether the valve stays open or cuts the jet."""

    head_m: float = Field(ge=0.1, le=5, default=1.0)
    angle_deg: float = Field(ge=5, le=85, default=45.0)
    nozzle_m: float = Field(ge=0.001, le=0.02, default=0.008)
    open_s: float = Field(ge=0.01, le=2, default=0.1)
    valve: Literal["steady", "pieces"] = "pieces"


# ── fire from air ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/piston.ts``).


class PistonIn(_In):
    """The page's start, bounded as the engine's ``Piston`` (``fire_piston.py``):
    the bore and the air column, m; how far the push squeezes the air and how
    long it takes, s; the room's temperature, K; whether the wall cools the air
    or, as an ideal, insulates; and the tinder at the piston's tip."""

    bore_m: float = Field(ge=0.003, le=0.03, default=0.0065)
    length_m: float = Field(ge=0.05, le=0.5, default=0.10)
    ratio: float = Field(ge=1, le=40, default=3.0)
    stroke_s: float = Field(ge=0.001, le=20, default=0.1)
    room_k: float = Field(ge=223.15, le=333.15, default=293.15)
    wall: Literal["cools", "insulates"] = "cools"
    tinder: Literal["cotton", "paper", "charcloth"] = "cotton"


# ── the ballistic pendulum ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ballistic.ts``).


class BallisticIn(_In):
    """The page's start, bounded as the engine's ``Pendulum`` and ``Shot``
    (``ballistic.py``): the box of sand or Robins' pendulum; the box's mass and
    its rods' length; the ball's mass and speed; the face it strikes, soft (it
    stays) or hard (it bounces back), and the hard face's restitution."""

    pendulum: Literal["box", "robins"] = "box"
    mass_kg: float = Field(ge=0.05, le=200, default=1.0)
    length_m: float = Field(ge=0.05, le=5, default=1.0)
    ball_kg: float = Field(ge=1e-4, le=10, default=0.0577)
    speed_m_s: float = Field(ge=0, le=2000, default=15.0)
    face: Literal["soft", "hard"] = "soft"
    restitution: float = Field(ge=0, le=1, default=0.75)


# ── the prisoner's dilemma ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dilemma.ts``).


class DilemmaIn(_In):
    """The page's start, bounded as the engine's (``dilemma.py``): the strategy
    across the table, a move's chance to go wrong, the chance of another round,
    the temptation (Axelrod's reward 3, punishment 1 and sucker's 0 kept, so
    ``3 < T < 6``), the generations followed and the reader's first game's seed."""

    opponent: Literal["allc", "alld", "tft", "gtft", "wsls", "grim", "random"] = "tft"
    mistake: float = Field(ge=0, le=0.5, default=0.0)
    w: float = Field(ge=0, le=0.9999, default=0.99654)
    temptation: float = Field(gt=3, lt=6, default=5.0)
    generations: int = Field(ge=0, le=2000, default=200)
    seed: int = Field(ge=0, le=2**32 - 1, default=1980)


# ── the split picture ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shares.ts``).


class SharesIn(_In):
    """The page's start, bounded as the engine's ``figures`` (``visual_shares.py``):
    the picture, the patterns sheet 1 draws from and the pair's seed; where
    sheet 2 lies, subpixels to the right and down (beside sheet 1 at 44); a
    subpixel's size, mm, and where the reader stands, m."""

    picture: Literal["heart", "key", "star", "eye"] = "heart"
    scheme: Literal["six", "two", "one"] = "six"
    seed: int = Field(ge=0, le=2**32 - 1, default=1994)
    dx: int = Field(ge=-80, le=80, default=44)
    dy: int = Field(ge=-80, le=80, default=0)
    subpixel_mm: float = Field(ge=0.1, le=10, default=2.0)
    distance_m: float = Field(ge=0.1, le=100, default=1.0)


# ── the bucket radio ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bucket.ts``).


class BucketIn(_In):
    """The page's start, bounded as the engine's ``Radio`` (``bucket_radio.py``):
    across the vessel's bottom and how deep it is, m; its lid; the pin's speed,
    m/s, and its tip, m; the tone, Hz; whether a vessel sits on the pin, and
    which of the page's three."""

    bottom_d_m: float = Field(ge=0.001, le=0.6, default=0.24)
    depth_m: float = Field(ge=0, le=0.6, default=0.25)
    lid: bool = False
    speed_m_s: float = Field(ge=1e-5, le=0.1, default=0.002)
    pin_d_m: float = Field(ge=0.001, le=0.01, default=0.003)
    hz: float = Field(ge=20, le=20_000, default=440.0)
    on: bool = False
    vessel: Literal["cup", "jar", "bucket"] = "bucket"


# ── the cube through the cube ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rupert.ts``).


class RupertIn(_In):
    """The page's start, bounded as the engine's ``Passage`` (``rupert.py``):
    the solid, the tunnel's direction through it and the one the copy is seen
    along (azimuth and tilt, degrees), the copy's turn about the tunnel and its
    shift across it, in the solid's units."""

    solid: Literal["cube", "tetrahedron", "octahedron", "dodecahedron", "icosahedron"] = "cube"
    theta_deg: float = Field(ge=-360, le=360, default=45.0)
    phi_deg: float = Field(ge=-360, le=360, default=0.0)
    copy_theta_deg: float = Field(ge=-360, le=360, default=0.0)
    copy_phi_deg: float = Field(ge=-360, le=360, default=0.0)
    turn_deg: float = Field(ge=-360, le=360, default=0.0)
    shift_x: float = Field(ge=-0.5, le=0.5, default=0.0)
    shift_y: float = Field(ge=-0.5, le=0.5, default=0.0)


# ── the bottle organ ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bottles.ts``).


class BottlesIn(_In):
    """The page's start, bounded as the engine's ``Bottle`` (``helmholtz.py``):
    the body across, m, and the air in it, m³; the neck across and long, m; the
    air, °C; which of the page's three bottles, and the tune the eight play."""

    body_d_m: float = Field(ge=0.02, le=0.3, default=0.07)
    volume_m3: float = Field(ge=20e-6, le=10e-3, default=750e-6)
    neck_d_m: float = Field(ge=0.005, le=0.06, default=0.0185)
    neck_l_m: float = Field(ge=0, le=0.3, default=0.09)
    air_c: float = Field(ge=-30, le=60, default=20.0)
    bottle: Literal["wine", "tea", "soda"] = "wine"
    melody: Literal["scale", "twinkle", "joy"] = "scale"


# ── bubbles in thick oil ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bubbles.ts``).


class BubblesIn(_In):
    """The page's start, bounded as the engine's ``Bubbles``
    (``slow_bubbles.py``): the oil's kinematic viscosity, mm²/s; the first
    bubble across and the second, m; how long after the first the second
    leaves the nozzle, s; and whether the bubbles' surface is clean or rigid."""

    viscosity_mm2_s: float = Field(ge=100, le=1_000_000, default=1000.0)
    first_m: float = Field(ge=2e-4, le=0.01, default=0.004)
    second_m: float = Field(ge=2e-4, le=0.01, default=0.006)
    delay_s: float = Field(ge=0, le=600, default=10.0)
    surface: Literal["mobile", "rigid"] = "mobile"


# ── the heat pad with the click ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/heatpack.ts``).


class HeatpackIn(_In):
    """The page's start, bounded as the engine's ``Pad`` (``heat_pack.py``): the
    filling, kg; the liquid's temperature at the click and the air's, °C; and
    the wool felt wrapped round it, mm."""

    mass_kg: float = Field(ge=0.02, le=1.0, default=0.15)
    start_c: float = Field(ge=-15, le=100, default=20.0)
    air_c: float = Field(ge=-15, le=35, default=20.0)
    wrap_mm: float = Field(ge=0, le=20, default=0.0)


# ── the jump in the sink ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/jump.ts``).


class JumpIn(_In):
    """The page's start, bounded as the engine's ``Sink``
    (``hydraulic_jump.py``): the tap's flow, L/min; its bore's radius, m; from
    its mouth down to the bottom, m; the liquid; whether the water outside
    stands as an open edge holds it or as a wall does; and the wall's depth, m."""

    flow_l_min: float = Field(ge=0.5, le=10, default=3.0)
    nozzle_m: float = Field(ge=0.001, le=0.008, default=0.004)
    fall_m: float = Field(ge=0, le=0.5, default=0.2)
    liquid: Literal["water", "soapy", "glycol", "glycerine"] = "water"
    edge: Literal["open", "wall"] = "open"
    depth_m: float = Field(ge=0.0005, le=0.05, default=0.006)


# ── the magnet that turns light ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/faraday.ts``).


class FaradayIn(_In):
    """The page's start, bounded as the engine's ``Setup``
    (``faraday_rotation.py``): the sample in the coil and its length, m; the
    current set, A, and whether it is switched on; the analyser's angle, °; white
    light or one colour, nm; once through the coil, or there and back."""

    sample: Literal["water", "flint", "heavy", "garnet"] = "water"
    length_m: float = Field(ge=0.001, le=0.30, default=0.30)
    current_a: float = Field(ge=-100, le=100, default=10.0)
    on: bool = False
    analyser_deg: float = Field(ge=-360, le=360, default=90.0)
    light: Literal["white", "line"] = "white"
    nm: float = Field(ge=380, le=780, default=589.0)
    passes: Literal[1, 2] = 1


# ── the rings under the lens ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rings.ts``).


class RingsIn(_In):
    """The page's start, bounded as the engine's ``Rings`` (``newton_rings.py``):
    the light and the one colour's wavelength, nm; a lens or a flat on the plate,
    the lens's radius, m, the flat's wedge, µm a centimetre; the gap's filling,
    the plate's glass and its hollow, µm; the side seen from; the view's radius, mm."""

    light: Literal["sodium", "mono", "white"] = "sodium"
    mono_nm: float = Field(ge=380, le=780, default=632.8)
    glass: Literal["lens", "flat"] = "lens"
    radius_m: float = Field(ge=0.1, le=100, default=1.0)
    wedge_um_cm: float = Field(ge=0, le=100, default=2.0)
    gap: Literal["air", "water", "oil"] = "air"
    plate: Literal["crown", "flint"] = "crown"
    hollow_um: float = Field(ge=0, le=10, default=0.0)
    seen: Literal["above", "below"] = "above"
    field_mm: float = Field(ge=0.1, le=50, default=3.0)


# ── one wire, two shapes ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cylinder.ts``).


class CylinderIn(_In):
    """The page's start, bounded as the engine's ``Wire`` (``two_views.py``):
    the outline the front eye sees and the one the back eye sees, their widths,
    m; each eye point's distance from the middle, m; and where the reader looks
    from, degrees round from the front eye and up."""

    front: Literal["square", "circle", "triangle", "star"] = "square"
    back: Literal["square", "circle", "triangle", "star"] = "circle"
    front_m: float = Field(ge=0.05, le=0.40, default=0.30)
    back_m: float = Field(ge=0.05, le=0.40, default=0.30)
    eye_m: float = Field(ge=0.4, le=4.0, default=1.0)
    around_deg: float = Field(ge=-360, le=360, default=0.0)
    up_deg: float = Field(ge=-60, le=60, default=0.0)


# ── throwing through prism goggles ───────────────────────────────────────────
# No route: the page asks the port (``simulate/goggles.ts``).


class GogglesIn(_In):
    """The page's start, bounded as the engine's ``Goggles``
    (``prism_goggles.py``): the prisms' power, prism dioptres; the ring's
    distance, m; whether the goggles are on; and the throws' seed."""

    dioptres: float = Field(ge=0, le=100, default=30.0)
    distance_m: float = Field(ge=0.5, le=10, default=2.0)
    worn: bool = True
    seed: int = Field(ge=0, le=2**32 - 1, default=1965)


# ── when does the spark jump? ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spark.ts``).


class SparkIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``paschen.py``): the
    gas; the gap between the discs, m; the gas's pressure, Pa; the electrons an
    ion frees from the cathode; and the supply's voltage, V."""

    gas: Literal["air", "nitrogen", "argon", "helium", "hydrogen", "co2"] = "air"
    gap_m: float = Field(ge=1e-5, le=1.0, default=0.01)
    pressure_pa: float = Field(ge=0.01, le=1e6, default=101_325.0)
    gamma: float = Field(ge=1e-6, le=1.0, default=0.01)
    supply_v: float = Field(ge=1.0, le=1e7, default=1000.0)


# ── the pendulum pumped by its rope ──────────────────────────────────────────
# No route: the page asks the port (``simulate/pumping.ts``).


class PumpingIn(_In):
    """The page's start, bounded as the engine's ``Rope``
    (``pumped_pendulum.py``): the rope let out, m; the share of it a pull takes
    in; the bob let go, °; friction on or off; where in the swing the
    automatic hand pulls, °; and who pulls, the reader or the automatic hand."""

    length_m: float = Field(ge=0.5, le=25.0, default=2.0)
    pull: float = Field(ge=0, le=0.25, default=0.05)
    start_deg: float = Field(ge=0, le=90, default=10.0)
    friction: bool = True
    timing_deg: float = Field(ge=-90, le=90, default=0.0)
    hand: Literal["own", "auto"] = "own"


# ── the ball in the loop ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/loop.ts``).


class LoopIn(_In):
    """The page's start, bounded as the engine's ``Loop``
    (``loop_the_loop.py``): the loop's radius where the ball runs, m; the ball
    across, m; how far apart two rails touch it, m, naught on a band; the body,
    a solid or hollow ball or a sliding block; and the centre's start above its
    lowest point in the loop, m."""

    loop_m: float = Field(ge=0.05, le=1.0, default=0.15)
    ball_m: float = Field(ge=0.005, le=0.4, default=0.02)
    gap_m: float = Field(ge=0, le=0.36, default=0.0)
    body: Literal["solid", "hollow", "block"] = "solid"
    start_m: float = Field(gt=0, le=2.0, default=0.36)


# ── the racket that turns over ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/racket.ts``).


class RacketIn(_In):
    """The page's start, bounded as the engine's ``Throw``
    (``racket_flip.py``): the body; a box's sides, longest first, m; the axis
    spun about, 1 along the length, 2 along the width, 3 through the face; the
    turns a second; and the angular velocity's angle off the axis, °."""

    shape: Literal["racket", "phone", "book", "box"] = "racket"
    length_m: float = Field(ge=0.01, le=0.5, default=0.20)
    width_m: float = Field(ge=0.01, le=0.5, default=0.10)
    thickness_m: float = Field(ge=0.01, le=0.5, default=0.04)
    axis: Literal[1, 2, 3] = 2
    spin_hz: float = Field(ge=0.1, le=10, default=2.0)
    wobble_deg: float = Field(ge=1e-4, le=30, default=3.0)


# ── the top that stands on its head ──────────────────────────────────────────
# No route: the page asks the port (``simulate/tippe.ts``).


class TippeIn(_In):
    """The page's start, bounded as the engine's ``Top`` (``tippe_top.py``):
    the ball's radius, m, and mass, kg; the centre of mass off the middle as a
    share of the radius; C over M·R² and A over C; the friction coefficient;
    the spin at the start, rad/s, and the axis's tilt then, rad."""

    radius_m: float = Field(ge=0.005, le=0.1, default=0.025)
    mass_kg: float = Field(ge=0.001, le=1, default=0.015)
    offset: float = Field(ge=0.01, le=0.5, default=0.2)
    axial: float = Field(ge=0.1, le=1, default=0.4)
    ratio: float = Field(ge=0.5, le=2, default=1.0)
    friction: float = Field(ge=0.01, le=1, default=0.3)
    spin_rad_s: float = Field(ge=0, le=500, default=100.0)
    tilt_rad: float = Field(ge=0.001, le=1, default=0.1)


# ── two blocks count π ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/blocks.ts``).


class BlocksIn(_In):
    """The page's start, bounded as the engine's ``Blocks`` (``pi_blocks.py``):
    the heavy block's mass over the light one's; its speed towards the wall,
    m/s; and the share of the speed of approach a hit gives back."""

    ratio: float = Field(ge=1, le=1e10, default=100.0)
    speed_m_s: float = Field(ge=0.01, le=10, default=0.5)
    restitution: float = Field(ge=0.5, le=1, default=1.0)


# ── the rope round the bollard ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/capstan.ts``).


class CapstanIn(_In):
    """The page's start, bounded as the engine's ``Bollard`` (``capstan.py``):
    the pair of rope and post the page names (``custom`` for a coefficient set
    by hand); the turns round the post; the static and the sliding coefficient;
    what the boat pulls and what the hand pulls, N; the post's radius, m."""

    pair: Literal["euler", "climbing", "wire", "hmpe", "custom"] = "climbing"
    turns: float = Field(ge=0, le=10, default=1.0)
    mu_static: float = Field(ge=0.01, le=1, default=0.25)
    mu_kinetic: float = Field(gt=0, le=1, default=0.23)
    load_n: float = Field(ge=1e-3, le=1e10, default=20_000.0)
    hand_n: float = Field(ge=1e-3, le=1e10, default=200.0)
    radius_m: float = Field(ge=0.005, le=1, default=0.15)


# ── the plank, flat and on edge ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/girder.ts``).


class GirderIn(_In):
    """The page's start, bounded as the engine's ``Plank`` (``beam_bridge.py``):
    the span, m; the plank's width and thickness, m (the engine also holds the
    thickness to half the width); laid flat, on edge, or its wood as an I-beam
    or a tube; spruce, oak or steel; the load, kg, and where it stands, the
    share of the span from the left support; whether its own weight bends it."""

    span_m: float = Field(ge=0.2, le=20, default=3.0)
    width_m: float = Field(ge=0.01, le=1, default=0.2)
    thickness_m: float = Field(ge=0.001, le=0.5, default=0.03)
    section: Literal["flat", "edge", "ibeam", "tube"] = "flat"
    material: Literal["spruce", "oak", "steel"] = "spruce"
    load_kg: float = Field(ge=0, le=10_000, default=30.0)
    at: float = Field(ge=0, le=1, default=0.5)
    own_weight: bool = True


# ── two losing games that win ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/parrondo.ts``).


class ParrondoIn(_In):
    """The page's start, bounded as the engine's ``Games`` and ``crowd``
    (``parrondo.py``): what each coin is made worse by, ε; the pattern of games;
    the rounds played; the players of the crowd and its seed."""

    epsilon: float = Field(ge=0, le=0.1, default=0.005)
    pattern: Literal["A", "B", "AB", "AABB", "AAABB", "ABB", "ABABB", "random"] = "AABB"
    rounds: int = Field(ge=0, le=1000, default=100)
    players: int = Field(ge=1, le=10_000, default=1000)
    seed: int = Field(ge=0, le=2**32 - 1, default=1999)


# ── thrown or made up? ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/runs.ts``); the reader's own row
# never leaves the page.


class RunsIn(_In):
    """The page's start, bounded as the engine's (``coin_runs.py``) and the
    page's range of lengths: the tosses in each row, and the seed of the row
    the page throws."""

    tosses: int = Field(ge=4, le=200, default=100)
    seed: int = Field(ge=0, le=2**32 - 1, default=1990)


# ── the strip of two metals ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bimetal.ts``).

BimetalMetal = Literal["brass", "steel", "copper", "aluminium", "invar"]


class BimetalIn(_In):
    """The page's start, bounded as the engine's ``Strip`` (``bimetal.py``): the
    metal of the upper and of the lower layer and their thicknesses, m; the
    length from the clamp to the tip, m; the temperature, °C; how far above the
    tip the contact stands, m (the engine also holds it to the strip's length)."""

    top: BimetalMetal = "steel"
    bottom: BimetalMetal = "brass"
    top_m: float = Field(ge=1e-5, le=0.01, default=0.0005)
    bottom_m: float = Field(ge=1e-5, le=0.01, default=0.0005)
    length_m: float = Field(ge=0.001, le=2, default=0.1)
    temp_c: float = Field(ge=-100, le=400, default=20.0)
    gap_m: float = Field(gt=0, le=2, default=0.003)


# ── the bell under the glass ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vacuum.ts``).


class VacuumIn(_In):
    """The page's start, bounded as the engine's ``BellJar`` (``bell_vacuum.py``):
    the air left in the jar, Pa; and whether the bell stands on a stick against
    the glass or on a soft pad."""

    pressure_pa: float = Field(ge=1e-3, le=101_325, default=101_325.0)
    mount: Literal["stick", "foam"] = "foam"


# ── floating in sound ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/acoustic.ts``).


class AcousticIn(_In):
    """The page's start, bounded as the engine's ``Levitator``
    (``acoustic_levitation.py``): the tone both arrays send, Hz; the level at the
    wave's loud places, dB re 20 µPa; the bead across, m; what it is made of;
    and the air's temperature, °C."""

    frequency_hz: float = Field(ge=15_000, le=200_000, default=40_000.0)
    level_db: float = Field(ge=60, le=190, default=150.0)
    diameter_m: float = Field(ge=1e-4, le=0.02, default=0.001)
    material: Literal["eps", "water", "sugar", "silica", "iridium"] = "eps"
    temp_c: float = Field(ge=-40, le=60, default=20.0)


# ── the corner reflector ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/catseye.ts``).


class CatseyeIn(_In):
    """The page's start, bounded as the engine's ``Corner``
    (``corner_reflector.py``): which corner (the exhibit's mirrors, a bicycle's
    prism, the Moon's); the lamp's tilt off the axis and its turn about it, °;
    each angle between the mirrors' error, arc minutes; the lamp's distance, m,
    and the driver's eye above it, m."""

    kind: Literal["mirrors", "prism", "moon"] = "mirrors"
    tilt_deg: float = Field(ge=0, le=89, default=20.0)
    turn_deg: float = Field(ge=-360, le=360, default=0.0)
    error_arcmin: float = Field(ge=0, le=60, default=0.0)
    distance_m: float = Field(ge=1, le=1000, default=50.0)
    eye_m: float = Field(ge=0, le=5, default=0.85)


# ── the echo that chirps ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stairs.ts``).


class StairsIn(_In):
    """The page's start, bounded as the engine's ``Stairs``
    (``staircase_echo.py``): a step's tread and riser, m; how many steps; the
    clapper's distance from the foot and the ear's height, m. The engine also
    asks that the foot be the nearest step, ``x·T ≥ y·H``."""

    tread_m: float = Field(ge=0.1, le=1, default=0.262)
    riser_m: float = Field(ge=0.05, le=0.5, default=0.264)
    steps: int = Field(ge=2, le=200, default=92)
    distance_m: float = Field(ge=0.5, le=100, default=10.0)
    ear_m: float = Field(ge=0, le=3, default=1.8)


# ── the one comes first most often ───────────────────────────────────────────
# No route: the page asks the port (``simulate/benford.ts``).


class BenfordIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``benford.py``) and
    the page's ranges: the list; the digit's place, first or second; the
    change of unit, a factor; Benford's group (A to T, or his table's mean
    row); the powers of two; the street's houses; the stick's breaks and the
    sticks' seed."""

    data: Literal["countries", "constants", "benford", "powers", "houses", "stick"] = "countries"
    position: int = Field(ge=1, le=2, default=1)
    factor: float = Field(ge=1, le=10, default=1.0)
    group: Literal[
        "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "mean"
    ] = "mean"
    powers: int = Field(ge=1, le=1000, default=96)
    houses: int = Field(ge=1, le=2000, default=200)
    breaks: int = Field(ge=1, le=10, default=1)
    seed: int = Field(ge=0, le=2**32 - 1, default=1881)


# ── when to take it ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/secretary.ts``).


class SecretaryIn(_In):
    """The page's start, bounded as the engine's ``Rule`` (``secretary.py``):
    the applicants; those only looked at, and those before a second best so far
    is taken too (the engine holds both to the applicants); what counts as a
    win, the best or one of the best two; the first round's seed."""

    applicants: int = Field(ge=1, le=10_000, default=100)
    look: int = Field(ge=0, le=9_999, default=10)
    look_two: int = Field(ge=0, le=10_000, default=100)
    goal: Literal["best", "two"] = "best"
    seed: int = Field(ge=0, le=2**32 - 1, default=1960)


# ── the crystal that sees double ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/spar.ts``).


class SparIn(_In):
    """The page's start, bounded as the engine's ``Crystal``
    (``birefringence.py``): how thick, mm; the principal section's turn on the
    page, °; a cleavage rhomb or a plate cut with its axis at an angle from its
    normal, °; the light's wavelength, nm; what lies on it (nothing, a
    polarising filter, a second crystal) and the filter's and the second
    crystal's turns, °."""

    thickness_mm: float = Field(ge=0.5, le=100, default=30.0)
    turn_deg: float = Field(ge=-360, le=360, default=0.0)
    cut: Literal["rhomb", "plate"] = "rhomb"
    plate_axis_deg: float = Field(ge=0, le=90, default=45.0)
    wavelength_nm: float = Field(ge=380, le=780, default=589.3)
    above: Literal["none", "filter", "crystal"] = "none"
    filter_deg: float = Field(ge=-360, le=360, default=0.0)
    second_turn_deg: float = Field(ge=-360, le=360, default=0.0)


# ── the wheel turned by heat ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/curie.ts``).


class CurieIn(_In):
    """The page's start, bounded as the engine's ``Wheel`` (``curie_wheel.py``):
    the rim's metal; the flame's or the water's temperature, °C; the magnet's
    field at the rim, T; and the room, °C."""

    material: Literal["nickel", "gadolinium"] = "gadolinium"
    heat_c: float = Field(ge=-20, le=900, default=40.0)
    field_t: float = Field(ge=0.01, le=1.0, default=0.22)
    room_c: float = Field(ge=-20, le=40, default=20.0)


# ── the clock's escapement ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/escapement.ts``).


class EscapementIn(_In):
    """The page's start, bounded as the engine's ``Clock`` (``escapement.py``):
    the driving weight, kg; the deadbeat or the anchor; where along the swing
    the deadbeat pushes, ° (< 0 before the middle); the pendulum's quality
    factor; and whether the weight hangs on its cord."""

    weight_kg: float = Field(ge=0.5, le=20, default=12 * 0.45359237)
    kind: Literal["deadbeat", "anchor"] = "deadbeat"
    place_deg: float = Field(ge=-2, le=2, default=0.0)
    q: float = Field(ge=300, le=110_000, default=10_000.0)
    hooked: bool = True


# ── the stone on a film of water ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/stone.ts``).


class StoneIn(_In):
    """The page's start, bounded as the engine's ``Stone``
    (``water_film_stone.py``): the column's mass, kg; its foot's radius, m; the
    pocket's radius as a share of it; the pump's flow, L/min (naught: off); and
    the hand's push at the rim, N."""

    mass_kg: float = Field(ge=500, le=30_000, default=8000.0)
    radius_m: float = Field(ge=0.2, le=1.5, default=0.5)
    pocket: float = Field(ge=0.1, le=0.9, default=0.53)
    flow_l_min: float = Field(ge=0, le=120, default=20.0)
    force_n: float = Field(ge=0, le=1000, default=100.0)


# ── the pump without a motor ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ram.ts``).


class RamIn(_In):
    """The page's start, bounded as the engine's ``Ram`` (``hydraulic_ram.py``):
    the source's surface and the tank's above the waste valve, m; the drive
    pipe's length and inner diameter, m; the speed at which the waste valve
    shuts, m/s. The engine also asks for the tank half a metre above the source."""

    supply_m: float = Field(ge=0.2, le=10, default=3.0)
    delivery_m: float = Field(ge=1, le=500, default=35.0)
    length_m: float = Field(ge=1, le=100, default=11.9)
    diameter_m: float = Field(ge=0.01, le=0.2, default=0.038)
    closing_m_s: float = Field(ge=0.1, le=4, default=1.2)


# ── music through the bone ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bone.ts``).


class BoneIn(_In):
    """The page's start, bounded as the engine's ``Rod``
    (``bone_conduction.py``): the tone, Hz; how far the rod's end moves either
    way, nm; the rod across, mm; the ear's distance, m; and the way to the ear
    (the air, the teeth, the teeth with the ears plugged)."""

    frequency_hz: float = Field(ge=250, le=4000, default=500.0)
    amplitude_nm: float = Field(ge=0.001, le=10_000, default=100.0)
    diameter_mm: float = Field(ge=2, le=12, default=8.0)
    distance_m: float = Field(ge=0.05, le=1.0, default=0.3)
    path: Literal["air", "teeth", "plugged"] = "air"


# ── the table that stops wobbling ────────────────────────────────────────────
# No route: the page asks the port (``simulate/table.ts``).


class TableIn(_In):
    """The page's start, bounded as the engine's ``Ground`` and ``Table``
    (``wobbly_table.py``): the ground's kind, nowhere steeper than (°, at most
    arctan 1/√2), the terrace's seed, the hump's middle beside the table's, m;
    the top's short side, short over long, the legs, m."""

    kind: Literal["terrace", "hump", "slope", "tiles"] = "terrace"
    steepness_deg: float = Field(ge=0, le=35.2643896827547, default=5.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=4)
    offset_m: float = Field(ge=0, le=0.6, default=0.3)
    side_m: float = Field(ge=0.3, le=1.2, default=0.7)
    ratio: float = Field(ge=0.5, le=1, default=1.0)
    leg_m: float = Field(ge=0.3, le=1.2, default=0.72)


# ── sticks standing in the air ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/tensegrity.ts``).


class TensegrityIn(_In):
    """The page's start, bounded as the engine's ``Prism`` (``tensegrity.py``):
    the sticks' length and the end strings', m; how much shorter than they just
    fit the side strings are tied, m (less than naught: longer). The engine
    also asks for sticks at least 1.4 times the end strings."""

    strut_m: float = Field(ge=0.1, le=0.4, default=7 * 0.0254)
    end_m: float = Field(ge=0.04, le=0.15, default=3 * 0.0254)
    tighten_m: float = Field(ge=-0.01, le=0.005, default=0.001)


# ── the grease spot between two lamps ────────────────────────────────────────
# No route: the page asks the port (``simulate/photometer.ts``).


class PhotometerIn(_In):
    """The page's start, bounded as the engine's ``Bench``
    (``grease_photometer.py``): the lamps at the two ends; the bench from lamp
    to lamp and the paper's distance from the left one, m; the share of the
    time the disc before the left lamp is open; the share of the paper's
    scattering the grease leaves in the spot; the eye's Weber threshold. The
    engine also asks for the paper a centimetre from either lamp."""

    left: Literal["candle", "hefner", "bulb25", "bulb40", "bulb60"] = "bulb25"
    right: Literal["candle", "hefner", "bulb25", "bulb40", "bulb60"] = "bulb25"
    length_m: float = Field(ge=0.5, le=5, default=1.2)
    position_m: float = Field(ge=0.01, le=4.99, default=0.4)
    open_share: float = Field(ge=0.01, le=1, default=1.0)
    grease: float = Field(ge=0.01, le=1, default=0.2)
    threshold: float = Field(ge=0.001, le=0.2, default=0.01)


# ── the simplest motor ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/homopolar.ts``).


class HomopolarIn(_In):
    """The page's start, bounded as the engine's ``Motor``
    (``homopolar_motor.py``): the magnet's diameter and thickness, m; the wall
    of a copper ring round it, m (naught: none); how hard each leg of the wire
    presses on it, N; and the cell's internal resistance, Ω."""

    diameter_m: float = Field(ge=0.005, le=0.03, default=0.015)
    thickness_m: float = Field(ge=0.001, le=0.04, default=0.006)
    ring_m: float = Field(ge=0, le=0.01, default=0.0)
    press_n: float = Field(ge=0, le=0.05, default=0.005)
    cell_ohm: float = Field(ge=0.05, le=5, default=0.15)


# ── the bungee jump ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bungee.ts``).


class BungeeIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``bungee.py``): the
    jumper, kg; the rope's unstretched length, m; the cords twisted into it;
    whether its own mass is counted; the bridge over the water, m."""

    jumper_kg: float = Field(ge=20, le=200, default=75.0)
    rope_m: float = Field(ge=2, le=100, default=20.0)
    cords: int = Field(ge=1, le=12, default=4)
    rope_mass: bool = True
    height_m: float = Field(ge=5, le=500, default=50.0)


# ── the chain falling on a scale ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/scale.ts``).


class ScaleIn(_In):
    """The page's start, bounded as the engine's ``Chain`` (``chain_scale.py``):
    its length, m, and mass, kg; and which chain, the ideal one or Hamm and
    Géminard's ball chain (``CHAINS``: its ``γ`` and its link)."""

    length_m: float = Field(ge=0.1, le=5, default=1.0)
    mass_kg: float = Field(ge=0.001, le=10, default=0.1)
    chain: Literal["ideal", "ball"] = "ideal"


# ── the pendulum with a free disc ────────────────────────────────────────────
# No route: the page asks the port (``simulate/clutch.ts``).


class ClutchIn(_In):
    """The page's start, bounded as the engine's ``Rig``
    (``clutch_pendulum.py``): the rod's length, m, and mass, kg; the disc's
    mass, kg, radius and its centre below the pivot, m; a solid disc or a
    ring; the start, °; how the two pendulums' clutches stand, the left and
    the right; and when a thrown clutch acts."""

    rod_m: float = Field(ge=0.1, le=5.0, default=1.0)
    rod_kg: float = Field(ge=0, le=100, default=0.5)
    disc_kg: float = Field(ge=0.01, le=100, default=3.0)
    radius_m: float = Field(ge=0.01, le=1.0, default=0.35)
    at_m: float = Field(ge=0, le=5.0, default=0.5)
    shape: Literal["disc", "ring"] = "disc"
    start_deg: float = Field(ge=0, le=90, default=20.0)
    left: Literal["free", "clamped"] = "free"
    right: Literal["free", "clamped"] = "clamped"
    wait: Literal["now", "bottom", "turn"] = "now"


# ── the cat that turns as it falls ───────────────────────────────────────────
# No route: the page asks the port (``simulate/cat.ts``).


class CatIn(_In):
    """The page's start, bounded as the engine's ``Fall`` (``falling_cat.py``):
    the body; each half's length over its thickness; the bend at the waist, °;
    how long the bend takes to go once round the body, s; the drop, m."""

    body: Literal["cat", "astronaut"] = "cat"
    slender: float = Field(ge=0.25, le=10, default=2.0)
    bend_deg: float = Field(ge=0, le=170, default=60.0)
    round_s: float = Field(ge=0.05, le=10, default=0.3)
    drop_m: float = Field(ge=0.05, le=10, default=0.508)


# ── the ring the water holds ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tension.ts``).

#: The NBS ring: 6.014 cm round (2π written out, as ``math.pi`` doubled).
_NBS_RADIUS_M = 0.06014 / 6.283185307179586


class TensionIn(_In):
    """The page's start, bounded as the engine's ``Ring`` (``du_nouy_ring.py``):
    from the axis to the wire's middle, m; the wire's own radius, m; and the
    liquid. The start is the NBS ring of 1949 in water."""

    radius_m: float = Field(ge=0.004, le=0.05, default=_NBS_RADIUS_M)
    wire_m: float = Field(ge=0.00005, le=0.0005, default=_NBS_RADIUS_M / 53.5)
    liquid: Literal["water", "soap", "ethanol", "glycerol"] = "water"


# ── the glass that vanishes in oil ───────────────────────────────────────────
# No route: the page asks the port (``simulate/cloak.ts``).


class CloakIn(_In):
    """The page's start, bounded as the engine's ``Tank`` (``index_matching.py``):
    the liquid's index at sodium's D line; the light's wavelength, nm, and
    whether it is white (its figures at the D line) or one colour; the rods'
    radius and the striped wall's distance behind their axis, mm; the eye's
    distance, m, and the smallest angle it resolves, minutes of arc. The engine
    also asks for the wall at least two radii behind the axis."""

    liquid_n: float = Field(ge=1.0, le=1.8, default=1.333)
    wavelength_nm: float = Field(ge=380, le=780, default=589.30)
    light: Literal["white", "one"] = "white"
    radius_mm: float = Field(ge=0.5, le=50, default=5.0)
    wall_mm: float = Field(ge=1, le=1000, default=50.0)
    eye_m: float = Field(ge=0.1, le=10, default=0.5)
    acuity_arcmin: float = Field(ge=0.05, le=10, default=1.0)


# ── the rubber band that warms up ────────────────────────────────────────────
# No route: the page asks the port (``simulate/rubber.ts``).


class RubberIn(_In):
    """The page's start, bounded as the engine's ``Band`` (``rubber_band.py``):
    how far the hands stretch the band, times its rest length; the room's
    temperature and the lamp's, °C; and the weight hung on the second band, kg."""

    stretch: float = Field(ge=1, le=7, default=3.0)
    room_c: float = Field(ge=0, le=100, default=20.0)
    weight_kg: float = Field(ge=0.01, le=2, default=0.6)
    lamp_c: float = Field(ge=0, le=100, default=60.0)


# ── the lynx and the hare ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/predator.ts``).


class PredatorIn(_In):
    """The page's start, bounded as the engine's ``Woods``
    (``predator_prey.py``): the hares' growth and the lynxes' deaths a year,
    α and γ; the share of the hares a thousand lynxes catch a year, β, and the
    lynxes' growth a year per thousand hares, δ; the hares and the lynxes at
    the start, thousands; whether food limits the hares, and how many it feeds,
    thousands."""

    alpha: float = Field(ge=0.2, le=1.5, default=0.5486)
    beta: float = Field(ge=0.01, le=0.06, default=0.0283)
    gamma: float = Field(ge=0.2, le=1.5, default=0.8375)
    delta: float = Field(ge=0.01, le=0.06, default=0.0264)
    hares: float = Field(ge=1, le=100, default=30.0)
    lynxes: float = Field(ge=1, le=100, default=4.0)
    limited: bool = False
    capacity: float = Field(ge=20, le=500, default=100.0)


# ── the flu in the boarding school ───────────────────────────────────────────
# No route: the page asks the port (``simulate/epidemic.ts``).


class EpidemicIn(_In):
    """The page's start, bounded as the engine's ``Outbreak``
    (``epidemic_sir.py``): R₀, the days a boy is infectious, and the share of
    the other boys vaccinated; the school's least-squares fit, none vaccinated."""

    r0: float = Field(ge=0.1, le=20, default=3.77)
    days_ill: float = Field(ge=0.5, le=30, default=2.26)
    vaccinated: float = Field(ge=0, le=1, default=0.0)


# ── the compost heap ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/compost.ts``).


class CompostIn(_In):
    """The page's start, bounded as the engine's ``Heap`` (``compost_heap.py``):
    the heap's volume, m³; the air's temperature, °C; and the share of its dry
    matter the microbes can eat."""

    volume_m3: float = Field(ge=0.1, le=8, default=1.0)
    air_c: float = Field(ge=-10, le=35, default=15.0)
    food: float = Field(ge=0.1, le=0.8, default=0.5)


# ── the pulse in the artery ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/heart.ts``).


class HeartIn(_In):
    """The page's start, bounded as the engine's ``Heart`` (``windkessel.py``):
    beats a minute; mL a stroke; the elastic arteries' compliance, mL/mmHg; the
    whole resistance, mmHg·s/mL; and whether the Windkessel has three elements."""

    rate: float = Field(ge=40, le=150, default=75.0)
    stroke: float = Field(ge=10, le=150, default=70.0)
    compliance: float = Field(ge=0.1, le=5, default=1.1)
    resistance: float = Field(ge=0.3, le=3, default=1.08)
    three: bool = False


# ── the spark in the nerve ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/nerve.ts``).


class NerveIn(_In):
    """The page's start, bounded as the engine's ``Fibre`` and ``Stimulus``
    (``nerve_impulse.py``): the whole fibre's diameter, µm (with myelin at most
    30); whether it has myelin; the stimulus, mV; a second one this many ms
    later, or none."""

    diameter_um: float = Field(ge=0.1, le=1000, default=10.0)
    myelin: bool = True
    strength_mv: float = Field(ge=0, le=100, default=40.0)
    second_ms: float | None = Field(default=None, ge=0.2, le=20)


# ── the ants on two bridges ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ants.ts``).


class AntsIn(_In):
    """The page's start, bounded as the engine's ``Bridge`` (``ant_bridge.py``):
    the long branch, cm, in half centimetres (the short one is 12.5); the ants
    leaving the nest a minute; the choice's exponent ``n``; the short branch put
    in late or not; the run's seed."""

    long_cm: float = Field(ge=12.5, le=50, multiple_of=0.5, default=25.0)
    ants_per_min: float = Field(ge=1, le=600, default=60.0)
    exponent: int = Field(ge=1, le=4, default=2)
    late: bool = False
    seed: int = Field(ge=0, le=4294967295, default=1989)


# ── why the elephant has thick legs ──────────────────────────────────────────
# No route: the page asks the port (``simulate/scaling.ts``).


class ScalingIn(_In):
    """The page's start, bounded as the engine's ``Animal`` (``body_scaling.py``):
    the animal's mass, kg, from Kleiber's mouse up; how it is built; the mouse's
    safety factor running."""

    mass_kg: float = Field(ge=0.021, le=10_000, default=3672.0)
    build: Literal["mouse", "needed", "bones", "upright"] = "mouse"
    safety: float = Field(ge=1, le=10, default=3.0)


# ── how the zebra gets its stripes ───────────────────────────────────────────
# No route: the page asks the port (``simulate/zebra.ts``).


class ZebraIn(_In):
    """The page's start, bounded as the engine's ``Coat`` (``turing_patterns.py``):
    the activator's and the inhibitor's rate from cell to cell, a time unit; the
    inhibitor's supply B; the noise's seed; the cells of Turing's ring."""

    d_u: float = Field(ge=0.05, le=1, default=0.25)
    d_v: float = Field(ge=0.05, le=10, default=5.0)
    supply_b: float = Field(ge=0.9, le=2, default=1.55)
    seed: int = Field(ge=0, le=4294967295, default=1952)
    ring_cells: int = Field(ge=8, le=120, default=20)


# ── why the earth does not freeze ────────────────────────────────────────────
# No route: the page asks the port (``simulate/greenhouse.ts``).


class GreenhouseIn(_In):
    """The page's start, bounded as the engine's ``Planet`` (``greenhouse.py``):
    the sun's irradiance, W/m²; the albedo; the share of the ground's infrared
    the air absorbs at 278 ppm; the CO₂, ppm; whether the water vapour doubles
    the CO₂'s step."""

    solar_w_m2: float = Field(ge=500, le=3000, default=1361.0)
    albedo: float = Field(ge=0, le=0.9, default=0.3)
    absorbed: float = Field(ge=0, le=1, default=0.78)
    co2_ppm: float = Field(ge=100, le=2000, default=278.0)
    vapour: bool = False


# ── ebb and flow ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tides.ts``).


class TidesIn(_In):
    """The page's start, bounded as the engine's ``Sky`` (``tides.py``): the
    moon's angle east of the sun at the clock's start, degrees; the moon's and
    the sun's distance, km, from their nearest to their farthest; who pulls."""

    phase_deg: float = Field(ge=0, le=360, default=60.0)
    moon_km: float = Field(ge=356_352.93, le=406_719.97, default=384_399.0)
    sun_km: float = Field(ge=147_100_000, le=152_100_000, default=149_597_870.7)
    bodies: Literal["both", "moon", "sun"] = "both"


# ── the phases of the moon ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/phases.ts``).


class PhasesIn(_In):
    """The page's start, bounded as the engine's ``Orbit`` (``moon_phases.py``):
    the tilt of the moon's path, degrees; the moon's age at the clock's start,
    days, up to a synodic month; the sun past the ascending node, degrees."""

    tilt_deg: float = Field(ge=0, le=15, default=5.145)
    age_d: float = Field(ge=0, le=29.530588861, default=3.0)
    node_deg: float = Field(ge=0, le=360, default=140.0)


# ── why winter is cold ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seasons.ts``).


class SeasonsIn(_In):
    """The page's start, bounded as the engine's ``Place`` (``seasons.py``):
    the latitude, north positive, degrees; the day of 2026, 1 for 1 January;
    the axis's tilt, degrees."""

    latitude_deg: float = Field(ge=-90, le=90, default=47.49888888888889)
    day: float = Field(ge=1, le=365, default=3.0)
    tilt_deg: float = Field(ge=0, le=45, default=23.44)


# ── where did the earth shake? ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/quake.ts``).


class QuakeIn(_In):
    """The page's start, bounded as the engine's ``Quake`` (``earthquake.py``):
    the epicentre, km east and north of the map's middle; its depth, km; the
    local magnitude; the crust's P and S wave speeds, km/s (the S wave at most
    0.8 of the P wave's, which the engine checks); the lags read to this many
    seconds, naught exactly."""

    east_km: float = Field(ge=-175, le=175, default=0.0)
    north_km: float = Field(ge=-115, le=115, default=0.0)
    depth_km: float = Field(ge=0, le=50, default=8.0)
    magnitude: float = Field(ge=-1, le=7, default=4.0)
    vp_km_s: float = Field(ge=4, le=8, default=5.8)
    vs_km_s: float = Field(ge=2, le=5, default=3.36)
    reading_s: float = Field(ge=0, le=2, default=0.0)


# ── who sorts faster? ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sorting.ts``).


class SortingIn(_In):
    """The page's start, bounded as the engine's ``Deck`` (``sorting.py``): the
    cards, sorted, reversed or shuffled from the seed; for "many cards" their
    number and the comparisons a second."""

    cards: int = Field(ge=1, le=200, default=20)
    order: Literal["shuffled", "sorted", "reversed"] = "shuffled"
    seed: int = Field(ge=0, le=2**32 - 1, default=1945)
    many: int = Field(ge=1, le=1_000_000_000, default=1_000_000)
    speed: float = Field(ge=0.1, le=1e10, default=1e8)


# ── why it is colder on the mountain ─────────────────────────────────────────
# No route: the page asks the port (``simulate/mountain.ts``).


class MountainIn(_In):
    """The page's start, bounded as the engine's ``Climb`` (``lapse_rate.py``):
    the valley and the crest, m above the sea (the crest at least 100 m above
    the valley, which the engine checks); the valley air's temperature, °C,
    and relative humidity, %."""

    valley_m: float = Field(ge=0, le=2000, default=556.0)
    crest_m: float = Field(ge=100, le=5000, default=2502.0)
    temp_c: float = Field(ge=-20, le=40, default=9.8)
    humidity_pct: float = Field(ge=5, le=100, default=76.0)


# ── the tower of Hanoi ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hanoi.ts``).


class HanoiIn(_In):
    """The page's start, bounded as the engine's ``Tower`` (``tower_hanoi.py``):
    the discs played, and the discs counted."""

    discs: int = Field(ge=1, le=10, default=5)
    count: int = Field(ge=1, le=64, default=64)


# ── the Game of Life ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/conway.ts``).


class ConwayIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``game_of_life.py``):
    the pattern, on the open plane or the torus, and the soup's seed and the
    share of its cells alive."""

    pattern: Literal["glider", "pulsar", "rpentomino", "pi", "diehard", "gun", "soup", "empty"] = "rpentomino"
    torus: bool = False
    seed: int = Field(ge=0, le=2**32 - 1, default=1970)
    density: float = Field(ge=0, le=1, default=0.3)


# ── all the lights on ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lights.ts``).


class LightsIn(_In):
    """The page's start, bounded as the engine's ``Board`` (``lights_out.py``):
    a ring of 3 to 30 lamps or a grid of 2 × 2 to 9 × 9 (the engine checks
    which), the goal, all on or all off, and the seed of the first start."""

    shape: Literal["ring", "grid"] = "ring"
    size: int = Field(ge=2, le=30, default=7)
    goal: Literal["on", "off"] = "on"
    seed: int = Field(ge=0, le=2**32 - 1, default=5)


# ── an error that gives itself away ──────────────────────────────────────────
# No route: the page asks the port (``simulate/hamming.ts``).


class HammingIn(_In):
    """The page's start, bounded as the engine's ``Line`` (``hamming_code.py``):
    the message, Hamming's symbol 0 to 15; whether the eighth bit goes along;
    the chance the line flips a bit; and the seed of its noise."""

    message: int = Field(ge=0, le=15, default=11)
    extra: bool = False
    noise: float = Field(ge=0, le=0.5, default=0.02)
    seed: int = Field(ge=0, le=2**32 - 1, default=1948)


# ── how much is in a message ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/entropy.ts``), so no text leaves the browser.


class EntropyIn(_In):
    """The page's start, bounded as the engine's ``Choice`` (``entropy.py``):
    a text (each language's own, the page's) or one of the tables; the bent
    coin's chance of heads; and the tosses that share a word."""

    source: Literal["text", "german", "english", "shannon", "huffman", "coin", "die"] = "text"
    share: float = Field(ge=0.5, le=0.99, default=0.9)
    block: int = Field(ge=1, le=8, default=3)


# ── a secret agreed in public ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/keys.ts``).


class KeysIn(_In):
    """The page's start, bounded as the engine's ``Exchange`` (``key_exchange.py``):
    the public prime and base, the two secrets and that of somebody in the
    middle; the contest's prime in binary digits and the seed of its secrets."""

    p: int = Field(ge=5, le=101, default=23)
    g: int = Field(ge=2, le=100, default=5)
    a: int = Field(ge=1, le=100, default=6)
    b: int = Field(ge=1, le=100, default=15)
    m: int = Field(ge=1, le=100, default=9)
    bits: int = Field(ge=5, le=256, default=16)
    seed: int = Field(ge=0, le=2**32 - 1, default=1976)


# ── how big is the earth? ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eratosthenes.ts``).


class EratosthenesIn(_In):
    """The page's start, bounded as the engine's ``Trial`` (``eratosthenes.py``):
    the two sticks' latitudes and how far the northern stands east, the third
    stick, the latitude under the noon sun, the reading in mm, how the ground is
    measured and the stadion in m (the sticks a degree apart, which the engine
    checks)."""

    south_deg: float = Field(ge=-65, le=65, default=24.0889)
    north_deg: float = Field(ge=-65, le=65, default=31.1975)
    east_deg: float = Field(ge=-60, le=60, default=-3.0)
    third_deg: float = Field(ge=-65, le=65, default=59.9375)
    sun_deg: float = Field(ge=-24, le=24, default=23.73)
    error_mm: float = Field(ge=0, le=50, default=5.0)
    measure: Literal["north", "direct", "stadia"] = "north"
    stadion_m: float = Field(ge=150, le=210, default=185.0)


# ── growth that levels off ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/yeast.ts``).


class YeastIn(_In):
    """The page's start, bounded as the engine's ``Flask`` (``logistic_growth.py``):
    how fast a little yeast grows, a share of itself an hour, the most the flask
    holds, the yeast sown, the harvest an hour and the hour it begins."""

    r_per_h: float = Field(ge=0.01, le=3, default=0.5355)
    capacity: float = Field(ge=10, le=10_000, default=665.0)
    start: float = Field(ge=0.01, le=10_000, default=9.925908374101178)
    harvest_per_h: float = Field(ge=0, le=10_000, default=0.0)
    harvest_from_h: float = Field(ge=0, le=1_000, default=18.0)


# ── when an eye sees sharply ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eye.ts``).


class EyeIn(_In):
    """The page's start, bounded as the engine's ``Eye`` (``eye_accommodation.py``):
    how much longer the eyeball is than fits, its age, the glass before it, how far
    the book is held, the pupil and what the eye looks at."""

    extra_mm: float = Field(ge=-2, le=4, default=1.5)
    age: float = Field(ge=10, le=80, default=30.0)
    glass_d: float = Field(ge=-12, le=12, default=0.0)
    book_m: float = Field(ge=0.07, le=2, default=0.25)
    pupil_mm: float = Field(ge=1, le=8, default=4.0)
    looks_at: Literal["book", "mountain"] = "book"


# ── why one gets tired ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sleep.ts``).


class SleepIn(_In):
    """The page's start, bounded as the engine's ``Sleeper`` (``sleep_two_process.py``):
    how slowly the sleep pressure climbs and falls, how far the inner clock moves the
    thresholds, and what disturbs the week."""

    rise_h: float = Field(ge=10, le=40, default=18.18)
    fall_h: float = Field(ge=2, le=10, default=4.2)
    swing: float = Field(ge=0, le=0.25, default=0.12)
    what: Literal["usual", "awake", "nap", "shift", "flight"] = "awake"
    awake_h: float = Field(ge=0, le=90, default=40.0)
    nap_at: float = Field(ge=8, le=21, default=15.0)
    nap_h: float = Field(ge=0.1, le=3, default=1.0)
    nights: float = Field(ge=1, le=5, default=4.0)
    zones: float = Field(ge=-12, le=12, default=6.0)


# ── how long the coffee lasts ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dose.ts``).


class DoseIn(_In):
    """The page's start, bounded as the engine's ``Day`` (``caffeine_kinetics.py``):
    the drinker's mass, the half-life of their caffeine, the water it spreads in
    and how fast a cup goes over; then the cups, the first one's hour, the hours
    between them, their caffeine and when the drinker goes to bed."""

    mass_kg: float = Field(ge=30, le=200, default=70.0)
    half_life_h: float = Field(ge=1.5, le=16, default=4.0)
    volume_l_per_kg: float = Field(ge=0.3, le=1.2, default=0.671)
    absorb_per_h: float = Field(ge=0.5, le=30, default=4.52)
    cups: int = Field(ge=0, le=8, default=3)
    first_h: float = Field(ge=0, le=24, default=7.0)
    every_h: float = Field(ge=0.5, le=12, default=6.0)
    mg: float = Field(ge=0, le=400, default=90.0)
    bed_h: float = Field(ge=12, le=30, default=23.0)


# ── how far is a star? ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/parallax.ts``).


class ParallaxIn(_In):
    """The page's start: one of the engine's stars (``stellar_parallax.py``) and
    how well its parallax is measured, milliarcseconds, as Bessel did."""

    star: Literal["proxima", "barnard", "cygni", "vega", "regulus", "polaris"] = "cygni"
    error_mas: float = Field(ge=0.005, le=60_000, default=20.0)


# ── the sunflower's spirals ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sunflower.ts``).


class SunflowerIn(_In):
    """The page's start, bounded as the engine's ``Head`` (``phyllotaxis.py``):
    the turn from floret to floret and how many there are."""

    angle_deg: float = Field(ge=90, le=180)
    florets: int = Field(ge=10, le=1500, default=500)


# ── the surfer who throws dice ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/surfer.ts``).


class SurferIn(_In):
    """The page's start, bounded as the engine (``page_rank.py``): one of its
    webs, the link farm's pages, the probability of following a link and the
    seed of the dice."""

    network: Literal["eleven", "three", "ring"] = "eleven"
    farm: int = Field(ge=0, le=12, default=0)
    d: float = Field(ge=0, le=1, default=0.85)
    seed: int = Field(ge=0, le=2**32 - 1, default=1998)


# ── chance in heredity ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/drift.ts``).


class DriftIn(_In):
    """The page's start, bounded as the engine's ``Population`` (``genetic_drift.py``):
    the flies of a bottle, the variant's share at the start and the dice's seed."""

    animals: int = Field(ge=2, le=100, default=16)
    share: float = Field(gt=0, lt=1, default=0.5)
    seed: int = Field(ge=0, le=2**32 - 1, default=1956)


# ── the glacier flows ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glacier.ts``).


class GlacierIn(_In):
    """The page's start, bounded as the engine's ``Glacier`` (``glacier_flow.py``): the
    ice's thickness, its slope and temperature, the sliding's share of the speed and
    whether it lies in a valley."""

    thickness_m: float = Field(ge=20, le=1000, default=800.0)
    slope_deg: float = Field(ge=0.5, le=15, default=2.7)
    temperature_c: float = Field(ge=-30, le=0, default=0.0)
    slide_share: float = Field(ge=0, le=0.9, default=0.28)
    valley: bool = True


# ── how old Ötzi is ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/carbon.ts``).


class CarbonIn(_In):
    """The page's start (``radiocarbon.py``): the radiocarbon age the ETH found for Ötzi
    and its error, years, the carbon in the counter, g, and the first count's seed."""

    age: float = Field(ge=0, le=60_000, default=4550.0)
    error: float = Field(ge=0, le=10_000, default=27.0)
    grams: float = Field(ge=0.001, le=10, default=4.5)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1991)


# ── why mountains have roots ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/iceberg.ts``).


class FloatingBlockIn(_In):
    """A block at rest, bounded as the engine's ``Block`` (``isostasy.py``): how far it
    stands above what it floats on, its density and that of what it floats on."""

    height_m: float = Field(ge=0, le=10_000, default=2500.0)
    density: float = Field(ge=300, le=4950, default=2750.0)
    under: float = Field(ge=350, le=5000, default=3300.0)


class IceSheetIn(_In):
    """An ice sheet on the land, bounded as the engine's ``Sheet``: the ice's thickness,
    the mantle's density, the load's width and the mantle's viscosity."""

    ice_m: float = Field(ge=0, le=5000, default=3000.0)
    under: float = Field(ge=967, le=5000, default=3300.0)
    width_km: float = Field(ge=100, le=5000, default=2000.0)
    viscosity: float = Field(ge=1e19, le=1e22, default=5e20)


class IcebergIn(_In):
    """The page's start: its iceberg, its mountain range and Scandinavia's ice sheet."""

    berg: FloatingBlockIn
    mountain: FloatingBlockIn
    sheet: IceSheetIn


# ── the wave nobody notices at sea ───────────────────────────────────────────
# No route: the page asks the port (``simulate/tsunami.ts``).


class TsunamiIn(_In):
    """The page's start, bounded as the engine's ``Tsunami`` (``shallow_water_wave.py``):
    the depth of the open sea and off the coast, over how far the floor rises, the
    crest at sea, the time from crest to crest and whether the trough comes first."""

    sea_m: float = Field(ge=1000, le=8000, default=4000.0)
    coast_m: float = Field(ge=5, le=1000, default=20.0)
    rise_km: float = Field(ge=0, le=600, default=200.0)
    height_m: float = Field(ge=0.01, le=5, default=0.5)
    period_min: float = Field(ge=5, le=60, default=20.0)
    trough_first: bool = False


# ── the shortest round trip ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/salesman.ts``).


class SalesmanIn(_In):
    """The page's start, bounded as the engine (``travelling_salesman.py``): one
    of its boards, the pins on it where they are to be chosen, and the seed of
    the thrown ones."""

    board: Literal["swiss", "random", "ring", "burma", "hundred"] = "swiss"
    n: int = Field(ge=4, le=12, default=10)
    seed: int = Field(ge=0, le=2**32 - 1, default=1954)


# ── a machine that learns from its mistakes ──────────────────────────────────
# No route: the page asks the port (``simulate/perceptron.ts``).


class PerceptronIn(_In):
    """The page's start, bounded as the engine (``perceptron.py``): one of its
    boards; for the one with a hidden rule the dots taught, how far they stay
    from it and its seed; and the size of a step."""

    board: Literal["rule", "own", "corners", "iris", "mixed"] = "rule"
    n: int = Field(ge=2, le=100, default=20)
    gap: float = Field(ge=0.05, le=0.4, default=0.1)
    seed: int = Field(ge=0, le=2**32 - 1, default=5)
    step: float = Field(gt=0, le=10, default=1.0)


# ── how blood loads and unloads oxygen ──────────────────────────────────────
# No route: the page asks the port (``simulate/oxygen.ts``).


class OxygenIn(_In):
    """The page's start, bounded as the engine's ``Blood`` (``oxygen_binding.py``):
    the height and how many times as much air as at rest is breathed, the oxygen
    pressure and pH where the blood gives, and the carrier: half full at which
    pressure, how strongly its seats help one another, how far acid shifts it."""

    height_m: float = Field(ge=0, le=9_000, default=0.0)
    breathing: float = Field(ge=1, le=8, default=1.0)
    tissue_mmhg: float = Field(ge=0.5, le=150, default=40.0)
    tissue_ph: float = Field(ge=6.8, le=7.4, default=7.4)
    p50_mmhg: float = Field(ge=1, le=100, default=26.6)
    hill: float = Field(ge=1, le=4, default=2.7)
    bohr: float = Field(ge=0, le=3, default=1.2)


# ── reckoning with switches ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/adder.ts``).


class AdderIn(_In):
    """The page's start, bounded as the engine's ``Switches`` (``binary_adder.py``):
    the two numbers on the eight switches and the ninth, a carry into the ones;
    the wider row's places and the seed its two numbers are drawn from."""

    a: int = Field(ge=0, le=15, default=6)
    b: int = Field(ge=0, le=15, default=7)
    one: int = Field(ge=0, le=1, default=0)
    width: int = Field(ge=1, le=64, default=40)
    seed: int = Field(ge=0, le=2**32 - 1, default=1946)


# ── the machine of four rules ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/turing.ts``).


class TuringIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``turing_machine.py``):
    the cards, two rules each, and the squares that say 1 on the tape
    beforehand, counted from the head."""

    code: str = Field(pattern=r"^([01][LR][A-FH]){2}(_([01][LR][A-FH]){2}){0,5}$", default="1RB1LB_1LA1RH")
    ones: list[Annotated[int, Field(ge=-6, le=6)]] = Field(default_factory=list, max_length=13)


# ── the sieve of primes ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/primes.ts``).


class PrimesIn(_In):
    """The page's start, bounded as the engine's ``Table`` (``prime_sieve.py``): the
    table's last number and its numbers a row, and the list of primes that lacks one."""

    highest: int = Field(ge=30, le=1000, default=100)
    columns: int = Field(ge=4, le=30, default=10)
    primes: list[Annotated[int, Field(ge=2, lt=10**12)]] = Field(default_factory=lambda: [2, 3, 5], max_length=11)


# ── why a geyser takes breaks ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/geyser.ts``).


class GeyserIn(_In):
    """The page's start, bounded as the engine's ``Shaft`` (``geyser_boiling.py``):
    how deep the water stands when the shaft is full, the heat from below, the
    inflow, and whether its eruptions empty the shaft or stop early."""

    depth_m: float = Field(ge=6, le=20, default=15.0)
    power_w: float = Field(ge=100_000, le=900_000, default=470_000.0)
    inflow_m3_s: float = Field(ge=0.002, le=0.015, default=0.005)
    eruption: Literal["long", "short"] = "long"


# ── summer comes to the cellar in winter ─────────────────────────────────────
# No route: the page asks the port (``simulate/cellar.ts``).


class CellarIn(_In):
    """The page's start, bounded as the engine's ``Ground`` (``ground_temperature.py``):
    how fast warmth spreads through the ground, the surface's yearly mean and its swing
    to either side, and how deep the thermometer hangs."""

    diffusivity_m2_s: float = Field(ge=5e-8, le=3e-6, default=7.83e-7)
    mean_c: float = Field(ge=1, le=15, default=9.5)
    swing_k: float = Field(ge=2, le=15, default=9.4)
    depth_m: float = Field(ge=0, le=15, default=2.5)


# ── how fast rain falls ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/raindrop.ts``).


class RaindropIn(_In):
    """The page's start, bounded as the engine's ``Drop`` (``raindrop_fall.py``):
    the drop's diameter as a ball of the same water, and how high it is let go."""

    diameter_m: float = Field(ge=1e-5, le=6e-3, default=0.002)
    height_m: float = Field(ge=0.5, le=5_000, default=2_000.0)


# ── when a slope lets go ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/avalanche.ts``).


class AvalancheIn(_In):
    """The page's start, bounded as the engine's ``Snowpack`` (``snow_avalanche.py``):
    the slope, the slab's thickness square to it, the friction on the cracked layer,
    and which avalanche's friction the flowing snow has."""

    slope_deg: float = Field(ge=15, le=60, default=38.0)
    slab_m: float = Field(ge=0.1, le=3, default=0.5)
    friction: float = Field(ge=0.52, le=0.68, default=0.57)
    size: Literal["small", "large"] = "small"


# ── the wind that goes round ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lows.ts``).


class LowsIn(_In):
    """The page's start, bounded as the engine's ``Weather`` (``geostrophic_wind.py``):
    how deep the low is, where on the earth, how much of its speed the ground takes
    from the wind in an hour, and how far out the reader's parcel starts."""

    low_hpa: float = Field(ge=5, le=40, default=20.0)
    latitude_deg: float = Field(ge=-90, le=90, default=47.5)
    drag_per_h: float = Field(ge=0, le=0.5, default=0.1)
    start_km: float = Field(ge=100, le=1200, default=600.0)


# ── a helper with only two hands ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/enzyme.ts``).


class EnzymeIn(_In):
    """The page's start, bounded as the engine's ``Bench`` (``enzyme_kinetics.py``):
    the sugar and the fructose, mM, the enzyme's places in the picture, and the
    seed their chance is drawn from."""

    sugar_mm: float = Field(ge=0.1, le=1024, default=2.0)
    helpers: int = Field(ge=1, le=48, default=12)
    fructose_mm: float = Field(ge=0, le=1000, default=0.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1913)


# ── from one to billions ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/copies.ts``).


class CopiesIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``dna_copies.py``): the
    pieces of DNA before the first round, the share copied in a round, and the
    rounds already run."""

    start: float = Field(ge=1, le=1e6, default=1.0)
    efficiency: float = Field(ge=0.5, le=1, default=1.0)
    rounds: int = Field(ge=0, le=60, default=0)


# ── Mendel's peas ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/peas.ts``).


class PeasIn(_In):
    """The page's start, bounded as the engine's ``Bed`` (``mendel_peas.py``): the
    grandparents by their copies of ``r``, the child sown, whose pollen dusts it,
    the peas harvested and the seed of the dice."""

    mother: int = Field(ge=0, le=2, default=0)
    father: int = Field(ge=0, le=2, default=2)
    child: int = Field(ge=1, le=8, default=1)
    partner: Literal["self", "wrinkled"] = "self"
    seeds: int = Field(ge=1, le=7324, default=8)
    seed: int = Field(ge=0, le=2**32 - 1, default=1866)


# ── the moth that turned black ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/moth.ts``).


class MothIn(_In):
    """The page's start, bounded as the engine's ``Place`` (``peppered_moth.py``): the
    share of dark moths in 1848, their young for a pale one's one in sooty and in clean
    air, the pale newcomers a year and the first year of clean air."""

    start: float = Field(ge=0.0001, le=0.5, default=0.01)
    sooty: float = Field(ge=1, le=3, default=1.5)
    clean: float = Field(ge=0.5, le=1, default=0.85)
    newcomers: float = Field(ge=0, le=0.1, default=0.03)
    clears: int = Field(ge=1848, le=2048, default=1974)


# ── four colours are enough ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fourcolours.ts``).


class FourColoursIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``map_colouring.py``): the
    map, the countries and the seed of a drawn one, and the colours in the pot."""

    name: Literal["swiss", "ring", "twelve", "drawn"] = "swiss"
    countries: int = Field(ge=5, le=40, default=20)
    seed: int = Field(ge=0, le=2**32 - 1, default=1)
    colours: int = Field(ge=3, le=7, default=4)


# ── why thunder rolls ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thunder.ts``).


class ThunderIn(_In):
    """The page's start, bounded as the engine's ``Flash`` (``thunder_roll.py``):
    how far away it strikes, how far it runs on through the cloud, towards the
    listener if negative, and the seed of its jags."""

    distance_m: float = Field(ge=200, le=30_000, default=3000.0)
    cloud_m: float = Field(ge=-12_000, le=12_000, default=0.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1763)


# ── the shadow of the earth's core ───────────────────────────────────────────
# No route: the page asks the port (``simulate/core.ts``).


class CoreIn(_In):
    """The page's start, bounded as the engine's ``Listening`` (``seismic_shadow.py``):
    which earth, which wave, and how far round the earth the station lies. That
    Lehmann's sketch has no shear waves is the engine's own refusal."""

    earth: Literal["none", "liquid", "inner", "sketch"] = "liquid"
    wave: Literal["p", "s"] = "p"
    station_deg: float = Field(ge=1, le=180, default=120.0)


# ── why one always waits ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/queue.ts``).


class QueueIn(_In):
    """The page's start, bounded as the engine's ``Shop`` (``waiting_queue.py``):
    the customers an hour, the tills and their lines, chance or the clock, and
    the seed of the day."""

    arrivals_h: float = Field(ge=6, le=264, default=54.0)
    tills: int = Field(ge=1, le=4, default=1)
    lines: Literal["one", "each"] = "one"
    chance: bool = True
    seed: int = Field(ge=0, le=2**32 - 1, default=1909)


# ── the dance that shows the way ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/waggle.ts``).


class WaggleIn(_In):
    """The page's start, bounded as the engine's ``Flowers`` (``waggle_dance.py``): how
    far from the hive the flowers are and in which direction, the day of the year and
    the clock in Winterthur."""

    distance_m: float = Field(ge=100, le=4500, default=1000.0)
    bearing_deg: float = Field(ge=0, le=360, default=165.0)
    day: int = Field(ge=60, le=304, default=172)
    clock_h: float = Field(ge=5, le=22, default=11.0)


# ── seeing with the ears ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bat.ts``).


class BatIn(_In):
    """The page's start, bounded as the engine's ``Hunt`` (``bat_echolocation.py``): how
    far the insect is, how fast the two near each other, the call's pitch, the insect's
    size and the call's level 10 cm from the mouth."""

    distance_m: float = Field(ge=0.1, le=6, default=4.0)
    speed_ms: float = Field(ge=1, le=10, default=5.0)
    pitch_khz: float = Field(ge=10, le=120, default=45.0)
    prey_mm: float = Field(ge=2, le=40, default=10.0)
    level_db: float = Field(ge=100, le=140, default=120.0)


# ── how the water gets up the tree ───────────────────────────────────────────
# No route: the page asks the port (``simulate/tree.ts``).


class TreeIn(_In):
    """The page's start, bounded as the engine's ``Tree`` (``sap_ascent.py``): its height,
    its leaves' share of a redwood's noon, the soil's pull, the narrowest tubes at the
    top and the pores in the leaves' walls."""

    height_m: float = Field(ge=1, le=200, default=110.0)
    evaporation: float = Field(ge=0, le=3, default=1.0)
    soil_bar: float = Field(ge=0, le=20, default=3.0)
    tip_um: float = Field(ge=3, le=30, default=5.62)
    pore_nm: float = Field(ge=1, le=500, default=10.0)


# ── the flock without a leader ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/flock.ts``).


class FlockIn(_In):
    """The page's start, bounded as the engine's ``Flock`` (``bird_flock.py``): how far
    a bird errs, the birds' spacing in ranges of sight, whom a bird watches, and the
    seed of the run."""

    error_deg: float = Field(ge=0, le=180, default=20.0)
    spacing: float = Field(ge=0.5, le=2, default=1.0)
    sight: Literal["seven", "distance"] = "seven"
    seed: int = Field(ge=0, le=2**32 - 1, default=2008)


# ── the jam out of nothing ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/jam.ts``).


class JamIn(_In):
    """The page's start, bounded as the engine's ``Road`` (``phantom_jam.py``): the
    cars on the ring, the chance that one dawdles, the top speed in cells a second,
    and the seed of the run."""

    cars: int = Field(ge=5, le=60, default=20)
    dawdle: float = Field(ge=0, le=0.5, default=0.3)
    top: int = Field(ge=1, le=5, default=5)
    seed: int = Field(ge=0, le=2**32 - 1, default=1992)


# ── eight queens at peace ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/queens.ts``).


class QueensIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``eight_queens.py``): the
    rows of the board, for as many queens."""

    n: int = Field(ge=2, le=10, default=8)


# ── a million in twenty questions ────────────────────────────────────────────
# No route: the page asks the port (``simulate/halving.ts``).


class HalvingIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``binary_search.py``): the
    number is one from 1 to ``numbers``, and the page cuts what is left so that the
    lower part gets ``share`` per cent of it."""

    numbers: int = Field(ge=2, le=10_000_000_000, default=1_000_000)
    share: int = Field(ge=5, le=50, default=50)


# ── a picture made of waves ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pixels.ts``).


class PixelsIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``image_cosines.py``): the
    picture, whether its waves are rounded or only the first ones kept, and how far."""

    picture: Literal["lake", "face", "letters", "wikipedia", "wallace", "edge", "ramp"] = "lake"
    way: Literal["quality", "waves"] = "quality"
    quality: int = Field(50, ge=1, le=100)
    waves: int = Field(6, ge=1, le=64)


# ── the text nobody wrote ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/babble.ts``).


class BabbleIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``letter_babble.py``): the text the
    letters are counted from, Shannon's order (one more than the letters the die looks back
    at), and the seed of its throws."""

    text: Literal["german", "english", "abra"] = "german"
    order: int = Field(default=4, ge=0, le=9)
    seed: int = Field(default=1, ge=0, lt=2**32)


# ── the last digit keeps watch ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/barcode.ts``).


class BarcodeIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``check_digit.py``): whose
    number the bar code carries, a pen's at first."""

    number: Literal["pen", "book", "ahv"] = "pen"


# ── seven bridges, one walk ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bridges.ts``).


class BridgesIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``euler_bridges.py``): which
    net lies on the sheet, Königsberg's of 1736 at first."""

    net: Literal["old", "today", "house", "star", "euler", "own"] = "old"


# ── the shadow of another world ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/transit.ts``).


class TransitIn(_In):
    """The page's start: one of the engine's planets (``exoplanet_transit.py``) and
    the error of an hour's mean brightness, millionths, as the camera of 1999 had it."""

    world: Literal["osiris", "pegasi", "trappist", "earth", "jupiter"] = "osiris"
    noise_ppm: float = Field(ge=1, le=10_000, default=564.0158567174366)


# ── the island drifts away ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hawaii.ts``).


class HawaiiIn(_In):
    """The page's start, bounded as the engine's ``Slide`` (``hotspot_track.py``): the
    plate's speed and direction, how far it turned at the bend, and the stretch of the
    chain looked at."""

    speed_mm_yr: float = Field(ge=20, le=160, default=50.0)
    azimuth_deg: float = Field(ge=270, le=360, default=320.0)
    turn_deg: float = Field(ge=0, le=90, default=0.0)
    reach: Literal["islands", "hawaiian", "whole"] = "hawaiian"


# ── everything flies away from us ────────────────────────────────────────────
# No route: the page asks the port (``simulate/hubble.ts``).


class HubbleIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``expanding_universe.py``):
    which galaxy is home, the Hubble constant and the galaxies' own motions, how long
    ago, and the slope of the reader's line through Hubble's nebulae."""

    home: int = Field(ge=0, le=528, default=264)
    h0: float = Field(ge=50, le=80, default=67.4)
    own_km_s: float = Field(ge=0, le=300, default=0.0)
    ago_gyr: float = Field(ge=0, le=8, default=0.0)
    line: float = Field(ge=50, le=700, default=200.0)


# ── the planet that turns back ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/retrograde.ts``).


class RetrogradeIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``retrograde_loop.py``): whose
    loop, and the day, counted from noon of 1 January 2000."""

    planet: Literal["venus", "mars", "jupiter"] = "mars"
    day: float = Field(ge=-36_525, le=17_000, default=9781.0)


# ── who goes with whom ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/matching.ts``).


class MatchingIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``stable_matching.py``): so
    many apprentices and as many firms, the seed of their lists, and who asks."""

    n: int = Field(ge=2, le=6, default=5)
    seed: int = Field(ge=0, le=2**32 - 1, default=349)
    ask: Literal["apprentices", "firms"] = "apprentices"


# ── there are no half seats ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seats.ts``).


class SeatsIn(_In):
    """The page's start, bounded as the engine's ``Task`` (``seat_apportionment.py``):
    the votes of four lists, the seats of the council and the rule that shares them out."""

    votes: list[Annotated[int, Field(ge=0, le=1000)]] = Field(
        default_factory=lambda: [780, 410, 190, 120], min_length=4, max_length=4
    )
    seats: int = Field(ge=1, le=60, default=20)
    method: Literal["remainder", "dhondt", "sainte"] = "remainder"


# ── the zinc that gives itself up ────────────────────────────────────────────
# No route: the page asks the port (``simulate/rust.ts``).


class RustIn(_In):
    """The page's start, bounded as the engine's ``Sheet`` (``corrosion_cell.py``): the
    coat, the water in the drop, the scratch across, and how long the sheet has been wet."""

    coat: Literal["none", "zinc", "tin"] = "zinc"
    water: Literal["rain", "tap", "sea"] = "tap"
    scratch_mm: float = Field(ge=0.5, le=16, default=2.0)
    days: float = Field(ge=0, le=365, default=0.0)


# ── current from a lemon ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/voltaic.ts``).


class VoltaicIn(_In):
    """The page's start, bounded as the engine's ``Battery`` (``voltaic_cell.py``): the
    two plates, the lemons in a row and one's inner resistance, the lamp, and how long
    the current has flowed."""

    left: Literal["zinc", "iron", "nickel", "copper"] = "zinc"
    right: Literal["zinc", "iron", "nickel", "copper"] = "copper"
    lemons: int = Field(ge=1, le=100, default=1)
    resistance_ohm: float = Field(ge=100, le=10_000, default=1_727.0)
    lamp: Literal["red", "white", "bulb", "resistor"] = "red"
    hours: float = Field(ge=0, le=24, default=0.0)


# ── where the wax goes ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/candle.ts``).


class CandleIn(_In):
    """The page's start, bounded as the engine's ``Candle`` (``candle_flame.py``): the wax,
    how the candle stands on the balance, wax an hour, its weight, the glass, the oxygen
    at which the flame goes out, the time alight."""

    wax: Literal["paraffin", "stearin", "beeswax"] = "paraffin"
    way: Literal["open", "caught", "closed"] = "open"
    rate_g_h: float = Field(ge=2, le=8, default=6.3)
    candle_g: float = Field(ge=10, le=100, default=50.0)
    glass_l: float = Field(ge=0.1, le=20, default=3.0)
    limit_pct: float = Field(ge=10, le=17, default=14.0)
    time_s: float = Field(ge=0, le=200000, default=0.0)


# ── how soap carries grease into water ───────────────────────────────────────
# No route: the page asks the port (``simulate/soap.ts``).


class SoapIn(_In):
    """The page's start, bounded as the engine's ``Bath`` (``soap_micelles.py``): the
    carbons of the soap's tail, and the soap in the water, mmol/L."""

    tail: int = Field(ge=8, le=16, default=12)
    total_mmol: float = Field(ge=0, le=200, default=0.0)


# ── the drop that turns it all ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/titration.ts``).


class TitrationIn(_In):
    """The page's start, bounded as the engine's ``Flask`` (``acid_titration.py``): the
    acid, the dye, how strong acid and lye are, how much acid, the drops of lye so far."""

    acid: Literal["hydrochloric", "acetic"] = "hydrochloric"
    indicator: Literal["phenolphthalein", "bromothymol", "methyl_orange"] = "phenolphthalein"
    strength_mol_l: float = Field(ge=0.001, le=0.2, default=0.1)
    flask_ml: float = Field(ge=5, le=50, default=25.0)
    drops: int = Field(ge=0, le=2000, default=0)


# ── the black pen drawn apart ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chromatography.ts``).


class ChromatographyIn(_In):
    """The page's start, bounded as the engine's ``Strip`` (``paper_chromatography.py``): the
    pen, the minutes in the water, how hard the paper holds, a piece of way, the stroke; and
    the seed its molecules are drawn from."""

    pen: Literal["black", "other", "green", "red"] = "black"
    time_min: float = Field(ge=0, le=40, default=0.0)
    hold: float = Field(ge=0.1, le=10, default=1.0)
    step_mm: float = Field(ge=0.2, le=2, default=0.5)
    stroke_mm: float = Field(ge=0, le=10, default=2.0)
    seed: int = Field(ge=0, lt=2**32)


# ── two liquids boiled apart ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/still.ts``).


class StillIn(_In):
    """The page's start, bounded as the engine's ``Still`` (``distillation.py``): the pair,
    how strong the liquid in the pot is, per cent by weight, and how often it is boiled."""

    pair: Literal["spirit", "alike"] = "spirit"
    start_pct: float = Field(ge=0.1, le=99.9, default=10.0)
    times: int = Field(ge=0, le=20, default=0)


# ── paper, sheet metal or lead ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/shielding.ts``).


class ShieldingIn(_In):
    """The page's start, bounded as the engine's ``Plate`` (``radiation_shield.py``): what the
    plate is of, how thick, mm, and the first ray's seed."""

    material: Literal["air", "paper", "water", "aluminium", "concrete", "lead"] = "paper"
    thickness_mm: float = Field(ge=0.01, le=1000, default=0.1)
    seed: int = Field(ge=0, le=2**32 - 1, default=1899)


# ── where is the electron? ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/orbitals.ts``).


class OrbitalsIn(_In):
    """The page's start, bounded as the engine's ``State`` (``hydrogen_orbitals.py``): the
    step, the shape and the turning; and the seed of where the electron is found."""

    n: int = Field(ge=1, le=4, default=1)
    l: int = Field(ge=0, le=3, default=0)  # noqa: E741 - the letter every source gives this number
    m: int = Field(ge=0, le=3, default=0)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1926)


# ── scale in the kettle, stone in the cave ───────────────────────────────────
# No route: the page asks the port (``simulate/limescale.ts``).


class LimescaleIn(_In):
    """The page's start, bounded as the engine's ``Way`` (``carbonate_water.py``): the soil's
    carbon dioxide, the ground's temperature, the cave's carbon dioxide, the kettle's temperature."""

    soil_percent: float = Field(ge=0.042, le=10, default=2.0)
    ground_c: float = Field(ge=0, le=25, default=10.0)
    cave_percent: float = Field(ge=0.042, le=10, default=0.1)
    kettle_c: float = Field(ge=25, le=90, default=90.0)


# ── how thin is thin ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oilfilm.ts``).


class OilfilmIn(_In):
    """The page's start, bounded as the engine's ``Reading`` (``oil_monolayer.py``): the place,
    the oil in nL, the diameter as read in m, its error, a molecule's height over its width."""

    place: Literal["dish", "tub", "pond"] = "dish"
    oil_nl: float = Field(ge=5, le=5e6, default=10.0)
    read_m: float = Field(ge=0.003, le=90, default=0.08)
    error: float = Field(ge=0, le=0.2, default=0.05)
    slender: float = Field(ge=1, le=6, default=1.0)


# ── under one yellow lamp ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sodium.ts``).


class SodiumIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``sodium_lamp.py``): the lamp, the
    visitor's own lamp's middle and width, nm, and the thing whose light is followed."""

    lamp: Literal["sodium", "day", "led", "candle", "twin", "own"] = "sodium"
    centre_nm: float = Field(ge=450, le=640, default=589.0)
    width_nm: float = Field(ge=1, le=100, default=1.0)
    thing: Literal["red", "green", "blue", "yellow", "orange", "purple", "white"] = "red"


# ── first red, then white, never green ───────────────────────────────────────
# No route: the page asks the port (``simulate/glow.ts``).


class GlowIn(_In):
    """The page's start, bounded as the engine's ``Glow`` (``blackbody_glow.py``): the body's
    temperature, and Planck's account of its light or the old one."""

    temperature_k: float = Field(ge=250, le=20_000, default=1100.0)
    law: Literal["planck", "old"] = "planck"


# ── why the bottle fizzes ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/soda.ts``).


class SodaIn(_In):
    """The page's start, bounded as the engine's ``Bottle`` (``henry_soda.py``): how warm, the
    gas for each litre at the cap's last turn, the drink, the germs, the cap, the seconds since."""

    celsius: float = Field(ge=0, le=45, default=20.0)
    grams_l: float = Field(ge=0, le=9, default=7.0)
    litres: float = Field(ge=0.1, le=1, default=1.0)
    germs: Literal["scratch", "mint", "still"] = "scratch"
    cap: Literal["new", "open", "again"] = "new"
    time_s: float = Field(ge=0, le=43_200, default=0.0)


# ── the egg that grows in water ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/osmosis.ts``).


class OsmosisIn(_In):
    """The page's start, bounded as the engine's ``Bath`` (``osmotic_pressure.py``): the
    cell, what is dissolved in the water round it and how much, how warm, for how long."""

    cell: Literal["egg", "red", "leaf"] = "egg"
    solute: Literal["salt", "sugar", "glucose"] = "salt"
    grams_l: float = Field(ge=0, le=120, default=0.0)
    celsius: float = Field(ge=0, le=40, default=20.0)
    time_s: float = Field(ge=0, le=172_800, default=0.0)


# ── the gas in the cellar ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/radon.ts``).


class RadonIn(_In):
    """The page's start, bounded as the engine's ``Cellar`` (``decay_chain.py``): what comes
    in from the ground, how often the air changes, the days since it was outdoor air."""

    inflow_bq_m3_h: float = Field(ge=0, le=1000, default=46.0)
    air_per_h: float = Field(ge=0, le=20, default=0.1)
    days: float = Field(ge=0, le=3650, default=0.0)


# ── why salt melts ice ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/saltice.ts``).


class SalticeIn(_In):
    """The page's start, bounded as the engine's ``Mix`` (``freezing_point.py``): how cold
    ice and salt go in, the salt, and the heat the room has let in."""

    ice_c: float = Field(ge=-25, le=0, default=0.0)
    salt_g: float = Field(ge=0, le=40, default=0.0)
    heat_kj: float = Field(ge=0, le=45, default=0.0)


# ── water taken apart into two gases ─────────────────────────────────────────
# No route: the page asks the port (``simulate/electrolysis.ts``).


class ElectrolysisIn(_In):
    """The page's start, bounded as the engine's ``Cell`` (``water_electrolysis.py``): the
    current through both wires, the voltage between them, and the room."""

    current_a: float = Field(ge=0.001, le=10, default=0.5)
    volts: float = Field(ge=0, le=20, default=1.9)
    room_c: float = Field(ge=0, le=50, default=20.0)


# ── through the wall ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tunnel.ts``).


class TunnelIn(_In):
    """The page's start, bounded as the engine's ``Wall`` (``quantum_tunnel.py``): the
    electron's energy, the wall's height and thickness; and the seed of where the
    electrons are found."""

    energy_ev: float = Field(ge=1, le=10, default=4.0)
    height_ev: float = Field(ge=1, le=10, default=5.0)
    width_nm: float = Field(ge=0.025, le=1, default=0.5)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1981)


# ── the pattern behind the crystal ───────────────────────────────────────────
# No route: the page asks the port (``simulate/bragg.ts``).


class BraggIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``crystal_diffraction.py``):
    how the atoms lie, the X-rays' wavelength in pm (green light is the page's button, not
    a start), the grain's width in nm."""

    arrangement: Literal["salt", "graphite", "quasi", "glass"] = "salt"
    wavelength_pm: float = Field(ge=70, le=600, default=154.05929)
    width_nm: float = Field(ge=1, le=5, default=4.0)


# ── one electron after another ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/electrons.ts``).


class ElectronsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``electron_interference.py``):
    the voltage, the slits' distance, how well the way can be known, which slits are
    open; and the seed of where the electrons land."""

    volts: float = Field(ge=100, le=50_000, default=600.0)
    spacing_nm: float = Field(ge=150, le=400, default=272.0)
    known: float = Field(ge=0, le=1, default=0.0)
    slits: Literal["both", "one"] = "both"
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1989)


# ── the pages' starting point ────────────────────────────────────────────────


# ── light gives the element away ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/balmer.ts``).


class BalmerIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``hydrogen_lines.py``): the
    light looked at, which riddle lamp, how near two lines may stand and still be told
    apart, and hydrogen's jump from the upper step to the lower."""

    light: Literal["hydrogen", "riddle", "sun"] = "hydrogen"
    riddle: int = Field(ge=0, le=7, default=0)
    sharp_nm: float = Field(ge=0.05, le=3, default=0.1)
    upper: int = Field(ge=2, le=20, default=3)
    lower: int = Field(ge=1, le=4, default=2)


# ── light knocks electrons out ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/photoeffect.ts``).


class PhotoeffectIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``photoelectric.py``): what an
    electron needs to leave the plate, eV, the light's wavelength, nm, and power on a
    square centimetre, mW, and the voltage that brakes the electrons."""

    work_ev: float = Field(ge=1, le=12, default=4.3)
    wavelength_nm: float = Field(ge=100, le=1000, default=650.0)
    power_mw: float = Field(ge=1e-6, le=1e4, default=100.0)
    brake_v: float = Field(ge=0, le=20, default=0.0)


# ── bread from the air ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ammonia.ts``).


class AmmoniaIn(_In):
    """The page's start, bounded as the engine's ``Plant`` (``haber_equilibrium.py``):
    the iron's temperature, °C, the gas's pressure, atm, and how long it is over the
    iron, s."""

    celsius: float = Field(ge=300, le=700, default=350.0)
    atm: float = Field(ge=1, le=1000, default=200.0)
    contact_s: float = Field(ge=0.01, le=100, default=0.2)


# ── cold slows the glow ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glowstick.ts``).


class GlowstickIn(_In):
    """The page's start, bounded as the engine's ``Sticks`` (``arrhenius_rate.py``):
    the two glow sticks' temperatures, °C, and the energy their reaction needs,
    kJ/mol."""

    left_c: float = Field(ge=0, le=70, default=0.0)
    right_c: float = Field(ge=0, le=70, default=60.0)
    energy_kj: float = Field(ge=20, le=120, default=56.4)


# ── sugar turns the light ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sugarlight.ts``).


class SugarlightIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``optical_rotation.py``): the sugar
    and how much of it is in 100 ml, g, the share of mirror molecules, %, the tube's length,
    cm, both filters' angle, °, and the light."""

    sugar: Literal["cane", "grape", "fruit", "invert"] = "cane"
    g_per_100ml: float = Field(ge=0, le=85, default=50.0)
    mirror_percent: float = Field(ge=0, le=100, default=0.0)
    cm: float = Field(ge=10, le=100, default=100.0)
    filter_deg: float = Field(ge=0, le=180, default=0.0)
    eyepiece_deg: float = Field(ge=0, le=180, default=90.0)
    light: Literal["white", "red", "yellow", "green", "blue"] = "white"


# ── the shot that came back ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/goldfoil.ts``).


class GoldfoilIn(_In):
    """The page's start, bounded as the engine's ``Shot`` (``rutherford_scattering.py``): the
    leaf's metal and thickness, µm, the alphas' energy, MeV, the aim beside the middle, fm,
    where the positive charge sits and the radius of a ball of one's own, and the first
    burst's seed."""

    element: Literal["gold", "silver", "copper"] = "gold"
    energy_mev: float = Field(ge=4, le=9, default=7.7)
    aim_fm: float = Field(ge=-200, le=200, default=30.0)
    charge: Literal["nucleus", "ball", "atom"] = "nucleus"
    ball_fm: float = Field(ge=10, le=200, default=60.0)
    leaf_um: float = Field(ge=0.05, le=1, default=0.4)
    seed: int = Field(ge=0, le=2**32 - 1, default=1909)


# ── two coins that made no agreement ─────────────────────────────────────────
# No route: the page asks the port (``simulate/entangled.ts``).


class EntangledIn(_In):
    """The page's start, bounded as the engine's ``Game`` (``bell_inequality.py``): whether
    the partners have a plan or a pair, the plan's four coins (left circle, left star, right
    circle, right star), the four filters' angles, degrees, the entangled share of the
    pairs, and the first round's seed."""

    partners: Literal["plan", "pair"] = "plan"
    plan: str = Field(pattern="^[HT]{4}$", default="HHHH")
    left_circle_deg: float = Field(ge=-90, le=90, default=0.0)
    left_star_deg: float = Field(ge=-90, le=90, default=45.0)
    right_circle_deg: float = Field(ge=-90, le=90, default=22.5)
    right_star_deg: float = Field(ge=-90, le=90, default=-22.5)
    purity: float = Field(ge=0, le=1, default=1.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1964)


# ── the colour comes from the size ───────────────────────────────────────────
# No route: the page asks the port (``simulate/quantumdot.ts``).


class QuantumdotIn(_In):
    """The page's start, bounded as the engine's ``Grain`` (``quantum_dots.py``): how wide
    a grain of cadmium selenide is, nm."""

    size_nm: float = Field(ge=1.6, le=10, default=2.2)


# ── up or down, never between ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/spin.ts``).


class SpinIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stern_gerlach.py``): how many
    magnets, the angle of each, °, atoms or little arrows, the gradient, T/cm, the oven, °C, and
    the first run's seed."""

    magnets: int = Field(ge=1, le=3, default=1)
    first_deg: float = Field(ge=0, le=180, default=0.0)
    second_deg: float = Field(ge=0, le=180, default=90.0)
    third_deg: float = Field(ge=0, le=180, default=0.0)
    kind: Literal["atoms", "arrows"] = "atoms"
    gradient_t_cm: float = Field(ge=0, le=20, default=10.0)
    oven_c: float = Field(ge=970, le=1300, default=1000.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1922)


# ── light that makes light ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/laser.ts``).


class LaserIn(_In):
    """The page's start, bounded as the engine's ``Laser`` (``laser_threshold.py``): how often
    a resting atom is lifted in a lifetime, the share of the light the right-hand mirror
    throws back, and the dice's seed."""

    pump: float = Field(ge=0, le=3, default=0.1)
    mirror: float = Field(ge=0.01, le=0.95, default=0.5)
    seed: int = Field(ge=0, le=2**31 - 1, default=1960)


# ── balls that order themselves ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/packing.ts``).


class PackingIn(_In):
    """The page's start, bounded as the engine's ``Shake`` (``sphere_packing.py``): the
    shaking's strength, ball widths, how long it fades, s of the picture, and the draw's
    seed."""

    strength: float = Field(ge=0.1, le=4, default=2.0)
    fade_s: float = Field(ge=0, le=10, default=0.0)
    seed: int = Field(ge=0, le=2**31 - 1, default=15)


# ── the eavesdropper who gives herself away ──────────────────────────────────
# No route: the page asks the port (``simulate/photonkey.ts``).


class PhotonkeyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quantum_key.py``): the share of the
    photons the listener reads, %, her filter by a coin or at a fixed angle, °, the bits the line
    itself spoils, %, how many are compared, and the first run's seed."""

    read_pct: float = Field(ge=0, le=100, default=100.0)
    filter: Literal["coin", "fixed"] = "coin"
    filter_deg: float = Field(ge=0, le=45, default=22.5)
    noise_pct: float = Field(ge=0, le=15, default=0.0)
    compared: int = Field(ge=5, le=80, default=20)
    seed: int = Field(ge=0, le=2**32 - 1, default=182)


# ── an atom afloat ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/iontrap.ts``).


class IontrapIn(_In):
    """The page's start, bounded as the engine's ``Trap`` (``paul_trap.py``): the ion, the
    voltage's peak, V, the field's flips a second, MHz, and whether it flips at all."""

    ion: Literal["magnesium", "calcium", "barium"] = "calcium"
    volts: float = Field(ge=100, le=3000, default=1600.0)
    mhz: float = Field(ge=12, le=40, default=23.5)
    field: Literal["flip", "still"] = "flip"


# ── why the sun shines ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/binding.ts``).


class BindingIn(_In):
    """The page's start, bounded as the engine's ``Nuclei`` (``binding_energy.py``): the
    nucleons of the big nucleus, how many pieces it is made of or falls into, and which."""

    nucleons: int = Field(ge=4, le=238, default=4)
    pieces: int = Field(ge=2, le=4, default=4)
    way: Literal["join", "split"] = "join"


# ── the chain reaction on a leash ────────────────────────────────────────────
# No route: the page asks the port (``simulate/reactor.ts``).


class ReactorIn(_In):
    """The page's start, bounded as the engine's ``Chain`` (``chain_reaction.py``): the
    neutrons that follow on a thousand, and whether the chain runs with its latecomers,
    without them, or with them and the brake of warmth."""

    next_per_1000: float = Field(ge=980, le=1010, default=1000.0)
    mode: Literal["late", "none", "warm"] = "late"


# ── a thread out of a beaker ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/polymer.ts``).


class PolymerIn(_In):
    """The page's start, bounded as the engine's ``Batch`` (``chain_growth.py``): the share
    of the red arms joined, the red arms for each blue one, the share of them that sit on
    three-armed molecules, and the draw."""

    progress: float = Field(ge=0, le=0.999, default=0.9)
    balance: float = Field(ge=0.5, le=1, default=1.0)
    branched: float = Field(ge=0, le=1, default=0.0)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1)


# ── why water is bent ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/molecules.ts``).


class MoleculesIn(_In):
    """The page's start, bounded as the engine's ``Shell`` (``electron_repulsion.py``): the
    pairs that hold an atom, the pairs that hold none, and how hard one of these pushes
    against a bond's 1."""

    bonds: int = Field(ge=2, le=6, default=2)
    lone: int = Field(ge=0, le=3, default=2)
    push: float = Field(ge=1, le=2.5, default=1.25)


# ── the thin shield ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ozone.ts``).


class OzoneIn(_In):
    """The page's start, bounded as the engine's ``Sky`` (``ozone_cycle.py``): oxygen alone or
    the real air, all the chlorine in parts per billion, and the sun's height."""

    air: Literal["oxygen", "real"] = "real"
    chlorine_ppb: float = Field(ge=0, le=20, default=3.24)
    sun_deg: float = Field(ge=10, le=90, default=60.0)


# ── the finger in the field ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/touch.ts``).


class TouchIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``touchscreen.py``): the glass, the
    glove, the wires' distance, the noise, the threshold and how the wires are read."""

    cover_mm: float = Field(ge=0.3, le=3, default=1.0)
    glove_mm: float = Field(ge=0, le=3, default=0.0)
    pitch_mm: float = Field(ge=4, le=10, default=5.0)
    noise_ff: float = Field(ge=0, le=50, default=5.0)
    threshold_pct: float = Field(ge=10, le=90, default=50.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1)
    read: Literal["crossings", "lines"] = "crossings"


# ── Caesar's last breath ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/breath.ts``).


class BreathIn(_In):
    """The page's start, bounded as the engine's ``Mix`` (``caesars_breath.py``): what is
    mixed into, the litres poured in and taken out, and the row of draws."""

    into: Literal["atmosphere", "lake", "sea"] = "atmosphere"
    poured_l: float = Field(ge=0.00001, le=2, default=0.5)
    taken_l: float = Field(ge=0.00001, le=2, default=0.5)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=18)


# ── same formula, another shape ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/isomers.ts``).


class IsomersIn(_In):
    """The page's start, bounded as the engine's ``Sheet`` (``alkane_isomers.py``): the carbon
    atoms the molecule shall have, and by its short name the one that lies on the paper."""

    carbons: int = Field(ge=4, le=8, default=6)
    isomer: str = Field(pattern=r"^(n[1-8]|(\d+[em])+[3-7])$", max_length=8, default="n5")


# ── why the table has such gaps ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/periodic.ts``).


class PeriodicIn(_In):
    """The page's start, bounded as the engine's ``State`` (``shell_filling.py``): how many
    electrons are in, and in which order the rooms fill."""

    electrons: int = Field(ge=1, le=118, default=10)
    order: Literal["rule", "levels", "measured"] = "rule"


# ── the echo out of the water ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mri.ts``).


class MriIn(_In):
    """The page's start, bounded as the engine's ``Scan`` (``magnetic_resonance.py``): the
    tissue, the field's unevenness, the second pulse's moment and angle, the repetition."""

    tissue: Literal["white", "grey", "fluid"] = "grey"
    uneven_ppm: float = Field(ge=0, le=3, default=1.0)
    tau_ms: float = Field(ge=5, le=90, default=50.0)
    flip_deg: float = Field(ge=0, le=180, default=180.0)
    tr_ms: float = Field(ge=200, le=6000, default=4000.0)


# ── blood does not turn sour so easily ───────────────────────────────────────
# No route: the page asks the port (``simulate/buffer.ts``).


class BufferIn(_In):
    """The page's start, bounded as the engine's ``Drip`` (``blood_buffer.py``): the drops of
    acid in each litre, and the carbon dioxide's pressure the lung keeps, mmHg."""

    drops: int = Field(ge=0, le=600, default=0)
    pco2_mmhg: float = Field(ge=20, le=80, default=40.0)


# ── silence from two sounds ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/silence.ts``).


class SilenceIn(_In):
    """The page's start, bounded as the engine's ``Phones`` (``noise_cancelling.py``): the
    noise and its pitch, what the loudspeaker plays, how late and how strong."""

    kind: Literal["tone", "knock"] = "tone"
    pitch_hz: float = Field(ge=20, le=20_000, default=100.0)
    counter: Literal["off", "same", "inverted"] = "inverted"
    delay_us: float = Field(ge=0, le=10_000, default=20.0)
    strength: float = Field(ge=0, le=2, default=1.0)


# ── how a car gets round the bend ────────────────────────────────────────────
# No route: the page asks the port (``simulate/differential.ts``).


class DifferentialIn(_In):
    """The page's start, bounded as the engine's ``Drive`` (``car_differential.py``):
    the front wheels' middle angle, the track, the axle open or locked, the ice and
    its grip, the slope; and whether the bend or the ice is shown."""

    scene: Literal["bend", "ice"] = "bend"
    steer_deg: float = Field(ge=-32, le=32, default=20.0)
    track_m: float = Field(ge=1, le=2, default=1.5)
    axle: Literal["open", "locked"] = "open"
    ice: Literal["none", "left", "right", "both"] = "left"
    mu_ice: float = Field(ge=0.01, le=0.9, default=0.1)
    slope: float = Field(ge=0, le=0.6, default=0.1)


# ── a finger lifts a car ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/press.ts``).


class PressIn(_In):
    """The page's start, bounded as the engine's ``Press`` (``hydraulic_press.py``):
    the pump's and the lift's piston across, the stroke, the load and the air in
    the pump. The engine's own checks (the lift no narrower than the pump, the
    pressure at most 4000 psi) stay its own."""

    narrow_m: float = Field(ge=0.002, le=0.1, default=0.01)
    wide_m: float = Field(ge=0.002, le=1, default=0.24)
    stroke_m: float = Field(ge=0.01, le=1, default=0.1)
    load_kg: float = Field(ge=1, le=100_000, default=2000.0)
    air_ml: float = Field(ge=0, le=1000, default=0.0)


# ── three gears in one hub ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/planetary.ts``).


class PlanetaryIn(_In):
    """The page's start, bounded as the engine's ``Gear`` (``planetary_gear.py``): the
    teeth of sun and planet, how many planets, and which part is held, which drives and
    which is the output. The engine's own check (the held part does neither) stays its own."""

    sun: int = Field(ge=12, le=40, default=20)
    planet: int = Field(ge=12, le=30, default=20)
    planets: int = Field(ge=2, le=8, default=4)
    held: Literal["sun", "carrier", "ring"] = "sun"
    driver: Literal["sun", "carrier", "ring"] = "ring"
    output: Literal["sun", "carrier", "ring"] = "carrier"


# ── the ball in the tower ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/damper.ts``).


class DamperIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tuned_mass_damper.py``): the
    ball's mass (0: none) and ropes, its pistons' and the tower's own damping, the wind's beat."""

    ball_t: float = Field(ge=0, le=3300, default=660.0)
    rope_m: float = Field(ge=2, le=30, default=11.26)
    damping: float = Field(ge=0, le=0.6, default=0.06)
    own: float = Field(ge=0, le=0.05, default=0.01)
    wind_s: float = Field(ge=3, le=15, default=1 / 0.15)


# ── not an eclipse every month ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/eclipse.ts``).


class EclipseIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``eclipse_seasons.py``): the new
    moon by Meeus's count, those of 2001 to 2100, and the tilt of the moon's path."""

    moon: int = Field(ge=13, le=1249, default=334)
    tilt_deg: float = Field(ge=0, le=6, default=5.145)


# ── why gear teeth are curved ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gears.ts``).


class GearsIn(_In):
    """The page's start, bounded as the engine's ``Pair`` (``gear_teeth.py``): the two
    wheels' teeth, their shape, and how many teeth the first wheel has turned by."""

    teeth_1: int = Field(ge=17, le=60, default=18)
    teeth_2: int = Field(ge=17, le=60, default=36)
    flank: Literal["involute", "pegs"] = "involute"
    passed: float = Field(ge=0, le=1_000_000, default=0.0)


# ── a hundred kilos with one hand ────────────────────────────────────────────
# No route: the page asks the port (``simulate/pulleys.ts``).


class PulleysIn(_In):
    """The page's start, bounded as the engine's ``Tackle`` (``block_and_tackle.py``): the strands,
    the load, a sheave's friction and its weight, and the hand's pull."""

    parts: int = Field(ge=1, le=2_000, default=4)
    load_kg: float = Field(ge=1, le=10_000, default=100.0)
    friction: float = Field(ge=0, le=0.25, default=0.09)
    sheave_kg: float = Field(ge=0, le=100, default=0.5)
    hand_n: float = Field(ge=0, le=1e6, default=250.0)


# ── hot and cold on one plate ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/microwave.ts``).


class MicrowaveIn(_In):
    """The page's start, bounded as the engine's ``Oven`` (``microwave_oven.py``): the box's
    edges, how high above its floor the food lies, cm, the frequency, GHz, and how much the
    food swallows, as the quality it leaves the box."""

    width_cm: float = Field(ge=20, le=45, default=26.7)
    depth_cm: float = Field(ge=20, le=45, default=27.0)
    height_cm: float = Field(ge=12, le=30, default=18.8)
    food_cm: float = Field(ge=0.5, le=10, default=5.0)
    ghz: float = Field(ge=2.4, le=2.5, default=2.45)
    quality: float = Field(ge=5, le=200, default=20.0)


# ── the one that is left ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/resistance.ts``).


class ResistanceIn(_In):
    """The page's start, bounded as the engine's ``Culture`` (``drug_resistance.py``): the chance
    that a new cell is resistant, a culture's cells when the drug comes, the dice's seed, and
    whether the bacteria were resistant before or are made so by the drug."""

    rate: float = Field(ge=1e-11, le=1e-6, default=4.58e-9)
    cells: float = Field(ge=1e5, le=1e10, default=2.4e8)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1943)
    story: Literal["before", "drug"] = "before"


# ── the washboard in the gravel road ──────────────────────────────────────────
# No route: the page asks the port (``simulate/washboard.ts``).


class WashboardIn(_In):
    """The page's start, bounded as the engine's ``Blade`` (``washboard_road.py``): how fast
    it goes and what holds it down, and the draw of the road the grader leaves."""

    speed_ms: float = Field(ge=0.2, le=2, default=1.2)
    mass_kg: float = Field(ge=0.1, le=1, default=0.3)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1)


# ── the clock whose pendulums are all alike ─────────────────────────────────
# No route: the page asks the port (``simulate/atomclock.ts``).


class AtomclockIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``atomic_clock.py``): one flash or
    two, how high the atoms rise above the box, cm, how many they are, how far off the microwave
    is, Hz, and the first run's seed."""

    flashes: int = Field(ge=1, le=2, default=2)
    height_cm: float = Field(ge=5, le=100, default=36.5)
    atoms: int = Field(ge=1, le=10_000_000, default=10_000)
    offset_hz: float = Field(ge=-5, le=5, default=0.3)
    seed: int = Field(ge=0, le=2**32 - 1, default=133)


# ── half a tennis court in the chest ─────────────────────────────────────────
# No route: the page asks the port (``simulate/lung.ts``).


class LungIn(_In):
    """The page's start, bounded as the engine's ``Lung`` (``branching_lung.py``): how much
    narrower each tube is than the one before, how often it has divided, whether the ends are
    cut into alveoli, and the air through the windpipe."""

    shrink: float = Field(ge=0.65, le=0.9, default=2 ** (-1 / 3))
    depth: int = Field(ge=1, le=23, default=5)
    alveoli: bool = False
    flow_ml_s: float = Field(ge=50, le=5000, default=250.0)


# ── five pins and one key ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lock.ts``).

#: One cut a pin, four to seven of them.
_Cuts = Annotated[list[Annotated[int, Field(ge=1, le=10)]], Field(min_length=4, max_length=7)]


class LockIn(_In):
    """The page's start, bounded as the engine's ``Lock`` (``pin_tumbler.py``): the depths, the
    rule for neighbouring cuts, the lock's own row and the master key's, and the key in it. That
    the rows are equally long and keep the rule stays the engine's own check."""

    depths: int = Field(ge=4, le=10, default=7)
    step: int = Field(ge=2, le=9, default=4)
    code: _Cuts
    master: _Cuts
    mastered: bool = False
    key: _Cuts


# ── nothing but triangles ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/truss.ts``).


class TrussIn(_In):
    """The page's start, bounded as the engine's ``Bridge`` (``truss_forces.py``): the pattern, the
    panels, their length and height, the load, how it stands and where, the rods' thickness and the
    rod taken out. The engine's own check (an even number of panels, the load on the bridge, a rod
    that is there) stays its own."""

    kind: Literal["warren", "pratt", "howe"] = "warren"
    panels: int = Field(ge=2, le=8, default=6)
    panel_m: float = Field(ge=1, le=20, default=5.0)
    height_m: float = Field(ge=1, le=20, default=5.0)
    load_kn: float = Field(ge=1, le=10_000, default=100.0)
    spread: Literal["one", "all"] = "one"
    at_m: float = Field(ge=0, le=160, default=15.0)
    rod_mm: float = Field(ge=10, le=500, default=100.0)
    out: int = Field(ge=0, le=31, default=0)


# ── four clocks in the sky ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gps.ts``).


class GpsIn(_In):
    """The page's start, bounded as the engine's ``Sky`` (``satellite_position.py``): where the three
    satellites stand, degrees at the Earth's middle, how much the phone's clock is fast and what is
    taken off it, ms, how far a reading scatters, ns, and the first cloud's seed."""

    left_deg: float = Field(ge=-60, le=60, default=-40.0)
    right_deg: float = Field(ge=-60, le=60, default=45.0)
    third_deg: float = Field(ge=-60, le=60, default=5.0)
    fast_ms: float = Field(ge=-5, le=5, default=3.0)
    taken_ms: float = Field(ge=-5, le=5, default=0.0)
    jitter_ns: float = Field(ge=1, le=30, default=10.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=137)


# ── the body that always gets up ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/gomboc.ts``).


class GombocIn(_In):
    """The page's start, bounded as the engine's ``Shape`` (``gomboc.py``): the flat slice
    or the solid, the slice's oval and egg and the weight on its rim, the solid's turn and
    the depth of its push."""

    figure: Literal["slice", "body"] = "body"
    oval: float = Field(ge=0, le=0.1, default=0.1)
    egg: float = Field(ge=0, le=0.04, default=0.03)
    weight: float = Field(ge=0, le=0.6, default=0.0)
    turn: float = Field(ge=0.5, le=1.5, default=1.0)
    depth: float = Field(ge=0.2, le=0.9, default=0.9)


# ── the heap that gets no steeper ────────────────────────────────────────────
# No route: the page asks the port (``simulate/sandpile.ts``).


class SandpileIn(_In):
    """The page's start, bounded as the engine's ``Heap`` and ``Grid`` (``sandpile_slope.py``):
    the heap or the grid, the dry sand's angle of repose, how high the heap is, the water's
    grip, the grid's side and its seed."""

    view: Literal["heap", "grid"] = "heap"
    repose_deg: float = Field(ge=15, le=45, default=34.0)
    height_m: float = Field(ge=0.02, le=100, default=0.5)
    cohesion_pa: float = Field(ge=0, le=5000, default=0.0)
    side: int = Field(ge=1, le=60, default=30)
    seed: int = Field(ge=0, le=2**32 - 1, default=1987)


# ── what carries a wing ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wing.ts``).


class WingIn(_In):
    """The page's start, bounded as the engine's ``Wing`` (``thin_wing.py``): the angle against
    the wind in degrees, the bend and the thickness in per cent of the chord, the wind in m/s."""

    angle_deg: float = Field(ge=-8, le=18, default=6.0)
    camber_pct: float = Field(ge=-8, le=8, default=4.0)
    thickness_pct: float = Field(ge=0, le=18, default=12.0)
    speed_m_s: float = Field(ge=10, le=100, default=30.0)


# ── against the wind in a zigzag ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/sail.ts``).


class SailIn(_In):
    """The page's start, bounded as the engine's ``Boat`` (``upwind_sailing.py``): the craft, the true
    wind in m/s, the course off the wind and the sail off the course, both in degrees."""

    craft: Literal["keelboat", "iceboat"] = "keelboat"
    wind_m_s: float = Field(ge=1, le=12, default=5.0)
    course_deg: float = Field(ge=0, le=180, default=60.0)
    boom_deg: float = Field(ge=0, le=90, default=25.0)


# ── what a car's own headwind costs ──────────────────────────────────────────
# No route: the page asks the port (``simulate/cruising.ts``).


class CruisingIn(_In):
    """The page's start, bounded as the engine's ``Car`` (``driving_energy.py``): the speed and the wind
    from ahead in km/h, the drag area in m², the mass with the driver in kg, the power besides in kW."""

    speed_km_h: float = Field(ge=10, le=200, default=50.0)
    wind_km_h: float = Field(ge=-30, le=60, default=0.0)
    drag_m2: float = Field(ge=0.3, le=1.5, default=0.65)
    mass_kg: float = Field(ge=500, le=4000, default=1800.0)
    aux_kw: float = Field(ge=0, le=8, default=0.5)


# ── what the wind gives a wheel ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/windturbine.ts``).


class WindturbineIn(_In):
    """The page's start, bounded as the engine's ``Wheel`` (``betz_limit.py``): the wind in m/s, the
    wheel across in metres, what is left of the wind behind it, the year's mean wind in m/s."""

    wind_m_s: float = Field(ge=0, le=40, default=8.0)
    diameter_m: float = Field(ge=1, le=300, default=126.0)
    rest: float = Field(ge=0, le=1, default=0.7)
    mean_m_s: float = Field(ge=1, le=15, default=6.0)


# ── sharp and blurred ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/camera.ts``).


class CameraIn(_In):
    """The page's start, bounded as the engine's ``Shot`` (``depth_of_field.py``): the camera, the
    glass in or out, the focal length on the large camera, the stop counted from f/1.4, what is
    focused on, where the person behind stands, and the widest spot that counts as sharp."""

    camera: Literal["large", "phone"] = "large"
    glass: Literal["in", "out"] = "in"
    focal_mm: float = Field(ge=20, le=135, default=85.0)
    stop: int = Field(ge=1, le=16, default=2)
    focus_m: float = Field(ge=0.7, le=100, default=2.0)
    back_m: float = Field(ge=1, le=100, default=5.0)
    sharp_mm: float = Field(ge=0.01, le=0.1, default=0.03)


# ── a lake for a battery ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/reservoir.ts``).


# ── twice as fast, four times as far ─────────────────────────────────────────
# No route: the page asks the port (``simulate/brakes.ts``).


class BrakesIn(_In):
    """The page's start, bounded as the engine's ``Cars`` (``braking_distance.py``): the slower car's
    speed and how much more the other does, km/h, the drivers' reaction, the road and the wheels."""

    slow_kmh: float = Field(ge=10, le=200, default=50.0)
    more_kmh: float = Field(ge=0, le=100, default=10.0)
    reaction_s: float = Field(ge=0, le=5, default=2.0)
    road: Literal["dry", "wet", "snow", "ice"] = "dry"
    brakes: Literal["abs", "locked"] = "abs"


# ── heat uphill ──────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/heatpump.ts``).


class HeatpumpIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``heat_pump.py``): whether it warms a
    house or is a fridge, the cold and the warm side, and the share of Carnot's limit it reaches."""

    place: Literal["house", "fridge"] = "house"
    cold_c: float = Field(ge=-25, le=20, default=-7.0)
    warm_c: float = Field(ge=25, le=70, default=35.0)
    share: float = Field(ge=0.3, le=1, default=0.38)


# ── four strokes, one of them pushes ─────────────────────────────────────────
# No route: the page asks the port (``simulate/engine.ts``).


class EngineIn(_In):
    """The page's start, bounded as the engine's ``Motor`` (``otto_cycle.py``): how many times the gas
    is squeezed, the cylinders, the flywheel's mass, and where the crank stands."""

    ratio: float = Field(ge=4, le=16, default=10.0)
    cylinders: int = Field(ge=1, le=6, default=1)
    wheel_kg: float = Field(ge=1, le=40, default=10.0)
    angle_deg: float = Field(ge=0, le=720, default=0.0)


# ── straight out of nothing but circles ──────────────────────────────────────
# No route: the page asks the port (``simulate/linkage.ts``).


class LinkageIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``straight_line_linkage.py``): whose
    linkage, Watt's long rods and his short one, the cell's long and short rods and the distance of
    its fixed pins, cm, and how far the drive has turned."""

    linkage: Literal["watt", "peaucellier"] = "watt"
    beam_cm: float = Field(ge=10, le=30, default=20.0)
    coupler_cm: float = Field(ge=4, le=20, default=10.0)
    long_cm: float = Field(ge=22, le=27, default=25.0)
    short_cm: float = Field(ge=9, le=12, default=10.0)
    pin_cm: float = Field(ge=9, le=11, default=10.0)
    turn_deg: float = Field(ge=0, le=360, default=0.0)


# ── the rocket that throws itself away ───────────────────────────────────────
# No route: the page asks the port (``simulate/staging.ts``).


class StagingIn(_In):
    """The page's start, bounded as the engine's ``Rocket`` (``rocket_stages.py``): which rocket, its
    empty tanks dropped or kept, its stages, empty weight, payload and exhaust speed."""

    rocket: Literal["model", "saturn"] = "model"
    tanks: Literal["drop", "keep"] = "drop"
    stages: int = Field(ge=1, le=4, default=3)
    structure: float = Field(ge=0.03, le=0.25, default=0.1)
    payload: float = Field(ge=0.001, le=0.2, default=0.02)
    exhaust_km_s: float = Field(ge=2, le=5, default=3.4)


# ── two lenses and the moon ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/telescope.ts``).


class TelescopeIn(_In):
    """The page's start, bounded as the engine's ``Telescope`` (``kepler_telescope.py``): Kepler's or
    Galilei's, both focal lengths, how wide the front lens is, and the eye's pupil."""

    kind: Literal["kepler", "galilei"] = "kepler"
    objective_mm: float = Field(ge=200, le=1200, default=1000)
    eyepiece_mm: float = Field(ge=5, le=50, default=25)
    aperture_mm: float = Field(ge=10, le=100, default=60)
    pupil_mm: float = Field(ge=2.5, le=8, default=4)


# ── six corners save wax ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/honeycomb.ts``).


class HoneycombIn(_In):
    """The page's start, bounded as the engine's ``Comb`` (``honeycomb_cells.py``): how the
    plane is cut, the bent cells' width and bend, and how far the bottom is pushed out. The
    engine's own check (no bend beyond the height) stays its own."""

    kind: Literal["triangle", "square", "round", "walls"] = "square"
    width_mm: float = Field(ge=3, le=9, default=5.0)
    rise_mm: float = Field(ge=0, le=8.4, default=0.0)
    raise_mm: float = Field(ge=0, le=3, default=0.0)


class ReservoirIn(_In):
    """The page's start, bounded as the engine's ``Works`` (``pumped_storage.py``): the town's
    households, what is generated over their use and by what, the upper lake in millions of m³,
    the head, the pipe's width, and how full the lake is at midnight."""

    homes: float = Field(ge=1_000, le=10_000_000, default=100_000.0)
    supply: float = Field(ge=0, le=3, default=1.15)
    source: Literal["sun", "steady"] = "sun"
    volume_mm3: float = Field(ge=0.01, le=1000, default=1.0)
    head_m: float = Field(ge=10, le=2000, default=400.0)
    pipe_m: float = Field(ge=0.5, le=20, default=3.0)
    fill: float = Field(ge=0, le=1, default=0.5)


# ── the balls that throttle the steam ────────────────────────────────────────
# No route: the page asks the port (``simulate/governor.ts``).


class GovernorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``centrifugal_governor.py``): the load, the
    valve's way closed per metre of lift, the arms' friction, the flywheel's seconds, the governor at work."""

    load: float = Field(ge=0.1, le=0.9, default=0.5)
    gain: float = Field(ge=2, le=20, default=3.0)
    friction: float = Field(ge=0, le=6, default=2.0)
    spin_up_s: float = Field(ge=2, le=20, default=4.0)
    regulated: bool = True


# ── first too cold, then too hot ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/shower.ts``).


class ShowerIn(_In):
    """The page's start, bounded as the engine's ``Shower`` (``delayed_control.py``): the pipe, the flow,
    who turns the tap, how eagerly, 1/s, and where the visitor's own hand has it, °C."""

    pipe_m: float = Field(ge=1, le=30, default=10.0)
    flow_l_min: float = Field(ge=4, le=20, default=10.0)
    hand: Literal["own", "reacts", "remembers"] = "reacts"
    eager: float = Field(ge=0.001, le=1, default=0.12)
    own_c: float = Field(ge=10, le=60, default=10.0)


# ── the crank that walks ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/strider.ts``).


class StriderIn(_In):
    """The page's start, bounded as the engine's ``Walker`` (``strandbeest_leg.py``): the thirteen
    lengths by Theo Jansen's letters, cm, and how many legs the body stands on."""

    a: float = Field(ge=1, le=200, default=38.0)
    b: float = Field(ge=1, le=200, default=41.5)
    c: float = Field(ge=1, le=200, default=39.3)
    d: float = Field(ge=1, le=200, default=40.1)
    e: float = Field(ge=1, le=200, default=55.8)
    f: float = Field(ge=1, le=200, default=39.4)
    g: float = Field(ge=1, le=200, default=36.7)
    h: float = Field(ge=1, le=200, default=65.7)
    i: float = Field(ge=1, le=200, default=49.0)
    j: float = Field(ge=1, le=200, default=50.0)
    k: float = Field(ge=1, le=200, default=61.9)
    l: float = Field(ge=1, le=200, default=7.8)  # noqa: E741 - his own letter
    m: float = Field(ge=1, le=200, default=15.0)
    legs: Literal[1, 2, 4, 6] = 6


# ── fifty times a second ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mains.ts``).


class MainsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``grid_frequency.py``): the power that drops
    out, the grid's load, its turning masses' starting time, the reserve and how long it takes, the second one."""

    missing_gw: float = Field(ge=0, le=6, default=3.0)
    load_gw: float = Field(ge=100, le=450, default=300.0)
    start_s: float = Field(ge=3, le=15, default=10.0)
    reserve_gw: float = Field(ge=0, le=6, default=3.0)
    ramp_s: float = Field(ge=2, le=30, default=30.0)
    secondary: bool = True


# ── stopping in a tenth of a second ──────────────────────────────────────────
# No route: the page asks the port (``simulate/airbag.ts``).


class AirbagIn(_In):
    """The page's start, bounded as the engine's ``Crash`` (``crash_crumple.py``): the speed, km/h, how much
    of the front crumples and how loose the belt is, m, and what holds the dummy."""

    kmh: float = Field(ge=10, le=130, default=50.0)
    crumple_m: float = Field(ge=0.02, le=1.5, default=0.45)
    slack_m: float = Field(ge=0, le=0.1, default=0.0)
    hold: Literal["belt", "bag", "none"] = "belt"


# ── how long a hall rings on ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/reverb.ts``).

_Lining = Literal["brick", "plaster", "wood", "carpet", "curtain", "felt"]


class ReverbIn(_In):
    """The page's start, bounded as the engine's ``Room`` (``room_reverberation.py``): the room in m, what
    walls, ceiling and floor are made of, the people in it and the cushions brought in."""

    length_m: float = Field(ge=2, le=60, default=30.0)
    width_m: float = Field(ge=2, le=40, default=14.0)
    height_m: float = Field(ge=2, le=30, default=12.0)
    walls: _Lining = "brick"
    ceiling: _Lining = "plaster"
    floor: _Lining = "wood"
    people: int = Field(ge=0, le=10_434, default=0)
    cushions_m2: float = Field(ge=0, le=500, default=0.0)


# ── the thread that goes round the bobbin ────────────────────────────────────
# No route: the page asks the port (``simulate/sewing.ts``).


class SewingIn(_In):
    """The page's start, bounded as the engine's ``Seam`` (``lockstitch.py``): stitch and cloth in mm, the
    needle's thread's pull against the bobbin's, stitches a minute, the bobbin's thread in m, the bobbin loose."""

    stitch: float = Field(ge=1, le=5, default=2.5)
    cloth: float = Field(ge=0.2, le=6, default=1.0)
    pull: float = Field(ge=0.25, le=1.75, default=1.0)
    rate: float = Field(ge=100, le=6000, default=1000.0)
    bobbin: float = Field(ge=10, le=100, default=50.0)
    loose: bool = True


# ── why the power goes so high ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/powerline.ts``).


class PowerlineIn(_In):
    """The page's start, bounded as the engine's ``Line`` (``high_voltage.py``): the
    voltage between two wires at the station, the town's power, the line's length and
    a wire's resistance per kilometre."""

    voltage_v: float = Field(ge=10, le=2e6, default=16_000.0)
    power_w: float = Field(ge=1, le=1e10, default=10e6)
    length_km: float = Field(ge=0.01, le=2000, default=50.0)
    ohm_per_km: float = Field(ge=0.001, le=100, default=0.1188)


# ── it says red and it is blue ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/stroop.ts``).


class StroopIn(_In):
    """The page's start, bounded as the engine's ``Reader`` (``stroop_effect.py``): the word's and the
    colour's lean, the word's first share of the attention and the time it falls in, the barrier in
    steps, and seeing and pressing."""

    word: float = Field(ge=0, le=0.6, default=0.3)
    colour: float = Field(ge=0.05, le=0.6, default=0.2)
    first: float = Field(ge=0, le=1, default=0.8)
    shift_ms: float = Field(ge=10, le=400, default=80.0)
    barrier: int = Field(ge=5, le=25, default=15)
    rest_ms: float = Field(ge=0, le=1000, default=300.0)


# ── more keys, more thinking time ────────────────────────────────────────────
# No route: the page asks the port (``simulate/choice.ts``).


class ChoiceIn(_In):
    """The page's start, bounded as the engine's ``Chooser`` (``reaction_choice.py``): how many lamps,
    how far one of them is preferred, the time with nothing to decide and what a bit costs, ms."""

    lamps: int = Field(ge=1, le=16, default=8)
    lean: float = Field(ge=0, le=1, default=0.0)
    start_ms: float = Field(ge=100, le=600, default=300.0)
    bit_ms: float = Field(ge=0, le=200, default=31.0)


# ── a boost from Jupiter ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slingshot.ts``).


class SlingshotIn(_In):
    """The page's start, bounded as the engine's ``Flyby`` (``gravity_assist.py``): how far beside
    Jupiter the probe aims, millions of km, positive behind it, how fast it comes and from where."""

    aim_mkm: float = Field(ge=-6, le=6, default=1.92)
    speed_km_s: float = Field(ge=4, le=12, default=7.6)
    angle_deg: float = Field(ge=10, le=170, default=131.0)


# ── the small stone that topples the big one ─────────────────────────────────
# No route: the page asks the port (``simulate/dominoes.ts``).


class DominoesIn(_In):
    """The page's start, bounded as the engine's ``Row`` (``domino_growth.py``): the factor from stone
    to stone, the gap in heights of the next stone, the thickness in heights, the first stone's height,
    the number of stones and the knock, in units of what the first stone needs."""

    factor: float = Field(ge=1, le=2.2, default=1.5)
    gap: float = Field(ge=0.05, le=0.95, default=0.35)
    thickness: float = Field(ge=0.05, le=0.25, default=0.125)
    first_m: float = Field(ge=0.004, le=0.05, default=0.008)
    stones: int = Field(ge=2, le=25, default=13)
    knock: float = Field(ge=0.5, le=20, default=1.5)


# ── heavy goes slowly: the muscle ────────────────────────────────────────────
# No route: the page asks the port (``simulate/muscle.ts``).


class MuscleIn(_In):
    """The page's start, bounded as its sliders: the engine's ``Setup`` (``muscle_force.py``), the weight, g,
    the weight's way over the muscle's, and how curved Hill's hyperbola is, ``a/F0``."""

    weight_g: float = Field(ge=1, le=150, default=50.0)
    gear: float = Field(ge=0.1, le=2, default=1.0)
    ratio: float = Field(ge=0.15, le=0.35, default=0.2029744779900988)


# ── work laid by: the bow ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bow.ts``).


class BowIn(_In):
    """The page's start, bounded as its sliders: the engine's ``Setup`` (``archery_bow.py``), the bow, its
    greatest force, N, how far the string is drawn, m, and the arrow, kg."""

    bow: Literal["longbow", "recurve", "compound"] = "recurve"
    force_n: float = Field(ge=60, le=300, default=170.0)
    draw_m: float = Field(ge=0.3, le=0.6, default=0.48)
    arrow_kg: float = Field(ge=0.01, le=0.06, default=0.02)


# ── the falling weight that throws ───────────────────────────────────────────
# No route: the page asks the port (``simulate/trebuchet.ts``).


class TrebuchetIn(_In):
    """The page's start, bounded as its sliders: the engine's ``Setup`` (``trebuchet.py``), the weight and
    the ball, kg, the sling, m, and the hook's angle to the beam, degrees."""

    weight_kg: float = Field(ge=3000, le=10_000, default=5160.0)
    ball_kg: float = Field(ge=10, le=100, default=50.0)
    sling_m: float = Field(ge=3, le=6, default=4.19)
    hook_deg: float = Field(ge=0, le=90, default=60.5)


# ── the boomerang that comes back ────────────────────────────────────────────
# No route: the page asks the port (``simulate/boomerang.ts``).


class BoomerangIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``boomerang_flight.py``): how fast the boomerang
    is thrown and spins, how far it leans and how far upwards it goes, its mass and its lift coefficient."""

    speed_ms: float = Field(ge=10, le=30, default=20.0)
    spin_rev_s: float = Field(ge=10, le=30, default=20.0)
    lean_deg: float = Field(ge=0, le=90, default=10.0)
    climb_deg: float = Field(ge=0, le=20, default=5.0)
    mass_g: float = Field(ge=50, le=120, default=70.0)
    lift: float = Field(ge=0, le=0.25, default=0.2)


# ── the colour that is not there ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/afterimage.ts``).


class AfterimageIn(_In):
    """The page's start, bounded as the engine's ``Stare`` (``colour_afterimage.py``): the cross's hue in
    CIELUV degrees, how long one stares at it, s, and how far the wall is one looks at then, m."""

    hue_deg: float = Field(ge=0, lt=360, default=135.0)
    stare_s: float = Field(ge=1, le=60, default=20.0)
    wall_m: float = Field(ge=0.5, le=10, default=2.0)


# ── the hoop that does not fall ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/hulahoop.ts``).


class HulahoopIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hula_hoop.py``): the hips' circles a
    second, their radius, the hoop across, its launch as a share of the beat, the body's shape."""

    beat_hz: float = Field(ge=0.5, le=3, default=2.0)
    swing_m: float = Field(ge=0.01, le=0.1, default=0.03)
    hoop_m: float = Field(ge=0.6, le=1.2, default=0.8)
    launch: float = Field(ge=0, le=2, default=1.0)
    body: Literal["hourglass", "cone", "straight"] = "hourglass"


# ── twelve fifths do not meet ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/temperament.ts``).


class TemperamentIn(_In):
    """The page's start, bounded as the engine's ``Tuning`` (``musical_tuning.py``): how the
    keyboard is tuned, the narrowing of a chain's fifths, the triad's root and the fifths laid."""

    kind: Literal["chain", "werckmeister"] = "chain"
    narrowed_ct: float = Field(ge=0, le=7, default=0.0)
    key: int = Field(ge=0, le=11, default=3)
    laid: int = Field(ge=0, le=12, default=12)


# ── the Moon brakes the day ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moonbrake.ts``).


class MoonbrakeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lunar_recession.py``): billions of
    years from now, and the tides' average friction as a share of today's."""

    at_ga: float = Field(ge=-4.42, le=16, default=0.0)
    friction: float = Field(ge=0.2, le=1.5, default=1.0)


# ── where does the sound come from? ──────────────────────────────────────────
# No route: the page asks the port (``simulate/locate.ts``).


class LocateIn(_In):
    """The page's start, bounded as the engine's ``Listening`` (``sound_location.py``): where the
    source is, where the nose points and pointed at first, the head's radius, the sound and its pitch."""

    source_deg: float = Field(ge=-180, le=180, default=40.0)
    turn_deg: float = Field(ge=-60, le=60, default=0.0)
    before_deg: float = Field(ge=-60, le=60, default=0.0)
    radius_cm: float = Field(ge=6, le=12, default=8.75)
    kind: Literal["click", "tone"] = "click"
    pitch_hz: float = Field(ge=50, le=8000, default=500.0)


# ── the star that shifts ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lensing.ts``).


class LensingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``light_bending.py``): from where one looks,
    by whose reckoning, the sun's mass, how far away, and the reader's star in the sun's radii."""

    sky: Literal["eclipse", "far"] = "eclipse"
    law: Literal["einstein", "newton"] = "einstein"
    mass: float = Field(ge=0, le=3, default=1.0)
    away_au: float = Field(ge=1, le=2000, default=1000.0)
    x: float = Field(ge=-6, le=6, default=1.4)
    y: float = Field(ge=-5.5, le=5.5, default=-1.0)


# ── the rock that flows upwards ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/waterfall.ts``).


# ── what can be left out ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/masking.ts``).


class MaskingIn(_In):
    """The page's start, bounded as the engine's ``Sound`` (``auditory_masking.py``): two tones, or
    a chord's lowest note, its strongest partials' level and their fall per octave."""

    kind: Literal["two", "chord"] = "two"
    a_hz: float = Field(ge=50, le=15_000, default=1000.0)
    a_db: float = Field(ge=0, le=90, default=80.0)
    b_hz: float = Field(ge=50, le=15_000, default=1200.0)
    b_db: float = Field(ge=0, le=90, default=50.0)
    root_hz: float = Field(ge=50, le=800, default=65.4)
    chord_db: float = Field(ge=0, le=90, default=80.0)
    fall_db: float = Field(ge=3, le=24, default=12.0)


class WaterfallIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``motion_aftereffect.py``): how
    long the water falls, then climbs, how fast the cells tire, the least difference seen."""

    down_s: float = Field(ge=0, le=600, default=30.0)
    up_s: float = Field(ge=0, le=600, default=0.0)
    tire_s: float = Field(ge=1, le=200, default=15.0)
    notice: float = Field(ge=0.01, le=0.9, default=0.25)


# ── a tap for the current ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/transistor.ts``).


class TransistorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``transistor_switch.py``): one
    transistor with a lamp or a pair, the gate's voltage, the supply and the lamp."""

    kind: Literal["one", "pair"] = "one"
    gate_v: float = Field(ge=0, le=5, default=2.6)
    supply_v: float = Field(ge=1, le=8, default=5.0)
    load_ohm: float = Field(ge=50, le=500, default=50.0)


# ── the picture one can look round ──────────────────────────────────────────
# No route: the page asks the port (``simulate/hologram.ts``).


class HologramIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hologram.py``): the eye's place, the
    piece of the film, the beam's angle and the light."""

    eye_mm: float = Field(ge=-150, le=150, default=0.0)
    away_mm: float = Field(ge=100, le=300, default=250.0)
    piece_mm: float = Field(ge=1, le=100, default=100.0)
    middle_mm: float = Field(ge=-49.5, le=49.5, default=0.0)
    beam_deg: float = Field(ge=0, le=60, default=45.0)
    light: Literal["laser", "white", "off"] = "laser"
    nm: float = Field(ge=450, le=650, default=633.0)


# ── the field that turns ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rotor.ts``).


class RotorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rotating_field.py``): the coils with a current,
    whether two wires are swapped, the load, the motor's breakdown torque and the slip it is reached at."""

    phases: int = Field(ge=1, le=3, default=3)
    swapped: bool = False
    load_nm: float = Field(ge=0, le=150, default=10.0)
    breakdown_nm: float = Field(ge=60, le=200, default=131.8)
    breakdown_slip: float = Field(ge=0.04, le=0.6, default=0.124)


# ── two lights, one movement ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/phi.ts``).


class PhiIn(_In):
    """The page's start, bounded as the engine's ``Flashes`` (``apparent_motion.py``): how much
    later the second light comes, how long each shines, how long the cell remembers, ms."""

    delay_ms: float = Field(ge=0, le=2000, default=80.0)
    flash_ms: float = Field(ge=5, le=1000, default=40.0)
    cell_ms: float = Field(ge=5, le=500, default=80.0)


# ── Greenland is not that big ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/worldmap.ts``).


class WorldmapIn(_In):
    """The page's start: the map, the piece of land that is moved, where its centre lies, degrees east and
    north (the engine holds each piece to its own bounds, ``map_projection.py``), and what is drawn beside it."""

    map: Literal["mercator", "equal_earth", "winkel"] = "mercator"
    piece: Literal["greenland", "africa", "south_america", "australia"] = "greenland"
    lon_deg: float = Field(ge=-180, le=180)
    lat_deg: float = Field(ge=-60, le=84)
    show: Literal["none", "circles", "flight"] = "none"


# ── shorter without loss ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/zip.ts``).


class ZipIn(_In):
    """The page's start, bounded as the engine's ``Choice`` (``deflate.py``): what is packed, a text
    (each language's own), Feldspar's line, one letter 300 times or drawn letters, and how many bytes
    back a pointer may reach."""

    source: Literal["text", "blah", "run", "letters"] = "text"
    back: int = Field(ge=0, le=1000, default=1000)


# ── the triangle that cannot be ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/impossible.ts``).


class ImpossibleIn(_In):
    """The page's start, bounded as the engine's ``View`` (``impossible_figure.py``): the eye turned to the
    side and up from the one spot, how thick the beams are and how far away the eye stands."""

    turn_deg: float = Field(ge=-180, le=180, default=0.0)
    tilt_deg: float = Field(ge=-45, le=45, default=0.0)
    thick_cm: float = Field(ge=6, le=20, default=12.0)
    distance_m: float = Field(ge=4, le=60, default=60.0)


# ── a hand on the wall ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/maze.ts``).


class MazeIn(_In):
    """The page's start, bounded as the engine's ``Plan`` (``maze_solving.py``): the way asked, how the maze
    is grown, its side in cells, its islands and its seed; and who walks."""

    way: Literal["out", "in", "through"] = "out"
    kind: Literal["long", "short", "even"] = "long"
    side: int = Field(ge=4, le=20, default=14)
    islands: int = Field(ge=0, le=8, default=6)
    seed: int = Field(ge=0, le=2**32 - 1, default=20)
    method: Literal["self", "hand", "pledge", "marks", "drunk", "water"] = "hand"


# ── the bang that flies along ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/boom.ts``).


class BoomIn(_In):
    """The page's start, bounded as the engine's ``Flight`` (``mach_cone.py``): how many times as fast as the
    sound around it the aeroplane flies, how high, and in which air."""

    mach: float = Field(ge=0.8, le=3, default=2.0)
    height_m: float = Field(ge=3000, le=20_000, default=18_000.0)
    air: Literal["standard", "even"] = "standard"


# ── who takes the last match ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/nim.ts``).


class NimIn(_In):
    """The page's start, bounded as the engine's ``Start`` (``nim_game.py``): the matches in the four heaps, the
    fourth empty for a game with three, what the last match does, and who begins."""

    a: int = Field(ge=1, le=15, default=3)
    b: int = Field(ge=1, le=15, default=4)
    c: int = Field(ge=1, le=15, default=5)
    d: int = Field(ge=0, le=15, default=0)
    last: Literal["wins", "loses"] = "wins"
    first: Literal["you", "page"] = "you"


# ── big stars live short lives ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/starlife.ts``).


class StarlifeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``star_lifetime.py``): the star picked, in the
    Sun's masses, and the cluster's age in millions of years."""

    mass_sun: float = Field(ge=0.08, le=55, default=1.0)
    age_myr: float = Field(ge=1, le=13_800, default=124.53)


# ── a crater far bigger than its stone ───────────────────────────────────────
# No route: the page asks the port (``simulate/crater.ts``).


class CraterIn(_In):
    """The page's start, bounded as the engine's ``Impact`` (``crater_size.py``): what the body is made of, its
    diameter, m, its speed at the ground, km/s, how steeply it comes in, degrees, and the rock it strikes."""

    stuff: Literal["iron", "stone", "ice"] = "iron"
    diameter_m: float = Field(ge=30, le=20_000, default=40.0)
    speed_km_s: float = Field(ge=5, le=72, default=10.0)
    angle_deg: float = Field(ge=15, le=90, default=45.0)
    ground: Literal["sediment", "crystalline"] = "sediment"


# ── a sheet with only one side ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/mobius.ts``).


class MobiusIn(_In):
    """The page's start, bounded as the engine's ``Strip`` (``mobius_strip.py``): the half-twists, the cut, the
    rounds made and how far the pieces are pulled apart."""

    twists: int = Field(ge=0, le=3, default=1)
    cut: Literal["none", "third", "middle"] = "none"
    way: float = Field(ge=0, le=2, default=0.0)
    apart: float = Field(ge=0, le=1, default=0.0)


# ── so close that light goes round ───────────────────────────────────────────
# No route: the page asks the port (``simulate/blackhole.ts``).


class BlackholeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``black_hole_orbits.py``): how far beside the
    hole's middle the ray is aimed, in the hole's radii, and which hole one looks at."""

    aim: float = Field(ge=0, le=8, default=3.5)
    hole: Literal["sgra", "m87"] = "sgra"


# ── gaps that Jupiter sweeps ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kirkwood.ts``).


class KirkwoodIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``kirkwood_gaps.py``): how long the test bodies'
    ellipses are and which way they lie, Jupiter's mass in Jupiters, and the body followed."""

    start_e: float = Field(ge=0, le=0.2, default=0.15)
    side: Literal["across", "same"] = "across"
    mass: float = Field(ge=0, le=2, default=1.0)
    follow_au: float = Field(ge=2.1, le=3.3, default=2.5)


# ── too fast at the edge ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/darkmatter.ts``).


class DarkmatterIn(_In):
    """The page's start, bounded as the engine's ``Model`` (``rotation_curve.py``): what holds the galaxy together,
    the stars' mass per light, the halo's speed far out and its core, and the ring that is weighed."""

    mode: Literal["seen", "halo", "law"] = "seen"
    stars: float = Field(ge=0.1, le=6, default=0.5)
    halo_km_s: float = Field(ge=0, le=200, default=100.0)
    core_kpc: float = Field(ge=0.5, le=20, default=10.0)
    ring: int = Field(ge=1, le=43, default=43)


# ── the moon that shakes its head ────────────────────────────────────────────
# No route: the page asks the port (``simulate/libration.ts``).


class LibrationIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``moon_libration.py``): the eccentricity of the
    moon's path, its axis' lean, whether the sun disturbs it, and the days gone."""

    eccentricity: float = Field(ge=0, le=0.1, default=0.0549)
    tilt_deg: float = Field(ge=0, le=15, default=6.688)
    sun: bool = True
    days: float = Field(ge=0, le=2191.5, default=0.0)


# ── the cup that empties itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/helium.ts``).


class HeliumIn(_In):
    """The page's start, bounded as the engine's ``Cup`` (``superfluid_film.py``): the helium's temperature, the cup's
    inside across and its depth, and how high the helium stands in it."""

    temp_k: float = Field(ge=1.0, le=2.5, default=1.6)
    inside_mm: float = Field(ge=2, le=30, default=10.0)
    depth_mm: float = Field(ge=20, le=100, default=50.0)
    level_mm: float = Field(ge=0, le=95, default=45.0)


# ── clear until the first grain falls ─────────────────────────────────────────
# No route: the page asks the port (``simulate/crystalgrow.ts``).


class CrystalgrowIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``supersaturation.py``): how many times the salt that
    stays dissolved, the grain's radius, nm, the water, ml, and how far the grain's growth has gone, nm."""

    times: float = Field(ge=1.05, le=1.9, default=1.4)
    seed_nm: float = Field(ge=0.3, le=20, default=2.0)
    water_ml: float = Field(ge=0.001, le=1000, default=1000.0)
    grown_nm: float = Field(ge=0, le=1000, default=0.0)


# ── lemon on the apple ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/browning.ts``).


class BrowningIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``redox_browning.py``): the kind of apple, 100 g of it
    grated, the lemon juice, ml, and the vitamin C, mg, mixed in, and the clock, min."""

    apple: Literal["fuji", "mutsu", "orin", "tsugaru", "jonagold", "kogyoku"] = "jonagold"
    juice_ml: float = Field(ge=0, le=100, default=20.0)
    powder_mg: float = Field(ge=0, le=200, default=0.0)
    minutes: float = Field(ge=0, le=120, default=0.0)


# ── red cabbage, blue cabbage ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cabbage.ts``).


class CabbageIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``natural_indicator.py``): the glass's pH, that of
    vinegar, and the dye in it, µmol/L."""

    ph: float = Field(ge=0, le=14, default=2.5)
    strength_umol_l: float = Field(ge=5, le=40, default=20.0)


# ── the clock that runs slow in flight ───────────────────────────────────────
# No route: the page asks the port (``simulate/muon.ts``).


class MuonIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``time_dilation.py``): the muons' speed as a share
    of light's, how high up they start and the share of the way flown."""

    speed: float = Field(ge=0.8, le=0.9999, default=0.9952)
    height_m: float = Field(ge=100, le=15_000, default=1917.0)
    flown: float = Field(ge=0, le=1, default=0.0)


# ── the tail that flies ahead ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/comet.ts``).


class CometIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``comet_tails.py``): the comet, the day from its
    nearest point, the dust grains' radius, µm, and the solar wind, km/s."""

    comet: Literal["halley", "erasmus"] = "halley"
    day: float = Field(ge=-80, le=80, default=30.0)
    grain_um: float = Field(ge=1, le=100, default=2.0)
    wind_km_s: float = Field(ge=80, le=800, default=400.0)


# ── why the night is black ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/nightdark.ts``).


class NightdarkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``olbers_paradox.py``): the forest or the sky; the trees
    per hectare, their trunks and the forest's depth; how the stars are strewn, the years light has been under way,
    and the seed."""

    place: Literal["forest", "sky"] = "forest"
    trees_ha: float = Field(ge=100, le=1500, default=500.0)
    trunk_cm: float = Field(ge=10, le=80, default=30.0)
    depth_m: float = Field(ge=5, le=300, default=40.0)
    stars: Literal["mean", "near", "kelvin"] = "mean"
    years: float = Field(ge=1e9, le=1e26, default=13.787e9)
    seed: int = Field(ge=0, le=2**32 - 1, default=267)


# ── a picture made of echoes ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ultrasound.ts``).


class UltrasoundIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ultrasound_image.py``): the click's pitch, what is between
    probe and skin, and the probe's line."""

    mhz: float = Field(ge=1, le=18, default=5.0)
    contact: Literal["gel", "air"] = "gel"
    line: int = Field(ge=0, le=119, default=0)


# ── a day longer than the year ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/mercury.ts``).


class MercuryIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``spin_orbit.py``): whose year and distance, the turns
    in a year, how long drawn the orbit is, where one stands and the laps gone since the farthest point."""

    body: Literal["mercury", "venus"] = "mercury"
    turns: float = Field(ge=-2, le=4, default=1.5)
    e: float = Field(ge=0, le=0.4, default=0.2056)
    place: Literal["noon", "east", "west"] = "noon"
    laps: float = Field(ge=0, le=2, default=0.0)


# ── the helper that stays behind ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/catalyst.ts``).


class CatalystIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``car_catalyst.py``): the temperature, air for each part of
    fuel over what it needs, the time in the channel and whether the wall is coated."""

    temperature_c: float = Field(ge=20, le=900, default=100.0)
    air_ratio: float = Field(ge=0.97, le=1.03, default=1.0)
    time_ms: float = Field(ge=10, le=300, default=33.0)
    wall: Literal["coated", "bare"] = "coated"


# ── the rope walker's pole ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ropewalk.ts``).


class RopewalkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``balance_walk.py``): the pole's mass, length and droop,
    and how late the reckoned walker answers."""

    pole_kg: float = Field(ge=0, le=25, default=13.0)
    pole_m: float = Field(ge=1, le=15, default=12.0)
    droop_m: float = Field(ge=0, le=2.5, default=0.0)
    delay_s: float = Field(ge=0.05, le=1.5, default=0.27)


# ── the moon that comes late ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/romer.ts``).


class RomerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``roemer_light.py``): the day after the opposition and
    the minutes the timetable allows light for the diameter of the earth's orbit."""

    day: float = Field(ge=0, le=398.88, default=0.0)
    minutes: float = Field(ge=0, le=30, default=0.0)


# ── the blue glow in the water ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/cherenkov.ts``).


class CherenkovIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cherenkov_light.py``): the electron's kinetic
    energy, the refractive index of what it flies through and the share of the drawn time passed."""

    energy_mev: float = Field(ge=0.05, le=5, default=1.0)
    index: float = Field(ge=1.3, le=2, default=1.33)
    passed: float = Field(ge=0, le=1, default=0.0)


# ── a balance of balances ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mobile.ts``).


class MobileIn(_In):
    """The page's start, bounded as the engine's ``Mobile`` (``mobile_balance.py``): the leaves A to E (g), where the
    threads hold rods 1 to 4 (cm from each rod's left end), how high the bails stand (cm) and what a centimetre of rod
    weighs (g)."""

    leaves_g: tuple[float, ...] = Field(min_length=5, max_length=5, default=(2.0, 4.0, 2.0, 3.0, 1.0))
    threads_cm: tuple[float, ...] = Field(min_length=4, max_length=4, default=(20.0, 12.0, 16.0, 3.0))
    bail_cm: float = Field(ge=2, le=12, default=6.0)
    rod_g_per_cm: float = Field(ge=0, le=0.2, default=0.0)


# ── into a twist in mid-air ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twist.ts``).


class TwistIn(_In):
    """The page's start, bounded as the engine's ``Diver`` (``twisting_somersault.py``): the somersaults a second at
    take-off, how far the arms turn (°) and in what time (s), and about how many twists they go back."""

    rate_per_s: float = Field(ge=0.5, le=1.5, default=1.0)
    swing_deg: float = Field(ge=10, le=90, default=90.0)
    swing_s: float = Field(ge=0.05, le=0.5, default=0.15)
    back_twists: float = Field(ge=0.5, le=4, default=2.0)


# ── stars twinkle, planets do not ────────────────────────────────────────────
# No route: the page asks the port (``simulate/twinkle.ts``).


class TwinkleIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``star_twinkling.py``): the disc's width (″), its
    height over the horizon (°), the opening (m) and the layer's Fried parameter (m)."""

    size_arcsec: float = Field(ge=0.005, le=66, default=40.0)
    altitude_deg: float = Field(ge=20, le=90, default=60.0)
    aperture_m: float = Field(ge=0.002, le=2, default=0.006)
    fried_m: float = Field(ge=0.25, le=1.5, default=0.4)


# ── the reaction that runs back ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/lechatelier.ts``).


class LechatelierIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``equilibrium_shift.py``): the share of its volume the
    gas is pressed to, how long the piston takes, the glass's temperature, whether it is let go, and the moment."""

    volume: float = Field(ge=0.4, le=0.9, default=0.5)
    press_s: float = Field(ge=0.2, le=10, default=0.2)
    wall_c: float = Field(ge=15, le=80, default=25.0)
    release: bool = False
    seconds: float = Field(ge=0, le=20, default=0.0)


# ── the golf ball with dents ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/golfball.ts``).


class GolfballIn(_In):
    """The page's start, bounded as the engine's ``Shot`` (``golf_ball_drag.py``): how fast, how steeply and
    with how much backspin the ball leaves the club, and whether the smooth one gets the dimpled one's lift."""

    speed_m_s: float = Field(ge=40, le=80, default=74.66)
    launch_deg: float = Field(ge=5, le=20, default=10.9)
    spin_rpm: float = Field(ge=0, le=4000, default=2686.0)
    smooth_lift: Literal["none", "same"] = "none"


# ── a gram more or less ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/weber.ts``).


# ── the same grey twice ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/samegrey.ts``).


class SamegreyIn(_In):
    """The page's start, bounded as the engine's ``Scene`` (``simultaneous_contrast.py``): two grounds
    or stripes and their greys, the patches' greys, the surround's weight and spread, a patch's height."""

    scene: Literal["grounds", "stripes"] = "grounds"
    dark: int = Field(ge=0, le=255, default=38)
    light: int = Field(ge=0, le=255, default=242)
    left: int = Field(ge=0, le=255, default=128)
    right: int = Field(ge=0, le=255, default=128)
    weight: float = Field(ge=0, le=1, default=0.092)
    spread: float = Field(ge=0.1, le=5, default=1.0)
    height: float = Field(ge=0.5, le=6, default=2.0)


# ── one tone made of many ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/timbre.ts``).


class TimbreIn(_In):
    """The page's start, bounded as the engine's ``Mix`` (``harmonic_timbre.py``): the shape whose
    partials are mixed, where they start, the lowest and highest that sound, and the pitch."""

    recipe: Literal["triangle", "square", "sawtooth"] = "square"
    phase: Literal["start", "crest", "alternate"] = "start"
    lowest: int = Field(ge=1, le=10, default=1)
    highest: int = Field(ge=1, le=10, default=1)
    pitch_hz: float = Field(ge=100, le=880, default=220.0)


class WeberIn(_In):
    """The page's start, bounded as the engine's ``Hand`` (``just_noticeable.py``): the lighter weight and
    how much more the other weighs, g, one lift's spread as a share of the weight, and the spread that is
    always there, g."""

    weight_g: float = Field(ge=1, le=5000, default=100.0)
    more_g: float = Field(ge=0.1, le=1000, default=5.0)
    spread: float = Field(ge=0.005, le=0.3, default=0.036)
    floor_g: float = Field(ge=0, le=20, default=1.9)


# ── fast when near, slow when far ────────────────────────────────────────────
# No route: the page asks the port (``simulate/areas.ts``).


# ── does falling sand weigh? ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hourglass.ts``).


class HourglassIn(_In):
    """The page's start, bounded as the engine's ``Glass`` (``hourglass_weight.py``): a chamber's radius and
    height, m, how much of the lower one the sand fills in the end, its density as it lies, kg/m³, and how
    long the upper chamber runs, s."""

    radius_m: float = Field(ge=0.01, le=0.1, default=0.0275)
    height_m: float = Field(ge=0.03, le=0.5, default=0.215)
    fill: float = Field(ge=0.05, le=0.9, default=0.3)
    density: float = Field(ge=500, le=10_000, default=5230.0)
    run_s: float = Field(ge=1, le=3600, default=1.16)


# ── ten violins, twice as loud ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/decibel.ts``).


class DecibelIn(_In):
    """The page's start, bounded as the engine's ``Players`` (``sound_level.py``): how many violins, how far
    off the listener stands, and whose rule says how many decibels are twice as loud."""

    players: int = Field(ge=1, le=100, default=1)
    distance_m: float = Field(ge=1, le=50, default=10.0)
    rule: Literal["warren", "stevens", "poulton"] = "stevens"


class AreasIn(_In):
    """The page's start, bounded as the engine's ``Orbit`` (``kepler_areas.py``): half the long axis of
    the path round the sun, au, its eccentricity, and the pieces of equal time a lap is cut into."""

    a_au: float = Field(ge=0.3, le=20, default=17.94)
    e: float = Field(ge=0, le=0.98, default=0.9673)
    parts: int = Field(ge=2, le=24, default=12)


# ── power kept in a wheel ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flywheel.ts``).


class FlywheelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flywheel_store.py``): what the ring is of, its mass
    and radius, the share of its strength the tension may reach, the train's mass and speed."""

    material: Literal["steel", "aluminium", "maraging", "carbon"] = "steel"
    ring_kg: float = Field(ge=10, le=1000, default=100.0)
    radius_m: float = Field(ge=0.3, le=1, default=0.4)
    tension: float = Field(ge=0.1, le=1, default=0.5)
    train_t: float = Field(ge=20, le=400, default=200.0)
    speed_kmh: float = Field(ge=10, le=100, default=38.0)


# ── the star that becomes a top ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/pulsar.ts``).


class PulsarIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``collapsing_star.py``): one turn of the
    core before its fall, how far it has shrunk, and the neutron star's age."""

    core_s: float = Field(ge=1, le=1000, default=100.0)
    radius_km: float = Field(ge=12, le=1350, default=1350.0)
    age_a: float = Field(ge=0, le=5000, default=0.0)


# ── light that pushes ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lightsail.ts``).


class LightsailIn(_In):
    """The page's start, bounded as the engine's ``Sail`` (``light_pressure.py``): the square sail's
    side, the craft's mass, its share of a perfect mirror's push and its tilt."""

    edge_m: float = Field(ge=10, le=150, default=100.0)
    mass_kg: float = Field(ge=50, le=500, default=100.0)
    share: float = Field(ge=0.4, le=1, default=0.9)
    tilt_deg: float = Field(ge=-90, le=90, default=35.0)


# ── the compass without a magnet ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/gyrocompass.ts``).


class GyrocompassIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gyro_compass.py``): the latitude, the wheel's
    spin, the damping, where the axle is let go, and how fast and where to its stand travels."""

    latitude_deg: float = Field(ge=0, le=90, default=47.0)
    spin_rpm: float = Field(ge=1000, le=30_000, default=20_000.0)
    damping_per_s: float = Field(ge=0, le=1, default=0.2)
    start_deg: float = Field(ge=-175, le=175, default=90.0)
    speed_kmh: float = Field(ge=0, le=2000, default=0.0)
    course_deg: float = Field(ge=0, le=360, default=0.0)


# ── the pole star will not stay ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/precession.ts``).


class PrecessionIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``axial_precession.py``): the year, the
    earth's bulge as a share of today's, and who pulls at it."""

    year: float = Field(ge=-12_000, le=28_000, default=2000.0)
    bulge: float = Field(ge=0, le=2, default=1.0)
    pull: Literal["both", "sun", "moon"] = "both"


# ── where the blow does not sting ────────────────────────────────────────────
# No route: the page asks the port (``simulate/sweetspot.ts``).


class SweetspotIn(_In):
    """The page's start, bounded as the engine's ``Rod`` (``percussion_centre.py``): its length and
    mass, a weight on it, the point where the hand feels it, and the place of the blow."""

    length_m: float = Field(ge=0.1, le=3, default=0.72)
    mass_kg: float = Field(ge=0.01, le=10, default=0.328)
    weight_kg: float = Field(ge=0, le=1000, default=0.0)
    weight_at_m: float = Field(ge=0, le=3, default=0.07)
    grip_m: float = Field(ge=0, le=3, default=0.02)
    hit_m: float = Field(ge=0, le=3, default=0.66)


# ── the beat of the ice ages ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/iceage.ts``).


class IceageIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``milankovitch_cycles.py``): thousands of
    years from 1950, the latitude, and what changes."""

    at_ka: float = Field(ge=-800, le=100, default=-240.0)
    lat_deg: float = Field(ge=0, le=90, default=65.0)
    moves: Literal["all", "tilt", "turn", "shape"] = "all"


# ── the narrower, the wider ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/uncertainty.ts``).


class UncertaintyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``slit_uncertainty.py``): what flies through the
    slit, the slit's width and the screen's distance; what the slit may be depends on what flies."""

    traveller: Literal["light", "electron", "c70"] = "light"
    slit_um: float = Field(ge=0.07, le=5000, default=5000.0)
    screen_m: float = Field(ge=0.5, le=3, default=2.0)


# No route: the page asks the port (``simulate/lithium.ts``).
class LithiumIn(_In):
    """The page's start, bounded as the engine's ``Phone`` (``lithium_cell.py``): charged or used, the
    current, the cell's resistance, and its level."""

    mode: Literal["charge", "use"] = "charge"
    current_a: float = Field(ge=0.2, le=10, default=4.0)
    resistance_ohm: float = Field(ge=0.01, le=0.2, default=0.05)
    start: float = Field(ge=0, le=1, default=0.1)


# ── scales for atoms ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/massspec.ts``).


class MassspecIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``mass_spectrometer.py``): the element that is
    weighed, the voltage, the magnet's field and the slit's width."""

    element: Literal["neon", "chlorine", "krypton", "sodium"] = "neon"
    volts: float = Field(ge=500, le=3000, default=1000.0)
    tesla: float = Field(ge=0.1, le=0.6, default=0.2)
    slit_mm: float = Field(ge=0.1, le=15, default=1.0)


# ── why the sun does not go out ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/fusion.ts``).


class FusionIn(_In):
    """The page's start, bounded as the engine's ``Core`` (``solar_fusion.py``): the temperature of the
    Sun's centre, its density and hydrogen's share of the mass."""

    temp_mk: float = Field(ge=5, le=20, default=15.7)
    density_g_cm3: float = Field(ge=10, le=200, default=162.0)
    hydrogen: float = Field(ge=0.3, le=0.75, default=0.34)


# ── two flashes, one place ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/positron.ts``).


class PositronIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``positron_tomography.py``): which sources, the
    seed that hides them, the pairs seen so far, the way to a picture, and how good the clock is."""

    scene: Literal["spot", "three", "ring"] = "spot"
    seed: int = Field(ge=0, le=4294967295, default=1)
    pairs: int = Field(ge=0, le=20000, default=1)
    way: Literal["lines", "sharp", "timed"] = "lines"
    clock_ps: float = Field(ge=20, le=600, default=179.0)


class RocheIn(_In):
    """A moon too close to its planet: the distance in planet's radii from the planet's middle."""

    planet: Literal["saturn", "jupiter", "earth"] = "saturn"
    body: Literal["loose", "firm"] = "loose"
    distance: float = Field(ge=1.1, le=4, default=3.2)
    density: float = Field(ge=300, le=4000, default=917.0)
    radius_km: float = Field(ge=1, le=500, default=200.0)


# ── three letters, one building block ────────────────────────────────────────
# No route: the page asks the port (``simulate/codon.ts``).


class CodonIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``genetic_code.py``): the strand, its start word
    kept, the letter looked at, counted from 1, and how many rounds of random codes are drawn."""

    strand: str = Field(
        pattern="^AUG[UCAG]{51,63}$", default="AUGGUGCAUCUGACUCCUGAGGAGAAGUCUGCCGUUACUGCCCUGUGGGGCAAGGUGAAC"
    )
    place: int = Field(ge=4, le=66, default=12)
    rounds: int = Field(ge=1, le=30, default=1)


# ── two coils and no wire between ────────────────────────────────────────────
# No route: the page asks the port (``simulate/transformer.ts``).


class TransformerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``coupled_coils.py``): the turns of the coil on
    the source and of the one on the lamp, the width of the iron's two gaps, and the lamp's resistance."""

    n1: float = Field(ge=1, le=10_000, default=600.0)
    n2: float = Field(ge=1, le=10_000, default=1200.0)
    gap_mm: float = Field(ge=0, le=50, default=0.0)
    load_ohm: float = Field(ge=0.1, le=1e6, default=1000.0)


class DescentIn(_In):
    """Down to the valley in fog (``gradient_descent.py``): the land, the step size, the momentum, the
    valley's stretch, and where the walk begins, which the engine holds to the land's map."""

    land: Literal["valley", "hills", "line"] = "valley"
    step: float = Field(ge=0.01, le=3, default=0.05)
    momentum: float = Field(ge=0, le=0.95, default=0.0)
    stretch: float = Field(ge=1, le=20, default=10.0)
    x: float = Field(ge=-16, le=112, default=-3.5)
    y: float = Field(ge=-34, le=46, default=2.0)


# ── the tuning fork in the watch ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/quartz.ts``).


class QuartzIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``quartz_watch.py``): a tine's length and its
    thickness along the swing, m, the temperature, °C, and how often the beat is halved."""

    length_m: float = Field(ge=0.002, le=0.006)
    thickness_m: float = Field(ge=0.0002, le=0.0006)
    temperature_c: float = Field(ge=-40, le=85)
    stages: int = Field(ge=1, le=20)


# ── red light through the finger ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/oximeter.ts``).


class OximeterIn(_In):
    """The page's start, bounded as the engine's ``Finger`` (``pulse_oximetry.py``): the arteries'
    saturation, the beat's layer of blood, the red light that gets through and the veins' share."""

    saturation: float = Field(ge=0.7, le=1, default=0.98)
    layer_mm: float = Field(ge=0.02, le=0.3, default=0.1)
    red_through: float = Field(ge=0.0001, le=0.1, default=0.02)
    veins: float = Field(ge=0, le=0.5, default=0.0)


# ── six arms from one grain of ice ───────────────────────────────────────────
# No route: the page asks the port (``simulate/snowflake.ts``).


class SnowflakeIn(_In):
    """The page's start, bounded as the engine's ``Air`` (``snow_crystal.py``): the water in every cell
    of the air, what each cell at the ice is given a step, how uneven the air is, and its draw."""

    vapour: float = Field(ge=0, le=0.8, default=0.4)
    added: float = Field(ge=0, le=0.1, default=0.0005)
    uneven_pct: int = Field(ge=0, le=50, default=0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1936)


# ── uphill first, then down ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/siphon.ts``).


class SiphonIn(_In):
    """The page's start, bounded as the engine's ``Hose`` (``siphon_flow.py``): the crest above and the
    outlet below the full tank's surface, and the height above the sea, m."""

    crest_m: float = Field(ge=0.2, le=12, default=0.5)
    fall_m: float = Field(ge=-0.1, le=2, default=0.4)
    altitude_m: float = Field(ge=0, le=12_500, default=0.0)


# ── nothing keeps warm ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thermos.ts``).


class ThermosIn(_In):
    """The page's start, bounded as the engine's ``Flask`` (``vacuum_flask.py``): the drink and the room, °C, the
    air left between the walls, Pa, silver on them or not, and what neck and stopper let through, W/K."""

    drink_c: float = Field(ge=0, le=95, default=95.0)
    room_c: float = Field(ge=0, le=40, default=20.0)
    pressure_pa: float = Field(ge=0.001, le=100_000, default=0.001)
    silvered: bool = True
    neck_w_k: float = Field(ge=0, le=0.2, default=0.035)


# ── after the best comes the middling ────────────────────────────────────────
# No route: the page asks the port (``simulate/regression.ts``).


class RegressionIn(_In):
    """The page's start, bounded as the engine's ``Crowd`` (``regression_mean.py``): how many take the two
    tests, the share picked at either end, the skill's share of the scores, what praise and blame add in
    points, whether only half of the picked are spoken to, and the draw."""

    people: int = Field(ge=100, le=1000, default=100)
    share: float = Field(ge=0.05, le=0.25, default=0.1)
    skill: float = Field(ge=0, le=1, default=0.5)
    praise: float = Field(ge=-5, le=5, default=0.0)
    blame: float = Field(ge=-5, le=5, default=0.0)
    lot: bool = False
    seed: int = Field(ge=0, le=2**32 - 1, default=1886)


# ── the bus to Mars ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mars.ts``).


class MarsIn(_In):
    """The page's start, bounded as the engine's ``Launch`` (``mars_transfer.py``): the day of the launch, counted
    from the day Mars is closest, and the push, km/s."""

    day: float = Field(ge=-200, le=800, default=0.0)
    push_km_s: float = Field(ge=2, le=6, default=2.9451732224799367)


# ── a crumb that lights up the sky ───────────────────────────────────────────
# No route: the page asks the port (``simulate/meteor.ts``).


class MeteorIn(_In):
    """The page's start, bounded as the engine's ``Meteoroid`` (``meteor_entry.py``): what the body is made of, its
    diameter, mm, its speed as it meets the air, km/s, and how steeply it comes in, degrees above the horizontal."""

    kind: Literal["stone", "carbon", "comet"] = "comet"
    diameter_mm: float = Field(ge=0.2, le=1000, default=5.0)
    speed_km_s: float = Field(ge=11, le=72, default=59.0)
    angle_deg: float = Field(ge=10, le=90, default=45.0)


# ── the star that tells how far it is ────────────────────────────────────────
# No route: the page asks the port (``simulate/cepheid.ts``).


class CepheidIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``standard_candle.py``): the star's period and the
    one the reader has, days; its mean magnitude as seen, how far that swings and the dust's part; the kind it
    is taken for; and the drawing's day."""

    period_d: float = Field(ge=1, le=130, default=31.39)
    read_d: float = Field(ge=1, le=130, default=20.0)
    seen_mag: float = Field(ge=0, le=30, default=19.4)
    range_mag: float = Field(ge=0, le=2, default=1.2)
    dust_mag: float = Field(ge=0, le=3, default=0.0)
    kind: Literal["first", "second"] = "first"
    day: float = Field(ge=0, le=1000, default=0.0)


# ── the five Lagrange points ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lagrange.ts``).


class LagrangeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lagrange_points.py``): the two bodies, how many
    times heavier the larger is, the point, and how far beside it the probe starts, in hundredths."""

    pair: Literal["earth", "jupiter", "moon"] = "earth"
    ratio: float = Field(ge=10, le=1e6, default=332_946.0487)
    point: Literal["L1", "L2", "L3", "L4", "L5"] = "L2"
    offset_pct: float = Field(ge=0, le=20, default=1.0)


# ── drops that carry whole helpings only ─────────────────────────────────────
# No route: the page asks the port (``simulate/millikan.ts``).


class MillikanIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``oil_drop.py``): the first drop's radius, µm, and
    the elementary charges on it, the voltage, and the year whose viscosity of the air the reader reckons with."""

    radius_um: float = Field(ge=1, le=2.5, default=1.54)
    units: int = Field(ge=1, le=20, default=4)
    volts: float = Field(ge=0, le=5300, default=2000.0)
    air: Literal["1936", "1913"] = "1936"


# ── to float is to fall ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/weightless.ts``).


class WeightlessIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``free_fall_cabins.py``): the cabin, the lift's
    acceleration downwards, the aeroplane's climb and the second of its flight, the rail's height and the speed on it."""

    cabin: Literal["lift", "plane", "station"] = "station"
    accel_m_s2: float = Field(ge=-3, le=9.821, default=0.0)
    climb_m_s: float = Field(ge=20, le=150, default=104.0)
    second: float = Field(ge=0, le=70, default=0.0)
    height_km: float = Field(ge=0, le=2000, default=400.0)
    speed_km_s: float = Field(ge=0, le=9, default=0.0)


# ── two on the ice and a rope ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tugofwar.ts``).


class TugofwarIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rope_pull.py``): the two masses, the rope between
    the two and the pull in it, who hauls it in, and what each of the two stands on."""

    left_kg: float = Field(ge=30, le=120, default=40.0)
    right_kg: float = Field(ge=30, le=120, default=80.0)
    gap_m: float = Field(ge=2, le=20, default=9.0)
    pull_n: float = Field(ge=1, le=1100, default=40.0)
    hauler: Literal["left", "both", "right"] = "left"
    floor_left: Literal["smooth", "skates", "shoes_ice", "wood"] = "smooth"
    floor_right: Literal["smooth", "skates", "shoes_ice", "wood"] = "smooth"


# ── the tone of two black holes ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/chirp.ts``).


class ChirpIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gravitational_chirp.py``): the two masses as the
    wave shows them here, in suns, the distance in millions of light-years, and the wave's tone now, Hz."""

    mass_1_sun: float = Field(ge=1, le=100, default=39.2)
    mass_2_sun: float = Field(ge=1, le=100, default=31.6)
    distance_mly: float = Field(ge=50, le=5000, default=1337.0)
    hz: float = Field(ge=20, le=4000, default=35.0)


# ── how chance makes an eye ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eyesteps.ts``).


class EyestepsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``eye_evolution.py``): the scene's light as a power of
    ten, whether a lens can come about, and Nilsson and Pelger's intensity of selection."""

    light_log10: float = Field(ge=4, le=8, default=6.0)
    lens: bool = True
    intensity: float = Field(ge=0.001, le=0.1, default=0.01)


# ── a clock made of two clocks ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/zircon.ts``).


class ZirconIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``uranium_lead.py``): the crystal's age, how long ago
    it lost lead and is looked at, in millions of years, and the share of the lead lost."""

    age_myr: float = Field(ge=100, le=4550, default=3000.0)
    loss_myr: float = Field(ge=0, le=4550, default=1000.0)
    lost: float = Field(ge=0, le=1, default=0.5)
    now_myr: float = Field(ge=0, le=4550, default=0.0)


# ── the star that trembles ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wobble.ts``).


class WobbleIn(_In):
    """The page's start: one of the engine's planets (``radial_velocity.py``) and the error
    of one reading of its star's speed, m/s, as ELODIE had it in 1995."""

    world: Literal["pegasi", "hd80606", "jupiter", "earth"] = "pegasi"
    error_m_s: float = Field(ge=0.05, le=100, default=13.0)


# ── the rain that comes from ahead ───────────────────────────────────────────
# No route: the page asks the port (``simulate/aberration.ts``).


class AberrationIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stellar_aberration.py``): the star, the day of the
    year, the earth's speed, km/s, and the walker's and the rain's, m/s."""

    star: Literal["eltanin", "camel", "polaris", "regulus"] = "eltanin"
    day: float = Field(ge=0, le=366, default=79.0)
    speed_km_s: float = Field(ge=0, le=45, default=29.789)
    walk_m_s: float = Field(ge=0, le=10, default=1.5)
    rain_m_s: float = Field(ge=3, le=10, default=6.5)


# ── the channel that carries the whale's song ────────────────────────────────
# No route: the page asks the port (``simulate/whalesong.ts``).


class WhalesongIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sofar_channel.py``): the water's warmth at the surface,
    °C, the source's depth, m, the angle of the ray followed, degrees, and the listener's distance, km."""

    surface_c: float = Field(ge=2, le=30, default=15.0)
    source_m: float = Field(ge=10, le=4000, default=1000.0)
    launch_deg: float = Field(ge=-15, le=15, default=8.0)
    range_km: float = Field(ge=100, le=15_000, default=1000.0)


# ── the flame behind the net ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fireflame.ts``).


class FireflameIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flame_speed.py``): methane in the air, percent by
    volume, the width of the net's holes and how long the gas has burnt."""

    methane_pct: float = Field(ge=3, le=17, default=9.5)
    hole_mm: float = Field(ge=0.3, le=8, default=0.65)
    passed_s: float = Field(ge=0, le=2, default=0.0)


# ── the shirt that shines brighter than white ───────────────────────────────
# No route: the page asks the port (``simulate/fluorescence.ts``).


class FluorescenceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fluorescent_light.py``): the thing looked at and
    the lamp's one wavelength, nm."""

    thing: Literal["shirt", "tonic", "yellow", "pink"] = "tonic"
    lamp_nm: float = Field(ge=300, le=650, default=365.0)


# ── a pinch of salt turns the flame yellow ───────────────────────────────────
# No route: the page asks the port (``simulate/flamecolour.ts``).


class FlamecolourIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``flame_colours.py``): the metal, sodium's part of
    the brightness, the panes of blue glass, and the flame's temperature, K."""

    metal: Literal["lithium", "sodium", "potassium", "calcium", "strontium", "barium", "copper", "copper_chloride"] = (
        "copper"
    )
    sodium: float = Field(ge=0, le=0.999, default=0.0)
    panes: int = Field(ge=0, le=16, default=0)
    kelvin: float = Field(ge=1500, le=2700, default=1800.0)


# ── why the octave melts together ────────────────────────────────────────────
# No route: the page asks the port (``simulate/consonance.ts``).


class ConsonanceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``consonance_beats.py``): the kind of tone, the
    interval in cents, and the lower note, Hz."""

    tone: Literal["pure", "harmonic", "stretched", "bar"] = "harmonic"
    cents: float = Field(ge=0, le=1350, default=100.0)
    lower_hz: float = Field(ge=110, le=440, default=262.0)


# ── the jet that bends ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/polarwater.ts``).


class PolarwaterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``jet_deflection.py``): the liquid, the comb's charge,
    nC, and how far beside the jet it is held, cm."""

    liquid: Literal["tap", "pure", "kerosene"] = "tap"
    charge_nc: float = Field(ge=-20, le=20, default=-20.0)
    distance_cm: float = Field(ge=3, le=15, default=4.0)


# ── the bridge that began to sway ────────────────────────────────────────────
# No route: the page asks the port (``simulate/footbridge.ts``).


class FootbridgeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``walking_bridge.py``): the people on the span, its
    damping as a share of critical, and how far the walkers' rhythms spread, Hz."""

    people: int = Field(ge=10, le=300, default=100)
    damping: float = Field(ge=0.005, le=0.2, default=0.0075)
    spread_hz: float = Field(ge=0.05, le=0.2, default=0.1)


# ── the wave from ahead that tips sideways ───────────────────────────────────
# No route: the page asks the port (``simulate/rolling.ts``).


class RollingIn(_In):
    """The page's start, bounded as the engine's ``Voyage`` (``roll_resonance.py``): the ship's speed, the waves'
    angle off the bow, their period and height, the ship's roll period and its damping as a share of critical."""

    speed_kn: float = Field(ge=0, le=25, default=8.0)
    heading_deg: float = Field(ge=0, le=60, default=0.0)
    wave_s: float = Field(ge=10.5, le=17, default=15.1)
    wave_m: float = Field(ge=0, le=15, default=8.0)
    roll_s: float = Field(ge=22, le=34, default=25.7)
    damping: float = Field(ge=0, le=0.15, default=0.03)


# ── the radio's knob ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/radio.ts``).


class RadioIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tuned_circuit.py``): the circuit's own frequency,
    kHz, and its quality."""

    dial_khz: float = Field(ge=520, le=1620, default=870.0)
    quality: float = Field(ge=20, le=500, default=100.0)


# ── the tone that carries a drop ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/soundlift.ts``).


class SoundliftIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sound_drop.py``): the liquid, the drop across when
    round, m, and the level at the wave's loud places, dB."""

    liquid: Literal["water", "ethanol", "mercury"] = "water"
    diameter_m: float = Field(ge=1e-4, le=0.004, default=0.0015)
    level_db: float = Field(ge=140, le=190, default=165.0)


# ── the satellite that lay down ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/explorer.ts``).


class ExplorerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``major_axis.py``): the body's length over its width, its
    turns a second, its first tilt, degrees, the minutes a small tilt doubles in, and the minutes run."""

    slender: float = Field(ge=0.1, le=12, default=10.57)
    spin_hz: float = Field(ge=1, le=20, default=11.0)
    tilt_deg: float = Field(ge=0.1, le=80, default=1.0)
    doubles_min: float = Field(ge=2, le=3000, default=13.4)
    minutes: float = Field(ge=0, le=43_200, default=0.0)


# ── quicksand ────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/quicksand.ts``).


class QuicksandIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quicksand_buoyancy.py``): the grains' share of the
    volume and their density, the water's push from below, who stands there, how dense and with what load."""

    solids: float = Field(ge=0, le=0.65, default=0.6)
    grain_kg_m3: float = Field(ge=2000, le=3500, default=2650.0)
    gradient: float = Field(ge=0, le=1.5, default=1.2)
    who: Literal["man", "woman"] = "man"
    body_kg_m3: float = Field(ge=950, le=1100, default=1000.0)
    load_kg: float = Field(ge=0, le=120, default=0.0)


# ── the reel that follows its thread ─────────────────────────────────────────
# No route: the page asks the port (``simulate/yoyo.ts``).


class YoyoIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pulled_reel.py``): the thread's angle over the floor,
    degrees, the hub's radius, m, the pull, N, and the friction coefficient."""

    angle_deg: float = Field(ge=0, le=90, default=20.0)
    hub_m: float = Field(ge=0.01, le=0.09, default=0.05)
    pull_n: float = Field(ge=0.5, le=8, default=1.0)
    grip: float = Field(ge=0.1, le=1, default=0.4)


# ── the wall that feels only the depth ──────────────────────────────────────
# No route: the page asks the port (``simulate/dam.ts``).


class DamIn(_In):
    """The page's start, bounded as the engine's ``Dam`` (``dam_pressure.py``): the wall's height, the water's depth,
    the wall's foot and crest, m, the share of the pressure left under it, the friction, and the lake's length, m."""

    height_m: float = Field(ge=10, le=300)
    depth_m: float = Field(ge=0, le=300)
    base_m: float = Field(ge=5, le=400)
    crest_m: float = Field(ge=0, le=30)
    uplift: float = Field(ge=0, le=1)
    friction: float = Field(ge=0.55, le=1)
    lake_m: float = Field(ge=10, le=10_000)


class HammerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dead_blow.py``): the shot's share of the head, its free
    way, m, the share of the speed a blow gives back, and the face."""

    share: float = Field(ge=0, le=0.8, default=0.37)
    gap_m: float = Field(ge=0.001, le=0.05, default=0.01)
    restitution: float = Field(ge=0.05, le=1, default=0.6)
    face: Literal["steel", "plastic", "rubber"] = "steel"


# ── the thermometer that chirps ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/cricket.ts``).


class CricketIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cricket_thermometer.py``): the temperature, °C, which
    cricket sings, and by which recipe its chirps are read."""

    temp_c: float = Field(ge=5, le=35, default=20.0)
    singer: Literal["east", "west", "riley"] = "east"
    recipe: Literal["celsius", "walker", "west", "dolbear"] = "celsius"


# ── where the vessel forks ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vessels.ts``).


class VesselsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``vessel_branching.py``): the trunk's flow, mL/min, the
    share of it into the upper branch, and the three widths, mm."""

    flow_ml_min: float = Field(ge=1, le=5, default=2.5)
    share: float = Field(ge=0.2, le=0.8, default=0.5)
    trunk_mm: float = Field(ge=0.2, le=2.5, default=1.4)
    upper_mm: float = Field(ge=0.2, le=2.5, default=0.6)
    lower_mm: float = Field(ge=0.2, le=2.5, default=0.6)


class FuelcellIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fuel_cell.py``): the current, A, how many times the
    measured cell's catalyst, the skin's resistance, mΩ, the supply's most current, A, and the cells in a row."""

    current_a: float = Field(ge=0.025, le=100)
    catalyst: float = Field(ge=0.001, le=1000)
    skin_mohm: float = Field(ge=1, le=200)
    supply_a: float = Field(ge=2, le=100)
    cells: int = Field(ge=1, le=400)


# No route: the page asks the port (``simulate/concrete.ts``).


class ConcreteIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cement_setting.py``): water to cement by mass, the wall's
    thickness, m, the air's temperature, °C, and the days the cube lies in water."""

    water: float = Field(ge=0.3, le=0.7, default=0.5)
    thick_m: float = Field(ge=0.1, le=4, default=1.0)
    air_c: float = Field(ge=5, le=35, default=20.0)
    wet_d: float = Field(ge=1, le=28, default=28.0)


# ── chain line or parabola ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/suspension.ts``).


class SuspensionIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hanging_cable.py``): the towers' distance, m, the sag as a
    share of it, the road's share of the weight, and what a metre of rope and road weigh at the lowest point, kN."""

    span_m: float = Field(ge=1, le=2000, default=2)
    sag: float = Field(ge=0.01, le=1.5, default=0.8)
    road: float = Field(ge=0, le=1, default=0)
    load_kn_m: float = Field(ge=0.01, le=500, default=0.01)


# ── flour that goes up in a flash ──────────────────────────────────────────
# No route: the page asks the port (``simulate/surface.ts``).


class SurfaceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dust_surface.py``): a grain's diameter, mm, and the
    flour, kg."""

    grain_mm: float = Field(ge=0.01, le=50, default=0.05)
    mass_kg: float = Field(ge=0.1, le=50, default=1)


# ── a fish up close, a cat from afar ───────────────────────────────────────
# No route: the page asks the port (``simulate/hybrid.ts``).


class HybridIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hybrid_image.py``): the pair of drawings, the distance
    in metres, the picture's width in centimetres, the two cut-offs in waves across it, and which layers are shown."""

    pair: Literal["fish_cat", "scowl_laugh"] = "fish_cat"
    distance_m: float = Field(ge=0.5, le=20, default=0.5)
    width_cm: float = Field(ge=4, le=40, default=8.0)
    low_cut: float = Field(ge=4, le=32, default=8.0)
    high_cut: float = Field(ge=8, le=64, default=24.0)
    show: Literal["both", "far", "near"] = "both"


# ── why a cloud becomes a disc ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/disc.ts``).


class DiscIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``star_birth_disc.py``): how many clumps of a hundred go
    round one way, what a bump gives back of the closing speed, and which cloud."""

    share_pct: int = Field(ge=50, le=100, default=80)
    bounce: float = Field(ge=0, le=1, default=0.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1)


# ── why carrots are orange ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dyecolour.ts``).


class DyecolourIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dye_colour.py``): the chain's double bonds, those of
    them in end rings, and the amount of dye, 1 for one centimetre of raw carrot."""

    bonds: int = Field(ge=3, le=15, default=3)
    rings: int = Field(ge=0, le=2, default=0)
    amount: float = Field(ge=0.05, le=3, default=1.0)


# ── the beat in the head ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tapping.ts``).


class TappingIn(_In):
    """The page's start, bounded as the engine's ``Tapper`` (``beat_keeping.py``): the beat, ms, the scatter of the
    timekeeper, per cent, and of the hand, ms, the share taken back at each click, and the tempo's error, per cent."""

    beat_ms: float = Field(ge=400, le=1500, default=700.0)
    clock_pct: float = Field(ge=0, le=10, default=4.86)
    hand_ms: float = Field(ge=0, le=20, default=5.0)
    catch: float = Field(ge=0.1, le=1, default=0.5)
    tempo_pct: float = Field(ge=-8, le=8, default=0.0)


# ── two points, one touch ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twopoint.ts``).


class TwopointIn(_In):
    """The page's start, bounded as the engine's ``Touch`` (``touch_two_point.py``): the place on the body, the gap
    between the points, mm, and how the grid of fibres lies under them, in spacings."""

    place: Literal[
        "fingertip",
        "palm",
        "forehead",
        "sole",
        "hand_back",
        "foot_back",
        "forearm",
        "lower_back",
        "thigh",
        "shoulder",
        "calf",
    ] = "fingertip"
    gap_mm: float = Field(ge=1, le=50, default=3.0)
    shift: float = Field(ge=0, lt=1, default=0.25)


# ── the missing window ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/changeblind.ts``).


class ChangeblindIn(_In):
    """The page's start, bounded as the engine's ``Search`` (``change_blindness.py``): the street's windows, how
    many of them the searcher holds across a blink, and how long a picture stands, ms."""

    things: int = Field(ge=12, le=54, default=48)
    held: int = Field(ge=1, le=10, default=5)
    shown_ms: float = Field(ge=560, le=1500, default=560.0)


# ── equal by eye ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/misjudge.ts``).


class MisjudgeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``size_illusions.py``): a wing's length and the window's
    width in lengths of the line, the wings' angle, the weight of one end's shift, how much a setting scatters and how
    many are averaged."""

    wing: float = Field(ge=0, le=0.35, default=0.25)
    angle_deg: float = Field(ge=20, le=340, default=90.0)
    sigma: float = Field(ge=0.03, le=0.15, default=0.0914)
    weight: float = Field(ge=1, le=4, default=2.83)
    scatter: float = Field(ge=0, le=0.2, default=0.04)
    tries: int = Field(ge=2, le=10, default=5)


# ── three counts, three winners ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/vote.ts``).


class VoteIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``voting_paradox.py``): how many ballots there are of
    each of the six orders of three choices, and how many voters an election by lot has, an odd number."""

    votes: list[Annotated[int, Field(ge=0, le=40)]] = Field(
        default_factory=lambda: [1, 7, 0, 7, 0, 6], min_length=6, max_length=6
    )
    voters: int = Field(ge=3, le=101, default=101)


# ── a thumb's width of sharp seeing ──────────────────────────────────────────
# No route: the page asks the port (``simulate/fovea.ts``).


class FoveaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``peripheral_vision.py``): equal letters or growing ones,
    whether their neighbours count, the distance, cm, the letters' height and spacing, mm, how many times its
    threshold a grown one is high, and where the eyes rest, mm from the middle."""

    page: Literal["even", "grown"] = "even"
    limit: Literal["size", "both"] = "size"
    distance_cm: float = Field(ge=35, le=100, default=40.0)
    letter_mm: float = Field(ge=1, le=10, default=3.0)
    spacing_mm: float = Field(ge=12, le=40, default=20.0)
    times: float = Field(ge=1.2, le=2.5, default=2.0)
    gaze_x_mm: float = Field(ge=-60, le=60, default=0.0)
    gaze_y_mm: float = Field(ge=-40, le=40, default=0.0)


# ── caraway and mint, mirrored ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/mirrormolecule.ts``).


class MirrormoleculeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mirror_molecules.py``): the molecule on
    the left, its mirror image or a copy on the right, and how the right one is turned, °."""

    molecule: Literal["carvone", "alanine", "glycine"] = "carvone"
    right: Literal["mirror", "copy"] = "mirror"
    turn_deg: float = Field(ge=-180, le=180, default=0.0)
    tilt_deg: float = Field(ge=-90, le=90, default=0.0)
    roll_deg: float = Field(ge=-180, le=180, default=0.0)


# ── why the shrew is always eating ───────────────────────────────────────────
# No route: the page asks the port (``simulate/shrew.ts``).


class ShrewIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``body_warmth.py``): the animal's mass, kg, the air, °C, its
    coat against the average mammal's, the share of fat, and the hours it sleeps cold."""

    mass_kg: float = Field(ge=0.0018, le=6000, default=0.008)
    air_c: float = Field(ge=-20, le=30, default=10.0)
    fur: float = Field(ge=0.5, le=3, default=1.0)
    fat: float = Field(ge=0.02, le=0.3, default=0.1)
    cold_h: float = Field(ge=0, le=12, default=0.0)


# ── circles riding on circles ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/epicycles.ts``).


class EpicyclesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fourier_epicycles.py``): one of its lines, and how many of
    its circles are used, the largest first."""

    shape: Literal["square", "star", "heart", "eight"] = "square"
    circles: int = Field(ge=1, le=200, default=5)


# ── the egg in the sheet ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eggcatch.ts``).


class EggcatchIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``catching_egg.py``): what stops the egg, its speed, m/s, the
    catcher's way, m, the egg's mass, g, and the force that breaks it, N."""

    catcher: Literal["wall", "sheet", "hands"] = "sheet"
    speed_ms: float = Field(ge=0.2, le=35, default=10.0)
    give_m: float = Field(ge=0, le=1, default=0.4)
    mass_g: float = Field(ge=40, le=80, default=59.0)
    break_n: float = Field(ge=25, le=70, default=45.2)


# ── the spinner in the hand ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spinner.ts``).


class SpinnerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hand_spinner.py``): each weight, g, its distance from the
    axle, mm, the flick, turns a minute, the air, kPa, the bearing's braking against the measured one, and the time in
    which the hand turns over, s."""

    weight_g: float = Field(ge=2, le=40, default=12.0)
    distance_mm: float = Field(ge=22, le=45, default=28.0)
    start_rpm: float = Field(ge=100, le=3000, default=1050.0)
    air_kpa: float = Field(ge=0, le=101.325, default=101.325)
    bearing: float = Field(ge=0.25, le=3, default=1.0)
    turn_s: float = Field(ge=0.2, le=2, default=0.5)


# ── the clicks of a Geiger counter ───────────────────────────────────────────
# No route: the page asks the port (``simulate/geiger.ts``).


class GeigerIn(_In):
    """The page's start, bounded as the engine's ``Counter`` (``geiger_statistics.py``): particles a second at the
    counter, its dead time, ms, and the first minute's seed."""

    rate_s: float = Field(ge=0.5, le=20, default=2.0)
    dead_ms: float = Field(ge=0, le=200, default=0.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1910)


# ── the white ring in the tube ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/whitering.ts``).


class WhiteringIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``graham_ring.py``): the pressure of the ammonia and
    of the hydrogen chloride at their ends, hPa, and the tube's length, cm."""

    nh3_hpa: float = Field(ge=0.3, le=700, default=490.0)
    hcl_hpa: float = Field(ge=0.3, le=700, default=220.0)
    length_cm: float = Field(ge=20, le=200, default=100.0)


# ── yellow without yellow ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/metamer.ts``).


class MetamerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``colour_metamers.py``): the thing or the single wavelength,
    nm, to match, the eye and its cones, and the levels of the screen's red, green and blue lamp."""

    target: Literal["yellow", "orange", "blue", "white", "pure"] = "yellow"
    nm: float = Field(ge=440, le=660, default=580.0)
    eye: Literal["all", "no_l", "no_m", "no_s"] = "all"
    red: float = Field(ge=0, le=1, default=0.7)
    green: float = Field(ge=0, le=1, default=0.2)
    blue: float = Field(ge=0, le=1, default=0.3)


class HelicopterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``helicopter_tail.py``): what holds the cabin and whether the
    engine runs, the mass, kg, the tail rotor's lever arm, m, and its push, N."""

    layout: Literal["tail", "stopped", "pair"] = "tail"
    drive: Literal["engine", "none"] = "engine"
    mass_kg: float = Field(ge=600, le=1270)
    arm_m: float = Field(ge=4, le=7)
    push_n: float = Field(ge=0, le=1200)


# ── the ball that does not tumble ────────────────────────────────────────────
# No route: the page asks the port (``simulate/spiralpass.ts``).


class SpiralpassIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``spinning_football.py``): the speed, m/s, the launch, °, the
    spin, turns a minute, the nose above the path, °, and whether there is air."""

    speed_m_s: float = Field(ge=10, le=30, default=27.4)
    launch_deg: float = Field(ge=10, le=60, default=30.0)
    spin_rpm: float = Field(ge=0, le=1000, default=600.0)
    tilt_deg: float = Field(ge=0, le=15, default=0.0)
    air: bool = True


# ── the bow that sticks and slips ────────────────────────────────────────────
# No route: the page asks the port (``simulate/bowedstring.ts``).


class BowedstringIn(_In):
    """The page's start, bounded as the engine's ``Bowing`` (``bowed_string.py``): the bow's speed, m/s, its distance from
    the bridge as a share of the string, and the force it is pressed with, N."""

    speed_m_s: float = Field(ge=0.02, le=0.2, default=0.05)
    place: float = Field(ge=0.04, le=0.18, default=0.1)
    force_n: float = Field(ge=0.01, le=10, default=0.3)


# ── a coil that sings ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lightningrod.ts``).


class LightningrodIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lightning_protection.py``): the ball's radius, how many
    rods, how high they and the house are, and where the leader comes down, m."""

    radius_m: float = Field(ge=20, le=60, default=45.0)
    rods: int = Field(ge=0, le=4, default=1)
    rod_m: float = Field(ge=0.5, le=15, default=3.0)
    house_m: float = Field(ge=4, le=20, default=10.0)
    leader_m: float = Field(ge=-50, le=50, default=25.0)


# No route: the page asks the port (``simulate/loudspeaker.ts``).


class LoudspeakerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``loudspeaker_coil.py``): the amplifier's voltage, V, the tone,
    Hz, whether the driver sits in a box or in a wall, the box's volume, L, and the magnet against the driver's own."""

    volts: float = Field(ge=0.5, le=20, default=2.83)
    tone_hz: float = Field(ge=20, le=500, default=50.0)
    mount: Literal["box", "wall"] = "box"
    box_l: float = Field(ge=5, le=200, default=20.0)
    magnet: float = Field(ge=0.4, le=2, default=1.0)


# ── the card without a battery ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rfid.ts``).


class RfidIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rfid_card.py``): how far the card is, cm, its tilt, °, the
    reader's loop, its radius in cm, its ampere-turns, whether the card has its capacitor, and what that tunes it to, MHz."""

    distance_cm: float = Field(ge=0, le=100, default=15.0)
    tilt_deg: float = Field(ge=0, le=90, default=0.0)
    loop_cm: float = Field(ge=1, le=200, default=5.0)
    amp_turns: float = Field(ge=0.01, le=1000, default=0.4)
    circuit: Literal["tuned", "bare"] = "tuned"
    tuned_mhz: float = Field(ge=5, le=40, default=15.0)


# ── a click at the dark exit ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twoways.ts``).


class TwowaysIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mach_zehnder.py``): what the first mirror lets through, %,
    how much later way 2 is, °, the way something stands in, and the first run's seed."""

    through_pct: float = Field(ge=50, le=95, default=50.0)
    phase_deg: float = Field(ge=0, le=360, default=0.0)
    blocked: Literal["none", "one", "two"] = "none"
    seed: int = Field(ge=0, le=2**32 - 1, default=1240)


# ── seeing without light ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/electronmicroscope.ts``).


class ElectronmicroscopeIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``electron_wave_microscope.py``): the thing looked at, the
    light's colour, nm, the electrons' voltage, kV, how far their lens is open, mrad, and which lens it is."""

    specimen: Literal["hair", "blood", "bacterium", "flu", "mosaic", "dna", "atoms"] = "flu"
    light_nm: float = Field(ge=380, le=750, default=550.0)
    kilovolts: float = Field(ge=20, le=400, default=100.0)
    opening_mrad: float = Field(ge=1, le=40, default=6.6)
    lens: Literal["round", "corrected"] = "round"


# ── feeling out atoms ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stm.ts``).


class StmIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``scanning_tunnel.py``): what is kept steady, the set
    current, nA, the wall between needle and copper, eV, the share of the error the control corrects, and the needle's
    line and point in the picture."""

    mode: Literal["current", "height"] = "current"
    set_na: float = Field(ge=0.01, le=5, default=1.0)
    wall_ev: float = Field(ge=4, le=6, default=5.0)
    gain: float = Field(ge=0.05, le=2.2, default=0.5)
    line: int = Field(ge=0, le=71, default=27)
    column: int = Field(ge=0, le=95, default=48)


# ── the wind makes the day longer ────────────────────────────────────────────
# No route: the page asks the port (``simulate/daylength.ts``).


class DaylengthIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``earth_spin.py``): the day of the year and the strength
    of all winds against an ordinary year's."""

    day: float = Field(ge=1, lt=366, default=1.0)
    strength: float = Field(ge=0, le=2, default=1.0)


# No route: the page asks the port (``simulate/countersteer.ts``).


class CountersteerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``motorbike_lean.py``): the machine, its speed and the
    push on its bars, N·m."""

    machine: Literal["motorbike", "bicycle"] = "motorbike"
    speed_m_s: float = Field(ge=4, le=22, default=20.0)
    push_n_m: float = Field(ge=0.01, le=50, default=12.7)


# ── cooling with light ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lasercooling.ts``).


class LasercoolingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``laser_cooling.py``): the atom, the laser's tuning in
    line widths beside the line, one beam's strength over the saturation intensity."""

    atom: Literal["rubidium", "sodium"] = "rubidium"
    detuning: float = Field(ge=-2, le=2, default=0.0)
    power: float = Field(ge=0.02, le=1, default=0.1)


# No route: the page asks the port (``simulate/spindryer.ts``).


class SpindryerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``spin_dryer.py``): how the tub sits, the spin speed, turns a
    minute, the wash on one side, kg, the springs, kN/m, the damping, the feet's friction and the tub's mass, kg."""

    mount: Literal["bolted", "springs"] = "springs"
    rpm: float = Field(ge=0, le=1600, default=1400.0)
    unbalance_kg: float = Field(ge=0, le=3, default=0.5)
    stiffness_kn_m: float = Field(ge=1, le=100, default=10.0)
    damping: float = Field(ge=0.02, le=2, default=0.1)
    friction: float = Field(ge=0.05, le=1.5, default=0.3)
    tub_kg: float = Field(ge=10, le=100, default=40.0)


# ── weighed by a wire ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/straingauge.ts``).


class StraingaugeIn(_In):
    """The page's start, bounded as the engine's ``Scale`` (``wheatstone_strain.py``): who stands on it, kg, how many of the
    four resistances are gauges, the bar's thickness, mm, the bridge's temperature, °C, and the share R2 is trimmed by."""

    mass_kg: float = Field(ge=0, le=200, default=0.0)
    gauges: Literal[1, 2, 4] = 4
    thick_mm: float = Field(ge=8, le=16, default=9.0)
    temp_c: float = Field(ge=0, le=40, default=20.0)
    trim: float = Field(ge=-0.003, le=0.003, default=0.0)


# ── the particle that goes through the earth ─────────────────────────────────
# No route: the page asks the port (``simulate/neutrino.ts``).


class NeutrinoIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``neutrino_detector.py``): the water that counts, t, the least
    energy of a struck electron that is seen, MeV, whether the neutrinos change their kind, and the first run's seed."""

    water_t: float = Field(ge=100, le=200_000, default=22_500.0)
    least_mev: float = Field(ge=0, le=14, default=3.5)
    change: Literal["measured", "none"] = "measured"
    seed: int = Field(ge=0, le=2**32 - 1, default=1987)


# ── floating on current ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/maglev.ts``).


class MaglevIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``inductrack_levitation.py``): the car's mass, t, the time in
    which a coil's current falls to 37 %, ms, and a wave of the magnets, m."""

    mass_t: float = Field(ge=10, le=100, default=40.0)
    decay_ms: float = Field(ge=10, le=200, default=80.0)
    wave_m: float = Field(ge=0.2, le=0.8, default=0.5)


# ── the voice in helium ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/heliumvoice.ts``).


class HeliumvoiceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``voice_helium.py``): the gas in the breath and its share, %,
    the vowel, and how often the vocal folds beat, Hz."""

    gas: Literal["helium", "sf6"] = "helium"
    share_pct: float = Field(ge=0, le=100, default=50.0)
    vowel: Literal["a", "e", "i", "o", "u"] = "a"
    pitch_hz: float = Field(ge=60, le=300, default=120.0)


# ── how a protein finds its shape ────────────────────────────────────────────
# No route: the page asks the port (``simulate/folding.ts``).


class FoldingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``protein_folding.py``): the thread by its beads, the
    temperature in units of one contact's energy, the draw, and the amino acids of the real protein."""

    beads: Literal[4, 8, 13, 20] = 20
    temperature: float = Field(ge=0.1, le=2, default=0.45)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=4)
    residues: int = Field(ge=20, le=150, default=100)


# ── why the clarinet sounds so low ───────────────────────────────────────────
# No route: the page asks the port (``simulate/clarinet.ts``).


class ClarinetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``reed_clarinet.py``): the clarinet's length, m, the pressure
    in the mouth over the one that shuts the reed, and how wide the reed's slit is."""

    length_m: float = Field(ge=0.2, le=0.7, default=0.6)
    blow: float = Field(ge=0.1, le=1.2, default=0.6)
    opening: float = Field(ge=0.1, le=0.5, default=0.4)


# ── where noise comes round the corner ───────────────────────────────────────
# No route: the page asks the port (``simulate/noisewall.ts``).


class NoisewallIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sound_barrier_wall.py``): what drives past and how fast,
    km/h, the wall's height, the road's and the ear's distance from it, and the ear's height, m."""

    vehicle: Literal["lorry", "car"] = "lorry"
    speed_kmh: float = Field(ge=30, le=80, default=80.0)
    wall_m: float = Field(ge=1, le=8, default=3.0)
    road_m: float = Field(ge=3, le=14, default=8.0)
    behind_m: float = Field(ge=3, le=24, default=20.0)
    ear_m: float = Field(ge=1, le=12, default=1.6)


# ── the bay that swings with the tide ────────────────────────────────────────
# No route: the page asks the port (``simulate/fundy.ts``).


class FundyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tidal_bay.py``): the bay's length, km, and depth, m, how
    long it takes to slosh down to 1/e, h, and whether the tide comes twice or once a day."""

    length_km: float = Field(ge=50, le=800, default=375.0)
    depth_m: float = Field(ge=20, le=300, default=100.0)
    fade_h: float = Field(ge=5, le=60, default=21.0)
    tide: Literal["twice", "once"] = "twice"


# ── the well that flows by itself ────────────────────────────────────────────
# No route: the page asks the port (``simulate/wellwater.ts``).


class WellwaterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``artesian_well.py``): the well's distance from the rain's
    hill, km, what is taken from it, l/s, and how easily the sand lets water through, m/s."""

    place_km: float = Field(ge=0.5, le=9.5, default=5.0)
    take_l_s: float = Field(ge=0, le=60, default=10.0)
    sand_m_s: float = Field(ge=1e-5, le=1e-3, default=1e-4)


# ── light from a crystal ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/led.ts``).


class LedIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``led_light.py``): the supply's voltage, the diode looked
    at, the fifth one's band gap in eV, the current that counts as lit in mA, and whose voltages the line is laid through."""

    supply_v: float = Field(ge=0, le=5)
    diode: Literal["infrared", "red", "green", "blue", "own"]
    own_gap_ev: float = Field(ge=1, le=3.5)
    glow_ma: float = Field(ge=0.001, le=1)
    readings: Literal["model", "diode", "circuit"]


class InrushIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``filament_inrush.py``): the lamp, W, the share of its
    diameter the thin place has lost, how long the voltage takes to rise, s, and how hot the wire is before, K."""

    power_w: Literal[10, 100, 500, 1000]
    thinner: float = Field(ge=0, le=0.5)
    ramp_s: float = Field(ge=0, le=2)
    start_k: float = Field(ge=293, le=2000)


class HallIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hall_effect.py``): the strip, the current, A, the field
    away from the reader, mT, and the strip's thickness, µm."""

    strip: Literal["copper", "zinc", "n_germanium", "p_germanium"]
    current_a: float = Field(ge=0.0001, le=20)
    field_mt: float = Field(ge=-300, le=300)
    thickness_um: float = Field(ge=5, le=1000)


# ── the note the bell does not have ──────────────────────────────────────────
# No route: the page asks the port (``simulate/churchbell.ts``).


class ChurchbellIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bell_partials.py``): the bell, how many semitones higher
    it sounds, whether only the three partials that make its strike note do, and the time since the stroke, s."""

    bell: Literal["ipswich", "berlin", "freiburg"] = "ipswich"
    shift: float = Field(ge=-12, le=24, default=0.0)
    only_three: bool = False
    time_s: float = Field(ge=0, le=10, default=0.0)


class CopierIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``xerography.py``): the drum's voltage in the dark, the
    light under white paper, mJ/m², the developer's bias, V, and the photoconductor's thickness, µm. No route: the page
    asks the port (``simulate/copier.ts``)."""

    charge_v: float = Field(ge=0, le=900, default=700.0)
    light_mj: float = Field(ge=0, le=20, default=8.0)
    bias_v: float = Field(ge=0, le=400, default=150.0)
    layer_um: float = Field(ge=10, le=40, default=25.0)


class IslandsIn(_In):
    """The page's start, bounded as the engine's ``Island`` (``island_biogeography.py``): its area, km², its distance from
    the mainland, km, and the seed of the first story. No route: the page asks the port (``simulate/islands.ts``)."""

    area_km2: float = Field(ge=0.1, le=10_000, default=10.0)
    distance_km: float = Field(ge=0, le=300, default=50.0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1963)


class FireflyIn(_In):
    """The page's start, bounded as the engine's ``Swarm`` (``firefly_sync.py``): how many fireflies, the push of all a
    firefly sees together, the bend of her rise, how far she sees in per cent of the way across the meadow, and the
    seed of the start. No route: the page asks the port (``simulate/firefly.ts``)."""

    count: int = Field(ge=2, le=1000)
    push: float = Field(ge=0, le=0.5)
    bend: float = Field(ge=0, le=5)
    reach_pct: float = Field(ge=2, le=100)
    seed: int = Field(ge=0, le=2**32 - 1)


class GeckoIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gecko_foot.py``): the tips the sole is divided into, the
    load on the gecko, kg, and how many of a hundred tips touch."""

    tips: float = Field(ge=1, le=1e10)
    load_kg: float = Field(ge=0, le=5)
    touching_pct: float = Field(ge=1, le=100)


class LeafIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``photosynthesis_light.py``): where the leaf grew, the
    photons that reach it, µmol/(m²·s), and for how many hours a day."""

    kind: Literal["sun", "shade"]
    light_umol: float = Field(ge=0, le=2000)
    hours: float = Field(ge=0, le=24)


# ── the code with a hole in it ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/qrcode.ts``).


class QrcodeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``error_correcting_qr.py``): the text, the level, the blot's
    middle and radius in modules, and whether the reader is told where the blot lies."""

    text: str = Field(max_length=14, default="staunlabor.app")
    level: Literal["L", "M", "Q", "H"] = "H"
    x: float = Field(ge=0, le=25, default=15.0)
    y: float = Field(ge=0, le=25, default=13.0)
    radius: float = Field(ge=0, le=13, default=5.0)
    known: bool = False


class AntibodyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``clonal_selection.py``): the cuts of a key, the hours a
    division takes, how many fitting cells are enough, how many times as many wait at a second meeting, and the seed of
    the first germ. No route: the page asks the port (``simulate/antibody.ts``)."""

    cuts: int = Field(ge=3, le=6)
    division_h: float = Field(ge=4, le=24)
    needed: float = Field(ge=1e4, le=1e9)
    memory: float = Field(ge=1, le=1000)
    germ: int = Field(ge=0, le=2**32 - 1)


# ── how often must one listen? ───────────────────────────────────
# No route: the page asks the port (``simulate/sampling.ts``).


class SamplingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tone_sampling.py``): the tone and the samples a second, Hz,
    the bits a value is written with, and whether a filter takes out first what the numbers cannot hold."""

    tone_hz: int = Field(ge=500, le=12_000, default=7_000)
    rate_hz: int = Field(ge=4_000, le=44_100, default=8_000)
    bits: int = Field(ge=1, le=16, default=16)
    filtered: bool = False


# ── which machine pays more ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bandit.ts``).


# ── the house on cushions ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/baseisolation.ts``).


class BaseisolationIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quake_isolation.py``): the quake's number, its strength in g,
    the beats of the ground, the house and the bearings, s, and the bearings' damping."""

    seed: int = Field(ge=1, le=9999, default=8)
    strength_g: float = Field(ge=0.05, le=0.6, default=0.3)
    ground_s: float = Field(ge=0.2, le=3, default=0.4)
    house_s: float = Field(ge=0.2, le=1.5, default=0.5)
    bearing_s: float = Field(ge=1.5, le=4, default=2.5)
    bearing_damping: float = Field(ge=0.02, le=0.3, default=0.15)


# ── flip, mirror, find ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/grover.ts``).


class GroverIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``grover_search.py``): the qubits, how many boxes are full,
    the first full one's number, the rounds already done, and the first measurement's seed."""

    qubits: int = Field(ge=2, le=20, default=4)
    hits: int = Field(ge=1, le=3, default=1)
    box: int = Field(ge=1, le=2**20, default=11)
    rounds: int = Field(ge=0, le=5000, default=0)
    seed: int = Field(ge=0, le=2**32 - 1, default=1996)


# No route: the page asks the port (``simulate/igloo.ts``).


class IglooIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``igloo_warmth.py``): the air outside, °C, the people, the lamp,
    W, the wall when built, cm, its density, kg/m³, and the floor across, m."""

    outside_c: float = Field(ge=-50, le=-5, default=-40.0)
    people: int = Field(ge=0, le=5, default=2)
    lamp_w: float = Field(ge=0, le=1500, default=600.0)
    wall_cm: float = Field(ge=5, le=60, default=15.0)
    density: float = Field(ge=200, le=917, default=400.0)
    floor_m: float = Field(ge=2.5, le=5, default=3.0)


# ── what makes something tick ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ticking.ts``).
class TickingIn(_In):
    """The page's start, bounded as the engine (``relaxation_ticker.py``): the flasher's battery, V, its two resistors,
    kΩ, its store, µF, the thresholds, V, the pulses a minute, then van der Pol's mu and where his swing starts."""

    supply_v: float = Field(ge=1, le=24)
    fill_kohm: float = Field(ge=1, le=1000)
    store_uf: float = Field(ge=1, le=1000)
    upper_v: float = Field(ge=1, le=24)
    lower_v: float = Field(ge=0.5, le=23.5)
    drain_kohm: float = Field(ge=1, le=1000)
    pulses_per_min: float = Field(ge=0, le=200)
    mu: float = Field(ge=0, le=20)
    start_x: float = Field(ge=0.01, le=5)


# ── the padlock anyone can close ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/padlock.ts``).


class PadlockIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``public_key.py``): the two secret primes, the number locked
    up, the digits of the burglar's lock and of the long one."""

    p: int = Field(ge=11, le=97, default=61)
    q: int = Field(ge=11, le=97, default=53)
    m: int = Field(ge=0, le=9408, default=65)
    digits: int = Field(ge=4, le=15, default=12)
    length: int = Field(ge=50, le=617, default=200)


class BanditIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``learning_bandit.py``): the two machines' chances to pay a
    point for a coin, the coins, how many go into each machine to test it, and the players' seed."""

    chance_a: float = Field(ge=0.01, le=0.99, default=0.6)
    chance_b: float = Field(ge=0.01, le=0.99, default=0.4)
    coins: int = Field(ge=10, le=1000, multiple_of=2, default=100)
    tries: int = Field(ge=0, le=500, default=3)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1933)


class AsteroidIn(_In):
    """The page's start, bounded as the engine's ``Nudge`` (``asteroid_deflection.py``): the whole years between the hit
    and the meeting, the probe's mass, kg, the asteroid's width, m, and how many times the probe's momentum the push is.
    No route: the page asks the port (``simulate/asteroid.ts``)."""

    years: float = Field(ge=1, le=50, multiple_of=1, default=10.0)
    probe_kg: float = Field(ge=100, le=10_000, default=579.4)
    size_m: float = Field(ge=50, le=1000, default=150.0)
    beta: float = Field(ge=1, le=6, default=2.1)


# ── what a jet engine pushes against ─────────────────────────────────────────
# No route: the page asks the port (``simulate/jetengine.ts``).
class JetengineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``jet_reaction.py``): how many times as much air goes round the core
    as through it, the flight speed, km/h, and the fuel, kg/s."""

    bypass: float = Field(ge=0, le=15)
    speed_km_h: float = Field(ge=0, le=1000)
    fuel_kg_s: float = Field(ge=0.2, le=1.2)


# ── the pipe that beats copper ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/heatpipe.ts``).
class HeatpipeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``heat_pipe.py``): the pipe, the chip's heat, W, how far the hot
    end is raised, degrees, and the pipe's temperature, °C."""

    pipe: Literal["wide", "thin"] = "wide"
    heat_w: float = Field(ge=1, le=160, default=40.0)
    tilt_deg: float = Field(ge=-90, le=90, default=0.0)
    temp_c: float = Field(ge=20, le=100, default=60.0)


# ── sweating in hot air ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wetbulb.ts``).


class WetbulbIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``wet_bulb.py``): the air, °C, its relative humidity, %, the
    heat the body makes, W, the skin, °C, and the most it can sweat, L/h."""

    air_c: float = Field(ge=20, le=55, default=35.0)
    humidity_pct: float = Field(ge=5, le=100, default=40.0)
    heat_w: float = Field(ge=60, le=400, default=159.0)
    skin_c: float = Field(ge=33, le=39, default=35.0)
    sweat_l_h: float = Field(ge=0.1, le=1.5, default=0.5)


class SwellIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``wave_dispersion.py``): the storm's distance, km, the days
    since, the longest swell, s, the hours between the readings; the period of the set close up, s, and its waves. No
    route: the page asks the port (``simulate/swell.ts``)."""

    distance_km: float = Field(ge=500, le=15_000)
    days: float = Field(ge=0, le=60)
    longest_s: float = Field(ge=12, le=22)
    gap_h: float = Field(ge=6, le=96)
    period_s: float = Field(ge=8, le=22)
    set_waves: float = Field(ge=5, le=20)


# ── the hob that stays cold ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/inductionhob.ts``).


class InductionhobIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``induction_cooker.py``): the metal of the pan's bottom, its
    thickness, mm, how far it is above the coil, mm, the coil's frequency, kHz, and the power asked for, W."""

    metal: Literal["steel", "magnetic", "stainless", "aluminium", "copper"] = "steel"
    thickness_mm: float = Field(ge=0.001, le=20, default=3.0)
    gap_mm: float = Field(ge=4, le=100, default=5.0)
    khz: float = Field(ge=10, le=200, default=24.0)
    asked_w: float = Field(ge=50, le=5000, default=1800.0)


# ── falling twice, braking twice ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/parachute.ts``).


class ParachuteIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``parachute_jump.py``): the height of the start, m, the mass with
    the gear, kg, the area in the wind, m², where the canopy opens, m, how long it takes, s, and its diameter, m."""

    height_m: float = Field(ge=1000, le=40_000, default=4000.0)
    mass_kg: float = Field(ge=40, le=200, default=90.0)
    area_m2: float = Field(ge=0.3, le=1.5, default=1.0)
    opening_m: float = Field(ge=300, le=8000, default=1000.0)
    inflate_s: float = Field(ge=0, le=6, default=3.0)
    canopy_m: float = Field(ge=5, le=12, default=8.5)


# ── the tower the wind has drawn ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/towershape.ts``).


class TowershapeIn(_In):
    """The page's start, bounded as the engine's ``Tower`` (``tower_shape.py``): one's own tower or the real one, the own
    one's widths, m, its curve and whether the missing part above the top is reckoned in, the wind, and the cut, m."""

    shape: Literal["own", "eiffel"] = "own"
    top_m: float = Field(ge=1, le=30, default=10.0)
    base_m: float = Field(ge=40, le=160, default=107.0)
    bow: float = Field(ge=-2, le=6, default=0.0)
    tip: bool = False
    wind: Literal["even", "growing"] = "even"
    level_m: float = Field(ge=0, le=260, default=60.0)


# ── why a river winds ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/meander.ts``).


class MeanderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``river_meander.py``): how the river begins, how high its
    first bends are, m, how many even ones there would be, and its width and depth, m."""

    start: Literal["one", "crooked", "even"] = "one"
    size_m: float = Field(ge=5, le=400, default=100.0)
    bends: int = Field(ge=3, le=15, default=5)
    width_m: float = Field(ge=100, le=300, default=200.0)
    depth_m: float = Field(ge=5, le=10, default=6.0)


# ── the telescope that turns by turning a wheel ──────────────────────────────
# No route: the page asks the port (``simulate/reactionwheel.ts``).


class ReactionwheelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``reaction_wheel.py``): a turn or a star held, the angle,
    degrees, the motor's torque, N·m, the wheel's speed at the start, rpm, the torque from outside, N·m, whether the
    magnetic rods push, and the moments of inertia of the wheel and of the telescope, kg·m²."""

    scene: Literal["turn", "hold"] = "turn"
    angle_deg: float = Field(ge=-180, le=180, default=90.0)
    torque_nm: float = Field(ge=0.1, le=1, default=0.8)
    start_rpm: float = Field(ge=-3000, le=3000, default=0.0)
    load_nm: float = Field(ge=0, le=0.4, default=0.25)
    rods: bool = False
    wheel_kg_m2: float = Field(ge=0.2, le=3, default=0.84)
    craft_kg_m2: float = Field(ge=10_000, le=150_000, default=86_868.0)


# ── ten kilos in the hand, over a hundred in the arm ─────────────────────────
# No route: the page asks the port (``simulate/forearm.ts``).


class ForearmIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lever_arm_muscle.py``): the load, kg, how far from the elbow it
    hangs and the muscle is hooked on, cm, forearm and hand, kg, and the angle between upper arm and forearm, degrees."""

    load_kg: float = Field(ge=0, le=25, default=10.0)
    reach_cm: float = Field(ge=15, le=40, default=38.0)
    attach_cm: float = Field(ge=2, le=20, default=4.0)
    arm_kg: float = Field(ge=0, le=4, default=2.5)
    angle_deg: float = Field(ge=30, le=150, default=90.0)


class SunspotsIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``sun_rotation.py``): the second spot's latitude, degrees, the
    day since both stood in the middle, and from where the sun is seen. No route: the page asks the port
    (``simulate/sunspots.ts``)."""

    latitude_deg: float = Field(ge=0, le=60, default=30.0)
    day: float = Field(ge=0, le=600, default=27.0)
    seen_from: Literal["earth", "stars"] = "earth"


# ── a bar of chocolate lifts a car ───────────────────────────────────────────
# No route: the page asks the port (``simulate/foodenergy.ts``).


class FoodenergyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``food_energy.py``): the food and how much of it, g, which
    way its energy goes, the car's and the person's mass, kg, and the share muscles make work of."""

    food: Literal["chocolate", "butter", "banana", "cucumber"] = "chocolate"
    grams: float = Field(ge=10, le=250, default=100.0)
    way: Literal["lift", "climb"] = "lift"
    car_kg: float = Field(ge=600, le=2000, default=1000.0)
    person_kg: float = Field(ge=40, le=120, default=70.0)
    efficiency: float = Field(ge=0.18, le=0.26, default=0.25)


# ── the stone that skips over water ──────────────────────────────────────────
# No route: the page asks the port (``simulate/stoneskip.ts``).


class StoneskipIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``stone_skipping.py``): at the first touch the speed, m/s, how
    steeply the stone comes down and how far its front edge is raised, degrees; its size, m, and its turns a second."""

    speed_m_s: float = Field(ge=1, le=25, default=12.0)
    down_deg: float = Field(ge=2, le=80, default=10.0)
    tilt_deg: float = Field(ge=2, le=70, default=20.0)
    diameter_m: float = Field(ge=0.03, le=0.12, default=0.05)
    thickness_m: float = Field(ge=0.002, le=0.015, default=0.00275)
    spin_hz: float = Field(ge=0, le=20, default=14.0)


# ── every sunset on the moon ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/redmoon.ts``).


class RedmoonIn(_In):
    """The page's start, bounded as the engine's ``Eclipse`` (``lunar_eclipse_colour.py``): the earth's air there or not, a
    volcano's dust as its optical depth straight up, how high the clouds reach, km, how far from the shadow's axis the moon
    passes, minutes of arc, and the hours from the middle of the eclipse."""

    there: bool = True
    dust: float = Field(ge=0, le=0.5, default=0.0)
    cloud_km: float = Field(ge=0, le=15, default=0.0)
    miss_arcmin: float = Field(ge=0, le=90, default=12.0)
    hours: float = Field(ge=-4, le=4, default=0.0)


# ── braking until the tank is empty ─────────────────────────────────────────
# No route: the page asks the port (``simulate/moonlanding.ts``).


class MoonlandingIn(_In):
    """The page's start: the engine's ``Lander`` (``powered_descent.py``), bounded as there: its height, m, its speed
    downwards, m/s, its full thrust, kN, the propellant, kg; and the height the engine is lit at, m."""

    height_m: float = Field(ge=10, le=500, default=150.0)
    speed_m_s: float = Field(ge=1, le=20, default=5.0)
    thrust_kn: float = Field(ge=15, le=45, default=43.6)
    fuel_kg: float = Field(ge=50, le=1000, default=400.0)
    ignition_m: float = Field(ge=0, le=500, default=100.0)


# ── light bounces like a ball ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/compton.ts``).


class ComptonIn(_In):
    """The page's start, bounded as the engine's ``Bounce`` (``compton_scattering.py``): the light's wavelength, pm, and
    the angle it is turned by, degrees."""

    wave_pm: float = Field(ge=1.5, le=750_000, default=70.8)
    angle_deg: float = Field(ge=0, le=180, default=90.0)


# ── always at a right angle ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rightangle.ts``).


class RightangleIn(_In):
    """The page's start, bounded as the engine's ``Hit`` (``oblique_collision.py``): the offset over both radii, the
    struck puck's mass over the pushed one's, the restitution and the speed, m/s."""

    offset: float = Field(ge=0, le=0.95, default=0.5)
    ratio: float = Field(ge=0.2, le=5, default=1.0)
    restitution: float = Field(ge=0.5, le=1, default=1.0)
    speed_m_s: float = Field(ge=0.2, le=1, default=0.5)


# ── the shot that brings the ball back ───────────────────────────────────────
# No route: the page asks the port (``simulate/cueball.ts``).


class CueballIn(_In):
    """The page's start, bounded as the engine's ``Shot`` (``cue_ball.py``): where the cue strikes, in radii above the
    middle, how fast the ball leaves it, how far the object ball lies, the cloth's friction and the restitution."""

    height: float = Field(ge=-0.5, le=0.5, default=-0.4)
    speed_m_s: float = Field(ge=0.5, le=5, default=3.0)
    way_m: float = Field(ge=0.05, le=1.5, default=0.6)
    friction: float = Field(ge=0.15, le=0.4, default=0.2)
    restitution: float = Field(ge=0.8, le=1, default=0.95)


# ── the hot-air balloon ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/balloon.ts``).


class BalloonIn(_In):
    """The page's start, bounded as the engine's ``Balloon`` (``hot_air_balloon.py``): the bag, m³, the air inside and
    outside, °C, and the people in the basket."""

    volume_m3: float = Field(ge=1000, le=6000, default=2832.0)
    inside_c: float = Field(ge=-20, le=120, default=20.0)
    outside_c: float = Field(ge=-20, le=40, default=20.0)
    people: int = Field(ge=1, le=5, default=5)


# ── the dune that walks ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dunes.ts``).


class DunesIn(_In):
    """The page's start, bounded as the engine's ``Chase`` (``sand_dunes.py``): by whose measurements the dunes go, and the
    heights of the rear and the front one, m."""

    wind: Literal["finkel", "hastenrath"] = "finkel"
    rear_m: float = Field(ge=1.5, le=15, default=3.0)
    front_m: float = Field(ge=1.5, le=15, default=15.0)


# ── the dune that hums ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/singingsand.ts``).


class SingingsandIn(_In):
    """The page's start, bounded as the engine's ``Dune`` (``booming_dune.py``): even or mixed sand, its grain, mm, the
    thickness of the sliding layer, mm, and the depth of the dry sand under it, m."""

    sand: Literal["even", "mixed"] = "even"
    grain_mm: float = Field(ge=0.15, le=0.35, default=0.16)
    flow_mm: float = Field(ge=1, le=8, default=5.0)
    dry_m: float = Field(ge=1, le=4, default=1.7)


# ── the tree that gives way ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/treewind.ts``).


class TreewindIn(_In):
    """The page's start, bounded as the engine's ``Tree`` (``tree_in_wind.py``): the species, how deep it roots, its height
    and its diameter at breast height, and the wind at its crown, m/s."""

    species: Literal["pine", "spruce"] = "pine"
    roots: Literal["shallow", "deep"] = "shallow"
    height_m: float = Field(ge=10, le=35, default=25.0)
    diameter_cm: float = Field(ge=15, le=60, default=30.0)
    wind_ms: float = Field(ge=0, le=50, default=15.0)


# ── the crane that leans back when empty ─────────────────────────────────────
# No route: the page asks the port (``simulate/crane.ts``).


class CraneIn(_In):
    """The page's start, bounded as the engine's ``Crane`` (``tower_crane.py``): what hangs on the hook and how far out, the
    counterweight, the ballast on the base, tonnes, and the base's width, 3.0 or 3.8 m."""

    load_t: float = Field(ge=0, le=8, default=0.0)
    reach_m: float = Field(ge=2.4, le=50, default=30.0)
    counter_t: float = Field(ge=0, le=20, default=11.2)
    ballast_t: float = Field(ge=0, le=60, default=0.0)
    base_m: float = Field(ge=3, le=3.8, default=3.8)


# ── the stone that bends the wrong way ───────────────────────────────────────
# No route: the page asks the port (``simulate/curling.ts``).


class CurlingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``curling_stone.py``): what slides, which way and how fast it
    turns, turns a minute, how the ice grips the stone, how far to the back, and the glass's middle's height, mm."""

    thing: Literal["stone", "glass"] = "stone"
    way: Literal["cw", "ccw"] = "cw"
    rpm: float = Field(ge=0, le=300, default=7.5)
    grip: Literal["ring", "point"] = "ring"
    back: float = Field(ge=-1, le=1, default=0.5)
    height_mm: float = Field(ge=0, le=50, default=40.0)


# ── the free kick round the wall ────────────────────────────────────────────
# No route: the page asks the port (``simulate/freekick.ts``).


class FreekickIn(_In):
    """The page's start, bounded as the engine's ``Kick`` (``curved_kick.py``): how fast the ball leaves the foot, its
    turns a second (positive anticlockwise from above), how far to the right and up it sets off, how far the goal is
    and how many stand in the wall."""

    speed_m_s: float = Field(ge=15, le=35, default=25.0)
    spin_rev_s: float = Field(ge=-12, le=12, default=8.0)
    direction_deg: float = Field(ge=-30, le=30, default=16.0)
    elevation_deg: float = Field(ge=5, le=35, default=15.0)
    distance_m: float = Field(ge=17, le=35, default=22.0)
    players: int = Field(ge=0, le=8, default=6)


# ── sound that takes aim ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/soundbeam.ts``).


class SoundbeamIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``speaker_array.py``): how many loudspeakers, how far apart,
    cm, the tone, Hz, how much later each starts than its neighbour on the left, µs, and the direction of the seat,
    degrees to the right of straight ahead."""

    speakers: int = Field(ge=2, le=12, default=8)
    spacing_cm: float = Field(ge=5, le=30, default=17.0)
    tone_hz: float = Field(ge=100, le=3500, default=1000.0)
    delay_us: float = Field(ge=-900, le=900, default=0.0)
    seat_deg: float = Field(ge=-80, le=80, default=30.0)


# ── music as a groove ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vinyl.ts``).


class VinylIn(_In):
    """The page's start, bounded as the engine's ``Tone`` (``record_groove.py``): the tone, Hz, its level over the
    reference, dB, the groove's radius, mm, with the recording curve or without, and which walls carry it."""

    freq_hz: float = Field(ge=20, le=20000, default=1000.0)
    level_db: float = Field(ge=-30, le=10, default=0.0)
    radius_mm: float = Field(ge=60.325, le=146.05, default=146.05)
    curve: bool = True
    sides: Literal["same", "right", "opposed"] = "same"


# ── the tone nobody plays ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/missingtone.ts``).


class MissingtoneIn(_In):
    """The page's start, bounded as the engine's ``Tone`` (``missing_fundamental.py``): the note, Hz, the partials that
    sound, the loudspeaker's lowest frequency, Hz, and the shift of all partials, per cent of the note."""

    note_hz: float = Field(ge=60, le=400, default=100.0)
    partials: list[int] = Field(max_length=12, default=list(range(1, 13)))
    speaker_hz: float = Field(ge=0, le=1000, default=0.0)
    shift_pct: float = Field(ge=0, le=100, default=0.0)


# ── the chimney that breaks as it falls ──────────────────────────────────────
# No route: the page asks the port (``simulate/chimneyfall.ts``).


class ChimneyfallIn(_In):
    """The page's start, bounded as the engine's ``Chimney`` (``falling_chimney.py``): the height, m, and over the width,
    the pull that breaks it, kPa, and how far it leans when it is let go, degrees."""

    height_m: float = Field(ge=0.5, le=200, default=50.0)
    slender: float = Field(ge=4, le=60, default=10.0)
    strength_kpa: float = Field(ge=0, le=5000, default=200.0)
    tilt_deg: float = Field(ge=0.5, le=85, default=5.0)


# ── the gyro against rolling ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shipgyro.ts``).


class ShipgyroIn(_In):
    """The page's start, bounded as the engine's ``Sea`` (``ship_gyro.py``): the height of the waves from the side, m, and
    their period, s, the brake on the wheel's frame, N·m·s, and the wheel's speed, turns a minute."""

    height_m: float = Field(ge=0, le=0.4, default=0.2)
    period_s: float = Field(ge=2.5, le=8, default=3.85)
    brake_nms: float = Field(ge=100, le=5000, default=1000.0)
    spin_rpm: float = Field(ge=0, le=7600, default=7600.0)


# ── the boat that weighs nothing ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/boatlift.ts``).


class GeostationIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``geostationary_orbit.py``): the satellite's height, km, its
    orbit's tilt, the house's latitude and how far east of the house the satellite stands at the start, degrees."""

    height_km: float = Field(ge=300, le=50_000, default=35_786.03263713539)
    tilt_deg: float = Field(ge=0, le=90, default=0.0)
    lat_deg: float = Field(ge=-90, le=90, default=47.4)
    east_deg: float = Field(ge=-180, le=180, default=10.7)


class BoatliftIn(_In):
    """The page's start, bounded as the engine's ``Lift`` (``boat_lift.py``): the boats in the rising and the sinking
    trough, t, how they get in, the sinking trough's extra water, cm, a trough's water surface, m², and the rise, m."""

    rising_t: float = Field(ge=0, le=60, default=20.0)
    sinking_t: float = Field(ge=0, le=60, default=0.0)
    gates: Literal["open", "shut"] = "open"
    extra_cm: float = Field(ge=-35, le=35, default=0.0)
    area_m2: float = Field(ge=150, le=450, default=200.0)
    height_m: float = Field(ge=10, le=75, default=24.0)


# ── walking in a boat ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/boatwalk.ts``).


class BoatwalkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``walk_in_boat.py``): the walker's and the boat's mass, kg, the
    way along the boat, m, the walking speed, m/s, the law of the water's drag and the drag at half a metre a second, N."""

    walker_kg: float = Field(ge=30, le=120, default=70.0)
    boat_kg: float = Field(ge=40, le=500, default=80.0)
    way_m: float = Field(ge=0.5, le=3, default=2.1)
    pace_ms: float = Field(ge=0.2, le=1.5, default=0.7)
    water: Literal["none", "linear", "towed"] = "none"
    drag_n: float = Field(ge=0.2, le=20, default=2.0)


# ── the race with the soup can ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/souprace.ts``).


class SoupraceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rolling_race.py``): the ramp, the radius of the three solid
    bodies, the can's radius, side, lids and contents, m and kg, and how thick a liquid is, mm²/s."""

    angle_deg: float = Field(ge=1, le=30, default=10.0)
    length_m: float = Field(ge=0.5, le=5, default=2.0)
    size_m: float = Field(ge=0.005, le=0.2, default=0.0325)
    can_radius_m: float = Field(ge=0.005, le=0.2, default=0.0325)
    side_kg: float = Field(ge=0, le=5, default=0.0385)
    lids_kg: float = Field(ge=0, le=5, default=0.0125)
    soup_kg: float = Field(ge=0.01, le=5, default=0.296)
    contents: Literal["free", "liquid", "solid"] = "liquid"
    viscosity_mm2_s: float = Field(ge=1, le=100_000, default=1.0)


# ── one wing, no engine ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mapleseed.ts``).


class MapleseedIn(_In):
    """The page's start, bounded as the engine's ``Seed`` (``maple_seed.py``): the seed's mass, mg, its area, cm², its length,
    cm, the height it falls from, m, and the wind, m/s."""

    mass_mg: float = Field(ge=30, le=400, default=102.4)
    area_cm2: float = Field(ge=2, le=6, default=4.8)
    length_cm: float = Field(ge=4.5, le=8, default=5.65)
    height_m: float = Field(ge=1, le=40, default=18.0)
    wind_m_s: float = Field(ge=0, le=10, default=3.0)


# ── the disc that does not tip over ──────────────────────────────────────────
# No route: the page asks the port (``simulate/frisbee.ts``).


class FrisbeeIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``flying_disc.py``): the speed, m/s, how steeply the way rises,
    how far the nose stands above it and how far the right side hangs, degrees, and the spin, turns a second."""

    speed_m_s: float = Field(ge=8, le=20, default=14.0)
    path_deg: float = Field(ge=0, le=20, default=6.0)
    nose_deg: float = Field(ge=0, le=15, default=5.0)
    bank_deg: float = Field(ge=-30, le=30, default=0.0)
    spin_hz: float = Field(ge=0, le=15, default=8.0)


# ── how much fits into the head ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/sevendigits.ts``).


class SevendigitsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``memory_span.py``): what a list is made of, how many items it
    has, how many go to a group, and how many places there are."""

    kind: Literal["binary", "digits", "letters"] = "digits"
    items: int = Field(ge=1, le=60, default=10)
    group: int = Field(ge=1, le=5, default=1)
    slots: int = Field(ge=1, le=12, default=7)


# ── half an hour in the dark ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/darkadapt.ts``).


class DarkadaptIn(_In):
    """The page's start, bounded as the engine's ``Night`` (``dark_adaptation.py``): the share of the pigment bleached
    before, the lamp looked at in the dark, its luminance, cd/m², for how many seconds and from which minute on."""

    bleached: float = Field(ge=0.01, le=1, default=0.98)
    lamp: Literal["white", "red", "none"] = "white"
    lamp_cd_m2: float = Field(ge=1, le=10_000, default=100.0)
    lamp_s: float = Field(ge=1, le=300, default=60.0)
    lamp_min: float = Field(ge=0, le=45, default=30.0)


# ── four atoms of silver ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/darkroom.ts``).


class DarkroomIn(_In):
    """The page's start, bounded as the engine's ``Film`` (``silver_photography.py``): the edge of a grain, µm, the silver
    atoms it needs, the light where the picture is brightest, photons taken up per µm² of grain, and the draw."""

    grain_um: float = Field(ge=0.4, le=2, default=1.0)
    threshold: int = Field(ge=1, le=10, default=4)
    light_um2: float = Field(ge=0.1, le=200, default=8.0)
    seed: int = Field(ge=1, le=1_000_000, default=1)


# ── the energy that was missing ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/betadecay.ts``).


class BetadecayIn(_In):
    """The page's start, bounded as the engine's ``Decay`` (``beta_spectrum.py``): the nucleus, whether the electron
    flies alone or shares the energy, the neutrino's mass, eV, and the draw."""

    nucleus: Literal["tritium", "carbon", "phosphorus", "radium"] = "radium"
    partner: Literal["alone", "shared"] = "shared"
    mass_ev: float = Field(ge=0, le=2, default=0.0)
    seed: int = Field(ge=1, le=1_000_000, default=1930)


# ── one voice in the crowd ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cocktail.ts``).


class CocktailIn(_In):
    """The page's start, bounded as the engine's ``Party`` (``two_ear_unmasking.py``): in a room or in headphones with the tone
    turned over in one ear, where the voice and the noise are, degrees from the nose, the tone's pitch, Hz, its level against
    what one ear just hears, dB, and how alike the noise is in both ears."""

    kind: Literal["room", "flipped"] = "room"
    voice_deg: float = Field(ge=-180, le=180, default=0.0)
    noise_deg: float = Field(ge=-180, le=180, default=60.0)
    pitch_hz: float = Field(ge=100, le=5000, default=500.0)
    level_db: float = Field(ge=-20, le=10, default=-6.0)
    alike: float = Field(ge=0, le=1, default=1.0)


# ── what others do not see ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/colourblind.ts``).


class ColourblindIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``colour_vision_types.py``): the eye that looks, the cone that
    tells number from ground, how far apart they are and how unequally bright the dots, which plate, and the shares of the X
    chromosomes with a fault of the L and of the M kind."""

    eye: Literal["all", "no_l", "no_m"] = "all"
    cone: Literal["L", "M", "S"] = "L"
    strength: float = Field(ge=0, le=1, default=1.0)
    spread: float = Field(ge=0, le=0.3, default=0.15)
    seed: int = Field(ge=0, le=2**32 - 1, default=6)
    l_share: float = Field(ge=0, le=0.15, default=0.022)
    m_share: float = Field(ge=0, le=0.15, default=0.057)


# ── the flash that lags ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flashlag.ts``).


class FlashlagIn(_In):
    """The page's start, bounded as the engine's ``Pass`` (``flash_lag.py``): the bar's speed, percent of the picture's
    width a second, what it does after the flash and how long after it, the lag and an impression's scatter, ms."""

    speed_pct_s: float = Field(ge=10, le=40, default=40.0)
    after: Literal["on", "stops", "turns", "starts"] = "on"
    change_ms: float = Field(ge=0, le=200, default=0.0)
    lag_ms: float = Field(ge=0, le=120, default=40.0)
    scatter_ms: float = Field(ge=5, le=100, default=40.0)


# ── the picture in the pattern ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/magiceye.ts``).


class MagiceyeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``autostereogram.py``): the hidden figure, how many dots
    narrower the pattern repeats at its highest, the background's repeat, the page's distance and the eyes', mm, where
    the eyes look, the visitor's own figure cell by cell, and the draw's seed."""

    shape: Literal["ring", "steps", "dome", "own"] = "ring"
    raise_dots: int = Field(ge=1, le=20, default=16)
    repeat_mm: float = Field(ge=8, le=60, default=32.5)
    distance_mm: float = Field(ge=250, le=1000, default=500.0)
    eye_mm: float = Field(ge=50, le=75, default=65.0)
    gaze: Literal["behind", "crossed"] = "behind"
    cells: str = Field(pattern="^[012]{240}$")
    seed: int = Field(ge=0, le=2**32 - 1, default=1)


# ── when a light holds still ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flicker.ts``).


class FlickerIn(_In):
    """The page's start, bounded as the engine's ``Lamp`` (``flicker_fusion.py``): the rate, Hz, the mean luminance, cd/m²,
    the swing as a share of the mean, and whether it goes on and off or swings softly."""

    rate_hz: float = Field(ge=10, le=2000, default=30.0)
    luminance: float = Field(ge=0.5, le=50000, default=200.0)
    swing: float = Field(ge=0.02, le=1, default=1.0)
    hard: bool = True


# ── the cube that flips by itself ────────────────────────────────────────────
# No route: the page asks the port (``simulate/neckercube.ts``).


class NeckercubeIn(_In):
    """The page's start, bounded as the engine's ``Rivalry`` (``bistable_cube.py``): how much fatigue weakens a reading,
    the scatter of the noise, how hard the two readings hold each other down, and how slowly one tires, s."""

    fatigue: float = Field(ge=0, le=1, default=0.25)
    noise: float = Field(ge=0, le=0.35, default=0.15)
    grip: float = Field(ge=1, le=2, default=1.75)
    recover_s: float = Field(ge=1, le=8, default=3.0)


# ── the jump on the scale ─────────────────────────────────────────────────────


class ForceplateIn(_In):
    """The jump on the scale (no route: the page asks the port, ``simulate/forceplate.ts``): the page's start, bounded as
    the engine's ``Setup`` (``jump_force.py``). The mass, kg; the least and the greatest reading before the flight, as
    shares of the weight; the dip, how much lower the body lands than it left, and how far the landing gives, cm."""

    mass_kg: float = Field(ge=30, le=120, default=70.0)
    least: float = Field(ge=0.1, le=0.9, default=0.25)
    most: float = Field(ge=2.2, le=3.2, default=2.8)
    depth_cm: float = Field(ge=10, le=45, default=26.0)
    lower_cm: float = Field(ge=0, le=4, default=0.0)
    give_cm: float = Field(ge=15, le=45, default=30.0)


# ── one gets up head first ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/standup.ts``).


class StandupIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rising_from_chair.py``): the trunk's and the shins' lean,
    degrees, the seat's height, cm, the forward speed on leaving it, m/s, and a load, kg, with its place."""

    lean_deg: float = Field(ge=0, le=60, default=0.0)
    shin_deg: float = Field(ge=0, le=35, default=20.0)
    seat_cm: float = Field(ge=30, le=60, default=40.0)
    speed_m_s: float = Field(ge=0, le=0.8, default=0.0)
    load_kg: float = Field(ge=0, le=20, default=0.0)
    load_at: Literal["back", "hands"] = "back"


# ── when the ladder slips ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ladder.ts``).


class LadderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``leaning_ladder.py``): the angle from the floor, degrees, the
    friction at the feet and at the wall, the climber's and the ladder's mass, kg."""

    angle_deg: float = Field(ge=45, le=80, default=65.0)
    friction: float = Field(ge=0.05, le=1, default=0.3)
    wall_friction: float = Field(ge=0, le=1.2, default=0.0)
    climber_kg: float = Field(ge=0, le=150, default=75.0)
    ladder_kg: float = Field(ge=5, le=50, default=15.0)


# ── the stripes nobody drew ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/machbands.ts``).


class MachbandsIn(_In):
    """The page's start, bounded as the engine's ``Picture`` (``mach_bands.py``): the ramp's width, the share of the light
    around that is taken off, and how far around, both lengths of the picture's width."""

    ramp: float = Field(ge=0, le=0.6, default=0.2)
    share: float = Field(ge=0, le=0.5, default=0.3)
    reach: float = Field(ge=0.005, le=0.04, default=0.03)


# ── a piano in the ear ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cochlea.ts``).


class CochleaIn(_In):
    """The page's start, bounded as the engine's ``Setting`` (``cochlea_map.py``): the first tone, Hz, how many semitones
    the second lies above it (naught: none), and whether the outer hair cells work."""

    tone_hz: float = Field(ge=20, le=20_000, default=440.0)
    semitones: float = Field(ge=0, le=36, default=12.0)
    amplifier: bool = True


# ── lime swapped for salt ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/softener.ts``).


class SoftenerIn(_In):
    """The page's start, bounded as the engine's ``Softener`` (``ion_exchange.py``): the water's hardness, French degrees, the
    beads, litres, the salt of one regeneration, g, and how much of it a litre of brine holds."""

    hardness_fh: float = Field(ge=5, le=60, default=30.0)
    resin_l: float = Field(ge=0.2, le=2, default=0.5)
    salt_g: float = Field(ge=10, le=300, default=100.0)
    brine_g_l: float = Field(ge=2, le=300, default=100.0)


# ── glue needs closeness ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/superglue.ts``).


class SuperglueIn(_In):
    """The page's start, bounded as the engine's ``Joint`` (``glue_contact.py``): what is in the gap, how wide it is, nm, and
    the load on the cube, kg."""

    filler: Literal["none", "water", "glue"] = "none"
    gap_nm: float = Field(ge=1, le=200_000, default=1000.0)
    load_kg: float = Field(ge=0.001, le=200, default=0.1)


# ── curls that hate water ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/haircurl.ts``).


class HaircurlIn(_In):
    """The page's start, bounded as the engine's ``Curl`` (``hair_bonds.py``): the air's humidity, %, how long the hairs lay on
    the rod and how long ago they were cut from it, s, and whether they are in water."""

    rh_pct: float = Field(ge=15, le=82, default=65.0)
    held_s: float = Field(ge=600, le=86_400, default=3600.0)
    time_s: float = Field(ge=10, le=1.0e8, default=10.0)
    wet: bool = False


# ── is the crown gold? ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/crown.ts``).


class CrownIn(_In):
    """The page's start, bounded as the engine's ``Crown`` (``crown_density.py``): the mass, g, the metal mixed into the
    gold and its share of the mass, the air on the crown, cm³, and the opening of the story's vessel, cm."""

    mass_g: float = Field(ge=100, le=2000, default=1000.0)
    metal: Literal["silver", "copper", "both", "tungsten"] = "silver"
    share: float = Field(ge=0, le=1, default=0.3)
    air_cm3: float = Field(ge=0, le=20, default=0.0)
    opening_cm: float = Field(ge=10, le=40, default=20.0)


# ── the hole that shortens the flute ─────────────────────────────────────────
# No route: the page asks the port (``simulate/fluteholes.ts``).


class FluteholesIn(_In):
    """The page's start, bounded as the engine's ``Flute`` (``tone_holes.py``): six holes from the mouth on, their places
    from the blow hole and their widths, mm, whether a finger lies on each, and whether it is blown harder."""

    places_mm: list[Annotated[float, Field(ge=60, le=370)]] = Field(min_length=6, max_length=6)
    widths_mm: list[Annotated[float, Field(ge=5, le=11)]] = Field(min_length=6, max_length=6)
    closed: list[bool] = Field(min_length=6, max_length=6)
    upper: bool = False


# ── the dome that cracks at the foot ─────────────────────────────────────────
# No route: the page asks the port (``simulate/dome.ts``).


class DomeIn(_In):
    """The page's start, bounded as the engine's ``Dome`` (``masonry_dome.py``): the radius, m, the foot and the edge of
    the hole as angles from the crown, degrees, the thickness at both, m, and the density, kg/m³."""

    radius_m: float = Field(ge=6, le=30, default=10.0)
    foot_deg: float = Field(ge=20, le=90, default=90.0)
    hole_deg: float = Field(ge=0, le=60, default=0.0)
    top_m: float = Field(ge=0.1, le=2, default=0.5)
    base_m: float = Field(ge=0.1, le=2, default=0.5)
    density: float = Field(ge=1000, le=3000, default=2000.0)


# ── more grain, but no more pressure below ───────────────────────────────────
# No route: the page asks the port (``simulate/silo.ts``).


class SiloIn(_In):
    """The page's start, bounded as the engine's ``Silo`` (``grain_silo.py``): the silo's width and the wheat's height, m,
    the friction on the wall, and the share of the pressure that goes sideways."""

    diameter_m: float = Field(ge=0.2, le=12)
    height_m: float = Field(ge=0, le=40)
    friction: float = Field(ge=0, le=0.6)
    side: float = Field(ge=0.3, le=0.8)


# ── voices across the lake ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/nightsound.ts``).


class NightsoundIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sound_refraction.py``): how much warmer the air is ten metres
    up than at the water, K, the wind there towards the listener, m/s, and the listener's distance and ear height, m."""

    warmer_k: float = Field(ge=-3, le=3, default=1.0)
    wind_m_s: float = Field(ge=-5, le=5, default=0.0)
    distance_m: float = Field(ge=100, le=1500, default=800.0)
    ear_m: float = Field(ge=0.5, le=9, default=1.6)


# ── the shrimp with the bang ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pistolshrimp.ts``).


class PistolshrimpIn(_In):
    """The page's start, bounded as the engine's ``Snap`` (``cavitation_shrimp.py``): the speed of the jet, m/s, how long
    the pressure in it is down, µs, and how deep the shrimp sits, m."""

    speed_m_s: float = Field(ge=5, le=30, default=21.0)
    width_us: float = Field(ge=100, le=500, default=360.0)
    depth_m: float = Field(ge=0, le=50, default=0.0)


# ── the figure eight of the noon sun ─────────────────────────────────────────
# No route: the page asks the port (``simulate/analemma.ts``).


class AnalemmaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sun_analemma.py``): the orbit's eccentricity, the axis's tilt
    and the sun's longitude at the perihelion, degrees, and the days since noon on 1 January."""

    eccentricity: float = Field(ge=0, le=0.1, default=0.016709)
    tilt_deg: float = Field(ge=0, le=40, default=23.4393)
    perihelion_deg: float = Field(ge=0, le=360, default=282.9381)
    day: float = Field(ge=0, le=365, default=0.0)


# ── the tower that does not fall ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/pisa.ts``).


class PisaIn(_In):
    """The page's start, bounded as the engine's ``Tower`` (``leaning_tower.py``): the height and the foundation's width,
    m, the ground's stiffness, MPa, the slant the ground alone gives, degrees, and the turn back, arc seconds."""

    height_m: float = Field(ge=20, le=70, default=58.36)
    width_m: float = Field(ge=14, le=30, default=19.6)
    ground_mpa: float = Field(ge=1, le=10, default=2.85)
    flaw_deg: float = Field(ge=0, le=2, default=0.58)
    eased_arcsec: float = Field(ge=0, le=3600, default=0.0)


# ── smoke swallows the current ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/smokealarm.ts``).


class SmokealarmIn(_In):
    """The page's start, bounded as the engine's ``Smoke`` (``smoke_detector.py``): the droplets' size, µm, their mass in the
    air, mg/m³, and how far the current falls before the ion alarm sounds, %."""

    size_um: float = Field(ge=0.05, le=1.3, default=0.2)
    mass_mg_m3: float = Field(ge=0.1, le=1000, default=0.1)
    drop_pct: float = Field(ge=5, le=50, default=23.0)


# ── heat finds the gap ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thermalbridge.ts``).


class ThermalbridgeIn(_In):
    """The page's start, bounded as the engine's ``Wall`` (``wall_insulation.py``): the wool's thickness, cm, what runs
    through the wall and how thick it is, cm, the air outside and in the room, °C, and the room's humidity, %."""

    wool_cm: float = Field(ge=0, le=40, default=10.0)
    bridge: Literal["none", "wood", "concrete", "steel"] = "concrete"
    width_cm: float = Field(ge=0.3, le=30, default=20.0)
    outside_c: float = Field(ge=-20, le=15, default=-5.0)
    inside_c: float = Field(ge=16, le=24, default=20.0)
    humidity: float = Field(ge=20, le=80, default=50.0)


# ── the piano whose octaves are too wide ─────────────────────────────────────
# No route: the page asks the port (``simulate/pianostretch.ts``).


class PianostretchIn(_In):
    """The page's start, bounded as the engine's ``Octave`` (``stretched_octave.py``): the strings, the lower key from the
    keyboard's left end, and how much wider than 2 : 1 its octave is tuned, cents."""

    strings: Literal["grand", "upright", "ideal"] = "grand"
    key: int = Field(ge=1, le=76, default=49)
    stretch_cents: float = Field(ge=-10, le=45, default=0.0)


# ── coming home from space ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/heatshield.ts``).


class HeatshieldIn(_In):
    """The page's start, bounded as the engine's ``Body`` (``reentry_heating.py``): the nose's radius over the width, the
    cone's half-angle, degrees, the width, m, the mass, kg, and where the path starts the speed, km/s, and how steeply
    it goes down, degrees."""

    nose_share: float = Field(ge=0.005, le=1.2, default=1.2)
    cone_deg: float = Field(ge=10, le=70, default=10.0)
    diameter_m: float = Field(ge=0.4, le=5, default=2.3)
    mass_kg: float = Field(ge=10, le=10_000, default=2460.0)
    speed_km_s: float = Field(ge=7, le=13, default=7.8)
    path_deg: float = Field(ge=1, le=90, default=1.5)


# ── together they melt sooner ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/solder.ts``).


class SolderIn(_In):
    """The page's start, bounded as the engine's ``Alloy`` (``eutectic_alloy.py``): the tin in the alloy of tin and lead,
    % by weight, and the time since the pouring, s."""

    tin: float = Field(ge=0, le=100, default=40.0)
    seconds: float = Field(ge=0, le=3600, default=0.0)


# ── a telescope as large as the earth ────────────────────────────────────────
# No route: the page asks the port (``simulate/radiodish.ts``).


class RadiodishIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``aperture_synthesis.py``): which places take part, how long
    they have watched, h, the wavelength, mm, what stands in the sky, and whether the picture is cleaned."""

    places: tuple[Literal["chile", "hawaii", "mexico", "arizona", "spain", "greenland", "france", "pole"], ...] = Field(
        max_length=8, default=("chile", "spain")
    )
    hours: float = Field(ge=0, le=12, default=0.0)
    wave_mm: float = Field(ge=0.8, le=4, default=1.3)
    scene: Literal["ring", "spots"] = "ring"
    clean: bool = False


# ── junk that makes junk ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spacejunk.ts``).


class SpacejunkIn(_In):
    """The page's start, bounded as the engine's ``Shell`` (``debris_cascade.py``): the band's lower edge, km, the intact
    objects kept in it, the heavy fragments at the start, and which objects they are."""

    altitude_km: float = Field(ge=500, le=1000, default=900.0)
    satellites: int = Field(ge=0, le=20_000, default=200)
    fragments: float = Field(ge=0, le=2000, default=200.0)
    fleet: Literal["all_1999", "payloads_1999", "all_2025"] = "all_1999"


# ── the heavier, the smaller ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/whitedwarf.ts``).


class WhitedwarfIn(_In):
    """The page's start, bounded as the engine's ``Dwarf`` (``white_dwarf.py``): the star's mass in suns and what it is
    made of, carbon and oxygen or iron."""

    mass_suns: float = Field(ge=0.2, le=1.6, default=0.6)
    matter: Literal["carbon", "iron"] = "carbon"


# ── the whip that outruns sound ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/whipcrack.ts``).


class WhipcrackIn(_In):
    """The page's start, bounded as the engine's ``Whip`` (``whip_crack.py``): the cord's length, m, the tip's thickness over
    the grip's, the hand's speed and its pull back, m/s, and the loop's height, m."""

    length_m: float = Field(ge=1, le=5, default=3.0)
    tip_share: float = Field(ge=0.05, le=1, default=0.05)
    hand_m_s: float = Field(ge=5, le=15, default=10.0)
    pull_m_s: float = Field(ge=0, le=10, default=5.0)
    loop_m: float = Field(ge=0.05, le=0.4, default=0.1)


# ── green below, red above ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/aurora.ts``).


class AuroraIn(_In):
    """The page's start, bounded as the engine's ``Sky`` (``aurora_colours.py``): which electrons come, the fast ones'
    energy, keV, the height looked at, km, and the time since the electrons stopped, s."""

    beam: Literal["slow", "both", "fast"] = "both"
    fast_kev: float = Field(ge=1, le=20, default=5.0)
    height_km: float = Field(ge=90, le=400, default=110.0)
    off_s: float = Field(ge=0, le=120, default=0.0)


# ── the rope into space ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spaceelevator.ts``).


class SpaceelevatorIn(_In):
    """The page's start, bounded as the engine's ``Rope`` (``space_elevator.py``): the material's strength, GPa, and density,
    kg/m³, the safety factor, the load at the foot, t, and the heights of the upper end and of the cabin, km."""

    strength_gpa: float = Field(ge=2, le=150, default=43.0)
    density: float = Field(ge=900, le=8000, default=1300.0)
    margin: float = Field(ge=1, le=3, default=2.0)
    load_t: float = Field(ge=0.1, le=20, default=1.0)
    top_km: float = Field(ge=40_000, le=143_000, default=100_000.0)
    place_km: float = Field(ge=0, le=143_000, default=400.0)


# ── a glass of water in a spoon of powder ────────────────────────────────────
# No route: the page asks the port (``simulate/diaper.ts``).


class DiaperIn(_In):
    """The page's start, bounded as the engine's ``Glass`` (``swelling_gel.py``): how tightly the gel's net is linked, the
    powder, g, the water, mL, and the table salt in it, g/L."""

    gel: Literal["loose", "medium", "tight"] = "loose"
    powder_g: float = Field(ge=0.2, le=10, default=2.0)
    water_ml: float = Field(ge=100, le=300, default=200.0)
    salt_g_l: float = Field(ge=0, le=36, default=0.0)


# ── the sea turns more acidic ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oceanacid.ts``).


class OceanacidIn(_In):
    """The page's start, bounded as the engine's ``Sea`` (``ocean_acidity.py``): the air's carbon dioxide, ppm, and the
    water's temperature, °C."""

    co2_ppm: float = Field(ge=100, le=1500)
    temp_c: float = Field(ge=0, le=30)


# ── half as fast as the jet ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pelton.ts``).


class PeltonIn(_In):
    """The page's start, bounded as the engine's ``Wheel`` (``pelton_wheel.py``): the buckets' speed, % of the jet's, how
    far they turn the water, degrees, and how much of its speed it keeps, %, the head, m, and the jet's width, mm."""

    speed_pct: float = Field(ge=0, le=100, default=25.0)
    turn_deg: float = Field(ge=90, le=180, default=165.0)
    kept_pct: float = Field(ge=70, le=100, default=100.0)
    head_m: float = Field(ge=50, le=1900, default=1869.0)
    jet_mm: float = Field(ge=20, le=200, default=184.7)


# ── the hose that takes three people ─────────────────────────────────────────
# No route: the page asks the port (``simulate/firehose.ts``).


class FirehoseIn(_In):
    """The page's start, bounded as the engine's ``Nozzle`` (``hose_recoil.py``): the gauge pressure at the nozzle, the
    jet's and the hose's width, how many people hold it, and whether it is open."""

    pressure_bar: float = Field(ge=1, le=10)
    jet_mm: float = Field(ge=8, le=30)
    hose_mm: float = Field(ge=42, le=75)
    people: int = Field(ge=1, le=3)
    open: bool


# ── hard by quenching ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/steel.ts``).


class SteelIn(_In):
    """The page's start, bounded as the engine's ``Blade`` (``steel_hardening.py``): what the blade cools in, and its
    thickness, mm."""

    medium: Literal["furnace", "air", "oil", "water"]
    thickness_mm: float = Field(ge=1, le=40)


# ── sulphur makes the tyre ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vulcanise.ts``).


class VulcaniseIn(_In):
    """The page's start, bounded as the engine's ``Rubber`` (``rubber_crosslinks.py``): the bridges for each chain, a
    chain's mass, kg/mol, and the sulphur atoms in a bridge."""

    bridges: float = Field(ge=0, le=200)
    mass_kg_mol: float = Field(ge=100, le=1000)
    atoms: float = Field(ge=1, le=8)


# ── chocolate that snaps ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chocolate.ts``).


class ChocolateIn(_In):
    """The page's start, bounded as the engine's ``Recipe`` (``chocolate_crystals.py``): what is done before pouring, the
    cold and the warm stage, °C and minutes, the seeds as a share of the fat, and the air round the mould, °C."""

    method: Literal["none", "temper", "seed"]
    low_c: float = Field(ge=20, le=32)
    low_min: float = Field(ge=0, le=40)
    work_c: float = Field(ge=27, le=37)
    work_min: float = Field(ge=0, le=20)
    seed: float = Field(ge=0.0001, le=0.05)
    set_c: float = Field(ge=5, le=20)


# ── a push like two sheets of paper ─────────────────────────────────────────
# No route: the page asks the port (``simulate/iondrive.ts``).


class IondriveIn(_In):
    """The page's start, bounded as the engine's ``Craft`` (``ion_thruster.py``): the voltage the ions fall through, V, the
    power that goes into the engine, W, the ship without its propellant and the xenon in its tank, kg."""

    voltage_v: float = Field(ge=400, le=2500)
    power_w: float = Field(ge=1000, le=5000)
    ship_kg: float = Field(ge=300, le=3000)
    xenon_kg: float = Field(ge=50, le=600)


# ── the kernel as a boiler ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/popcorn.ts``).


class PopcornIn(_In):
    """The page's start, bounded as the engine's ``Kernel`` (``popping_corn.py``): water in 100 g of kernels, g; the air, °C;
    what the hull holds over the air outside, bar, and whether it is whole; the time in the heat, s."""

    moisture_pct: float = Field(ge=2, le=22)
    air_c: float = Field(ge=120, le=260)
    hull_bar: float = Field(ge=4, le=14)
    hull: Literal["whole", "cracked"]
    seconds: float = Field(ge=0, le=300)


# ── cooling without power ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/claycooler.ts``).


class ClaycoolerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``evaporative_cooler.py``): the air's temperature, °C, and
    relative humidity, %, the wind on the pot, m/s, and the water poured on the sand, L."""

    air_c: float = Field(ge=15, le=45)
    humidity_pct: float = Field(ge=5, le=95)
    wind_m_s: float = Field(ge=0.2, le=5)
    water_l: float = Field(ge=0.5, le=4)


# ── not how far, but how much rope ───────────────────────────────────────────
# No route: the page asks the port (``simulate/climbingrope.ts``).


class ClimbingropeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``climbing_fall.py``): each side's rope and fall, m, the
    weight, kg, and the force that would stretch the rope to twice its length, kN."""

    left_rope_m: float = Field(ge=1, le=40)
    left_fall_m: float = Field(ge=0, le=80)
    right_rope_m: float = Field(ge=1, le=40)
    right_fall_m: float = Field(ge=0, le=80)
    mass_kg: float = Field(ge=40, le=120)
    stiffness_kn: float = Field(ge=20, le=80)


# ── hotter than boiling ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pressurecooker.ts``).


class PressurecookerIn(_In):
    """The page's start, bounded as the engine's ``Cooker`` (``pressure_cooking.py``): the valve's pressure over the air
    outside, bar, the potato cubes' edge, cm, and how high the kitchen lies, m."""

    valve_bar: float = Field(ge=0, le=1.2)
    edge_cm: float = Field(ge=0.5, le=5)
    height_m: float = Field(ge=0, le=4806)


# ── warm in the crowd ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/penguins.ts``).


class PenguinsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``penguin_huddle.py``): the birds, the wind over the mixing,
    the birds' whim and the seed of the whims."""

    birds: int = Field(ge=20, le=100, default=60)
    wind: float = Field(ge=0, le=4, default=2.0)
    whim: float = Field(ge=0, le=1, default=0.25)
    seed: int = Field(ge=0, lt=1_000_000, default=7)


# ── four degrees at the bottom ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/lakefreeze.ts``).


class LakefreezeIn(_In):
    """The page's start, bounded as the engine's ``Lake`` (``freezing_lake.py``): the air, °C, the lake's depth and how
    deep the wind stirs, m, and which water it holds."""

    air_c: float = Field(ge=-30, le=-1, default=-10.0)
    depth_m: float = Field(ge=3, le=20, default=5.0)
    stir_m: float = Field(ge=0.5, le=20, default=1.0)
    world: Literal["real", "plain", "sinks"] = "real"


# ── the taller, the better it draws ──────────────────────────────────────────
# No route: the page asks the port (``simulate/chimneydraft.ts``).


class ChimneydraftIn(_In):
    """The page's start, bounded as the engine's ``Chimney`` (``chimney_draught.py``): the flue's height and width, the
    temperatures inside and outside, the resistance on the way, and the wall."""

    height_m: float = Field(ge=2, le=200)
    diameter_m: float = Field(ge=0.1, le=12)
    inside_c: float = Field(ge=0, le=800)
    outside_c: float = Field(ge=-30, le=45)
    losses: float = Field(ge=1, le=30)
    wall: Literal["soot", "sheet"]


# ── a reactor nobody built ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oklo.ts``).


class OkloIn(_In):
    """The page's start, bounded as the engine's ``Seam`` (``natural_reactor.py``): how long ago, 10⁶ years, the water
    molecules to one uranium atom and what the foreign matter swallows, barns for each uranium atom."""

    age_myr: float = Field(ge=0, le=3000, default=2000.0)
    water: float = Field(ge=0, le=10, default=1.5)
    poison_b: float = Field(ge=0, le=20, default=2.0)


# ── when the mirror fogs ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fogmirror.ts``).


class FogmirrorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dew_point.py``): glasses or a mirror, the room's air, °C and
    %, the glass at the start, °C, the air outside, °C and %, and the time since the start, s."""

    thing: Literal["glasses", "mirror"] = "glasses"
    room_c: float = Field(ge=10, le=30, default=21.0)
    humidity_pct: float = Field(ge=1, le=100, default=50.0)
    surface_c: float = Field(ge=-15, le=30, default=0.0)
    outside_c: float = Field(ge=-15, le=30, default=0.0)
    outside_pct: float = Field(ge=30, le=100, default=80.0)
    seconds: float = Field(ge=0, le=14_400, default=60.0)


# ── the wind that shook a bridge apart ───────────────────────────────────────
# No route: the page asks the port (``simulate/flutter.ts``).


class FlutterIn(_In):
    """The page's start, bounded as the engine's ``Deck`` (``bridge_flutter.py``): the wind, m/s, the deck's own damping, of
    the critical one, and its stiffness against twisting, times the old bridge's."""

    wind_m_s: float = Field(ge=0, le=28, default=18.77568)
    damping: float = Field(ge=0.002, le=0.02, default=0.005)
    stiffness: float = Field(ge=0.5, le=10, default=1.0)


# ── when all atoms do the same ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/condensate.ts``).


class CondensateIn(_In):
    """The page's start, bounded as the engine's ``Gas`` (``bose_einstein_gas.py``): the atoms, the trap's swings a second
    and the temperature in nK."""

    atoms: float = Field(ge=1000, le=1_000_000, default=40_000)
    trap_hz: float = Field(ge=50, le=200, default=187.0)
    temperature_nk: float = Field(ge=5, le=1000, default=400.0)


class XraytubeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``xray_tube.py``): the anode's metal, the voltage, kV, the
    aluminium in the beam, mm, and the limb's thickness, cm. No route: the page asks the port."""

    metal: Literal["tungsten", "molybdenum", "copper"] = "tungsten"
    voltage_kv: float = Field(ge=20, le=150, default=100.0)
    filter_mm: float = Field(ge=0, le=10, default=2.5)
    limb_cm: float = Field(ge=2, le=25, default=5.0)


# ── positive, and mostly healthy still ───────────────────────────────────────
# No route: the page asks the port (``simulate/bayestest.ts``).


class BayestestIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``positive_test.py``): what is sorted, the ill of a thousand,
    the test's sensitivity and specificity, %, and how many tests must agree."""

    kind: Literal["illness", "mail"] = "illness"
    sick: float = Field(ge=1, le=500, default=3.0)
    sensitivity_pct: float = Field(ge=50, le=100, default=99.0)
    specificity_pct: float = Field(ge=80, le=100, default=99.0)
    tests: int = Field(ge=1, le=2, default=1)


# ── the dice nobody can know ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/quantumdice.ts``).


class QuantumdiceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quantum_random.py``): whose bits fall, the computer's seed
    and its length in bits, the photons' draw, the bits so far, and the share the uneven mirror lets through."""

    source: Literal["computer", "photon", "pi"] = "computer"
    seed_bits: int = Field(ge=4, le=16, default=16)
    seed: int = Field(ge=1, le=65_536, default=1905)
    photon_seed: int = Field(ge=0, le=0xFFFFFFFF, default=1900)
    bits: int = Field(ge=0, le=200, default=0)
    through: float = Field(ge=0.1, le=0.9, default=0.7)


# ── iron's hidden magnets ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/domains.ts``).


class DomainsIn(_In):
    """The page's start, bounded as the engine's ``Nail`` (``magnetic_domains.py``): the domains across and along the
    nail, the spread of their own fields, a neighbour's push, the grip, and which nail."""

    rows: int = Field(ge=1, le=120)
    cols: int = Field(ge=1, le=120)
    spread: float = Field(ge=0, le=10)
    coupling: float = Field(ge=0, le=10)
    grip: float = Field(ge=0, le=10)
    seed: int = Field(ge=0, le=4_294_967_295)


# ── the clock runs slow in the mountains ─────────────────────────────────────
# No route: the page asks the port (``simulate/gravitypendulum.ts``).


class GravitypendulumIn(_In):
    """The page's start, bounded as the engine's ``Trip`` (``gravity_pendulum.py``): the latitudes, degrees, and heights, m,
    where the clock was set right and where it goes, how much of the rock counts, %, and how much warmer it is, °C."""

    home_deg: float = Field(ge=0, le=90, default=47.5)
    home_m: float = Field(ge=0, le=9000, default=735.0)
    there_deg: float = Field(ge=0, le=90, default=47.42)
    there_m: float = Field(ge=0, le=9000, default=2941.0)
    rock_pct: float = Field(ge=0, le=100, default=67.0)
    warmer_c: float = Field(ge=-40, le=40, default=0.0)


# ── the mass that stays put ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seismometer.ts``).


class SeismometerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``seismograph.py``): who moves the floor, its period, s, and
    way, mm, the mass's own period, s, and its damping."""

    shake: Literal["wave", "hand"] = "wave"
    ground_s: float = Field(ge=0.2, le=10, default=0.5)
    amplitude_mm: float = Field(ge=1, le=10, default=5)
    own_s: float = Field(ge=0.5, le=10, default=5)
    damping: float = Field(ge=0.05, le=1.5, default=0.7)


# ── noise one does not hear ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fmradio.ts``).


class FmradioIn(_In):
    """The page's start, bounded as the engine's ``Broadcast`` (``frequency_modulation.py``): what disturbs, how strong it is
    against the station's wave, and how many times the highest tone the beat swings."""

    kind: Literal["crackle", "hiss", "station"] = "crackle"
    strength: float = Field(ge=0, le=1.5, default=0.2)
    spread: int = Field(ge=1, le=5, default=5)


# ── why coffee spills ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coffeespill.ts``).


class CoffeespillIn(_In):
    """The page's start, bounded as the engine's ``Walk`` (``sloshing_cup.py``): how far across the cup is and how deep the
    coffee, steps a second, the cup's way with the steps and with twice their beat, and how fast a wave dies away, 1/s."""

    across_cm: float = Field(ge=4, le=25, default=8.2)
    depth_cm: float = Field(ge=1, le=9, default=8.0)
    steps_hz: float = Field(ge=1, le=2.5, default=1.7)
    sway_mm: float = Field(ge=0, le=10, default=5.0)
    second_mm: float = Field(ge=0, le=2, default=0.7)
    dying: float = Field(ge=0.1, le=4, default=0.67)


# ── springs alone will not do ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shockabsorber.ts``).


class ShockabsorberIn(_In):
    """The page's start, bounded as the engine's ``Ride`` (``car_suspension.py``): the damper, N·s/m, the spring, N/m,
    the bump's height, m, and the car's speed, km/h."""

    damper_nsm: float = Field(ge=0, le=5000, default=0.0)
    spring_nm: float = Field(ge=15_000, le=40_000, default=20_000.0)
    height_m: float = Field(ge=0.02, le=0.08, default=0.05)
    speed_kmh: float = Field(ge=10, le=50, default=30.0)


# ── the switch that counts ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rcd.ts``).


class RcdIn(_In):
    """The page's start, bounded as the engine's ``Circuit`` (``residual_current.py``): the appliance's current, A, the side
    path's resistance, kΩ, the device's rated residual current, mA, and where the side path leads."""

    load_a: float = Field(ge=0, le=16, default=10.0)
    path_kohm: float = Field(ge=1, le=100, default=1.0)
    rated_ma: float = Field(ge=10, le=300, default=30.0)
    path: Literal["ground", "wires"] = "ground"


# ── important, seen from where ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/pagerank.ts``).


class PagerankIn(_In):
    """The page's start, bounded as the engine's ``Web`` (``trusted_start.py``): one of its webs, the probability of
    following a link, the link farm's pages, whether a page was taken in, and the start pages, none for every page."""

    web: Literal["town", "four"] = "town"
    d: float = Field(ge=0.5, le=0.95, default=0.85)
    farm: int = Field(ge=0, le=10, default=8)
    caught: bool = False
    homes: tuple[Annotated[int, Field(ge=0, le=9)], ...] = Field(max_length=10, default=())


# ── the jolt that stops the whirl ────────────────────────────────────────────
# No route: the page asks the port (``simulate/defib.ts``).


class DefibIn(_In):
    """The page's start, bounded as its sliders (the engine's ``Jolt``, ``defibrillator.py``): the energy in the capacitor, J,
    its size, µF, the chest's resistance, Ω, how far the jolt lifts every cell of the sheet, and its pacemaker."""

    energy_j: float = Field(ge=10, le=400, default=150.0)
    capacitance_uf: float = Field(ge=5, le=200, default=100.0)
    resistance_ohm: float = Field(ge=25, le=1000, default=80.0)
    strength: float = Field(ge=0.05, le=0.95, default=0.8)
    pacemaker: bool = True


# ── how far one word is from another ─────────────────────────────────────────
# No route: the page asks the port (``simulate/editdistance.ts``).


class EditdistanceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``edit_distance.py``): the two words, what a change counts, and
    the word typed in the second card."""

    a: str = Field(max_length=15, default="KITTEN")
    b: str = Field(max_length=15, default="SITTING")
    keys: Literal["alike", "qwertz", "qwerty", "azerty"] = "alike"
    typed: str = Field(max_length=15, default="GOTEL")


# ── why geese fly in a wedge ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vformation.ts``).


class VformationIn(_In):
    """The page's start, bounded as the engine's ``Flock`` (``formation_flight.py``): how many geese, the gap between
    neighbours' wing tips (below naught they overlap), how far each flies behind the one before and the span, metres."""

    geese: int = Field(ge=2, le=9, default=7)
    gap_m: float = Field(ge=-1.85, le=1.5, default=0.2)
    behind_m: float = Field(ge=0.5, le=6, default=2.0)
    span_m: float = Field(ge=1.25, le=1.85, default=1.5)


# ── why the föhn is warm ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/foehn.ts``).


class FoehnIn(_In):
    """The page's start, bounded as the engine's ``Crossing`` (``foehn_wind.py``): the height the air comes from and the
    crest, m (the engine checks that the one is not above the other); the windward valley's temperature, °C; how fast the
    standing air cools with height, K/km; its humidity, %."""

    source_m: float = Field(ge=0, le=5000, default=0.0)
    crest_m: float = Field(ge=500, le=5000, default=3000.0)
    temp_c: float = Field(ge=-20, le=35, default=15.0)
    lapse_k_km: float = Field(ge=0, le=9, default=6.0)
    humidity_pct: float = Field(ge=5, le=100, default=80.0)


class CountercurrentIn(_In):
    """The page's start, bounded as the engine's ``Leg`` (``counter_current.py``): how artery and vein lie, W/K between
    them, ml of blood a minute and the ground in °C. No route: the page asks the port."""

    arrangement: Literal["apart", "same", "opposite"] = "apart"
    contact_w_k: float = Field(ge=0, le=10, default=3.0)
    flow_ml_min: float = Field(ge=1, le=50, default=5.0)
    ground_c: float = Field(ge=-10, le=20, default=0.0)


# ── first nothing, then all of it ────────────────────────────────────────────
# No route: the page asks the port (``simulate/ketchup.ts``).


class KetchupIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``yield_stress.py``): the tube's width, mm, its tilt, degrees,
    what the rested ketchup holds, Pa, the minutes it has stood, and the jolt in g."""

    diameter_mm: float = Field(ge=2, le=30, default=14.0)
    tilt_deg: float = Field(ge=0, le=90, default=90.0)
    rest_pa: float = Field(ge=8.544, le=200, default=45.0)
    wait_min: float = Field(ge=0, le=60, default=10.0)
    jolt_g: float = Field(ge=0, le=10, default=1.0)


# ── whoever has less is likelier to lose ─────────────────────────────────────
# No route: the page asks the port (``simulate/ruin.ts``).


class RuinIn(_In):
    """The page's start, bounded as the engine's ``Table`` (``gamblers_ruin.py``): the chips in both purses, the coin (fair,
    or red on a wheel with one zero or two), and what is staked a round, one chip or everything."""

    mine: int = Field(ge=1, le=100, default=10)
    other: int = Field(ge=1, le=100, default=30)
    coin: Literal["fair", "zero", "zeros"] = "fair"
    stake: Literal["one", "all"] = "one"


# ── why a knot holds ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/knots.ts``).


class KnotsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``knot_friction.py``): the knot, how tight (0 to 1), the
    friction coefficient, the pull on each rope and the hand at each free end, N, and the second card's closed rope."""

    knot: Literal["reef", "granny"] = "reef"
    tight: float = Field(ge=0, le=1, default=0.0)
    friction: float = Field(ge=0, le=0.5, default=0.22)
    pull_n: float = Field(ge=10, le=500, default=100.0)
    held_n: float = Field(ge=0, le=100, default=0.0)
    diagram: Literal["trefoil", "ring"] = "trefoil"


# ── which way the stripes go ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/barberpole.ts``).


class BarberpoleIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``aperture_problem.py``): the stripes' slope, degrees, their
    distance, cm, and speed across themselves, cm/s, the window, cm, the way the sheet moves and what is printed on it."""

    slope_deg: float = Field(ge=20, le=70, default=45.0)
    period_cm: float = Field(ge=1.5, le=5, default=3.0)
    across_cm_s: float = Field(ge=0.5, le=4, default=2.0)
    width_cm: float = Field(ge=2, le=20, default=6.0)
    height_cm: float = Field(ge=2, le=20, default=18.0)
    window: Literal["slit", "round"] = "slit"
    way: Literal["side", "up", "across"] = "side"
    pattern: Literal["stripes", "dots", "crossed"] = "stripes"


# ── one flash, two beeps ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/soundflash.ts``).


class SoundflashIn(_In):
    """The page's start, bounded as the engine's ``Trial`` (``sound_induced_flash.py``): flashes and beeps, how much later
    the sound comes, ms, the blur of eye and ear, and the belief beforehand that one event makes both."""

    flashes: int = Field(ge=1, le=2, default=1)
    beeps: int = Field(ge=0, le=2, default=2)
    delay_ms: float = Field(ge=0, le=500, default=0.0)
    eye: float = Field(ge=0.2, le=1.5, default=0.63)
    ear: float = Field(ge=0.2, le=1.5, default=0.33)
    common: float = Field(ge=0, le=1, default=0.62)


# ── the gong that blooms ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gong.ts``).


class GongIn(_In):
    """The page's start, bounded as the engine's ``Stroke`` (``gong_shimmer.py``): the beater's greatest push, N, how long it
    touches the sheet, s, and the sheet's thickness, m."""

    force_n: float = Field(ge=1, le=120, default=80.0)
    contact_s: float = Field(ge=0.016, le=0.04, default=0.024)
    thickness_m: float = Field(ge=0.0008, le=0.0015, default=0.001)


# ── the cord that winds up ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tetherball.ts``).


class TetherballIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tether_winding.py``): the ball, kg, the cord and the pole's
    radius, m, the speed at the start, m/s, and the part of the cord left when the run ends."""

    mass_kg: float = Field(ge=0.05, le=1, default=0.27)
    cord_m: float = Field(ge=1, le=3, default=2.5)
    pole_m: float = Field(ge=0.02, le=0.1, default=0.05)
    speed_m_s: float = Field(ge=2, le=6, default=5.0)
    left: float = Field(ge=0.3, le=0.9, default=0.5)


# ── the pendulum that always takes the same time ─────────────────────────────
# No route: the page asks the port (``simulate/cycloidpendulum.ts``).


class CycloidpendulumIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cycloidal_pendulum.py``): both strings, m, the cheeks' size (0 none,
    1 Huygens'), and how far out the two pendulums are let go, degrees each side."""

    length_m: float = Field(ge=0.25, le=2, default=1.0)
    cheeks: float = Field(ge=0, le=1.3, default=0.0)
    wide_deg: float = Field(ge=4, le=70, default=50.0)
    narrow_deg: float = Field(ge=1, le=20, default=10.0)


# ── what cracks in a finger ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/knucklecrack.ts``).


class KnucklecrackIn(_In):
    """The page's start, bounded as the engine's ``Joint`` (``knuckle_crack.py``): the pull, N, the gap at rest, mm, the last
    crack's gas as a ball's radius, mm, the share of gas the fluid already holds, and the minutes since that crack."""

    pull_n: float = Field(ge=0, le=120, default=0.0)
    gap_mm: float = Field(ge=0.3, le=2, default=0.93)
    bubble_mm: float = Field(ge=0.5, le=3, default=2.5)
    dissolved: float = Field(ge=0, le=0.6, default=0.0)
    minutes: float = Field(ge=0, le=60, default=60.0)


# ── the wine that climbs its glass ───────────────────────────────────────────
# No route: the page asks the port (``simulate/wineglass.ts``).


class WineglassIn(_In):
    """The page's start, bounded as the engine's ``Glass`` (``tears_of_wine.py``): alcohol by volume, per cent, the wall's
    steepness, degrees, the film's thickness, μm, the still air over it, mm, and whether a lid is on."""

    strength_pct: float = Field(ge=1, le=70, default=13.0)
    slope_deg: float = Field(ge=10, le=90, default=45.0)
    film_um: float = Field(ge=10, le=80, default=30.0)
    air_mm: float = Field(ge=2, le=20, default=10.0)
    covered: bool = False


# ── the bread that falls on its butter ───────────────────────────────────────
# No route: the page asks the port (``simulate/toast.ts``).


class ToastIn(_In):
    """The page's start, bounded as the engine's ``Toast`` (``tumbling_toast.py``): the middle beyond the edge, cm, its
    speed outwards, m/s, the table's height and the slice's length and thickness, cm, and both frictions at the edge."""

    overhang_cm: float = Field(ge=0.1, le=5, default=0.5)
    push_m_s: float = Field(ge=0, le=2, default=0.0)
    height_cm: float = Field(ge=30, le=350, default=76.0)
    length_cm: float = Field(ge=6, le=20, default=10.2)
    thick_cm: float = Field(ge=0, le=3, default=1.3)
    grip: float = Field(ge=0, le=1, default=0.32)
    slide: float = Field(ge=0, le=1, default=0.24)


# ── louder without a battery ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/megaphone.ts``).


class MegaphoneIn(_In):
    """The page's start, bounded as the engine's ``Funnel`` (``horn_loudspeaker.py``): the funnel's shape, its opening's
    diameter and its length, cm, the pitch, Hz, and the listener's angle off its direction, degrees."""

    shape: Literal["cone", "flared"] = "cone"
    opening_cm: float = Field(ge=6, le=40, default=24.0)
    length_cm: float = Field(ge=20, le=100, default=40.0)
    pitch_hz: float = Field(ge=100, le=4000, default=1000.0)
    angle_deg: float = Field(ge=0, le=90, default=0.0)


# ── chilli opens the heat sensor ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/chilli.ts``).


class ChilliIn(_In):
    """The page's start, bounded as the engine's ``Mouth`` (``chilli_heat.py``): the mouth's temperature, °C, capsaicin at the
    channel, nmol/L, and the voltage inside against outside, mV."""

    temperature_c: float = Field(ge=17, le=45, default=37.0)
    capsaicin_nm: float = Field(ge=0, le=100, default=10.0)
    voltage_mv: float = Field(ge=-100, le=0, default=-60.0)


# ── the one red thing ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/findred.ts``).


class FindredIn(_In):
    """The page's start, bounded as the engine's ``Search`` (``visual_search.py``): the things in the field, the red
    share of all but the T, how long a look at one thing takes and how long everything else, ms."""

    things: int = Field(ge=2, le=48, default=30)
    red_share: float = Field(ge=0, le=1, default=1.0)
    look_ms: float = Field(ge=10, le=150, default=60.0)
    start_ms: float = Field(ge=200, le=800, default=400.0)


# ── how many balls one can follow ────────────────────────────────────────────
# No route: the page asks the port (``simulate/trackballs.ts``).


class TrackballsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``object_tracking.py``): the balls and how many of them are to
    be followed, their speed, diameters a second, and how long the model's look rests on one, ms."""

    balls: int = Field(ge=3, le=16, default=10)
    targets: int = Field(ge=1, le=8, default=4)
    speed: float = Field(ge=0.5, le=20, default=4.0)
    look_ms: int = Field(ge=20, le=300, default=70)


# ── the small box that feels heavier ─────────────────────────────────────────
# No route: the page asks the port (``simulate/sizeweight.ts``).


class SizeweightIn(_In):
    """The page's start, bounded as the engine's ``Boxes`` (``size_weight.py``): both boxes' volumes, cm³, and weights, g."""

    small_cm3: float = Field(ge=500, le=700, default=550.0)
    large_cm3: float = Field(ge=750, le=1000, default=950.0)
    small_g: float = Field(ge=175, le=475, default=375.0)
    large_g: float = Field(ge=175, le=575, default=375.0)


# ── the dress of two colours ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thedress.ts``).


class ThedressIn(_In):
    """The page's start, bounded as the engine's ``Lamp`` (``colour_constancy.py``): the lamp's temperature, K, and its light
    on the dress, in screen whites."""

    kelvin: float = Field(ge=2800, le=20000, default=6500.0)
    level: float = Field(ge=0.5, le=5, default=1.0)


# ── the triangle nobody drew ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/illusorytriangle.ts``).


class IllusorytriangleIn(_In):
    """The page's start, bounded as the engine's ``Discs`` (``illusory_contours.py``): the triangle's side, cm, the discs'
    diameter as a share of it, the wedge cut out and the discs' turn, degrees, and the eye's distance, cm."""

    side_cm: float = Field(ge=1.5, le=20, default=8.0)
    share: float = Field(ge=0.1, le=0.95, default=0.6)
    notch_deg: float = Field(ge=10, le=180, default=60.0)
    turn_deg: float = Field(ge=0, le=180, default=0.0)
    distance_cm: float = Field(ge=20, le=200, default=60.0)


# ── the ball that turns late ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bowlinghook.ts``).


class BowlinghookIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``bowling_hook.py``): the ball's speed, its turns a minute,
    how far to the left of its way they would roll it, how far the oil reaches, m, and the aim to the right."""

    speed_m_s: float = Field(ge=5, le=11, default=8.0)
    revs_rpm: float = Field(ge=0, le=600, default=350.0)
    rotation_deg: float = Field(ge=0, le=90, default=45.0)
    oil_m: float = Field(ge=0, le=18.288, default=12.2)
    aim_deg: float = Field(ge=0, le=5, default=2.75)


# ── small means fast ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/somersault.ts``).


class SomersaultIn(_In):
    """The page's start, bounded as the engine's ``Diver`` (``somersault_tuck.py``): the posture in the air, the angular
    momentum from the platform, kg·m²/s, the tower's height, m, and when the diver opens out, s."""

    posture: Literal["straight", "pike", "tuck"] = "tuck"
    momentum: float = Field(ge=40, le=125, default=75.0)
    height_m: float = Field(ge=3, le=10, default=10.0)
    open_s: float = Field(ge=0.35, le=1.55, default=0.865)


# ── the hole in the pavement ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/streetpainting.ts``).


class StreetpaintingIn(_In):
    """The page's start, bounded as the engine's ``Painting`` (``anamorphic_floor.py``): a pit or a block, its depth or
    height, how far its front edge is from the painter's spot and how high the painter's eye, m; where the onlooker
    stands from that spot, to the right and back, and how high that eye is, m."""

    kind: Literal["pit", "block"] = "pit"
    size_m: float = Field(ge=0.2, le=4, default=1.0)
    near_m: float = Field(ge=1, le=4, default=2.0)
    eye_m: float = Field(ge=1.4, le=2, default=1.6)
    aside_m: float = Field(ge=-3, le=3, default=0.0)
    back_m: float = Field(ge=-0.5, le=3, default=0.0)
    viewer_m: float = Field(ge=1.1, le=2, default=1.6)


# ── the guitar that hardly sounds ────────────────────────────────────────────
# No route: the page asks the port (``simulate/guitarpickup.ts``).


class GuitarpickupIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``guitar_pickup.py``): the pickup's and the pluck's distance from
    the bridge, m, the fret, the string's material, the coils, the length of string one coil hears, m, and the hum in one
    coil, as a string's speed, m/s."""

    pickup_m: float = Field(ge=0.03, le=0.17, default=0.161925)
    pluck_m: float = Field(ge=0.04, le=0.2, default=0.1)
    fret: int = Field(ge=0, le=12, default=0)
    material: Literal["steel", "nylon"] = "steel"
    coils: Literal["one", "alike", "turned"] = "one"
    width_m: float = Field(ge=0, le=0.04, default=0.0254)
    hum_m_s: float = Field(ge=0, le=0.5, default=0.2)


# ── leaving the fridge open ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fridgeopen.ts``).


class FridgeopenIn(_In):
    """The page's start, bounded as the engine's ``Kitchen`` (``open_fridge.py``): how the fridge stands, its power, the
    heat it draws for each unit of electricity, the kitchen's floor and what the kitchen passes on per kelvin."""

    setup: Literal["closed", "open", "outside"] = "open"
    power_w: float = Field(ge=50, le=200, default=100.0)
    cop: float = Field(ge=0.5, le=5, default=2.0)
    area_m2: float = Field(ge=8, le=30, default=12.0)
    loss_w_k: float = Field(ge=0, le=60, default=20.0)


# ── braking fills the battery ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/recuperation.ts``).


class RecuperationIn(_In):
    """The page's start, bounded as the engine's ``Pass`` (``regenerative_braking.py``): the pass's height and slope, the
    speed over it, the car's mass and the most power its battery takes in."""

    height_m: float = Field(ge=100, le=2000, default=1000.0)
    grade_pct: float = Field(ge=2, le=15, default=8.0)
    speed_km_h: float = Field(ge=20, le=100, default=60.0)
    mass_kg: float = Field(ge=1000, le=3500, default=1800.0)
    limit_kw: float = Field(ge=0, le=150, default=60.0)


# ── a sail in one's own wind ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fanboat.ts``).


class FanboatIn(_In):
    """The page's start, bounded as the engine's ``Cart`` (``fan_and_sail.py``): the share of the fan's air the sail catches,
    by how much it turns it and what share of its speed it leaves it, the jet's speed and the wheels' friction."""

    caught: float = Field(ge=0, le=1, default=1.0)
    turn_deg: float = Field(ge=90, le=170, default=90.0)
    kept: float = Field(ge=0, le=1, default=0.78)
    jet_m_s: float = Field(ge=1, le=6, default=3.0)
    friction_n: float = Field(ge=0, le=0.1, default=0.02)


# ── catch the ruler ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rulerdrop.ts``).


class RulerdropIn(_In):
    """The page's start, bounded as the engine's ``Drop`` (``ruler_drop.py``): how far the ruler fell on Earth before the
    fingers closed and how long the banknote is, mm, and where both fall for the drawing."""

    fell_mm: float = Field(ge=10, le=500, default=200.0)
    note_mm: float = Field(ge=100, le=200, default=137.0)
    place: Literal["earth", "moon"] = "earth"


# ── the mirror that wobbles ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/adaptivemirror.ts``).


class AdaptivemirrorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``adaptive_optics.py``): the telescope's width, m, how wide a
    calm patch of air is in visible light, m, the wind, m/s, the pushers in a row across the mirror, and how often a
    second it is set, Hz."""

    diameter_m: float = Field(ge=1, le=10, default=8.2)
    fried_m: float = Field(ge=0.08, le=0.25, default=0.12)
    wind_m_s: float = Field(ge=3, le=40, default=10.0)
    across: int = Field(ge=2, le=41, default=39)
    rate_hz: float = Field(ge=50, le=2000, default=1000.0)


# ── a sling into space ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spinlaunch.ts``).


class SpinlaunchIn(_In):
    """The page's start, bounded as the engine's ``Sling`` (``spin_launch.py``): the tip's speed, m/s, the arm's length, m,
    what it is made of and how many times stronger than it needs to be, the load's mass, kg, and width, m, and how
    steeply it flies off, degrees."""

    speed_m_s: float = Field(ge=300, le=6000, default=2100.0)
    arm_m: float = Field(ge=5, le=100, default=45.0)
    material: Literal["steel", "composite", "spectra", "carbon"] = "carbon"
    safety: float = Field(ge=1, le=4, default=2.0)
    mass_kg: float = Field(ge=100, le=20_000, default=11_200.0)
    width_m: float = Field(ge=0.3, le=1.5, default=1.0)
    angle_deg: float = Field(ge=20, le=90, default=35.0)


# ── the Earth is not round ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/earthbulge.ts``).


class EarthbulgeIn(_In):
    """The page's start, bounded as the engine's ``Ball`` (``earth_bulge.py``): the radius of the sphere of the same
    volume, km, the mean density, kg/m³, the share of the mass in the middle and the length of a turn, h."""

    radius_km: float = Field(ge=100, le=200_000, default=6371.0)
    density: float = Field(ge=300, le=10_000, default=5513.0)
    core: float = Field(ge=0, le=1, default=0.0)
    day_h: float = Field(ge=1, le=100, default=23.9345)


# ── falling through the Earth ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gravitytunnel.ts``).


class GravitytunnelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gravity_tunnel.py``): how far apart the tunnel's ends are along
    the ground, km, and whether the Earth is evenly dense or layered."""

    distance_km: float = Field(ge=100, le=20015, default=9000.0)
    earth: Literal["uniform", "layered"] = "uniform"


# ── weight made by turning ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spinhabitat.ts``).


class SpinhabitatIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rotating_habitat.py``): from the axis to the floor, m, turns a
    minute, the hand above the floor, m, what is done with the ball and how fast it is thrown, m/s."""

    radius_m: float = Field(ge=8, le=1000, default=10.0)
    rpm: float = Field(ge=0.5, le=15, default=9.5)
    height_m: float = Field(ge=0.5, le=5, default=1.5)
    throw: Literal["drop", "up", "with", "against"] = "drop"
    speed_m_s: float = Field(ge=0, le=25, default=3.0)


# ── why the room keeps turning ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/dizzy.ts``).


class DizzyIn(_In):
    """The page's start, bounded as the engine's ``Spin`` (``semicircular_canals.py``): the chair's speed, degrees a second, the
    time until the brake and the braking, s, and how slowly the feeling fades, s."""

    speed_deg_s: float = Field(ge=10, le=180, default=90.0)
    turn_s: float = Field(ge=1, le=120, default=60.0)
    brake_s: float = Field(ge=0.5, le=60, default=0.5)
    tau_s: float = Field(ge=2, le=30, default=8.89)


# ── which note was that ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pitchfinder.ts``).


class PitchfinderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pitch_detection.py``): the string as its piano key, how many cents it
    is out of tune, its sound, the hiss, per cent, and which one, the share of the highest peak that is good enough, per
    cent, and the visitor's own shift, ms."""

    key: int = Field(ge=20, le=49, default=25)
    cents: float = Field(ge=-45, le=45, default=0.0)
    sound: Literal["pure", "full", "octave", "missing"] = "octave"
    hiss_pct: float = Field(ge=0, le=100, default=10.0)
    seed: int = Field(ge=0, lt=2**32, default=1)
    enough_pct: float = Field(ge=50, le=100, default=90.0)
    shift_ms: float = Field(ge=0, le=24.9, default=3.0)


# ── how many are calling out there ───────────────────────────────────────────
# No route: the page asks the port (``simulate/drake.ts``).


class DrakeIn(_In):
    """The page's start, bounded as the engine's ``Guess`` (``drake_equation.py``): the stars formed a year, the share with
    planets, the habitable ones of such a star, the shares with life, intelligence and signals, the years these last; and how
    uncertain life's rate is, in powers of ten."""

    rate: float = Field(ge=1, le=100, default=1.0)
    planets: float = Field(ge=0.1, le=1, default=0.2)
    habitable: float = Field(ge=0.1, le=10, default=1.0)
    life: float = Field(ge=1e-8, le=1, default=1.0)
    mind: float = Field(ge=0.001, le=1, default=1.0)
    signal: float = Field(ge=0.01, le=1, default=0.1)
    years: float = Field(ge=100, le=1e10, default=1000.0)
    spread: float = Field(ge=0, le=50, default=50.0)


# ── the satellite that keeps to the clock ────────────────────────────────────
# No route: the page asks the port (``simulate/sunsync.ts``).


class SunsyncIn(_In):
    """The page's start, bounded as the engine's ``Orbit`` (``sun_synchronous_orbit.py``): the height, km, the tilt against
    the equator, degrees, and the local time of the crossing southwards on the first day, h."""

    height_km: float = Field(ge=200, le=6500, default=786.0)
    tilt_deg: float = Field(ge=0, le=180, default=90.0)
    hour: float = Field(ge=0, le=24, default=10.5)


# ── the planet found by reckoning ────────────────────────────────────────────
# No route: the page asks the port (``simulate/neptune.ts``).


class NeptuneIn(_In):
    """The page's start, bounded as the engine's ``Planet`` (``neptune_discovery.py``): the unseen planet's direction on
    1 January 1847, degrees, its distance from the Sun, au, and its mass, Earth masses."""

    direction_deg: float = Field(ge=0, le=360, default=250.0)
    distance_au: float = Field(ge=25, le=45, default=30.07)
    mass_earths: float = Field(ge=0, le=120, default=20.0)


# ── the candles that flicker in time ─────────────────────────────────────────
# No route: the page asks the port (``simulate/candlesync.ts``).


class CandlesyncIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``candle_oscillator.py``): one bundle or two, the candles of
    one alone, the distance of two, cm, how much of a pulse the second is behind, and whether they share their air."""

    bundles: int = Field(ge=1, le=2, default=2)
    candles: int = Field(ge=1, le=12, default=3)
    distance_cm: float = Field(ge=2, le=8, default=2.2)
    lag: float = Field(ge=0.02, le=0.5, default=0.25)
    coupled: bool = True


# ── the ship that brakes to catch up ─────────────────────────────────────────
# No route: the page asks the port (``simulate/docking.ts``).


class DockingIn(_In):
    """The page's start, bounded as the engine's ``Approach`` (``orbital_rendezvous.py``): the station's height and the gap to
    the ship behind it, km, the size of a push, m/s, and the laps the catching up may take."""

    height_km: float = Field(ge=200, le=1000, default=400.0)
    gap_km: float = Field(ge=1, le=20, default=5.0)
    push_m_s: float = Field(ge=0.01, le=2, default=0.3)
    laps: int = Field(ge=1, le=3, default=1)


# ── the ball on a fingertip ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fingerball.ts``).


class FingerballIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ball_on_finger.py``): the spin, turns a second, the ball's
    diameter and build, the fingertip's radius and the rubbed patch's, m, and the lean as it is let go, degrees."""

    spin_hz: float = Field(ge=0, le=30, default=8.0)
    diameter_m: float = Field(ge=0.05, le=1, default=0.24)
    build: Literal["shell", "solid"] = "shell"
    tip_m: float = Field(ge=0, le=0.5, default=0.008)
    patch_m: float = Field(ge=0, le=0.02, default=0.003)
    lean_deg: float = Field(ge=0.01, le=20, default=2.0)


# ── the magnet that turns ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/einsteindehaas.ts``).


class EinsteindehaasIn(_In):
    """The page's start, bounded as the engine's ``Rod`` (``einstein_de_haas.py``): the rod's thickness, its magnetism and
    what carries it, the inertia of mirror and holder, a swing's time and how fast it fades, the scale's distance and how
    often the magnetism goes up and down in the time of a swing."""

    diameter_mm: float = Field(ge=1, le=10, default=2.0)
    magnet_ka_m: float = Field(ge=100, le=1717, default=1700.0)
    bearer: Literal["orbit", "iron", "spin"] = "iron"
    extra_pct: float = Field(ge=0, le=60, default=20.0)
    swing_s: float = Field(ge=0.02, le=8, default=4.0)
    fade_s: float = Field(ge=0.5, le=40, default=10.0)
    scale_m: float = Field(ge=0.3, le=20, default=2.0)
    beat: float = Field(ge=0.5, le=1.5, default=1.0)


# ── equally loud is not equally strong ───────────────────────────────────────
# No route: the page asks the port (``simulate/equalloud.ts``).


class EqualloudIn(_In):
    """The page's start, bounded as the engine's ``Knob`` (``equal_loudness.py``): the other tone's pitch, how loud both tones
    are at first, and by how many decibels both are turned down."""

    hz: float = Field(ge=20, le=12500, default=50.0)
    loud_phon: float = Field(ge=40, le=80, default=80.0)
    down_db: float = Field(ge=0, le=60, default=30.0)


# ── the hill everyone sees differently ───────────────────────────────────────
# No route: the page asks the port (``simulate/contrastchart.ts``).


class ContrastchartIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``contrast_sensitivity.py``): how far away the eye is and how
    wide the picture, cm, and the visitor's mark, shares of the picture from the left and from the foot."""

    distance_cm: float = Field(ge=20, le=600, default=60.0)
    width_cm: float = Field(ge=5, le=60, default=16.0)
    across: float = Field(ge=0, le=1, default=0.5)
    up: float = Field(ge=0, le=1, default=0.5)


# ── two weights stop the satellite ───────────────────────────────────────────
# No route: the page asks the port (``simulate/despin.ts``).


class DespinIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``yoyo_despin.py``): the satellite's spin, rpm, each cord,
    m, each weight, kg, the satellite's moment of inertia, kg·m², and its radius, m."""

    spin_rpm: float = Field(ge=15, le=600, default=60.0)
    cord_m: float = Field(ge=0.5, le=15, default=3.0)
    weight_kg: float = Field(ge=0.03, le=3, default=0.5)
    inertia_kg_m2: float = Field(ge=2, le=500, default=20.0)
    radius_m: float = Field(ge=0.3, le=1, default=0.5)


# ── a battery made of cells ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/electriceel.ts``).


class ElectriceelIn(_In):
    """The page's start, bounded as the engine's ``Eel`` (``electric_eel.py``): the cells in a row and the rows, one cell's
    resistance, Ω, the water's conductivity, µS/cm, where the current goes, and the way back and the target, Ω."""

    cells: int = Field(ge=1, le=10_000, default=4000)
    columns: int = Field(ge=1, le=10_000, default=70)
    cell_ohm: float = Field(ge=1, le=1000, default=9.45)
    water_us_cm: float = Field(ge=10, le=60_000, default=100.0)
    contact: Literal["water", "leap", "arm"] = "water"
    return_ohm: float = Field(ge=100, le=100_000, default=5000.0)
    target_ohm: float = Field(ge=100, le=100_000, default=1000.0)


# ── when the front wheel rises ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/wheelie.ts``).


class WheelieIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``motorbike_wheelie.py``): the wheelbase, the centre of mass
    ahead of the rear wheel and over the road, m, the mass, kg, the tyres' grip; and the push, m/s², braking if negative.
    The engine's own check (the centre between the wheels) stays its own."""

    wheelbase_m: float = Field(ge=0.8, le=3, default=1.4)
    centre_m: float = Field(ge=0.05, le=2.95, default=0.7)
    height_m: float = Field(ge=0.2, le=2, default=0.7)
    mass_kg: float = Field(ge=10, le=2000, default=240.0)
    grip: float = Field(ge=0.05, le=2, default=1.2)
    push_ms2: float = Field(ge=-20, le=20, default=5.0)


# ── saving up for a flash ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flashcharge.ts``).


class FlashchargeIn(_In):
    """The page's start, bounded as the engine's ``Flash`` (``camera_flash.py``): the capacitor, µF, the voltage it is
    filled to, the power that fills it, W, the resistance of the lit tube, ohms, and how long it has been charging, s."""

    capacitance_uf: float = Field(ge=40, le=1000, default=160.0)
    volts: float = Field(ge=100, le=500, default=320.0)
    power_w: float = Field(ge=0.5, le=20, default=1.2)
    tube_ohm: float = Field(ge=0.3, le=3, default=1.0)
    waited_s: float = Field(ge=0, le=250, default=7.0)


# ── wind without a fan ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ionwind.ts``).


class IonwindIn(_In):
    """The page's start, bounded as the engine's ``Blower`` (``ionic_wind.py``): the voltage, the gap from the wires to
    the grid, the voltage at which the wires begin to make ions, and the face the wind comes out of."""

    voltage_kv: float = Field(ge=0, le=30, default=20.0)
    gap_mm: float = Field(ge=10, le=100, default=30.0)
    onset_kv: float = Field(ge=3, le=12, default=7.0)
    area_cm2: float = Field(ge=25, le=1000, default=100.0)


# ── light from the wheel ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bikedynamo.ts``).


class BikedynamoIn(_In):
    """The page's start, bounded as the engine's ``Ride`` (``bicycle_dynamo.py``): the speed, the resistance of the
    lamps and the inductance of the dynamo's coil."""

    speed_km_h: float = Field(ge=0, le=50, default=15.0)
    load_ohm: float = Field(ge=0, le=60, default=12.0)
    coil_mh: float = Field(ge=0, le=200, default=107.6)


# ── speeding up or climbing? ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/falseclimb.ts``).


class FalseclimbIn(_In):
    """The page's start, bounded as the engine's ``Flight`` (``somatogravic_illusion.py``): the acceleration along the
    nose, m/s², the nose over the horizon, degrees, how long the push lasts and how late the feeling comes, s, and what
    there is to see."""

    accel_ms2: float = Field(ge=-20, le=45, default=2.0)
    pitch_deg: float = Field(ge=-45, le=45, default=0.0)
    push_s: float = Field(ge=0.5, le=60, default=10.0)
    tau_s: float = Field(ge=0.1, le=30, default=2.0)
    view: Literal["none", "horizon"] = "none"


# ── the bird on the wire ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/birdwire.ts``).


class BirdwireIn(_In):
    """The page's start, bounded as the engine's ``Perch`` (``bird_on_wire.py``): the conductor and its current, A, the feet's
    distance, cm, the voltage between two conductors, kV, the bird's resistance, kΩ, and what else the bird touches."""

    wire: Literal["thin", "middle", "thick"] = "middle"
    current_a: float = Field(ge=0, le=910, default=200.0)
    feet_cm: float = Field(ge=1, le=30, default=5.0)
    line_kv: float = Field(ge=0.4, le=380, default=20.0)
    bird_kohm: float = Field(ge=0.8, le=100, default=44.4)
    touch: Literal["wire", "earth", "other"] = "wire"


# ── the storm that cuts the power ────────────────────────────────────────────
# No route: the page asks the port (``simulate/solarstorm.ts``).


class SolarstormIn(_In):
    """The page's start, bounded as the engine's ``Storm`` (``geomagnetic_storm.py``): how far the magnetic field swings, nT,
    and in what time, min, the ground's resistivity, Ω·m, the line's length, km, and its voltage, kV."""

    swing_nt: float = Field(ge=10, le=500, default=100.0)
    period_min: float = Field(ge=2, le=30, default=5.0)
    ground_ohm_m: float = Field(ge=10, le=20_000, default=10_000.0)
    length_km: float = Field(ge=10, le=1000, default=300.0)
    line_kv: Literal[230, 345, 500, 765] = 765


# ── the asteroid that flies apart ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/rubblepile.ts``).


class RubblepileIn(_In):
    """The page's start, bounded as the engine's ``Asteroid`` (``asteroid_spin_limit.py``): the heap's density, kg/m³, its
    diameter, m, and how long one turn takes, h."""

    density: float = Field(ge=800, le=4000, default=2250.0)
    diameter_m: float = Field(ge=10, le=10_000, default=1000.0)
    period_h: float = Field(ge=1, le=12, default=4.0)


# ── the tone behind the noise ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tonethroughnoise.ts``).


class TonethroughnoiseIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``continuity_illusion.py``): what fills the gap, the tone's level
    and the noise's, dB, the middle of the noise's band, Hz, its width, octaves, and the gap, ms."""

    fill: Literal["silence", "noise"] = "noise"
    tone_db: float = Field(ge=20, le=75, default=45.0)
    noise_db: float = Field(ge=30, le=80, default=70.0)
    noise_hz: float = Field(ge=250, le=4000, default=1000.0)
    wide_oct: float = Field(ge=0.3, le=3, default=1.0)
    gap_ms: float = Field(ge=50, le=400, default=200.0)


# ── hearing with 20 wires ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/implant.ts``).


class ImplantIn(_In):
    """The page's start: what goes in, a tune or the vowels, and the engine's ``Setup`` (``cochlear_implant.py``), bounded as
    there: the number of channels, the tune's first note and the voice's pitch, Hz."""

    sound: Literal["tune", "vowels"] = "tune"
    channels: int = Field(ge=1, le=32, default=4)
    note_hz: float = Field(ge=200, le=2000, default=523.3)
    voice_hz: float = Field(ge=80, le=300, default=120.0)


# ── turning in the head ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mentalrotation.ts``).


class MentalrotationIn(_In):
    """The page's start, bounded as the engine's ``Pair`` (``mental_rotation.py``): which of the things, whether it is
    mirrored and turned in space, by how much, and how fast it is turned back in the head, with the time for the rest."""

    shape: int = Field(ge=0, le=4, default=0)
    mirrored: bool = False
    in_depth: bool = True
    angle_deg: float = Field(ge=0, le=180, default=120.0)
    rate_deg_s: float = Field(ge=20, le=300, default=60.0)
    start_s: float = Field(ge=0.3, le=3, default=1.0)


# ── the metal that current sets free ─────────────────────────────────────────
# No route: the page asks the port (``simulate/aluminium.ts``).


class AluminiumIn(_In):
    """The page's start, bounded as the engine's ``Cell`` (``aluminium_smelting.py``): the current through the cell, kA, the
    carbon's distance from the liquid metal, cm, and the share of the current that ends up in metal, per cent."""

    current_ka: float = Field(ge=50, le=500, default=300.0)
    gap_cm: float = Field(ge=2, le=6, default=4.5)
    yield_pct: float = Field(ge=70, le=100, default=95.0)


# ── light in slices ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dimmer.ts``).


class DimmerIn(_In):
    """The page's start, bounded as the engine's ``Dimmer`` (``phase_dimmer.py``): how much of each half wave is blocked,
    degrees, whether its beginning or its end, and how slowly the lamp's light follows, ms."""

    blocked_deg: float = Field(ge=0, le=180, default=90.0)
    edge: Literal["leading", "trailing"] = "leading"
    lag_ms: float = Field(ge=0, le=50, default=10.5)


# ── the coil that throws sparks ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/teslacoil.ts``).


class TeslacoilIn(_In):
    """The page's start, bounded as the engine's ``Build`` (``tesla_coil.py``): the first capacitor and its voltage, the
    coupling, how much faster than the second the first circuit swings and the share of its swing it loses each time."""

    volts_kv: float = Field(ge=5, le=30, default=20.0)
    first_nf: float = Field(ge=5, le=100, default=47.0)
    coupling: float = Field(ge=0.02, le=0.6, default=0.1)
    tuning_pct: float = Field(ge=-30, le=30, default=0.0)
    loss_pct: float = Field(ge=0, le=30, default=2.0)


# ── where the cable is broken ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cableecho.ts``).


class CableechoIn(_In):
    """The page's start, bounded as the engine's ``Line`` (``cable_echo.py``): the fault, its place, the cable's length, m, the
    fault's resistance, Ω, the pulse's speed and the one the device is set to, shares of light's, the pulse's width, µs, and
    the loss, dB/km."""

    kind: Literal["open", "short", "joint", "leak", "sound"] = "open"
    place_m: float = Field(ge=10, le=4990, default=1025.0)
    length_m: float = Field(ge=200, le=5000, default=3000.0)
    ohm: float = Field(ge=1, le=1000, default=33.0)
    factor: float = Field(ge=0.4, le=0.9, default=0.57)
    set_factor: float = Field(ge=0.4, le=0.9, default=0.57)
    width_us: float = Field(ge=0.1, le=2, default=0.5)
    loss_db_km: float = Field(ge=0, le=5, default=3.0)


# ── the memory that keeps forgetting ─────────────────────────────────────────
# No route: the page asks the port (``simulate/dram.ts``).


class DramIn(_In):
    """The page's start, bounded as the engine's ``Memory`` (``dram_refresh.py``): whether the memory has power, how often
    every row is refreshed, s, and its temperature, °C."""

    power: bool = True
    interval_s: float = Field(ge=0.064, le=64, default=0.064)
    temperature_c: float = Field(ge=-50, le=85, default=45.0)


# ── the old pane with the thick foot ─────────────────────────────────────────
# No route: the page asks the port (``simulate/windowglass.ts``).


class WindowglassIn(_In):
    """The page's start, bounded as the engine's ``Pane`` (``glass_transition.py``): how warm the pane is, how long it
    stands, how tall it is and where it was cut thicker."""

    temperature_c: float = Field(ge=20, le=800, default=20.0)
    span: Literal["hour", "year", "cathedral", "billion", "universe"] = "cathedral"
    height_m: float = Field(ge=0.2, le=3, default=1.0)
    cut: Literal["even", "foot", "head"] = "even"


# ── two wires measure a glow ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thermocouple.ts``).


class ThermocoupleIn(_In):
    """The page's start, bounded as the engine's ``Couple`` (``thermocouple.py``): the pair of wires, the temperature in
    the furnace and at the terminal."""

    pair: Literal["k", "s", "same"] = "k"
    hot_c: float = Field(ge=50, le=1300, default=1000.0)
    cold_c: float = Field(ge=0, le=50, default=20.0)


# ── a spark from a crystal ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/piezolighter.ts``).


class PiezolighterIn(_In):
    """The page's start, bounded as the engine's ``Strike`` (``piezo_igniter.py``): the largest force on the rod, its length
    and diameter, and the gap the spark has to jump."""

    force_n: float = Field(ge=10, le=2000, default=1000.0)
    length_mm: float = Field(ge=5, le=20, default=16.0)
    diameter_mm: float = Field(ge=4, le=10, default=6.5)
    gap_mm: float = Field(ge=1, le=10, default=3.0)


# ── wires that sing in the wind ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/aeolian.ts``).


class AeolianIn(_In):
    """The page's start, bounded as the engine's ``Wire`` (``aeolian_tone.py``): the wire's thickness, the wind across it,
    its length and the speed of a wave along it."""

    diameter_mm: float = Field(ge=0.1, le=40, default=2.0)
    wind_ms: float = Field(ge=0, le=15, default=5.0)
    length_m: float = Field(ge=0.3, le=400, default=10.0)
    wave_ms: float = Field(ge=50, le=400, default=200.0)


# ── the squeaking chalk ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chalksqueak.ts``).


class ChalksqueakIn(_In):
    """The page's start, bounded as the engine's ``Chalk`` (``chalk_squeak.py``): which end leads, the angle to the board, the
    force towards it, the hand's speed, and how much of the chalk sticks out of the fingers."""

    way: Literal["pushed", "dragged"] = "pushed"
    angle_deg: float = Field(ge=20, le=70, default=45.0)
    press_n: float = Field(ge=1, le=8, default=3.0)
    speed_m_s: float = Field(ge=0.05, le=0.5, default=0.15)
    free_mm: float = Field(ge=15, le=60, default=45.0)


# ── every key two tones ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dtmf.ts``).


class DtmfIn(_In):
    """The page's start, bounded as the engine's ``Press`` (``touch_tones.py``): the key, the noise against the tones, dB, how
    long the exchange listens, ms, how far off pitch the telephone is, %, how much stronger its high tone, dB, which noise."""

    key: Literal["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"] = "5"
    noise_db: float = Field(ge=-30, le=15, default=0.0)
    listen_ms: float = Field(ge=4, le=100, default=25.6)
    off_percent: float = Field(ge=-3, le=3, default=0.0)
    twist_db: float = Field(ge=-10, le=10, default=2.0)
    seed: int = Field(ge=1, le=1_000_000, default=3)


# ── the drum with a note ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/timpani.ts``).


class TimpaniIn(_In):
    """The page's start, bounded as the engine's ``Drum`` (``kettledrum.py``): what the head has around it, its tension,
    where the mallet lands, the kettle's depth and the time since the blow."""

    surround: Literal["none", "wall", "kettle"] = "kettle"
    tension_n_m: float = Field(ge=3000, le=9000, default=5360.0)
    strike_cm: float = Field(ge=0, le=30, default=22.0)
    depth_cm: float = Field(ge=10, le=80, default=38.0)
    time_s: float = Field(ge=0, le=3, default=0.0)


# ── the lake that whistles ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lakeice.ts``).


class LakeiceIn(_In):
    """The page's start, bounded as the engine's ``Crack`` (``singing_ice.py``): how far off the crack is, m, and how thick
    the ice, cm."""

    distance_m: float = Field(ge=10, le=2000, default=200.0)
    thickness_cm: float = Field(ge=4, le=50, default=10.0)


# ── blood one can hear ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bloodflow.ts``).


class BloodflowIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``doppler_ultrasound.py``): the blood's peak speed, cm/s, its angle to
    the probe, degrees, the probe's pitch, MHz, and its pulses, thousands a second."""

    peak_cm_s: float = Field(ge=10, le=200, default=72.0)
    angle_deg: float = Field(ge=0, le=180, default=60.0)
    mhz: float = Field(ge=2, le=10, default=5.0)
    pulses_khz: float = Field(ge=2, le=8, default=6.0)


# ── one voice against the orchestra ─────────────────────────────────────────
# No route: the page asks the port (``simulate/singersformant.ts``).


class SingersformantIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``singers_formant.py``): the voice's level and the orchestra's, dB,
    the note, Hz, the fourth resonance and how far the third and the fifth lie apart, Hz."""

    voice_db: float = Field(ge=70, le=100, default=87.0)
    orchestra_db: float = Field(ge=70, le=100, default=90.0)
    pitch_hz: float = Field(ge=80, le=400, default=147.0)
    centre_hz: float = Field(ge=2200, le=3800, default=3500.0)
    span_hz: float = Field(ge=500, le=2000, default=2000.0)


# ── the voice between the speakers ──────────────────────────────────────────
# No route: the page asks the port (``simulate/stereo.ts``).


class StereoIn(_In):
    """The page's start, bounded as the engine's ``Stereo`` (``stereo_panning.py``): how far apart the loudspeakers stand, how
    far right of the middle the listener sits, how much louder and how much earlier the right loudspeaker plays."""

    base_m: float = Field(ge=1, le=4, default=2.5)
    seat_cm: float = Field(ge=-100, le=100, default=0.0)
    level_db: float = Field(ge=-10, le=10, default=0.0)
    lead_ms: float = Field(ge=-3, le=3, default=0.0)


# ── not too hot, not too cold ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/goldilocks.ts``).


class GoldilocksIn(_In):
    """The page's start, bounded as the engine's ``World`` (``habitable_zone.py``): the star's surface, K, and light, suns, the
    planet's distance, astronomical units, its greenhouse, times, and its albedo."""

    star_k: float = Field(ge=2600, le=7200, default=5780.0)
    light_suns: float = Field(ge=0.0005, le=10, default=1.0)
    distance_au: float = Field(ge=0.01, le=10, default=1.0)
    greenhouse: float = Field(ge=1, le=120, default=1.64)
    albedo: float = Field(ge=0, le=0.8, default=0.3)


# ── circles round the pole star ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/startrails.ts``).


class StartrailsIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``star_trails.py``): the latitude, degrees, how long the shutter
    has been open, h, and the marked star's angle from the celestial equator, degrees."""

    latitude_deg: float = Field(ge=-90, le=90, default=47.0)
    open_h: float = Field(ge=0, le=23.9344696, default=3.0)
    declination_deg: float = Field(ge=-90, le=90, default=38.78)


# ── the moon that is kneaded ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/io.ts``).


class IoIn(_In):
    """The page's start, bounded as the engine's ``Moon`` (``io_tides.py``): half the length of the orbit's ellipse, km, how
    far it is from a circle, and k₂/Q, how much of the kneading becomes heat."""

    distance_km: float = Field(ge=300_000, le=1_100_000, default=421_800.0)
    eccentricity: float = Field(ge=0, le=0.02, default=0.0041)
    loss: float = Field(ge=0.002, le=0.03, default=0.0109)


# ── where gold comes from ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/goldorigin.ts``).


class GoldoriginIn(_In):
    """The page's start, bounded as the engine's ``Shower`` (``element_origin.py``): the power of ten of the neutrons per
    cm³ and how many of them a nucleus catches."""

    power: float = Field(ge=6, le=24, default=7.0)
    caught: int = Field(ge=0, le=153, default=141)


# ── the day that comes every four years ──────────────────────────────────────
# No route: the page asks the port (``simulate/leapyear.ts``).


class LeapyearIn(_In):
    """The page's start, bounded as the engine's ``Calendar`` (``leap_year.py``): the rule for leap years, the year in which
    spring begins on 21 March, the years since, the seasons' round, days, and the own rule's leap days in its years."""

    rule: Literal["none", "julian", "gregorian", "own"] = "none"
    from_year: int = Field(ge=1, le=3000, default=2000)
    years: int = Field(ge=0, le=4000, default=0)
    year_days: float = Field(ge=365.2, le=365.3, default=365.2422)
    leap: int = Field(ge=0, le=400, default=8)
    cycle: int = Field(ge=1, le=400, default=33)


# ── weighing the Earth ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/weighearth.ts``).


class WeighearthIn(_In):
    """The page's start, bounded as the engine's ``Balance`` (``cavendish_balance.py``): a large lead ball's mass and its
    distance from the small one, the time of a whole swing, and a steady draught's push on each small ball."""

    lead_kg: float = Field(ge=10, le=160, default=158.0)
    gap_cm: float = Field(ge=20, le=50, default=22.5)
    swing_min: float = Field(ge=5, le=30, default=13.9)
    push_nn: float = Field(ge=-100, le=100, default=0.0)


# ── where the air has gone ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/airless.ts``).


class AirlessIn(_In):
    """The page's start, bounded as the engine's ``Gas`` (``atmospheric_escape.py``): the escape speed, km/s, the distance from
    the world's centre, km, the gas's temperature, K, and one molecule's mass, u."""

    escape_km_s: float = Field(ge=1, le=12, default=2.38)
    radius_km: float = Field(ge=1000, le=10000, default=1737.4)
    kelvin: float = Field(ge=50, le=2000, default=390.0)
    mass_u: float = Field(ge=1, le=44.01, default=28.014)


# ── water that stands ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/jelly.ts``).


class JellyIn(_In):
    """The page's start, bounded as the engine's ``Jelly`` (``gelatin_gel.py``): the gelatine in 100 g, g, the temperature
    it set at and the one it has, °C."""

    gelatine_g: float = Field(ge=0.2, le=10, default=2.0)
    set_c: float = Field(ge=5, le=28, default=5.0)
    now_c: float = Field(ge=5, le=45, default=5.0)


# ── the sulphur leaves, the silver stays ─────────────────────────────────────
# No route: the page asks the port (``simulate/silver.ts``).


class SilverIn(_In):
    """The page's start, bounded as the engine's ``Spoon`` (``silver_tarnish.py``): foil touching, apart or a cloth, the black
    layer, nm, its area, cm², and how long it takes, minutes."""

    way: Literal["foil", "apart", "polish"] = "foil"
    layer_nm: float = Field(ge=10, le=400, default=200.0)
    area_cm2: float = Field(ge=10, le=1000, default=100.0)
    minutes: float = Field(ge=1, le=30, default=5.0)


# ── soap bubbles as metal ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bubbleraft.ts``).


class BubbleraftIn(_In):
    """The page's start, bounded as the engine's ``Raft`` (``bubble_raft.py``): the row, how firmly its bubbles hold together,
    the push, percent of a valley's most, the foreign bubble's surplus, percent, and copper's dislocations a square metre."""

    row: Literal["perfect", "gap", "foreign"] = "gap"
    stiffness: float = Field(ge=1, le=8, default=4.0)
    push_percent: float = Field(ge=0, le=110, default=6.0)
    foreign_percent: float = Field(ge=5, le=100, default=50.0)
    per_m2: float = Field(ge=1e10, le=1e16, default=1e12)


# ── the lake that rocks ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seiche.ts``).


class SeicheIn(_In):
    """The page's start, bounded as the engine's ``Lake`` (``lake_seiche.py``): the lake's length, km, and depth, m, the wind
    that blew until the start, m/s, the time to fade to 1/e, h, and how the water starts."""

    length_km: float = Field(ge=5, le=400, default=72.3)
    depth_m: float = Field(ge=10, le=300, default=152.7)
    wind_m_s: float = Field(ge=5, le=30, default=20.0)
    fade_h: float = Field(ge=12, le=72, default=24.0)
    swing: Literal["wind", "one", "two"] = "wind"


# ── the bottle that glugs ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glugging.ts``).


class GluggingIn(_In):
    """The page's start, bounded as the engine's ``Bottle`` (``glugging_bottle.py``): the bottle's height and width, cm, its
    opening, mm, the neck's length, cm, and how wide the swirled bottle's air core is, % of the opening's width."""

    height_cm: float = Field(ge=8, le=50, default=16.0)
    width_cm: float = Field(ge=5, le=12, default=6.25)
    opening_mm: float = Field(ge=18, le=30, default=21.6)
    neck_cm: float = Field(ge=0, le=8, default=2.5)
    core_percent: float = Field(ge=10, le=95, default=50.0)


# ── the clock in the head ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/jetlag.ts``).


class JetlagIn(_In):
    """The page's start, bounded as the engine's ``Clock`` (``circadian_clock.py``): the inner clock's own day, h, how far light
    pulls it at most, h a day, and the time zones crossed."""

    period_h: float = Field(ge=23.6, le=24.9, default=24.5)
    pull_h: float = Field(ge=1, le=3, default=1.22)
    zones: int = Field(ge=0, le=12, default=6)


# ── the warm water that sloshes back ─────────────────────────────────────────
# No route: the page asks the port (``simulate/elnino.ts``).


class ElninoIn(_In):
    """The page's start, bounded as the engine's ``Sea`` (``enso_oscillator.py``): the way from the region's middle to the
    western shore, the echo's strength, the spread of a month's weather, °C a year, and which weather is drawn."""

    shore_km: float = Field(ge=4000, le=16000, default=10600.0)
    echo: float = Field(ge=0, le=1, default=0.7)
    weather: float = Field(ge=0, le=10, default=5.0)
    seed: int = Field(ge=1, le=999, default=8)


# ── fourteen steps to lead ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/decaychain.ts``).


class DecaychainIn(_In):
    """The page's start, bounded as the engine's ``Sample`` (``uranium_chain.py``): which station of the chain the sample is
    made of (0 is uranium-238) and its age, s, up to ten billion years."""

    first: int = Field(ge=0, le=12, default=0)
    seconds: float = Field(ge=10, le=3.15576e17, default=31_557_600.0)


# ── sent, not copied ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/teleportation.ts``).


class TeleportationIn(_In):
    """The page's start, bounded as the engine's ``Sending`` (``quantum_teleportation.py``): the arrow's tilt and turn, degrees,
    the entangled share of the pair, the way, km, and whether the two bits are phoned."""

    tilt_deg: float = Field(ge=0, le=180, default=60.0)
    turn_deg: float = Field(ge=0, le=360, default=40.0)
    purity: float = Field(ge=0, le=1, default=1.0)
    distance_km: float = Field(ge=10, le=1400, default=143.0)
    phone: Literal["call", "silent"] = "call"


# ── atoms take whole portions only ───────────────────────────────────────────
# No route: the page asks the port (``simulate/franckhertz.ts``).


class FranckhertzIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``franck_hertz.py``): the gas, the voltage, V, the one held
    against the electrons, V, and their mean way to a hit, mm."""

    gas: Literal["mercury", "neon", "empty"] = "mercury"
    volts: float = Field(ge=0, le=40, default=0.0)
    hold_v: float = Field(ge=0.5, le=3, default=1.5)
    way_mm: float = Field(ge=0.02, le=1, default=0.05)


# ── the sheet of atoms that melts ────────────────────────────────────────────
# No route: the page asks the port (``simulate/melting.ts``).


class MeltingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``melting_crystal.py``): the heat put in, kJ/mol a nanosecond,
    whether the sheet has a hole, and the first pushes' draw."""

    heat_kj_mol_ns: float = Field(ge=-4, le=4, default=2.0)
    hole: bool = False
    seed: int = Field(ge=0, le=4_294_967_295, default=1)


# ── ice without a puddle ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dryice.ts``).


class DryiceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dry_ice.py``): the pressure held, bar, the temperature, °C, how
    much of a change of state is done, the ice, kg, and the room it ends in, m³."""

    pressure_bar: float = Field(ge=0.1, le=70, default=1.01325)
    celsius: float = Field(ge=-120, le=30, default=-110.0)
    turned: float = Field(ge=0, le=1, default=0.0)
    ice_kg: float = Field(ge=0.1, le=10, default=1.0)
    room_m3: float = Field(ge=2, le=100, default=10.0)


# ── oil and water, for good ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mayonnaise.ts``).


class MayonnaiseIn(_In):
    """The page's start, bounded as the engine's ``Bowl`` (``emulsion.py``): oil, mL, egg yolk, g, vinegar or water, mL, and how
    large the drops are that the whisk makes, µm."""

    oil_ml: float = Field(ge=10, le=1000, default=150.0)
    yolk_g: float = Field(ge=0, le=34, default=17.0)
    water_ml: float = Field(ge=5, le=200, default=20.0)
    whisk_um: float = Field(ge=2, le=100, default=5.0)


# ── drinking water from the sea ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/seawater.ts``).


class SeawaterIn(_In):
    """The page's start, bounded as the engine's ``Push`` (``reverse_osmosis.py``): the water's salt, g/L, the pressure, bar,
    and whether the brine's pressure is used again."""

    salt_g_l: float = Field(ge=5, le=45, default=35.0)
    pressure_bar: float = Field(ge=10, le=80, default=60.0)
    exchanger: bool = True


# ── the gas that swallows heat ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/carbondioxide.ts``).


class CarbondioxideIn(_In):
    """The page's start, bounded as the engine's ``Light`` (``co2_vibration.py``): the molecule, the light's wavelength, µm, and
    the ground's temperature, °C."""

    molecule: Literal["co2", "c13o2", "n2", "o2"] = "co2"
    wavelength_um: float = Field(ge=3, le=30, default=14.99)
    celsius: float = Field(ge=-50, le=300, default=15.0)


# ── the match and its strip ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/matchstick.ts``).


class MatchstickIn(_In):
    """The page's start, bounded as the engine's ``Stroke`` (``match_ignition.py``): which match on which surface, the force
    and the speed, at how many spots the head touches, and the temperature assumed to be enough on the strip."""

    pair: Literal["strip", "sandpaper", "anywhere"] = "strip"
    force_n: float = Field(ge=0.2, le=5, default=1.0)
    speed_m_s: float = Field(ge=0.05, le=5, default=1.0)
    spots: int = Field(ge=1, le=30, default=10)
    strip_c: float = Field(ge=34, le=180, default=100.0)


# ── the molecules' doorman ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/maxwelldemon.ts``).


class MaxwelldemonIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``maxwell_demon.py``): from which energy a molecule counts as
    fast, in means of the start, the temperature at the start, K, and which start is drawn."""

    threshold: float = Field(ge=0.5, le=2, default=1.0)
    temperature_k: float = Field(ge=100, le=600, default=300.0)
    seed: int = Field(ge=0, le=9999, default=2)


# ── how radioactive a banana is ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/banana.ts``).


class BananaIn(_In):
    """The page's start, bounded as the engine's ``Meal`` (``banana_dose.py``): a banana's flesh, how many, the person's
    weight, and the hours after which half of the surplus has left the body."""

    mass_g: float = Field(ge=80, le=200, default=118.0)
    count: int = Field(ge=1, le=6, default=1)
    person_kg: float = Field(ge=40, le=120, default=70.0)
    half_h: float = Field(ge=1, le=720, default=5.0)


# ── the balloon that leans forwards ──────────────────────────────────────────
# No route: the page asks the port (``simulate/carballoon.ts``).


class CarballoonIn(_In):
    """The page's start, bounded as the engine's ``Drive`` (``balloon_in_car.py``): the car's acceleration, m/s², how long
    it lasts, s, the strings' length and the balloon's diameter, m."""

    accel_ms2: float = Field(ge=-8, le=8, default=3.0)
    push_s: float = Field(ge=0.5, le=20, default=5.0)
    string_m: float = Field(ge=0.3, le=1, default=0.6)
    diameter_m: float = Field(ge=0.24, le=0.5, default=0.28)


# ── the bang in the wall ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/waterhammer.ts``).


class WaterhammerIn(_In):
    """The page's start, bounded as the engine's ``Pipe`` (``water_hammer.py``): the wall's material, the pipe's length, m, its
    bore and wall, mm, the water's speed, m/s, the time the tap takes to shut, ms, and the pressure in the main, bar."""

    material: Literal["copper", "steel", "pvc", "pe"] = "copper"
    length_m: float = Field(ge=3, le=50, default=10.0)
    bore_mm: float = Field(ge=8, le=100, default=13.0)
    wall_mm: float = Field(ge=0.5, le=10, default=1.0)
    speed_m_s: float = Field(ge=0.1, le=3, default=1.5)
    close_ms: float = Field(ge=1, le=500, default=5.0)
    main_bar: float = Field(ge=1, le=10, default=3.0)


# ── the holes one does not see ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/planeholes.ts``).


class PlaneholesIn(_In):
    """The page's start, bounded as the engine's ``Fleet`` (``survivorship_bias.py``): how many planes, their mean number
    of hits, the chance that a hit on a part downs the plane, and the armoured part."""

    planes: int = Field(ge=20, le=1000, default=400)
    hits: float = Field(ge=0.1, le=3, default=1.0)
    engines: float = Field(ge=0, le=1, default=0.39)
    fuselage: float = Field(ge=0, le=1, default=0.05)
    fuel: float = Field(ge=0, le=1, default=0.15)
    rest: float = Field(ge=0, le=1, default=0.02)
    armour: Literal["none", "engines", "fuselage", "fuel", "rest"] = "none"


# ── a football pitch in a spoon ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/activecarbon.ts``).


class ActivecarbonIn(_In):
    """The page's start, bounded as the engine's ``Filter`` (``activated_carbon.py``): the pores' width, nm, the charcoal, g,
    and the dye in the water, mg/L."""

    pore_nm: float = Field(ge=0.9, le=300, default=1.0)
    carbon_g: float = Field(ge=1, le=20, default=6.0)
    dye_mg_l: float = Field(ge=1, le=100, default=10.0)


# ── fifty weathers for tomorrow ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/forecast.ts``).


class ForecastIn(_In):
    """The page's start, bounded as the engine's ``Outlook`` (``ensemble_forecast.py``): the error of the forecast's start,
    per cent of the usual spread, the drive of the toy atmosphere, and which weather is forecast."""

    error: float = Field(ge=1, le=30, default=10.0)
    drive: float = Field(ge=3, le=10, default=8.0)
    seed: int = Field(ge=1, le=999, default=124)


# ── the bus that is always late ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/buswait.ts``).


class BuswaitIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``inspection_paradox.py``): the mean gap between two buses, min,
    the gaps' standard deviation over that mean, and which day is drawn."""

    every_min: float = Field(ge=2, le=30, default=10.0)
    spread: float = Field(ge=0, le=1.5, default=1.0)
    seed: int = Field(ge=0, le=9999, default=2)


# ── two nails, and one is not enough ─────────────────────────────────────────
# No route: the page asks the port (``simulate/picturenails.ts``).


class PicturenailsIn(_In):
    """The page's start, bounded as the engine's ``Hanging`` (``picture_hanging.py``): the nails, and the cord's turns in
    order, small clockwise, capital counterclockwise."""

    nails: int = Field(ge=2, le=4, default=2)
    word: str = Field(pattern="^[a-dA-D]{0,24}$", default="ab")


# ── the car that backs into a gap ────────────────────────────────────────────
# No route: the page asks the port (``simulate/parking.ts``).


class ParkingIn(_In):
    """The page's start, bounded as the engine's ``Parking`` (``parallel_parking.py``): the gap, m, the turn before the wheel goes
    over, degrees, how far the rear stands ahead of the front car's at the start, the turning circle, the car's wheelbase,
    overhangs and width, and the parked cars' width, m."""

    gap_m: float = Field(ge=3, le=10, default=6.5)
    angle_deg: float = Field(ge=20, le=80, default=38.0)
    ahead_m: float = Field(ge=-3, le=2, default=0.0)
    circle_m: float = Field(ge=6.5, le=13, default=11.1)
    wheelbase_m: float = Field(ge=1.8, le=3.2, default=2.62)
    front_m: float = Field(ge=0.4, le=1.4, default=0.85)
    rear_m: float = Field(ge=0.3, le=1.4, default=0.812)
    width_m: float = Field(ge=1.4, le=2.1, default=1.789)
    parked_m: float = Field(ge=1.4, le=2.2, default=1.789)


# ── the house of cards ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cardhouse.ts``).


class CardhouseIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``house_of_cards.py``): how far the cards lean from the vertical,
    degrees, the friction on the table and on a laid card, and the storeys."""

    lean_deg: float = Field(ge=5, le=40, default=25.0)
    table: float = Field(ge=0.05, le=1, default=0.35)
    card: float = Field(ge=0.05, le=1, default=0.4)
    storeys: int = Field(ge=1, le=8, default=1)


# ── three of five open the safe ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/secretshare.ts``).


class SecretshareIn(_In):
    """The page's start, bounded as the engine's ``Safe`` (``secret_sharing.py``): the safe's number, the curve's two
    coefficients, the prime, how it is reckoned, who has come and the number tried."""

    secret: int = Field(ge=0, le=1612, default=37)
    a1: int = Field(ge=0, le=1612, default=71)
    a2: int = Field(ge=0, le=1612, default=18)
    prime: Literal[101, 1613] = 101
    reckoning: Literal["remainders", "plain"] = "remainders"
    present: tuple[int, ...] = Field(max_length=5, default=(2, 4))
    guess: int = Field(ge=0, le=1612, default=60)


# ── the opponent who never loses ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/tictactoe.ts``).


class TictactoeIn(_In):
    """The page's start, bounded as the engine's ``Start`` (``minimax.py``): the board, row by row with a point for an
    empty square, the visitor's mark, and the share of the page's moves drawn by lot."""

    board: str = Field(pattern=r"^[xo.]{9}$", default=".........")
    you: Literal["x", "o"] = "x"
    mistakes: float = Field(ge=0, le=1, default=0.0)


# ── the hat that never repeats ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/hattile.ts``).


class HattileIn(_In):
    """The page's start, bounded as the engine's ``Floor`` (``einstein_hat.py``): the steps the floor has grown, and the
    copy's move over it in columns and rows of the kite grid."""

    steps: int = Field(ge=0, le=4, default=2)
    columns: int = Field(ge=-40, le=40, default=0)
    rows: int = Field(ge=-40, le=40, default=0)


# ── the thrower who leans back ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/hammerthrow.ts``).


class HammerthrowIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``hammer_throw.py``): the hammer, the thrower, kg, the ball's
    circle, m, its speed as it is let go, m/s, the turns and the angle it is let go at."""

    hammer: Literal["men", "women"] = "men"
    thrower_kg: float = Field(ge=40, le=200, default=110.0)
    radius_m: float = Field(ge=1, le=2.5, default=1.7)
    release_ms: float = Field(gt=14, le=40, default=28.0)
    turns: int = Field(ge=3, le=5, default=4)
    angle_deg: float = Field(ge=0, le=80, default=42.0)


# ── the club takes the swing ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/golfswing.ts``).


class GolfswingIn(_In):
    """The page's start, bounded as the engine's ``Swing`` (``golf_swing.py``): the angle between arms and club, the
    shoulders' torque, the wrists' push and the arms' turn from which on they push."""

    cock_deg: float = Field(ge=60, le=150, default=90.0)
    shoulder_nm: float = Field(ge=60, le=160, default=110.0)
    push_nm: float = Field(ge=0, le=20, default=0.0)
    push_from_deg: float = Field(ge=0, le=180, default=120.0)


# ── the storm with an eye ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hurricane.ts``).


class HurricaneIn(_In):
    """The page's start, bounded as the engine's ``Storm`` (``hurricane_eye.py``): the latitude, how deep the low is, hPa,
    the drag coefficient, thousandths, how far out the ring of air starts, km, and the sea, °C."""

    latitude_deg: float = Field(ge=0, le=30, default=15.0)
    low_hpa: float = Field(ge=30, le=120, default=60.0)
    drag: float = Field(ge=0, le=4, default=2.0)
    start_km: float = Field(ge=300, le=700, default=500.0)
    sea_c: float = Field(ge=20, le=32, default=28.0)


# ── hearing the sea floor ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/echosounder.ts``).


class EchosounderIn(_In):
    """The page's start, bounded as the engine's ``Sounding`` (``sea_sounding.py``): the ground, the plain's depth, m, the
    beam's full width, degrees, the water's warmth on top, °C, its salt, parts per thousand, the ship's place, in depths of
    the plain, and the slope, degrees."""

    ground: Literal["trough", "mount", "slope"] = "trough"
    depth_m: float = Field(ge=100, le=5000, default=3700.0)
    beam_deg: float = Field(ge=2, le=60, default=30.0)
    surface_c: float = Field(ge=2, le=30, default=15.0)
    salt: float = Field(ge=25, le=40, default=35.0)
    place: float = Field(ge=-1, le=1, default=-1.0)
    tilt_deg: float = Field(ge=0, le=25, default=20.0)


# ── pencil or diamond ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/diamond.ts``).


class DiamondIn(_In):
    """The page's start, bounded as the engine's ``Piece`` (``carbon_forms.py``): where the crystal is cut, which says whether it is
    graphite or diamond, and how far apart graphite's sheets are, pm."""

    cut: Literal["between", "through", "face", "cube"] = "between"
    sheets_pm: float = Field(ge=200, le=400, default=335.0)


# ── borrowed steam ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bakingpowder.ts``).


class BakingpowderIn(_In):
    """The page's start, bounded as the engine's ``Cake`` (``baking_powder.py``): the powder, g, its acid, the air beaten in, mL,
    the share of the cold gas that got away, and where the crumb sets, °C."""

    powder_g: float = Field(ge=0, le=9, default=4.6)
    kind: Literal["tartar", "mcp", "sapp40", "sapp10"] = "sapp40"
    air_ml: float = Field(ge=0, le=150, default=50.0)
    escaped: float = Field(ge=0, le=1, default=0.0)
    set_c: float = Field(ge=80, le=90, default=85.0)


# ── a breath of silver ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/electroplating.ts``).


class ElectroplatingIn(_In):
    """The page's start, bounded as the engine's ``Bath`` (``electroplating.py``): the metal and its ion, the current, A, and the
    spoon's surface, cm²."""

    metal: Literal["silver", "copper", "gold1", "gold3"] = "silver"
    current_a: float = Field(ge=0.1, le=2, default=1.0)
    area_cm2: float = Field(ge=20, le=300, default=100.0)


# ── the line that never gets straight ───────────────────────────────────────
# No route: the page asks the port (``simulate/clothesline.ts``).


class ClotheslineIn(_In):
    """The page's start, bounded as the engine's ``Line`` (``taut_line.py``): the posts' distance, m, the load, kg, the pull
    before anything hangs, N, the pull that would double the line's length, N, and what a metre of line weighs, kg."""

    span_m: float = Field(ge=1, le=50, default=5.0)
    load_kg: float = Field(ge=0, le=200, default=1.0)
    tight_n: float = Field(ge=0, le=20_000, default=100.0)
    stiff_n: float = Field(ge=1000, le=1_000_000, default=20_000.0)
    own_kg_m: float = Field(ge=0.001, le=1, default=0.015)


# ── the sofa round the corner ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sofa.ts``).


class SofaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``moving_sofa.py``): the sofa's shape, the corridor's width, m, and the
    handset's middle piece and its hole's radius, in corridor widths."""

    shape: Literal["square", "halfdisc", "handset", "gerver"] = "handset"
    width_m: float = Field(ge=0.6, le=2, default=1.0)
    middle: float = Field(ge=0, le=1.9, default=0.8)
    hole: float = Field(ge=0, le=0.95, default=0.4)


# ── coffee without caffeine ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/decaf.ts``).


class DecafIn(_In):
    """The page's start, bounded as the engine's ``Tank`` (``supercritical_decaf.py``): the gas's pressure, bar, and its kilograms an
    hour for a kilogram of coffee."""

    pressure_bar: float = Field(ge=50, le=350, default=250.0)
    flow_kg: float = Field(ge=5, le=30, default=15.0)


# ── the ice cube that sinks ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/heavywater.ts``).


class HeavywaterIn(_In):
    """The page's start, bounded as the engine's ``Glass`` (``heavy_water.py``): the share of heavy water in the cube and in the
    glass, %."""

    cube_pct: float = Field(ge=0, le=100, default=100.0)
    glass_pct: float = Field(ge=0, le=100, default=0.0)


# ── the trousers that turn blue in the air ───────────────────────────────────
# No route: the page asks the port (``simulate/indigo.ts``).


class IndigoIn(_In):
    """The page's start, bounded as the engine's ``Vat`` (``indigo_vat.py``): dips, seconds in the vat and in the air after each,
    g/L of indigo, and µm of dyed ring and of wear."""

    dips: int = Field(ge=1, le=12, default=8)
    dip_s: float = Field(ge=5, le=1800, default=10.0)
    air_s: float = Field(ge=1, le=180, default=60.0)
    bath_g_l: float = Field(ge=0.5, le=5, default=2.0)
    ring_um: float = Field(ge=20, le=200, default=100.0)
    wear_um: float = Field(ge=0, le=200, default=0.0)


# ── the car on two wheels ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gyrocar.ts``).


class GyrocarIn(_In):
    """The page's start, bounded as the engine's ``Drive`` (``gyro_car.py``): what holds the wheel's frame, the wheel's speed,
    1/min, the motor's push by the car's lean and by the wheel's tip, N·m a degree, the brake, N·m·s, and the load, kg."""

    frame: Literal["locked", "free", "driven"] = "driven"
    spin_rpm: float = Field(ge=0, le=3000, default=2500.0)
    push_nm_deg: float = Field(ge=0, le=600, default=250.0)
    centre_nm_deg: float = Field(ge=-200, le=200, default=100.0)
    brake_nms: float = Field(ge=0, le=2000, default=500.0)
    load_kg: float = Field(ge=0, le=300, default=0.0)


# ── three views of one heart ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ecg.ts``).


class EcgIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``electrocardiogram.py``): the mean direction of the heart's
    arrow, degrees, and how the three cables are plugged."""

    axis_deg: float = Field(ge=-180, le=180, default=60.0)
    cables: Literal["right", "arms", "right_leg", "left_leg"] = "right"


# ── the motor that counts ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/steppermotor.ts``).


class SteppermotorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stepper_motor.py``): how the windings are switched, full
    steps a second, whether it speeds up and slows down, the head's mass, kg, and the pull backwards, N."""

    drive: Literal["full", "half", "micro"] = "full"
    rate: float = Field(ge=50, le=1500, default=500.0)
    ramp: bool = False
    mass_kg: float = Field(ge=0.1, le=1, default=0.3)
    pull_n: float = Field(ge=0, le=60, default=0.0)


# ── the sprinkler in reverse ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sprinkler.ts``).


class SprinklerIn(_In):
    """The page's start, bounded as the engine's ``Run`` (``reverse_sprinkler.py``): whether the pump blows or sucks, the
    water through both arms, mL/s, an arm's length, m, the bearing's dry friction, µN·m, and how far the inner jets miss
    the middle, mm."""

    mode: Literal["blow", "suck"] = "blow"
    flow_ml_s: float = Field(ge=10, le=300, default=100.0)
    arm_m: float = Field(ge=0.05, le=0.2, default=0.10)
    friction_unm: float = Field(ge=0, le=5000, default=1.0)
    offset_mm: float = Field(ge=0, le=1, default=0.031)


# ── the wheel that steers itself ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/railwheel.ts``).


class RailwheelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``railway_wheelset.py``): the wheels' taper and radius, m, the
    flanges' play, m, the track, the bend's radius, m, and the start off the middle, m, to the bend's outside; and the
    train's speed, km/h. The engine's own check (the start within the play) stays its own."""

    taper: float = Field(ge=-0.5, le=0.5, default=0.05)
    radius_m: float = Field(ge=0.1, le=1, default=0.46)
    play_m: float = Field(ge=0.001, le=0.02, default=0.008)
    track: Literal["bend", "straight"] = "bend"
    bend_m: float = Field(ge=50, le=100_000, default=2000.0)
    start_m: float = Field(ge=-0.02, le=0.02, default=0.0)
    speed_kmh: float = Field(ge=1, le=600, default=100.0)


# ── eleven dots, one person ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pointwalker.ts``).


class PointwalkerIn(_In):
    """The page's start, bounded as the engine's ``Show`` (``biological_motion.py``): which dots are lit, whether they stand on
    their heads and are scattered, which scattering, and how long a gait cycle of two steps takes, s."""

    dots: Literal["all", "inner", "ends", "ankles"] = "all"
    upside_down: bool = False
    scattered: bool = False
    seed: int = Field(ge=1, le=9999, default=7)
    cycle_s: float = Field(ge=0.6, le=3, default=1.0)


# ── the dead spot in the room ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wifihole.ts``).


class WifiholeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``wifi_dead_spot.py``): the band, GHz, which walls reflect and of
    what they are, the phone's antennas and their distance, cm, the loss on the way, dB, and the phone's place on the patch,
    cm."""

    band: Literal["2.4", "5"] = "2.4"
    walls: Literal["none", "one", "all"] = "all"
    material: Literal["concrete", "plasterboard"] = "concrete"
    antennas: int = Field(ge=1, le=2, default=1)
    apart_cm: float = Field(ge=1, le=15, default=12.0)
    loss_db: float = Field(ge=0, le=70, default=45.0)
    x_cm: float = Field(ge=0, le=60, default=29.0)
    y_cm: float = Field(ge=0, le=40, default=20.0)


# ── the ball that turns back ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/superball.ts``).


class SuperballIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``superball_bounce.py``): the throw's speed, m/s, its angle below
    the horizontal, degrees, the spin, turns a second, and how much a bounce reverses along the surface and across it."""

    speed_m_s: float = Field(ge=4, le=12, default=8.0)
    angle_deg: float = Field(ge=30, le=70, default=45.0)
    spin_s: float = Field(ge=-20, le=20, default=0.0)
    grip: float = Field(ge=-1, le=1, default=0.76)
    lift: float = Field(ge=0.6, le=1, default=0.96)


# ── raw or boiled ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eggspin.ts``).


class EggspinIn(_In):
    """The page's start, bounded as the engine's ``Egg`` (``egg_spin.py``): how long it is turned and then held, s, how
    thick its inside is, Pa·s, and the radius of the ball it is taken for, m."""

    before_s: float = Field(ge=0.1, le=30, default=3.0)
    hold_s: float = Field(ge=0.02, le=2, default=0.2)
    viscosity_pa_s: float = Field(ge=0.01, le=10, default=0.032)
    radius_m: float = Field(ge=0.01, le=0.08, default=0.025)


# ── why the kettle whistles ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kettlewhistle.ts``).


class KettlewhistleIn(_In):
    """The page's start, bounded as the engine's ``Whistle`` (``whistling_kettle.py``): the heat that goes into the steam, W, the
    two holes, the chamber between them, its width and its depth, and the spout before it, mm."""

    power_w: float = Field(ge=50, le=900, default=300.0)
    hole_mm: float = Field(ge=2.5, le=7, default=3.0)
    width_mm: float = Field(ge=20, le=50, default=40.0)
    gap_mm: float = Field(ge=4, le=20, default=12.0)
    spout_mm: float = Field(ge=20, le=200, default=60.0)


# ── the picture that keeps looking ───────────────────────────────────────────
# No route: the page asks the port (``simulate/followinggaze.ts``).


class FollowinggazeIn(_In):
    """The page's start, bounded as the engine's ``Visit`` (``picture_gaze.py``): where the visitor stands, degrees from
    straight ahead and metres away, and how far the painted eyes are turned, degrees."""

    angle_deg: float = Field(ge=-60, le=60, default=30.0)
    gaze_deg: float = Field(ge=-20, le=20, default=0.0)
    distance_m: float = Field(ge=0.5, le=5, default=2.0)


# ── the big moon on the horizon ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/moonillusion.ts``).


class MoonillusionIn(_In):
    """The page's start, bounded as the engine's ``Moon`` (``moon_illusion.py``): how high the middle of the disc is seen,
    degrees, and the moon's distance from the earth's centre, km."""

    altitude_deg: float = Field(ge=0.25, le=90, default=0.25)
    distance_km: float = Field(ge=356_400, le=406_700, default=384_400.0)


# ── Mercury's orbit turns ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/perihelion.ts``).


class PerihelionIn(_In):
    """The page's start, bounded as the engine's ``Causes`` (``mercury_perihelion.py``): which planets pull at Mercury, how many
    Mercuries Vulcan weighs, and whether Einstein's term counts."""

    venus: bool = True
    jupiter: bool = True
    earth: bool = True
    others: bool = True
    vulcan: float = Field(ge=0, le=6, default=0.0)
    einstein: bool = False


# ── the still picture that seems to turn ─────────────────────────────────────
# No route: the page asks the port (``simulate/driftillusion.ts``).


class DriftillusionIn(_In):
    """The page's start, bounded as the engine's ``Pattern`` (``peripheral_drift.py``): the two greys, per cent of white's light,
    the detectors' curve and its steepness; and how fast the wheels are turned back, degrees a second."""

    first_percent: float = Field(ge=0, le=100, default=20.0)
    second_percent: float = Field(ge=0, le=100, default=60.0)
    curve: Literal["saturating", "straight", "accelerating"] = "saturating"
    steepness: float = Field(ge=0.5, le=20, default=3.0)
    turn_deg_s: float = Field(ge=-3, le=3, default=1.0)


# ── the blind moment ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/attentionblink.ts``).


class AttentionblinkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``attentional_blink.py``): ms from sign to sign, how many signs
    after the first digit the second comes, how long the first keeps the second stage busy, and how fast a waiting trace fades."""

    pace_ms: float = Field(ge=60, le=120, default=100.0)
    gap: int = Field(ge=1, le=8, default=3)
    busy_ms: float = Field(ge=0, le=1000, default=600.0)
    fade_ms: float = Field(ge=100, le=2000, default=420.0)


# ── how fast one forgets ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/forgetting.ts``).


class ForgettingIn(_In):
    """The page's start, bounded as the engine's ``Plan`` (``forgetting_curve.py``): the gap from learning to the repeat and the
    delay from there to the test, days, and how long ago the first card's row was learned, hours."""

    gap_d: float = Field(ge=0, le=105, default=1.0)
    delay_d: float = Field(ge=7, le=350, default=70.0)
    after_h: float = Field(ge=0.1, le=744, default=1.0)


# ── the puppet that speaks ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ventriloquist.ts``).


class VentriloquistIn(_In):
    """The page's start, bounded as the engine's ``Stage`` (``cue_combination.py``), all in degrees: how widely the eye's
    reading and the ear's scatter, and how far the puppet's mouth is beside the performer's."""

    eye_deg: float = Field(ge=1, le=40, default=2.14)
    ear_deg: float = Field(ge=2, le=20, default=9.2)
    apart_deg: float = Field(ge=4, le=15, default=8.0)


# ── one tune becomes two ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twostreams.ts``).


class TwostreamsIn(_In):
    """The page's start, bounded as the engine's ``Tune`` (``auditory_streaming.py``): ms from tone to tone, the interval between
    the high one and the low one, semitones, and what the listener follows: the whole, or one voice."""

    gap_ms: float = Field(ge=60, le=400, default=250.0)
    interval_st: float = Field(ge=0, le=15, default=7.0)
    listen: Literal["whole", "voice"] = "whole"


# ── legible alone, lost in a crowd ──────────────────────────────────────────
# No route: the page asks the port (``simulate/crowding.ts``).


class CrowdingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``visual_crowding.py``): the letter's angle to the gaze, its
    neighbours' spacing and the letters' height, degrees, where the neighbours stand, and Bouma's factor."""

    angle_deg: float = Field(ge=2, le=10, default=8.0)
    spacing_deg: float = Field(ge=0.7, le=6, default=2.5)
    letter_deg: float = Field(ge=0.5, le=1.5, default=1.0)
    neighbours: Literal["line", "across"] = "line"
    factor: float = Field(ge=0.2, le=0.7, default=0.5)


# ── stare until it is gone ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/troxler.ts``).


class TroxlerIn(_In):
    """The page's start, bounded as the engine's ``Ring`` (``troxler_fading.py``): how wide the ring's edge is and how far
    the ring is from the cross, degrees, its strength in times the faintest seen, and how often the eye jumps a second."""

    edge_deg: float = Field(ge=0.02, le=2, default=0.8)
    distance_deg: float = Field(ge=2, le=6, default=4.0)
    strength: float = Field(ge=1.5, le=5, default=3.0)
    jumps_per_s: float = Field(ge=0.2, le=3, default=0.9)


# ── particles going round ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cyclotron.ts``).


class CyclotronIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``cyclotron.py``): the particle, the field in the middle, T, the
    chamber's radius, m, the voltage across the gap, kV, how far it is tuned off, %, and whether the field grows outwards."""

    particle: Literal["proton", "deuteron", "alpha"] = "proton"
    field_t: float = Field(ge=0.3, le=2, default=0.525)
    radius_m: float = Field(ge=0.05, le=5, default=0.115)
    gap_kv: float = Field(ge=1, le=2000, default=4.0)
    tuned_percent: float = Field(ge=-5, le=5, default=0.0)
    field: Literal["uniform", "growing"] = "uniform"


# ── motion hides the change ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/motionsilence.ts``).


class MotionsilenceIn(_In):
    """The page's start, bounded as the engine's ``Ring`` (``motion_silencing.py``): how many dots stand in the ring, how
    long one takes through its round of colours, s, and how fast the ring turns, degrees a second."""

    dots: int = Field(ge=10, le=24, default=24)
    period_s: float = Field(ge=2, le=12, default=4.0)
    speed_deg_s: float = Field(ge=0, le=260, default=180.0)


# ── the tone only the young hear ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/hearingage.ts``).


class HearingageIn(_In):
    """The page's start, bounded as the engine's ``Tone`` (``hearing_range.py``): the tone's pitch, how strong it is where the
    listener is, and whose ears hear it."""

    hz: float = Field(ge=1000, le=16000, default=1000.0)
    level_db: float = Field(ge=40, le=80, default=60.0)
    ears: Literal["men", "women"] = "men"


# ── the wire that gives itself up ────────────────────────────────────────────
# No route: the page asks the port (``simulate/fuse.ts``).


class FuseIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``blowing_fuse.py``): the wire's diameter, mm, the cable's
    copper, 1.5 or 2.5 mm², and the current, A."""

    wire_mm: float = Field(ge=0.3, le=1.5, default=0.5)
    cable_mm2: float = Field(ge=1.5, le=2.5, default=1.5)
    current_a: float = Field(ge=5, le=1000, default=60.0)


# ── at a glance ──────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glancecount.ts``).


class GlancecountIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``subitizing.py``): how many dots, for how long they stand, and the
    most bits a glance yields."""

    shown: int = Field(ge=1, le=15, default=7)
    time_ms: float = Field(ge=20, le=640, default=200.0)
    most_bits: float = Field(ge=2, le=6, default=4.2)


# ── the first sound wins ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/precedence.ts``).


class PrecedenceIn(_In):
    """The page's start, bounded as the engine's ``Echo`` (``precedence_effect.py``): how much later the second loudspeaker says
    the same, how much louder than the first, and how fast the speech is, in syllables a second."""

    delay_ms: float = Field(ge=1, le=200, default=10.0)
    level_db: float = Field(ge=-10, le=15, default=0.0)
    speed: float = Field(ge=3.5, le=7.4, default=5.3)


# ── three wires instead of six ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/threephase.ts``).


class ThreephaseIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``three_phase.py``): six wires, four or three, and what each of
    the three houses draws at 230 V, kW."""

    wires: Literal["six", "four", "three"] = "six"
    a_kw: float = Field(ge=0, le=12, default=4.0)
    b_kw: float = Field(ge=0, le=12, default=4.0)
    c_kw: float = Field(ge=0, le=12, default=4.0)


# ── two switches, one lamp ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/staircaseswitch.ts``).


class StaircaseswitchIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``two_way_switching.py``): how the switches are wired, how many
    there are, and which are down, a binary number with the first switch as its ones."""

    wiring: Literal["stairs", "series", "parallel"] = "stairs"
    count: int = Field(ge=2, le=6, default=2)
    down: int = Field(ge=0, le=63, default=1)


# ── the lightning in the ground ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/stepvoltage.ts``).


class StepvoltageIn(_In):
    """The page's start, bounded as the engine's ``Stance`` (``step_voltage.py``): the stroke's current, kA, the ground's
    resistivity, ohm metres, the strike's distance, m, how far apart the feet are, m, and the angle between the line from
    foot to foot and the way to the strike, degrees."""

    current_ka: float = Field(ge=5, le=120, default=30.0)
    resistivity_ohm_m: float = Field(ge=10, le=5000, default=100.0)
    distance_m: float = Field(ge=3, le=100, default=20.0)
    span_m: float = Field(ge=0.1, le=2, default=0.6)
    angle_deg: float = Field(ge=0, le=90, default=0.0)


# ── full in seconds, empty in minutes ────────────────────────────────────────
# No route: the page asks the port (``simulate/supercapacitor.ts``).


class SupercapacitorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``supercapacitor.py``): whether both stores are filled or drained,
    and at what power, W."""

    task: Literal["fill", "drain"] = "fill"
    power_w: float = Field(ge=10, le=2000, default=1000.0)


# ── the tube that shines unseen ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/tubelight.ts``).


class TubelightIn(_In):
    """The page's start, bounded as the engine's ``Tube`` (``fluorescent_tube.py``): the coat, a white one or one powder alone,
    its thickness in layers of grains, and the electric power, W."""

    coat: Literal["warm", "neutral", "cool", "red", "green", "blue"] = "neutral"
    layers: float = Field(ge=0, le=12, default=4.0)
    power_w: float = Field(ge=10, le=60, default=40.0)


class MicrophoneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``condenser_microphone.py``): the sound's level, dB, and tone, Hz;
    the skin's tension, N/m, the gap to the plate, µm, the voltage, V, and the resistor it comes through, GΩ."""

    level_db: float = Field(ge=0, le=140, default=60.0)
    tone_hz: float = Field(ge=10, le=100_000, default=1000.0)
    tension_n_m: float = Field(ge=500, le=4000, default=513.0)
    gap_um: float = Field(ge=15, le=30, default=20.0)
    volts: float = Field(ge=0, le=200, default=200.0)
    resistor_gohm: float = Field(ge=0.001, le=10, default=10.0)


# ── trapped electrons ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flashmemory.ts``).


class FlashmemoryIn(_In):
    """The page's start, bounded as the engine's ``Cell`` (``flash_memory.py``): the wall's thickness, nm, the island's side, nm,
    the voltage that writes, V, and the bits in a cell."""

    wall_nm: float = Field(ge=3, le=10, default=8.0)
    size_nm: float = Field(ge=20, le=90, default=30.0)
    volts: float = Field(ge=12, le=20, default=16.0)
    bits: int = Field(ge=1, le=4, default=2)


# ── better, and yet worse ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/simpson.ts``).


class SimpsonIn(_In):
    """The page's start, bounded as the engine's ``Mix`` (``simpson_paradox.py``): of a hundred easy and of a hundred hard cases how
    many succeed, and how many of a hundred cases are hard, for A and for B."""

    easy_a: float = Field(ge=0, le=100, default=93.103)
    hard_a: float = Field(ge=0, le=100, default=73.004)
    share_a: float = Field(ge=1, le=99, default=75.143)
    easy_b: float = Field(ge=0, le=100, default=86.667)
    hard_b: float = Field(ge=0, le=100, default=68.75)
    share_b: float = Field(ge=1, le=99, default=22.857)


# ── water that waits ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/supercooling.ts``).


class SupercoolingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``supercooled_water.py``): pure water in glass or with silver iodide
    in it, how far below zero, K, how long the tubes have stood there, s, and the draw of their patience."""

    water: Literal["glass", "iodide"] = "glass"
    below_k: float = Field(ge=1, le=16, default=8.0)
    elapsed_s: float = Field(ge=0, le=3600, default=0.0)
    seed: int = Field(ge=0, le=9999, default=1)


# ── when a gas turns liquid ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/condensing.ts``).


class CondensingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gas_condensation.py``): the temperature the bath holds, K, the
    box's width, nm, and the first pushes' draw."""

    kelvin: float = Field(ge=95, le=220, default=120.0)
    width_nm: float = Field(ge=3.2, le=7.5, default=7.5)
    seed: int = Field(ge=0, le=4_294_967_295, default=1)


# ── more balls than hands ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/juggling.ts``).


class JugglingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``juggling_theorem.py``): the row of throws, a digit each, throws a
    second out of each hand, and the share of its cycle in which a hand holds a ball."""

    pattern: str = Field(min_length=1, max_length=7, pattern=r"^[0-9]+$", default="3")
    rate: float = Field(ge=1, le=6, default=2.5)
    dwell: float = Field(ge=0.1, le=0.9, default=0.5)


# ── looking keeps it still ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/quantumzeno.ts``).


class QuantumzenoIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quantum_zeno.py``): the number of looks, how far the field turns
    an atom nobody looks at, degrees, and whether a look takes no time or as long as in 1990."""

    looks: int = Field(ge=1, le=64, default=4)
    turn_deg: float = Field(ge=0, le=360, default=180.0)
    kind: Literal["instant", "pulse"] = "instant"


# ── why some cicadas come every 17 years ─────────────────────────────────────
# No route: the page asks the port (``simulate/cicadas.ts``).


class CicadasIn(_In):
    """The page's start, bounded as the engine's ``Cicadas`` (``periodical_cicadas.py``): the swarm's cycle, the rival's and its
    first year."""

    cycle: int = Field(ge=10, le=20, default=17)
    rival: int = Field(ge=2, le=13, default=4)
    start: int = Field(ge=0, le=12, default=0)


# ── one false among twelve ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twelvecoins.ts``).


class TwelvecoinsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``twelve_coins.py``): the coins, whether a good one lies beside
    them, the false one's number, whether it is too heavy, and whether the balance dodges."""

    coins: int = Field(ge=3, le=13, default=12)
    spare: bool = False
    odd: int = Field(ge=1, le=13, default=7)
    heavy: bool = True
    dodges: bool = False


# ── when Easter is ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/easter.ts``).


class EasterIn(_In):
    """The page's start, bounded as the engine's ``Easter`` (``computus.py``): the year whose Easter is asked for."""

    year: int = Field(ge=1583, le=2500, default=2027)


# ── the bang that came by seven times ────────────────────────────────────────
# No route: the page asks the port (``simulate/krakatoa.ts``).


class KrakatoaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``atmospheric_pulse.py``): the volcano, where the barometer stands,
    the wave's speed in still air and the wind along the way to the barometer, m/s."""

    volcano: Literal["krakatau", "hunga"] = "krakatau"
    station: Literal["kew", "toronto", "mauritius", "sydney", "zurich", "hohenpeissenberg"] = "kew"
    speed_m_s: float = Field(ge=290, le=340, default=313.0)
    wind_m_s: float = Field(ge=-15, le=15, default=0.0)


# ── a voice on a thread ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cupphone.ts``).


class CupphoneIn(_In):
    """The page's start, bounded as the engine's ``Phone`` (``string_telephone.py``): the voice a metre from the mouth, dB, the
    thread between the cups, m, its pull, N, and whether it is free, held by a hand or slack."""

    level_db: float = Field(ge=20, le=70, default=45.0)
    length_m: float = Field(ge=5, le=100, default=30.0)
    pull_n: float = Field(ge=0.1, le=9.8, default=1.0)
    thread: Literal["free", "held", "slack"] = "free"


# ── it gets no colder ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gasthermometer.ts``).


class GasthermometerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gas_thermometer.py``): the flask looked at, the three flasks'
    pressures at 0 °C, bar, the warmest bath, °C, how far a reading is off, mbar, and which luck the readings had."""

    gas: Literal["hydrogen", "nitrogen", "dioxide"] = "nitrogen"
    hydrogen_bar: float = Field(ge=0.5, le=5, default=1.5)
    nitrogen_bar: float = Field(ge=0.5, le=5, default=1.0)
    dioxide_bar: float = Field(ge=0.5, le=5, default=0.6)
    hot_c: float = Field(ge=40, le=100, default=100.0)
    error_mbar: float = Field(ge=0, le=10, default=5.0)
    seed: int = Field(ge=1, le=999, default=1)


# ── the bell that switches itself off ───────────────────────────────────────
# No route: the page asks the port (``simulate/doorbell.ts``).


class DoorbellIn(_In):
    """The page's start, bounded as the engine's ``Bell`` (``electric_bell.py``): the battery, V, the arm's spring, N/m, the
    coil's inductance, mH (none, or at least 1), and how far the gong is from the arm at rest, mm."""

    battery_v: float = Field(ge=1, le=12, default=6.0)
    spring_n_m: float = Field(ge=30, le=200, default=60.0)
    inductance_mh: float = Field(ge=0, le=100, default=40.0)
    gong_mm: float = Field(ge=1.5, le=8, default=3.0)


# ── cold from nothing but a current ──────────────────────────────────────────
# No route: the page asks the port (``simulate/peltier.ts``).


class PeltierIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``peltier_cooler.py``): the current, A, the load on the cold
    plate, W, and the heat sink, K/W."""

    current_a: float = Field(ge=0, le=10, default=2.0)
    load_w: float = Field(ge=0, le=40, default=10.0)
    sink_k_w: float = Field(ge=0, le=0.5, default=0.3)


# ── loud before it boils ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kettlesong.ts``).


class KettlesongIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``simmering_kettle.py``): the kettle's power, W, how wide a
    bubble leaves its plate, mm, and the water, °C."""

    power_w: float = Field(ge=500, le=3000, default=2000.0)
    bubble_mm: float = Field(ge=1, le=4, default=1.0)
    water_c: float = Field(ge=20, le=100, default=20.0)


# ── the head that flies over the disc ────────────────────────────────────────
# No route: the page asks the port (``simulate/harddisk.ts``).


class HarddiskIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hard_disk.py``): the pieces 100 MB lie in, the part of the disc
    in use, %, and the head's height, nm."""

    pieces: int = Field(ge=1, le=20_000, default=1000)
    used_percent: float = Field(ge=1, le=100, default=100.0)
    height_nm: float = Field(ge=1, le=50, default=3.0)


# ── a seam of liquid steel ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/welding.ts``).


class WeldingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``arc_welding.py``): the plates' thickness, mm, the current, A,
    and the arc's pace, mm/s."""

    plate_mm: float = Field(ge=2, le=12, default=5.0)
    current_a: float = Field(ge=100, le=350, default=200.0)
    speed_mm_s: float = Field(ge=1, le=30, default=5.5)


# ── the frets that move closer ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/frets.ts``).


class FretsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``guitar_frets.py``): how the frets are laid, the string's length, which
    string, its height over the twelfth fret and the saddle's shift, mm, and the fret pressed."""

    rule: Literal["root", "eighteen", "even"] = "root"
    scale_mm: float = Field(ge=550, le=700, default=648.0)
    string: int = Field(ge=1, le=6, default=6)
    action_mm: float = Field(ge=0, le=5, default=3.2)
    setback_mm: float = Field(ge=-6, le=18, default=0.0)
    fret: int = Field(ge=1, le=20, default=12)


# ── the heart in a tube ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stethoscope.ts``).


class StethoscopeIn(_In):
    """The page's start, bounded as the engine's ``Listening`` (``stethoscope.py``): the pitch, Hz, the skin's tension, N/m, the
    way to the ear, which is the tube's length, cm, and the bell's width, mm."""

    hz: float = Field(ge=20, le=1000, default=50.0)
    tension_n_m: float = Field(ge=5, le=500, default=10.0)
    length_cm: float = Field(ge=10, le=120, default=60.0)
    bell_mm: float = Field(ge=20, le=50, default=30.0)


# ── many notes without a valve ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/trumpet.ts``).


class TrumpetIn(_In):
    """The page's start, bounded as the engine's ``Horn`` (``natural_trumpet.py``): the tube, the piece of pipe put in, m, and the
    lips' own pitch, Hz."""

    build: Literal["pipe", "bell", "whole"] = "whole"
    extra_m: float = Field(ge=0, le=0.6, default=0.0)
    lips_hz: float = Field(ge=40, le=1050, default=320.0)


# ── two notes from one mouth ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/overtonesing.ts``).


class OvertonesingIn(_In):
    """The page's start, bounded as the engine's ``Song`` (``overtone_singing.py``): the drone, where the second and third
    resonance meet, and how far they have come, per cent."""

    pitch_hz: float = Field(ge=100, le=200, default=150.0)
    target_hz: float = Field(ge=800, le=2600, default=1200.0)
    tight: float = Field(ge=0, le=100, default=100.0)


# ── a voice breaks a glass ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glassbreak.ts``).


class GlassbreakIn(_In):
    """The page's start, bounded as the engine's ``Song`` (``shattering_glass.py``): the sound at the glass, dB, how far it lies
    beside the glass's own note, Hz, the glass's quality, its wall, mm, and the deepest scratch at the rim, µm."""

    level_db: float = Field(ge=80, le=140, default=105.0)
    off_hz: float = Field(ge=-10, le=10, default=0.0)
    quality: float = Field(ge=500, le=5000, default=3000.0)
    wall_mm: float = Field(ge=0.5, le=2, default=1.0)
    scratch_um: float = Field(ge=3, le=100, default=15.0)


# ── power from the swell ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wavepower.ts``).


class WavepowerIn(_In):
    """The page's start, bounded as the engine's ``Buoy`` (``wave_power_buoy.py``): the wave's height, m, and period, s, the
    buoy's draught, m, and the generator's brake, kN for each m/s."""

    height_m: float = Field(ge=0.5, le=5, default=1.5)
    period_s: float = Field(ge=6, le=12, default=8.0)
    draft_m: float = Field(ge=3, le=35, default=5.0)
    brake: float = Field(ge=10, le=2500, default=100.0)


# ── the balance wheel of a watch ────────────────────────────────────────────
# No route: the page asks the port (``simulate/watchbalance.ts``).


class WatchbalanceIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``balance_wheel.py``): the wheel's swing to each side, °, how far it
    is out of balance, µg·cm, how the watch hangs and lies, its beats an hour, its temperature, °C, and its spring."""

    amplitude_deg: float = Field(ge=100, le=340, default=270.0)
    imbalance_ug_cm: float = Field(ge=0, le=20, default=5.4)
    turn_deg: float = Field(ge=0, le=360, default=0.0)
    posture: Literal["upright", "flat"] = "upright"
    beats_h: Literal[18_000, 21_600, 28_800, 36_000] = 28_800
    temperature_c: float = Field(ge=4, le=36, default=20.0)
    spring: Literal["alloy", "steel"] = "alloy"


# ── the ruler on the table's edge ───────────────────────────────────────────
# No route: the page asks the port (``simulate/rulerbuzz.ts``).


class RulerbuzzIn(_In):
    """The page's start, bounded as the engine's ``Ruler`` (``ruler_buzz.py``): what hangs over the edge, cm, the thickness, mm,
    the finger's distance behind the edge, cm, and the ruler's material."""

    length_cm: float = Field(ge=8, le=25, default=15.0)
    thickness_mm: float = Field(ge=0.5, le=3, default=1.0)
    gap_cm: float = Field(ge=0, le=3, default=0.0)
    material: Literal["steel", "beech", "polystyrene"] = "steel"


# ── fire where it is fastest ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oberth.ts``).


class OberthIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``oberth_effect.py``): the planet, how long after the closest moment
    the later probe fires, minutes, and the push, km/s."""

    planet: Literal["earth", "jupiter"] = "earth"
    wait_min: float = Field(ge=0, le=240, default=120.0)
    push_km_s: float = Field(ge=0.5, le=6, default=2.7)


# ── a shadow shows the shape ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/starcover.ts``).


class StarcoverIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stellar_occultation.py``): the stone, its length, km, its width as
    a share of it and its tilt, degrees, the shadow's speed, km/s, how many observe, how far the clocks and a press are off,
    s, and the seed of these errors."""

    shape: Literal["ellipse", "twin"] = "ellipse"
    length_km: float = Field(ge=10, le=600, default=100.0)
    ratio: float = Field(ge=0.4, le=1, default=0.7)
    tilt_deg: float = Field(ge=0, le=180, default=30.0)
    speed_km_s: float = Field(ge=5, le=30, default=20.0)
    count: int = Field(ge=1, le=40, default=20)
    clock_s: float = Field(ge=0, le=2, default=0.0)
    press_s: float = Field(ge=0, le=0.5, default=0.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=41)


# ── the oldest light ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cosmicglow.ts``).


class CosmicglowIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``cosmic_background.py``): how many times all distances have grown
    since the light went free, and the black body laid over the measured points, K."""

    stretch: float = Field(ge=1, le=1089, default=1.0)
    guess_k: float = Field(ge=2.3, le=3.2, default=3.0)


# ── Three moons in step ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moonresonance.ts``).


class MoonresonanceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``laplace_resonance.py``): how far Io starts ahead, degrees, how much
    longer its lap is, percent, and whether the moons pull at one another."""

    ahead_deg: float = Field(ge=-150, le=150, default=0.0)
    longer_percent: float = Field(ge=-0.3, le=0.3, default=0.0)
    pull: bool = True


# ── a mirror on the Moon ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moonmirror.ts``).


class MoonmirrorIn(_In):
    """The page's start, bounded as the engine's ``Link`` (``lunar_laser_ranging.py``): what the light is sent to, the prisms'
    state, the distance, km, the beam's angle, arcseconds, and the telescope's diameter, m."""

    target: Literal["apollo15", "apollo11", "ground"] = "apollo15"
    prisms: Literal["dusty", "clean"] = "dusty"
    distance_km: float = Field(ge=356_500, le=406_700, default=385_000.0)
    beam_arcsec: float = Field(ge=0.5, le=3, default=1.0)
    telescope_m: float = Field(ge=0.5, le=4, default=3.5)


# ── why the flag flaps ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/flag.ts``).


class FlagIn(_In):
    """The page's start, bounded as the engine's ``Flag`` (``flapping_flag.py``): the wind, m/s, the flag's length along it, cm, its
    mass, g/m², and the sheet, whose stiffness it has."""

    wind_ms: float = Field(ge=0, le=20, default=5.0)
    length_cm: float = Field(ge=10, le=40, default=16.0)
    mass_g: float = Field(ge=40, le=400, default=80.0)
    sheet: Literal["paper", "film", "thick", "cotton"] = "paper"


# ── the numbers of the elements ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/moseley.ts``).


class MoseleyIn(_In):
    """The page's start, bounded as the engine's ``Ladder`` (``moseley_law.py``): the spot looked at, nickel or cobalt first, and
    the places left empty at 43, 61, 72 and 75."""

    spot: Literal["cobalt", "43", "61", "72", "75"] = "43"
    order: Literal["weight", "xray"] = "weight"
    empty_43: int = Field(ge=0, le=2, default=0)
    empty_61: int = Field(ge=0, le=2, default=0)
    empty_72: int = Field(ge=0, le=2, default=0)
    empty_75: int = Field(ge=0, le=2, default=0)


# ── a teaspoon like a mountain ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/neutronstar.ts``).


class NeutronstarIn(_In):
    """The page's start, bounded as the engine's ``Star`` (``neutron_star_matter.py``): the mass in suns and the radius, km."""

    mass_suns: float = Field(ge=1, le=2.2, default=1.0)
    radius_km: float = Field(ge=3, le=700_000, default=695_700.0)


# ── the vibration that comes back ────────────────────────────────────────────
# No route: the page asks the port (``simulate/fpu.ts``).


class FpuIn(_In):
    """The page's start, bounded as the engine's ``Chain`` (``fermi_pasta_ulam.py``): the springs, how uneven they are, and how the
    time is stepped."""

    springs: Literal[16, 32] = 32
    strength: float = Field(ge=0, le=2, default=0.25)
    method: Literal["fine", "maniac"] = "fine"


# ── higher with every jump ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/trampoline.ts``).


class TrampolineIn(_In):
    """The page's start, bounded as the engine's ``Jumper`` (``trampoline.py``): the mass, kg, how much the legs stretch, m, when in
    the contact, from 0 to 1, the share a bounce loses and the first fall's height, m."""

    mass_kg: float = Field(ge=40, le=110, default=60.0)
    stretch_m: float = Field(ge=0, le=0.2, default=0.07)
    moment: float = Field(ge=0, le=1, default=0.5)
    loss: float = Field(ge=0, le=0.5, default=0.15)
    first_m: float = Field(ge=0.05, le=5, default=0.3)


# ── backwards over the bar ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/highjump.ts``).


class HighjumpIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``fosbury_flop.py``): the body's bend and the knees', degrees, when the
    body folds, s after the peak, the speed upwards, m/s, how far behind the bar the peak lies and the bar's height, cm."""

    bend_deg: float = Field(ge=0, le=100, default=80.0)
    knee_deg: float = Field(ge=0, le=100, default=70.0)
    unbend_s: float = Field(ge=-0.2, le=0.3, default=0.1)
    speed_m_s: float = Field(ge=3.4, le=4.8, default=4.37)
    peak_cm: float = Field(ge=-20, le=20, default=0.0)
    bar_cm: float = Field(ge=150, le=260, default=230.0)


# ── the wave that does not spread ───────────────────────────────────────────
# No route: the page asks the port (``simulate/soliton.ts``).


class SolitonIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``canal_soliton.py``): the canal's depth and the tall wave's height,
    m, the low wave's height as a share of it, and what runs."""

    depth_m: float = Field(ge=0.8, le=2.5, default=1.2)
    height_m: float = Field(ge=0.1, le=0.4, default=0.4)
    share: float = Field(ge=0.2, le=0.8, default=0.3)
    kind: Literal["alone", "two", "spread", "steep"] = "two"


# ── the magnet on the sun ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/zeeman.ts``).


class ZeemanIn(_In):
    """The page's start, bounded as the engine's ``Spot`` (``zeeman_splitting.py``): the line of iron, the field in the spot's
    middle, T, its angle to the line of sight, degrees, the gas's temperature, K, its other unrest, km/s, the place on the
    slit in radii of the spot, and the filter."""

    line: Literal["fe6302", "fe5250", "fe15648", "fe5434"] = "fe6302"
    field_t: float = Field(ge=0, le=0.65, default=0.29)
    angle_deg: float = Field(ge=0, le=180, default=60.0)
    kelvin: float = Field(ge=3000, le=6000, default=4000.0)
    motion_km_s: float = Field(ge=0, le=5, default=2.0)
    across: float = Field(ge=-1.5, le=1.5, default=0.0)
    filter: Literal["none", "one", "other"] = "none"


# ── how fast air is ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gasspeeds.ts``).


class GasspeedsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``molecular_speeds.py``): the gas, its temperature, °C, from how
    many times the mean speed a molecule counts as fast, how the balls start, and which start is drawn."""

    gas: Literal["hydrogen", "helium", "nitrogen", "oxygen", "carbon_dioxide", "xenon"] = "nitrogen"
    temperature_c: float = Field(ge=-50, le=200, default=20.0)
    limit: float = Field(ge=1, le=3.5, default=2.0)
    start: Literal["equal", "few"] = "equal"
    seed: int = Field(ge=0, le=9999, default=1)


# ── nothing, then blue ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/iodineclock.ts``).


class IodineclockIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``iodine_clock.py``): iodide, persulfate and thiosulfate right
    after pouring together, mmol/l, and the temperature, °C."""

    iodide: float = Field(ge=20, le=60, default=21.1)
    persulfate: float = Field(ge=20, le=60, default=42.1)
    thiosulfate: float = Field(ge=0, le=2.5, default=1.26)
    celsius: float = Field(ge=5, le=45, default=20.85)


# ── foam that falls by the clock ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/beerfoam.ts``).


class BeerfoamIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``beer_foam.py``): the beer, the law laid through its points, the time
    until half of the foam is gone, s, and the moment looked at, s."""

    beer: Literal["erdinger", "augustiner", "budvar"] = "erdinger"
    law: Literal["halves", "same"] = "halves"
    half_s: float = Field(ge=40, le=300, default=191.0)
    time_s: float = Field(ge=0, le=360, default=0.0)


# ── rusting to keep warm ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/handwarmer.ts``).


class HandwarmerIn(_In):
    """The page's start, bounded as the engine's ``Bag`` (``iron_handwarmer.py``): the iron, g, the air through the cloth, L/h,
    the clothes round the bag, mm, and the temperature behind them, °C."""

    iron_g: float = Field(ge=10, le=40, default=21.0)
    air_l_h: float = Field(ge=1, le=4, default=2.7)
    cloth_mm: float = Field(ge=4, le=10, default=9.0)
    around_c: float = Field(ge=0, le=30, default=30.0)


# ── the coffee stain's rim ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coffeering.ts``).


class CoffeeringIn(_In):
    """The page's start, bounded as the engine's ``Drop`` (``coffee_ring.py``): the drop's radius, mm, the angle at its edge,
    degrees, the air's humidity, %, and where the vapour gets away."""

    radius_mm: float = Field(ge=1, le=5, default=3.0)
    angle_deg: float = Field(ge=5, le=30, default=15.0)
    humidity: float = Field(ge=0, le=90, default=50.0)
    air: Literal["open", "bath", "hole"] = "open"


# ── which thread snaps ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/whichthread.ts``).


class WhichthreadIn(_In):
    """The page's start, bounded as the engine's ``Pull`` (``two_threads.py``): the thread, how long the hand takes to the force that
    snaps it, s, the ball's mass, kg, and each thread's length, m."""

    thread: Literal["sewing", "fishing"] = "sewing"
    pull_s: float = Field(ge=0.01, le=3, default=1.0)
    mass_kg: float = Field(ge=0.05, le=1.2, default=0.5)
    length_m: float = Field(ge=0.1, le=1, default=0.5)


# ── a hundred drawers ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hundredprisoners.ts``).


class HundredprisonersIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hundred_drawers.py``): how many play, how many drawers each may
    open, by the numbers or blind, the seed of the slips' order and whether two slips are swapped."""

    people: int = Field(ge=10, le=100, default=100)
    tries: int = Field(ge=1, le=100, default=50)
    plan: Literal["numbers", "blind"] = "blind"
    seed: int = Field(ge=0, le=4_294_967_295, default=8)
    swap: bool = False


# ── six numbers and a lucky one ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/lottery.ts``).


class LotteryIn(_In):
    """The page's start, bounded as the engine's ``Tip`` (``lottery_odds.py``): six numbers out of 42, a lucky number out of
    six, and the seed of the preview's draws."""

    numbers: list[Annotated[int, Field(ge=1, le=42)]] = Field(min_length=6, max_length=6)
    lucky: int = Field(ge=1, le=6, default=5)
    seed: int = Field(ge=0, le=4_294_967_295, default=2349)


# ── the coast that keeps growing ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/coastline.ts``).


class CoastlineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``coastline_length.py``): the coast, the dividers' stride, km, and where
    the walk begins, in hundredths of the ring's points."""

    shape: Literal["britain", "west", "snowflake", "circle"] = "britain"
    ruler_km: float = Field(ge=10, le=400, default=100.0)
    start: float = Field(ge=0, le=95, default=0.0)


# ── how the satnav reckons ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/routefinder.ts``).


class RoutefinderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``shortest_path.py``): start and goal as crossings of the plan, the
    through roads' speed, km/h, whether there is a river, how it is searched, and the closed streets."""

    start: int = Field(ge=0, le=356, default=279)
    goal: int = Field(ge=0, le=356, default=97)
    fast_kmh: float = Field(ge=30, le=120, default=80.0)
    river: bool = True
    method: Literal["even", "aimed", "hasty"] = "even"
    closed: list[int] = Field(max_length=40, default=[])


# ── what a mirror swaps ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mirrorswap.ts``).


class MirrorswapIn(_In):
    """The page's start, bounded as the engine's ``Pose`` (``mirror_reversal.py``): the mirror, how far the two mirrors' joint is
    tilted from upright, degrees, which way you turn to stand like the image, and by how much, degrees."""

    mirror: Literal["wall", "floor", "side", "corner"] = "wall"
    joint_deg: float = Field(ge=0, le=90, default=0.0)
    turn: Literal["round", "over"] = "round"
    angle_deg: float = Field(ge=0, le=180, default=0.0)


# ── proving without telling ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/zeroknowledge.ts``).


class ZeroknowledgeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``zero_knowledge.py``): the map, who sits opposite, whether the colours
    are swapped before every round, the seed of all that is drawn, and how many rounds have been played."""

    map: Literal["small", "middle", "large"] = "middle"
    prover: Literal["knows", "cheats"] = "knows"
    shuffle: bool = True
    seed: int = Field(ge=0, le=4_294_967_295, default=1)
    rounds: int = Field(ge=0, le=400, default=0)


# ── the V behind the ship ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shipwake.ts``).


class ShipwakeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``kelvin_wake.py``): what crosses the water, its speed, km/h, and
    the direction up to which its waves are added up, degrees."""

    craft: Literal["duck", "tanker", "speedboat"] = "duck"
    speed_kmh: float = Field(ge=1.6, le=60, default=2.2)
    upto_deg: float = Field(ge=1, le=90, default=90.0)


# ── twelve volts make a spark ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ignition.ts``).


class IgnitionIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``inductive_kick.py``): how long the switch was closed, how long the
    break of the current takes, the secondary's turns for one of the primary and the spark gap."""

    closed_ms: float = Field(ge=0.5, le=15, default=4.0)
    break_us: float = Field(ge=1, le=10_000, default=10.0)
    turns: float = Field(ge=1, le=200, default=80.0)
    gap_mm: float = Field(ge=1, le=15, default=6.0)


# ── the fridge without a motor ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/flamefridge.ts``).


class FlamefridgeIn(_In):
    """The page's start, bounded as the engine's ``Fridge`` (``absorption_fridge.py``): the boiler, the room and the evaporator
    in °C, the heat that gets into the boiler and the share of the limit the machine reaches."""

    hot_c: float = Field(ge=60, le=220, default=175.0)
    room_c: float = Field(ge=15, le=40, default=25.0)
    cold_c: float = Field(ge=-30, le=8, default=-10.0)
    heat_w: float = Field(ge=50, le=400, default=120.0)
    share: float = Field(ge=0.02, le=1, default=0.08)


# ── the fence that only ticks ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/electricfence.ts``).


class ElectricfenceIn(_In):
    """The page's start, bounded as the engine's ``Fence`` (``fence_pulse.py``): the pulse's voltage on the untouched wire, the
    energy in the capacitor and the body's resistance from the hand to the ground."""

    voltage_kv: float = Field(ge=5, le=10, default=8.0)
    energy_j: float = Field(ge=1, le=5, default=3.0)
    body_ohm: float = Field(ge=400, le=2000, default=500.0)


# ── the hall that wraps you in ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/concerthall.ts``).


class ConcerthallIn(_In):
    """The page's start, bounded as the engine's ``Hall`` (``early_reflections.py``): the hall's length, width and height, how
    long it rings, how far the seat is from the players and by how much a curved back wall gathers the sound."""

    length_m: float = Field(ge=15, le=70, default=48.8)
    width_m: float = Field(ge=10, le=60, default=19.1)
    height_m: float = Field(ge=8, le=45, default=17.75)
    reverb_s: float = Field(ge=0.5, le=4, default=2.0)
    seat_m: float = Field(ge=5, le=62, default=20.0)
    focus_db: float = Field(ge=0, le=20, default=0.0)


# ── why cells are small ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cellsize.ts``).


class CellsizeIn(_In):
    """The page's start, bounded as the engine's ``Cell`` (``cell_diffusion.py``): the cell's shape, how wide it is, µm, the
    oxygen it uses against the measured use, and the oxygen's pressure outside, mmHg."""

    shape: Literal["ball", "thread", "sheet"] = "ball"
    diameter_um: float = Field(ge=1, le=220_000, default=14.0)
    use: float = Field(ge=0.1, le=10, default=1.0)
    outside_mmhg: float = Field(ge=10, le=760, default=100.0)


# ── the chimney catches the smoke ────────────────────────────────────────────
# No route: the page asks the port (``simulate/smokefilter.ts``).


class SmokefilterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``electrostatic_precipitator.py``): the switch, the wires' kilovolts, a
    grain's size, µm, the plates' length, m, and the gas's speed, m/s."""

    on: bool = False
    kilovolts: float = Field(ge=5, le=45, default=30.0)
    grain_um: float = Field(ge=0.1, le=10, default=3.0)
    plates_m: float = Field(ge=1, le=20, default=8.0)
    speed_m_s: float = Field(ge=0.5, le=3, default=1.0)


# ── a bag full of gas ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gasgenerator.ts``).


class GasgeneratorIn(_In):
    """The page's start, bounded as the engine's ``Generator`` (``gas_generator.py``): what the tablets are of and their mass, g,
    the bag, L, the gas's temperature, °C, and a tablet's size, mm."""

    fuel: Literal["azide", "guanidine"] = "azide"
    grams: float = Field(ge=10, le=250, default=80.0)
    bag_l: float = Field(ge=30, le=150, default=60.0)
    temp_c: float = Field(ge=0, le=300, default=150.0)
    tablet_mm: float = Field(ge=0.5, le=10, default=4.5)


# ── the missing piece one hears anyway ───────────────────────────────────────
# No route: the page asks the port (``simulate/missingpiece.ts``).


class MissingpieceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``melody_gap.py``): the tune, which of its notes is cut out, how
    many notes are heard before and after the hole, and what fills it."""

    tune: Literal["ode", "twinkle", "scale", "pair", "dice"] = "ode"
    cut: int = Field(ge=1, le=15, default=7)
    before: int = Field(ge=0, le=14, default=14)
    after: int = Field(ge=0, le=14, default=14)
    fill: Literal["silence", "noise"] = "noise"


# ── the suitcase on the belt ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/conveyor.ts``).


class ConveyorIn(_In):
    """The page's start, bounded as the engine's ``Drop`` (``friction_belt.py``): the suitcase's mass, the speed it is to reach, its
    friction on the belts and how many belts take it there in equal steps."""

    mass_kg: float = Field(ge=1, le=300, default=20.0)
    speed_m_s: float = Field(ge=1, le=3, default=2.0)
    friction: float = Field(ge=0.1, le=0.7, default=0.3)
    belts: int = Field(ge=1, le=5, default=1)


# ── the hand through the board ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/karate.ts``).


class KarateIn(_In):
    """The page's start, bounded as the engine's ``Blow`` (``board_break.py``): the board's year rings or the wrong way round,
    the span between its supports and its thickness, the hand's mass and speed, and how hard the arm goes on pushing."""

    grain: Literal["wide", "narrow", "along"] = "wide"
    span_cm: float = Field(ge=15, le=40, default=26.0)
    thick_mm: float = Field(ge=10, le=30, default=19.0)
    hand_kg: float = Field(ge=0.3, le=1.5, default=0.58)
    speed_m_s: float = Field(ge=0, le=14, default=3.0)
    push_n: float = Field(ge=0, le=1000, default=0.0)


# ── three balls, one post ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bolas.ts``).


class BolasIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bolas_wrap.py``): the bola's speed, m/s, its turns a second, the
    cord and the post's radius, m, and the first cord's angle to the flight as the knot strikes, degrees."""

    speed_m_s: float = Field(ge=5, le=25, default=15.0)
    spin_s: float = Field(ge=0, le=4, default=1.0)
    cord_m: float = Field(ge=0.6, le=1.5, default=1.2)
    post_m: float = Field(ge=0.03, le=0.15, default=0.05)
    angle_deg: float = Field(ge=0, le=120, default=75.0)


# ── the flush that stops itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/flush.ts``).


class FlushIn(_In):
    """The page's start, bounded as the engine's ``Flush`` (``flush_toilet.py``): the valve's opening, the tube's bore and the height
    the float lets the tank fill to, mm."""

    valve_mm: float = Field(ge=20, le=80, default=75.0)
    bore_mm: float = Field(ge=40, le=60, default=50.0)
    level_mm: float = Field(ge=60, le=150, default=105.0)


# ── a car on four postcards ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tyrepressure.ts``).


class TyrepressureIn(_In):
    """The page's start, bounded as the engine's ``Rig`` (``tyre_footprint.py``): a car or a bicycle, everything on its wheels, kg,
    and the tyres' overpressure, bar."""

    kind: Literal["car", "bike"] = "car"
    mass_kg: float = Field(ge=10, le=5000, default=1400.0)
    bar: float = Field(ge=0.2, le=15, default=2.3)


# ── the shadow of a four-dimensional cube ────────────────────────────────────
# No route: the page asks the port (``simulate/tesseract.ts``).


class TesseractIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hypercube.py``): the three turns, degrees, in the planes of the
    fourth direction, the lamp's height over the centre, in edges, and the light."""

    turn_deg: float = Field(ge=0, le=360, default=0.0)
    second_deg: float = Field(ge=0, le=90, default=0.0)
    third_deg: float = Field(ge=0, le=90, default=0.0)
    lamp: float = Field(ge=1.5, le=4, default=1.5)
    light: Literal["lamp", "sun"] = "lamp"


# ── one in a hundred billion ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/faintsmell.ts``).


class FaintsmellIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``odour_threshold.py``): the substance, how many times a tenth was
    taken of one gram, and the room, m³."""

    substance: Literal["propane", "ethanol", "limonene", "sulphide", "mercaptan", "geosmin", "cork"] = "mercaptan"
    tenths: float = Field(ge=0, le=12, default=4.0)
    room_m3: float = Field(ge=10, le=1000, default=50.0)


# ── the right gear for the hill ────────────────────────────────────────────
# No route: the page asks the port (``simulate/bicyclegears.ts``).


class BicyclegearsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bicycle_gearing.py``): the slope, %, the effort as oxygen uptake,
    l/min, the bicycle with its rider, kg, and the teeth in front and behind."""

    slope_pct: float = Field(ge=0, le=20, default=5.0)
    oxygen_l: float = Field(ge=1.5, le=4, default=2.5)
    mass_kg: float = Field(ge=50, le=130, default=80.0)
    ring: Literal[34, 50] = 50
    sprocket: Literal[32, 28, 25, 22, 19, 17, 15, 13, 12, 11] = 22


# ── the bird that keeps its home clock ───────────────────────────────────────
# No route: the page asks the port (``simulate/migrationbird.ts``).


class MigrationbirdIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sun_compass_route.py``): the journey, the compass, the first evening's
    course from north through east, degrees, and how far a steady west wind carries the bird east in a night, km."""

    journey: Literal["greenland", "alaska"] = "greenland"
    compass: Literal["stars", "sunset", "home_clock"] = "stars"
    course_deg: float = Field(ge=0, le=360, default=135.4)
    wind_km: float = Field(ge=-60, le=60, default=0.0)


# ── two states of one ocean ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oceancurrent.ts``).


class OceancurrentIn(_In):
    """The page's start, bounded as the engine's ``Sea`` (``thermohaline.py``): the fresh water the air carries north, Sv, how
    much warmer the tropics are, and the exchange that does not ask for the density, Sv."""

    fresh_sv: float = Field(ge=0, le=1.5, default=0.25)
    contrast_k: float = Field(ge=10, le=25, default=20.0)
    mixing_sv: float = Field(ge=0, le=6, default=3.0)


# ── cooking with sunlight ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sunoven.ts``).


class SunovenIn(_In):
    """The page's start, bounded as the engine's ``Cooker`` (``solar_cooker.py``): the dish across, m, the direct sun, W/m², how
    much of its light becomes heat in the pot, the water, kg, the pot's loss for each degree, W/K, and the air, °C."""

    dish_m: float = Field(ge=0.1, le=5, default=1.0)
    sun_w_m2: float = Field(ge=50, le=1400, default=850.0)
    share: float = Field(ge=0.01, le=1, default=0.42)
    water_kg: float = Field(ge=0.1, le=50, default=1.0)
    loss_w_k: float = Field(ge=0.05, le=50, default=0.92)
    air_c: float = Field(ge=-30, le=50, default=20.0)


# ── how many are there, if one saw five? ─────────────────────────────────────
# No route: the page asks the port (``simulate/taxinumbers.ts``).


class TaxinumbersIn(_In):
    """The page's start, bounded as the engine is (``serial_numbers.py``): the hidden town's seed, the taxis seen there and the
    reader's guess; the taxis of the thousand towns and how many are met in each."""

    seed: int = Field(ge=0, le=4_294_967_295, default=1994)
    seen: int = Field(ge=1, le=10, default=5)
    guess: int = Field(ge=100, le=999, default=900)
    taxis: int = Field(ge=20, le=2000, default=500)
    met: int = Field(ge=1, le=10, default=5)


# ── six handshakes round the world ───────────────────────────────────────────
# No route: the page asks the port (``simulate/smallworld.ts``).


class SmallworldIn(_In):
    """The page's start, bounded as the engine is (``small_world.py``): the people on the ring, how many of the nearest each knows, the
    links moved, the other person's place on the ring, and the dice."""

    people: Literal[20, 100, 500] = 100
    friends: Literal[4, 6, 10] = 4
    moved: int = Field(ge=0, le=2500, default=0)
    other: int = Field(ge=1, le=499, default=50)
    seed: int = Field(ge=0, le=4_294_967_295, default=5)


# ── who likes what you like ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/recommender.ts``).


class RecommenderIn(_In):
    """The page's start, bounded as the engine is (``nearest_taste.py``): the stars for the five films, 0 for one not seen, and the
    table they are read against; the town's seed, the films a newcomer has rated, and the typical size of what tastes and chance add
    to a rating, in stars."""

    stars: list[Annotated[int, Field(ge=0, le=5)]] = Field(min_length=5, max_length=5, default=[5, 2, 4, 4, 1])
    table: Literal["eight", "paper"] = "eight"
    seed: int = Field(ge=0, le=4_294_967_295, default=1994)
    rated: int = Field(ge=2, le=40, default=5)
    taste: float = Field(ge=0, le=1, default=0.7)
    chance: float = Field(ge=0, le=1, default=0.6)


# ── two indicators in step ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/blinkers.ts``).


class BlinkersIn(_In):
    """The page's start, bounded as the engine's ``Pair`` (``vernier_beat.py``): the two indicators' periods, and how much later
    the second's round begins, s."""

    first_s: float = Field(ge=0.5, le=1, default=0.72)
    second_s: float = Field(ge=0.5, le=1, default=0.8)
    late_s: float = Field(ge=0, le=1, default=0.0)


# ── a bump in the data ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/databump.ts``).


class DatabumpIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``particle_bump.py``): the data against ATLAS's of summer 2012, how often
    the particle comes up against what the theory expects, its mass, GeV, and the draw."""

    data: float = Field(ge=0.1, le=10, default=1.0)
    strength: float = Field(ge=0, le=2, default=1.0)
    mass_gev: float = Field(ge=110, le=150, default=126.5)
    seed: int = Field(ge=0, le=4_294_967_295, default=8)


# ── the green flash ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/greenflash.ts``).


class GreenflashIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``green_flash.py``): the latitude, degrees, the season, how much warmer
    the sea is than the air, K, the eye above the sea, m, and the haze's optical depth straight up."""

    latitude_deg: float = Field(ge=0, le=65, default=47.0)
    season: Literal["equinox", "solstice"] = "equinox"
    warm_k: float = Field(ge=0, le=2, default=1.0)
    eye_m: float = Field(ge=2, le=30, default=4.0)
    haze: float = Field(ge=0, le=0.1, default=0.02)


# ── the stripe across the screen ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/rollingshutter.ts``).


class RollingshutterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rolling_shutter.py``): the light, how often it comes in a second, the
    share of the time a screen is lit; the camera's pictures a second, its read-out from the first line to the last and its exposure,
    ms."""

    light: Literal["screen", "lamp"] = "screen"
    light_hz: float = Field(ge=90, le=400, default=180.5)
    duty: float = Field(ge=0.05, le=0.95, default=0.5)
    fps: Literal[24, 25, 30, 50, 60] = 30
    readout_ms: float = Field(ge=2, le=40, default=20.0)
    exposure_ms: float = Field(ge=0.1, le=40, default=4.0)


# ── the Sun brought down to the sea ──────────────────────────────────────────
# No route: the page asks the port (``simulate/sextant.ts``).


class SextantIn(_In):
    """The page's start, bounded as the engine's ``Sight`` (``sextant_sight.py``): the ship's place and the latitude under the Sun,
    degrees, the eye above the water, m, what scale and drum read, and how far the clock is ahead, s."""

    latitude_deg: float = Field(ge=-60, le=60, default=40.0)
    longitude_deg: float = Field(ge=-180, le=180, default=-30.0)
    declination_deg: float = Field(ge=-23.44, le=23.44, default=10.0)
    eye_m: float = Field(ge=0, le=30, default=3.0)
    reading_deg: float = Field(ge=0, le=120, default=40.0)
    clock_s: float = Field(ge=-120, le=120, default=0.0)


# ── the drop on the pane ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rainwindow.ts``).


class RainwindowIn(_In):
    """The page's start, bounded as the engine's ``Pane`` (``creeping_drop.py``): what the pane is made of, the drop's diameter as
    a ball, the pane's tilt, 90° being upright, and how many small drops rest on a square centimetre."""

    surface: Literal["glass", "acrylic", "teflon"] = "glass"
    drop_mm: float = Field(ge=0.5, le=5, default=2.0)
    tilt_deg: float = Field(ge=10, le=90, default=90.0)
    per_cm2: float = Field(ge=0, le=8, default=4.0)


# ── the jacket does not warm ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/downjacket.ts``).


class DownjacketIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``down_insulation.py``): the air, °C, how thick the filling is when
    dry, cm, and whether it is wet."""

    air_c: float = Field(ge=-30, le=30, default=20.0)
    thickness_cm: float = Field(ge=0, le=6, default=3.0)
    filling: Literal["dry", "wet"] = "dry"


# ── two metres in a cell ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dnathread.ts``).


class DnathreadIn(_In):
    """The page's start, bounded as the engine's ``Thread`` (``dna_length.py``): the pairs of letters in a nucleus, thousand
    millions, how wide it is, µm, and the share of the thread pulled out."""

    letters_bn: float = Field(ge=0.01, le=400, default=6.32)
    nucleus_um: float = Field(ge=1, le=40, default=6.0)
    pulled: float = Field(ge=0, le=1, default=0.0)


# ── the speedometer on a bicycle ───────────────────────────────────────────
# No route: the page asks the port (``simulate/bikecomputer.ts``).


class BikecomputerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bicycle_computer.py``): the even speed, km/h, the wheel's
    circumference and the one entered, mm, whether the clicks are timed or counted, and for how long, s."""

    speed_kmh: float = Field(ge=3, le=40, default=20.0)
    wheel_mm: float = Field(ge=1400, le=2400, default=2105.0)
    set_mm: float = Field(ge=1400, le=2400, default=2105.0)
    method: Literal["time", "count"] = "time"
    gate_s: Literal[1, 2, 5] = 1


# ── the peg and the shallow line ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/tentpeg.ts``).


class TentpegIn(_In):
    """The page's start, bounded as the engine's ``Pitch`` (``tent_guy.py``): the wind's push on this line, N, the line's slope and
    the peg's lean, degrees, and which peg in which ground."""

    wind_n: float = Field(ge=0, le=300, default=40.0)
    line_deg: float = Field(ge=15, le=70, default=45.0)
    lean_deg: float = Field(ge=-20, le=70, default=0.0)
    peg: Literal["loam_long", "loam_short", "sand_long", "sand_short"] = "loam_long"


# ── braking without a skid ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stutterbrake.ts``).


class StutterbrakeIn(_In):
    """The page's start, bounded as the engine's ``Drive`` (``abs_brake.py``): the speed as the pedal goes down, the angle the
    driver steers, how far ahead the obstacle stands and the road."""

    speed_kmh: float = Field(ge=20, le=130, default=70.0)
    steer_deg: float = Field(ge=0, le=10, default=5.0)
    ahead_m: float = Field(ge=5, le=150, default=22.0)
    road: Literal["dry", "wet", "gravel"] = "wet"


# ── plastics sorted in a tub ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/plasticsort.ts``).


class PlasticsortIn(_In):
    """The page's start, bounded as the engine's ``Tub`` (``density_sorting.py``): alcohol or salt in the water, its share of the bath
    and the talc in the polypropylene, % by mass."""

    additive: Literal["alcohol", "salt"] = "salt"
    share_pct: float = Field(ge=0, le=60, default=0.0)
    talc_pct: float = Field(ge=0, le=40, default=0.0)


# ── the can on its edge ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/canedge.ts``).


class CanedgeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``can_on_edge.py``): the can, what is printed on it in ml, the water
    in it, ml, and what it weighs empty, g."""

    can: Literal["330", "355", "500"] = "330"
    water_ml: float = Field(ge=0, le=500, default=330.0)
    shell_g: float = Field(ge=10, le=60, default=14.0)


# ── leaning out of the bend ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/leanoff.ts``).


class LeanoffIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lean_angle.py``): the speed, km/h, the bend's radius, m, the
    rider's way to the inside, cm, the tyre's width, cm, and the height of the common centre of mass, m."""

    speed_kmh: float = Field(ge=0, le=200, default=90.0)
    radius_m: float = Field(ge=10, le=200, default=70.0)
    shift_cm: float = Field(ge=-10, le=30, default=15.0)
    tyre_cm: float = Field(ge=0, le=31, default=16.0)
    height_m: float = Field(ge=0.5, le=0.8, default=0.6)


# ── the slope after the rain ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/landslide.ts``).


class LandslideIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``slope_stability.py``): the slope, the soil's depth upright, m, its
    angle of friction, what roots add, kPa, its density over water's, and the rain, mm a day."""

    slope_deg: float = Field(ge=10, le=45, default=30.0)
    soil_m: float = Field(ge=0.3, le=3, default=1.0)
    friction_deg: float = Field(ge=10, le=45, default=38.0)
    cohesion_kpa: float = Field(ge=0, le=10, default=0.0)
    density: float = Field(ge=1.5, le=2.3, default=1.8)
    rain_mm: float = Field(ge=0, le=200, default=50.0)


# ── the lift lifts itself ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/liftweight.ts``).


class LiftweightIn(_In):
    """The page's start, bounded as the engine's ``Ride`` (``elevator_counterweight.py``): the people in the car and the
    counterweight, kg, and which way."""

    load_kg: float = Field(ge=0, le=800, default=0.0)
    weight_kg: float = Field(ge=0, le=1800, default=1360.0)
    way: Literal["up", "down"] = "up"


# ── the elephants' bass ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/elephantcall.ts``).


class ElephantcallIn(_In):
    """The page's start, bounded as the engine's ``Call`` (``infrasound_elephant.py``): how much warmer the air is 100 m up than at
    the ground, K, the level the listener needs, dB, and the call's pitch, Hz."""

    warmer_k: float = Field(ge=-3, le=5, default=-1.0)
    needs_db: float = Field(ge=45, le=65, default=47.0)
    pitch_hz: float = Field(ge=10, le=500, default=15.0)


# ── the ring with two gaps ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/squid.ts``).


class SquidIn(_In):
    """The page's start, bounded as the engine's ``Ring`` (``squid_ring.py``): the field through the superconducting ring, the
    area that collects it, and the current sent through."""

    field_nt: float = Field(ge=0, le=5, default=0.3)
    area_mm2: float = Field(ge=0.1, le=4, default=1.0)
    bias_ua: float = Field(ge=1, le=40, default=15.0)


# ── solids that fill space ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spacefill.ts``).


class SpacefillIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``space_filling.py``): the kit of solids, how many pieces stand round
    the edge, how far they are pulled apart, in edges, and whether a ring or a block is built."""

    kit: Literal[
        "tetrahedron", "cube", "octahedron", "dodecahedron", "icosahedron", "rhombic", "truncated", "mixed"
    ] = "tetrahedron"
    count: int = Field(ge=1, le=5, default=5)
    pull: float = Field(ge=0, le=0.6, default=0.0)
    build: Literal["ring", "block"] = "ring"


# ── blue stars are the hot ones ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/starcolour.ts``).


class StarcolourIn(_In):
    """The page's start, bounded as the engine's ``Star`` (``star_colour.py``): the star's surface temperature, K, and its radius in the
    Sun's."""

    temperature_k: float = Field(ge=2500, le=30000, default=3779.0)
    radius_sun: float = Field(ge=0.005, le=1000, default=640.0)


# ── a star writes what it is made of ─────────────────────────────────────────
# No route: the page asks the port (``simulate/starspectrum.ts``).


class StarspectrumIn(_In):
    """The page's start, bounded as the engine's ``Star`` (``star_spectrum.py``): the star's surface temperature, K, and the pressure
    of the loose electrons in its outer layer, Pa."""

    temperature_k: float = Field(ge=3000, le=40000, default=5772.0)
    electron_pa: float = Field(ge=0.1, le=100, default=20.0)


# ── what is this game worth? ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stpetersburg.ts``).


class StpetersburgIn(_In):
    """The page's start, bounded as the engine is (``st_petersburg.py``): the seed of the tosses, the games played and the stake
    of a game; the bank's money and one's own wealth, francs."""

    seed: int = Field(ge=0, le=4_294_967_295, default=1713)
    games: int = Field(ge=1, le=1_048_576, default=1)
    stake: int = Field(ge=1, le=100, default=20)
    bank: float = Field(ge=10, le=1e14, default=1_000_000)
    wealth: float = Field(ge=10, le=1e9, default=1_000)


# ── the rail without a gap ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/longrail.ts``).


class LongrailIn(_In):
    """The page's start, bounded as the engine's ``Track`` (``rail_expansion.py``): the rail's temperature and the one it was laid
    at, °C, the ballast's hold across and along, kN a metre, which rail, and how far the track is pushed aside, cm."""

    rail_c: float = Field(ge=-20, le=70, default=60.0)
    neutral_c: float = Field(ge=10, le=40, default=25.0)
    across_kn_m: float = Field(ge=4, le=15, default=12.0)
    along_kn_m: float = Field(ge=4, le=18, default=10.0)
    rail: Literal["s49", "uic54", "uic60", "re132"] = "uic60"
    push_cm: float = Field(ge=1, le=40, default=15.0)


# ── the boat driven by soap ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/soapboat.ts``).


class SoapboatIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``soap_boat.py``): what drives the boat and by how much it lowers the
    water's surface tension at the stern, the boat's length, width and depth in the water, and how far it is across the dish."""

    fuel: Literal["soap", "camphor"] = "soap"
    drop_mn_m: float = Field(ge=0, le=47, default=36.0)
    length_cm: float = Field(ge=3, le=12, default=6.0)
    width_cm: float = Field(ge=1, le=5, default=3.0)
    draft_mm: float = Field(ge=0.2, le=3, default=0.5)
    dish_cm: float = Field(ge=30, le=70, default=40.0)


# ── the wave in the stadium ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stadiumwave.ts``).


class StadiumwaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``excitable_wave.py``): how many stand up to start the wave, the share
    of the neighbours that carries one along, how one-sided the attention is, the reaction time and the rest after a rise."""

    group: int = Field(ge=1, le=80, default=30)
    threshold_pct: float = Field(ge=10, le=45, default=23.0)
    side_pct: float = Field(ge=-100, le=100, default=90.0)
    reaction_s: float = Field(ge=0.1, le=0.6, default=0.2)
    rest_s: float = Field(ge=0, le=30, default=2.0)


# ── the wave comes back upside down ──────────────────────────────────────────
# No route: the page asks the port (``simulate/ropewave.ts``).


class RopewaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rope_reflection.py``): what the rope ends at, the pull on it, its
    mass a metre and the second rope's, and how long the hand's flick takes."""

    end: Literal["wall", "ring", "rope"] = "wall"
    tension_n: float = Field(ge=5, le=20, default=10.0)
    rope_g_m: float = Field(ge=50, le=200, default=100.0)
    second_g_m: float = Field(ge=5, le=5000, default=400.0)
    flick_s: float = Field(ge=0.1, le=0.2, default=0.15)


# ── the chimney with the spiral ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/chimneyspiral.ts``).


class ChimneyspiralIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``vortex_lock_in.py``): the wind, the share of the height that wears the
    spiral, the steel's logarithmic decrement and the chimney's height."""

    wind_m_s: float = Field(ge=1, le=4.5, default=3.4)
    spiral_pct: float = Field(ge=0, le=50, default=0.0)
    decrement: float = Field(ge=0.012, le=0.1, default=0.02)
    height_m: float = Field(ge=16, le=25, default=18.0)


# ── the shadow with a halo ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glory.ts``).


class GloryIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``glory_brocken.py``): away from the Sun or towards it, the droplets' average
    radius and how unequal they are, how far the cloud lies below the aeroplane, and the seat, from nose to tail."""

    side: Literal["glory", "corona"] = "glory"
    radius_um: float = Field(ge=4, le=20, default=10.0)
    spread_pct: float = Field(ge=0, le=20, default=5.0)
    cloud_m: float = Field(ge=100, le=2000, default=800.0)
    seat_pct: float = Field(ge=0, le=100, default=40.0)


# ── Saturn's rings ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/saturnrings.ts``).


class SaturnringsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``saturn_rings.py``): pieces or one disc, the marked piece's distance from
    Saturn's middle, how steeply one looks down on the ring, how thick it is and how wide the model."""

    kind: Literal["pieces", "disc"] = "pieces"
    radius_km: float = Field(ge=75_000, le=136_500, default=110_000.0)
    look_deg: float = Field(ge=0, le=90, default=27.0)
    thick_m: float = Field(ge=5, le=30, default=10.0)
    model_km: float = Field(ge=0.1, le=3, default=1.0)


# ── the ring round the Sun ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/halo.ts``).


class HaloIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ice_halo.py``): how the crystals fall, the angle at which the light meets
    the first face of the crystal in hand, the height of the Sun and the wavelength followed."""

    kind: Literal["tumbling", "flat"] = "tumbling"
    incidence_deg: float = Field(ge=0, le=89, default=60.0)
    sun_deg: float = Field(ge=0, le=70, default=30.0)
    nm: float = Field(ge=400, le=700, default=580.0)


# ── the rainbow on the disc ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cdrainbow.ts``).


class CdrainbowIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cd_grating.py``): the disc, the lamp's and the eye's direction from the
    upright, positive on the right, the light tube's length and the place looked at, from the disc's middle."""

    disc: Literal["cd", "dvd", "bluray"] = "cd"
    lamp_deg: float = Field(ge=-80, le=80, default=30.0)
    eye_deg: float = Field(ge=-80, le=80, default=0.0)
    tube_cm: float = Field(ge=2, le=120, default=60.0)
    place_mm: float = Field(ge=-58, le=58, default=40.0)


# ── writing that shows when warmed ───────────────────────────────────────────
# No route: the page asks the port (``simulate/invisibleink.ts``).


class InvisibleinkIn(_In):
    """The page's start, bounded as the engine's ``Sheet`` (``lemon_ink.py``): how warm the sheet is kept, °C, how many times faster
    than bare paper the ink browns, and for how long, s."""

    temperature_c: float = Field(ge=90, le=230, default=180.0)
    head_start: float = Field(ge=1, le=1000, default=100.0)
    seconds: float = Field(ge=0, le=100_000_000, default=1.0)


# ── the third tone ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/thirdtone.ts``).


class ThirdtoneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``difference_tone.py``): the two flutes' tones, Hz, how loud each is, dB
    above the threshold of hearing, and the line the sound goes through."""

    first_hz: float = Field(ge=400, le=1040, default=880.0)
    second_hz: float = Field(ge=400, le=2080, default=1100.0)
    level_db: float = Field(ge=40, le=100, default=80.0)
    bend: Literal["straight", "one_side", "both_sides"] = "one_side"


# ── throwing to get about in space ────────────────────────────────────────────
# No route: the page asks the port (``simulate/spacethrow.ts``).


class SpacethrowIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``space_throw.py``): the astronaut in her suit and one tool, kg, how
    many tools, the throw and the drift away from the ship, m/s, the distance, m, and which way she throws."""

    astronaut_kg: float = Field(ge=80, le=300, default=225.0)
    tool_kg: float = Field(ge=0.5, le=20, default=4.0)
    tools: int = Field(ge=1, le=10, default=3)
    throw_m_s: float = Field(ge=1, le=10, default=5.0)
    drift_m_s: float = Field(ge=0, le=0.8, default=0.1)
    gap_m: float = Field(ge=5, le=200, default=10.0)
    way: Literal["away", "towards"] = "away"


# ── the wind pushes the water sideways ───────────────────────────────────────
# No route: the page asks the port (``simulate/upwelling.ts``).


class UpwellingIn(_In):
    """The page's start, bounded as the engine's ``Coast`` (``ekman_transport.py``): the wind along the coast, positive to the
    north, the latitude, positive in the north, and the warm layer's thickness."""

    wind_m_s: float = Field(ge=-12, le=12, default=6.5)
    latitude_deg: float = Field(ge=-60, le=60, default=-15.0)
    layer_m: float = Field(ge=20, le=100, default=50.0)


# ── glasses that darken by themselves ────────────────────────────────────────
# No route: the page asks the port (``simulate/photochrom.ts``).


class PhotochromIn(_In):
    """The page's start, bounded as the engine's ``Lens`` (``photochromic_lens.py``): the lens's temperature, °C, the ultraviolet as a
    share of the simulated sun's, how long that has lasted, s, and the share of open molecules it began with."""

    temperature_c: float = Field(ge=-20, le=50, default=21.0)
    uv: float = Field(ge=0, le=1, default=1.0)
    seconds: float = Field(ge=0, le=86_400, default=0.0)
    start: float = Field(ge=0, le=1, default=0.0)


# ── a disc among giants ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ebbinghaus.ts``).


class EbbinghausIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ebbinghaus_circles.py``): which circles stand round the disc, and how
    far from its edge to theirs, in widths of the disc."""

    ring: Literal["small", "large"] = "small"
    gap: float = Field(ge=0.25, le=4, default=0.25)


# ── the sensor that noticed nothing ─────────────────────────────────────────
# No route: the page asks the port (``simulate/bombtest.ts``).


class BombtestIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quantum_bomb.py``): what stands in the way, how many beam splitters
    the photon meets, and the photons lost from one to the next, percent."""

    way: Literal["sensor", "empty"] = "sensor"
    splitters: int = Field(ge=2, le=50, default=2)
    loss_pct: float = Field(ge=0, le=10, default=0.0)


# ── the golden ratio, measured ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/goldenratio.ts``).


class GoldenratioIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``golden_ratio.py``): what is measured, how many sticks and which draw
    of them, the ratio looked for, the tolerance in percent, and the two lengths shown."""

    thing: Literal["pentagram", "parthenon", "sticks"] = "pentagram"
    sticks: int = Field(ge=2, le=20, default=14)
    seed: int = Field(ge=0, le=9999, default=2)
    target: Literal["root2", "threehalves", "phi", "root3", "two"] = "phi"
    tolerance_pct: float = Field(ge=0.01, le=10, default=2.0)
    first: int = Field(ge=0, le=19, default=0)
    second: int = Field(ge=0, le=19, default=1)


# ── the ball that drops into the court ───────────────────────────────────────
# No route: the page asks the port (``simulate/topspin.ts``).


class TopspinIn(_In):
    """The page's start, bounded as the engine's ``Stroke`` (``topspin_drop.py``): how fast the ball leaves the racket, its turns a
    second (topspin plus, backspin minus), the angle above the horizontal, the height it is hit at and the court's surface."""

    speed_m_s: float = Field(ge=25, le=45, default=30.0)
    spin_rev_s: float = Field(ge=-20, le=50, default=40.0)
    angle_deg: float = Field(ge=-5, le=25, default=10.0)
    height_m: float = Field(ge=0.3, le=2, default=1.0)
    court: Literal["clay", "grass"] = "clay"


# ── round the wall on a motorbike ────────────────────────────────────────────
# No route: the page asks the port (``simulate/wallrider.ts``).


class WallriderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``wall_of_death.py``): the speed, km/h, the wall's diameter, m, the
    grip, and the distance of the common centre of mass from the wall, m."""

    speed_kmh: float = Field(ge=10, le=130, default=40.0)
    diameter_m: float = Field(ge=6, le=40, default=10.0)
    grip: float = Field(ge=0.3, le=1.2, default=0.7)
    height_m: float = Field(ge=0, le=0.9, default=0.6)


# ── a picture sent in pieces ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/packets.ts``).


class PacketsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``packet_routing.py``): the share of pieces lost by chance, percent,
    the most pieces under way at once, and the seed of the chance."""

    loss_percent: float = Field(ge=0, le=20, default=2.0)
    most: int = Field(ge=1, le=64, default=64)
    seed: int = Field(ge=0, le=999_999, default=4)


# ── the gears that know eclipses ───────────────────────────────────────────
# No route: the page asks the port (``simulate/antikythera.ts``).


class AntikytheraIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gear_train_calendar.py``): the whole years and the days cranked, the
    teeth of the last driver in the Moon's train, and the distance of the axles under the pin and slot, mm."""

    years: int = Field(ge=0, le=500, default=0)
    day: float = Field(ge=0, le=366, default=10.0)
    teeth: int = Field(ge=120, le=134, default=127)
    offset_mm: float = Field(ge=0, le=2, default=1.1)


# ── the chaos game ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chaosgame.ts``).


class ChaosgameIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``chaos_game.py``): the polygon's corners, the share of the way that is
    jumped, how the next corner is found, how many jumps are done, and the draws' seed."""

    sides: int = Field(ge=3, le=6, default=3)
    share: float = Field(ge=0.4, le=0.8, default=0.5)
    draw: Literal["free", "no_repeat", "in_turn"] = "free"
    points: int = Field(ge=0, le=10_000, default=0)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1)


# ── a day 40 minutes longer ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/marsday.ts``).


class MarsdayIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mars_time.py``): the sol of Curiosity's mission, when the team's shift begins
    on the rover's clock and how long it lasts, in Martian hours, and the office's clock ahead of UTC, h."""

    sol: int = Field(ge=1, le=80, default=26)
    shift_h: float = Field(ge=0, le=24, default=16.0)
    length_h: float = Field(ge=1, le=12, default=8.0)
    zone_h: float = Field(ge=-12, le=14, default=-7.0)


# ── two thirds for the cooling tower ─────────────────────────────────────────
# No route: the page asks the port (``simulate/coolingtower.ts``).


class CoolingtowerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``carnot_limit.py``): the heat, MW, the steam and the cooling water, °C,
    the share of Carnot's limit, where the rest goes, and the river, m³/s."""

    heat_mw: float = Field(ge=1, le=10_000, default=3000.0)
    hot_c: float = Field(ge=150, le=1500, default=280.0)
    cold_c: float = Field(ge=0, le=120, default=22.0)
    share: float = Field(ge=0.01, le=1, default=0.72)
    cooling: Literal["tower", "river"] = "tower"
    river_m3_s: float = Field(ge=10, le=10_000, default=565.0)


# ── how one counts atoms ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/countatoms.ts``).


class CountatomsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``avogadro_count.py``): the silicon ball's diameter, mm, by how much it,
    nm, and the crystal's box, fm, may be off, and the zoom in powers of ten."""

    diameter_mm: float = Field(ge=20, le=120, default=93.71081121)
    diameter_off_nm: float = Field(ge=0.1, le=100_000, default=10_000.0)
    spacing_off_fm: float = Field(ge=0.001, le=10_000, default=0.001)
    zoom: float = Field(ge=0, le=8.2, default=0.0)


# ── the bridge on slanting cables ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/cablestay.ts``).


class CablestayIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cable_stayed.py``): the road to a side and the pylon above it, m, cables
    to a side, how many of them hang already, and over how much of the pylon they are spread."""

    arm_m: float = Field(ge=10, le=1000, default=100.0)
    height_m: float = Field(ge=5, le=1000, default=45.0)
    cables: int = Field(ge=1, le=40, default=8)
    built: int = Field(ge=1, le=40, default=8)
    spread: float = Field(ge=0, le=1, default=0.0)


# ── the Sun that has already set ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/sunsetlate.ts``).


class SunsetlateIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``horizon_refraction.py``): the latitude, degrees, the day of the year
    and the air's temperature at the eye, °C."""

    latitude_deg: float = Field(ge=0, le=70, default=47.0)
    season: Literal["equinox", "summer", "winter"] = "equinox"
    air_c: float = Field(ge=-40, le=30, default=10.0)


# ── the smog that needs the Sun ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/smog.ts``).


class SmogIn(_In):
    """The page's start, bounded as the engine's ``Smog`` (``ozone_smog.py``): the solar time, h, the street's NOx and the oxidant that
    comes with the region's air, ppb, and the share of a clear sky's sunshine."""

    hour: float = Field(ge=0, le=24, default=12.0)
    nox_ppb: float = Field(ge=0, le=1000, default=80.0)
    ox_ppb: float = Field(ge=1, le=300, default=60.0)
    sun: float = Field(ge=0, le=1, default=1.0)


# ── the flea that draws a spring ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/fleajump.ts``).


class FleajumpIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flea_jump.py``): the take-off speed, the length of the push, the time
    to load the spring, the muscles' power and share of the body, the angle, the flea's mass, and whether there is air."""

    speed_m_s: float = Field(ge=0.5, le=2, default=1.3)
    push_mm: float = Field(ge=0.3, le=10, default=0.91)
    load_ms: float = Field(ge=10, le=500, default=100.0)
    muscle_w_kg: float = Field(ge=60, le=500, default=500.0)
    share: float = Field(ge=0.1, le=0.3, default=0.15)
    angle_deg: float = Field(ge=20, le=90, default=39.0)
    mass_mg: float = Field(ge=0.2, le=1.5, default=0.7)
    air: bool = True


# ── the dot that runs on ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/overshootdot.ts``).


class OvershootdotIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``representational_momentum.py``): how many picture widths away one sits,
    the dot's speed, percent of the width a second, how long it runs on, ms, and the scatter of the model's pointing, percent."""

    widths_away: float = Field(ge=0.8, le=6, default=2.5)
    speed_pct_s: float = Field(ge=3, le=130, default=50.0)
    run_on_ms: float = Field(ge=0, le=60, default=30.0)
    scatter_pct: float = Field(ge=0, le=3, default=1.0)


# ── the bird that stands still ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/hummingbird.ts``).


class HummingbirdIn(_In):
    """The page's start, bounded as the engine's ``Bird`` (``hover_flight.py``): the mass, g, the span and the wings' mean width,
    cm."""

    mass_g: float = Field(ge=2, le=25_000, default=5.03)
    span_cm: float = Field(ge=8, le=300, default=11.6)
    width_cm: float = Field(ge=0.6, le=45, default=1.62)


# ── the pole goes for a walk ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chandler.ts``).


class ChandlerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``chandler_wobble.py``): how far the Earth yields, in per cent of a liquid one,
    and the radii of the free wobble and of the yearly swing, m."""

    yielding_pct: float = Field(ge=0, le=50, default=30.0)
    chandler_m: float = Field(ge=0, le=8, default=5.2)
    yearly_m: float = Field(ge=0, le=4, default=2.3)


# ── the vocal folds ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vocalfolds.ts``).


class VocalfoldsIn(_In):
    """The page's start, bounded as the engine's ``Throat`` (``vocal_folds.py``): the breath's pressure, cm of water, the folds'
    tension against the usual, the gap at rest, mm, and whether the lower and the upper edge move on their own."""

    pressure_cm: float = Field(ge=1, le=16, default=8.0)
    tension: float = Field(ge=0.6, le=2.5, default=1.0)
    gap_mm: float = Field(ge=0.1, le=3, default=0.36)
    edges: Literal["free", "locked"] = "free"


# ── folded, and open in one pull ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/origami.ts``).


class OrigamiIn(_In):
    """The page's start, bounded as the engine's ``Fold`` (``miura_fold.py``): the pull, per cent, the creases' slant, degrees, the
    panels along and across, and the sheet's thickness, mm."""

    pull_pct: float = Field(ge=0, le=100, default=50.0)
    slant_deg: float = Field(ge=45, le=90, default=84.0)
    columns: int = Field(ge=2, le=15, default=7)
    strips: int = Field(ge=2, le=15, default=5)
    sheet_mm: float = Field(ge=0.01, le=1, default=0.1)


# ── hovering between up and down ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/submarine.ts``).


class SubmarineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``submarine_ballast.py``): what the hull loses a metre, how much denser the
    water is below the layer, how much too deep the boat starts, and the water in its tank by then."""

    squeeze_kg_m: float = Field(ge=0, le=110, default=38.7)
    layer_kg_m3: float = Field(ge=0, le=3, default=0.0)
    offset_m: float = Field(ge=-5, le=5, default=1.0)
    ballast_kg: float = Field(ge=-6000, le=6000, default=0.0)


# ── the stars that were too faint ────────────────────────────────────────────
# No route: the page asks the port (``simulate/expandingspace.ts``).


class ExpandingspaceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``supernova_expansion.py``): matter and dark energy, shares of the
    critical density, and which of the 31 measured points is looked at, from 0."""

    matter: float = Field(ge=0, le=1, default=1.0)
    dark: float = Field(ge=0, le=1, default=0.0)
    point: int = Field(ge=0, le=30, default=24)


# ── power from ebb and flood ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tidalpower.ts``).


class TidalpowerIn(_In):
    """The page's start, bounded as the engine's ``Plant`` (``tidal_barrage.py``): the tide's range, m, the wait after high water,
    h, the basin, km², the turbines."""

    range_m: float = Field(ge=2, le=14, default=8.0)
    wait_h: float = Field(ge=0, le=6, default=3.0)
    area_km2: float = Field(ge=5, le=40, default=13.6)
    turbines: int = Field(ge=6, le=48, default=24)


# ── does hot water freeze before cold? ───────────────────────────────────────
# No route: the page asks the port (``simulate/mpemba.ts``).


class MpembaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mpemba_effect.py``): the two waters and the freezer, °C, what the
    beaker's wall lets through, W/(m²·K), a lid, how far the water can supercool, K, and the draw."""

    hot_c: float = Field(ge=40, le=99, default=90.0)
    cold_c: float = Field(ge=1, le=39, default=35.0)
    air_c: float = Field(ge=-30, le=-5, default=-18.0)
    wall_w_m2k: float = Field(ge=0, le=10, default=0.0)
    lid: bool = False
    below_k: float = Field(ge=0, le=15, default=12.0)
    seed: int = Field(ge=0, le=9999, default=1)


# ── the hollow ball from a 3D printer ────────────────────────────────────────
# No route: the page asks the port (``simulate/layerprint.ts``).


class LayerprintIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``layer_printing.py``): how the ball is printed, its diameter and wall, the
    layers' height and the thread's width, in mm, whether supports are printed, and the share of the layers that is, in percent."""

    way: Literal["whole", "domes", "bowls"] = "whole"
    diameter_mm: float = Field(ge=20, le=100, default=40.0)
    wall_mm: float = Field(ge=1, le=5, default=2.0)
    layer_mm: float = Field(ge=0.05, le=0.3, default=0.2)
    width_mm: float = Field(ge=0.4, le=0.8, default=0.45)
    support: Literal["on", "off"] = "on"
    done_pct: float = Field(ge=0, le=100, default=0.0)


# ── colder, and yet bigger ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fourdegrees.ts``).


class FourdegreesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``water_anomaly.py``): what the flask is made of, how warm its water is,
    °C, and the share of it that is ice."""

    vessel: Literal["quartz", "lab", "glass"] = "lab"
    temp_c: float = Field(ge=0, le=12, default=12.0)
    frozen: float = Field(ge=0, le=1, default=0.0)


# ── oil calms the waves ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oilwave.ts``).


class OilwaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``oil_on_waves.py``): the length of the short waves, and how strongly the
    film pulls itself together when it is stretched (0: no oil)."""

    wave_cm: float = Field(ge=2, le=60, default=10.0)
    film_mn_m: float = Field(ge=0, le=50, default=30.0)


# ── the computer that plays by dice ──────────────────────────────────────────
# No route: the page asks the port (``simulate/randomplayer.ts``).


class RandomplayerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``monte_carlo_tree.py``): the game so far as the string of its columns, the
    reader's side, how the games by lot are shared out, how many a move costs, and the lots' seed."""

    moves: str = Field(pattern=r"^[1-7]{0,42}$", default="")
    you: Literal["first", "second"] = "first"
    way: Literal["even", "tree"] = "tree"
    games: int = Field(ge=10, le=10_000, default=1000)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=1)


# ── how long an aerial has to be ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/antenna.ts``).


class AntennaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dipole_antenna.py``): the radio's frequency, the rod's whole length
    (0.04 to 1.5 wavelengths, 15 m at 30 MHz at most) and whether a coil sits in its middle."""

    frequency_mhz: float = Field(ge=30, le=3000, default=100.0)
    length_m: float = Field(ge=0.0039, le=15, default=0.15)
    coil: bool = False


# ── a roof cooler than the air ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/coolroof.ts``).


class CoolroofIn(_In):
    """The page's start, bounded as the engine's ``Roof`` (``white_paint_cooling.py``): the shares of the sunlight it reflects and of
    a black body's heat it radiates, the noon sun, W/m², the air, °C, its humidity, %, the wind, m/s, and a film over it or not."""

    reflects: float = Field(ge=0, le=1, default=0.981)
    emits: float = Field(ge=0.05, le=1, default=0.95)
    noon_w_m2: float = Field(ge=0, le=1200, default=1000.0)
    air_c: float = Field(ge=20, le=45, default=30.0)
    humidity_pct: float = Field(ge=20, le=100, default=40.0)
    wind_m_s: float = Field(ge=0, le=8, default=1.0)
    film: bool = False


# ── heavier than on Earth ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/centrifuge.ts``).


class CentrifugeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lab_centrifuge.py``): the rotor's turns a minute, the tube's middle
    from the axle, the red cells' share of the blood and how many of them sink as one clump."""

    rpm: float = Field(ge=0, le=4500, default=3000.0)
    radius_cm: float = Field(ge=10, le=20, default=14.0)
    haematocrit_pct: float = Field(ge=36, le=55, default=45.0)
    cells: float = Field(ge=1, le=20, default=15.0)


# ── plucked in the middle ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pluckpoint.ts``).


class PluckpointIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``touched_string.py``): where the string is plucked and where the
    finger touches it, shares of its length from the bridge."""

    pluck_at: float = Field(ge=0.05, le=0.95, default=0.5)
    touch_at: float = Field(ge=0.05, le=0.95, default=0.5)


# ── the Earth as a snowball ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/snowball.ts``).


class SnowballIn(_In):
    """The page's start, bounded as the engine's ``World`` (``ice_albedo.py``): the Sun in percent of today's, and the heat a stronger
    greenhouse holds back beyond today's. The ice starts where it rests under them."""

    sun_pct: float = Field(ge=85, le=135, default=100.0)
    gas_w_m2: float = Field(ge=-15, le=70, default=0.0)


# ── when a gas will light ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gaslimits.ts``).


class GaslimitsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flammability_limits.py``): the gas, its share of the room's air in
    percent by volume, and the room, m³."""

    gas: Literal["methane", "propane", "butane", "hydrogen"] = "methane"
    share_pct: float = Field(ge=0.1, le=90, default=20.0)
    room_m3: float = Field(ge=10, le=200, default=40.0)


# ── the track bends ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/curvedtrack.ts``).


class CurvedtrackIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``magnetic_track.py``): the particle, its charge, whether it comes from
    below, its momentum in MeV/c, the field, and the lead plate, naught for none."""

    particle: Literal["electron", "muon", "proton"] = "electron"
    charge: Literal[-1, 1] = 1
    from_below: bool = True
    momentum_mev: float = Field(ge=35, le=500, default=63.0)
    field_t: float = Field(ge=0.3, le=2.4, default=1.5)
    plate_mm: float = Field(ge=0, le=20, default=6.0)


# ── the slide drawn by hand ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fastestslide.ts``).


class FastestslideIn(_In):
    """The page's start, bounded as the engine's ``Slide`` (``drawn_slide.py``): how far along the finish lies and the five
    corners' depths below the start, m. The engine holds a corner to the depth its run allows."""

    run_m: float = Field(ge=1, le=6, default=3.0)
    depths_m: tuple[float, float, float, float, float] = (0.05, 0.2, 0.4, 0.6, 0.8)


# ── the dots that vanish ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vanishingdots.ts``).


class VanishingdotsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``motion_blind.py``): how the pattern turns, the dots' brightness step, one
    dot or three, the picture's width on the reader's screen, cm, and how wide a dot is drawn, degrees."""

    pattern: Literal["fast", "slow", "static", "none"] = "fast"
    step: int = Field(ge=1, le=7, default=7)
    dots: Literal[1, 3] = 3
    wide_cm: float = Field(ge=4, le=40, default=15.0)
    dot_deg: float = Field(ge=0.3, le=1.2, default=0.6)


# ── the hailstone and the dent ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/hailstone.ts``).


class HailstoneIn(_In):
    """The page's start, bounded as the engine's ``Hail`` (``hail_impact.py``): the reader's stone and the one beside it, cm across,
    and the drag coefficient of both."""

    stone_cm: float = Field(ge=1, le=8, default=6.0)
    other_cm: float = Field(ge=1, le=8, default=3.0)
    drag: float = Field(ge=0.4, le=2, default=0.5)


# ── the Sun on the scales ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/weighsun.ts``).


class WeighsunIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``weigh_sun.py``), which bounds each system on its own: whom to weigh, how
    far off its companion is and how long a lap takes, in that system's units, and the trial weight."""

    system: Literal["sun", "earth", "jupiter", "double", "hole"] = "sun"
    distance: float = Field(gt=0, le=2100, default=149.598)
    lap: float = Field(gt=0, le=740, default=365.256)
    trial: float = Field(gt=0, le=3e8, default=100_000.0)


# ── the runner on the water ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/waterstrider.ts``).


class WaterstriderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``surface_walker.py``): which water strider, how many times nature's size,
    how many more of its kind it carries, the water's surface tension and the angle at which it touches the legs."""

    animal: Literal["paludum", "tigrina", "gigas"] = "paludum"
    times: float = Field(ge=0.5, le=5, default=1.0)
    riders: int = Field(ge=0, le=20, default=0)
    tension_mn_m: float = Field(ge=20, le=75, default=72.8)
    contact_deg: float = Field(ge=0, le=180, default=168.0)


# ── the detour over hydrogen ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hydrogenstore.ts``).


class HydrogenstoreIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hydrogen_storage.py``): the shares that electrolyser, fuel cell and
    electronics keep, kWh to squeeze a kilogram, the hours the store lasts, its fillings a year, the electricity's price, ct."""

    electrolyser: float = Field(ge=0.5, le=0.9, default=0.725)
    squeeze_kwh_kg: float = Field(ge=0, le=14, default=5.0)
    cell: float = Field(ge=0.3, le=0.7, default=0.507)
    electronics: float = Field(ge=0.9, le=1, default=0.96)
    hours: float = Field(ge=1, le=1000, default=10.0)
    fills: float = Field(ge=1, le=365, default=365.0)
    price_ct: float = Field(ge=0, le=20, default=3.0)


# ── how many children until a girl? ──────────────────────────────────────────
# No route: the page asks the port (``simulate/firstgirl.ts``).


class FirstgirlIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stopping_rule.py``): the seed of the draws, the families, when they
    stop, the most children of a family and a girl's chance, per cent."""

    seed: int = Field(ge=0, le=4_294_967_295, default=29)
    families: int = Field(ge=1, le=100_000, default=14)
    rule: Literal["girl", "ahead", "both", "two"] = "girl"
    most: int = Field(ge=2, le=20, default=12)
    girl_pct: float = Field(ge=30, le=70, default=50.0)


# ── the wall against the slope ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/retainingwall.ts``).


class RetainingwallIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``retaining_wall.py``): the wall's height and the width of its foot, m,
    the soil's angle of friction and its density without the rain's water, t/m³, and the friction at the foot."""

    height_m: float = Field(ge=1, le=4, default=2.0)
    foot_m: float = Field(ge=0.4, le=3, default=1.0)
    friction_deg: float = Field(ge=25, le=40, default=30.0)
    density: float = Field(ge=1.5, le=2.1, default=1.8)
    grip: float = Field(ge=0.3, le=0.7, default=0.55)


# ── honey that coils itself up ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/honeycoil.ts``).


class HoneycoilIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``liquid_rope.py``): the liquid's kinematic viscosity, cm²/s, how much
    flows, mL/s, how wide the opening is, mm, and how far the thread falls, cm."""

    viscosity_cm2_s: float = Field(ge=5, le=2000, default=350.0)
    flow_ml_s: float = Field(ge=0.002, le=2, default=0.08)
    opening_mm: float = Field(ge=0.5, le=50, default=8.0)
    height_cm: float = Field(ge=0.3, le=30, default=12.0)


# ── a finger made of points ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fingerprint.ts``).


class FingerprintIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ridge_matching.py``): how many points must agree, the share of them
    that is read, and the draw of the fingers."""

    needed: int = Field(ge=4, le=30, default=12)
    read: float = Field(ge=0.3, le=1, default=0.8)
    seed: int = Field(ge=0, le=4_294_967_295, default=2)


# ── the rope that pins itself down ───────────────────────────────────────────
# No route: the page asks the port (``simulate/knothold.ts``).


class KnotholdIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hitch_friction.py``): a hitch or only turns, the friction of rope on
    post, the rope's and the post's diameters, the load, and the hand at the free end."""

    way: Literal["hitch", "turns"] = "hitch"
    friction: float = Field(ge=0.05, le=0.5, default=0.25)
    rope_mm: float = Field(ge=2, le=20, default=10.0)
    post_mm: float = Field(ge=40, le=1000, default=100.0)
    load_n: float = Field(ge=100, le=5000, default=1000.0)
    hand_n: float = Field(ge=0, le=100, default=0.0)


# ── the trap that counts to two ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/flytrap.ts``).


class FlytrapIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flytrap_count.py``): the seconds between the clock's touches, and the open
    leaf's bulge, 1/m."""

    gap_s: float = Field(ge=2, le=60, default=10.0)
    bulge_per_m: float = Field(ge=5, le=15, default=10.0)


# ── the telescope looks into the past ────────────────────────────────────────
# No route: the page asks the port (``simulate/lookback.ts``).


class LookbackIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``lookback_time.py``): which of the fifteen things one looks at, near to
    far, and how much of its light's time has passed, percent."""

    target: int = Field(ge=0, le=14, default=8)
    way_pct: float = Field(ge=0, le=100, default=100.0)


# ── bread dough rises ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/dough.ts``).


class DoughIn(_In):
    """The page's start, bounded as the engine's ``Dough`` (``gluten_dough.py``): how strongly the dough stiffens as it is stretched, by
    how much a wall's thinnest spot is thinner, %, and the fresh yeast, g."""

    stiffening: float = Field(ge=0, le=2.4, default=1.6)
    thinner_pct: float = Field(ge=0.5, le=10, default=1.0)
    yeast_g: float = Field(ge=2.5, le=20, default=15.0)


# ── cabbage turns sour ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sauerkraut.ts``).


class SauerkrautIn(_In):
    """The page's start, bounded as the engine's ``Crock`` (``lactic_ferment.py``): how warm it stands, °C, the salt, %, the lactic
    bacteria at the start as a power of ten in a millilitre, and whether there are any."""

    temp_c: float = Field(ge=8, le=28, default=18.0)
    salt_pct: float = Field(ge=0, le=5, default=2.0)
    start_log: float = Field(ge=4, le=6, default=5.0)
    lactic: bool = True


# ── egg white turns to snow ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eggwhite.ts``).


class EggwhiteIn(_In):
    """The page's start, bounded as the engine's ``Bowl`` (``egg_foam.py``): how long the whisk has run, s, and the drops of yolk in it."""

    whisk_s: float = Field(ge=0, le=1065, default=1065.0)
    yolk_drops: float = Field(ge=0, le=4, default=0.0)


# ── how a kidney cleans the blood ────────────────────────────────────────────
# No route: the page asks the port (``simulate/kidney.ts``).


class KidneyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``kidney_filter.py``): what the kidneys filter, mL/min, the dialyses a week and
    their length, h, the urea made in a day, g, and the body's water, L."""

    gfr_ml_min: float = Field(ge=0, le=150, default=125.0)
    sessions: int = Field(ge=0, le=7, default=0)
    hours: float = Field(ge=2, le=8, default=4.0)
    made_g: float = Field(ge=10, le=40, default=25.0)
    water_l: float = Field(ge=25, le=55, default=42.0)


# ── sugar after a meal ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/sugarcurve.ts``).


class SugarcurveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``insulin_loop.py``): the glucose eaten, g, after how long half of it has left
    the stomach, min, the fasting glucose, mmol/L, and how strongly the pancreas answers, 1 as published."""

    sugar_g: float = Field(ge=10, le=100, default=75.0)
    half_min: float = Field(ge=40, le=180, default=56.0)
    fasting_mmol_l: float = Field(ge=4, le=5.5, default=5.0)
    answer: float = Field(ge=0, le=2, default=1.0)


# ── the stem that finds its way up ───────────────────────────────────────────
# No route: the page asks the port (``simulate/upwardstem.ts``).


class UpwardstemIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gravitropism.py``): the angle the pot is laid at, degrees, the length that
    can bend, cm, the straightening, 1/h, whether the pot is put on the turning disc, and after how many hours."""

    tilt_deg: float = Field(ge=5, le=175, default=90.0)
    length_cm: float = Field(ge=2, le=10, default=5.0)
    straighten_h: float = Field(ge=0, le=2, default=0.3)
    pot: Literal["still", "disc"] = "still"
    disc_h: float = Field(ge=0, le=12, multiple_of=0.5, default=2.0)


# ── the door that shuts gently ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/doorcloser.ts``).


class DoorcloserIn(_In):
    """The page's start, bounded as the engine's ``Door`` (``critical_damping.py``): in a frame or swinging through, the door's mass,
    kg, the spring, N·m a radian, and the oil, N·m·s a radian."""

    kind: Literal["frame", "swing"] = "frame"
    mass_kg: float = Field(ge=20, le=120, default=60.0)
    spring_nm: float = Field(ge=5, le=40, default=12.0)
    oil_nms: float = Field(ge=0, le=100, default=6.0)


# ── the island with an endless shore ─────────────────────────────────────────
# No route: the page asks the port (``simulate/kochisland.ts``).


class KochislandIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``koch_snowflake.py``): how often bumps were set on, how steeply a bump
    rises, degrees, and how often the lens has enlarged the tip."""

    steps: int = Field(ge=0, le=80, default=0)
    bend_deg: float = Field(ge=0, le=75, default=60.0)
    zoom: int = Field(ge=0, le=20, default=1)


# ── two songs in one line ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/splittune.ts``).


class SplittuneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``interleaved_songs.py``): the second song, how far it is moved up,
    semitones, and the time from tone to tone, ms."""

    song: Literal["twinkle", "lamb", "joy"] = "twinkle"
    shift_st: float = Field(ge=0, le=18, default=0.0)
    gap_ms: float = Field(ge=80, le=200, default=125.0)


# ── one ball in, a much faster one out ───────────────────────────────────────
# No route: the page asks the port (``simulate/gaussgun.ts``).


class GaussgunIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gauss_rifle.py``): the steel balls in front of the middle one and behind
    it, how fast the ball is sent off, and what lies in the middle."""

    front: int = Field(ge=0, le=8, default=0)
    behind: int = Field(ge=1, le=9, default=3)
    push_m_s: float = Field(ge=0.05, le=1, default=0.1)
    middle: Literal["magnet", "steel"] = "magnet"


# ── the spy hole in the door ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/doorviewer.ts``).


class DoorviewerIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``door_viewer.py``): the viewer or the bare hole, the eye's side of the door
    and its distance from the glass, and where the visitor stands."""

    build: Literal["wide", "slim", "hole"] = "wide"
    side: Literal["inside", "outside"] = "inside"
    eye_mm: float = Field(ge=10, le=100, default=15.0)
    aside_m: float = Field(ge=0, le=3, default=1.2)
    away_m: float = Field(ge=0.3, le=2, default=0.6)


# ── a kite on its line ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/kitefly.ts``).


class KiteflyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``kite_equilibrium.py``): the wind, how steeply the kite stands to it, the
    kite's mass, and how fast the hand reels."""

    wind_m_s: float = Field(ge=1, le=12, default=5.0)
    tilt_deg: float = Field(ge=5, le=20, default=15.0)
    mass_kg: float = Field(ge=0.05, le=0.5, default=0.15)
    reel_m_s: float = Field(ge=0.5, le=2, default=2.0)


# ── two cars head on ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/headon.ts``).


class HeadonIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``head_on_crash.py``): the masses and speeds of the reader's car and of what
    comes the other way, and the speed of the same car against a wall."""

    own_kg: float = Field(ge=800, le=3000, default=1400.0)
    other_kg: float = Field(ge=800, le=12000, default=1400.0)
    own_kmh: float = Field(ge=10, le=100, default=50.0)
    other_kmh: float = Field(ge=0, le=100, default=50.0)
    wall_kmh: float = Field(ge=1, le=200, default=100.0)


# ── the combination lock ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/numberlock.ts``).


class NumberlockIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``combination_lock.py``): the wheels, the positions on each, whether the
    lock answers for all at once or for each, the seconds a try takes, and the seed its number is drawn from."""

    wheels: int = Field(ge=2, le=6, default=4)
    positions: int = Field(ge=4, le=100, default=10)
    way: Literal["whole", "wheels"] = "whole"
    try_s: float = Field(ge=0.5, le=30, default=2.0)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=249)


# ── the ground that never thaws ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/permafrost.ts``).


class PermafrostIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``thaw_depth.py``): the soil, the air's mean over the year and how far
    summer and winter lie from it, and the share of the winter's cold that the snow lets through."""

    soil: Literal["peat", "silt", "gravel"] = "silt"
    mean_c: float = Field(ge=-15, le=5, default=-6.0)
    swing_c: float = Field(ge=5, le=25, default=16.0)
    through: float = Field(ge=0.05, le=1, default=0.5)


# ── twice as heavy, six decibels quieter ─────────────────────────────────────
# No route: the page asks the port (``simulate/heavywall.ts``).


class HeavywallIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mass_law.py``): a square metre of the wall, kg, its leaves, the gap
    between them and the slit at the foot, mm, and the tone, Hz."""

    mass_kg_m2: float = Field(ge=5, le=1000, default=230.0)
    leaves: int = Field(ge=1, le=2, default=1)
    gap_mm: float = Field(ge=5, le=300, default=100.0)
    slit_mm: float = Field(ge=0, le=10, default=0.0)
    tone_hz: float = Field(ge=50, le=5000, default=500.0)


# ── the balloon on the wall ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/clingballoon.ts``).


class ClingballoonIn(_In):
    """The page's start, bounded as the engine's ``Balloon`` (``static_cling.py``): the charge on a square metre, µC, the rubbed spot's
    radius, cm, the rubber's mass, g, the friction coefficient, the charge's half-life and the time since rubbing, min, the wall."""

    density_uc: float = Field(ge=1, le=25, default=20.0)
    spot_cm: float = Field(ge=3, le=8, default=7.0)
    mass_g: float = Field(ge=1.5, le=8, default=2.0)
    friction: float = Field(ge=0.1, le=1, default=0.6)
    half_life_min: float = Field(ge=2, le=120, default=30.0)
    time_min: float = Field(ge=0, le=240, default=0.0)
    wall: Literal["metal", "concrete", "plastic", "paper"] = "concrete"


# ── weighing by swinging ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/weighinorbit.ts``).


class WeighinorbitIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``inertial_scale.py``): the person and what of it is loose, kg, how
    often a second the loose part would swing by itself, how many swings are timed, and where."""

    person_kg: float = Field(ge=30, le=110, default=75.0)
    loose_kg: float = Field(ge=0, le=20, default=0.0)
    loose_hz: float = Field(ge=1.5, le=6, default=2.0)
    swings: int = Field(ge=1, le=7, default=3)
    where: Literal["orbit", "moon", "earth"] = "orbit"


# ── from to-and-fro to forwards ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/rectifier.ts``).


class RectifierIn(_In):
    """The page's start, bounded as the engine's ``Supply`` (``diode_bridge.py``): how many diodes, whether the capacitor is in, its
    capacitance, µF, the load, ohm, the source's frequency, Hz, and the voltage one diode keeps, V."""

    diodes: Literal[0, 1, 4] = 4
    smoothed: bool = True
    capacitor_uf: float = Field(ge=0.1, le=10_000, default=2200.0)
    load_ohm: float = Field(ge=5, le=500, default=20.0)
    hertz: float = Field(ge=50, le=100_000, default=50.0)
    drop_v: float = Field(ge=0, le=1, default=0.7)


# ── the winter on a low flame ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hibernate.ts``).


class HibernateIn(_In):
    """The page's start, bounded as the engine's ``Den`` (``hibernation.py``): the burrow, °C, the days in torpor, the hours awake, the
    fat, g, and whether the marmot hibernates."""

    burrow_c: float = Field(ge=0, le=15, default=5.0)
    torpor_d: float = Field(ge=3, le=30, default=11.0)
    awake_h: float = Field(ge=1, le=120, default=27.8)
    fat_g: float = Field(ge=300, le=2000, default=1551.0)
    hibernates: bool = True


# ── the ship that sails with cylinders ───────────────────────────────────────
# No route: the page asks the port (``simulate/flettner.ts``).


class FlettnerIn(_In):
    """The page's start, bounded as the engine's ``Trip`` (``flettner_rotor.py``): the wind and how many degrees off the bow it comes
    from, and the rotors' turns a minute, minus the wrong way round."""

    wind_m_s: float = Field(ge=2, le=12, default=6.0)
    wind_deg: float = Field(ge=0, le=180, default=90.0)
    turns_min: float = Field(ge=-150, le=150, default=120.0)


# ── a poll of a thousand, and the country's size ─────────────────────────────
# No route: the page asks the port (``simulate/polling.ts``).


class PollingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``poll_margin.py``): the true share of yes, the country's people, how many are
    asked, how much more readily those answer who say no, and the dice."""

    share: float = Field(ge=0.3, le=0.7, default=0.55)
    people: int = Field(ge=1000, le=1_000_000_000, default=8_000_000)
    asked: int = Field(ge=100, le=2_500_000, default=1000)
    eager: float = Field(ge=1, le=2.5, default=1.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=4)


# ── the arm that reckons backwards ───────────────────────────────────────────
# No route: the page asks the port (``simulate/robotarm.ts``).


class RobotarmIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``robot_kinematics.py``): the two links, cm, the cup's place seen from the
    shoulder, cm, who sets the joints, on which side the elbow lies, and the visitor's own two angles, degrees."""

    upper_cm: float = Field(ge=20, le=45, default=40.0)
    fore_cm: float = Field(ge=20, le=45, default=30.0)
    x_cm: float = Field(ge=-90, le=90, default=30.0)
    y_cm: float = Field(ge=-90, le=90, default=40.0)
    who: Literal["you", "arm"] = "you"
    side: Literal["left", "right"] = "left"
    shoulder_deg: float = Field(ge=-180, le=180, default=0.0)
    elbow_deg: float = Field(ge=-180, le=180, default=30.0)


# ── the hundred-year flood ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hundredflood.ts``).


class HundredfloodIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``return_period.py``): the flood the houses are safe up to and the years
    looked at, the river's drift in m³/s a year, the years measured, and the dice."""

    period: int = Field(ge=10, le=1000, default=100)
    years: int = Field(ge=1, le=100, default=30)
    drift: float = Field(ge=0, le=10, default=0.0)
    measured: int = Field(ge=10, le=150, default=21)
    seed: int = Field(ge=0, le=4_294_967_295, default=3)


# ── a league of schools that is all luck ─────────────────────────────────────
# No route: the page asks the port (``simulate/smallvillages.ts``).


class SmallvillagesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``small_samples.py``): every pupil's chance to pass, the spread of the
    schools' real differences, the smallest school's pupils, and the dice."""

    chance: float = Field(ge=0.1, le=0.9, default=0.6)
    differ: float = Field(ge=0, le=0.1, default=0.0)
    smallest: int = Field(ge=10, le=1000, default=20)
    seed: int = Field(ge=0, le=4_294_967_295, default=3)


# ── the long jump's angle ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/longjump.ts``).


class LongjumpIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``long_jump_angle.py``): which of the three men, the take-off angle, and his
    speeds in percent of the measured ones."""

    athlete: Literal["first", "second", "third"] = "first"
    angle_deg: float = Field(ge=5, le=50, default=45.0)
    pace: float = Field(ge=90, le=110, default=100.0)


# ── striking and pressing a nail ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/hammernail.ts``).


class HammernailIn(_In):
    """The page's start, bounded as the engine's ``Swing`` (``hammer_nail.py``): the hand's push, N, the way over which it pushes the
    hammer, m, and the hammer's mass, kg."""

    push_n: float = Field(ge=10, le=100, default=25.0)
    path_m: float = Field(ge=0.1, le=1, default=0.5)
    hammer_kg: float = Field(ge=0.1, le=2, default=0.5)


# ── falling from the tenth floor ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/mousefall.ts``).


class MousefallIn(_In):
    """The page's start, bounded as the engine's ``Drop`` (``terminal_fall.py``): how deep it goes down, m, the visitor's own body, kg,
    and how much area it turns to the air against the skydiver's shape."""

    height_m: float = Field(ge=3, le=1000, default=30.0)
    mass_kg: float = Field(ge=0.002, le=1000, default=4.0)
    spread: float = Field(ge=0.3, le=3, default=1.0)


# ── the discus against the wind ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/discusthrow.ts``).


class DiscusthrowIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``discus_flight.py``): the wind, minus from behind, the speed, the
    direction above the level and how far the disc's front stands up."""

    wind_m_s: float = Field(ge=-10, le=10, default=5.0)
    speed_m_s: float = Field(ge=18, le=28, default=25.0)
    release_deg: float = Field(ge=15, le=60, default=35.0)
    tilt_deg: float = Field(ge=0, le=60, default=25.0)


# ── the spray can growing cold ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/spraycan.ts``).


class SpraycanIn(_In):
    """The page's start, bounded as the engine's ``Can`` (``spray_cooling.py``): the propellant, whether vapour or liquid leaves, the
    filling, g, the valve's flow at 20 °C, g/s, and the room, °C."""

    gas: Literal["butane", "isobutane", "r134a"] = "isobutane"
    tap: Literal["vapour", "liquid"] = "vapour"
    fill_g: float = Field(ge=30, le=250, default=100.0)
    flow_g_s: float = Field(ge=0.2, le=1.5, default=1.0)
    room_c: float = Field(ge=5, le=30, default=20.0)


# ── how the vaccinated protect the rest ───────────────────────────────────────
# No route: the page asks the port (``simulate/herdimmunity.ts``).


class HerdimmunityIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``herd_immunity.py``): how contagious, the vaccinated share, the share of the
    unprotected who live together, and whether people meet mostly their neighbours or anyone alike."""

    r0: float = Field(ge=1.1, le=18, default=15.0)
    vaccinated: float = Field(ge=0, le=0.99, default=0.8)
    clustered: float = Field(ge=0, le=1, default=0.0)
    meet: Literal["neighbours", "anyone"] = "neighbours"


# ── why friends have more friends ────────────────────────────────────────────
# No route: the page asks the port (``simulate/friendsfriends.ts``).


class FriendsfriendsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``friendship_paradox.py``): which net of friends, and for the town drawn at
    random how unevenly friendships fall, how many there are, and the dice."""

    net: Literal["eight", "star", "six", "town"] = "eight"
    uneven: float = Field(ge=0, le=1, default=0.8)
    links: int = Field(ge=40, le=160, default=80)
    seed: int = Field(ge=0, le=4_294_967_295, default=1)


# ── corners minus edges plus faces ───────────────────────────────────────────
# No route: the page asks the port (``simulate/eulersolid.ts``).


class EulersolidIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``euler_polyhedron.py``): the solid, how many of its corners are cut off
    and on how many of its faces a roof stands."""

    solid: Literal["tetrahedron", "cube", "octahedron", "dodecahedron", "icosahedron", "ring"] = "cube"
    cuts: int = Field(ge=0, le=20, default=1)
    roofs: int = Field(ge=0, le=20, default=0)


# ── nine numbers draw the outlines ───────────────────────────────────────────
# No route: the page asks the port (``simulate/edgedetect.ts``).


class EdgedetectIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``convolution_filter.py``): the picture, the noise on it, the nine weights
    and the divisor, and the pixel looked at."""

    picture: Literal["house", "disc", "sharp", "soft"] = "house"
    noise: float = Field(ge=0, le=40, default=0.0)
    weights: list[Annotated[int, Field(ge=-9, le=9)]] = Field(
        min_length=9, max_length=9, default=[-1, 0, 1, -2, 0, 2, -1, 0, 1]
    )
    divisor: int = Field(ge=1, le=16, default=4)
    x: int = Field(ge=0, le=47, default=10)
    y: int = Field(ge=0, le=35, default=22)


# ── rolling, not sliding ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ballbearing.ts``).


class BallbearingIn(_In):
    """The page's start, bounded as the engine's ``Bearing`` (``ball_bearing.py``): which ring turns, the balls' diameter and number,
    the wheel's mass and its turns a minute."""

    driven: Literal["inner", "outer"] = "inner"
    ball_mm: float = Field(ge=3, le=12, default=7.94)
    balls: int = Field(ge=5, le=16, default=9)
    mass_kg: float = Field(ge=50, le=200, default=100.0)
    turns_min: float = Field(ge=30, le=600, default=300.0)


# ── the planet in its star's glare ──────────────────────────────────────────
# No route: the page asks the port (``simulate/hiddenplanet.ts``).


class HiddenplanetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``direct_imaging.py``): the planet, how far off its star is, the
    telescope's diameter, the wavelength, whether a disc covers the star, and the light wave's error."""

    planet: Literal["earth", "jupiter", "young"] = "jupiter"
    distance_ly: float = Field(ge=10, le=150, default=33.0)
    telescope_m: float = Field(ge=1, le=40, default=6.0)
    wave_um: float = Field(ge=0.4, le=20, default=0.5)
    disc: Literal["off", "on"] = "off"
    rough_nm: float = Field(ge=0.005, le=20, default=5.0)


# ── water that climbs by itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/papertowel.ts``).


class PapertowelIn(_In):
    """The page's start, bounded as the engine's ``Race`` (``capillary_rise.py``): the glass tube's inner width, mm, the contact angle,
    degrees, what each side of the wet paper gives off, g a square metre and hour, and the time, min."""

    width_mm: float = Field(ge=0.03, le=0.9, default=0.1)
    angle_deg: float = Field(ge=0, le=90, default=0.0)
    drying_g: float = Field(ge=0, le=200, default=50.0)
    time_min: float = Field(ge=0, le=120, default=10.0)


# ── the fence that sings back ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/picketfence.ts``).


class PicketfenceIn(_In):
    """The page's start, bounded as the engine's ``Fence`` (``picket_echo.py``): from picket to picket, m, how many pickets, the
    clapper's distance from the fence's line and how far along it the first picket stands, m."""

    spacing_m: float = Field(ge=0.03, le=1, default=0.15)
    pickets: int = Field(ge=2, le=1200, default=100)
    distance_m: float = Field(ge=0, le=100, default=3.0)
    beside_m: float = Field(ge=0, le=100, default=0.0)


# ── king minus man plus woman ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/wordvectors.ts``).

Vectorword = Literal["king", "queen", "prince", "princess", "man", "woman", "boy", "girl", "pawn"]


class WordvectorsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``word_vectors.py``): the question a − b + c, the king's lines from chess, and
    the rule by which the answer is sought."""

    a: Vectorword = "king"
    b: Vectorword = "man"
    c: Vectorword = "woman"
    chess: int = Field(ge=0, le=12, default=0)
    rule: Literal["usual", "open", "alone"] = "usual"


# ── the words of a list, place by place ─────────────────────────────────────
# No route: the page asks the port (``simulate/wordlist.ts``).


class WordlistIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``serial_position.py``): how many words, how long each one stands, how long
    one counts backwards before recall, seconds, and the place of the word looked at."""

    words: int = Field(ge=10, le=40, default=15)
    pace_s: float = Field(ge=1, le=2.5, default=2.0)
    pause_s: float = Field(ge=0, le=30, default=0.0)
    place: int = Field(ge=1, le=40, default=8)


# ── a pellet against a heap of coal ─────────────────────────────────────────
# No route: the page asks the port (``simulate/uraniumpellet.ts``).


class UraniumpelletIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``uranium_pellet.py``): the fuel pellet, mm, the heat a tonne of its uranium
    gives before it is taken out, GWd, and the coal's heat, MJ/kg."""

    diameter_mm: float = Field(ge=7.4, le=9.8, default=8.2)
    length_mm: float = Field(ge=8, le=14, default=10.5)
    burnup_gwd_t: float = Field(ge=0, le=80, default=45.0)
    coal_mj_kg: float = Field(ge=15, le=33, default=29.3)


# ── the mug that changes colour ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/magicmug.ts``).


class MagicmugIn(_In):
    """The page's start, bounded as the engine's ``Mug`` (``thermochromic.py``): the coating, whether the mug was cold or hot before,
    the drink and the room, °C."""

    coating: Literal["mixture", "capsules", "pen"] = "mixture"
    before: Literal["cold", "hot"] = "cold"
    drink_c: float = Field(ge=5, le=95, default=90.0)
    room_c: float = Field(ge=0, le=35, default=20.0)


# ── why copper conducts and glass does not ───────────────────────────────────
# No route: the page asks the port (``simulate/bandgap.ts``).


class BandgapIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``band_gap.py``): the row's atoms, their spacing, nm, and outer electrons
    each; a real solid's gap, eV, its temperature, °C, and the light on it, nm."""

    atoms: int = Field(ge=1, le=24, default=8)
    spacing_nm: float = Field(ge=0.2, le=0.8, default=0.3)
    electrons: int = Field(ge=1, le=2, default=1)
    gap_ev: float = Field(ge=0.5, le=10, default=9.0)
    warmth_c: float = Field(ge=-50, le=400, default=27.0)
    light_nm: float = Field(ge=120, le=2000, default=550.0)


# ── the chain of blocks ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/blockchain.ts``).


class BlockchainIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hash_chain.py``): the zero bits a fingerprint must begin with, the forged
    entry (0: none), the forger's share of the computing power, and the blocks the others have found meanwhile."""

    bits: int = Field(ge=0, le=12, default=8)
    altered: int = Field(ge=0, le=5, default=0)
    share: float = Field(ge=0.01, le=0.6, default=0.1)
    behind: int = Field(ge=0, le=30, default=6)


# ── the column that stays up ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ashcloud.ts``).


class AshcloudIn(_In):
    """The page's start, bounded as the engine's ``Vent`` (``eruption_column.py``): ash and steam, kg a second, how fast they come out,
    m/s, how much of them is steam, per cent, and how hot they are, °C."""

    rate_kg_s: float = Field(ge=1e4, le=1e9, default=2e8)
    speed_m_s: float = Field(ge=50, le=400, default=350.0)
    gas_pct: float = Field(ge=1, le=6, default=4.0)
    heat_c: float = Field(ge=700, le=1200, default=850.0)


# ── two books that will not part ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/phonebooks.ts``).


class PhonebooksIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``interleaved_books.py``): the sheets in each book, the gap from a spine to where the
    books overlap, mm, how thick a sheet is, mm, the friction of paper on paper, and whether every other sheet has been taken out."""

    sheets: int = Field(ge=10, le=400, multiple_of=2, default=100)
    gap_mm: float = Field(ge=10, le=200, default=50.0)
    thickness_mm: float = Field(ge=0.04, le=0.15, default=0.1)
    friction: float = Field(ge=0.2, le=1.5, default=0.73)
    books: Literal["whole", "thinned"] = "whole"


# ── one drawer too many ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/drawers.ts``).


class DrawersIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``chest_tipping.py``): the drawers pulled out and how far, m, the clothes in
    each, kg, the chest's depth, m, its cabinet, kg, and the child at an open drawer, kg, keeping still or climbing."""

    open: int = Field(ge=0, le=5, default=2)
    reach_m: float = Field(ge=0.1, le=0.35, default=0.3)
    clothes_kg: float = Field(ge=0, le=12, default=6.0)
    depth_m: float = Field(ge=0.35, le=0.6, default=0.4)
    body_kg: float = Field(ge=10, le=60, default=20.0)
    child_kg: float = Field(ge=0, le=30, default=0.0)
    child: Literal["still", "climbs"] = "still"


# ── three degrees warmer every hundred metres ────────────────────────────────
# No route: the page asks the port (``simulate/warmrock.ts``).


class WarmrockIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``geothermal_gradient.py``): the tunnel's depth under the summit and the summit's
    height over the valley, m, km from valley to valley, the heat from below, mW/m², what the rock conducts, W/(m·K), and the place, 0 to 1."""

    depth_m: float = Field(ge=100, le=3500, default=2450.0)
    relief_m: float = Field(ge=0, le=2000, default=1600.0)
    width_km: float = Field(ge=10, le=40, default=20.0)
    flow_mw_m2: float = Field(ge=40, le=120, default=60.0)
    conducts_w_mk: float = Field(ge=2, le=4, default=3.0)
    place: float = Field(ge=0, le=1, default=0.5)


# ── the city that stays warm at night ───────────────────────────────────────
# No route: the page asks the port (``simulate/warmcity.ts``).


class WarmcityIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``urban_heat.py``): the houses' height in street widths, the stone's heat
    penetration, J/(m²·K·√s), the share of its sunlight that evaporates water in the town, the wind, m/s, and the noon sun, W/m²."""

    walls: float = Field(ge=0, le=3, default=1.0)
    stone: float = Field(ge=600, le=3000, default=2000.0)
    green: float = Field(ge=0, le=0.6, default=0.0)
    wind_m_s: float = Field(ge=0, le=8, default=1.0)
    sun_w_m2: float = Field(ge=400, le=1000, default=850.0)


# ── stand on the right, walk on the left? ──────────────────────────────────
# No route: the page asks the port (``simulate/escalator.ts``).


class EscalatorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``escalator_flow.py``): the crowd, the share that walks, how it queues, the height,
    m, the escalator's and a walker's speed on it, m/s, and the steps a standing person takes up."""

    people: int = Field(ge=10, le=1000, default=300)
    share: float = Field(ge=0, le=1, default=0.4)
    queue: Literal["mixed", "sorted"] = "mixed"
    rise_m: float = Field(ge=10, le=30, default=24.0)
    belt_m_s: float = Field(ge=0.5, le=0.75, default=0.75)
    walk_m_s: float = Field(ge=0.3, le=0.8, default=0.5)
    stand_steps: float = Field(ge=1.5, le=3, default=2.0)


# ── the banked curve ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bankedcurve.ts``).


class BankedcurveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``banked_curve.py``): the speed, km/h, the bend's radius, m, the
    road's tilt, degrees, and the tyres' grip."""

    speed_kmh: float = Field(ge=0, le=250, default=60.0)
    radius_m: float = Field(ge=15, le=2000, default=100.0)
    bank_deg: float = Field(ge=0, le=45, default=15.0)
    grip: float = Field(ge=0.01, le=0.9, default=0.1)


# ── hydrogen's whisper ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hydrogenline.ts``).


class HydrogenlineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hyperfine_21cm.py``): the telescope's direction, degrees from the galaxy's
    centre, the speed looked at, km/s, above naught away from us, and the galaxy's rotation, km/s."""

    longitude: float = Field(ge=0, le=360, default=50.0)
    speed: float = Field(ge=-220, le=220, default=-32.0)
    rotation: float = Field(ge=0, le=300, default=236.0)


# ── up the Eiffel Tower on chocolate ─────────────────────────────────────────
# No route: the page asks the port (``simulate/stairclimb.ts``).


class StairclimbIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stair_climb.py``): how far up, the climber's mass, kg, steps a minute, a
    step's height, cm, and the share of their energy that the muscles make work of."""

    goal: Literal["storey", "stairwell", "eiffel", "everest"] = "eiffel"
    person_kg: float = Field(ge=40, le=120, default=70.0)
    pace_min: float = Field(ge=20, le=210, default=60.0)
    step_cm: float = Field(ge=15, le=20, default=16.6)
    efficiency: float = Field(ge=0.18, le=0.26, default=0.25)


# ── the treasure in the sand ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/metaldetector.ts``).


class MetaldetectorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``metal_detector.py``): what lies in the sand, how deep and how far beside the
    coil's middle, m, the coil's diameter, m, and the shortest fall let through, µs."""

    find: Literal["silver", "franc", "pull", "gold", "foil"] = "silver"
    depth_m: float = Field(ge=0.05, le=0.5, default=0.15)
    side_m: float = Field(ge=-0.5, le=0.5, default=0.0)
    coil_m: float = Field(ge=0.15, le=0.5, default=0.25)
    reject_us: float = Field(ge=0, le=80, default=0.0)


# ── the pop in the ear ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/earpop.ts``).


class EarpopIn(_In):
    """The page's start, bounded as the engine's ``Ride`` (``eardrum_pressure.py``): the valley and the climb, m, the minutes each way,
    the tube's opening pressure, hPa, and whether the passenger swallows every minute."""

    valley_m: float = Field(ge=0, le=3000, default=1350.0)
    rise_m: float = Field(ge=50, le=2500, default=1120.0)
    minutes: float = Field(ge=1, le=60, default=10.0)
    opening_hpa: float = Field(ge=12, le=60, default=26.0)
    swallow: Literal["never", "minute"] = "never"


# ── the ball of sparks ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fireworks.ts``).


class FireworksIn(_In):
    """The page's start, bounded as the engine's ``Burst`` (``firework_shell.py``): the shell's size, how fast its stars leave, by what
    share this differs from star to star, how fast the shell still flies sideways, and whether there is air."""

    shell: Literal["2.5", "4", "5", "6"] = "5"
    speed_m_s: float = Field(ge=10, le=150, default=97.0)
    scatter: float = Field(ge=0, le=0.5, default=0.0)
    drift_m_s: float = Field(ge=0, le=40, default=0.0)
    air: bool = True


# ── ball, cone and cylinder ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/archimedes.ts``).


class ArchimedesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ball_cone_cylinder.py``): side by side or on the lever, where the cut
    lies, and how long the ball is for its width."""

    way: Literal["slices", "lever"] = "slices"
    cut_pct: float = Field(ge=0, le=100, default=30.0)
    stretch_pct: float = Field(ge=40, le=200, default=100.0)


# ── the half moon's light ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/halfmoon.ts``).


class HalfmoonIn(_In):
    """The page's start, bounded as the engine's ``Night`` (``moon_brightness.py``): days from full moon, negative before it."""

    day: float = Field(ge=-12, le=12)


# ── far thunder ──────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/distantthunder.ts``).


class DistantthunderIn(_In):
    """The page's start, bounded as the engine's ``Way`` (``sound_absorption_air.py``): how far the flash is, m, the air's temperature,
    °C, and its relative humidity, %."""

    distance_m: float = Field(ge=100, le=20_000, default=5000.0)
    celsius: float = Field(ge=-10, le=35, default=20.0)
    humidity: float = Field(ge=10, le=100, default=70.0)


# ── the heat hidden in steam ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/steamburn.ts``).


class SteamburnIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``steam_heat.py``): a gram each or two jugs of milk, how far the gram cools,
    °C, the milk, g, its temperature before and after, °C, and the steam's share that is vapour, not droplets."""

    scene: Literal["gram", "milk"] = "gram"
    end_c: float = Field(ge=0, le=90, default=0.0)
    milk_g: float = Field(ge=100, le=400, default=200.0)
    start_c: float = Field(ge=2, le=20, default=5.0)
    goal_c: float = Field(ge=40, le=75, default=60.0)
    dry: float = Field(ge=0.7, le=1, default=1.0)


# ── charging without a plug ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wirelesscharge.ts``).


class WirelesschargeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``resonant_coupling.py``): how far the phone's coil is from the charger's and
    how far beside it, mm, both coils' quality, and whether the phone's capacitor is there."""

    gap_mm: float = Field(ge=3, le=40, default=4.0)
    offset_mm: float = Field(ge=0, le=100, default=0.0)
    quality: float = Field(ge=1, le=1000, default=100.0)
    tuned: bool = True


# ── the waves overtake their group ───────────────────────────────────────────
# No route: the page asks the port (``simulate/groupwave.ts``).


class GroupwaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``group_velocity.py``): how long a wave is and how many stand in the group."""

    wave_cm: float = Field(ge=0.2, le=1000, default=50.0)
    waves: int = Field(ge=4, le=8, default=5)


# ── every nucleus signs its name ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/gammaspec.ts``).


class GammaspecIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``gamma_spectrum.py``): the sample, the crystal, its blur in per cent at
    661.7 keV, how many pulses are counted and where the mark stands, keV."""

    sample: Literal["banana", "granite", "bolete", "smoke", "cobalt"] = "bolete"
    crystal: Literal["nai", "germanium"] = "nai"
    blur_pct: float = Field(ge=0.1, le=15, default=7.5)
    counts: int = Field(ge=0, le=20_000, default=20_000)
    mark_kev: float = Field(ge=20, le=2800, default=661.7)


# ── three knobs hold the speed ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/autopilot.ts``).


class AutopilotIn(_In):
    """The page's start, bounded as the engine's ``Cruise`` (``pid_control.py``): the cruise control's three gains, shares of full throttle
    a m/s, a metre and a m/s², the hill, degrees, the engine's lag, s, and whether the integral part is held back at full throttle."""

    p: float = Field(ge=0, le=1.5, default=0.2)
    i: float = Field(ge=0, le=0.5, default=0.0)
    d: float = Field(ge=0, le=2, default=0.0)
    slope_deg: float = Field(ge=1, le=6, default=4.0)
    lag_s: float = Field(ge=0.1, le=2, default=1.0)
    capped: bool = False


# ── the screw is a ramp ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/screwthread.ts``).


class ScrewthreadIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``screw_thread.py``): the metric thread's size, mm, how many threads wind side by
    side, the friction, the torque it is tightened with, N·m, whether the head rubs or rolls and whether the joint slides."""

    size: Literal[4, 6, 8, 12] = 6
    starts: int = Field(ge=1, le=8, default=1)
    friction: float = Field(ge=0, le=0.3, default=0.15)
    torque_nm: float = Field(ge=0.05, le=1, default=0.35)
    head: Literal["rubs", "rolls"] = "rubs"
    joint: Literal["still", "slides"] = "still"


# ── six cards know your number ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/binarycards.ts``).


class BinarycardsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``binary_magic.py``): how many cards, the number thought of, and the first
    number of the card told wrongly (0: none)."""

    cards: int = Field(ge=3, le=6, default=6)
    number: int = Field(ge=1, le=63, default=37)
    slip: int = Field(ge=0, le=32, default=0)


# ── the bicycle pump gets warm ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/bicyclepump.ts``).


class BicyclepumpIn(_In):
    """The page's start, bounded as the engine's ``Rig`` (``adiabatic_pump.py``): the tyre's overpressure and volume, the pump's bore
    and stroke, and whether a stroke is too quick to lose heat or slow enough to lose all of it."""

    bar: float = Field(ge=0.5, le=12, default=6.0)
    tyre_l: float = Field(ge=0.5, le=6, default=1.3)
    bore_mm: float = Field(ge=15, le=40, default=25.0)
    stroke_cm: float = Field(ge=10, le=60, default=30.0)
    manner: Literal["quick", "slow"] = "quick"


# ── a kilo of petrol, 23 kilos of battery ────────────────────────────────────
# No route: the page asks the port (``simulate/batterycar.ts``).


class BatterycarIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``energy_density.py``): car or plane, the range, the battery's Wh a kilogram,
    the shares that reach the wheels from battery and fuel, the car's speed, the plane's glide ratio."""

    vehicle: Literal["car", "plane"] = "car"
    range_km: float = Field(ge=50, le=2000, default=500.0)
    battery_wh_kg: float = Field(ge=50, le=1000, default=156.0)
    electric: float = Field(ge=0.5, le=0.95, default=0.825)
    engine: float = Field(ge=0.1, le=0.5, default=0.25)
    speed_km_h: float = Field(ge=30, le=180, default=90.0)
    glide: float = Field(ge=8, le=40, default=16.0)


# ── the butterfly's wing ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/butterflyeffect.ts``).


class ButterflyeffectIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lorenz_attractor.py``): the air, the digit after the point in which the two
    starts differ, the numbered weather, and the moment looked at, units of time."""

    air: Literal["calm", "wild"] = "wild"
    digit: int = Field(ge=1, le=12, default=3)
    weather: int = Field(ge=0, le=99, default=5)
    t: float = Field(ge=0, le=50, default=0.0)


# ── the first number pulls ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/firstnumber.ts``).


class FirstnumberIn(_In):
    """The page's start, bounded as the engine is (``anchoring.py``): the seed of the wheel and of the invented people, how many are
    in each group, the low and the high number they see, and the pull, per cent."""

    seed: int = Field(ge=0, le=4_294_967_295, default=1974)
    people: int = Field(ge=10, le=500, default=100)
    low: int = Field(ge=0, le=40, default=10)
    high: int = Field(ge=60, le=100, default=65)
    pull_pct: float = Field(ge=0, le=90, default=36.0)


# ── the leaf that washes itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/lotus.ts``).


class LotusIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lotus_leaf.py``): the skin, the drop's volume, the leaf's tilt, the angle
    of water on the smooth wax, the share of tops under the drop, the skin's roughness, and whether dirt lies on it."""

    surface: Literal["air", "wet", "smooth"] = "air"
    volume_ul: float = Field(ge=1, le=50, default=10.0)
    tilt_deg: float = Field(ge=0, le=90, default=15.0)
    wax_deg: float = Field(ge=75, le=115, default=105.0)
    share_pct: float = Field(ge=0.5, le=40, default=2.0)
    roughness: float = Field(ge=1, le=2, default=2.0)
    dirty: bool = True


# ── one circle for two ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/deathspiral.ts``).


class DeathspiralIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pair_spin.py``): the two masses, how far apart their centres of mass are and
    how far the common one is from the axis, m, the turning, rad/s, and the share of every distance left once they have pulled in."""

    he_kg: float = Field(ge=50, le=100, default=80.0)
    she_kg: float = Field(ge=40, le=80, default=50.0)
    apart_m: float = Field(ge=1.1, le=1.8, default=1.2)
    offset_m: float = Field(ge=0, le=0.8, default=0.4)
    turn_rad_s: float = Field(ge=1, le=5, default=3.8)
    closer: float = Field(ge=0.7, le=1, default=1.0)


# ── the Mandelbrot set ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/mandelbrot.ts``).


class MandelbrotIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mandelbrot_set.py``): the place ``c``, the middle of the map, its
    magnification in noughts, the rounds a place of the map is given, and how many rounds of the one place are drawn."""

    re: float = Field(ge=-2, le=1, default=-0.123)
    im: float = Field(ge=-1.2, le=1.2, default=0.745)
    at_re: float = Field(ge=-2, le=1, default=-0.5)
    at_im: float = Field(ge=-1.2, le=1.2, default=0)
    zeros: float = Field(ge=0, le=15, default=0)
    limit: int = Field(ge=10, le=1000, default=200)
    shown: int = Field(ge=0, le=200, default=40)


# ── which way up a block floats ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/turnedice.ts``).


class TurnediceIn(_In):
    """The page's start, bounded as the engine's ``Block`` (``floating_block.py``): how wide the end of the block is, m, and the share of it
    under water."""

    width_m: float = Field(ge=0.02, le=0.15, default=0.05)
    under: float = Field(ge=0.05, le=0.95, default=0.917)


# ── two things at once ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twotasks.ts``).


class TwotasksIn(_In):
    """The page's start, bounded as the engine's ``Pair`` (``task_switching.py``): how long after the first the second card comes, and how
    long seeing, deciding, changing the question and pressing take, ms."""

    delay_ms: float = Field(ge=0, le=1000, default=0)
    see_ms: float = Field(ge=50, le=400, default=200)
    decide_ms: float = Field(ge=100, le=800, default=300)
    switch_ms: float = Field(ge=0, le=400, default=80)
    press_ms: float = Field(ge=50, le=400, default=200)


# ── the mountain and the plumb line ──────────────────────────────────────────
# No route: the page asks the port (``simulate/plumbline.ts``).


class PlumblineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``plumb_line_mountain.py``): the mountain's shape, height, m, and slope, degrees,
    how far up the two lines hang, and the densities of the mountain and the Earth, kg/m³."""

    shape: Literal["cone", "pyramid", "dome"] = "cone"
    height_m: float = Field(ge=50, le=5000, default=587.0)
    slope_deg: float = Field(ge=10, le=60, default=31.2)
    share: float = Field(ge=0, le=1, default=0.317)
    rock_kg_m3: float = Field(ge=1000, le=6000, default=2500.0)
    earth_kg_m3: float = Field(ge=1000, le=12_000, default=2500.0)


# ── the jet breaks into drops ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tapbeads.ts``).


class TapbeadsIn(_In):
    """The page's start, bounded as the engine's ``Stream`` (``plateau_rayleigh.py``): the stream's thickness and speed at the tap, how far
    it falls, left alone or pushed, and the pushed ripple's length, in radii, and height."""

    diameter_m: float = Field(ge=0.001, le=0.0025, default=0.002)
    speed_m_s: float = Field(ge=0.4, le=2, default=0.5)
    height_m: float = Field(ge=0.05, le=1, default=0.3)
    mode: Literal["still", "push"] = "still"
    wave_radii: float = Field(ge=3, le=20, default=9.0)
    ripple_m: float = Field(ge=1e-9, le=1e-4, default=1e-6)


# ── a cable wrapped in itself ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cablereel.ts``).


class CablereelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cable_reel.py``): what the device draws, how many layers are still on the
    reel, the air."""

    watts: float = Field(ge=100, le=3600, default=2000.0)
    layers: int = Field(ge=0, le=6, default=6)
    room_c: float = Field(ge=0, le=40, default=30.0)


# ── milking atoms ────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/atommilk.ts``).


class AtommilkIn(_In):
    """The page's start, bounded as the engine's ``Cow`` (``isotope_generator.py``): milked by the clock every so many hours, 0 for
    never, and the hours since the week began."""

    every: float = Field(ge=0, le=72, default=24.0)
    hours: float = Field(ge=0, le=168, default=30.0)


# ── the spot of light that is a Sun ──────────────────────────────────────────
# No route: the page asks the port (``simulate/pinhole.ts``).


class PinholeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pinhole_camera.py``): the hole's shape and width, how far the screen is,
    and how much of the Sun's width the Moon covers."""

    shape: Literal["triangle", "square", "round"] = "triangle"
    hole_mm: float = Field(ge=0.1, le=30, default=10.0)
    distance_m: float = Field(ge=0.1, le=60, default=0.5)
    covered: float = Field(ge=0, le=0.95, default=0.0)


# ── three tiny bones in the ear ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/earbones.ts``).


class EarbonesIn(_In):
    """The page's start, bounded as the engine's ``Ear`` (``middle_ear.py``): the areas of eardrum and footplate, mm², the lever, what
    lies behind the oval window, and whether the bones are there."""

    drum_mm2: float = Field(ge=20, le=400, default=59.4)
    plate_mm2: float = Field(ge=1, le=10, default=3.2)
    lever: float = Field(ge=1, le=5, default=1.3)
    behind: Literal["inner", "water"] = "inner"
    bones: Literal["with", "without"] = "with"


# ── the vacuum cleaner without a bag ─────────────────────────────────────────
# No route: the page asks the port (``simulate/dustcyclone.ts``).


class DustcycloneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dust_cyclone.py``): a grain's size, µm, how many cyclones, how wide each,
    cm, the air through all of them, L/s, and the dust's density, kg/m³."""

    grain_um: float = Field(ge=0.5, le=100, default=3.0)
    cyclones: int = Field(ge=1, le=24, default=1)
    wide_cm: float = Field(ge=2, le=50, default=10.0)
    air_l_s: float = Field(ge=5, le=600, default=17.0)
    dust_kg_m3: float = Field(ge=500, le=3000, default=1500.0)


# ── bright on little power ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lumens.ts``).


class LumensIn(_In):
    """The page's start, bounded as the engine's ``Lamp`` (``luminous_efficacy.py``): the kind of lamp, how hot its wire is, K, the
    share of the power a diode turns into light, and the single colour's wavelength, nm."""

    kind: Literal["wire", "led", "line"] = "wire"
    temperature_k: float = Field(ge=1500, le=8000, default=2700.0)
    light_share: float = Field(ge=0.05, le=1, default=0.4)
    wavelength_nm: float = Field(ge=420, le=680, default=555.0)


# ── three coins against three ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/threeflips.ts``).


class ThreeflipsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``penney_game.py``): the seed of the tosses, the games played, the first
    player's row of three heads (H) or tails (T) and the second's."""

    seed: int = Field(ge=0, le=4_294_967_295, default=1969)
    games: int = Field(ge=1, le=100_000, default=1)
    first: str = Field(pattern="^[HT]{3}$", default="HHT")
    second: str = Field(pattern="^[HT]{3}$", default="THH")


# ── the long spanner ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/boltstretch.ts``).


class BoltstretchIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bolt_preload.py``): the bolt's size, mm, and property class, the friction, how
    hard the hand pulls, N, how long the spanner is, cm, and the load on the joint, kN."""

    size: Literal[6, 8, 10, 12] = 8
    grade: Literal["4.6", "8.8", "10.9"] = "8.8"
    friction: float = Field(ge=0.08, le=0.3, default=0.12)
    hand_n: float = Field(ge=10, le=400, default=150.0)
    spanner_cm: float = Field(ge=10, le=100, default=15.0)
    load_kn: float = Field(ge=0, le=30, default=10.0)


# ── the river that sorts its stones ─────────────────────────────────────────
# No route: the page asks the port (``simulate/riverstones.ts``).


class RiverstonesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``river_sorting.py``): the stone's width at the source, the share of its width
    it loses for each km once round, and the flood's depth."""

    stone_mm: float = Field(ge=0.01, le=1000, default=200.0)
    wear_per_km: float = Field(ge=0.0003, le=0.03, default=0.01)
    depth_m: float = Field(ge=0.5, le=5, default=2.0)


# ── what ruler and compass cannot do ────────────────────────────────────────
# No route: the page asks the port (``simulate/rulercompass.ts``).


class RulercompassIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``angle_trisection.py``): the way, the angle, how many halvings, where the
    ruler's first mark lies and where the paper's corner lands."""

    way: Literal["halve", "ruler", "paper"] = "halve"
    angle_deg: int = Field(ge=30, le=90, default=60)
    steps: int = Field(ge=1, le=8, default=2)
    mark_cm: float = Field(ge=5, le=15, default=13.0)
    corner_cm: float = Field(ge=5.19, le=19, default=12.0)


# ── glasses without a glare ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/noglare.ts``).


class NoglareIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``antireflection.py``): the layer's refractive index and thickness, the
    glass's index, and the wavelength the waves are drawn for."""

    layer_n: float = Field(ge=1.1, le=2.4, default=1.38)
    thickness_nm: float = Field(ge=0, le=400, default=0.0)
    glass_n: float = Field(ge=1.5, le=1.9, default=1.52)
    wave_nm: float = Field(ge=400, le=700, default=550.0)


# ── the shock from the door handle ───────────────────────────────────────────
# No route: the page asks the port (``simulate/doorhandle.ts``).


class DoorhandleIn(_In):
    """The page's start, bounded as the engine's ``Walk`` (``static_shock.py``): the steps, the charge each leaves, the resistance of
    soles and floor and the body's capacitance."""

    steps: int = Field(ge=1, le=20, default=15)
    step_uc: float = Field(ge=0.01, le=0.1, default=0.08)
    leak_gohm: float = Field(ge=0.1, le=1000, default=200.0)
    body_pf: float = Field(ge=100, le=300, default=100.0)


# ── the cart pulls back ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/horsecart.ts``).


class HorsecartIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``horse_and_cart.py``): how hard the hooves push, N, the ground, horse and
    cart, kg, and the share of its weight the cart's wheels hold it back with."""

    push_n: float = Field(ge=50, le=4000, default=1000.0)
    ground: Literal["firm", "ice", "smooth"] = "firm"
    horse_kg: float = Field(ge=50, le=1000, default=700.0)
    cart_kg: float = Field(ge=10, le=3000, default=1000.0)
    rolling: float = Field(ge=0, le=0.15, default=0.04)


# ── the door that creaks only slowly ─────────────────────────────────────────
# No route: the page asks the port (``simulate/creakingdoor.ts``).


class CreakingdoorIn(_In):
    """The page's start, bounded as the engine's ``Box`` (``stick_slip.py``): the belt's speed, m/s, the spring, N/m, the box, kg, and
    its friction at rest."""

    speed_m_s: float = Field(ge=0.02, le=0.5, default=0.05)
    spring_n_m: float = Field(ge=50, le=500, default=60.0)
    mass_kg: float = Field(ge=0.5, le=2, default=1.0)
    stick_mu: float = Field(ge=0.3, le=0.6, default=0.5)


# ── a fire warms one side ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bonfire.ts``).


class BonfireIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stove_radiation.py``): the fire's width, the way from its edge and the
    spot's height on the body, m, the air, °C, the wind, m/s, and whether a board stands between."""

    width_m: float = Field(ge=0.3, le=3, default=1.0)
    distance_m: float = Field(ge=1, le=20, default=5.0)
    height_m: float = Field(ge=0, le=1.7, default=1.5)
    air_c: float = Field(ge=-20, le=25, default=5.0)
    wind_m_s: float = Field(ge=0, le=5, default=0.0)
    board: bool = False


# ── the voice played faster ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/speedyvoice.ts``).


class SpeedyvoiceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pitch_time.py``): the way, the speed, the voice's pitch, a piece's length
    and how far it may be moved."""

    method: Literal["tape", "blind", "matched"] = "tape"
    speed: float = Field(ge=0.5, le=3, default=2.0)
    pitch_hz: float = Field(ge=80, le=250, default=120.0)
    piece_ms: float = Field(ge=10, le=80, default=25.0)
    tolerance_ms: float = Field(ge=0, le=10, default=5.0)


# ── the brown crust ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/crust.ts``).


class CrustIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bread_crust.py``): oven or boiling water, the oven, °C, the water in the dough,
    kg per kg of dry matter, and the minutes it is heated."""

    way: Literal["oven", "pot"] = "oven"
    oven_c: float = Field(ge=150, le=250, default=220.0)
    water: float = Field(ge=0.1, le=0.8, default=0.58)
    minutes: float = Field(ge=5, le=60, default=40.0)


# ── chance comes in clumps ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/poissonrain.ts``).


class PoissonrainIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``poisson_process.py``): the accidents in a year, by chance or spread out, and the
    draw."""

    accidents: int = Field(ge=5, le=156, default=52)
    way: Literal["chance", "spread"] = "chance"
    seed: int = Field(ge=0, le=4_294_967_295, default=1946)


# ── why bones show in an X-ray ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/xrayvision.ts``).


class XrayvisionIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``xray_contrast.py``): the energy of every ray, keV, the limb with the bone in
    it, cm, the rays sent to each pixel of the film, and the draw."""

    energy_kev: float = Field(ge=15, le=150, default=40.0)
    limb_cm: float = Field(ge=2, le=25, default=5.0)
    rays: int = Field(ge=10, le=100_000, default=300)
    seed: int = Field(ge=0, le=4_294_967_295, default=1895)


# ── the sheet one atom thick ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/graphene.ts``).


class GrapheneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``graphene_sheet.py``): the layers of graphene on one another."""

    layers: int = Field(ge=1, le=1000, default=1)


# ── the wedge that holds the lift ────────────────────────────────────────────
# No route: the page asks the port (``simulate/liftsafety.ts``).


class LiftsafetyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``safety_brake.py``): the governor's tripping speed, m/s, the wedge's angle, its
    friction on the rail, the spring's full force, kN, and the load, kg."""

    trip_m_s: float = Field(ge=0.9, le=3.2, default=1.42)
    angle_deg: float = Field(ge=3, le=20, default=7.0)
    mu: float = Field(ge=0.05, le=0.4, default=0.2)
    spring_kn: float = Field(ge=10, le=80, default=35.0)
    load_kg: float = Field(ge=0, le=800, default=800.0)


# ── the web that swallows an impact ──────────────────────────────────────────
# No route: the page asks the port (``simulate/spidersilk.ts``).


class SpidersilkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``orb_web.py``): the insect's mass, mg, and speed, m/s, the radial threads it
    strikes, their thickness, µm, and the share of the work the silk turns to heat, %."""

    mass_mg: float = Field(ge=5, le=750, default=91.0)
    speed_m_s: float = Field(ge=0.5, le=4, default=2.0)
    threads: int = Field(ge=1, le=4, default=1)
    diameter_um: float = Field(ge=1, le=6, default=3.93)
    loss_pct: float = Field(ge=5, le=70, default=50.0)


# ── the thrown baton ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/baton.ts``).


class BatonIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``thrown_baton.py``): the stick from end to end, m, its rod, ball and tip, kg, the
    balance point's speed at the release, m/s, the turns a second and the marked point, m from the ball's end."""

    length_m: float = Field(ge=0.3, le=1, default=0.7)
    rod_kg: float = Field(ge=0, le=0.3, default=0.1)
    ball_kg: float = Field(ge=0, le=0.3, default=0.12)
    tip_kg: float = Field(ge=0, le=0.3, default=0.03)
    up_m_s: float = Field(ge=1, le=8, default=5.0)
    along_m_s: float = Field(ge=0, le=4, default=1.5)
    turns_s: float = Field(ge=0, le=4, default=2.0)
    mark_m: float = Field(ge=0, le=1, default=0.35)


# ── Sweden still rising ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/risingland.ts``).


class RisinglandIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``postglacial_rebound.py``): the year from today, how fast the land rises today, mm a
    year, and the years after which 1/e of the dent is left."""

    years: float = Field(ge=-10500, le=10000, default=-10500.0)
    rate: float = Field(ge=0.1, le=10, default=8.0)
    decay: float = Field(ge=4000, le=5500, default=4550.0)


# ── the blocked motor gets hot ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/stallcurrent.ts``).


class StallcurrentIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``motor_back_emf.py``): the supply's voltage, the load's torque, mN·m, whether the
    shaft is held, and the time since the cold start, s."""

    volts: float = Field(ge=1, le=12, default=12.0)
    load_mnm: float = Field(ge=0, le=60, default=10.0)
    held: bool = False
    seconds: float = Field(ge=0, le=600, default=0.0)


# ── ninety degrees, and no burn ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/sauna.ts``).


class SaunaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sauna_air.py``): the sauna's temperature, °C, and humidity, %, the ladles poured at
    the fourth minute, the water in the tub, °C, and the time, s."""

    air_c: float = Field(ge=40, le=100, default=90.0)
    humidity_pct: float = Field(ge=2, le=30, default=10.0)
    ladles: int = Field(ge=0, le=3, default=0)
    water_c: float = Field(ge=36, le=70, default=60.0)
    seconds: float = Field(ge=0, le=540, default=0.0)


# ── the sea's salt ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seasalt.ts``).


class SeasaltIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ocean_salt.py``): what the sea begins with, whether its salt leaves again, how long
    the rivers have run, millions of years, and their salt as a multiple of today's."""

    start: Literal["fresh", "today"] = "fresh"
    loss: Literal["share", "none"] = "share"
    age_myr: float = Field(ge=0, le=500, default=0.0)
    rivers: float = Field(ge=0, le=2, default=1.0)


# ── the chemical garden ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chemgarden.ts``).


class ChemgardenIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``chemical_garden.py``): the liquid that flows into the stalk, mL/h, and the copper
    sulfate dissolved in it, mol/L."""

    flow_ml_h: float = Field(ge=2, le=15, default=7.0)
    copper_mol_l: float = Field(ge=0.01, le=0.3, default=0.05)


# ── the lamp in which wax rises and sinks ────────────────────────────────────
# No route: the page asks the port (``simulate/lavalamp.ts``).


class LavalampIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lava_lamp.py``): the water at the foot, °C, how much cooler it is at the top, K,
    and the heavy liquid's share of the wax's weight, %."""

    foot_c: float = Field(ge=48, le=68, default=56.0)
    drop_k: float = Field(ge=0, le=20, default=15.0)
    heavy_pct: float = Field(ge=43, le=47, default=45.4)


# ── the green copper roof ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/patina.ts``).


class PatinaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``copper_patina.py``): the place, the roof's age, years, the copper the rain takes,
    g/m² a year, and the green layer's thickness over the brown one's."""

    place: Literal["industry", "town", "country"] = "town"
    years: float = Field(ge=0, le=300, default=0.0)
    runoff: float = Field(ge=0, le=3, default=1.3)
    ratio: float = Field(ge=1.1, le=10.6, default=1.1)


# ── the egg without a shell ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/vinegaregg.ts``).


class VinegareggIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``eggshell_acid.py``): the vinegar over the egg, mL, its acid, g in 100 mL, the
    shell, g, whether the vinegar is changed after a day, and the hours gone by."""

    vinegar_ml: float = Field(ge=100, le=400, default=200.0)
    strength: float = Field(ge=1, le=10, default=5.0)
    shell_g: float = Field(ge=4, le=9, default=6.0)
    change: Literal["none", "day"] = "none"
    hours: float = Field(ge=0, le=120, default=0.0)


# ── the thread from two liquids ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/nylonrope.ts``).


class NylonropeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``nylon_drawing.py``): which nylon, the acid chloride and the diamine, g, what
    takes up the acid, the thread's mass, mg a metre, the pull, m/s, and how many times its length it is drawn to."""

    kind: Literal["six_ten", "six_six"] = "six_ten"
    acid_g: float = Field(ge=0.05, le=1.5, default=0.15)
    amine_g: float = Field(ge=0.05, le=2.5, default=0.22)
    taker: Literal["amine", "soda"] = "amine"
    fineness_mg_m: float = Field(ge=0.2, le=50, default=10.0)
    speed_m_s: float = Field(ge=0.1, le=1, default=0.5)
    stretch: float = Field(ge=1, le=4, default=1.0)


# ── glass from sand ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glassmaking.ts``).


class GlassmakingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``glass_network.py``): what is in the glass, its soda and its lime in mol%, the
    furnace, °C, and how long the lump stays in it."""

    recipe: Literal["sand", "soda", "glass"] = "sand"
    soda: float = Field(ge=13, le=30, default=13.0)
    lime: float = Field(ge=5, le=15, default=10.0)
    temperature_c: float = Field(ge=400, le=1800, default=1400.0)
    span: Literal["second", "minute", "hour", "day"] = "minute"


# ── the drop that defies the hammer ─────────────────────────────────────────
# No route: the page asks the port (``simulate/glasstear.ts``).


class GlasstearIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``prince_rupert.py``): the head's and the tail's thickness, mm, the cooling,
    W/(m²·K), and the crack's depth, mm."""

    head_mm: float = Field(ge=5, le=15, default=10.0)
    tail_mm: float = Field(ge=0.5, le=3, default=1.0)
    cooling: float = Field(ge=100, le=3000, default=700.0)
    depth_mm: float = Field(ge=0.05, le=3, default=0.3)


# ── hot water cracks a glass ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/crackedglass.ts``).


class CrackedglassIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``thermal_shock.py``): the wall, mm, the glass's and the water's temperature,
    °C, how well the water gives its heat, W/(m²·K), what the glass bears, MPa, which glass it is, and whether a spoon stands in it."""

    wall_mm: float = Field(ge=1, le=12, default=8.0)
    glass_c: float = Field(ge=0, le=100, default=20.0)
    water_c: float = Field(ge=0, le=100, default=100.0)
    transfer: float = Field(ge=300, le=3000, default=1000.0)
    strength_mpa: float = Field(ge=5, le=50, default=13.0)
    kind: Literal["soda", "boro"] = "soda"
    spoon: bool = False


# ── the machine that writes ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/writingdoll.ts``).


class WritingdollIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cam_writer.py``): the discs' lowest place over the axle, mm, how round
    the tips are, mm, how many pieces of writing share a disc, and the word."""

    base_mm: float = Field(ge=15, le=60, default=30.0)
    tip_mm: float = Field(ge=0.2, le=2, default=1.0)
    pieces: int = Field(ge=1, le=40, default=1)
    shape: Literal["hi", "a", "w"] = "hi"


# ── the string of lights with a gap ──────────────────────────────────────────
# No route: the page asks the port (``simulate/lightstring.ts``).


class LightstringIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``series_parallel.py``): the supply, V, the lamps in a string, how many
    have burnt out, each one's power, W, and a bridge's resistance as a share of a lamp's."""

    supply_v: float = Field(ge=12, le=230, default=230.0)
    lamps: int = Field(ge=4, le=50, default=20)
    failed: int = Field(ge=0, le=10, default=1)
    lamp_w: float = Field(ge=0.2, le=7, default=1.0)
    bridge: float = Field(ge=0, le=1, default=0.0)


# ── steps that turn into music ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/numbersound.ts``).


class NumbersoundIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``resistor_ladder.py``): the number on the switches, how many binary digits,
    the voltage of a 1, V, and how far the top resistor is off, per cent."""

    number: int = Field(ge=0, le=255, default=200)
    bits: int = Field(ge=1, le=8, default=8)
    reference_v: float = Field(ge=1, le=5, default=5.0)
    off_pct: float = Field(ge=-5, le=5, default=0.0)


# ── the light that never goes out ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/standbypower.ts``).


class StandbypowerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``standby.py``): the devices on standby, what each draws, W, the hours a day
    they are unplugged, the water boiled, litres a day, the shower, minutes a day, and the days gone by."""

    devices: int = Field(ge=0, le=50, default=10)
    power_w: float = Field(ge=0.1, le=10, default=1.0)
    off_h: float = Field(ge=0, le=24, default=0.0)
    kettle_l: float = Field(ge=0, le=5, default=1.0)
    shower_min: float = Field(ge=0, le=30, default=4.0)
    days: int = Field(ge=1, le=365, default=365)


# ── one pipe, one tone, a hundred colours ────────────────────────────────────
# No route: the page asks the port (``simulate/didgeridoo.ts``).


class DidgeridooIn(_In):
    """The page's start, bounded as the engine's ``Player`` (``didgeridoo_tube.py``): the tube's length, m, and its width at the open
    end, mm; the gap above the tongue, mm, and the mouth's resonance, Hz; the air through the lips, l/s, the air in the cheeks, ml, and
    how long a sniff and the blowing between two of them last, s."""

    length_m: float = Field(ge=1, le=2, default=1.3)
    bell_mm: float = Field(ge=40, le=120, default=60.0)
    passage_mm: float = Field(ge=10, le=20, default=10.0)
    formant_hz: float = Field(ge=1000, le=2000, default=1500.0)
    flow_l_s: float = Field(ge=0.1, le=0.3, default=0.2)
    cheeks_ml: float = Field(ge=10, le=150, default=60.0)
    sniff_s: float = Field(ge=0.1, le=0.6, default=0.2)
    blow_s: float = Field(ge=0.5, le=6, default=1.5)


# ── half of it stays in the rubbing ──────────────────────────────────────────
# No route: the page asks the port (``simulate/spinup.ts``).


class SpinupIn(_In):
    """The page's start, bounded as the engine's ``Discs`` (``disc_coupling.py``): the second disc's mass, kg, the two speeds before
    they touch, turns a minute, and the force that presses them together, N."""

    second_kg: float = Field(ge=0.2, le=20, default=2.0)
    first_rpm: float = Field(ge=100, le=600, default=600.0)
    second_rpm: float = Field(ge=-600, le=600, default=0.0)
    press_n: float = Field(ge=5, le=400, default=20.0)


# ── an atom as thick as a hair ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/giantatom.ts``).


class GiantatomIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rydberg_giant.py``): the electron's level, how many levels it falls to get
    there, and the electric field outside, V/m."""

    level: int = Field(ge=1, le=1700, default=90)
    jump: int = Field(ge=1, le=4, default=1)
    field_v_m: float = Field(ge=0, le=1e6, default=100.0)


# ── the Fermi sea in a metal ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fermisea.ts``).


class FermiseaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fermi_sea.py``): the metal, its temperature, K, and whether Pauli's rule
    holds."""

    metal: Literal["gold", "copper", "aluminium", "beryllium"] = "copper"
    temperature_k: float = Field(ge=0, le=1000, default=300.0)
    rule: Literal["exclusion", "none"] = "exclusion"


# ── jumping onto a roundabout ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/roundabout.ts``).


class RoundaboutIn(_In):
    """The page's start, bounded as the engine's ``Ride`` (``jump_on_roundabout.py``): the roundabout's mass, radius and turns a second,
    the child's mass and run, and the way it jumps on."""

    disc_kg: float = Field(ge=20, le=1000, default=120.0)
    radius_m: float = Field(ge=0.5, le=5, default=1.8)
    turns_s: float = Field(ge=0, le=2, default=0.3)
    child_kg: float = Field(ge=1, le=200, default=22.0)
    run_m_s: float = Field(ge=0, le=12, default=2.0)
    way: Literal["with", "in", "against"] = "with"


# ── a thousand clap in time ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/applause.ts``).


class ApplauseIn(_In):
    """The page's start, bounded as the engine's ``Hall`` (``clapping_rhythm.py``): how many clap, the mean fast pace, claps a second, the
    spread of the paces, %, the heed for the others, claps a second, the pace asked for, and the seed of the draw."""

    count: int = Field(ge=10, le=1000, default=1000)
    rate_hz: float = Field(ge=1, le=5, default=4.0)
    spread_pct: float = Field(ge=5, le=30, default=14.5)
    heed_hz: float = Field(ge=0, le=1.5, default=0.65)
    mode: Literal["evening", "fast", "half"] = "evening"
    seed: int = Field(ge=0, le=2**32 - 1, default=1)


# ── one jump, and gone ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/jumpoff.ts``).


class JumpoffIn(_In):
    """The page's start, bounded as the engine's ``Leap`` (``escape_velocity.py``): the world's diameter, m, and mean density, kg/m³, and
    how high the same jump goes on Earth, m."""

    diameter_m: float = Field(ge=10, le=2e7, default=12_540.0)
    density: float = Field(ge=100, le=10_000, default=1395.0)
    jump_m: float = Field(ge=0.01, le=2, default=0.45)


# ── the Moon's one face ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/moonface.ts``).


class MoonfaceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tidal_locking.py``): the moon, its distance as a share of the real one, how
    long one turn takes at first, h, and how much of the time shown has gone."""

    moon: Literal["moon", "titan", "iapetus", "himalia"] = "moon"
    distance: float = Field(ge=0.1, le=3, default=1.0)
    turn_h: float = Field(ge=4, le=48, default=12.0)
    gone: float = Field(ge=0, le=1, default=0.0)


# ── the crowd at a door ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/exitcrowd.ts``).


class ExitcrowdIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``crowd_flow.py``): the pace everyone wants, the pillar before the door, the
    free space between the two, m, and the crowd's seed."""

    pace_m_s: float = Field(ge=1, le=5, default=1.5)
    pillar: Literal["none", "middle", "aside"] = "none"
    gap_m: float = Field(ge=0.8, le=1.5, default=1.0)
    seed: int = Field(ge=0, le=4294967295, default=1)


# ── the giant swing on the high bar ──────────────────────────────────────────
# No route: the page asks the port (``simulate/giantswing.ts``).


class GiantswingIn(_In):
    """The page's start, bounded as the engine's ``Giant`` (``high_bar_giant.py``): how much nearer the bar the bend brings the centre of
    mass, m, the loss a turn, J, the speed in the handstand, m/s, the middles of bend and stretch, °, and who bends."""

    shorten_m: float = Field(ge=0, le=0.12, default=0.05)
    loss_j: float = Field(ge=0, le=250, default=120.0)
    push_ms: float = Field(ge=0.3, le=3, default=1.0)
    bend_deg: float = Field(ge=-60, le=60, default=0.0)
    stretch_deg: float = Field(ge=-50, le=50, default=0.0)
    hand: Literal["auto", "own"] = "auto"


# ── throttle in the air ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/motojump.ts``).


class MotojumpIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``throttle_in_air.py``): the speed at the lip, m/s, the ramp, °, the nose's turning,
    °/s, what is done when, s, the gear's highest rim speed, m/s, the torque, N·m, the two moments of inertia, kg·m², and the landing's slope, °."""

    speed_m_s: float = Field(ge=5, le=20, default=15.0)
    ramp_deg: float = Field(ge=5, le=40, default=25.0)
    rate_deg_s: float = Field(ge=-90, le=90, default=-45.0)
    action: Literal["none", "throttle", "brake"] = "none"
    at_s: float = Field(ge=0, le=3, default=0.3)
    top_m_s: float = Field(ge=10, le=60, default=30.0)
    torque_nm: float = Field(ge=50, le=5000, default=300.0)
    wheel_kg_m2: float = Field(ge=0.1, le=10, default=0.638)
    body_kg_m2: float = Field(ge=10, le=3000, default=60.0)
    slope_deg: float = Field(ge=0, le=40, default=20.0)


# ── the ski jump ─────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/skijump.ts``).


class SkijumpIn(_In):
    """The page's start, bounded as the engine's ``Jump`` (``ski_jump_landing.py``): the speed at the table, m/s, whose drag and lift, and the
    ground at the touchdown, the hill's or one of its own steepness, °."""

    speed_m_s: float = Field(ge=20, le=28.4, default=27.0)
    flyer: Literal["first", "second", "third", "none"] = "second"
    surface: Literal["hill", "own"] = "hill"
    ground_deg: float = Field(ge=0, le=30, default=0.0)


# ── the leaning coin that rolls ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/leaningcoin.ts``).


class LeaningcoinIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rolling_disc_turn.py``): the coin's size, how fast it sets off, its lean, and
    the share of its spin it loses a second."""

    diameter_mm: float = Field(ge=15, le=100, default=31.45)
    speed_m_s: float = Field(ge=0.05, le=1, default=0.5)
    lean_deg: float = Field(ge=0.5, le=45, default=5.0)
    slowing_1_s: float = Field(ge=0, le=1, default=0.3)


# ── spam or not ───────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/spamfilter.ts``).


class SpamfilterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``naive_bayes.py``): the mail, a bit for every word, the mailbox, whose mail the
    filter has learnt from, and the limit, %."""

    mail: int = Field(ge=0, le=1023, default=92)
    mailbox: Literal["private", "bank"] = "private"
    learned: Literal["own", "other"] = "own"
    limit_pct: Literal[50, 90, 99] = 90


# ── the lasso lies flat in the air ───────────────────────────────────────────
# No route: the page asks the port (``simulate/trickroping.ts``).


class TrickropingIn(_In):
    """The page's start, bounded as the engine's ``Lasso`` (``flat_loop_lasso.py``): the rope's length, m, and mass, g/m, the hand's
    turns a second, and the share of the rope that is in the loop at the start."""

    rope_m: float = Field(ge=1, le=8, default=4.6)
    gram_per_m: float = Field(ge=5, le=500, default=60.0)
    hand_hz: float = Field(ge=0.5, le=3.5, default=2.0)
    start_share: float = Field(ge=0.15, le=0.86, default=0.6)


# ── the wheelbarrow ──────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wheelbarrow.ts``).


class WheelbarrowIn(_In):
    """The page's start, bounded as the engine's ``Barrow`` (``wheelbarrow_lever.py``): the mass, its centre of gravity and the hands
    behind the axle, the wheel's radius, the handles' height, the kerb, and which way it goes."""

    total_kg: float = Field(ge=1, le=300, default=60.0)
    load_m: float = Field(ge=0, le=0.9, default=0.4)
    hands_m: float = Field(ge=1, le=2, default=1.25)
    wheel_m: float = Field(ge=0.1, le=0.4, default=0.2)
    handle_m: float = Field(ge=0.1, le=1, default=0.6)
    kerb_m: float = Field(ge=0, le=0.2, default=0.05)
    way: Literal["level", "push", "pull"] = "level"


# ── the mug catches itself ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/loopingpendulum.ts``).


class LoopingpendulumIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``looping_pendulum.py``): the mug, g, how far below level the nut's string
    points, degrees, the string between pencil and nut, m, the pencil's diameter, mm, and the friction coefficient."""

    mug_g: float = Field(ge=100, le=600, default=300.0)
    below_deg: float = Field(ge=0, le=90, default=0.0)
    string_m: float = Field(ge=0.3, le=0.8, default=0.6)
    rod_mm: float = Field(ge=4, le=20, default=7.0)
    mu: float = Field(ge=0, le=0.6, default=0.34)


# ── a plate spinning on a stick ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/spinningplate.ts``).


class SpinningplateIn(_In):
    """The page's start, bounded as the engine's ``Plate`` (``plate_spinning.py``): the turns a second, the centre of mass over the
    stick's point, the plate's radius and how its mass lies, the point's radius, and the lean."""

    turns_s: float = Field(ge=0, le=30, default=3.0)
    height_m: float = Field(ge=-0.1, le=0.2, default=0.01)
    radius_m: float = Field(ge=0.03, le=0.5, default=0.12)
    shape: Literal["disc", "hoop"] = "disc"
    point_m: float = Field(ge=0, le=0.02, default=0.003)
    lean_deg: float = Field(ge=0.01, le=20, default=2.0)


# ── the diabolo stays level ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/diabolo.ts``).


class DiaboloIn(_In):
    """The page's start, bounded as the engine's ``Play`` (``diabolo_spin.py``): the spool's size, its spin, turns a minute, the string's
    place beside the axle's middle, mm, the right stick drawn back, cm, and the near end's height, degrees."""

    size: Literal["big", "middle", "small"] = "big"
    spin_rpm: float = Field(ge=-3000, le=3000, default=400.0)
    off_mm: float = Field(ge=-5, le=5, default=2.0)
    back_cm: float = Field(ge=-30, le=30, default=0.0)
    tilt_deg: float = Field(ge=-30, le=30, default=0.0)


# ── four gyros turn a space station ─────────────────────────────────────────
# No route: the page asks the port (``simulate/spacegyros.ts``).


class SpacegyrosIn(_In):
    """The page's start, bounded as the engine's ``Turn`` (``control_moment_gyros.py``): how far the station is to turn, degrees, in how
    many minutes, how many gyros work, and whether gravity pulls unevenly."""

    angle_deg: float = Field(ge=10, le=180, default=180.0)
    minutes: float = Field(ge=20, le=240, default=80.0)
    gyros: Literal[2, 3, 4] = 4
    pull: Literal["on", "off"] = "on"


# ── the shortest network ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shortestnet.ts``).


class ShortestnetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``steiner_tree.py``): the towns' rectangle, km, where the road between the two
    crossings lies, and how far apart they are, km."""

    width: float = Field(ge=50, le=150, default=100.0)
    height: float = Field(ge=50, le=150, default=100.0)
    way: Literal["across", "up"] = "across"
    gap: float = Field(ge=0, le=150, default=0.0)


# ── the carpet that gets faster and faster ──────────────────────────────────
# No route: the page asks the port (``simulate/carpet.ts``).


class CarpetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``unrolling_carpet.py``): the carpet's length and thickness, the speed the
    nudge gives the roll, and the resistance as a share of the roll's weight."""

    length_m: float = Field(ge=2, le=10, default=5.0)
    thick_mm: float = Field(ge=4, le=20, default=10.0)
    nudge_m_s: float = Field(ge=0, le=2.5, default=0.3)
    resist: float = Field(ge=0, le=0.1, default=0.0)


# ── two mirrors in empty space ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/emptyforce.ts``).


class EmptyforceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``casimir_force.py``): what the mirrors are made of, the gap between them, nm, and
    the hanging one's thickness, µm."""

    mirror: Literal["perfect", "aluminium", "gold"] = "perfect"
    gap_nm: float = Field(ge=10, le=3000, default=1000.0)
    thick_um: float = Field(ge=1, le=10_000, default=100.0)


# ── numbers that nuclei like ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/magicnuclei.ts``).


class MagicnucleiIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``nuclear_shells.py``): the element, its nucleus's neutrons, the model's
    spin-orbit coupling as a share of nature's, and whether the well's floor is round or flat."""

    element: Literal["oxygen", "calcium", "zirconium", "tin", "lead"] = "tin"
    neutrons: int = Field(ge=5, le=132, default=82)
    coupling: float = Field(ge=0, le=1.5, default=0.0)
    well: Literal["round", "flat"] = "flat"


# ── where the soap bubble turns black ────────────────────────────────────────
# No route: the page asks the port (``simulate/bubblecolours.ts``).


class BubblecoloursIn(_In):
    """The page's start, bounded as the engine's ``Bubble`` (``bubble_colours.py``): seconds since the bubble was blown, the height looked at as
    a share of the whole, and how steeply from above one looks, degrees."""

    time_s: float = Field(ge=1, le=300, default=40.0)
    spot: float = Field(ge=0, le=1, default=0.8)
    view_deg: float = Field(ge=0, le=90, default=25.0)


# ── light that falls ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fallinglight.ts``).


class FallinglightIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gravitational_redshift.py``): which way the light goes, the tower's height, m,
    the absorber's speed away from the source, µm/s, and the rays counted, millions."""

    light: Literal["falls", "climbs"] = "falls"
    height_m: float = Field(ge=0.3, le=500, default=22.5)
    speed_um_s: float = Field(ge=-25, le=25, default=0.0)
    rays_m: float = Field(ge=1, le=100_000, default=100.0)


# ── nearly fifty years of power without the Sun ─────────────────────────────
# No route: the page asks the port (``simulate/nuclearbattery.ts``).


class NuclearbatteryIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``radioisotope_battery.py``): years since the launch, whether the thermocouples
    age, and the solar panel's area, m²."""

    years: float = Field(ge=0, le=60, default=0.0)
    couples: Literal["ageing", "fresh"] = "ageing"
    panel_m2: float = Field(ge=10, le=200, default=50.0)


# ── matter out of light ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pairmaking.ts``).


class PairmakingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``pair_production.py``): the photon's energy, MeV, the positron's share of the motion,
    %, the magnetic field, T, and the metal."""

    photon_mev: float = Field(ge=0.5, le=20, default=2.614)
    share_pct: float = Field(ge=0, le=100, default=60.0)
    field_t: float = Field(ge=0.02, le=0.3, default=0.1)
    metal: Literal["aluminium", "copper", "lead"] = "lead"


# ── two equal balls, one does not bounce ──────────────────────────────────
# No route: the page asks the port (``simulate/deadball.ts``).


class DeadballIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``happy_sad_ball.py``): how high the balls start, cm, a ball's mass, g, the
    block's width, cm, and mass, g, and the bounce of the lively and of the dead ball."""

    drop_cm: float = Field(ge=2, le=30, default=10.0)
    ball_g: float = Field(ge=10, le=60, default=30.0)
    width_cm: float = Field(ge=2, le=7, default=4.0)
    block_g: float = Field(ge=200, le=1000, default=300.0)
    live: float = Field(ge=0.3, le=1, default=0.8)
    dead: float = Field(ge=0, le=0.3, default=0.17)


# ── a small ball on a big one ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/stackedballs.ts``).


class StackedballsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``galilean_cannon.py``): the drop, m, the lower and the upper ball, g, and the share
    of the speed given back by the floor and between the balls."""

    drop_m: float = Field(ge=0.1, le=3, default=1.5)
    lower_g: float = Field(ge=200, le=700, default=600.0)
    upper_g: float = Field(ge=20, le=350, default=58.0)
    floor_e: float = Field(ge=0.5, le=1, default=0.77)
    ball_e: float = Field(ge=0.5, le=1, default=0.75)


# ── round the Moon and home ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/freereturn.ts``).


class FreereturnIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``circumlunar_flight.py``): the landing course or the free return, the Moon's distance
    and the free return's height above it, km, and one push along the path, m/s, and its hour."""

    course: Literal["landing", "free"] = "landing"
    distance_km: float = Field(ge=356_500, le=406_700, default=404_400.0)
    aim_km: float = Field(ge=150, le=5000, default=770.0)
    push_m_s: float = Field(ge=-10, le=60, default=0.0)
    push_h: float = Field(ge=28, le=76, default=58.8)


# ── the drop that jumps back ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/dropjet.ts``).


class DropjetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``worthington_jet.py``): the fall, cm, and the liquid of drop and pool."""

    height_cm: float = Field(ge=1, le=100, default=50.0)
    liquid: Literal["water", "ethanol"] = "water"


# ── elements for the blink of an eye ─────────────────────────────────────────
# No route: the page asks the port (``simulate/superheavy.ts``).


class SuperheavyIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``superheavy_elements.py``): what is sought, the beam, 10^12 ions a second, the
    days of beam, and the draw."""

    element: Literal["moscovium", "oganesson", "nihonium", "unknown"] = "oganesson"
    beam: float = Field(ge=1, le=60, default=4.0)
    days: int = Field(ge=10, le=600, default=100)
    seed: int = Field(ge=0, le=4_294_967_295, default=2006)


# ── atoms that wander through solid metal ────────────────────────────────────
# No route: the page asks the port (``simulate/atomhop.ts``).


class AtomhopIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``vacancy_diffusion.py``): what hops in the picture, the rods' temperature, °C, and
    time, years, and the draw."""

    way: Literal["lead", "gold"] = "lead"
    celsius: float = Field(ge=0, le=320, default=18.0)
    years: float = Field(ge=0.01, le=100, default=4.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=1896)


# ── how long is a minute ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/oneminute.ts``).


class OneminuteIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``interval_sense.py``): the time asked for, s, the inner seconds that go by in
    sixty outside, the scatter of a guess or of one counted second, %, and whether the time is guessed or counted."""

    target_s: float = Field(ge=10, le=180, default=60.0)
    inner_s: float = Field(ge=45, le=75, default=66.5)
    spread_pct: float = Field(ge=2, le=20, default=10.0)
    way: Literal["guess", "count"] = "guess"


# ── the fish and its bubble of gas ───────────────────────────────────────────
# No route: the page asks the port (``simulate/fishbladder.ts``).


class FishbladderIn(_In):
    """The page's start, bounded as the engine's ``Fish`` (``swim_bladder.py``): the depth at which the fish's gas balances it and the
    depth where it is, m."""

    balance_m: float = Field(ge=0, le=100, default=30.0)
    depth_m: float = Field(ge=0, le=100, default=30.0)


# ── the neutron's brake ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/neutronbrake.ts``).


class NeutronbrakeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``neutron_moderation.py``): the nuclei, how they are hit, how far off the middle
    an aimed hit is, the draw, and how many hits are done."""

    nucleus: Literal["hydrogen", "deuterium", "carbon", "oxygen", "lead"] = "hydrogen"
    way: Literal["chance", "aimed"] = "chance"
    offset: float = Field(ge=0, le=0.9, default=0.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=1942)
    hits: int = Field(ge=0, le=6000, default=0)


# ── the boat that is fastest while nobody pulls ──────────────────────────────
# No route: the page asks the port (``simulate/rowingboat.ts``).


class RowingboatIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rowing_surge.py``): the crew's and the boat's mass, kg, how far the crew's
    centre of mass goes in the boat, m, the strokes a minute and the boat's mean speed, m/s."""

    crew_kg: float = Field(ge=40, le=120, default=84.0)
    hull_kg: float = Field(ge=10, le=100, default=14.0)
    travel_m: float = Field(ge=0, le=0.7, default=0.5)
    rate: float = Field(ge=16, le=44, default=34.0)
    speed_m_s: float = Field(ge=2.5, le=6, default=4.3)


# ── a football that is a wave ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/buckywave.ts``).


class BuckywaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``molecule_interference.py``): what flies, how fast, m/s, and how much the
    speeds differ, as a share."""

    thing: Literal["c60", "c70", "dye", "giant", "clump"] = "c60"
    speed_m_s: float = Field(ge=80, le=250, default=120.0)
    spread: float = Field(ge=0, le=0.6, default=0.17)


# ── the wagon on the hump ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shunting.ts``).


class ShuntingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``railway_shunting.py``): the rolling and the standing wagon, t, the speed at
    which the brake lets go, m/s, the way to the standing wagon, m, and the rolling resistance in thousandths of the weight."""

    wagon_t: float = Field(ge=22, le=90, default=80.0)
    standing_t: float = Field(ge=22, le=90, default=80.0)
    release_m_s: float = Field(ge=1, le=5.5, default=4.0)
    distance_m: float = Field(ge=50, le=400, default=300.0)
    resistance_permille: float = Field(ge=0.5, le=3.5, default=1.0)


# ── the load that hangs still ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/craneload.ts``).


class CraneloadIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``input_shaping.py``): the rope, m, the trolley's speed in the end, m/s, in
    how many pushes it gets there, and the wait from one to the next, s."""

    rope_m: float = Field(ge=2, le=12, default=5.5)
    speed_m_s: float = Field(ge=0.2, le=2, default=1.5)
    pushes: int = Field(ge=1, le=3, default=2)
    wait_s: float = Field(ge=0, le=5, default=1.0)


# ── steel on steel rolls on ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/rollingtyre.ts``).


class RollingtyreIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rolling_resistance.py``): the speed at which both are let go, km/h, what
    tyres and steel wheels cost, in thousandths of the weight, and which of them the car and the train stand on."""

    speed_km_h: float = Field(ge=10, le=160, default=50.0)
    tyres_permille: float = Field(ge=6, le=15, default=10.0)
    steel_permille: float = Field(ge=0.4, le=2.5, default=0.65)
    car_wheels: Literal["tyres", "steel"] = "tyres"
    train_wheels: Literal["tyres", "steel"] = "steel"


# ── names out of a hat ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wrongpresent.ts``).


class WrongpresentIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``derangement.py``): the guests who draw, and the draw."""

    guests: int = Field(ge=2, le=10_000, default=12)
    seed: int = Field(ge=0, le=4_294_967_295, default=1706)


# ── head-on counts for more ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/collider.ts``).


class ColliderIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``collision_energy.py``): whether the other proton rests or comes head-on, and the
    kinetic energy of each that moves, GeV."""

    way: Literal["resting", "headon"] = "resting"
    beam_gev: float = Field(ge=0.1, le=10_000, default=6800.0)


# ── the propeller as a disc ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/propeller.ts``).


class PropellerIn(_In):
    """The page's start, bounded as the engine's ``Propeller`` (``propeller_disc.py``): the disc's diameter, the thrust, the speed of
    travel and the density of the air or the water."""

    diameter_m: float = Field(ge=0.1, le=50, default=2.0)
    thrust_n: float = Field(ge=1, le=1e6, default=1000.0)
    speed_m_s: float = Field(ge=0, le=100, default=0.0)
    density: float = Field(ge=0.5, le=1100, default=1.225)


# ── the wedge that splits ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/wedge.ts``).


class WedgeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``wedge_split.py``): the wedge's full angle, degrees, the friction coefficient,
    the push, N, and the depth in the wood, mm."""

    angle_deg: float = Field(ge=5, le=60, default=15.0)
    friction: float = Field(ge=0, le=0.9, default=0.4)
    push_n: float = Field(ge=500, le=10_000, default=4000.0)
    depth_mm: float = Field(ge=10, le=80, default=40.0)


# ── the board sticks to the feet ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/ollie.ts``).


class OllieIn(_In):
    """The page's start, bounded as the engine's ``Ollie`` (``skateboard_ollie.py``): the tail's speed at the strike, m/s, the front foot's
    push, N, and its place ahead of the middle, m, the grip and the rise of the rider's centre of mass, m."""

    tail_m_s: float = Field(ge=1, le=4, default=2.3)
    foot_n: float = Field(ge=0, le=100, default=20.0)
    foot_m: float = Field(ge=0.1, le=0.285, default=0.25)
    grip: float = Field(ge=0, le=1.5, default=0.8)
    jump_m: float = Field(ge=0, le=0.5, default=0.2)


# ── the electric car in winter ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/winterrange.ts``).


class WinterrangeIn(_In):
    """The page's start, bounded as the engine's ``Drive`` (``ev_winter_range.py``): the air outside, °C, the length of a trip, km, the
    speed, km/h, the cabin, °C, a heat pump or a plain heater, and whether the car is warmed up at the socket."""

    outside_c: float = Field(ge=-20, le=25, default=-10.0)
    trip_km: float = Field(ge=1, le=500, default=30.0)
    speed_km_h: float = Field(ge=20, le=130, default=80.0)
    cabin_c: float = Field(ge=15, le=25, default=20.0)
    pump: bool = False
    preheated: bool = False


# ── the half litre in the washing ──────────────────────────────────────────
# No route: the page asks the port (``simulate/tumbledryer.ts``).


class TumbledryerIn(_In):
    """The page's start, bounded as the engine's ``Wash`` (``clothes_drying.py``): the dry wash, kg, the spin, turns a minute, and what
    dries it."""

    load_kg: float = Field(ge=1, le=8, default=5.0)
    rpm: float = Field(ge=1000, le=1600, default=1400.0)
    dryer: Literal["vented", "condenser", "heatpump", "line"] = "condenser"


# ── shaken uphill ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/shakerfeed.ts``).


class ShakerfeedIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``vibratory_feeder.py``): the track's slope and the shaking's direction against it,
    degrees, the swing to either side, mm, the swings a second, and the friction coefficient."""

    slope_deg: float = Field(ge=0, le=8, default=3.0)
    shake_deg: float = Field(ge=0, le=60, default=30.0)
    swing_mm: float = Field(ge=0.05, le=0.5, default=0.18)
    rate_hz: float = Field(ge=25, le=100, default=50.0)
    friction: float = Field(ge=0.2, le=0.8, default=0.4)


# ── the hair-raising ball ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hairraiser.ts``).


class HairraiserIn(_In):
    """The page's start, bounded as the engine's ``Machine`` (``van_de_graaff.py``): the ball's radius, cm, the belt's speed, m/s, and charge,
    µC/m², the leak, GΩ, the hairs on a square centimetre and their length, cm."""

    radius_cm: float = Field(ge=10, le=50, default=15.0)
    speed_m_s: float = Field(ge=1, le=10, default=5.0)
    charge_uc: float = Field(ge=5, le=26.6, default=20.0)
    leak_gohm: float = Field(ge=1, le=300, default=20.0)
    hairs_cm2: float = Field(ge=1, le=200, default=5.0)
    hair_cm: float = Field(ge=5, le=50, default=20.0)


# ── no cushion in the woodpecker's head ───────────────────────────────────────
# No route: the page asks the port (``simulate/woodpecker.ts``).


class WoodpeckerIn(_In):
    """The page's start, bounded as the engine's ``Peck`` (``woodpecker_head.py``): the head's speed, m/s, the wood's stiffness, kN/m,
    how far a cushion in the head gives way, mm for 100 N, and the brain's length, mm."""

    speed_ms: float = Field(ge=1, le=10, default=3.8)
    wood_kn_m: float = Field(ge=4, le=52, default=13.0)
    give_mm: float = Field(ge=0, le=10, default=0.0)
    brain_mm: float = Field(ge=15, le=160, default=33.0)


# ── the hoop that comes back ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/backspinhoop.ts``).


class BackspinhoopIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``backspin_hoop.py``): the speed forwards, m/s, the turns backwards per
    second, the sliding friction, and the moment of inertia over ``m·R²`` (1 a hoop, 0.5 a full disc, 0.4 a full ball)."""

    speed_m_s: float = Field(ge=0, le=5, default=3.0)
    spin_per_s: float = Field(ge=0, le=5, default=2.0)
    friction: float = Field(ge=0.1, le=0.6, default=0.3)
    inertia: float = Field(ge=0.4, le=1, default=1.0)


# ── the sheet that keeps its shape ──────────────────────────────────────────
# No route: the page asks the port (``simulate/papersize.ts``).


class PapersizeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``a4_ratio.py``): which sheet, the reader's own ratio of its sides, and how many
    times it has been halved."""

    sheet: Literal["a", "letter", "own"] = "a"
    ratio: float = Field(ge=1, le=2, default=1.5)
    cuts: int = Field(ge=0, le=10, default=0)


# ── catching a high ball ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/outfielder.ts``).


class OutfielderIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``catching_fly_ball.py``): the ball's speed, m/s, how steeply it goes up, °, the
    air's drag, 1/m; the runner's highest speed, m/s, how long he only looks, s, and what he goes by."""

    speed_m_s: float = Field(ge=18, le=30, default=22.3)
    angle_deg: float = Field(ge=30, le=75, default=45.0)
    drag_per_m: float = Field(ge=0, le=0.02, default=0.007)
    top_m_s: float = Field(ge=2, le=10, default=7.0)
    wait_s: float = Field(ge=0.2, le=1.5, default=0.5)
    runner: Literal["rule", "angle", "parabola", "stand"] = "rule"


# ── what no light microscope sees ───────────────────────────────────────────
# No route: the page asks the port (``simulate/microscopelimit.ts``).


class MicroscopelimitIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``abbe_limit.py``): how far apart the two points lie, nm, half the cone of light the
    lens takes in, degrees, the light's wavelength, nm, and what fills the gap before the lens."""

    apart_nm: float = Field(ge=50, le=1200, default=120.0)
    half_angle_deg: float = Field(ge=25, le=72, default=67.5)
    light_nm: float = Field(ge=400, le=700, default=550.0)
    medium: Literal["air", "water", "oil"] = "oil"


# ── the chain that will not pass some tones ──────────────────────────────────
# No route: the page asks the port (``simulate/silentchain.ts``).


class SilentchainIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``phonon_gap.py``): the light and the heavy balls' masses, g, and how often the
    hand moves to and fro, Hz."""

    light_g: float = Field(ge=30, le=100, default=50.0)
    heavy_g: float = Field(ge=100, le=300, default=150.0)
    beat_hz: float = Field(ge=0.5, le=7.5, default=1.5)


# ── the falling apple ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/fallingapple.ts``).


class FallingappleIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``falling_target.py``): the branch from the hand, along and up, m, the ball's speed,
    m/s, how far above the apple is aimed, m, whether the apple lets go and how late, s, and whether there is air."""

    apart_m: float = Field(ge=4, le=20, default=9.0)
    up_m: float = Field(ge=1, le=8, default=4.0)
    speed_m_s: float = Field(ge=5, le=30, default=15.0)
    above_m: float = Field(ge=-1, le=6, default=0.0)
    apple: Literal["falls", "stays"] = "falls"
    late_s: float = Field(ge=0, le=0.5, default=0.0)
    air: Literal["without", "with"] = "without"


# ── the high throw into the basket ───────────────────────────────────────────
# No route: the page asks the port (``simulate/freethrow.ts``).


class FreethrowIn(_In):
    """The page's start, bounded as the engine's ``Place``, ``Aim`` and ``Hand`` (``basketball_arc.py``): the release height and the distance to
    the ring's middle, m; the angle, °, and the speed, m/s; the hand's errors, one standard deviation, ° and per cent."""

    height_m: float = Field(ge=1.2, le=2.8, default=2.0)
    distance_m: float = Field(ge=1.5, le=9, default=4.2)
    angle_deg: float = Field(ge=20, le=85, default=45.0)
    speed_m_s: float = Field(ge=3, le=20, default=7.45)
    angle_error_deg: float = Field(ge=0.1, le=5, default=1.0)
    speed_error_pct: float = Field(ge=0.1, le=10, default=1.0)


# ── the light weight holds up the heavy one ──────────────────────────────────
# No route: the page asks the port (``simulate/swingingmasses.ts``).


class SwingingmassesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``swinging_atwood.py``): the heavy weight, g, the angle from straight down at
    which the light one is let go, degrees, and the string from its pulley to it, m."""

    heavy_g: float = Field(ge=110, le=400, default=160.0)
    angle_deg: float = Field(ge=0, le=120, default=90.0)
    string_m: float = Field(ge=0.3, le=0.7, default=0.5)


# ── which magnet wins ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/magnetpendulum.ts``).


class MagnetpendulumIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``magnet_pendulum.py``): where the ball is let go, cm from the middle, the friction
    in the paper's units, the height over the magnets, cm, and how far beside it the second ball is let go, mm."""

    x_cm: float = Field(ge=-40, le=40, default=12.0)
    y_cm: float = Field(ge=-40, le=40, default=5.6)
    damping: float = Field(ge=0.15, le=0.4, default=0.2)
    height_cm: float = Field(ge=2.5, le=3.5, default=3.0)
    nudge_mm: float = Field(ge=0.01, le=10, default=1.0)


# ── the room felt out with light ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/lidar.ts``).


class LidarIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``time_of_flight.py``): where the scanner stands, m, what the partition is made
    of, the clock's error, ns, and how far away the scanner still sees white, m."""

    x_m: float = Field(ge=0.3, le=7.7, default=2.0)
    y_m: float = Field(ge=0.3, le=3.8, default=1.5)
    pane: Literal["white", "black", "glass", "mirror"] = "white"
    error_ns: float = Field(ge=0, le=2, default=0.2)
    reach_m: float = Field(ge=3, le=30, default=9.0)


# ── one colour, two colours ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/greystrip.ts``).


class GreystripIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``simultaneous_colour.py``): the grounds' hues and strength, the
    strips' tints and the share of the ground taken away."""

    hue_left: float = Field(ge=0, le=359, default=30.0)
    hue_right: float = Field(ge=0, le=359, default=150.0)
    strength: float = Field(ge=0.2, le=1, default=1.0)
    left: float = Field(ge=-0.05, le=0.05, default=0.0)
    right: float = Field(ge=-0.1, le=0.25, default=0.0)
    share: float = Field(ge=0, le=0.2, default=0.027)


# ── the lid on the pot ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/potlid.ts``).


class PotlidIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``stovetop_efficiency.py``): the temperature kept, °C, the pot's width and
    height, cm, its filling, %, the hob's most heat, W, and the time, min."""

    hold_c: float = Field(ge=40, le=98, default=90.0)
    diameter_cm: float = Field(ge=16, le=30, default=20.0)
    height_cm: float = Field(ge=8, le=25, default=12.0)
    fill_pct: float = Field(ge=50, le=90, default=75.0)
    heat_w: float = Field(ge=300, le=2500, default=1250.0)
    minutes: float = Field(ge=0, le=90, default=0.0)


# ── the arm that holds the cathedral ─────────────────────────────────────────
# No route: the page asks the port (``simulate/buttress.ts``).


class ButtressIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``flying_buttress.py``): the vault's push, kN, the height of the arm's foot and the
    pier's depth, m, the pinnacle's weight, kN, the wall's thickness, m, and what takes the push."""

    thrust_kn: float = Field(ge=250, le=800, default=340.0)
    foot_m: float = Field(ge=8, le=25, default=15.0)
    depth_m: float = Field(ge=2, le=8, default=5.0)
    pinnacle_kn: float = Field(ge=0, le=600, default=100.0)
    wall_m: float = Field(ge=0.5, le=6, default=1.0)
    way: Literal["arm", "wall"] = "arm"


# ── a proton outweighs its parts ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/protonmass.ts``).


class ProtonmassIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quark_masses.py``): the thing on the scales, its mass, kg, and how far it is
    taken apart."""

    thing: Literal["body", "water", "iron", "gold"] = "body"
    mass_kg: float = Field(ge=0.5, le=150, default=70.0)
    stage: Literal["whole", "atoms", "nucleons", "quarks"] = "whole"


# ── the ringing Earth ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ringingearth.ts``).


class RingingearthIn(_In):
    """The page's start, bounded as the engine's ``Listener`` (``earth_free_oscillations.py``): the tone, the quake that started it, the place
    where it is measured, °, and whether the Earth turns."""

    tone: Literal["football", "pear", "four", "breathing"] = "football"
    quake: Literal["sumatra", "chile"] = "sumatra"
    lat_deg: float = Field(ge=-90, le=90, default=47.4)
    lon_deg: float = Field(ge=-180, le=180, default=8.5)
    earth: Literal["turns", "still"] = "turns"


# ── the pole vault ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/polevault.ts``).


class PolevaultIn(_In):
    """The page's start, bounded as the engine's ``Vault`` (``pole_vault.py``): the run-up, m/s, the grip, m, the force at which the pole
    gives way, % of the weight, how far the body swings up, m, within what time, s, and the bar, m."""

    run_m_s: float = Field(ge=5, le=10.5, default=8.4)
    grip_m: float = Field(ge=3.2, le=5.2, default=4.4)
    pole_pct: float = Field(ge=80, le=180, default=102.0)
    swing_m: float = Field(ge=0, le=1.8, default=1.3)
    swing_s: float = Field(ge=0.6, le=2, default=1.2)
    bar_m: float = Field(ge=2, le=6.5, default=4.5)


# ── why ice is slippery ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slipperyice.ts``).


class SlipperyiceIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ice_friction.py``): the ice's temperature, °C, the ball's radius, mm, and the
    load on it, N."""

    temperature_c: float = Field(ge=-100, le=-0.3, default=-20.0)
    radius_mm: float = Field(ge=0.75, le=6, default=2.4)
    load_n: float = Field(ge=1, le=2.5, default=1.0)


# ── the milk that drives on ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/tanker.ts``).


class TankerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tank_sloshing.py``): the share of the tank that is filled, how hard the lorry
    brakes, m/s², from what speed, km/h, and the chambers of the tank."""

    fill: float = Field(ge=0.1, le=1, default=0.5)
    brake_m_s2: float = Field(ge=1, le=6, default=3.0)
    speed_km_h: float = Field(ge=20, le=80, default=50.0)
    chambers: int = Field(ge=1, le=4, default=1)


# ── full with a quarter still free ──────────────────────────────────────────
# No route: the page asks the port (``simulate/randomparking.ts``).


class RandomparkingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``car_parking_problem.py``): the kerb's length and a painted bay's, in car
    lengths, how the cars park, and the draw."""

    street: int = Field(ge=3, le=80, default=40)
    way: Literal["random", "close", "bays"] = "random"
    bay: float = Field(ge=1, le=1.6, default=1.2)
    seed: int = Field(ge=0, le=4_294_967_295, default=1958)


# ── embers underfoot ────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/firewalk.ts``).


class FirewalkIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ember_contact.py``): the block beside the embers, both beds'
    temperature, °C, the step, s, and the density of the wood the embers were, kg/m³."""

    block: Literal["steel", "granite", "aluminium"] = "steel"
    bed_c: float = Field(ge=200, le=600, default=500.0)
    step_s: float = Field(ge=0.1, le=2, default=0.5)
    wood_kg_m3: float = Field(ge=300, le=900, default=450.0)


# ── the crane that stores power ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/blocktower.ts``).


class BlocktowerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``gravity_battery.py``): the blocks up on the tower, each one's mass, t, how far
    each goes down, m, the households in the village, and the hour of the night."""

    blocks: int = Field(ge=1, le=200, default=20)
    block_t: float = Field(ge=1, le=1000, default=35.0)
    lift_m: float = Field(ge=5, le=1000, default=100.0)
    homes: int = Field(ge=1, le=300, default=100)
    hour: float = Field(ge=0, le=10, default=0.0)


# ── half as fast as it is shaken ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/faradaywaves.ts``).


class FaradaywavesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``faraday_wave.py``): the liquid in the dish, water or one of two silicone oils,
    the shakes a second, the depth, mm, and the dish's greatest acceleration, g."""

    liquid: Literal["water", "thin", "thick"] = "water"
    hz: float = Field(ge=20, le=100, default=60.0)
    depth_mm: float = Field(ge=2, le=10, default=3.0)
    shake_g: float = Field(ge=0.05, le=15, default=0.5)


# ── current runs on the outside ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/hollowwire.ts``).


class HollowwireIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``skin_effect.py``): the bar's diameter, mm, the current's frequency, Hz, the hole as
    a share of the diameter, %, and the metal."""

    diameter_mm: float = Field(ge=1, le=60, default=50.0)
    frequency_hz: float = Field(ge=1, le=1e6, default=50.0)
    hole_pct: int = Field(ge=0, le=95, default=0)
    metal: Literal["copper", "aluminium"] = "copper"


# ── fins cool the processor ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/coolingfins.ts``).


class CoolingfinsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cooling_fins.py``): how many fins, their height and thickness, mm, the chip's
    heat, W, and what moves the air."""

    fins: int = Field(ge=4, le=40, default=8)
    height_mm: float = Field(ge=10, le=50, default=50.0)
    thick_mm: float = Field(ge=0.2, le=1, default=1.0)
    power_w: float = Field(ge=10, le=150, default=65.0)
    wind: Literal["fan", "steady"] = "fan"


# ── eight rules, a pattern without end ──────────────────────────────────────
# No route: the page asks the port (``simulate/eightrules.ts``).


class EightrulesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``elementary_automaton.py``): the rule set's number, the rows drawn, the
    start and the draw."""

    rule: int = Field(ge=0, le=255, default=30)
    rows: int = Field(ge=8, le=128, default=64)
    start: Literal["one", "lot"] = "one"
    seed: int = Field(ge=0, le=4_294_967_295, default=1983)


# ── empty for the torch, fine for the clock ──────────────────────────────────
# No route: the page asks the port (``simulate/tiredbattery.ts``).


class TiredbatteryIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``battery_internal_resistance.py``): the charge left as a part of the whole,
    what the torch draws, W, and how cold the cell in it is, °C."""

    charge: float = Field(ge=0, le=1, default=1.0)
    power_w: float = Field(ge=0.1, le=1.2, default=1.0)
    celsius: float = Field(ge=-20, le=40, default=20.0)


# ── riders in the slipstream ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/slipstream.ts``).


class SlipstreamIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``drafting.py``): the gap between the wheels, m, the riders in the line and
    their speed, km/h."""

    gap_m: float = Field(ge=0.05, le=5, default=0.15)
    riders: int = Field(ge=2, le=9, default=4)
    speed_km_h: float = Field(ge=20, le=60, default=40.0)


# ── the swing ride ───────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/chairoplane.ts``).


class ChairoplaneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``swing_ride.py``): the turns a minute, how far from the axis the chains are
    hooked on, their length, and the two riders' masses, each with the seat."""

    turns_min: float = Field(ge=0, le=30, default=11.0)
    arm_m: float = Field(ge=0, le=20, default=5.0)
    chain_m: float = Field(ge=0.5, le=20, default=5.5)
    child_kg: float = Field(ge=1, le=500, default=30.0)
    adult_kg: float = Field(ge=1, le=500, default=90.0)


# ── the line in the sky ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/contrail.ts``).


class ContrailIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``contrail_formation.py``): the height, km, how much warmer than the standard the
    air is, K, its humidity over liquid water, %, the two aircraft's overall efficiencies, %, and the clock, s."""

    height_km: float = Field(ge=7, le=14, default=9.95)
    warmer_k: float = Field(ge=-15, le=15, default=0.0)
    humidity_pct: float = Field(ge=0, le=100, default=40.0)
    a_pct: float = Field(ge=15, le=50, default=23.0)
    b_pct: float = Field(ge=15, le=50, default=31.0)
    seconds: float = Field(ge=0, le=60, default=8.0)


# ── the sea in the shell ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/seashell.ts``).


class SeashellIn(_In):
    """The page's start, bounded as the engine's ``Held`` (``shell_resonance.py``): what is held to the ear, its length and the width of
    its mouth, cm, the gap left at its rim, cm², what the skin takes of the sound's energy, %, and the room's noise, dB."""

    vessel: Literal["shell", "cup"] = "shell"
    length_cm: float = Field(ge=5, le=60, default=45.0)
    mouth_cm: float = Field(ge=3, le=8, default=4.5)
    opening_cm2: float = Field(ge=0.5, le=6, default=3.0)
    skin_percent: float = Field(ge=2, le=50, default=10.0)
    room_db: float = Field(ge=-20, le=70, default=40.0)


# ── the hit that turns ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/airhockeyspin.ts``).


class AirhockeyspinIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``offcentre_hit.py``): the body, what is the same for both of them, how far beside
    its middle the second is struck, mm, the hammer's mass, g, its speed, cm/s, and the coefficient of restitution."""

    shape: Literal["disc", "bar"] = "disc"
    way: Literal["push", "swing"] = "push"
    offset_mm: float = Field(ge=0, le=45, default=30.0)
    hammer_g: float = Field(ge=2, le=500, default=100.0)
    speed_cm_s: float = Field(ge=20, le=200, default=75.0)
    bounce: float = Field(ge=0, le=1, default=0.6)


# ── the arm that stays while its stars go ───────────────────────────────────
# No route: the page asks the port (``simulate/galaxyspiral.ts``).


class GalaxyspiralIn(_In):
    """The page's start, bounded as the engine's ``Disc`` (``spiral_density_wave.py``): what the arms are made of, the stars' speed, km/s, the
    arms' pitch angle at the start, degrees, how far the paths are out of round, %, the wave's speed, km/s per kpc, the ring of the
    reader's star, kpc, and the time since the start, million years."""

    mode: Literal["material", "ovals", "wave"] = "material"
    speed_km_s: float = Field(ge=150, le=300, default=240.0)
    pitch_deg: float = Field(ge=10, le=40, default=15.0)
    oval_percent: float = Field(ge=2, le=8, default=7.0)
    pattern_km_s_kpc: float = Field(ge=15, le=45, default=28.2)
    radius_kpc: float = Field(ge=3, le=15, default=5.0)
    myr: float = Field(ge=0, le=10000, default=0.0)


# ── the lens in steps ───────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/lighthouse.ts``).


class LighthouseIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``fresnel_lens.py``): the lens's steps, the angle it spans seen from the flame, the
    distance to it, mm, the thickness left at every ring's edge, mm, what 4 cm of the glass swallow, %, and the flame's width, mm."""

    steps: int = Field(ge=1, le=40, default=11)
    angle_deg: float = Field(ge=20, le=80, default=62.0)
    focal_mm: float = Field(ge=150, le=1330, default=920.0)
    edge_mm: float = Field(ge=3, le=20, default=8.0)
    murk_percent: float = Field(ge=0, le=30, default=22.0)
    flame_mm: float = Field(ge=10, le=100, default=83.0)


# ── the string nobody plucks ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pianoanswers.ts``).


class PianoanswersIn(_In):
    """The page's start, bounded as the engine's ``Song`` (``sympathetic_string.py``): the voice, its key, the cents beside it and how long
    it sings, s; how long a string rings to a tenth of its amplitude, s; which dampers are up, and the key held."""

    voice: Literal["whistle", "a", "i", "u"] = "a"
    key: int = Field(ge=20, le=49, default=37)
    cents: float = Field(ge=-50, le=50, default=0.0)
    sing_s: float = Field(ge=0.5, le=10, default=2.0)
    ring_s: float = Field(ge=0.3, le=10, default=3.4)
    free: Literal["pedal", "one"] = "pedal"
    held: int = Field(ge=1, le=88, default=40)


# ── the fuel that carries the fuel ───────────────────────────────────────────
# No route: the page asks the port (``simulate/rocketequation.ts``).


class RocketequationIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rocket_equation.py``): the speed the rocket is to gain and the speed of its
    exhaust, km/s."""

    speed_km_s: float = Field(ge=0.5, le=20, default=9.7)
    exhaust_km_s: float = Field(ge=2, le=9, default=4.5)


# ── the squid as a rocket ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/squidjet.ts``).


class SquidjetIn(_In):
    """The page's start, bounded as the engine's ``Swim`` (``squid_jet.py``): the water taken in, by the body's mass, the jet's speed, m/s,
    the drag coefficient, and how many squeezes."""

    water: float = Field(ge=0.1, le=1, default=0.5)
    jet_m_s: float = Field(ge=1, le=12, default=7.0)
    drag: float = Field(ge=0, le=0.5, default=0.05)
    jets: int = Field(ge=1, le=6, default=1)


# ── whose field is this ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/voronoi.ts``).


class VoronoiIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``voronoi_cells.py``): how the wells start, how many are scattered and by which draw,
    the rounds of centring, and where the house stands, m."""

    start: Literal["scattered", "grid", "london"] = "scattered"
    count: int = Field(ge=2, le=30, default=20)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=12)
    rounds: float = Field(ge=0, le=60, default=0.0)
    house_x: float = Field(ge=0, le=1500, default=700.0)
    house_y: float = Field(ge=0, le=1500, default=700.0)


# ── the magnet with a switch ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/magnetswitch.ts``).


class MagnetswitchIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``switchable_magnet.py``): how far the upper magnet is turned from "on", degrees,
    the gap at each pole, mm, the magnets' remanence, T, and the load, kg."""

    angle_deg: float = Field(ge=0, le=180, default=0.0)
    gap_mm: float = Field(ge=0.05, le=3, default=0.2)
    remanence_t: float = Field(ge=0.2, le=1.3, default=1.2)
    load_kg: float = Field(ge=1, le=40, default=10.0)


# ── the microphone that howls ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/feedbackhowl.ts``).


class FeedbackhowlIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``audio_feedback.py``): the microphone's distance, m, the loop's gain at 1 m,
    dB, how far the microphone is turned away, degrees, its pattern, and the equipment's favourite frequency, Hz."""

    distance_m: float = Field(ge=0.25, le=6, default=0.5)
    gain_db: float = Field(ge=-12, le=12, default=0.0)
    angle_deg: float = Field(ge=0, le=180, default=0.0)
    pattern: Literal["cardioid", "omni"] = "cardioid"
    favourite_hz: float = Field(ge=1500, le=4000, default=2500.0)


# ── how a cloud charges itself ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/cloudcharge.ts``).


class CloudchargeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``thundercloud_charging.py``): the layer's temperature, °C, the charge of a touch,
    fC, soft hail's diameter, mm, and number in a cubic metre, and ice crystals in a litre."""

    temp_c: float = Field(ge=-30, le=-5, default=-20.0)
    charge_fc: float = Field(ge=5, le=50, default=20.0)
    size_mm: float = Field(ge=1, le=5, default=3.0)
    graupel_m3: float = Field(ge=50, le=1000, default=500.0)
    crystals_l: float = Field(ge=10, le=200, default=100.0)


# ── a ton of stone on water ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/granitefountain.ts``).


class GranitefountainIn(_In):
    """The page's start, bounded as the engine's ``Fountain`` (``floating_granite_ball.py``): the ball's diameter, the pump, the hand's
    push and the axis it turns the ball about."""

    diameter_m: float = Field(ge=0.6, le=2.7, default=1.0)
    flow_l_min: float = Field(ge=0, le=200, default=90.0)
    push_n: float = Field(ge=10, le=100, default=50.0)
    axis: Literal["level", "upright"] = "level"


# ── the board that roars ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/bullroarer.ts``).


class BullroarerIn(_In):
    """The page's start, bounded as the engine's ``Roarer`` (``bull_roarer.py``): the arm's turns a minute, the slat's width and the
    cord's thickness."""

    arm_rpm: float = Field(ge=60, le=120, default=90.0)
    width_mm: float = Field(ge=40, le=100, default=60.0)
    cord_mm: float = Field(ge=2, le=4, default=2.5)


# ── the calendar in the wood ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/treerings.ts``).


class TreeringsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``tree_rings.py``): a wood's rings, the years it shares with the one before,
    the weather's share, per cent, and the seed."""

    rings: int = Field(ge=60, le=160, default=120)
    overlap: int = Field(ge=30, le=100, default=60)
    share_pct: int = Field(ge=0, le=90, default=60)
    seed: int = Field(ge=1, le=999, default=7)


# ── one step, thirty-two times as much ───────────────────────────────────────
# No route: the page asks the port (``simulate/magnitude.ts``).


class MagnitudeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``earthquake_magnitude.py``): the magnitudes of the two earthquakes."""

    first: float = Field(ge=4, le=9.5, default=8.0)
    second: float = Field(ge=4, le=9.5, default=7.0)


# ── one more metre of rope round the Earth ───────────────────────────────────
# No route: the page asks the port (``simulate/ropeearth.ts``).


class RopeearthIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rope_around_earth.py``): the ball, the rope that is added, m, and how it is
    raised."""

    ball: Literal["football", "atomium", "moon", "earth", "sun"] = "earth"
    extra_m: float = Field(ge=0.001, le=10, default=1.0)
    lift: Literal["even", "point"] = "even"


# ── two squares fill a third ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pythagoras.ts``).


class PythagorasIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``water_pythagoras.py``): two sides of the triangle, cm, the angle between them, °,
    and what stands on its sides."""

    a_cm: float = Field(ge=20, le=40, default=30.0)
    b_cm: float = Field(ge=20, le=40, default=40.0)
    angle_deg: float = Field(ge=60, le=120, default=90.0)
    shape: Literal["square", "triangle", "strip"] = "square"


# ── the standing wave in the river ───────────────────────────────────────────
# No route: the page asks the port (``simulate/riverwave.ts``).


class RiverwaveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``river_wave.py``): the river's flow for each metre of its width, m²/s, its depth
    below the ramp, m, how far the ramp falls, m, and where the wave begins, m from the ramp's upper end."""

    flow_m2_s: float = Field(ge=1.5, le=3, default=2.0)
    level_m: float = Field(ge=1, le=3, default=1.5)
    ramp_m: float = Field(ge=0.6, le=1.2, default=0.8)
    front_m: float = Field(ge=0.05, le=8, default=5.0)


# ── the pop of the cork ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/corkpop.ts``).


class CorkpopIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cork_pop.py``): the bottle's temperature, °C, the gas under the cork, mL, and the
    time since the cork cleared the mouth, ms."""

    temperature_c: float = Field(ge=4, le=30, default=20.0)
    headspace_ml: float = Field(ge=15, le=35, default=25.0)
    time_ms: float = Field(ge=0, le=2, default=0.0)


# ── the bubbles that sink ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/stoutbubbles.ts``).


class StoutbubblesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sinking_bubbles.py``): the wall's lean, ° from upright, positive if the glass widens
    upwards, the bubbles' diameter, µm, and the gas's share of the beer, %."""

    angle_deg: float = Field(ge=-20, le=20, default=15.0)
    bubble_um: float = Field(ge=30, le=150, default=61.0)
    gas_percent: float = Field(ge=1, le=10, default=8.0)


# ── the hand that stands still ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/eyejump.ts``).


class EyejumpIn(_In):
    """The page's start, bounded as the engine's ``Look`` (``chronostasis.py``): how wide the eye jumps, °, how far before the jump the brain
    sets the picture back, how long the first step and the next one last, ms, and what the eye and the clock do."""

    angle_deg: float = Field(ge=5, le=55, default=22.0)
    lead_ms: float = Field(ge=0, le=120, default=50.0)
    first_ms: float = Field(ge=200, le=1600, default=1000.0)
    next_ms: float = Field(ge=500, le=1400, default=1000.0)
    way: Literal["jump", "still", "moved"] = "jump"


# ── why a brilliant sparkles ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cutdiamond.ts``).


class CutdiamondIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``brilliant_cut.py``): the pavilion's angle, the lamp's beside the vertical,
    both in degrees, and what the stone is of."""

    pavilion_deg: float = Field(ge=30, le=55, default=40.75)
    light_deg: float = Field(ge=-50, le=50, default=0.0)
    stone: Literal["diamond", "zirconia", "glass"] = "diamond"


# ── light under the ocean ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/glassfibre.ts``).


class GlassfibreIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fibre_loss.py``): the light's wavelength, nm, the cable's length, km, and how
    many amplifiers stand along it."""

    wave_nm: float = Field(ge=600, le=1700, default=1550.0)
    length_km: float = Field(ge=100, le=16_000, default=6600.0)
    amplifiers: int = Field(ge=0, le=200, default=0)


# ── the joint that jerks ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/cardanjoint.ts``).


class CardanjointIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``universal_joint.py``): the two bends, how far the middle shaft's forks are
    twisted against each other, degrees, and the drive's turns a minute."""

    first_deg: float = Field(ge=0, le=45, default=40.0)
    second_deg: float = Field(ge=0, le=45, default=40.0)
    twist_deg: float = Field(ge=0, le=90, default=0.0)
    rpm: float = Field(ge=100, le=3000, default=1000.0)


# ── the face with its eyes and mouth turned over ────────────────────────────
# No route: the page asks the port (``simulate/upsidedownface.ts``).


class UpsidedownfaceIn(_In):
    """The page's start, bounded as the engine's ``Turning`` (``thatcher_effect.py``): where the face's expression tips and how far apart on
    the two ways, degrees, how fast the face turns and how late the hand marks it."""

    centre_deg: float = Field(ge=60, le=120, default=97.0)
    overlap_deg: float = Field(ge=0, le=40, default=15.0)
    speed_deg_s: float = Field(ge=4, le=30, default=12.0)
    delay_s: float = Field(ge=0, le=1, default=0.4)


# ── the roast that goes on cooking ──────────────────────────────────────────
# No route: the page asks the port (``simulate/roast.ts``).


class RoastIn(_In):
    """The page's start, bounded as the engine's ``Roast`` (``roast_core.py``): the joint's mass, kg, the oven, °C, and the middle's
    temperature at which it comes out, °C."""

    mass_kg: float = Field(ge=0.2, le=5, default=1.5)
    oven_c: float = Field(ge=120, le=240, default=180.0)
    pull_c: float = Field(ge=45, le=65, default=50.0)


# ── the word that helps its letter ───────────────────────────────────────────
# No route: the page asks the port (``simulate/wholewords.ts``).


class WholewordsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``word_superiority.py``): what is shown, after how many cycles the mask comes,
    and how strongly words excite their letters."""

    kind: Literal["word", "near", "jumble", "alone"] = "word"
    mask_at: int = Field(ge=1, le=40, default=15)
    feedback: float = Field(ge=0, le=0.3, default=0.3)


# ── the line behind the bar ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/brokenline.ts``).


class BrokenlineIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``poggendorff.py``): the line's angle to the bar's edge, the bar's width in
    the drawing's units, and by how much the eye turns the hidden piece."""

    angle_deg: float = Field(ge=30, le=70, default=45.0)
    width: float = Field(ge=20, le=100, default=60.0)
    turn_deg: float = Field(ge=-5, le=15, default=7.0)


# ── one gram of antimatter ──────────────────────────────────────────────────
# No route: the page asks the port (``simulate/antimatter.ts``).


class AntimatterIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``annihilation_energy.py``): the antimatter's mass as a power of ten of a gram, what it
    is, and the share that an imagined power station turns into electricity, %."""

    power: float = Field(ge=-12, le=0, default=0.0)
    kind: Literal["positrons", "antihydrogen"] = "positrons"
    turned_pct: float = Field(ge=10, le=100, default=33.0)


# ── did it push ──────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/causality.ts``).


class CausalityIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``causal_launch.py``): the red ball's wait after the touch, ms, the angle at which it
    leaves, degrees, and the group that judges, by its share of direct pushes, percent."""

    wait_ms: float = Field(ge=0, le=270, default=100.0)
    angle_deg: float = Field(ge=0, le=60, default=0.0)
    group: Literal[2, 25, 75] = 2


# ── which one is Bouba? ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/boubakiki.ts``).


class BoubakikiIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bouba_kiki.py``): how many were asked, how many of them placed the words as
    expected, the chance of guessing one person's answer; and the seed of the first game."""

    people: int = Field(ge=1, le=100, default=20)
    matches: int = Field(ge=0, le=100, default=13)
    chance: float = Field(ge=0.25, le=0.5, default=0.5)
    seed: int = Field(ge=0, le=4294967295, default=3034)


# ── the fingerprint of a text ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/hashing.ts``).


class HashingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``hash_avalanche.py``): the text and the changed one, after how many rounds one
    looks, and to how many bits the fingerprint is cut for the search."""

    text: str = Field(max_length=55, default="Staunlabor")
    changed: str = Field(max_length=55, default="Staunlabos")
    rounds: int = Field(ge=0, le=64, default=64)
    short_bits: int = Field(ge=4, le=12, default=12)


# ── one knob between beat and chaos ──────────────────────────────────────────
# No route: the page asks the port (``simulate/perioddoubling.ts``).


class PerioddoublingIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``logistic_map.py``): where the knob stands, the growth factor r."""

    growth: float = Field(ge=2.4, le=4, default=2.8)


# ── white is not a pure light ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/newtonprism.ts``).


class NewtonprismIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``prism_dispersion.py``): what stands behind the first prism, the wavelength in
    the middle of the slit or the stick, nm, and its width, mm."""

    arrangement: Literal["fan", "again", "joined", "without"] = "fan"
    nm: float = Field(ge=400, le=700, default=550.0)
    width_mm: float = Field(ge=1, le=40, default=2.0)


# ── the mill that turns the wrong way ────────────────────────────────────────
# No route: the page asks the port (``simulate/lightmill.ts``).


class LightmillIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``crookes_radiometer.py``): the air's pressure, Pa, the light, W/m², by how much
    the black side is warmer in full sun, K, a vane's diameter, mm, and the bearing's torque, nN·m."""

    pressure_pa: float = Field(ge=0.001, le=1000, default=3.0)
    light_w_m2: float = Field(ge=0, le=1000, default=1000.0)
    gap_k: float = Field(ge=0.1, le=5, default=0.5)
    vane_mm: float = Field(ge=6, le=30, default=15.0)
    friction_nnm: float = Field(ge=0, le=3, default=1.0)


# ── rock, paper, scissors against a notebook ─────────────────────────────────
# No route: the page asks the port (``simulate/rockpaper.ts``).


class RockpaperIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rock_paper_scissors.py``): the stand-in's habit, %, and the seed of all lots."""

    habit_pct: int = Field(ge=0, le=100, default=50)
    seed: int = Field(ge=0, le=4294967295, default=2018)


# ── a person on a light bulb's power ────────────────────────────────────────
# No route: the page asks the port (``simulate/candlepower.ts``).


class CandlepowerIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``human_power.py``): sex, from which age the equation holds, mass, kg, the time of
    day, h, the hours of housework, walking and running, and how many such people sit in the hall."""

    sex: Literal["female", "male"] = "male"
    age_from: Literal[18, 30, 60] = 30
    mass_kg: float = Field(ge=40, le=120, default=70.0)
    hour: float = Field(ge=0, le=24, default=22.0)
    house_h: float = Field(ge=0, le=7, default=3.0)
    walk_h: float = Field(ge=0, le=4, default=1.0)
    run_h: float = Field(ge=0, le=3, default=0.5)
    people: int = Field(ge=1, le=400, default=200)


# ── a cogwheel times the light ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/lightcogwheel.ts``).


class LightcogwheelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fizeau_wheel.py``): the wheel's turns a second, the way to the mirror in km, and
    the wheel's teeth."""

    turns: float = Field(ge=1, le=90, default=6.0)
    distance_km: float = Field(ge=1, le=25, default=8.633)
    teeth: int = Field(ge=100, le=1000, default=720)


# ── why clouds are flat below ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/cloudform.ts``).


class CloudformIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cloud_base.py``): the ground air's temperature and dew point, °C, how much
    higher the dew point is over the lake, K, and how high the bubbles have risen, m."""

    temp_c: float = Field(ge=5, le=35, default=25.0)
    dew_c: float = Field(ge=0, le=25, default=15.0)
    lake_k: float = Field(ge=0, le=5, default=0.0)
    height_m: float = Field(ge=0, le=5000, default=2700.0)


# ── chance with stripes ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/badrandom.ts``).


class BadrandomIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bad_random.py``): the machine, its first number, an odd one, how many
    points, and the look, degrees."""

    machine: Literal["randu", "minstd", "tiny"] = "randu"
    seed: int = Field(ge=1, le=2_147_483_645, default=1)
    points: int = Field(ge=200, le=4000, default=2000)
    yaw_deg: float = Field(ge=0, le=360, default=20.0)
    tilt_deg: float = Field(ge=0, le=90, default=15.0)


# ── when the water gets through ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/percolate.ts``).


class PercolateIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``percolation.py``): the pores' share, the cells along a side, and the
    draw."""

    open: float = Field(ge=0, le=1, default=0.59)
    side: int = Field(ge=3, le=60, default=40)
    seed: int = Field(ge=0, le=4_294_967_295, default=888)


# ── good odds, too much staked ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/howmuchbet.ts``).


class HowmuchbetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``kelly_criterion.py``): the chance to win a toss and the share staked, %,
    the tosses played and the seed of the players' luck."""

    chance_pct: int = Field(ge=51, le=65, default=60)
    share_pct: int = Field(ge=0, le=100, default=50)
    tosses: int = Field(ge=0, le=300, default=0)
    seed: int = Field(ge=0, le=4_294_967_295, default=1956)


# ── counting an area ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/pegboard.ts``).


class PegboardIn(_In):
    """The page's start, as the engine's ``Setup`` (``pick_theorem.py``): which shape the band shows, and what is drawn into it."""

    shape: Literal["fish", "star", "splinter", "frame", "round"] = "fish"
    look: Literal["nails", "halves", "turns"] = "nails"


# ── twenty tests, one hit ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/twentytests.ts``).


class TwentytestsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``multiple_testing.py``): how many colours are tested, how often chance may pass
    the line, %, whether the line is Bonferroni's, and the draw's seed."""

    tests: int = Field(ge=1, le=100, default=20)
    level_pct: Literal[10, 5, 1] = 5
    corrected: bool = False
    seed: int = Field(ge=0, le=9999, default=7189)


# ── the crane's magnet, on and off ──────────────────────────────────────────
# No route: the page asks the port (``simulate/electromagnet.ts``).


class ElectromagnetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``lifting_magnet.py``): the current, A, the winding's turns, the gap at each
    pole, mm, and the car's mass, kg."""

    current_a: float = Field(ge=0, le=60, default=30.0)
    turns: float = Field(ge=100, le=1000, default=500.0)
    gap_mm: float = Field(ge=0, le=40, default=20.0)
    car_kg: float = Field(ge=500, le=3000, default=1200.0)


# ── the shot starts above the shoulder ──────────────────────────────────────
# No route: the page asks the port (``simulate/shotput.ts``).


class ShotputIn(_In):
    """The page's start, bounded as the engine's ``Put`` (``shot_put_angle.py``): who puts, what of him is reckoned with, how steeply,
    degrees, and his force in percent of the fitted one."""

    athlete: Literal["first", "second", "third", "fourth", "fifth"] = "first"
    counts: Literal["ground", "shoulder", "weight", "body"] = "body"
    angle_deg: float = Field(ge=15, le=55, default=45.0)
    force_pct: float = Field(ge=80, le=120, default=100.0)


# ── the flower drawn by a cogwheel ──────────────────────────────────────────
# No route: the page asks the port (``simulate/spirograph.ts``).


class SpirographIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``spirograph.py``): the teeth of the ring and of the wheel, and how far the pen's
    hole is from the wheel's middle, in hundredths of its radius."""

    ring_teeth: int = Field(ge=90, le=120, default=96)
    wheel_teeth: int = Field(ge=20, le=84, default=60)
    hole_pct: float = Field(ge=0, le=100, default=70.0)


# ── four pieces and a hole ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/missingsquare.ts``).


class MissingsquareIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``curry_triangle.py``): which of the six figures, its width on paper, cm, and which
    way the pieces are laid."""

    size: int = Field(ge=4, le=9, default=6)
    width_cm: float = Field(ge=10, le=60, default=26.0)
    laid: Literal["full", "gap"] = "full"


# ── the crack before the shot ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/gunshot.ts``).


class GunshotIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bullet_crack.py``): the microphone, m along the bullet's way and m beside it, the
    bullet's speed at the muzzle, m/s, the air's temperature, °C, and whether it brakes the bullet."""

    along_m: float = Field(ge=5, le=1000, default=400.0)
    beside_m: float = Field(ge=0, le=200, default=20.0)
    muzzle_m_s: float = Field(ge=300, le=1000, default=840.0)
    temperature_c: float = Field(ge=-20, le=40, default=20.0)
    air: Literal["brakes", "even"] = "brakes"


# ── who can give blood to whom ───────────────────────────────────────────────
# No route: the page asks the port (``simulate/bloodtype.ts``).


class BloodtypeIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``abo_groups.py``): what the parents carry, who is given what, and how common the
    forms A and B of the gene are, %."""

    mother: Literal["AA", "AO", "BB", "BO", "AB", "OO"] = "AO"
    father: Literal["AA", "AO", "BB", "BO", "AB", "OO"] = "BO"
    receiver: Literal["O", "A", "B", "AB"] = "O"
    product: Literal["cells", "plasma"] = "cells"
    a_pct: float = Field(ge=1, le=60, default=28.8)
    b_pct: float = Field(ge=1, le=39, default=7.3)


# ── to tokyo by way of greenland? ───────────────────────────────────────────
# No route: the page asks the port (``simulate/shortestflight.ts``).


class ShortestflightIn(_In):
    """The page's start, bounded as the engine's ``Flight`` (``great_circle.py``): two towns, degrees north and east, and the latitude at
    which the finger holds the string between them."""

    start_lat: float = Field(ge=-70, le=70)
    start_lon: float = Field(ge=-180, le=180)
    goal_lat: float = Field(ge=-70, le=70)
    goal_lon: float = Field(ge=-180, le=180)
    finger_deg: float = Field(ge=-80, le=80, default=41.9)


# ── why the hare does not sink in ────────────────────────────────────────────
# No route: the page asks the port (``simulate/snowshoe.ts``).


class SnowshoeIn(_In):
    """The page's start, bounded as the engine's ``Walk`` (``snowshoe_pressure.py``): who steps on the snow, how many times larger its soles
    are, the snow's density, kg/m³, and its depth, cm."""

    walker: Literal["person", "lynx", "coyote", "wolf", "caribou", "deer", "moose"] = "person"
    sole: float = Field(ge=1, le=6, default=1.0)
    density: float = Field(ge=50, le=400, default=150.0)
    depth_cm: float = Field(ge=10, le=100, default=60.0)


# ── a sheet of paper carries a book ─────────────────────────────────────────
# No route: the page asks the port (``simulate/corrugated.ts``).


class CorrugatedIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``folded_paper.py``): the folded sheet's walls, how steeply they lean, the gap,
    the load in its middle, g, and the paper's weight, g/m²."""

    walls: int = Field(ge=6, le=80, default=20)
    angle_deg: float = Field(ge=0, le=80, default=60.0)
    span_mm: float = Field(ge=100, le=280, default=200.0)
    load_g: float = Field(ge=0, le=2000, default=500.0)
    grammage: float = Field(ge=60, le=160, default=80.0)


# ── the ground that turns to soup ────────────────────────────────────────────
# No route: the page asks the port (``simulate/liquefaction.ts``).


class LiquefactionIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``soil_liquefaction.py``): the jolt as a share of gravity, the magnitude, the water
    table's depth, m, the blows for a foot of sand and the depth looked at, m."""

    accel_g: float = Field(ge=0.05, le=0.6, default=0.162)
    magnitude: float = Field(ge=5.5, le=9, default=7.6)
    water_m: float = Field(ge=0, le=6, default=2.0)
    blows: float = Field(ge=3, le=32, default=6.8)
    depth_m: float = Field(ge=0.5, le=12, default=3.8)


# ── the zip ─────────────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/zipper.ts``).


class ZipperIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``zip_fastener.py``): the radius the slider bends the tapes to, the knob's height and
    its reach, mm; the slider's angle, degrees; the pull across on each tape, N; how much is closed, mm; size, material, a missing tooth."""

    bend_mm: float = Field(ge=5, le=60, default=8.0)
    knob_mm: float = Field(ge=0.15, le=1, default=0.5)
    reach_mm: float = Field(ge=2, le=5, default=3.0)
    angle_deg: float = Field(ge=10, le=35, default=25.0)
    side_n: float = Field(ge=0, le=60, default=20.0)
    closed_mm: float = Field(ge=0, le=40, default=20.0)
    size: Literal["3", "5", "8", "10"] = "5"
    kind: Literal["brass", "coil"] = "brass"
    missing: Literal["none", "one"] = "none"


# ── blue without a dye ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/morpho.ts``).


class MorphoIn(_In):
    """The page's start, bounded as the engine's ``Wing`` (``morpho_blue.py``): the refractive index of what fills the gaps, a gap's width, nm,
    the light's slant, degrees, and how many layers there are."""

    index: float = Field(ge=1, le=1.56, default=1.0)
    gap_nm: float = Field(ge=80, le=200, default=142.0)
    tilt_deg: float = Field(ge=0, le=60, default=0.0)
    layers: int = Field(ge=1, le=12, default=8)


# ── grey below, sun above ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/valleyfog.ts``).


class ValleyfogIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``temperature_inversion.py``): the month, how far the evening's air is above its dew
    point, K, the shares of the light the fog throws back and of the width the floor has, and the time since the first sunset, h."""

    month: Literal[9, 10, 11, 12, 1, 2] = 10
    gap_k: float = Field(ge=1, le=10, default=4.0)
    albedo: float = Field(ge=0.4, le=0.9, default=0.75)
    floor_share: float = Field(ge=0.2, le=1, default=0.3)
    hours: float = Field(ge=0, le=72, default=0.0)


# ── the giant at the end of the corridor ──────────────────────────────────────
# No route: the page asks the port (``simulate/corridor.ts``).


class CorridorIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ponzo_corridor.py``): how far away the drawing puts the far figure,
    and how much of that depth the eye goes along with."""

    far_m: float = Field(ge=3, le=9, default=9.0)
    index: float = Field(ge=0, le=1, default=0.14)


# ── columns nobody carved ────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/basaltcolumns.ts``).


class BasaltcolumnsIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``columnar_jointing.py``): the material, how wide its columns are, m (starch's
    a hundredth of lava's: the engine holds each to its own), how often the cracks have advanced, and by which draw the ground first broke."""

    material: Literal["lava", "starch"] = "lava"
    width_m: float = Field(ge=0.001, le=2, default=0.5)
    striae: int = Field(ge=0, le=130, default=0)
    seed: int = Field(ge=0, le=0xFFFFFFFF, default=89)


# ── bacteria that wait for company ───────────────────────────────────────────
# No route: the page asks the port (``simulate/quorum.ts``).


class QuorumIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quorum_sensing.py``): bacteria in the cube, how many times an hour its water is
    exchanged, how many times the basic rate a switched-on one makes on top of it, and whether they multiply."""

    cells: float = Field(ge=0.1, le=1000, default=1.0)
    loss_h: float = Field(ge=0, le=5, default=1.0)
    feedback: float = Field(ge=0, le=20, default=9.0)
    grows: bool = True


# ── the Brazil nut in the shaken jar ─────────────────────────────────────────
# No route: the page asks the port (``simulate/brazilnut.ts``).


class BrazilnutIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``shaken_nuts.py``): the nut's width and how high a shake lifts, both in grain
    widths, and the draw."""

    size: float = Field(ge=1, le=4, default=3.0)
    lift: float = Field(ge=0.25, le=2, default=1.0)
    seed: int = Field(ge=0, le=4294967295, default=1)


# ── counting fish without catching them all ──────────────────────────────────
# No route: the page asks the port (``simulate/capturefish.ts``).


class CapturefishIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``capture_recapture.py``): the fish in the lake, those marked, those in the
    second net, how many times as readily a marked fish is caught, the marks lost, %, and the seed of the nets."""

    fish: int = Field(ge=200, le=2000, default=1000)
    marked: int = Field(ge=20, le=500, default=100)
    caught: int = Field(ge=20, le=500, default=100)
    ready: float = Field(ge=0.25, le=2, default=1.0)
    lost_pct: float = Field(ge=0, le=50, default=0.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=22)


# ── why leaves are green ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/greenleaf.ts``).


class GreenleafIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``leaf_colour.py``): chlorophyll and carotenoids, µg on a cm² of leaf."""

    chlorophyll: float = Field(ge=0, le=100, default=40.0)
    carotenoids: float = Field(ge=0, le=30, default=10.0)


# ── a swing door and a revolving door ────────────────────────────────────────
# No route: the page asks the port (``simulate/revolvingdoor.ts``).


class RevolvingdoorIn(_In):
    """The page's start, as the engine's ``Setup`` (``revolving_door.py``): the cold outside, people a minute, how long the swing door stands open, how
    high up the stairwell is open (0 for not at all), and the revolving door's turns a minute."""

    outside_c: float = Field(0.0, ge=-20, le=15)
    people_min: float = Field(5.0, ge=1, le=20)
    hold_s: float = Field(2.0, ge=0, le=30)
    shaft_m: float = Field(20.0, ge=0, le=60)
    rpm: float = Field(5.0, ge=2, le=10)


# ── why the ruby is red ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/ruby.ts``).


class RubyIn(_In):
    """The page's start, bounded as the engine's ``Stone`` (``crystal_colour.py``): the crystal, the field round its chromium, eV, how many of
    a thousand aluminium places hold chromium, the way through it, mm, and the lamp."""

    host: Literal["corundum", "beryl"] = "corundum"
    field_ev: float = Field(2.23, ge=1.95, le=2.35)
    per_thousand: float = Field(10.0, ge=0, le=20)
    thick_mm: float = Field(5.0, ge=1, le=10)
    light: Literal["daylight", "bulb"] = "daylight"


# ── a thousand million heartbeats ────────────────────────────────────────────
# No route: the page asks the port (``simulate/billionbeats.ts``).


BillionbeatsAnimal = Literal[
    "shrew",
    "mouse",
    "guineapig",
    "cat",
    "sloth",
    "human",
    "dog",
    "donkey",
    "dromedary",
    "orca",
    "elephant",
    "bluewhale",
    "fowl",
]


class BillionbeatsIn(_In):
    """The page's start, bounded as the engine's ``Race`` (``lifetime_heartbeats.py``): two animals born together, of those the page names, and
    the years since."""

    one: BillionbeatsAnimal = "shrew"
    other: BillionbeatsAnimal = "bluewhale"
    years: float = Field(ge=0, le=122.5, default=0.0)


# ── as many males as females ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/evensexes.ts``).


class EvensexesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``fisher_sex_ratio.py``): the males of the first generation, %, the cost of a son
    in daughters, the males that become fathers, %, and the seed of all lots."""

    start_pct: int = Field(ge=5, le=95, default=20)
    cost: float = Field(ge=0.5, le=3, default=1.0)
    fathers_pct: int = Field(ge=2, le=100, default=10)
    seed: int = Field(ge=0, le=4294967295, default=1960)


# ── steering eight minutes late ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/delayedrover.ts``).


class DelayedroverIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``signal_delay.py``): where the rover drives, the day from noon of 1 January 2000,
    the rover's speed, cm/s, and how far ahead its camera makes out a rock, m."""

    place: Literal["mars", "moon"] = "mars"
    day: int = Field(ge=9497, le=13149, default=9856)
    speed_cm_s: float = Field(ge=0.1, le=10, default=4.2)
    sight_m: float = Field(ge=5, le=50, default=15.0)


# ── two bodies about their common point ──────────────────────────────────────
# No route: the page asks the port (``simulate/dancingpair.ts``).


class DancingpairIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``barycentre.py``): the pair, the lighter body's mass as a share of the heavier
    one's, and the distance as a share of the real one."""

    pair: Literal["pluto", "moon", "jupiter", "earth"] = "pluto"
    ratio: float = Field(ge=1e-6, le=1, default=0.12205)
    distance: float = Field(ge=0.25, le=4, default=1.0)


# ── how long a password holds ────────────────────────────────────────────────
# No route: the page asks the port (``simulate/password.ts``), and no password is ever asked for.


class PasswordIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``password_entropy.py``): the set the characters are drawn from and their
    number, the number of drawn words, the digits at the habit's end, and the thief's guesses a second."""

    kind: Literal["digits", "lower", "lower_digits", "letters_digits", "all"] = "all"
    length: int = Field(ge=4, le=16, default=8)
    words: int = Field(ge=1, le=8, default=5)
    digits: int = Field(ge=0, le=4, default=1)
    rate: float = Field(ge=1e3, le=1e14, default=21.9755e9)


# ── shooting stars from one point ────────────────────────────────────────────
# No route: the page asks the port (``simulate/meteorradiant.ts``).


class MeteorradiantIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``meteor_radiant.py``): hours from solar midnight, the way one looks, °, the
    faintest star one sees, and whether the meteors fly side by side."""

    hours: float = Field(ge=-3, le=3, default=2.0)
    look_deg: float = Field(ge=0, le=360, default=50.0)
    limit_mag: float = Field(ge=3, le=6.5, default=6.5)
    flight: Literal["parallel", "any"] = "parallel"


# ── the highest possible mountain ────────────────────────────────────────────
# No route: the page asks the port (``simulate/highestmountain.ts``).


class HighestmountainIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``mountain_height_limit.py``): the height piled up, km, gravity, m/s², and the
    rock's strength, MPa."""

    height: float = Field(ge=1, le=60, default=3.0)
    gravity: float = Field(ge=1, le=12, default=9.82)
    strength: float = Field(ge=10, le=300, default=100.0)


# ── one litre becomes seven hundred ──────────────────────────────────────────
# No route: the page asks the port (``simulate/liquidnitrogen.ts``).


class LiquidnitrogenIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``liquid_nitrogen.py``): the nitrogen, L, the flowers dipped, a petal's and a
    stem's thickness, mm, the room, m³, and the time since the dip, s."""

    litres: float = Field(ge=0.3, le=10, default=1.0)
    flowers: int = Field(ge=1, le=5, default=1)
    petal_mm: float = Field(ge=0.1, le=1, default=0.3)
    stem_mm: float = Field(ge=2, le=6, default=5.0)
    room_m3: float = Field(ge=5, le=100, default=30.0)
    seconds: float = Field(ge=0, le=90, default=0.0)


# ── water that boils while it freezes ────────────────────────────────────────
# No route: the page asks the port (``simulate/triplepoint.ts``).


class TriplepointIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``triple_point.py``): the water, g, its temperature, °C, the heat let in
    from the room, W/K, and whether the valve to the pump is open."""

    water_g: float = Field(ge=5, le=50, default=10.0)
    celsius: float = Field(ge=5, le=60, default=20.0)
    leak_w_k: float = Field(ge=0, le=1, default=0.2)
    pump: bool = True


# ── the paper plane and its nose weight ──────────────────────────────────────
# No route: the page asks the port (``simulate/paperplane.ts``).


class PaperplaneIn(_In):
    """The page's start, bounded as the engine's ``Throw`` (``paper_plane.py``): the clip on the front edge, g, how fast the hand lets go,
    m/s, and which way, degrees above the level."""

    clip_g: float = Field(ge=0, le=1.5, default=0.5)
    speed_m_s: float = Field(ge=1, le=5, default=2.0)
    launch_deg: float = Field(ge=-30, le=30, default=0.0)


# ── the thread in the pipe tears ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/inkthread.ts``).


class InkthreadIn(_In):
    """The page's start, bounded as the engine's ``Flow`` (``pipe_transition.py``): the pipe's width, mm, the water's mean speed, m/s, its
    temperature, °C, and how it comes in."""

    width_mm: float = Field(ge=5, le=50, default=20.0)
    speed_m_s: float = Field(ge=0.02, le=1, default=0.05)
    water_c: float = Field(ge=10, le=50, default=20.0)
    inflow: Literal["ordinary", "calm"] = "ordinary"


# ── the wall that is suddenly gone ───────────────────────────────────────────
# No route: the page asks the port (``simulate/dambreak.ts``).


class DambreakIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``dam_break.py``): the water's depth behind the wall, m, the ground's drag
    coefficient, and how far below the wall the measuring pole stands, m."""

    depth_m: float = Field(ge=10, le=50, default=20.0)
    drag: float = Field(ge=0, le=0.01, default=0.005)
    place_m: float = Field(ge=20, le=200, default=150.0)


# ── the bent paper clip ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/paperclip.ts``).


class PaperclipIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``metal_fatigue.py``): how far the wire is bent from straight, its thickness, the
    length that the bend takes up, and whether it is bent to either side or to one and straight again."""

    angle_deg: float = Field(ge=10, le=90, default=90.0)
    wire_mm: float = Field(ge=0.5, le=1.6, default=1.0)
    length_mm: float = Field(ge=4, le=20, default=6.0)
    sides: Literal["both", "one"] = "both"


# ── the Catherine wheel ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/firewheel.ts``).


class FirewheelIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rocket_wheel.py``): how many of the two rockets burn, one's thrust and how
    long it burns, the wheel's radius, its bar's thickness, the pin's friction and the air's density, naught for none."""

    rockets: int = Field(ge=1, le=2, default=2)
    thrust_n: float = Field(ge=0.1, le=5, default=0.3)
    burn_s: float = Field(ge=1, le=12, default=8.0)
    radius_m: float = Field(ge=0.1, le=1, default=0.3)
    bar_mm: float = Field(ge=0, le=30, default=10.0)
    friction_mnm: float = Field(ge=0, le=200, default=5.0)
    air_kg_m3: float = Field(ge=0, le=1.3, default=1.2)


# ── Venus as a crescent ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/venusphases.ts``).


class VenusphasesIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``venus_phases.py``): the day, counted from the one on which Venus is nearest, and the
    picture of the world."""

    day: float = Field(ge=-292, le=292, default=-200.0)
    world: Literal["around", "below", "beyond"] = "around"


# ── the wire that remembers ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/memorywire.ts``).


class MemorywireIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``shape_memory.py``): how far the wire is bent, degrees, how warm it is then and how
    warm the water is, °C, and by how much the alloy's four temperatures are moved, K."""

    angle_deg: float = Field(ge=5, le=270, default=180.0)
    bend_c: float = Field(ge=0, le=40, default=20.0)
    bath_c: float = Field(ge=20, le=80, default=60.0)
    shift_k: float = Field(ge=-32, le=0, default=0.0)


# ── why ice cream is creamy ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/icecream.ts``).


class IcecreamIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``ice_cream.py``): the sugar in the mix, g in 100 g, the air beaten in, % of the
    mix's volume, the ice crystals' size at the start, µm, the warmest hours of every day, °C, and the days gone by."""

    sugar: float = Field(ge=8, le=20, default=12.0)
    overrun: float = Field(ge=10, le=120, default=100.0)
    start_um: float = Field(ge=20, le=70, default=30.0)
    warm_c: float = Field(ge=-15, le=-5, default=-5.0)
    days: float = Field(ge=0, le=28, default=0.0)


# ── the skin as a screen ─────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/camouflage.ts``).


class CamouflageIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``cuttlefish_skin.py``): how far the yellow, red and brown dots are open, per cent,
    and the ground."""

    yellow: float = Field(ge=0, le=100, default=0.0)
    red: float = Field(ge=0, le=100, default=0.0)
    brown: float = Field(ge=0, le=100, default=0.0)
    ground: Literal["sand", "gravel", "rock", "weed"] = "gravel"


# ── how often one hits us ───────────────────────────────────────────────────
# No route: the page asks the port (``simulate/impactodds.ts``).


class ImpactoddsIn(_In):
    """The page's start, bounded as the engine's ``Watch`` (``impact_rate.py``): the body one asks about, m, the years one waits, and which draw
    of the hits."""

    size_m: float = Field(ge=2, le=10_000, default=60.0)
    years: float = Field(ge=1, le=1e8, default=80.0)
    seed: int = Field(ge=0, le=4_294_967_295, default=1908)


# ── north was once in the south ──────────────────────────────────────────────
# No route: the page asks the port (``simulate/polereversal.ts``).


class PolereversalIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``rikitake_dynamo.py``): the ridge's speed, mm a year, the ship's distance from it,
    km, and by how much the second disc turns more slowly."""

    rate_mm: float = Field(ge=10, le=150, default=25.0)
    ship_km: float = Field(ge=0, le=450, default=30.0)
    apart: float = Field(ge=0, le=8, default=3.75)


# ── the bird that sings with two voices ──────────────────────────────────────
# No route: the page asks the port (``simulate/birdduet.ts``).


class BirdduetIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``bird_syrinx.py``): both sides at once or one after the other, and which are
    open; each side's pitch at the start, Hz, and its glide, semitones; the shared glide's ends and the pitch of the change, Hz."""

    way: Literal["duet", "relay"] = "duet"
    open: Literal["both", "left", "right"] = "both"
    left_hz: float = Field(ge=500, le=4000, default=1500.0)
    left_glide: float = Field(ge=-12, le=12, default=5.0)
    right_hz: float = Field(ge=500, le=4000, default=3000.0)
    right_glide: float = Field(ge=-12, le=12, default=-4.0)
    high_hz: float = Field(ge=5000, le=8000, default=7000.0)
    low_hz: float = Field(ge=1000, le=3000, default=2000.0)
    switch_hz: float = Field(ge=3200, le=4800, default=3750.0)


# ── one line, and the country goes dark ──────────────────────────────────────
# No route: the page asks the port (``simulate/blackout.ts``).


class BlackoutIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``grid_cascade.py``): the grid, how its reserve is spread, the consumption
    and the reserve as shares, the line that drops out (0 for none) and whether the control room acts."""

    grid: Literal["country", "ring"] = "country"
    rule: Literal["even", "rule"] = "even"
    use: float = Field(ge=0.3, le=1, default=1.0)
    reserve: float = Field(ge=0, le=3, default=0.2)
    cut: int = Field(ge=0, le=14, default=0)
    acts: bool = False


# ── the ball in the moving train ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/movingtrain.ts``).


class MovingtrainIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``galilean_relativity.py``): the train's speed as the ball is let go, what it does
    from then on and how hard, and the ball's height over the floor."""

    speed_km_h: float = Field(ge=0, le=300, default=100.0)
    ride: Literal["steady", "brakes", "gains"] = "steady"
    change_m_s2: float = Field(ge=0.2, le=3, default=1.15)
    height_m: float = Field(ge=0.5, le=2, default=1.5)


# ── pins that are music ──────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/musicbox.ts``).


class MusicboxIn(_In):
    """The page's start, bounded as the engine's ``Box`` (``music_box.py``): a turn of the drum and how long a tooth must be left alone, s,
    whether a note may have spare teeth; and which of the page's tunes stands on the drum."""

    turn_s: float = Field(ge=8, le=30, default=15.0)
    rest_s: float = Field(ge=0.25, le=1.5, default=1.0)
    spare: bool = True
    tune: Literal["twinkle", "jacques", "scale", "roll"] = "twinkle"


# ── the three kinds of lever ─────────────────────────────────────────────────
# No route: the page asks the port (``simulate/levers.ts``).


class LeversIn(_In):
    """The page's start, bounded as the engine's ``Lever`` (``lever_classes.py``): whether the load is across the joint, hand and load from
    it, cm, and the hand's force, N, and way, mm, on each arm."""

    across: bool = False
    hand_cm: float = Field(ge=3, le=20, default=14.0)
    load_cm: float = Field(ge=1, le=20, default=3.5)
    hand_n: float = Field(ge=1, le=300, default=70.0)
    way_mm: float = Field(ge=1, le=10, default=8.0)


# ── the steam that works on after it is shut off ─────────────────────────────
# No route: the page asks the port (``simulate/steamlocomotive.ts``).


class SteamlocomotiveIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``steam_engine_cutoff.py``): when the valve shuts, per cent of the stroke, the
    fresh steam's pressure, bar, the clearance, per cent of the stroke's volume, and the back pressure, bar."""

    cutoff_pct: float = Field(ge=10, le=100, default=30.0)
    pressure_bar: float = Field(ge=7, le=17, default=14.8)
    clearance_pct: float = Field(ge=0, le=15, default=11.0)
    back_bar: float = Field(ge=0, le=1.5, default=1.2)


# ── the float that reads the sugar ───────────────────────────────────────────
# No route: the page asks the port (``simulate/hydrometer.ts``).


class HydrometerIn(_In):
    """The page's start, bounded as the engine's ``Dip`` (``hydrometer.py``): the sugar in the juice, g/L, the stem's width, mm, and the
    temperature of both liquids, °C."""

    sugar_g_l: float = Field(ge=120, le=300, default=180.0)
    stem_mm: float = Field(ge=4, le=10, default=6.0)
    celsius: float = Field(ge=10, le=30, default=20.0)


# ── the machine that never writes A for A ────────────────────────────────────
# No route: the page asks the port (``simulate/enigma.ts``).


class EnigmaIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``enigma_machine.py``): the rotors from left to right, the letters in their
    windows, the plugboard's cables, what was typed; the message, the guessed word and the place it is laid at."""

    rotors: str = Field(pattern=r"^[1-5]{3}$", default="123")
    start: str = Field(pattern=r"^[A-Z]{3}$", default="AAA")
    cables: int = Field(ge=0, le=10, default=10)
    text: str = Field(pattern=r"^[A-Z]{0,60}$", default="AAAAA")
    message: Literal["own", "textbook"] = "own"
    crib: str = Field(pattern=r"^[A-Z]{0,25}$", default="KEINEBESONDERENEREIGNISSE")
    place: int = Field(ge=0, le=68, default=0)


# ── four weights for forty loads ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/fourweights.ts``).


class FourweightsIn(_In):
    """The page's start, the engine's ``Weighing`` (``balanced_ternary.py``): the load on the left pan, kg, the four weights, kg, and where
    each stands: 1 on the right pan, -1 beside the load, 0 aside."""

    load_kg: int = Field(ge=1, le=40, default=5)
    weights: list[int] = Field(min_length=4, max_length=4, default=[1, 3, 9, 27])
    places: list[int] = Field(min_length=4, max_length=4, default=[0, 0, 0, 0])


# ── seventeen numbers are enough ─────────────────────────────────────────────
# No route: the page asks the port (``simulate/sudoku.ts``).


class SudokuIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``sudoku_search.py``): the clues line by line, a dot for an empty cell, and the way
    the search takes."""

    clues: str = Field(
        pattern=r"^[.1-9]{81}$",
        default="4.....8.5.3..........7......2.....6.....8.4......1.......6.3.7.5..2.....1.4......",
    )
    way: Literal["turn", "fewest", "think"] = "think"


# ── four propellers, four motions ────────────────────────────────────────────
# No route: the page asks the port (``simulate/drone.ts``).


class DroneIn(_In):
    """The page's start, bounded as the engine's ``Setup`` (``quadcopter.py``): the order's tilt forward and to the right, degrees, its turn,
    degrees a second, and its climb, m/s²; the controller's brake, 1/s; and whether a gust comes."""

    pitch_deg: float = Field(ge=-20, le=20, default=15.0)
    roll_deg: float = Field(ge=-20, le=20, default=0.0)
    turn_deg_s: float = Field(ge=-90, le=90, default=0.0)
    climb_m_s2: float = Field(ge=-2, le=2, default=0.0)
    brake: float = Field(ge=0, le=20, default=10.0)
    air: Literal["gust", "calm"] = "gust"


# ── standing on eggs ─────────────────────────────────────────────────────────
# No route: the page asks the port (``simulate/eggstrength.ts``).


class EggstrengthIn(_In):
    """The page's start, bounded as the engine's ``Egg`` (``egg_shell_load.py``): who presses, the shell's thickness, the radius of its
    curve, the width of the pressed spot, the force on one egg, the person and the eggs."""

    way: Literal["stand", "press", "peck"] = "stand"
    thickness_mm: float = Field(ge=0.25, le=0.5, default=0.38)
    radius_mm: float = Field(ge=14, le=40, default=18.0)
    spot_mm: float = Field(ge=0.5, le=3, default=1.0)
    force_n: float = Field(ge=0, le=200, default=10.0)
    person_kg: float = Field(ge=20, le=120, default=75.0)
    eggs: int = Field(ge=6, le=60, default=24)


class ExperimentsDefaultsOut(_Out):
    sphere: SphereIn
    spirograph: SpirographIn
    gunshot: GunshotIn
    delayedrover: DelayedroverIn
    drone: DroneIn
    sudoku: SudokuIn
    boubakiki: BoubakikiIn
    brazilnut: BrazilnutIn
    coil: CoilExhibitIn
    platform: PlatformExhibitIn
    race: RaceIn
    elephant: ElephantIn
    smoke: SmokeExhibitIn
    cannon: BallStackIn
    wave: WaveIn
    harmonograph: HarmonographIn
    cone: ConeExhibitIn
    parabola: VesselIn
    coupled: CoupledPendulumsIn
    peg: PegPendulumIn
    maxwell: MaxwellWheelIn
    chaos: DoublePendulumIn
    kapitza: KapitzaPendulumIn
    waterwheel: WaterWheelIn
    foucault: FoucaultPendulumIn
    coriolis: CarouselIn
    cradle: CradleIn
    well: FunnelIn
    resonance: ResonanceRackIn
    gyroscope: GyroWheelIn
    arch: StoneArchIn
    levitation: LevitationIn
    circuit: CircuitIn
    plates: PlatesIn
    vessel: DrainingVesselIn
    leidenfrost: LeidenfrostIn
    bounce: BounceIn
    overhang: OverhangIn
    galton: GaltonIn
    film: FilmIn
    diver: DiverExhibitIn
    ship: ShipIn
    rainbow: RainbowIn
    sky: SkyTubeIn
    slits: SlitsIn
    polarizer: PolarizerSheetIn
    jet: WaterJetIn
    beats: BeatsIn
    spring: WilberforceSpringIn
    metronomes: MetronomesIn
    string: StringCordIn
    chladni: ChladniPlateIn
    contact: ContactTableIn
    coffee: CoffeeIn
    doppler: DopplerPassIn
    buckling: BucklingRulerIn
    cage: CageIn
    strobe: StrobeIn
    pulfrich: PulfrichIn
    moire: MoireIn
    needle: BuffonNeedleIn
    stirling: StirlingEngineIn
    unstir: CouetteIn
    convection: ConvectionIn
    wheels: SquareWheelIn
    rollers: RollerIn
    slot: SlotRodIn
    mirage: MirageIn
    brownian: BrownianIn
    kelvin: KelvinDropperIn
    rubens: RubensTubeIn
    glass: SingingGlassIn
    whisper: WhisperDishesIn
    shepard: ShepardEnvelopeIn
    rijke: RijkeTubeIn
    slinky: SlinkyIn
    decay: DiceDecayIn
    dice: EfronDiceIn
    snake: DiceSnakeIn
    caustic: CausticIn
    kaleidoscope: KaleidoscopeIn
    orbit: OrbitCannonIn
    reaction: ReactionIn
    ring: JumpingRingExhibitIn
    beam: BeamIn
    inductor: InductorIn
    lasso: LassoIn
    rocket: WaterRocketIn
    oloid: OloidIn
    bell: WaterBellIn
    window: SkyWindowIn
    siren: SirenDiscIn
    theremin: ThereminIn
    mozart: MozartDiceIn
    disk: EulerDiskIn
    swivel: SwivelIn
    pi: PiDateIn
    dance: ElectrostaticDanceIn
    mill: EdgeMillIn
    leonardo: LeonardoBridgeIn
    pluck: PluckedStringIn
    trapezoid: TrapezoidIn
    room: AmesRoomIn
    pipes: OrganPipesIn
    forks: ForkBalanceIn
    moon: MoonWalkerIn
    thermal: ThermalSceneIn
    bicycle: BicycleExhibitIn
    doors: MontyHallIn
    album: StickerAlbumIn
    egg: BoiledEggIn
    forest: ForestFireIn
    wander: RandomWalkIn
    blindspot: BlindSpotIn
    guess: CrowdGuessIn
    ice: LakeIceIn
    hose: HoseExhibitIn
    ferrofluid: FerrofluidDishIn
    mask: MaskIn
    billiards: BilliardsShotIn
    front: WarmFrontIn
    chill: WindChillIn
    ramp: RampIn
    tiles: CafeWallIn
    launcher: LauncherIn
    compass: CompassDiscIn
    shadows: ShadowsSceneIn
    drum: DrumMembraneIn
    cartpole: CartPoleExhibitIn
    teacup: TeacupIn
    birthday: BirthdayIn
    rattleback: RattlebackIn
    cloud: CloudChamberIn
    couette: TaylorCouetteIn
    vowels: VowelsIn
    penrose: PenroseIn
    conics: ConicsIn
    triangles: TrianglesIn
    chain: ChainFountainIn
    tuningfork: TuningForkIn
    xylophone: XylophoneIn
    graphite: GraphiteIn
    caesar: CaesarIn
    vortex: VortexStreetIn
    magdeburg: MagdeburgIn
    wire: WireIn
    whirl: WhirlIn
    drain: DrainIn
    hover: AirCushionIn
    pedal: PedalIn
    tablecloth: TableclothIn
    pupil: PupilIn
    hotspot: HotspotIn
    solar: SolarIn
    terrella: TerrellaIn
    sundial: SundialIn
    hermann: HermannGridIn
    depth: DepthIn
    echo: EchoTubeIn
    ink: InkFractalIn
    superconductor: SuperconductorIn
    bird: BirdIn
    coins: CoinSorterIn
    sinking: SinkingPlatformIn
    tornado: FireWhirlIn
    feel: FeelIn
    stack: StackIn
    arcs: ArcsIn
    piston: PistonIn
    ballistic: BallisticIn
    dilemma: DilemmaIn
    shares: SharesIn
    bucket: BucketIn
    bottles: BottlesIn
    rupert: RupertIn
    bubbles: BubblesIn
    jump: JumpIn
    faraday: FaradayIn
    rings: RingsIn
    cylinder: CylinderIn
    goggles: GogglesIn
    spark: SparkIn
    pumping: PumpingIn
    loop: LoopIn
    racket: RacketIn
    tippe: TippeIn
    blocks: BlocksIn
    capstan: CapstanIn
    girder: GirderIn
    parrondo: ParrondoIn
    runs: RunsIn
    bimetal: BimetalIn
    heatpack: HeatpackIn
    vacuum: VacuumIn
    acoustic: AcousticIn
    catseye: CatseyeIn
    stairs: StairsIn
    benford: BenfordIn
    secretary: SecretaryIn
    table: TableIn
    spar: SparIn
    curie: CurieIn
    escapement: EscapementIn
    stone: StoneIn
    ram: RamIn
    bone: BoneIn
    tensegrity: TensegrityIn
    photometer: PhotometerIn
    homopolar: HomopolarIn
    bungee: BungeeIn
    scale: ScaleIn
    clutch: ClutchIn
    cat: CatIn
    tension: TensionIn
    cloak: CloakIn
    rubber: RubberIn
    predator: PredatorIn
    epidemic: EpidemicIn
    compost: CompostIn
    heart: HeartIn
    nerve: NerveIn
    ants: AntsIn
    scaling: ScalingIn
    zebra: ZebraIn
    greenhouse: GreenhouseIn
    tides: TidesIn
    phases: PhasesIn
    seasons: SeasonsIn
    quake: QuakeIn
    sorting: SortingIn
    mountain: MountainIn
    hanoi: HanoiIn
    conway: ConwayIn
    lights: LightsIn
    hamming: HammingIn
    entropy: EntropyIn
    keys: KeysIn
    eratosthenes: EratosthenesIn
    yeast: YeastIn
    dose: DoseIn
    drift: DriftIn
    surfer: SurferIn
    sunflower: SunflowerIn
    salesman: SalesmanIn
    perceptron: PerceptronIn
    oxygen: OxygenIn
    adder: AdderIn
    turing: TuringIn
    enzyme: EnzymeIn
    copies: CopiesIn
    peas: PeasIn
    moth: MothIn
    raindrop: RaindropIn
    geyser: GeyserIn
    cellar: CellarIn
    avalanche: AvalancheIn
    lows: LowsIn
    thunder: ThunderIn
    fourcolours: FourColoursIn
    primes: PrimesIn
    queue: QueueIn
    jam: JamIn
    queens: QueensIn
    halving: HalvingIn
    bridges: BridgesIn
    barcode: BarcodeIn
    pixels: PixelsIn
    babble: BabbleIn
    flock: FlockIn
    waggle: WaggleIn
    tree: TreeIn
    bat: BatIn
    sleep: SleepIn
    greystrip: GreystripIn
    #: The exhibit's meter: digital, ± this many amperes.
    parallax: ParallaxIn
    tsunami: TsunamiIn
    glacier: GlacierIn
    iceberg: IcebergIn
    carbon: CarbonIn
    transit: TransitIn
    eye: EyeIn
    hawaii: HawaiiIn
    retrograde: RetrogradeIn
    hubble: HubbleIn
    matching: MatchingIn
    seats: SeatsIn
    tunnel: TunnelIn
    electrons: ElectronsIn
    bragg: BraggIn
    core: CoreIn
    entangled: EntangledIn
    voltaic: VoltaicIn
    rust: RustIn
    electrolysis: ElectrolysisIn
    balmer: BalmerIn
    photoeffect: PhotoeffectIn
    goldfoil: GoldfoilIn
    ammonia: AmmoniaIn
    titration: TitrationIn
    sugarlight: SugarlightIn
    glowstick: GlowstickIn
    candle: CandleIn
    quantumdot: QuantumdotIn
    spin: SpinIn
    radon: RadonIn
    saltice: SalticeIn
    packing: PackingIn
    laser: LaserIn
    photonkey: PhotonkeyIn
    osmosis: OsmosisIn
    still: StillIn
    chromatography: ChromatographyIn
    shielding: ShieldingIn
    soap: SoapIn
    reactor: ReactorIn
    binding: BindingIn
    iontrap: IontrapIn
    polymer: PolymerIn
    molecules: MoleculesIn
    breath: BreathIn
    ozone: OzoneIn
    orbitals: OrbitalsIn
    soda: SodaIn
    limescale: LimescaleIn
    oilfilm: OilfilmIn
    glow: GlowIn
    isomers: IsomersIn
    periodic: PeriodicIn
    mri: MriIn
    touch: TouchIn
    gears: GearsIn
    planetary: PlanetaryIn
    differential: DifferentialIn
    buffer: BufferIn
    press: PressIn
    silence: SilenceIn
    pulleys: PulleysIn
    washboard: WashboardIn
    resistance: ResistanceIn
    sodium: SodiumIn
    atomclock: AtomclockIn
    lung: LungIn
    microwave: MicrowaveIn
    lock: LockIn
    truss: TrussIn
    damper: DamperIn
    gomboc: GombocIn
    eclipse: EclipseIn
    sandpile: SandpileIn
    windturbine: WindturbineIn
    wing: WingIn
    camera: CameraIn
    gps: GpsIn
    reservoir: ReservoirIn
    honeycomb: HoneycombIn
    heatpump: HeatpumpIn
    brakes: BrakesIn
    engine: EngineIn
    governor: GovernorIn
    flywheel: FlywheelIn
    uncertainty: UncertaintyIn
    shower: ShowerIn
    powerline: PowerlineIn
    strider: StriderIn
    linkage: LinkageIn
    mains: MainsIn
    rotor: RotorIn
    sewing: SewingIn
    airbag: AirbagIn
    staging: StagingIn
    slingshot: SlingshotIn
    stroop: StroopIn
    afterimage: AfterimageIn
    trebuchet: TrebuchetIn
    boomerang: BoomerangIn
    dominoes: DominoesIn
    hulahoop: HulahoopIn
    temperament: TemperamentIn
    moonbrake: MoonbrakeIn
    locate: LocateIn
    waterfall: WaterfallIn
    lensing: LensingIn
    masking: MaskingIn
    maze: MazeIn
    transistor: TransistorIn
    hologram: HologramIn
    phi: PhiIn
    worldmap: WorldmapIn
    zip: ZipIn
    impossible: ImpossibleIn
    weber: WeberIn
    golfball: GolfballIn
    boom: BoomIn
    choice: ChoiceIn
    reverb: ReverbIn
    samegrey: SamegreyIn
    timbre: TimbreIn
    areas: AreasIn
    decibel: DecibelIn
    hourglass: HourglassIn
    pulsar: PulsarIn
    sail: SailIn
    lightsail: LightsailIn
    bow: BowIn
    muscle: MuscleIn
    gyrocompass: GyrocompassIn
    cruising: CruisingIn
    precession: PrecessionIn
    sweetspot: SweetspotIn
    iceage: IceageIn
    lithium: LithiumIn
    massspec: MassspecIn
    fusion: FusionIn
    positron: PositronIn
    roche: RocheIn
    nim: NimIn
    codon: CodonIn
    transformer: TransformerIn
    descent: DescentIn
    oximeter: OximeterIn
    snowflake: SnowflakeIn
    quartz: QuartzIn
    siphon: SiphonIn
    regression: RegressionIn
    thermos: ThermosIn
    telescope: TelescopeIn
    mobius: MobiusIn
    mercury: MercuryIn
    nightdark: NightdarkIn
    crater: CraterIn
    starlife: StarlifeIn
    blackhole: BlackholeIn
    darkmatter: DarkmatterIn
    mars: MarsIn
    meteor: MeteorIn
    libration: LibrationIn
    muon: MuonIn
    crystalgrow: CrystalgrowIn
    romer: RomerIn
    ropewalk: RopewalkIn
    catalyst: CatalystIn
    twinkle: TwinkleIn
    twist: TwistIn
    mobile: MobileIn
    comet: CometIn
    cepheid: CepheidIn
    kirkwood: KirkwoodIn
    lagrange: LagrangeIn
    wobble: WobbleIn
    chirp: ChirpIn
    weightless: WeightlessIn
    tugofwar: TugofwarIn
    millikan: MillikanIn
    cherenkov: CherenkovIn
    helium: HeliumIn
    aberration: AberrationIn
    whalesong: WhalesongIn
    fireflame: FireflameIn
    zircon: ZirconIn
    eyesteps: EyestepsIn
    lechatelier: LechatelierIn
    fluorescence: FluorescenceIn
    ultrasound: UltrasoundIn
    flamecolour: FlamecolourIn
    consonance: ConsonanceIn
    polarwater: PolarwaterIn
    rolling: RollingIn
    radio: RadioIn
    footbridge: FootbridgeIn
    explorer: ExplorerIn
    soundlift: SoundliftIn
    yoyo: YoyoIn
    surface: SurfaceIn
    vessels: VesselsIn
    quicksand: QuicksandIn
    dam: DamIn
    hammer: HammerIn
    cricket: CricketIn
    mirrormolecule: MirrormoleculeIn
    fuelcell: FuelcellIn
    browning: BrowningIn
    cabbage: CabbageIn
    concrete: ConcreteIn
    hybrid: HybridIn
    dyecolour: DyecolourIn
    disc: DiscIn
    changeblind: ChangeblindIn
    fovea: FoveaIn
    twopoint: TwopointIn
    tapping: TappingIn
    whitering: WhiteringIn
    metamer: MetamerIn
    misjudge: MisjudgeIn
    helicopter: HelicopterIn
    spiralpass: SpiralpassIn
    stm: StmIn
    electronmicroscope: ElectronmicroscopeIn
    twoways: TwowaysIn
    neutrino: NeutrinoIn
    straingauge: StraingaugeIn
    daylength: DaylengthIn
    countersteer: CountersteerIn
    spindryer: SpindryerIn
    lasercooling: LasercoolingIn
    led: LedIn
    spinner: SpinnerIn
    geiger: GeigerIn
    lightningrod: LightningrodIn
    loudspeaker: LoudspeakerIn
    rfid: RfidIn
    inrush: InrushIn
    hall: HallIn
    maglev: MaglevIn
    heliumvoice: HeliumvoiceIn
    copier: CopierIn
    churchbell: ChurchbellIn
    islands: IslandsIn
    bowedstring: BowedstringIn
    clarinet: ClarinetIn
    noisewall: NoisewallIn
    gecko: GeckoIn
    firefly: FireflyIn
    leaf: LeafIn
    vote: VoteIn
    shrew: ShrewIn
    antibody: AntibodyIn
    epicycles: EpicyclesIn
    sampling: SamplingIn
    qrcode: QrcodeIn
    bandit: BanditIn
    folding: FoldingIn
    padlock: PadlockIn
    grover: GroverIn
    baseisolation: BaseisolationIn
    ticking: TickingIn
    igloo: IglooIn
    eggcatch: EggcatchIn
    asteroid: AsteroidIn
    fundy: FundyIn
    jetengine: JetengineIn
    heatpipe: HeatpipeIn
    wetbulb: WetbulbIn
    foodenergy: FoodenergyIn
    parachute: ParachuteIn
    sunspots: SunspotsIn
    swell: SwellIn
    towershape: TowershapeIn
    inductionhob: InductionhobIn
    forearm: ForearmIn
    suspension: SuspensionIn
    wellwater: WellwaterIn
    meander: MeanderIn
    reactionwheel: ReactionwheelIn
    cueball: CueballIn
    stoneskip: StoneskipIn
    freekick: FreekickIn
    curling: CurlingIn
    chimneyfall: ChimneyfallIn
    missingtone: MissingtoneIn
    vinyl: VinylIn
    soundbeam: SoundbeamIn
    shipgyro: ShipgyroIn
    boatlift: BoatliftIn
    boatwalk: BoatwalkIn
    geostation: GeostationIn
    souprace: SoupraceIn
    mapleseed: MapleseedIn
    frisbee: FrisbeeIn
    magiceye: MagiceyeIn
    flashlag: FlashlagIn
    sevendigits: SevendigitsIn
    darkadapt: DarkadaptIn
    darkroom: DarkroomIn
    colourblind: ColourblindIn
    cocktail: CocktailIn
    flicker: FlickerIn
    crane: CraneIn
    treewind: TreewindIn
    singingsand: SingingsandIn
    dunes: DunesIn
    neckercube: NeckercubeIn
    ladder: LadderIn
    standup: StandupIn
    machbands: MachbandsIn
    balloon: BalloonIn
    crown: CrownIn
    cochlea: CochleaIn
    dome: DomeIn
    fluteholes: FluteholesIn
    pistolshrimp: PistolshrimpIn
    silo: SiloIn
    nightsound: NightsoundIn
    pisa: PisaIn
    analemma: AnalemmaIn
    moonlanding: MoonlandingIn
    whipcrack: WhipcrackIn
    aurora: AuroraIn
    whitedwarf: WhitedwarfIn
    spacejunk: SpacejunkIn
    radiodish: RadiodishIn
    solder: SolderIn
    thermalbridge: ThermalbridgeIn
    heatshield: HeatshieldIn
    pianostretch: PianostretchIn
    spaceelevator: SpaceelevatorIn
    redmoon: RedmoonIn
    superglue: SuperglueIn
    smokealarm: SmokealarmIn
    haircurl: HaircurlIn
    softener: SoftenerIn
    iondrive: IondriveIn
    diaper: DiaperIn
    oceanacid: OceanacidIn
    firehose: FirehoseIn
    ketchup: KetchupIn
    pelton: PeltonIn
    steel: SteelIn
    vulcanise: VulcaniseIn
    forceplate: ForceplateIn
    chocolate: ChocolateIn
    rightangle: RightangleIn
    compton: ComptonIn
    popcorn: PopcornIn
    climbingrope: ClimbingropeIn
    claycooler: ClaycoolerIn
    pressurecooker: PressurecookerIn
    penguins: PenguinsIn
    lakefreeze: LakefreezeIn
    chimneydraft: ChimneydraftIn
    condensate: CondensateIn
    fogmirror: FogmirrorIn
    flutter: FlutterIn
    xraytube: XraytubeIn
    oklo: OkloIn
    betadecay: BetadecayIn
    quantumdice: QuantumdiceIn
    domains: DomainsIn
    gravitypendulum: GravitypendulumIn
    seismometer: SeismometerIn
    coffeespill: CoffeespillIn
    fmradio: FmradioIn
    shockabsorber: ShockabsorberIn
    pagerank: PagerankIn
    bayestest: BayestestIn
    rcd: RcdIn
    defib: DefibIn
    vformation: VformationIn
    editdistance: EditdistanceIn
    countercurrent: CountercurrentIn
    foehn: FoehnIn
    ruin: RuinIn
    knots: KnotsIn
    wheelie: WheelieIn
    electriceel: ElectriceelIn
    fingerball: FingerballIn
    tonethroughnoise: TonethroughnoiseIn
    singersformant: SingersformantIn
    tetherball: TetherballIn
    cycloidpendulum: CycloidpendulumIn
    soundflash: SoundflashIn
    despin: DespinIn
    earthbulge: EarthbulgeIn
    spinlaunch: SpinlaunchIn
    toast: ToastIn
    illusorytriangle: IllusorytriangleIn
    bowlinghook: BowlinghookIn
    falseclimb: FalseclimbIn
    carballoon: CarballoonIn
    bikedynamo: BikedynamoIn
    thermocouple: ThermocoupleIn
    timpani: TimpaniIn
    gong: GongIn
    recuperation: RecuperationIn
    somersault: SomersaultIn
    einsteindehaas: EinsteindehaasIn
    sizeweight: SizeweightIn
    chilli: ChilliIn
    megaphone: MegaphoneIn
    thedress: ThedressIn
    contrastchart: ContrastchartIn
    equalloud: EqualloudIn
    sunsync: SunsyncIn
    findred: FindredIn
    trackballs: TrackballsIn
    barberpole: BarberpoleIn
    streetpainting: StreetpaintingIn
    birdwire: BirdwireIn
    solarstorm: SolarstormIn
    rubblepile: RubblepileIn
    rulerdrop: RulerdropIn
    flashcharge: FlashchargeIn
    guitarpickup: GuitarpickupIn
    mentalrotation: MentalrotationIn
    dimmer: DimmerIn
    aluminium: AluminiumIn
    teslacoil: TeslacoilIn
    cableecho: CableechoIn
    bloodflow: BloodflowIn
    dram: DramIn
    ionwind: IonwindIn
    aeolian: AeolianIn
    chalksqueak: ChalksqueakIn
    piezolighter: PiezolighterIn
    dtmf: DtmfIn
    lakeice: LakeiceIn
    implant: ImplantIn
    docking: DockingIn
    stereo: StereoIn
    goldilocks: GoldilocksIn
    startrails: StartrailsIn
    io: IoIn
    goldorigin: GoldoriginIn
    knucklecrack: KnucklecrackIn
    adaptivemirror: AdaptivemirrorIn
    leapyear: LeapyearIn
    neptune: NeptuneIn
    weighearth: WeighearthIn
    candlesync: CandlesyncIn
    airless: AirlessIn
    seiche: SeicheIn
    franckhertz: FranckhertzIn
    windowglass: WindowglassIn
    melting: MeltingIn
    dryice: DryiceIn
    jetlag: JetlagIn
    glugging: GluggingIn
    elnino: ElninoIn
    decaychain: DecaychainIn
    teleportation: TeleportationIn
    maxwelldemon: MaxwelldemonIn
    carbondioxide: CarbondioxideIn
    mayonnaise: MayonnaiseIn
    bubbleraft: BubbleraftIn
    matchstick: MatchstickIn
    banana: BananaIn
    wineglass: WineglassIn
    seawater: SeawaterIn
    jelly: JellyIn
    planeholes: PlaneholesIn
    silver: SilverIn
    waterhammer: WaterhammerIn
    fanboat: FanboatIn
    activecarbon: ActivecarbonIn
    forecast: ForecastIn
    buswait: BuswaitIn
    picturenails: PicturenailsIn
    parking: ParkingIn
    secretshare: SecretshareIn
    cardhouse: CardhouseIn
    fridgeopen: FridgeopenIn
    tictactoe: TictactoeIn
    hattile: HattileIn
    railwheel: RailwheelIn
    spinhabitat: SpinhabitatIn
    gravitytunnel: GravitytunnelIn
    dizzy: DizzyIn
    hurricane: HurricaneIn
    golfswing: GolfswingIn
    gyrocar: GyrocarIn
    hammerthrow: HammerthrowIn
    trampoline: TrampolineIn
    whichthread: WhichthreadIn
    sprinkler: SprinklerIn
    steppermotor: SteppermotorIn
    moonresonance: MoonresonanceIn
    perihelion: PerihelionIn
    neutronstar: NeutronstarIn
    fpu: FpuIn
    superball: SuperballIn
    wifihole: WifiholeIn
    stepvoltage: StepvoltageIn
    troxler: TroxlerIn
    pointwalker: PointwalkerIn
    ventriloquist: VentriloquistIn
    precedence: PrecedenceIn
    overtonesing: OvertonesingIn
    hearingage: HearingageIn
    twostreams: TwostreamsIn
    driftillusion: DriftillusionIn
    eggspin: EggspinIn
    moonillusion: MoonillusionIn
    echosounder: EchosounderIn
    followinggaze: FollowinggazeIn
    attentionblink: AttentionblinkIn
    crowding: CrowdingIn
    cyclotron: CyclotronIn
    forgetting: ForgettingIn
    motionsilence: MotionsilenceIn
    fuse: FuseIn
    glancecount: GlancecountIn
    staircaseswitch: StaircaseswitchIn
    threephase: ThreephaseIn
    electroplating: ElectroplatingIn
    tubelight: TubelightIn
    supercapacitor: SupercapacitorIn
    microphone: MicrophoneIn
    flashmemory: FlashmemoryIn
    ecg: EcgIn
    doorbell: DoorbellIn
    kettlewhistle: KettlewhistleIn
    peltier: PeltierIn
    kettlesong: KettlesongIn
    harddisk: HarddiskIn
    welding: WeldingIn
    frets: FretsIn
    stethoscope: StethoscopeIn
    trumpet: TrumpetIn
    pitchfinder: PitchfinderIn
    cupphone: CupphoneIn
    gasspeeds: GasspeedsIn
    gasthermometer: GasthermometerIn
    glassbreak: GlassbreakIn
    drake: DrakeIn
    rulerbuzz: RulerbuzzIn
    watchbalance: WatchbalanceIn
    wavepower: WavepowerIn
    starcover: StarcoverIn
    oberth: OberthIn
    cosmicglow: CosmicglowIn
    krakatoa: KrakatoaIn
    easter: EasterIn
    twelvecoins: TwelvecoinsIn
    cicadas: CicadasIn
    hundredprisoners: HundredprisonersIn
    diamond: DiamondIn
    quantumzeno: QuantumzenoIn
    bakingpowder: BakingpowderIn
    condensing: CondensingIn
    juggling: JugglingIn
    highjump: HighjumpIn
    supercooling: SupercoolingIn
    simpson: SimpsonIn
    zeroknowledge: ZeroknowledgeIn
    moonmirror: MoonmirrorIn
    flag: FlagIn
    moseley: MoseleyIn
    soliton: SolitonIn
    shipwake: ShipwakeIn
    cellsize: CellsizeIn
    plasticsort: PlasticsortIn
    dnathread: DnathreadIn
    downjacket: DownjacketIn
    retainingwall: RetainingwallIn
    liftweight: LiftweightIn
    hummingbird: HummingbirdIn
    landslide: LandslideIn
    zeeman: ZeemanIn
    heavywater: HeavywaterIn
    beerfoam: BeerfoamIn
    iodineclock: IodineclockIn
    handwarmer: HandwarmerIn
    indigo: IndigoIn
    coffeering: CoffeeringIn
    decaf: DecafIn
    sofa: SofaIn
    clothesline: ClotheslineIn
    lottery: LotteryIn
    coastline: CoastlineIn
    routefinder: RoutefinderIn
    mirrorswap: MirrorswapIn
    missingpiece: MissingpieceIn
    electricfence: ElectricfenceIn
    squid: SquidIn
    elephantcall: ElephantcallIn
    starspectrum: StarspectrumIn
    concerthall: ConcerthallIn
    karate: KarateIn
    gasgenerator: GasgeneratorIn
    smokefilter: SmokefilterIn
    bolas: BolasIn
    databump: DatabumpIn
    fingerprint: FingerprintIn
    tyrepressure: TyrepressureIn
    sextant: SextantIn
    sunoven: SunovenIn
    coolroof: CoolroofIn
    invisibleink: InvisibleinkIn
    bicyclegears: BicyclegearsIn
    antikythera: AntikytheraIn
    marsday: MarsdayIn
    chandler: ChandlerIn
    smallworld: SmallworldIn
    flamefridge: FlamefridgeIn
    bikecomputer: BikecomputerIn
    oceancurrent: OceancurrentIn
    migrationbird: MigrationbirdIn
    tesseract: TesseractIn
    taxinumbers: TaxinumbersIn
    recommender: RecommenderIn
    blinkers: BlinkersIn
    greenflash: GreenflashIn
    rollingshutter: RollingshutterIn
    rainwindow: RainwindowIn
    conveyor: ConveyorIn
    tentpeg: TentpegIn
    stutterbrake: StutterbrakeIn
    leanoff: LeanoffIn
    spacefill: SpacefillIn
    stpetersburg: StpetersburgIn
    longrail: LongrailIn
    soapboat: SoapboatIn
    submarine: SubmarineIn
    ropewave: RopewaveIn
    stadiumwave: StadiumwaveIn
    upwelling: UpwellingIn
    ignition: IgnitionIn
    cdrainbow: CdrainbowIn
    canedge: CanedgeIn
    ebbinghaus: EbbinghausIn
    thirdtone: ThirdtoneIn
    spacethrow: SpacethrowIn
    weighinorbit: WeighinorbitIn
    uraniumpellet: UraniumpelletIn
    fleajump: FleajumpIn
    expandingspace: ExpandingspaceIn
    vocalfolds: VocalfoldsIn
    smog: SmogIn
    wallrider: WallriderIn
    packets: PacketsIn
    goldenratio: GoldenratioIn
    topspin: TopspinIn
    hiddenplanet: HiddenplanetIn
    blockchain: BlockchainIn
    ballbearing: BallbearingIn
    papertowel: PapertowelIn
    picketfence: PicketfenceIn
    flettner: FlettnerIn
    discusthrow: DiscusthrowIn
    longjump: LongjumpIn
    spraycan: SpraycanIn
    magicmug: MagicmugIn
    earpop: EarpopIn
    doorcloser: DoorcloserIn
    dough: DoughIn
    sauerkraut: SauerkrautIn
    kochisland: KochislandIn
    splittune: SplittuneIn
    metaldetector: MetaldetectorIn
    bombtest: BombtestIn
    coolingtower: CoolingtowerIn
    flush: FlushIn
    chimneyspiral: ChimneyspiralIn
    photochrom: PhotochromIn
    chaosgame: ChaosgameIn
    sunsetlate: SunsetlateIn
    overshootdot: OvershootdotIn
    cablestay: CablestayIn
    countatoms: CountatomsIn
    faintsmell: FaintsmellIn
    origami: OrigamiIn
    tidalpower: TidalpowerIn
    mpemba: MpembaIn
    layerprint: LayerprintIn
    randomplayer: RandomplayerIn
    oilwave: OilwaveIn
    fourdegrees: FourdegreesIn
    antenna: AntennaIn
    pluckpoint: PluckpointIn
    centrifuge: CentrifugeIn
    weighsun: WeighsunIn
    hailstone: HailstoneIn
    vanishingdots: VanishingdotsIn
    fastestslide: FastestslideIn
    snowball: SnowballIn
    waterstrider: WaterstriderIn
    hydrogenstore: HydrogenstoreIn
    firstgirl: FirstgirlIn
    heavywall: HeavywallIn
    warmrock: WarmrockIn
    bandgap: BandgapIn
    drawers: DrawersIn
    screwthread: ScrewthreadIn
    boltstretch: BoltstretchIn
    phonebooks: PhonebooksIn
    ashcloud: AshcloudIn
    stairclimb: StairclimbIn
    steamburn: SteamburnIn
    crust: CrustIn
    writingdoll: WritingdollIn
    curvedtrack: CurvedtrackIn
    gaslimits: GaslimitsIn
    honeycoil: HoneycoilIn
    numberlock: NumberlockIn
    halo: HaloIn
    glory: GloryIn
    gaussgun: GaussgunIn
    headon: HeadonIn
    knothold: KnotholdIn
    permafrost: PermafrostIn
    hibernate: HibernateIn
    rectifier: RectifierIn
    clingballoon: ClingballoonIn
    smallvillages: SmallvillagesIn
    friendsfriends: FriendsfriendsIn
    herdimmunity: HerdimmunityIn
    warmcity: WarmcityIn
    escalator: EscalatorIn
    eulersolid: EulersolidIn
    edgedetect: EdgedetectIn
    saturnrings: SaturnringsIn
    hydrogenline: HydrogenlineIn
    wordlist: WordlistIn
    wordvectors: WordvectorsIn
    bankedcurve: BankedcurveIn
    kitefly: KiteflyIn
    doorviewer: DoorviewerIn
    flytrap: FlytrapIn
    lookback: LookbackIn
    archimedes: ArchimedesIn
    wirelesscharge: WirelesschargeIn
    fireworks: FireworksIn
    groupwave: GroupwaveIn
    distantthunder: DistantthunderIn
    halfmoon: HalfmoonIn
    mousefall: MousefallIn
    hammernail: HammernailIn
    autopilot: AutopilotIn
    sugarcurve: SugarcurveIn
    eggwhite: EggwhiteIn
    robotarm: RobotarmIn
    gammaspec: GammaspecIn
    polling: PollingIn
    hundredflood: HundredfloodIn
    binarycards: BinarycardsIn
    batterycar: BatterycarIn
    deathspiral: DeathspiralIn
    firstnumber: FirstnumberIn
    lotus: LotusIn
    butterflyeffect: ButterflyeffectIn
    bicyclepump: BicyclepumpIn
    mandelbrot: MandelbrotIn
    cablereel: CablereelIn
    upwardstem: UpwardstemIn
    atommilk: AtommilkIn
    pinhole: PinholeIn
    earbones: EarbonesIn
    lumens: LumensIn
    dustcyclone: DustcycloneIn
    plumbline: PlumblineIn
    tapbeads: TapbeadsIn
    threeflips: ThreeflipsIn
    turnedice: TurnediceIn
    twotasks: TwotasksIn
    starcolour: StarcolourIn
    rulercompass: RulercompassIn
    riverstones: RiverstonesIn
    noglare: NoglareIn
    doorhandle: DoorhandleIn
    horsecart: HorsecartIn
    creakingdoor: CreakingdoorIn
    kidney: KidneyIn
    bonfire: BonfireIn
    speedyvoice: SpeedyvoiceIn
    patina: PatinaIn
    sauna: SaunaIn
    potlid: PotlidIn
    polevault: PolevaultIn
    risingland: RisinglandIn
    ringingearth: RingingearthIn
    poissonrain: PoissonrainIn
    baton: BatonIn
    standbypower: StandbypowerIn
    spinup: SpinupIn
    didgeridoo: DidgeridooIn
    fermisea: FermiseaIn
    giantatom: GiantatomIn
    roundabout: RoundaboutIn
    moonface: MoonfaceIn
    jumpoff: JumpoffIn
    exitcrowd: ExitcrowdIn
    giantswing: GiantswingIn
    motojump: MotojumpIn
    leaningcoin: LeaningcoinIn
    spamfilter: SpamfilterIn
    trickroping: TrickropingIn
    wheelbarrow: WheelbarrowIn
    ollie: OllieIn
    loopingpendulum: LoopingpendulumIn
    spinningplate: SpinningplateIn
    papersize: PapersizeIn
    shortestnet: ShortestnetIn
    diabolo: DiaboloIn
    spacegyros: SpacegyrosIn
    xrayvision: XrayvisionIn
    lightstring: LightstringIn
    liftsafety: LiftsafetyIn
    spidersilk: SpidersilkIn
    rowingboat: RowingboatIn
    carpet: CarpetIn
    applause: ApplauseIn
    oneminute: OneminuteIn
    emptyforce: EmptyforceIn
    magicnuclei: MagicnucleiIn
    bubblecolours: BubblecoloursIn
    atomhop: AtomhopIn
    superheavy: SuperheavyIn
    dropjet: DropjetIn
    freereturn: FreereturnIn
    stackedballs: StackedballsIn
    deadball: DeadballIn
    pairmaking: PairmakingIn
    collider: ColliderIn
    fallinglight: FallinglightIn
    fallingapple: FallingappleIn
    silentchain: SilentchainIn
    microscopelimit: MicroscopelimitIn
    nuclearbattery: NuclearbatteryIn
    fishbladder: FishbladderIn
    neutronbrake: NeutronbrakeIn
    graphene: GrapheneIn
    buckywave: BuckywaveIn
    glassmaking: GlassmakingIn
    glasstear: GlasstearIn
    craneload: CraneloadIn
    rollingtyre: RollingtyreIn
    wrongpresent: WrongpresentIn
    propeller: PropellerIn
    skijump: SkijumpIn
    wedge: WedgeIn
    outfielder: OutfielderIn
    seasalt: SeasaltIn
    shunting: ShuntingIn
    numbersound: NumbersoundIn
    nylonrope: NylonropeIn
    woodpecker: WoodpeckerIn
    hairraiser: HairraiserIn
    shakerfeed: ShakerfeedIn
    tumbledryer: TumbledryerIn
    firewalk: FirewalkIn
    winterrange: WinterrangeIn
    backspinhoop: BackspinhoopIn
    freethrow: FreethrowIn
    swingingmasses: SwingingmassesIn
    magnetpendulum: MagnetpendulumIn
    lidar: LidarIn
    buttress: ButtressIn
    protonmass: ProtonmassIn
    tanker: TankerIn
    slipperyice: SlipperyiceIn
    randomparking: RandomparkingIn
    blocktower: BlocktowerIn
    faradaywaves: FaradaywavesIn
    eightrules: EightrulesIn
    tiredbattery: TiredbatteryIn
    lavalamp: LavalampIn
    slipstream: SlipstreamIn
    coolingfins: CoolingfinsIn
    hollowwire: HollowwireIn
    stallcurrent: StallcurrentIn
    chairoplane: ChairoplaneIn
    contrail: ContrailIn
    rocketequation: RocketequationIn
    revolvingdoor: RevolvingdoorIn
    pegboard: PegboardIn
    voronoi: VoronoiIn
    perioddoubling: PerioddoublingIn
    musicbox: MusicboxIn
    polereversal: PolereversalIn
    newtonprism: NewtonprismIn
    hashing: HashingIn
    squidjet: SquidjetIn
    magnetswitch: MagnetswitchIn
    bullroarer: BullroarerIn
    feedbackhowl: FeedbackhowlIn
    treerings: TreeringsIn
    cloudcharge: CloudchargeIn
    granitefountain: GranitefountainIn
    causality: CausalityIn
    quorum: QuorumIn
    evensexes: EvensexesIn
    valleyfog: ValleyfogIn
    greenleaf: GreenleafIn
    morpho: MorphoIn
    cloudform: CloudformIn
    shotput: ShotputIn
    lightcogwheel: LightcogwheelIn
    candlepower: CandlepowerIn
    corkpop: CorkpopIn
    stoutbubbles: StoutbubblesIn
    glassfibre: GlassfibreIn
    cutdiamond: CutdiamondIn
    seashell: SeashellIn
    lighthouse: LighthouseIn
    galaxyspiral: GalaxyspiralIn
    airhockeyspin: AirhockeyspinIn
    pianoanswers: PianoanswersIn
    cardanjoint: CardanjointIn
    eyejump: EyejumpIn
    roast: RoastIn
    upsidedownface: UpsidedownfaceIn
    wholewords: WholewordsIn
    brokenline: BrokenlineIn
    antimatter: AntimatterIn
    lightmill: LightmillIn
    rockpaper: RockpaperIn
    riverwave: RiverwaveIn
    pythagoras: PythagorasIn
    ropeearth: RopeearthIn
    percolate: PercolateIn
    badrandom: BadrandomIn
    howmuchbet: HowmuchbetIn
    missingsquare: MissingsquareIn
    twentytests: TwentytestsIn
    electromagnet: ElectromagnetIn
    bloodtype: BloodtypeIn
    shortestflight: ShortestflightIn
    vinegaregg: VinegareggIn
    ruby: RubyIn
    liquefaction: LiquefactionIn
    snowshoe: SnowshoeIn
    corrugated: CorrugatedIn
    billionbeats: BillionbeatsIn
    impactodds: ImpactoddsIn
    icecream: IcecreamIn
    memorywire: MemorywireIn
    zipper: ZipperIn
    magnitude: MagnitudeIn
    venusphases: VenusphasesIn
    basaltcolumns: BasaltcolumnsIn
    corridor: CorridorIn
    crackedglass: CrackedglassIn
    capturefish: CapturefishIn
    password: PasswordIn
    dancingpair: DancingpairIn
    meteorradiant: MeteorradiantIn
    highestmountain: HighestmountainIn
    inkthread: InkthreadIn
    dambreak: DambreakIn
    firewheel: FirewheelIn
    paperplane: PaperplaneIn
    paperclip: PaperclipIn
    triplepoint: TriplepointIn
    liquidnitrogen: LiquidnitrogenIn
    camouflage: CamouflageIn
    blackout: BlackoutIn
    chemgarden: ChemgardenIn
    birdduet: BirdduetIn
    movingtrain: MovingtrainIn
    levers: LeversIn
    steamlocomotive: SteamlocomotiveIn
    hydrometer: HydrometerIn
    fourweights: FourweightsIn
    eggstrength: EggstrengthIn
    enigma: EnigmaIn
    meter_range_a: float
    #: How long a page waits after the last slider step before asking.
    settle_s: float
