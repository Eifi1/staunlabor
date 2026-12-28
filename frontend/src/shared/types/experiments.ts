/** The experiments' shapes: what each exhibit's page sends and what the engine
 *  answers.
 *
 *  Mirrors `backend/staunlabor/domain/schemas/experiments.py`. The time
 *  simulations have no wire shape: the pages run them in the browser
 *  (`features/experiments/simulate/`). */

// ── vocabularies ─────────────────────────────────────────────────────────────

export type BallKind = "solid" | "hollow";
export type Idle = "closed" | "open";
export type FigureKind = "chair" | "skewed" | "scattered";
export type CurveKind = "line" | "cycloid" | "circle" | "parabola" | "hyperbola" | "hump";
export type RaceBall = "solid" | "hollow" | "sliding";

// ── the ball in the sphere ───────────────────────────────────────────────────

export interface SphereRequest {
  shell_radius_m: number;
  ball_radius_m: number;
  ball: BallKind;
  rolling_resistance: number;
}

export interface Orbit {
  rate_hz: number;
  angle_deg: number;
  depth_below_equator_m: number;
  height_above_bottom_m: number;
  speed_m_s: number;
  wobble_hz: number;
  normal_per_weight: number;
  friction_needed: number;
  energy_j_per_kg: number;
  drive_radius_needed_m: number;
}

export interface SwingPoint {
  amplitude_deg: number;
  rate_hz: number;
}

export interface SphereFigures {
  path_radius_m: number;
  gravity_share: number;
  lowest_orbit_hz: number;
  backbone: Orbit[];
  swing: SwingPoint[];
}

// ── the magnet car and the coil ──────────────────────────────────────────────

export interface MagnetRequest {
  remanence_t: number;
  diameter_m: number;
  length_m: number;
}

export interface CoilRequest {
  turns: number;
  mean_diameter_m: number;
  length_m: number;
  resistance_ohm: number;
}

export interface TrackRequest {
  car_mass_kg: number;
  flat_length_m: number;
  ramp_length_m: number;
  ramp_radius_m: number;
  rolling_resistance: number;
}

export interface CoilExhibitRequest {
  magnet: MagnetRequest;
  coil: CoilRequest;
  track: TrackRequest;
  supply_v: number;
  idle: Idle;
}

export interface CoilFigures {
  moment_a_m2: number;
  inductance_h: number;
  time_constant_s: number;
  full_current_a: number;
  peak_flux_wb: number;
  peak_coupling_v_s_per_m: number;
  peak_coupling_at_m: number;
  top_speed_m_s: number;
  ideal_gain_per_pass_j: number;
  top_height_m: number;
  speed_for_top_m_s: number;
  coasting_current_a: number;
  between_peaks_s: number;
}

export interface CoilCurve {
  x_m: number[];
  flux_wb: number[];
  coupling_v_s_per_m: number[];
}

export interface CoilAnalysis {
  figures: CoilFigures;
  curve: CoilCurve;
}

// ── the chair ────────────────────────────────────────────────────────────────

/** Metres from the hole: x to the right, y up, z into the box. */
export type Point3D = [number, number, number];

export interface Segment3D {
  a: Point3D;
  b: Point3D;
}

export interface ChairFigure {
  kind: FigureKind;
  segments: Segment3D[];
}

export interface Box3D {
  left_m: number;
  right_m: number;
  floor_m: number;
  ceiling_m: number;
  depth_m: number;
}

export interface Peephole {
  figure: ChairFigure;
  box: Box3D;
  sight_lines: Segment3D[];
}

export interface ChairAnalysis {
  boxes: Peephole[];
  joint_count: number;
  tolerance_m: number;
  binocular_gap_rad: number;
  acuity_rad: number;
  eye_baseline_m: number;
}

// ── the spinning platform ────────────────────────────────────────────────────

export interface BodyRequest {
  mass_kg: number;
  arm_share: number;
  trunk_share: number;
  trunk_gyration_m: number;
  legs_gyration_m: number;
  shoulder_m: number;
}

export interface PlatformRequest {
  mass_kg: number;
  radius_m: number;
  friction_n_m: number;
}

export interface PlatformExhibitRequest {
  body: BodyRequest;
  platform: PlatformRequest;
}

export interface Spin {
  lean_m: number;
  inertia_kg_m2: number;
  rev_per_s: number;
  energy_j: number;
  pull_n: number;
}

export interface CurvePoint {
  lean_m: number;
  inertia_kg_m2: number;
  rev_per_s: number;
}

export interface PlatformFigures {
  momentum_kg_m2_s: number;
  leaning: Spin;
  upright: Spin;
  speed_ratio: number;
  work_to_stand_up_j: number;
  lean_curve: CurvePoint[];
  /** Never, without friction. */
  stops_after_s: number | null;
}

// ── the race ─────────────────────────────────────────────────────────────────

export interface RaceRequest {
  drop_m: number;
  run_m: number;
  ball: RaceBall;
}

/** A track sampled for the animation: where the ball is at each time. */
export interface RacePath {
  x_m: number[];
  y_m: number[];
  t_s: number[];
}

export interface TrackMotion {
  vx_m_s: number[];
  vy_m_s: number[];
  ax_m_s2: number[];
  ay_m_s2: number[];
}

export interface RaceBasin {
  left_x_m: number;
  right_x_m: number;
  rim_y_m: number;
  top_y_m: number;
  bottom_x_m: number;
  bottom_y_m: number;
  bottom_radius_m: number;
  slope_rad: number;
}

export interface RaceTrack {
  kind: CurveKind;
  path: RacePath;
  time_s: number;
  length_m: number;
  lowest_m: number;
  top_speed_m_s: number;
  motion: TrackMotion;
}

export interface RaceRun {
  tracks: RaceTrack[];
  gravity_share: number;
  rolling_factor: number;
  cycloid_dips: boolean;
  cycloid_lowest_m: number;
  finish_speed_m_s: number;
  basin: RaceBasin;
  ball_radius_m: number;
  inertia: number;
}

export interface ValleyStart {
  height_m: number;
  cycloid: RacePath;
  circle: RacePath;
  cycloid_time_s: number;
  circle_time_s: number;
}

export interface Valley {
  radius_m: number;
  bowl_radius_m: number;
  tautochrone_s: number;
  starts: ValleyStart[];
}

export interface RaceAnalysis {
  race: RaceRun;
  valley: Valley;
}

// ── the Bernoulli elephant ───────────────────────────────────────────────────

export interface JetRequest {
  /** The trunk's opening, a diameter. */
  opening_m: number;
  /** The air's speed leaving it. */
  speed_m_s: number;
}

export interface FloatingBallRequest {
  diameter_m: number;
  mass_kg: number;
}

export interface ElephantRequest {
  jet: JetRequest;
  ball: FloatingBallRequest;
  /** How much of the Bernoulli suction acts sideways: the model's one fitted number. */
  coanda: number;
}

export interface LiftPoint {
  height_m: number;
  lift_n: number;
}

export interface SidePoint {
  offset_m: number;
  /** Toward the axis. */
  side_n: number;
  lift_n: number;
}

export interface TiltPoint {
  tilt_deg: number;
  height_m: number;
  offset_m: number;
}

export interface ElephantFigures {
  weight_n: number;
  buoyancy_n: number;
  rest_height_m: number;
  rest_lift_n: number;
  lift_off_m_s: number;
  jet_thrust_n: number;
  flow_m3_s: number;
  /** None while the air cannot lift the ball off the rim, and the six after it. */
  float_height_m: number | null;
  air_m_s: number | null;
  centre_m_s: number | null;
  reynolds: number | null;
  bob_hz: number | null;
  sway_hz: number | null;
  tilt_limit_deg: number | null;
  lift_curve: LiftPoint[];
  side_curve: SidePoint[];
  tilt_curve: TiltPoint[];
}

// ── the smoke ring ───────────────────────────────────────────────────────────

export interface DrumRequest {
  diameter_m: number;
  depth_m: number;
  hole_m: number;
  /** The rigid ring round the hole the visitor presses, its outer diameter. */
  ring_m: number;
  stroke_m: number;
  /** The skin's tension: assumed. */
  tension_n_m: number;
}

export interface RoomRequest {
  draught_m_s: number;
  turbulent_reynolds: number;
}

export interface SmokeExhibitRequest {
  drum: DrumRequest;
  room: RoomRequest;
}

export type SmokeVerdict = "ring" | "too_fast" | "too_slow" | "none";

export interface SmokeRing {
  duration_s: number;
  stroke_m: number;
  stroke_ratio: number;
  trailing: boolean;
  circulation_m2_s: number;
  reynolds: number;
  radius_m: number;
  speed_m_s: number;
  peak_jet_m_s: number;
  peak_force_n: number;
  verdict: SmokeVerdict;
}

export interface PressPoint {
  duration_s: number;
  reynolds: number;
  speed_m_s: number;
  peak_jet_m_s: number;
  peak_force_n: number;
  verdict: SmokeVerdict;
}

export interface SmokeFigures {
  effective_area_m2: number;
  area_ratio: number;
  stroke_m: number;
  stroke_ratio: number;
  stiffness_n_m: number;
  /** The window a full press makes a ring in, and its middle; none without a window. */
  fastest_s: number | null;
  slowest_s: number | null;
  best_s: number | null;
  best: SmokeRing | null;
  presses: PressPoint[];
  /** The window open at an end: even a 10 ms jab stays laminar, or even a 20 s push outruns the draught. */
  open_fast: boolean;
  open_slow: boolean;
}

// ── the ball cannon ──────────────────────────────────────────────────────────

export interface CannonBallRequest {
  diameter_m: number;
  /** A solid elastomer ball's, 1100 kg/m³; a hollow one is lighter for its size. */
  density_kg_m3: number;
}

export interface BallStackRequest {
  /** Bottom first: one to five. */
  balls: CannonBallRequest[];
  /** The bottom ball's underside when the stack is let go. */
  drop_m: number;
  gap_m: number;
  floor_restitution: number;
  ball_restitution: number;
  /** The elastomer's Young's modulus: a guess, soft rubber 1 to 10 MPa. */
  youngs_mpa: number;
}

export interface CannonLaunch {
  balls: number;
  launch_m_s: number;
  launch_height_m: number;
  apex_m: number;
  /** Its climb over the height the stack fell. */
  times_drop: number;
  /** Instantaneous hits one after another, with these losses: the textbook's model. */
  sequential_launch_m_s: number;
  /** The same without losses. */
  ideal_launch_m_s: number;
  /** No losses, each ball far lighter: (2ⁿ − 1) times the impact speed. */
  textbook_launch_m_s: number;
}

/** One contact, from closing to opening: 0 the floor, `c` the balls `c−1` and `c`. */
export interface CannonContact {
  contact: number;
  start_s: number;
  /** Null while still closed at the end. */
  end_s: number | null;
  closing_m_s: number;
  parting_m_s: number;
  peak_force_n: number;
  peak_overlap_m: number;
  impulse_n_s: number;
}

/** The forces over the stack's impact, every 0.1 ms for 30 ms, per contact. */
export interface CannonImpact {
  t_ms: number[];
  force_n: number[][];
  overlap_mm: number[][];
  y_m: number[][];
}

export interface CannonFigures {
  masses_kg: number[];
  impact_m_s: number;
  /** The stack cut to its bottom one, two, three balls. */
  launches: CannonLaunch[];
  energy_share: number;
  contacts: CannonContact[];
  impact: CannonImpact;
}

// ── the pendulum wave ────────────────────────────────────────────────────────

/** The engine's `PendulumWave` (`simulate/wave.ts` takes the same shape). */
export interface WaveRequest {
  count: number;
  /** Γ: the time after which all swing together again. */
  cycle_s: number;
  /** N: the swings the longest makes in Γ; the n-th makes N + n. */
  longest_swings: number;
  /** The swing the lengths are tuned for, each side of the bottom. */
  tuned_deg: number;
  /** The swing they are let go at. */
  amplitude_deg: number;
  spacing_m: number;
}

export interface WavePendulum {
  swings: number;
  length_m: number;
  small_period_s: number;
  period_s: number;
  lag_deg: number;
}

export interface SpreadPoint {
  amplitude_deg: number;
  spread_deg: number;
}

export interface GroupPoint {
  fraction: number;
  time_s: number;
  groups: number;
}

export interface WaveFigures {
  pendulums: WavePendulum[];
  longest_m: number;
  shortest_m: number;
  /** How far apart the row comes back after a cycle, in degrees of swing. */
  spread_deg: number;
  spread_curve: SpreadPoint[];
  textbook_spread_deg: number;
  groups: GroupPoint[];
}

// ── the harmonograph ─────────────────────────────────────────────────────────

/** One of the engine's `HarmonographPendulum`s. No route: the page draws and
 *  reads its figures off the port (`simulate/harmonograph.ts`). */
export interface HarmonographPendulumRequest {
  length_m: number;
  amplitude_deg: number;
  phase_deg: number;
  damping_per_s: number;
}

export interface HarmonographRequest {
  pen: HarmonographPendulumRequest;
  board: HarmonographPendulumRequest;
}

// ── the double cone ──────────────────────────────────────────────────────────

/** The engine's `ConeExhibit`. No route: the page asks the port (`simulate/cone.ts`). */
export interface ConeExhibitRequest {
  cone: { radius_m: number; cone_deg: number };
  rails: { spread_deg: number; slope_deg: number; start_half_gap_m: number; length_m: number };
}

// ── the water parabola ───────────────────────────────────────────────────────

/** The engine's `Vessel`. No route: the page asks the port (`simulate/parabola.ts`). */
export interface VesselRequest {
  radius_m: number;
  height_m: number;
  fill_m: number;
}

// ── the coupled pendulums ────────────────────────────────────────────────────

/** The engine's `CoupledPendulums`. No route: the page asks the port (`simulate/coupled.ts`). */
export interface CoupledPendulumsRequest {
  left: { length_m: number; mass_kg: number };
  right: { length_m: number; mass_kg: number };
  spring_n_m: number;
  spring_at_m: number;
  damping_per_s: number;
}

// ── the Wilberforce spring ───────────────────────────────────────────────────

/** The engine's `WilberforceSpring`. No route: the page asks the port (`simulate/spring.ts`). */
export interface WilberforceSpringRequest {
  mass_kg: number;
  stiffness_n_m: number;
  torsion_n_m: number;
  coupling_n: number;
  body_inertia_kg_m2: number;
  nut_kg: number;
  nut_radius_m: number;
  damping_per_s: number;
}

// ── the metronomes ───────────────────────────────────────────────────────────

/** The engine's `Metronomes`. No route: the page asks the port (`simulate/metronomes.ts`). */
export interface MetronomesRequest {
  count: number;
  board_kg: number;
  spread: number;
  free: boolean;
}

// ── Galileo's interrupted pendulum ───────────────────────────────────────────

/** The engine's `PegPendulum`. No route: the page asks the port (`simulate/peg.ts`). */
export interface PegPendulumRequest {
  length_m: number;
  peg_depth_m: number;
  start_deg: number;
}

// ── Maxwell's wheel ──────────────────────────────────────────────────────────

/** The engine's `MaxwellWheel`. No route: the page asks the port (`simulate/maxwell.ts`). */
export interface MaxwellWheelRequest {
  mass_kg: number;
  wheel_radius_m: number;
  axle_radius_m: number;
  shape: "disc" | "ring";
  drop_m: number;
  loss: number;
  stiffness_n_m: number;
}

// ── Kapitza's pendulum ───────────────────────────────────────────────────────

/** The engine's `KapitzaPendulum`. No route: the page asks the port (`simulate/kapitza.ts`). */
export interface KapitzaPendulumRequest {
  length_m: number;
  amplitude_m: number;
  frequency_hz: number;
  damping_per_s: number;
}

// ── the chaotic pendulum ─────────────────────────────────────────────────────

/** The engine's `DoublePendulum`. No route: the page asks the port (`simulate/chaos.ts`). */
export interface DoublePendulumRequest {
  length1_m: number;
  length2_m: number;
  mass1_kg: number;
  mass2_kg: number;
  damping_per_s: number;
}

// ── the chaotic waterwheel ───────────────────────────────────────────────────

/** The engine's `WaterWheel`. No route: the page asks the port (`simulate/waterwheel.ts`). */
export interface WaterWheelRequest {
  sigma: number;
  rho: number;
  leak_per_s: number;
}

// ── Foucault's pendulum ──────────────────────────────────────────────────────

/** The engine's `FoucaultPendulum`. No route: the page asks the port (`simulate/foucault.ts`). */
export interface FoucaultPendulumRequest {
  length_m: number;
  amplitude_m: number;
  latitude_deg: number;
}

// ── the Coriolis carousel ────────────────────────────────────────────────────

/** The engine's `Carousel`. No route: the page asks the port (`simulate/coriolis.ts`). */
export interface CarouselRequest {
  radius_m: number;
  rpm: number;
}

// ── Newton's cradle ──────────────────────────────────────────────────────────

/** The engine's `Cradle`. No route: the page asks the port (`simulate/cradle.ts`). */
export interface CradleRequest {
  count: number;
  diameter_m: number;
  string_m: number;
  gap_m: number;
  restitution: number;
  youngs_gpa: number;
  density_kg_m3: number;
}

// ── the gravity well ─────────────────────────────────────────────────────────

/** The engine's `Funnel`. No route: the page asks the port (`simulate/well.ts`). */
export interface FunnelRequest {
  k_m2: number;
  rim_m: number;
  hole_m: number;
  rolling_resistance: number;
}

// ── resonance ────────────────────────────────────────────────────────────────

/** The engine's `Rack`. No route: the page asks the port (`simulate/resonance.ts`). */
export interface ResonanceRackRequest {
  lengths_m: number[];
  diameter_m: number;
  youngs_gpa: number;
  density_kg_m3: number;
  damping_ratio: number;
  table_m: number;
}

// ── the gyroscope wheel ──────────────────────────────────────────────────────

/** The engine's `Wheel`. No route: the page asks the port (`simulate/gyroscope.ts`). */
export interface GyroWheelRequest {
  mass_kg: number;
  radius_m: number;
  axle_m: number;
  rpm: number;
}

// ── the floating top ─────────────────────────────────────────────────────────

/** The engine's `Base` and `Top`. No route: the page asks the port (`simulate/levitation.ts`). */
export interface LevitationRequest {
  base: { inner_radius_m: number; outer_radius_m: number; height_m: number; magnetisation_a_m: number };
  top: { moment_a_m2: number; mass_kg: number };
}

// ── the slow LC circuit ──────────────────────────────────────────────────────

/** The engine's `Circuit`. No route: the page asks the port (`simulate/circuit.ts`). */
export interface CircuitRequest {
  inductance_h: number;
  capacitance_f: number;
  resistance_ohm: number;
  voltage_v: number;
}

// ── the falling plates ───────────────────────────────────────────────────────

/** The engine's `MagnetColumn`, its four plates and the one the reader builds.
 *  No route: the page asks the port (`simulate/plates.ts`). */
export interface PlatesRequest {
  column: { field_t: number; pitch_m: number; drop_m: number };
  exhibit: PlateRequest[];
  plate: PlateRequest;
}

// ── the draining vessel ──────────────────────────────────────────────────────

/** The engine's `DrainingVessel`. No route: the page asks the port (`simulate/vessel.ts`). */
export interface DrainingVesselRequest {
  diameter_m: number;
  height_m: number;
  fill_m: number;
  holes_m: number[];
  hole_diameter_m: number;
  discharge: number;
  stand_m: number;
}

// ── the dancing drop ─────────────────────────────────────────────────────────

/** The engine's `Hotplate` and the plate's temperature the page starts at.
 *  No route: the page asks the port (`simulate/leidenfrost.ts`). */
export interface LeidenfrostRequest {
  leidenfrost_c: number;
  radius_m: number;
  plate_c: number;
}

/** The engine's `Plate`. */
export interface PlateRequest {
  material: "copper" | "aluminium" | "brass" | "plastic";
  thickness_m: number;
  tooth_m: number;
  width_m: number;
  height_m: number;
  slot_m: number;
}

// ── the bouncing ball ────────────────────────────────────────────────────────

/** The engine's two balls and the height they are let go from. No route: the
 *  page asks the port (`simulate/bounce.ts`). */
export interface BounceRequest {
  balls: Array<{ mass_kg: number; diameter_m: number; restitution: number }>;
  height_m: number;
}

// ── the overhang ─────────────────────────────────────────────────────────────

/** The exhibit's block count and the blocks' size. No route: the page asks
 *  the port (`simulate/overhang.ts`). */
export interface OverhangRequest {
  blocks: number;
  length_m: number;
  height_m: number;
}

// ── the Galton board ─────────────────────────────────────────────────────────

/** The exhibit's board and its first run. No route: the page asks the port
 *  (`simulate/galton.ts`). */
export interface GaltonRequest {
  rows: number;
  /** The share of turns to the right at every pin. */
  p: number;
  balls: number;
  seed: number;
}

// ── Buffon's needle ──────────────────────────────────────────────────────────

/** The exhibit's needles and first throw. No route: the page asks the port (`simulate/needle.ts`). */
export interface BuffonNeedleRequest {
  /** The needle's length in line spacings, l/d. */
  ratio: number;
  seed: number;
}

// ── Brownian motion ──────────────────────────────────────────────────────────

/** The exhibit's droplet, its water and its first run. No route: the page asks the port (`simulate/brownian.ts`). */
export interface BrownianRequest {
  radius_um: number;
  celsius: number;
  seed: number;
}

// ── decay with dice ──────────────────────────────────────────────────────────

/** The exhibit's box and its first run. No route: the page asks the port (`simulate/decay.ts`). */
export interface DiceDecayRequest {
  dice: number;
  /** The die's faces: 4, 6, 8, 10, 12 or 20. */
  sides: number;
  /** How many of its faces take a die out: the highest ones. */
  marked: number;
  seed: number;
}

// ── Efron's dice ─────────────────────────────────────────────────────────────

/** The die the reader starts with and the first games' seed. No route: the
 *  page asks the port (`simulate/dice.ts`). */
export interface EfronDiceRequest {
  die: "A" | "B" | "C" | "D";
  seed: number;
}

// ── the dice snake ───────────────────────────────────────────────────────────

/** The exhibit's row, its starts and its first row's seed. No route: the page
 *  asks the port (`simulate/snake.ts`). */
export interface DiceSnakeRequest {
  dice: number;
  /** The die's faces: 4, 6, 8, 10 or 12. */
  sides: number;
  /** The dice the paths start on, among the first `sides`. */
  starts: number[];
  seed: number;
}

// ── the three doors ──────────────────────────────────────────────────────────

/** The exhibit's doors, how many the host opens, who he is, and its first
 *  games' seed. No route: the page asks the port (`simulate/doors.ts`). */
export interface MontyHallRequest {
  doors: number;
  opened: number;
  host: "knows" | "random";
  seed: number;
}

// ── the sticker album ────────────────────────────────────────────────────────

/** The exhibit's album: its stickers, a packet's, the collectors who swap, a
 *  packet's price and the first collection's seed. No route: the page asks
 *  the port (`simulate/album.ts`). */
export interface StickerAlbumRequest {
  stickers: number;
  packet: number;
  collectors: number;
  price_chf: number;
  seed: number;
}

// ── the soap film between two rings ──────────────────────────────────────────

/** The engine's `Rings`: their radius and where the hand starts them. No
 *  route: the page asks the port (`simulate/film.ts`). */
export interface FilmRequest {
  radius_m: number;
  distance_m: number;
}

// ── the Cartesian diver ──────────────────────────────────────────────────────

/** The engine's `Diver` and its bottle's depth. No route: the page asks the
 *  port (`simulate/diver.ts`). */
export interface DiverRequest {
  diver: { glass_kg: number; glass_m3: number; air_m3: number; diameter_m: number };
  depth_m: number;
}

// ── the ship that rights itself ──────────────────────────────────────────────

/** The engine's `Hull`, its `Weight` and the water's damping. No route: the
 *  page asks the port (`simulate/ship.ts`). */
export interface ShipRequest {
  hull: {
    beam_m: number;
    depth_m: number;
    length_m: number;
    mass_kg: number;
    centre_m: number;
    gyration_m: number;
  };
  weight: { mass_kg: number; height_m: number };
  damping_per_s: number;
}

// ── the balancing forks ──────────────────────────────────────────────────────

/** The engine's `ForkBalance` (`balance_forks.py`): the forks, the toothpick,
 *  how far out from the rim the forks hold it, their angle below it, and
 *  whether it is burnt back to the rim. No route: the page asks the port
 *  (`simulate/forks.ts`). */
export interface ForkBalanceRequest {
  fork: { length_m: number; mass_kg: number; head_m: number; head_height_m: number };
  toothpick: { length_m: number; mass_kg: number };
  crossing_m: number;
  angle_deg: number;
  burnt: boolean;
}

// ── the glass-bead rainbow ───────────────────────────────────────────────────

/** The engine's `Bead`, the exhibit's glass and a raindrop. No route: the
 *  page asks the port (`simulate/rainbow.ts`). */
export interface RainbowRequest {
  glass: { index: number; dispersion_nm2: number };
  water: { index: number; dispersion_nm2: number };
}

// ── why the sky is blue ──────────────────────────────────────────────────────

/** The engine's `Tube`. No route: the page asks the port (`simulate/sky.ts`). */
export interface SkyRequest {
  length_m: number;
  radius_m: number;
  cloudiness_per_m: number;
}

// ── the double slit ──────────────────────────────────────────────────────────

/** The engine's `Slits`. No route: the page asks the port (`simulate/slits.ts`). */
export interface SlitsRequest {
  spacing_m: number;
  width_m: number;
  distance_m: number;
}

// ── the third polarising filter ──────────────────────────────────────────────

/** The engine's `Sheet`, a real filter's. No route: the page asks the port (`simulate/polarizer.ts`). */
export interface PolarizerSheetRequest {
  transmission: number;
  extinction: number;
}

// ── cold or warm? ────────────────────────────────────────────────────────────

/** The engine's `Material`: a block's conductivity, density and heat capacity. */
export interface ContactMaterialRequest {
  conductivity: number;
  density: number;
  heat_capacity: number;
}

/** The engine's `Table` and its blocks by name. No route: the page asks the port (`simulate/contact.ts`). */
export interface ContactTableRequest {
  room_c: number;
  hand_c: number;
  cube_m: number;
  skin: ContactMaterialRequest;
  materials: Record<"aluminium" | "steel" | "glass" | "plastic" | "wood" | "foam", ContactMaterialRequest>;
}

// ── milk now or later? ───────────────────────────────────────────────────────

/** The engine's `Cups`. No route: the page asks the port (`simulate/coffee.ts`). */
export interface CoffeeRequest {
  coffee_kg: number;
  milk_kg: number;
  coffee_c: number;
  fridge_c: number;
  room_c: number;
  wait_s: number;
  mug_w_k: number;
  milk_half_s: number;
  milk: "fridge" | "table" | "room";
}

// ── the light in the water jet ───────────────────────────────────────────────

/** The engine's `Jet`. No route: the page asks the port (`simulate/jet.ts`). */
export interface WaterJetRequest {
  level_m: number;
  hole_m: number;
  drop_m: number;
  index: number;
}

// ── beats ────────────────────────────────────────────────────────────────────

/** The engine's `Fork` and `Rider`. No route: the page asks the port (`simulate/beats.ts`). */
export interface BeatsRequest {
  fork: { frequency_hz: number; prong_kg: number; decay_s: number };
  rider: { mass_kg: number; position: number };
}

// ── the standing string ──────────────────────────────────────────────────────

/** The engine's `Cord`. No route: the page asks the port (`simulate/string.ts`). */
export interface StringCordRequest {
  length_m: number;
  tension_n: number;
  density_kg_m: number;
  damping_per_s: number;
  drive_m: number;
}

// ── the chain and the arch ───────────────────────────────────────────────────

/** The engine's `Arch`. No route: the page asks the port (`simulate/arch.ts`). */
export interface StoneArchRequest {
  shape: "semicircle" | "pointed" | "catenary";
  span_m: number;
  thickness_m: number;
  blocks: number;
  density_kg_m3: number;
  depth_m: number;
}

// ── Chladni figures ──────────────────────────────────────────────────────────

/** The engine's `Plate`: its size and steel, which scale the tones. */
export interface ChladniPlateRequest {
  side_m: number;
  thickness_m: number;
  youngs_gpa: number;
  density_kg_m3: number;
  damping_ratio: number;
}

/** `GET /experiments/chladni`: the modes a shaker at the middle drives,
 *  lowest first, each as Σ c·p_m(ξ)·p_n(η). */
export interface ChladniModes {
  degree: number;
  modes: Array<{ lam: number; m: number[]; n: number[]; c: number[] }>;
}

// ── the Faraday cage ─────────────────────────────────────────────────────────

/** The engine's `Cage`. No route: the page asks the port (`simulate/cage.ts`). */
export interface CageRequest {
  radius_m: number;
  /** One of the grid's counts of bars, or 120 for the closed shell. */
  bars: number;
  field_v_m: number;
}

// ── the buckling ruler ───────────────────────────────────────────────────────

/** The engine's `Ruler`. No route: the page asks the port (`simulate/buckling.ts`). */
export interface BucklingRulerRequest {
  length_m: number;
  width_m: number;
  thickness_m: number;
  youngs_gpa: number;
}

// ── Doppler and the sonic boom ───────────────────────────────────────────────

/** The engine's `Pass`. No route: the page asks the port (`simulate/doppler.ts`). */
export interface DopplerPassRequest {
  speed_m_s: number;
  tone_hz: number;
  distance_m: number;
  sound_m_s: number;
}

// ── the stroboscope ──────────────────────────────────────────────────────────

/** The engine's `Strobe`. No route: the page asks the port (`simulate/strobe.ts`). */
export interface StrobeRequest {
  rpm: number;
  flash_hz: number;
  spokes: number;
}

// ── the Pulfrich pendulum ────────────────────────────────────────────────────

/** The engine's `Pulfrich`. No route: the page asks the port (`simulate/pulfrich.ts`). */
export interface PulfrichRequest {
  length_m: number;
  amplitude_m: number;
  distance_m: number;
  density: number;
  eye: "none" | "left" | "right";
}

// ── moiré ────────────────────────────────────────────────────────────────────

/** The engine's `Moire`. No route: the page asks the port (`simulate/moire.ts`). */
export interface MoireRequest {
  period_m: number;
  top_period_m: number;
  angle_deg: number;
  x_m: number;
  y_m: number;
}

// ── the Stirling engine ──────────────────────────────────────────────────────

/** The engine's `StirlingEngine`. No route: the page asks the port (`simulate/stirling.ts`). */
export interface StirlingEngineRequest {
  plate_c: number;
  room_c: number;
  chamber_m: number;
  displacer_stroke_m: number;
  clearance_m: number;
  bore_m: number;
  stroke_m: number;
  phase_deg: number;
  inertia_kg_m2: number;
  friction_n_m: number;
  damping_n_m_s: number;
}

// ── unstirring ───────────────────────────────────────────────────────────────

/** The engine's `Couette`. No route: the page asks the port (`simulate/unstir.ts`). */
export interface CouetteRequest {
  inner_m: number;
  outer_m: number;
  viscosity_pa_s: number;
  density_kg_m3: number;
  drop_m: number;
  particles: number;
  seed: number;
}

// ── the convection cells ─────────────────────────────────────────────────────

/** The engine's `Layer`: the oil's depth, the heating the page starts at, the
 *  oil and the top. No route: the page asks the port (`simulate/convection.ts`). */
export interface ConvectionRequest {
  depth_m: number;
  heating_k: number;
  oil: "thin" | "medium" | "thick";
  top: "lid" | "open";
}

// ── square wheels ────────────────────────────────────────────────────────────

/** The engine's `Wheel`. No route: the page asks the port (`simulate/wheels.ts`). */
export interface SquareWheelRequest {
  sides: number;
  inradius_m: number;
}

// ── rollers of constant width ────────────────────────────────────────────────

/** The engine's `Roller`. No route: the page asks the port (`simulate/rollers.ts`). */
export interface RollerRequest {
  shape: "circle" | "triangle" | "pentagon" | "oval";
  width_m: number;
}

// ── the hyperbolic slot ──────────────────────────────────────────────────────

/** The engine's `Rod`. No route: the page asks the port (`simulate/slot.ts`). */
export interface SlotRodRequest {
  distance_m: number;
  slant_deg: number;
  thickness_m: number;
}

// ── the oloid ────────────────────────────────────────────────────────────────

/** The engine's `Body`. No route: the page asks the port (`simulate/oloid.ts`). */
export interface OloidRequest {
  shape: "oloid" | "two_circle";
  radius_m: number;
}

// ── the water bell ───────────────────────────────────────────────────────────

/** The engine's `Bell`. No route: the page asks the port (`simulate/bell.ts`). */
export interface WaterBellRequest {
  flow_l_min: number;
  disc_m: number;
  angle_deg: number;
  nozzle_m: number;
  tension_n_m: number;
  gravity_m_s2: number;
}

// ── the window to the sky ────────────────────────────────────────────────────

/** The engine's `Pool`. No route: the page asks the port (`simulate/window.ts`). */
export interface SkyWindowRequest {
  eye_m: number;
  bottom_m: number;
  index: number;
  dispersion_nm2: number;
}

// ── the floating image ───────────────────────────────────────────────────────

/** The engine's `Mirage` and its `Coin`. No route: the page asks the port (`simulate/mirage.ts`). */
export interface MirageRequest {
  focal_m: number;
  hole_m: number;
  lift_m: number;
  coin: { x_m: number; width_m: number; raised_m: number };
}

// ── Kelvin's thunderstorm ────────────────────────────────────────────────────

/** The engine's `Dropper`. No route: the page asks the port (`simulate/kelvin.ts`). */
export interface KelvinDropperRequest {
  drops_per_s: number;
  gap_m: number;
  coupling_f: number;
  can_f: number;
  drop_kg: number;
  fall_m: number;
}

// ── Rubens' flame tube ───────────────────────────────────────────────────────

/** The engine's `Tube`. No route: the page asks the port (`simulate/rubens.ts`). */
export interface RubensTubeRequest {
  length_m: number;
  gas: "propane" | "methane" | "air";
  damping_per_s: number;
  drive_pa: number;
  gas_pa: number;
}

// ── the singing glass ────────────────────────────────────────────────────────

/** The engine's `Glass` (`glass.py`). No route: the page asks the port (`simulate/glass.ts`). */
export interface SingingGlassRequest {
  radius_m: number;
  wall_m: number;
  height_m: number;
  liquid_kg_m3: number;
}

// ── the whispering dishes ────────────────────────────────────────────────────

/** The engine's `Dishes` (`whisper.py`). No route: the page asks the port (`simulate/whisper.ts`). */
export interface WhisperDishesRequest {
  diameter_m: number;
  depth_m: number;
  efficiency: number;
  distance_m: number;
}

// ── the endless scale ────────────────────────────────────────────────────────

/** The engine's `Envelope` (`shepard.py`). No route: the page asks the port (`simulate/shepard.ts`). */
export interface ShepardEnvelopeRequest {
  peak_hz: number;
  octaves: number;
}

// ── the hot-air organ ────────────────────────────────────────────────────────

/** The engine's `Tube` (`rijke.py`) and the page's start: the grid's place and
 *  its warming. No route: the page asks the port (`simulate/rijke.ts`). */
export interface RijkeTubeRequest {
  length_m: number;
  diameter_m: number;
  air_c: number;
  losses_per_s: number;
  grid_m: number;
  warming_k: number;
}

// ── the falling slinky ───────────────────────────────────────────────────────

/** The engine's `Slinky`. No route: the page asks the port (`simulate/slinky.ts`). */
export interface SlinkyRequest {
  mass_kg: number;
  stiffness_n_m: number;
  closed_m: number;
  pretension_n: number;
}

// ── the heart in the coffee cup ──────────────────────────────────────────────

/** The engine's `Caustic`. No route: the page asks the port (`simulate/caustic.ts`). */
export interface CausticRequest {
  light: "sun" | "lamp";
  from_deg: number;
  distance: number;
  reflections: number;
}

// ── the mirror angle ─────────────────────────────────────────────────────────

/** The engine's `Hinge`. No route: the page asks the port (`simulate/kaleidoscope.ts`). */
export interface KaleidoscopeRequest {
  angle_deg: number;
  block_deg: number;
  block_m: number;
  eye_deg: number;
}

// ── Newton's cannon ──────────────────────────────────────────────────────────

/** The engine's `Cannon` (`newton_cannon.py`). No route: the page asks the port (`simulate/orbit.ts`). */
export interface OrbitCannonRequest {
  height_m: number;
  speed_m_s: number;
}

// ── the pulsing reaction ─────────────────────────────────────────────────────

/** The engine's `Reaction` (`reaction.py`). No route: the page asks the port (`simulate/reaction.ts`). */
export interface ReactionRequest {
  f: number;
  kc: number;
}

// ── the jumping ring ─────────────────────────────────────────────────────────

/** The engine's `Coil` and the exhibit's four rings (`ring.py`). No route: the
 *  page asks the port (`simulate/ring.ts`). */
export interface JumpingRingRequest {
  coil: {
    voltage_v: number;
    frequency_hz: number;
    inductance_h: number;
    resistance_ohm: number;
    coupling: number;
    reach_m: number;
  };
  rings: Array<{
    material: "aluminium" | "copper";
    cold: boolean;
    slit: boolean;
    mean_radius_m: number;
    width_m: number;
    height_m: number;
  }>;
}

// ── the bent electron beam ───────────────────────────────────────────────────

/** The engine's `Tube` and `Magnet` (`beam.py`). No route: the page asks the
 *  port (`simulate/beam.ts`). */
export interface BeamRequest {
  tube: {
    voltage_v: number;
    current_a: number;
    tilt_deg: number;
    turns: number;
    coil_radius_m: number;
    bulb_radius_m: number;
    gun_drop_m: number;
  };
  magnet: {
    x_m: number;
    y_m: number;
    gap_m: number;
    moment_a_m2: number;
    length_m: number;
    north_in: boolean;
  };
}

// ── current from the Earth's field ───────────────────────────────────────────

/** The engine's `Coil`, `Meter` and `Axle` (`inductor.py`) and the crank's
 *  starting rate. No route: the page asks the port (`simulate/inductor.ts`). */
export interface InductorRequest {
  coil: { turns: number; diameter_m: number; wire_diameter_m: number };
  meter: { resistance_ohm: number; full_scale_a: number; period_s: number; damping: number };
  axle: { azimuth_deg: number; dip_deg: number };
  turns_per_s: number;
}

// ── the lasso chain ──────────────────────────────────────────────────────────

/** The engine's `Lasso`. No route: the page asks the port (`simulate/lasso.ts`). */
export interface LassoRequest {
  speed_m_s: number;
  density_kg_m: number;
  gravity_m_s2: number;
  drag_per_s: number;
}

// ── the water rocket ─────────────────────────────────────────────────────────

/** The engine's `Rocket`. No route: the page asks the port (`simulate/rocket.ts`). */
export interface WaterRocketRequest {
  volume_m3: number;
  fill: number;
  gauge_pa: number;
  nozzle_m: number;
  dry_kg: number;
  diameter_m: number;
  drag: number;
  exponent: number;
}

// ── the siren ────────────────────────────────────────────────────────────────

/** The engine's `Disc` (`siren.py`) and the speed the page starts at. No route:
 *  the page asks the port (`simulate/siren.ts`). */
export interface SirenDiscRequest {
  rings: { holes: number; shift: number }[];
  hole: number;
  nozzle: number;
  turns_per_s: number;
}

// ── the theremin ─────────────────────────────────────────────────────────────

/** The engine's `Theremin` (`theremin.py`) and where the hand starts. No
 *  route: the page asks the port (`simulate/theremin.ts`). */
export interface ThereminRequest {
  coil_h: number;
  tank_f: number;
  antenna_f: number;
  hand_m: number;
  gap_m: number;
}

// ── Mozart's dice game ───────────────────────────────────────────────────────

/** The first waltz's seed and how long the page plays a bar (`mozart_dice.py`).
 *  No route: the page asks the port (`simulate/mozart.ts`). */
export interface MozartDiceRequest {
  seed: number;
  bar_s: number;
}

// ── Euler's disk ─────────────────────────────────────────────────────────────

/** The engine's `Disc` (`euler_disk.py`): the toy's disc and its start tilt.
 *  No route: the page asks the port (`simulate/disk.ts`). */
export interface EulerDiskRequest {
  radius_m: number;
  mass_kg: number;
  tilt_deg: number;
}

// ── the chair and the wheel ──────────────────────────────────────────────────

/** The engine's `Wheel` and `Chair` (`swivel.py`): the wheel's rim and spin,
 *  the seated person, the arms and the bearing. No route: the page asks the
 *  port (`simulate/swivel.ts`). */
export interface SwivelRequest {
  wheel: { rim_kg: number; radius_m: number; turns_per_s: number };
  chair: { seated_kg_m2: number; arm_kg: number; shoulder_m: number; reach_m: number; friction_n_m: number };
}

// ── your birthday in π ───────────────────────────────────────────────────────

/** A date the page asks about (`PiDateIn`); the defaults' is the page's first. */
export interface PiDateRequest {
  day: number;
  month: number;
  year: number;
}

/** Where a string stands among the first million decimals (`PiFindOut`):
 *  `first` the decimal place of its first digit, `null` where it is not there. */
export interface PiFind {
  string: string;
  first: number | null;
  count: number;
  positions: number[];
  before: string;
  after: string;
}

/** The answer to a date (`PiDateOut`): both its strings and the page's table. */
export interface PiDateAnswer {
  decimals: number;
  short: PiFind;
  long: PiFind;
  examples: PiFind[];
}

// ── the electrostatic dance ──────────────────────────────────────────────────

/** The engine's `Box` (`electrostatic_dance.py`): the rubbed plate, the beads
 *  and the gap. No route: the page asks the port (`simulate/dance.ts`). */
export interface ElectrostaticDanceRequest {
  plate_charge_c: number;
  radius_m: number;
  gap_m: number;
  held: boolean;
  air: boolean;
  beads: number;
  plate_area_m2: number;
  foam_kg_m3: number;
  restitution: number;
}

// ── the millstone in a circle ────────────────────────────────────────────────

/** The engine's `Mill` (`edge_mill.py`): one wheel, its track and the shaft's
 *  turns a minute. No route: the page asks the port (`simulate/mill.ts`). */
export interface EdgeMillRequest {
  radius_m: number;
  track_m: number;
  mass_kg: number;
  shape: "disc" | "ring";
  rpm: number;
}

// ── Leonardo's bridge ────────────────────────────────────────────────────────

/** The engine's `Bridge` (`leonardo_bridge.py`): the crossbars, the sticks, the
 *  wood and the walker. No route: the page asks the port (`simulate/leonardo.ts`). */
export interface LeonardoBridgeRequest {
  crossbars: number;
  length_m: number;
  thickness_m: number;
  wood_kg_m3: number;
  walker_kg: number;
  walker_at: number;
}

// ── the plucked string ───────────────────────────────────────────────────────

/** The engine's `PluckedString` (`plucked_string.py`) and where and how high the
 *  page plucks it first. No route: the page asks the port (`simulate/pluck.ts`). */
export interface PluckedStringRequest {
  length_m: number;
  tension_n: number;
  density_kg_m: number;
  at: number;
  height_m: number;
}

// ── the trapezoid window ─────────────────────────────────────────────────────

/** The engine's `Trapezoid` (`ames_window.py`): the window, the eye's distance
 *  and its turns a minute. No route: the page asks the port (`simulate/trapezoid.ts`). */
export interface TrapezoidRequest {
  width_m: number;
  tall_m: number;
  taper: number;
  distance_m: number;
  rpm: number;
}

// ── the distorted room ───────────────────────────────────────────────────────

/** The engine's `AmesRoom` (`ames_room.py`) and the page's two people, each an
 *  engine `Person`. No route: the page asks the port (`simulate/room.ts`). */
export interface AmesRoomRequest {
  width_m: number;
  depth_m: number;
  height_m: number;
  eye_m: number;
  ratio: number;
  adult: { along_m: number; height_m: number };
  child: { along_m: number; height_m: number };
}

// ── the organ pipes ──────────────────────────────────────────────────────────

/** The engine's `Pipe` (`organ_pipes.py`). */
export interface OrganPipeRequest {
  length_m: number;
  diameter_m: number;
  stopped: boolean;
  cut_up: number;
  air_c: number;
}

/** The wooden pipe the page starts with, the four tin pipes and the bellows'
 *  pressure. No route: the page asks the port (`simulate/pipes.ts`). */
export interface OrganPipesRequest {
  pipe: OrganPipeRequest;
  tin: OrganPipeRequest[];
  pressure_pa: number;
}

// ── the moon walk ────────────────────────────────────────────────────────────

/** The engine's `Walker` (`moon_walk.py`): the world's gravity, the leg, the
 *  speed over the top of the arc and a jump's push. No route: the page asks the
 *  port (`simulate/moon.ts`). */
export interface MoonWalkerRequest {
  gravity_m_s2: number;
  leg_m: number;
  speed_m_s: number;
  jump_m_s: number;
}

// ── the heat picture ─────────────────────────────────────────────────────────

/** The engine's `Scene` (`thermal_image.py`) and its cups by name, each by
 *  its emissivity. No route: the page asks the port (`simulate/thermal.ts`). */
export interface ThermalSceneRequest {
  water_c: number;
  room_c: number;
  hand_c: number;
  skin: number;
  water: number;
  band: { low_m: number; high_m: number };
  cups: Record<"black" | "metal" | "white" | "glass", { emissivity: number }>;
}

// ── the bicycle that steers itself ───────────────────────────────────────────

/** The engine's `Wheel` (`bicycle.py`): a skate's radius is naught. */
export interface BicycleWheelRequest {
  radius_m: number;
  mass_kg: number;
  diameter_kg_m2: number;
  axle_kg_m2: number;
}

/** The engine's `Body`: a frame's centre of mass from the rear contact, `z` down. */
export interface BicycleBodyRequest {
  x_m: number;
  z_m: number;
  mass_kg: number;
  xx_kg_m2: number;
  xz_kg_m2: number;
  zz_kg_m2: number;
}

/** The engine's `Bicycle`: the benchmark's 25 parameters and gravity. */
export interface BicycleRequest {
  wheelbase_m: number;
  trail_m: number;
  steer_tilt_rad: number;
  gravity_m_s2: number;
  rear: BicycleWheelRequest;
  frame: BicycleBodyRequest;
  fork: BicycleBodyRequest;
  front: BicycleWheelRequest;
}

/** The page's two bicycles, the speed it starts at and the push. No route:
 *  the page asks the port (`simulate/bicycle.ts`). */
export interface BicycleExhibitRequest {
  benchmark: BicycleRequest;
  skate: BicycleRequest;
  speed_m_s: number;
  push_rad_s: number;
}

// ── the breakfast egg ────────────────────────────────────────────────────────

/** The engine's `Egg` (`boiled_egg.py`). No route: the page asks the port (`simulate/egg.ts`). */
export interface BoiledEggRequest {
  mass_g: number;
  start_c: number;
  altitude_m: number;
}

// ── the forest fire ──────────────────────────────────────────────────────────

/** The exhibit's forest: its grid, side, density and seed. No route: the page
 *  asks the port (`simulate/forest.ts`). */
export interface ForestFireRequest {
  lattice: "square" | "triangular";
  size: number;
  density: number;
  seed: number;
}

// ── the random walk ──────────────────────────────────────────────────────────

/** The exhibit's walk: its steps, its seed and the crowd sent out. No route:
 *  the page asks the port (`simulate/wander.ts`). */
export interface RandomWalkRequest {
  steps: number;
  seed: number;
  walkers: number;
}

// ── the blind spot ───────────────────────────────────────────────────────────

/** The engine's `BlindSpot` (`blind_spot.py`): the dot's distance from the
 *  cross and its width, and the open eye. No route: the page asks the port
 *  (`simulate/blindspot.ts`). */
export interface BlindSpotRequest {
  separation_mm: number;
  dot_mm: number;
  eye: "right" | "left";
}

// ── how many in the jar ──────────────────────────────────────────────────────

/** The exhibit's jar, its count one of the four the page offers, and its
 *  first crowd's seed (`crowd_guess.py`). No route: the page asks the port
 *  (`simulate/guess.ts`). */
export interface CrowdGuessRequest {
  jar: 54 | 139 | 659 | 5897;
  seed: number;
}

// ── when the ice holds ───────────────────────────────────────────────────────

/** The engine's `Lake` (`lake_ice.py`): the air, the frost's days, the snow
 *  on the ice and the wind's heat transfer. No route: the page asks the port
 *  (`simulate/ice.ts`). */
export interface LakeIceRequest {
  air_c: number;
  days: number;
  snow_m: number;
  wind_w_m2_k: number;
}

// ── the dancing hose ─────────────────────────────────────────────────────────

/** The engine's `Hose` (`water_hose.py`): its length below the clamp, its
 *  bore, its bending stiffness, its own mass per metre and gravity. */
export interface HoseRequest {
  length_m: number;
  inner_m: number;
  stiffness_n_m2: number;
  mass_kg_m: number;
  gravity_m_s2: number;
}

/** The page's hose and the flow it starts at, L/min. No route: the page asks
 *  the port (`simulate/hose.ts`). */
export interface HoseExhibitRequest {
  hose: HoseRequest;
  flow_l_min: number;
}

// ── the spikes in the ferrofluid ─────────────────────────────────────────────

/** The engine's `Dish` (`ferrofluid.py`): which of its three fluids, and the
 *  applied field in mT. No route: the page asks the port
 *  (`simulate/ferrofluid.ts`). */
export interface FerrofluidDishRequest {
  fluid: "thick" | "medium" | "thin";
  field_mt: number;
}

// ── the hollow face ──────────────────────────────────────────────────────────

/** The engine's `Mask` (`hollow_face.py`): the eye's distance from the mask,
 *  its hollow side or a raised face, and the lamp above or below. No route:
 *  the page asks the port (`simulate/mask.ts`). */
export interface MaskRequest {
  distance_m: number;
  hollow: boolean;
  light: "above" | "below";
}

// ── Coriolis at the billiard table ───────────────────────────────────────────

/** The engine's `Shot` (`billiards.py`): the cut angle, the cue's height over
 *  the ball's radius, the cue ball's speed at the hit and the cloth's sliding
 *  friction. No route: the page asks the port (`simulate/billiards.ts`). */
export interface BilliardsRequest {
  cut_deg: number;
  tip: number;
  speed_m_s: number;
  friction: number;
}

// ── Galileo's bells ──────────────────────────────────────────────────────────

/** The engine's `Ramp` (`galileo_ramp.py`): the slope, the track's length, the
 *  ball's diameter, the groove's width and the ball's mass; and how many bells
 *  the page starts with. No route: the page asks the port (`simulate/ramp.ts`). */
export interface RampRequest {
  angle_deg: number;
  length_m: number;
  ball_m: number;
  groove_m: number;
  mass_kg: number;
  count: number;
}

// ── the warm front ───────────────────────────────────────────────────────────

/** The engine's `Front` (`warm_front.py`): the channel's depth, the warm air's
 *  temperature, how much colder the cold air is and the warm air's dew point.
 *  No route: the page asks the port (`simulate/front.ts`). */
export interface WarmFrontRequest {
  depth_m: number;
  warm_c: number;
  contrast_k: number;
  dew_c: number;
}

// ── the felt temperature ─────────────────────────────────────────────────────

/** The engine's `Chill` (`wind_chill.py`): the air, °C, and the wind at 10 m,
 *  km/h. No route: the page asks the port (`simulate/chill.ts`). */
export interface WindChillRequest {
  air_c: number;
  wind_kmh: number;
}

// ── the slanting mortar lines ────────────────────────────────────────────────

/** The engine's `Wall` (`cafe_wall.py`): how far the row below is shifted, in
 *  tiles, the mortar's grey (0 black, 1 white) and its width in tile heights.
 *  No route: the page asks the port (`simulate/tiles.ts`). */
export interface TilesRequest {
  offset: number;
  grey: number;
  mortar: number;
}

// ── the ball launcher ────────────────────────────────────────────────────────

/** The engine's `Launcher` (`ball_launcher.py`): the two rims' speeds, the
 *  wheels side by side or one above the other, the throw's angle and height,
 *  where the bend is read, and the air's density. No route: the page asks the
 *  port (`simulate/launcher.ts`). */
export interface LauncherRequest {
  wheel1_m_s: number;
  wheel2_m_s: number;
  layout: "side" | "stacked";
  elevation_deg: number;
  height_m: number;
  distance_m: number;
  air_kg_m3: number;
}

// ── the compass needles ──────────────────────────────────────────────────────

/** The engine's `Disc` (`compass_needles.py`): the lattice and the needles'
 *  spacing in m. No route: the page asks the port (`simulate/compass.ts`). */
export interface CompassDiscRequest {
  lattice: "square" | "triangular";
  spacing_m: number;
}

// ── the coloured shadows ─────────────────────────────────────────────────────

/** The engine's `Lamp` (`coloured_shadows.py`): along the wall and before it,
 *  m, and its brightness, a share of its full light. */
export interface ShadowsLampRequest {
  x_m: number;
  distance_m: number;
  brightness: number;
}

/** The engine's `Scene`: the red, green and blue lamps, their discs across in
 *  m, and the object, a hand or a rod, along the wall and before it in m. No
 *  route: the page asks the port (`simulate/shadows.ts`). */
export interface ShadowsSceneRequest {
  red: ShadowsLampRequest;
  green: ShadowsLampRequest;
  blue: ShadowsLampRequest;
  lamp_m: number;
  shape: "hand" | "rod";
  object_x_m: number;
  object_distance_m: number;
}

// ── the vibrating drumhead ───────────────────────────────────────────────────

/** The engine's `Membrane` (`drum_membrane.py`): its radius, its tension per
 *  metre of edge and its mass per area; and the page's start, the mode
 *  `(m, n)` it swings in under the lamp's flashes a second. No route: the
 *  page asks the port (`simulate/drum.ts`). */
export interface DrumMembraneRequest {
  radius_m: number;
  tension_n_m: number;
  density_kg_m2: number;
  m: number;
  n: number;
  lamp_hz: number;
}

// ── the inverted pendulum ────────────────────────────────────────────────────

/** A stored swing-up path for two or three links (`cart_pole_swing.SwingPath`). */
export interface CartPolePathRequest {
  links: number;
  duration_s: number;
  harmonics: number[];
  coefficients: number[];
}

/** One point of the map: the most latency `links` links hold at a sample rate. */
export interface CartPoleLimitRequest {
  links: number;
  rate_hz: number;
  latency_s: number | null;
}

/** The page's links, the controller's start, the nudge, the stored paths and
 *  the map (`cart_pole_paths.py`). No route: the page asks the port
 *  (`simulate/cartpole.ts`). */
export interface CartPoleExhibitRequest {
  chain: { length_m: number; weight_kg: number };
  rate_hz: number;
  latency_s: number;
  nudge_n_s: number;
  paths: CartPolePathRequest[];
  limits: CartPoleLimitRequest[];
}

// ── the tea leaves in the cup ────────────────────────────────────────────────

/** The engine's `Cup` (`tea_leaves.py`): how fast a stir or the cup turns,
 *  turns a minute, and how deep the water stands. No route: the page asks the
 *  port (`simulate/teacup.ts`). */
export interface TeacupRequest {
  speed_rpm: number;
  depth_m: number;
}

// ── the rattleback ───────────────────────────────────────────────────────────

/** The engine's `Stone` (`rattleback.py`): the centre of mass above the lowest
 *  point, the curvatures across and along, their skew against the axes of
 *  inertia, Bondi's α, β, γ. No route: the page asks the port
 *  (`simulate/rattleback.ts`). */
export interface RattlebackRequest {
  height_m: number;
  across: number;
  along: number;
  skew_deg: number;
  alpha: number;
  beta: number;
  gamma: number;
}

// ── the birthday paradox ─────────────────────────────────────────────────────

/** The page's first room (`birthday.py`): what counts as a match, how
 *  birthdays fall, the room's seed and the people in it as the page starts. No
 *  route: the page asks the port (`simulate/birthday.ts`). */
export interface BirthdayRequest {
  variant: "pair" | "triple" | "you";
  births: "even" | "real";
  seed: number;
  people: number;
}

// ── Caesar's shift ───────────────────────────────────────────────────────────

/** The page's start (`caesar_cipher.py`): the language whose letter shares
 *  crack the text (and whose book it starts with), the wheel's shift, the
 *  first run's seed. No route: the page asks the port (`simulate/caesar.ts`). */
export interface CaesarRequest {
  language: "de" | "en" | "fr" | "es" | "it";
  shift: number;
  seed: number;
}

// ── the talking tubes ────────────────────────────────────────────────────────

/** The page's start (`vowel_tubes.py`): which tube for which vowel, the air's
 *  temperature, the buzz's pitch and the open end. No route: the page asks
 *  the port (`simulate/vowels.ts`). */
export interface VowelsRequest {
  kind: "straight" | "plates" | "mri";
  vowel: "a" | "e" | "i" | "o" | "u";
  temperature_c: number;
  pitch_hz: number;
  end: "corrected" | "ideal";
}

// ── the tuning fork's pure tone ──────────────────────────────────────────────

/** The engine's `Fork` (`tuning_fork.py`) and the page's start: where the blow
 *  lands, the mallet, the ear's distance and its direction from the tines'
 *  line. No route: the page asks the port (`simulate/tuningfork.ts`). */
export interface TuningForkRequest {
  length_m: number;
  thickness_m: number;
  youngs_pa: number;
  density_kg_m3: number;
  at: number;
  mallet: "hard" | "soft";
  distance_m: number;
  turn_deg: number;
}

// ── the sounding bars ────────────────────────────────────────────────────────

/** The engine's `Bar` (`xylophone.py`) and the page's start: where the bar is
 *  struck, the run's slope and its tune. No route: the page asks the port
 *  (`simulate/xylophone.ts`). */
export interface XylophoneRequest {
  length_m: number;
  thickness_m: number;
  depth: number;
  width: number;
  youngs_pa: number;
  density_kg_m3: number;
  at: number;
  angle_deg: number;
  melody: "scale" | "jacques";
}

// ── the cloud chamber ────────────────────────────────────────────────────────

/** The page's start (`cloud_chamber.py`): the engine's `Chamber` and
 *  `Descent` and the first run's seed. No route: the page asks the port
 *  (`simulate/cloud.ts`). */
export interface CloudChamberRequest {
  chamber: {
    side_m: number;
    height_m: number;
    top_c: number;
    plate_c: number;
    threshold: number;
    radon_bq_m3: number;
  };
  descent: { production_m: number; ground_mev: number; loss_mev_m: number };
  seed: number;
}

// ── vortices in the gap ──────────────────────────────────────────────────────

/** The engine's `Cylinders` (`taylor_couette.py`): the inner and the outer
 *  radius, the water's height and its viscosity; and the page's start, the
 *  inner and the outer cylinder's turns a minute. No route: the page asks the
 *  port (`simulate/couette.ts`). */
export interface TaylorCouetteRequest {
  inner_radius_m: number;
  outer_radius_m: number;
  height_m: number;
  viscosity_m2_s: number;
  inner_rpm: number;
  outer_rpm: number;
}

// ── kites and darts ──────────────────────────────────────────────────────────

/** The page's start (`penrose.py`): the patch the cuts start from, the sun or
 *  the star, and how often it is cut. No route: the page asks the port
 *  (`simulate/penrose.ts`). */
export interface PenroseRequest {
  start: "sun" | "star";
  steps: number;
}

// ── conic sections of light ──────────────────────────────────────────────────

/** The engine's `Setup` (`laser_conics.py`): the beam's angle from the cone's
 *  axis, °; the screen's angle to the axis, ° (90 straight across); the
 *  screen's axle from the laser, m. No route: the page asks the port
 *  (`simulate/conics.ts`). */
export interface ConicsRequest {
  half_angle_deg: number;
  tilt_deg: number;
  distance_m: number;
}

// ── one shadow for every triangle ────────────────────────────────────────────

/** The engine's `Setup` (`central_projection.py`): the lamp's distance from
 *  the wall, m; the cardboard triangle; the plane it is held in, tilted (its
 *  top towards the wall) and turned (its right edge towards the lamp), °, and
 *  where it crosses the lamp's perpendicular, m. No route: the page asks the
 *  port (`simulate/triangles.ts`). */
export interface TrianglesRequest {
  lamp_m: number;
  triangle: "equilateral" | "right" | "thin" | "obtuse";
  tilt_deg: number;
  turn_deg: number;
  distance_m: number;
}

// ── the chain fountain ───────────────────────────────────────────────────────

/** The engine's `Fountain` (`chain_fountain.py`): the drop from the pile in
 *  the beaker to the floor, m; the pile's push α and the floor's pull β, over
 *  λv²; the chain's length, m. No route: the page asks the port
 *  (`simulate/chain.ts`). */
export interface ChainFountainRequest {
  drop_m: number;
  alpha: number;
  beta: number;
  chain_m: number;
}

// ── floating over graphite ───────────────────────────────────────────────────

/** The page's start (`diamagnetic_levitation.py`): the cube's edge, m; the
 *  floor under it; the ring's face over the floor, m. No route: the page asks
 *  the port (`simulate/graphite.ts`). */
export interface GraphiteRequest {
  edge_m: number;
  floor: "pyrolytic" | "bismuth" | "edge" | "none";
  ring_m: number;
}

// ── the vortex street ────────────────────────────────────────────────────────

/** The engine's `Rod` (`vortex_street.py`): the rod's diameter, m; the
 *  stream's speed, m/s; the liquid. No route: the page asks the port
 *  (`simulate/vortex.ts`). */
export interface VortexStreetRequest {
  diameter_m: number;
  speed_m_s: number;
  liquid: "water" | "oil";
}

// ── the Magdeburg hemispheres ────────────────────────────────────────────────

/** The engine's `Hemispheres` (`magdeburg.py`) and the page's start: the
 *  strokes pumped, the horses in a team, two teams or one against a tree. No
 *  route: the page asks the port (`simulate/magdeburg.ts`). */
export interface MagdeburgRequest {
  diameter_m: number;
  stroke_l: number;
  dead_l: number;
  altitude_m: number;
  strokes: number;
  horses: number;
  teams: "two" | "tree";
}

// ── the wire through the ice ─────────────────────────────────────────────────

/** The engine's `Wire` (`regelation.py`) twice, side by side in one block:
 *  the two wires' materials and what they share, the diameter, the mass on
 *  each and the block's thickness along them. No route: the page asks the
 *  port (`simulate/wire.ts`). */
export interface WireRequest {
  left: "copper" | "aluminium" | "steel" | "stainless" | "nylon";
  right: "copper" | "aluminium" | "steel" | "stainless" | "nylon";
  diameter_m: number;
  load_kg: number;
  width_m: number;
}

// ── three balls on a string ──────────────────────────────────────────────────

/** The page's start: one to three of the engine's balls (`whirl.py`) on
 *  pieces of string 0.5 to 1.2 m long, and the motor's speed, turns a minute.
 *  No route: the page asks the port (`simulate/whirl.ts`). */
export interface WhirlRequest {
  count: number;
  link_m: number;
  rpm: number;
}

// ── the bathtub vortex ───────────────────────────────────────────────────────

/** The engine's `Drain` (`bathtub.py`): the outflow, litres a minute; the
 *  water's speed round the axis along the wall, m/s; the drain across and the
 *  water's depth, m. No route: the page asks the port (`simulate/drain.ts`). */
export interface DrainRequest {
  outflow_l_min: number;
  swirl_m_s: number;
  drain_m: number;
  depth_m: number;
}

// ── floating on air ──────────────────────────────────────────────────────────

/** The engine's `Disc` (`air_cushion.py`) and the page's start: the disc's
 *  diameter, mass and thickness; the table's pressure, Pa; the push, m/s. No
 *  route: the page asks the port (`simulate/hover.ts`). */
export interface AirCushionRequest {
  diameter_m: number;
  mass_kg: number;
  thickness_m: number;
  supply_pa: number;
  push_m_s: number;
}

// ── power from the legs ──────────────────────────────────────────────────────

/** The engine's `Cup` and `Loads` (`pedal_generator.py`) and the page's start:
 *  the rider whose power sets the cadence. No route: the page asks the port
 *  (`simulate/pedal.ts`). */
export interface PedalRequest {
  water_kg: number;
  start_c: number;
  heater: boolean;
  bulb: boolean;
  led: boolean;
  rider: "labourer" | "fit" | "cyclist";
}

// ── the tablecloth trick ─────────────────────────────────────────────────────

/** The engine's `Tablecloth` (`tablecloth.py`) and the page's start: the pull,
 *  m/s; the dish's friction on the cloth and on the bare table; the cloth's far
 *  edge and the table's edge from the dish, m; the dish. No route: the page
 *  asks the port (`simulate/tablecloth.ts`). */
export interface TableclothRequest {
  speed_m_s: number;
  cloth_mu: number;
  table_mu: number;
  behind_m: number;
  edge_m: number;
  dish: "plate" | "glass" | "bottle";
}

// ── solar cells in a row ─────────────────────────────────────────────────────

/** The page's start (`solar_cell.py`): the light, the lamp's distance, m, each
 *  of the four cells' covered share, the bypass diodes. No route: the page
 *  asks the port (`simulate/solar.ts`). */
export interface SolarRequest {
  source: "lamp" | "sun";
  distance_m: number;
  covers: number[];
  bypass: boolean;
}

// ── the pupil and the light ──────────────────────────────────────────────────

/** The page's start (`pupil.py`): the luminance, cd/m²; the observer's age,
 *  years; the bright field's diameter, degrees; the eyes the light falls in.
 *  No route: the page asks the port (`simulate/pupil.ts`). */
export interface PupilRequest {
  luminance_cd_m2: number;
  age_years: number;
  field_deg: number;
  eyes: 1 | 2;
}

// ── the mirror's hot spot ────────────────────────────────────────────────────

/** The page's start (`concave_heat.py`): the mirror (diameter, focal length,
 *  reflectance), the lamp (power, face, distance), the light and the hand's
 *  distance from the mirror, metres. No route: the page asks the port
 *  (`simulate/hotspot.ts`). */
export interface HotspotRequest {
  diameter_m: number;
  focal_m: number;
  reflectance: number;
  power_w: number;
  face_m: number;
  distance_m: number;
  source: "lamp" | "sun";
  hand_m: number;
}

// ── the terrella ─────────────────────────────────────────────────────────────

/** The engine's `Terrella` (`terrella.py`): the magnet's field at the globe's
 *  equator, T; the electrons' energy, eV; the magnet's tilt towards the stream,
 *  °. No route: the page asks the port (`simulate/terrella.ts`). */
export interface TerrellaRequest {
  field_t: number;
  energy_ev: number;
  tilt_deg: number;
}

// ── the sparkling grid ───────────────────────────────────────────────────────

/** The engine's `Grid` (`hermann_grid.py`): a square's side and a line's width
 *  in degrees of visual angle, how far from where one looks the field is read,
 *  °, and the discs and the waves. No route: the page asks the port
 *  (`simulate/hermann.ts`). */
export interface HermannRequest {
  square_deg: number;
  line_deg: number;
  eccentricity_deg: number;
  discs: boolean;
  wavy: boolean;
}

// ── the depth amplifier ──────────────────────────────────────────────────────

/** The engine's `Device` and scene (`depth_amplifier.py`): the viewpoints'
 *  distance, m, the stereoacuity, ″, the scene's things and the one the page
 *  starts looking at. No route: the page asks the port (`simulate/depth.ts`). */
export interface DepthRequest {
  base_m: number;
  acuity_arcsec: number;
  scene: { kind: "post" | "tree" | "house" | "tower" | "mountain"; distance_m: number; height_m: number }[];
  chosen: "post" | "tree" | "house" | "tower" | "mountain";
}

// ── the sundial you stand in ─────────────────────────────────────────────────

/** The engine's `Dial` and `Moment` (`analemmatic_sundial.py`): half the
 *  ellipse's width and the raised hand's height, m; the dial's latitude and
 *  longitude, °; the page's first year, day of the year and the Swiss clock's
 *  hour. No route: the page asks the port (`simulate/sundial.ts`). */
export interface SundialRequest {
  half_width_m: number;
  hand_m: number;
  latitude_deg: number;
  longitude_deg: number;
  year: number;
  day: number;
  clock_h: number;
}

// ── the echo tube ────────────────────────────────────────────────────────────

/** The engine's `Tube` (`echo_tube.py`): its length and inside diameter, m,
 *  and the air's temperature, °C; the page's start, the frequency its figures
 *  are for, the call and where it is made. No route: the page asks the port
 *  (`simulate/echo.ts`). */
export interface EchoTubeRequest {
  length_m: number;
  diameter_m: number;
  air_c: number;
  hz: number;
  call: "clap" | "shout" | "whistle";
  place: "rim" | "middle";
}

// ── the branching ink ────────────────────────────────────────────────────────

/** The exhibit's run, its particles, sticking probability and seed, and its
 *  cell, the plates' gap, mm, and the boundary's speed, mm/s. No route: the
 *  page asks the port (`simulate/ink.ts`). */
export interface InkFractalRequest {
  particles: number;
  sticking: number;
  seed: number;
  gap_mm: number;
  speed_mm_s: number;
}

// ── the floating superconductor ──────────────────────────────────────────────

/** The engine's `Setup` (`superconductor.py`): the gap at the cooling, m; the
 *  disc's mass, kg; floating above the magnet or hanging below it; its
 *  temperature, K. No route: the page asks the port (`simulate/superconductor.ts`). */
export interface SuperconductorRequest {
  cooling_gap_m: number;
  mass_kg: number;
  side: "above" | "below";
  temperature_k: number;
}

// ── the drinking bird ────────────────────────────────────────────────────────

/** The engine's `Air` (`drinking_bird.py`): the room's temperature, °C, and its
 *  relative humidity, %. No route: the page asks the port (`simulate/bird.ts`). */
export interface BirdRequest {
  air_c: number;
  humidity_pct: number;
}

// ── the coin sorter ──────────────────────────────────────────────────────────

/** The engine's `Sorter` (`eddy_sorter.py`): how fast the magnet sweeps under
 *  the coins, m/s. No route: the page asks the port (`simulate/coins.ts`). */
export interface CoinSorterRequest {
  sweep_m_s: number;
}

// ── sinking with closed eyes ─────────────────────────────────────────────────

/** The engine's `Platform` (`vestibular.py`): how far it sinks, m, how fast it
 *  starts and brakes, m/s², its top speed, m/s, and whether the visitor's eyes
 *  are open. No route: the page asks the port (`simulate/sinking.ts`). */
export interface SinkingPlatformRequest {
  drop_m: number;
  accel_m_s2: number;
  top_m_s: number;
  eyes_open: boolean;
}

// ── the fire whirl ───────────────────────────────────────────────────────────

/** The engine's `Whirl` (`fire_whirl.py`): the slats' angle from the radius,
 *  degrees, and the fire's heat release, kW. No route: the page asks the port
 *  (`simulate/tornado.ts`). */
export interface FireWhirlRequest {
  angle_deg: number;
  power_kw: number;
}

// ── feeling a current ────────────────────────────────────────────────────────

/** The engine's `Touch` (`feel_current.py`): the knob's voltage, V; dry or
 *  wet fingertips; alternating or direct current. No route: the page asks the
 *  port (`simulate/feel.ts`). */
export interface FeelRequest {
  volts: number;
  skin: "dry" | "wet";
  kind: "ac" | "dc";
}

// ── the floating ring magnets ────────────────────────────────────────────────

/** The engine's `Ring` and `Stack` (`ring_magnets.py`): the ring's outer
 *  diameter, its hole and its thickness, m, its remanence, T, and material;
 *  how many rings, and the hand's push on the top one, N. No route: the page
 *  asks the port (`simulate/stack.ts`). */
export interface StackRequest {
  outer_m: number;
  inner_m: number;
  thickness_m: number;
  remanence_t: number;
  material: "ferrite" | "neodymium";
  rings: number;
  push_n: number;
}

// ── the jumping water arcs ───────────────────────────────────────────────────

/** The engine's `Jet` (`water_arcs.py`) and the page's start: the head at the
 *  nozzle, m; its angle, °; its bore, m; how long the valve stays open for a
 *  piece, s; whether the valve stays open or cuts the jet. No route: the page
 *  asks the port (`simulate/arcs.ts`). */
export interface ArcsRequest {
  head_m: number;
  angle_deg: number;
  nozzle_m: number;
  open_s: number;
  valve: "steady" | "pieces";
}

// ── the ballistic pendulum ───────────────────────────────────────────────────

/** The page's start (`ballistic.py`): the box of sand or Robins' pendulum; the
 *  box's mass, kg, and its rods' length, m; the ball's mass, kg, and speed,
 *  m/s; the face it strikes, soft (it stays) or hard (it bounces back), and the
 *  hard face's restitution. No route: the page asks the port
 *  (`simulate/ballistic.ts`). */
export interface BallisticRequest {
  pendulum: "box" | "robins";
  mass_kg: number;
  length_m: number;
  ball_kg: number;
  speed_m_s: number;
  face: "soft" | "hard";
  restitution: number;
}

// ── the prisoner's dilemma ───────────────────────────────────────────────────

/** The page's start (`dilemma.py`): the strategy across the table, a move's
 *  chance to go wrong, the chance of another round, the temptation (reward 3,
 *  punishment 1 and sucker's 0 kept), the generations followed and the
 *  reader's first game's seed. No route: the page asks the port
 *  (`simulate/dilemma.ts`). */
export interface DilemmaRequest {
  opponent: "allc" | "alld" | "tft" | "gtft" | "wsls" | "grim" | "random";
  mistake: number;
  w: number;
  temptation: number;
  generations: number;
  seed: number;
}

// ── fire from air ────────────────────────────────────────────────────────────

/** The engine's `Piston` (`fire_piston.py`) and the page's start: the bore and
 *  the air column, m; how far the push squeezes the air and how long it takes,
 *  s; the room's temperature, K; whether the wall cools the air or insulates;
 *  the tinder. No route: the page asks the port (`simulate/piston.ts`). */
export interface PistonRequest {
  bore_m: number;
  length_m: number;
  ratio: number;
  stroke_s: number;
  room_k: number;
  wall: "cools" | "insulates";
  tinder: "cotton" | "paper" | "charcloth";
}

// ── the split picture ────────────────────────────────────────────────────────

/** The page's start (`visual_shares.py`): the picture, the patterns sheet 1
 *  draws from and the pair's seed; where sheet 2 lies, subpixels to the right
 *  and down (beside sheet 1 at 44); a subpixel's size, mm, and the reader's
 *  distance, m. No route: the page asks the port (`simulate/shares.ts`). */
export interface SharesRequest {
  picture: "heart" | "key" | "star" | "eye";
  scheme: "six" | "two" | "one";
  seed: number;
  dx: number;
  dy: number;
  subpixel_mm: number;
  distance_m: number;
}

// ── the bucket radio ─────────────────────────────────────────────────────────

/** The engine's `Radio` (`bucket_radio.py`) and the page's start: across the
 *  vessel's bottom and its depth, m; its lid; the pin's speed, m/s, and its
 *  tip, m; the tone, Hz; whether a vessel sits on the pin, and which. No route:
 *  the page asks the port (`simulate/bucket.ts`). */
export interface BucketRequest {
  bottom_d_m: number;
  depth_m: number;
  lid: boolean;
  speed_m_s: number;
  pin_d_m: number;
  hz: number;
  on: boolean;
  vessel: "cup" | "jar" | "bucket";
}

// ── the bottle organ ─────────────────────────────────────────────────────────

/** The engine's `Bottle` (`helmholtz.py`) and the page's start: the body
 *  across, m, and its air, m³; the neck across and long, m; the air, °C; which
 *  of the page's three bottles, and the tune. No route: the page asks the port
 *  (`simulate/bottles.ts`). */
export interface BottlesRequest {
  body_d_m: number;
  volume_m3: number;
  neck_d_m: number;
  neck_l_m: number;
  air_c: number;
  bottle: "wine" | "tea" | "soda";
  melody: "scale" | "twinkle" | "joy";
}

// ── the cube through the cube ────────────────────────────────────────────────

/** The engine's `Passage` (`rupert.py`) and the page's start: the solid, the
 *  tunnel's direction through it and the one the copy is seen along (azimuth
 *  and tilt, degrees), the copy's turn about the tunnel and its shift across
 *  it. No route: the page asks the port (`simulate/rupert.ts`). */
export interface RupertRequest {
  solid: "cube" | "tetrahedron" | "octahedron" | "dodecahedron" | "icosahedron";
  theta_deg: number;
  phi_deg: number;
  copy_theta_deg: number;
  copy_phi_deg: number;
  turn_deg: number;
  shift_x: number;
  shift_y: number;
}

// ── bubbles in thick oil ─────────────────────────────────────────────────────

/** The engine's `Bubbles` (`slow_bubbles.py`) and the page's start: the oil's
 *  kinematic viscosity, mm²/s; the first bubble across and the second, m; how
 *  long after the first the second leaves the nozzle, s; whether the bubbles'
 *  surface is clean or rigid. No route: the page asks the port
 *  (`simulate/bubbles.ts`). */
export interface BubblesRequest {
  viscosity_mm2_s: number;
  first_m: number;
  second_m: number;
  delay_s: number;
  surface: "mobile" | "rigid";
}

// ── the jump in the sink ─────────────────────────────────────────────────────

/** The engine's `Sink` (`hydraulic_jump.py`) and the page's start: the tap's
 *  flow, L/min; its bore's radius, m; from its mouth down to the bottom, m; the
 *  liquid; whether the water outside stands as an open edge holds it or as a
 *  wall does; the wall's depth, m. No route: the page asks the port
 *  (`simulate/jump.ts`). */
export interface JumpRequest {
  flow_l_min: number;
  nozzle_m: number;
  fall_m: number;
  liquid: "water" | "soapy" | "glycol" | "glycerine";
  edge: "open" | "wall";
  depth_m: number;
}

// ── the magnet that turns light ──────────────────────────────────────────────

/** The engine's `Setup` (`faraday_rotation.py`) and the page's start: the
 *  sample in the coil and its length, m; the current set, A, and whether it is
 *  switched on; the analyser's angle, °; white light or one colour, nm; once
 *  through the coil, or there and back. No route: the page asks the port
 *  (`simulate/faraday.ts`). */
export interface FaradayRequest {
  sample: "water" | "flint" | "heavy" | "garnet";
  length_m: number;
  current_a: number;
  on: boolean;
  analyser_deg: number;
  light: "white" | "line";
  nm: number;
  passes: 1 | 2;
}

// ── the rings under the lens ─────────────────────────────────────────────────

/** The engine's `Rings` (`newton_rings.py`) and the page's start: the light and
 *  the one colour's wavelength, nm; a lens or a flat on the plate, the lens's
 *  radius, m, the flat's wedge, µm a centimetre; the gap's filling, the plate's
 *  glass and its hollow, µm; the side seen from; the view's radius, mm. No
 *  route: the page asks the port (`simulate/rings.ts`). */
export interface RingsRequest {
  light: "sodium" | "mono" | "white";
  mono_nm: number;
  glass: "lens" | "flat";
  radius_m: number;
  wedge_um_cm: number;
  gap: "air" | "water" | "oil";
  plate: "crown" | "flint";
  hollow_um: number;
  seen: "above" | "below";
  field_mm: number;
}

// ── one wire, two shapes ─────────────────────────────────────────────────────

/** The engine's `Wire` (`two_views.py`) and the page's start: the outline the
 *  front eye sees and the one the back eye sees, their widths, m; each eye
 *  point's distance from the middle, m; where the reader looks from, degrees
 *  round from the front eye and up. No route: the page asks the port
 *  (`simulate/cylinder.ts`). */
export interface CylinderRequest {
  front: "square" | "circle" | "triangle" | "star";
  back: "square" | "circle" | "triangle" | "star";
  front_m: number;
  back_m: number;
  eye_m: number;
  around_deg: number;
  up_deg: number;
}

// ── throwing through prism goggles ───────────────────────────────────────────

/** The engine's `Goggles` (`prism_goggles.py`) and the page's start: the
 *  prisms' power, prism dioptres; the ring's distance, m; whether the goggles
 *  are on; the throws' seed. No route: the page asks the port
 *  (`simulate/goggles.ts`). */
export interface GogglesRequest {
  dioptres: number;
  distance_m: number;
  worn: boolean;
  seed: number;
}

// ── when does the spark jump? ────────────────────────────────────────────────

/** The engine's `Tube` (`paschen.py`) and the page's start: the gas; the gap
 *  between the discs, m; the gas's pressure, Pa; the electrons an ion frees
 *  from the cathode; the supply's voltage, V. No route: the page asks the port
 *  (`simulate/spark.ts`). */
export interface SparkRequest {
  gas: "air" | "nitrogen" | "argon" | "helium" | "hydrogen" | "co2";
  gap_m: number;
  pressure_pa: number;
  gamma: number;
  supply_v: number;
}

// ── the pendulum pumped by its rope ──────────────────────────────────────────

/** The engine's `Rope` (`pumped_pendulum.py`) and the page's start: the rope
 *  let out, m; the share of it a pull takes in; the bob let go, °; friction on
 *  or off; where in the swing the automatic hand pulls, °; who pulls. No route:
 *  the page asks the port (`simulate/pumping.ts`). */
export interface PumpingRequest {
  length_m: number;
  pull: number;
  start_deg: number;
  friction: boolean;
  timing_deg: number;
  hand: "own" | "auto";
}

// ── the ball in the loop ─────────────────────────────────────────────────────

/** The engine's `Loop` (`loop_the_loop.py`) and the page's start: the loop's
 *  radius where the ball runs, m; the ball across, m; how far apart two rails
 *  touch it, m; the body; the centre's start above its lowest point, m. No
 *  route: the page asks the port (`simulate/loop.ts`). */
export interface LoopRequest {
  loop_m: number;
  ball_m: number;
  gap_m: number;
  body: "solid" | "hollow" | "block";
  start_m: number;
}

// ── the racket that turns over ───────────────────────────────────────────────

/** The engine's `Throw` (`racket_flip.py`) and the page's start: the body; a
 *  box's sides, longest first, m; the axis spun about; turns a second; the
 *  angular velocity's angle off the axis, °. No route: the page asks the port
 *  (`simulate/racket.ts`). */
export interface RacketRequest {
  shape: "racket" | "phone" | "book" | "box";
  length_m: number;
  width_m: number;
  thickness_m: number;
  axis: 1 | 2 | 3;
  spin_hz: number;
  wobble_deg: number;
}

// ── the top that stands on its head ──────────────────────────────────────────

/** The engine's `Top` (`tippe_top.py`) and the page's start: the ball's radius,
 *  m, and mass, kg; the centre of mass off the middle as a share of the radius;
 *  C over M·R² and A over C; the friction coefficient; the spin at the start,
 *  rad/s, and the axis's tilt then, rad. No route: the page asks the port
 *  (`simulate/tippe.ts`). */
export interface TippeRequest {
  radius_m: number;
  mass_kg: number;
  offset: number;
  axial: number;
  ratio: number;
  friction: number;
  spin_rad_s: number;
  tilt_rad: number;
}

// ── two blocks count π ───────────────────────────────────────────────────────

/** The engine's `Blocks` (`pi_blocks.py`) and the page's start: the heavy
 *  block's mass over the light one's; its push towards the wall, m/s; the
 *  share of the speed of approach a hit gives back. No route: the page asks
 *  the port (`simulate/blocks.ts`). */
export interface BlocksRequest {
  ratio: number;
  speed_m_s: number;
  restitution: number;
}

// ── the rope round the bollard ───────────────────────────────────────────────

/** The engine's `Bollard` (`capstan.py`) and the page's start: the pair of
 *  rope and post (`custom` for a coefficient set by hand); the turns; the
 *  static and the sliding coefficient; the boat's and the hand's pull, N; the
 *  post's radius, m. */
export interface CapstanRequest {
  pair: "euler" | "climbing" | "wire" | "hmpe" | "custom";
  turns: number;
  mu_static: number;
  mu_kinetic: number;
  load_n: number;
  hand_n: number;
  radius_m: number;
}

// ── the plank, flat and on edge ──────────────────────────────────────────────

/** The engine's `Plank` (`beam_bridge.py`) and the page's start: the span,
 *  the plank's width and thickness, m; laid flat, on edge, or its wood as an
 *  I-beam or a tube; spruce, oak or steel; the load, kg, and its place as a
 *  share of the span from the left support; whether its own weight bends it. */
export interface GirderRequest {
  span_m: number;
  width_m: number;
  thickness_m: number;
  section: "flat" | "edge" | "ibeam" | "tube";
  material: "spruce" | "oak" | "steel";
  load_kg: number;
  at: number;
  own_weight: boolean;
}

// ── two losing games that win ────────────────────────────────────────────────

/** The engine's `Games` and `crowd` (`parrondo.py`) and the page's start: what
 *  each coin is made worse by, ε; the pattern of games; the rounds played; the
 *  crowd's players and its seed. No route: the page asks the port
 *  (`simulate/parrondo.ts`). */
export interface ParrondoRequest {
  epsilon: number;
  pattern: "A" | "B" | "AB" | "AABB" | "AAABB" | "ABB" | "ABABB" | "random";
  rounds: number;
  players: number;
  seed: number;
}

// ── thrown or made up? ───────────────────────────────────────────────────────

/** The page's start (`coin_runs.py`): the tosses in each row and the seed of
 *  the row the page throws. No route: the page asks the port
 *  (`simulate/runs.ts`), and the reader's own row never leaves the page. */
export interface RunsRequest {
  tosses: number;
  seed: number;
}

// ── the strip of two metals ──────────────────────────────────────────────────

/** The engine's `Strip` (`bimetal.py`) and the page's start: the metal of the
 *  upper and of the lower layer and their thicknesses, m; the length from the
 *  clamp to the tip, m; the temperature, °C; how far above the tip the contact
 *  stands, m. No route: the page asks the port (`simulate/bimetal.ts`). */
export interface BimetalRequest {
  top: "brass" | "steel" | "copper" | "aluminium" | "invar";
  bottom: "brass" | "steel" | "copper" | "aluminium" | "invar";
  top_m: number;
  bottom_m: number;
  length_m: number;
  temp_c: number;
  gap_m: number;
}

// ── the heat pad with the click ──────────────────────────────────────────────

/** The engine's `Pad` (`heat_pack.py`) and the page's start: the filling, kg;
 *  the liquid's temperature at the click and the air's, °C; the wool felt
 *  round it, mm. No route: the page asks the port (`simulate/heatpack.ts`). */
export interface HeatpackRequest {
  mass_kg: number;
  start_c: number;
  air_c: number;
  wrap_mm: number;
}

// ── the bell under the glass ─────────────────────────────────────────────────

/** The engine's `BellJar` (`bell_vacuum.py`) and the page's start: the air
 *  left in the jar, Pa; whether the bell stands on a stick against the glass or
 *  on a soft pad. No route: the page asks the port (`simulate/vacuum.ts`). */
export interface VacuumRequest {
  pressure_pa: number;
  mount: "stick" | "foam";
}

// ── floating in sound ────────────────────────────────────────────────────────

/** The engine's `Levitator` (`acoustic_levitation.py`) and the page's start: the
 *  tone, Hz; the level at the wave's loud places, dB; the bead across, m; what
 *  it is made of; the air, °C. No route: the page asks the port
 *  (`simulate/acoustic.ts`). */
export interface AcousticRequest {
  frequency_hz: number;
  level_db: number;
  diameter_m: number;
  material: "eps" | "water" | "sugar" | "silica" | "iridium";
  temp_c: number;
}

// ── the corner reflector ─────────────────────────────────────────────────────

/** The engine's `Corner` (`corner_reflector.py`) and the page's start: which
 *  corner; the lamp's tilt off the axis and its turn about it, °; each angle
 *  between the mirrors' error, arc minutes; the lamp's distance and the eye
 *  above it, m. No route: the page asks the port (`simulate/catseye.ts`). */
export interface CatseyeRequest {
  kind: "mirrors" | "prism" | "moon";
  tilt_deg: number;
  turn_deg: number;
  error_arcmin: number;
  distance_m: number;
  eye_m: number;
}

// ── the echo that chirps ─────────────────────────────────────────────────────

/** The engine's `Stairs` (`staircase_echo.py`) and the page's start: a step's
 *  tread and riser, m; how many steps; the clapper's distance from the foot and
 *  the ear's height, m. No route: the page asks the port (`simulate/stairs.ts`). */
export interface StairsRequest {
  tread_m: number;
  riser_m: number;
  steps: number;
  distance_m: number;
  ear_m: number;
}

// ── the one comes first most often ───────────────────────────────────────────

/** The engine's `Setup` (`benford.py`) and the page's start: the list; the
 *  digit's place, 1 or 2; the change of unit, a factor; Benford's group (A to
 *  T, or "mean"); the powers of two; the street's houses; the stick's breaks
 *  and the sticks' seed. No route: the page asks the port (`simulate/benford.ts`). */
export interface BenfordRequest {
  data: "countries" | "constants" | "benford" | "powers" | "houses" | "stick";
  position: number;
  factor: number;
  group: string;
  powers: number;
  houses: number;
  breaks: number;
  seed: number;
}

// ── the table that stops wobbling ────────────────────────────────────────────

/** The engine's `Ground` and `Table` (`wobbly_table.py`) and the page's start:
 *  the ground's kind, nowhere steeper than (°), the terrace's seed, the hump's
 *  middle beside the table's (m); the top's short side, short over long, the
 *  legs (m). No route: the page asks the port (`simulate/table.ts`). */
export interface TableRequest {
  kind: "terrace" | "hump" | "slope" | "tiles";
  steepness_deg: number;
  seed: number;
  offset_m: number;
  side_m: number;
  ratio: number;
  leg_m: number;
}

// ── when to take it ──────────────────────────────────────────────────────────

/** The engine's `Rule` (`secretary.py`) and the page's start: the applicants,
 *  those only looked at, those before a second best so far is taken too; what
 *  counts as a win; the first round's seed. No route: the page asks the port
 *  (`simulate/secretary.ts`). */
export interface SecretaryRequest {
  applicants: number;
  look: number;
  look_two: number;
  goal: "best" | "two";
  seed: number;
}

// ── the crystal that sees double ─────────────────────────────────────────────

/** The engine's `Crystal` (`birefringence.py`) and the page's start: how
 *  thick, mm; the principal section's turn, °; a cleavage rhomb or a plate cut
 *  with its axis at an angle from its normal, °; the light, nm; what lies on it
 *  and the filter's and the second crystal's turns, °. No route: the page asks
 *  the port (`simulate/spar.ts`). */
export interface SparRequest {
  thickness_mm: number;
  turn_deg: number;
  cut: "rhomb" | "plate";
  plate_axis_deg: number;
  wavelength_nm: number;
  above: "none" | "filter" | "crystal";
  filter_deg: number;
  second_turn_deg: number;
}

// ── the wheel turned by heat ─────────────────────────────────────────────────

/** The engine's `Wheel` (`curie_wheel.py`) and the page's start: the rim's
 *  metal; the flame's or the water's temperature, °C; the magnet's field at the
 *  rim, T; the room, °C. No route: the page asks the port (`simulate/curie.ts`). */
export interface CurieRequest {
  material: "nickel" | "gadolinium";
  heat_c: number;
  field_t: number;
  room_c: number;
}

// ── the clock's escapement ──────────────────────────────────────────────────

/** The engine's `Clock` (`escapement.py`) and the page's start: the driving
 *  weight, kg; the deadbeat or the anchor; where along the swing the deadbeat
 *  pushes, ° (< 0 before the middle); the pendulum's quality factor; the
 *  weight hooked on. No route: the page asks the port (`simulate/escapement.ts`). */
export interface EscapementRequest {
  weight_kg: number;
  kind: "deadbeat" | "anchor";
  place_deg: number;
  q: number;
  hooked: boolean;
}

// ── the stone on a film of water ─────────────────────────────────────────────

/** The engine's `Stone` (`water_film_stone.py`) and the page's start: the
 *  column's mass, kg; its foot's radius, m; the pocket's share of it; the
 *  pump's flow, L/min (naught: off); the hand's push at the rim, N. No route:
 *  the page asks the port (`simulate/stone.ts`). */
export interface StoneRequest {
  mass_kg: number;
  radius_m: number;
  pocket: number;
  flow_l_min: number;
  force_n: number;
}

// ── the pump without a motor ─────────────────────────────────────────────────

/** The engine's `Ram` (`hydraulic_ram.py`) and the page's start: the source's
 *  surface and the tank's above the waste valve, m; the drive pipe's length and
 *  inner diameter, m; the speed at which the waste valve shuts, m/s. No route:
 *  the page asks the port (`simulate/ram.ts`). */
export interface RamRequest {
  supply_m: number;
  delivery_m: number;
  length_m: number;
  diameter_m: number;
  closing_m_s: number;
}

// ── music through the bone ───────────────────────────────────────────────────

/** The engine's `Rod` (`bone_conduction.py`) and the page's start: the tone,
 *  Hz; how far the rod's end moves either way, nm; the rod across, mm; the
 *  ear's distance, m; the way to the ear. No route: the page asks the port
 *  (`simulate/bone.ts`). */
export interface BoneRequest {
  frequency_hz: number;
  amplitude_nm: number;
  diameter_mm: number;
  distance_m: number;
  path: "air" | "teeth" | "plugged";
}

// ── sticks standing in the air ───────────────────────────────────────────────

/** The engine's `Prism` (`tensegrity.py`) and the page's start: the sticks'
 *  and the end strings' length, m; how much shorter than they just fit the
 *  side strings are tied, m. No route: the page asks the port
 *  (`simulate/tensegrity.ts`). */
export interface TensegrityRequest {
  strut_m: number;
  end_m: number;
  tighten_m: number;
}

// ── the grease spot between two lamps ────────────────────────────────────────

/** The engine's `Bench` (`grease_photometer.py`) and the page's start: the
 *  lamps at the two ends; the bench and the paper's distance from the left
 *  lamp, m; the disc's open share; the grease's share of the scattering; the
 *  eye's threshold. No route: the page asks the port (`simulate/photometer.ts`). */
export interface PhotometerRequest {
  left: "candle" | "hefner" | "bulb25" | "bulb40" | "bulb60";
  right: "candle" | "hefner" | "bulb25" | "bulb40" | "bulb60";
  length_m: number;
  position_m: number;
  open_share: number;
  grease: number;
  threshold: number;
}

/** The engine's `Motor` (`homopolar_motor.py`) and the page's start: the
 *  magnet's diameter and thickness, a copper ring's wall round it, m; how hard
 *  each leg of the wire presses on it, N; the cell's internal resistance, Ω. */
export interface HomopolarRequest {
  diameter_m: number;
  thickness_m: number;
  ring_m: number;
  press_n: number;
  cell_ohm: number;
}

/** The engine's `Jump` (`bungee.py`) and the page's start: the jumper, kg; the
 *  rope's unstretched length, m; its cords; whether its own mass is counted;
 *  the bridge over the water, m. No route: the page asks the port
 *  (`simulate/bungee.ts`). */
export interface BungeeRequest {
  jumper_kg: number;
  rope_m: number;
  cords: number;
  rope_mass: boolean;
  height_m: number;
}

// ── the chain falling on a scale ─────────────────────────────────────────────

/** The page's start (`ScaleIn`, the engine's `Chain` in `chain_scale.py`): the
 *  chain's length, m, and mass, kg; the ideal chain or Hamm and Géminard's ball
 *  chain. No route: the page asks the port (`simulate/scale.ts`). */
export interface ScaleRequest {
  length_m: number;
  mass_kg: number;
  chain: "ideal" | "ball";
}

// ── the pendulum with a free disc ────────────────────────────────────────────

/** The engine's `Rig` (`clutch_pendulum.py`) and the page's start: the rod's
 *  length, m, and mass, kg; the disc's mass, kg, radius and its centre below
 *  the pivot, m; a solid disc or a ring; the start, °; the two pendulums'
 *  clutches; when a thrown clutch acts. No route: the page asks the port
 *  (`simulate/clutch.ts`). */
export interface ClutchRequest {
  rod_m: number;
  rod_kg: number;
  disc_kg: number;
  radius_m: number;
  at_m: number;
  shape: "disc" | "ring";
  start_deg: number;
  left: "free" | "clamped";
  right: "free" | "clamped";
  wait: "now" | "bottom" | "turn";
}

// ── the cat that turns as it falls ───────────────────────────────────────────

/** The engine's `Fall` (`falling_cat.py`) and the page's start: the body; each
 *  half's length over its thickness; the bend at the waist, °; how long the
 *  bend takes to go once round the body, s; the drop, m. No route: the page
 *  asks the port (`simulate/cat.ts`). */
export interface CatRequest {
  body: "cat" | "astronaut";
  slender: number;
  bend_deg: number;
  round_s: number;
  drop_m: number;
}

// ── the ring the water holds ─────────────────────────────────────────────────

/** The engine's `Ring` (`du_nouy_ring.py`) and the page's start: from the axis
 *  to the wire's middle, m; the wire's radius, m; the liquid. No route: the
 *  page asks the port (`simulate/tension.ts`). */
export interface TensionRequest {
  radius_m: number;
  wire_m: number;
  liquid: "water" | "soap" | "ethanol" | "glycerol";
}

// ── the glass that vanishes in oil ───────────────────────────────────────────

/** The engine's `Tank` (`index_matching.py`) and the page's start: the
 *  liquid's index at sodium's D line; the light's wavelength, nm, and whether
 *  it is white or one colour; the rods' radius and the striped wall's distance
 *  behind their axis, mm; the eye's distance, m, and its acuity, minutes of
 *  arc. No route: the page asks the port (`simulate/cloak.ts`). */
export interface CloakRequest {
  liquid_n: number;
  wavelength_nm: number;
  light: "white" | "one";
  radius_mm: number;
  wall_mm: number;
  eye_m: number;
  acuity_arcmin: number;
}

// ── the rubber band that warms up ────────────────────────────────────────────

/** The engine's `Band` (`rubber_band.py`) and the page's start: how far the
 *  hands stretch the band, times its rest length; the room's and the lamp's
 *  temperature, °C; the weight on the hanging band, kg. No route: the page
 *  asks the port (`simulate/rubber.ts`). */
export interface RubberRequest {
  stretch: number;
  room_c: number;
  weight_kg: number;
  lamp_c: number;
}

/** The engine's `Woods` (`predator_prey.py`) and the page's start: the hares'
 *  growth and the lynxes' deaths a year, α and γ; the share a thousand lynxes
 *  catch and the lynxes' growth per thousand hares a year, β and δ; the hares
 *  and the lynxes at the start, thousands; whether food limits the hares, and
 *  how many it feeds, thousands. No route: the page asks the port
 *  (`simulate/predator.ts`). */
export interface PredatorRequest {
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
  hares: number;
  lynxes: number;
  limited: boolean;
  capacity: number;
}

/** The engine's `Outbreak` (`epidemic_sir.py`) and the page's start: R₀, the
 *  days a boy is infectious, and the share of the other 762 boys vaccinated;
 *  the school's least-squares fit. No route: the page asks the port
 *  (`simulate/epidemic.ts`). */
export interface EpidemicRequest {
  r0: number;
  days_ill: number;
  vaccinated: number;
}

/** The engine's `Heap` (`compost_heap.py`) and the page's start: the heap's
 *  volume, m³; the air's temperature, °C; the share of its dry matter that is
 *  food. No route: the page asks the port (`simulate/compost.ts`). */
export interface CompostRequest {
  volume_m3: number;
  air_c: number;
  food: number;
}

/** The engine's `Heart` (`windkessel.py`) and the page's start: beats a minute,
 *  mL a stroke, the arteries' compliance (mL/mmHg), the whole resistance
 *  (mmHg·s/mL), and whether the Windkessel has three elements. No route: the
 *  page asks the port (`simulate/heart.ts`). */
export interface HeartRequest {
  rate: number;
  stroke: number;
  compliance: number;
  resistance: number;
  three: boolean;
}

/** The engine's `Fibre` and `Stimulus` (`nerve_impulse.py`) and the page's
 *  start: the whole fibre's diameter (µm), whether it has myelin, the
 *  stimulus (mV) and a second one's delay (ms), or none. No route: the page
 *  asks the port (`simulate/nerve.ts`). */
export interface NerveRequest {
  diameter_um: number;
  myelin: boolean;
  strength_mv: number;
  second_ms: number | null;
}

/** The engine's `Bridge` (`ant_bridge.py`) and the page's start: the long
 *  branch (cm, the short one 12.5), the ants leaving the nest a minute, the
 *  choice's exponent, the short branch put in late, the run's seed. No route:
 *  the page asks the port (`simulate/ants.ts`). */
export interface AntsRequest {
  long_cm: number;
  ants_per_min: number;
  exponent: number;
  late: boolean;
  seed: number;
}

/** The engine's `Animal` (`body_scaling.py`) and the page's start: the mass
 *  (kg, from Kleiber's mouse up), how it is built, and the mouse's safety
 *  factor running. No route: the page asks the port (`simulate/scaling.ts`). */
export interface ScalingRequest {
  mass_kg: number;
  build: "mouse" | "needed" | "bones" | "upright";
  safety: number;
}

// ── how the zebra gets its stripes ───────────────────────────────────────────

/** The engine's `Coat` (`turing_patterns.py`) and the page's start: the
 *  activator's and the inhibitor's rate from cell to cell, the inhibitor's
 *  supply B, the noise's seed, the cells of Turing's ring. No route: the page
 *  asks the port (`simulate/zebra.ts`). */
export interface ZebraRequest {
  d_u: number;
  d_v: number;
  supply_b: number;
  seed: number;
  ring_cells: number;
}

// ── why the earth does not freeze ────────────────────────────────────────────

/** The engine's `Planet` (`greenhouse.py`) and the page's start: the sun's
 *  irradiance, W/m²; the albedo; the share of the ground's infrared the air
 *  absorbs at 278 ppm; the CO₂, ppm; whether the water vapour doubles the
 *  CO₂'s step. No route: the page asks the port (`simulate/greenhouse.ts`). */
export interface GreenhouseRequest {
  solar_w_m2: number;
  albedo: number;
  absorbed: number;
  co2_ppm: number;
  vapour: boolean;
}

// ── ebb and flow ─────────────────────────────────────────────────────────────

/** The engine's `Sky` (`tides.py`) and the page's start: the moon's angle east
 *  of the sun at the clock's start, degrees; the moon's and the sun's distance,
 *  km; who pulls. No route: the page asks the port (`simulate/tides.ts`). */
export interface TidesRequest {
  phase_deg: number;
  moon_km: number;
  sun_km: number;
  bodies: "both" | "moon" | "sun";
}

// ── the phases of the moon ───────────────────────────────────────────────────

/** The engine's `Orbit` (`moon_phases.py`) and the page's start: the tilt of
 *  the moon's path, degrees; the moon's age at the clock's start, days; the
 *  sun past the ascending node, degrees. No route: the page asks the port
 *  (`simulate/phases.ts`). */
export interface PhasesRequest {
  tilt_deg: number;
  age_d: number;
  node_deg: number;
}

// ── why winter is cold ───────────────────────────────────────────────────────

/** The engine's `Place` (`seasons.py`) and the page's start: the latitude,
 *  north positive, degrees; the day of 2026, 1 for 1 January; the axis's tilt,
 *  degrees. No route: the page asks the port (`simulate/seasons.ts`). */
export interface SeasonsRequest {
  latitude_deg: number;
  day: number;
  tilt_deg: number;
}

// ── where did the earth shake? ───────────────────────────────────────────────

/** The engine's `Quake` (`earthquake.py`) and the page's start: the epicentre,
 *  km east and north of the map's middle; its depth, km; the local magnitude;
 *  the crust's wave speeds, km/s; the lags read to this many seconds, naught
 *  exactly. No route: the page asks the port (`simulate/quake.ts`). */
export interface QuakeRequest {
  east_km: number;
  north_km: number;
  depth_km: number;
  magnitude: number;
  vp_km_s: number;
  vs_km_s: number;
  reading_s: number;
}

// ── who sorts faster? ────────────────────────────────────────────────────────

/** The engine's `Deck` (`sorting.py`) and the page's start: the cards, sorted,
 *  reversed or shuffled from the seed; for "many cards" their number and the
 *  comparisons a second. No route: the page asks the port (`simulate/sorting.ts`). */
export interface SortingRequest {
  cards: number;
  order: "shuffled" | "sorted" | "reversed";
  seed: number;
  many: number;
  speed: number;
}

// ── why it is colder on the mountain ─────────────────────────────────────────

/** The engine's `Climb` (`lapse_rate.py`) and the page's start: the valley
 *  and the crest, m above the sea; the valley air's temperature, °C, and
 *  relative humidity, %. No route: the page asks the port. */
export interface MountainRequest {
  valley_m: number;
  crest_m: number;
  temp_c: number;
  humidity_pct: number;
}

// ── the Game of Life ─────────────────────────────────────────────────────────

/** The engine's `Setup` (`game_of_life.py`) and the page's start: the pattern,
 *  on the open plane or the torus, and the soup's seed and share of cells
 *  alive. No route: the page asks the port (`simulate/conway.ts`). */
export interface ConwayRequest {
  pattern: "glider" | "pulsar" | "rpentomino" | "pi" | "diehard" | "gun" | "soup" | "empty";
  torus: boolean;
  seed: number;
  density: number;
}

// ── the tower of Hanoi ───────────────────────────────────────────────────────

/** The engine's `Tower` (`tower_hanoi.py`) and the page's start: the discs
 *  played, and the discs counted. */
export interface HanoiRequest {
  discs: number;
  count: number;
}

// ── all the lights on ────────────────────────────────────────────────────────

/** The engine's `Board` (`lights_out.py`) and the page's start: a ring of 3
 *  to 30 lamps or a grid of 2 × 2 to 9 × 9, the goal, all on or all off, and
 *  the seed of the first start. No route: the page asks the port (`simulate/lights.ts`). */
export interface LightsRequest {
  shape: "ring" | "grid";
  size: number;
  goal: "on" | "off";
  seed: number;
}

// ── an error that gives itself away ──────────────────────────────────────────

/** The engine's `Line` (`hamming_code.py`) and the page's start: the message,
 *  Hamming's symbol 0 to 15; whether the eighth bit goes along; the chance the
 *  line flips a bit, and the seed of its noise. No route: the page asks the
 *  port (`simulate/hamming.ts`). */
export interface HammingRequest {
  message: number;
  extra: boolean;
  noise: number;
  seed: number;
}

// ── how much is in a message ─────────────────────────────────────────────────

/** The engine's `Choice` (`entropy.py`) and the page's start: a text or one of
 *  the tables, the bent coin's chance of heads and the tosses that share a
 *  word. No route: the page asks the port (`simulate/entropy.ts`), and a typed
 *  text stays in the browser. */
export interface EntropyRequest {
  source: "text" | "german" | "english" | "shannon" | "huffman" | "coin" | "die";
  share: number;
  block: number;
}

// ── a secret agreed in public ────────────────────────────────────────────────

/** The page's start (`key_exchange.py`): the public prime and base, the two
 *  secrets and that of somebody in the middle, the contest's prime in binary
 *  digits and the seed of its secrets. No route: the page asks the port
 *  (`simulate/keys.ts`). */
export interface KeysRequest {
  p: number;
  g: number;
  a: number;
  b: number;
  m: number;
  bits: number;
  seed: number;
}

// ── how big is the earth? ────────────────────────────────────────────────────

/** The engine's `Trial` (`eratosthenes.py`) and the page's start: two sticks and
 *  a third, degrees north, the northern one's longitude east of the southern, the
 *  latitude under the noon sun, the reading, how the ground is measured. No
 *  route: the page asks the port (`simulate/eratosthenes.ts`). */
export interface EratosthenesRequest {
  south_deg: number;
  north_deg: number;
  east_deg: number;
  third_deg: number;
  sun_deg: number;
  error_mm: number;
  measure: "north" | "direct" | "stadia";
  stadion_m: number;
}

// ── growth that levels off ───────────────────────────────────────────────────

/** The engine's `Flask` (`logistic_growth.py`) and the page's start: how fast a
 *  little yeast grows, a share of itself an hour, the most the flask holds, the
 *  yeast sown, the harvest an hour and the hour it begins. No route: the page
 *  asks the port (`simulate/yeast.ts`). */
export interface YeastRequest {
  r_per_h: number;
  capacity: number;
  start: number;
  harvest_per_h: number;
  harvest_from_h: number;
}

// ── why one gets tired ───────────────────────────────────────────────────────

/** The engine's `Sleeper` (`sleep_two_process.py`) and the page's start: how
 *  slowly the sleep pressure climbs and falls, h, how far the inner clock moves
 *  the thresholds, and what disturbs the week. No route: the page asks the port
 *  (`simulate/sleep.ts`). */
export interface SleepRequest {
  rise_h: number;
  fall_h: number;
  swing: number;
  what: "usual" | "awake" | "nap" | "shift" | "flight";
  awake_h: number;
  nap_at: number;
  nap_h: number;
  nights: number;
  zones: number;
}

// ── how long the coffee lasts ────────────────────────────────────────────────

/** The engine's `Day` (`caffeine_kinetics.py`) and the page's start: the
 *  drinker's mass, the half-life of their caffeine, the water it spreads in and
 *  how fast a cup goes over; then the cups, the first one's hour, the hours
 *  between them, their caffeine and when the drinker goes to bed. No route: the
 *  page asks the port (`simulate/dose.ts`). */
export interface DoseRequest {
  mass_kg: number;
  half_life_h: number;
  volume_l_per_kg: number;
  absorb_per_h: number;
  cups: number;
  first_h: number;
  every_h: number;
  mg: number;
  bed_h: number;
}

// ── how far is a star? ───────────────────────────────────────────────────────

/** The page's start (`stellar_parallax.py`): one of the engine's stars and how
 *  well its parallax is measured, milliarcseconds. No route: the page asks the
 *  port (`simulate/parallax.ts`). */
export interface ParallaxRequest {
  star: "proxima" | "barnard" | "cygni" | "vega" | "regulus" | "polaris";
  error_mas: number;
}

// ── the sunflower's spirals ──────────────────────────────────────────────────

/** The engine's `Head` (`phyllotaxis.py`) and the page's start: the turn from
 *  floret to floret and how many there are. No route: the page asks the port
 *  (`simulate/sunflower.ts`). */
export interface SunflowerRequest {
  angle_deg: number;
  florets: number;
}

// ── the glacier flows ────────────────────────────────────────────────────────

/** The engine's `Glacier` (`glacier_flow.py`) and the page's start: the ice's
 *  thickness, m, its slope and temperature in degrees, the sliding's share of the
 *  speed and whether it lies in a valley. No route: the page asks the port
 *  (`simulate/glacier.ts`). */
export interface GlacierRequest {
  thickness_m: number;
  slope_deg: number;
  temperature_c: number;
  slide_share: number;
  valley: boolean;
}

// ── how old Ötzi is ──────────────────────────────────────────────────────────

/** The page's start (`radiocarbon.py`): the radiocarbon age the ETH found for Ötzi and
 *  its error, years, the carbon in the counter, g, and the first count's seed. No
 *  route: the page asks the port (`simulate/carbon.ts`). */
export interface CarbonRequest {
  age: number;
  error: number;
  grams: number;
  seed: number;
}

// ── why mountains have roots ─────────────────────────────────────────────────

/** The page's start (`isostasy.py`): its iceberg and its mountain range, each with
 *  how far it stands out, m, its density and that of what it floats on, kg/m³; and
 *  the ice sheet on the land: the ice's thickness, m, the mantle's density, the
 *  load's width, km, and the mantle's viscosity, Pa·s. No route: the page asks the
 *  port (`simulate/iceberg.ts`). */
export interface IcebergRequest {
  berg: { height_m: number; density: number; under: number };
  mountain: { height_m: number; density: number; under: number };
  sheet: { ice_m: number; under: number; width_km: number; viscosity: number };
}

// ── the wave nobody notices at sea ───────────────────────────────────────────

/** The engine's `Tsunami` (`shallow_water_wave.py`) and the page's start: the
 *  depths of the open sea and off the coast, m, the floor's rise between them,
 *  km, the crest at sea, m, the period, minutes, and whether the trough comes
 *  first. No route: the page asks the port (`simulate/tsunami.ts`). */
export interface TsunamiRequest {
  sea_m: number;
  coast_m: number;
  rise_km: number;
  height_m: number;
  period_min: number;
  trough_first: boolean;
}

// ── the surfer who throws dice ───────────────────────────────────────────────

/** The page's start (`page_rank.py`): one of the engine's webs, the link farm's
 *  pages, the probability of following a link and the seed of the dice. No
 *  route: the page asks the port (`simulate/surfer.ts`). */
export interface SurferRequest {
  network: "eleven" | "three" | "ring";
  farm: number;
  d: number;
  seed: number;
}

// ── chance in heredity ───────────────────────────────────────────────────────

/** The page's start (`genetic_drift.py`): the flies of a bottle, the variant's
 *  share at the start and the dice's seed. No route: the page asks the port
 *  (`simulate/drift.ts`). */
export interface DriftRequest {
  animals: number;
  share: number;
  seed: number;
}

// ── the shortest round trip ──────────────────────────────────────────────────

/** The page's start (`travelling_salesman.py`): one of the engine's boards, the
 *  pins on it where they are to be chosen, the seed of the thrown ones. No
 *  route: the page asks the port (`simulate/salesman.ts`). */
export interface SalesmanRequest {
  board: "swiss" | "random" | "ring" | "burma" | "hundred";
  n: number;
  seed: number;
}

// ── a machine that learns from its mistakes ─────────────────────────────────

/** The page's start (`perceptron.py`): one of the engine's boards; for the one
 *  with a hidden rule the dots taught, how far they stay from it and its seed;
 *  the size of a step. No route: the page asks the port (`simulate/perceptron.ts`). */
export interface PerceptronRequest {
  board: "rule" | "own" | "corners" | "iris" | "mixed";
  n: number;
  gap: number;
  seed: number;
  step: number;
}

// ── how blood loads and unloads oxygen ──────────────────────────────────────

/** The engine's `Blood` (`oxygen_binding.py`) and the page's start: the height
 *  and how hard one breathes, the oxygen pressure and pH where the blood gives,
 *  and the carrier's p50, Hill coefficient and shift by acid. No route: the page
 *  asks the port (`simulate/oxygen.ts`). */
export interface OxygenRequest {
  height_m: number;
  breathing: number;
  tissue_mmhg: number;
  tissue_ph: number;
  p50_mmhg: number;
  hill: number;
  bohr: number;
}

// ── reckoning with switches ──────────────────────────────────────────────────

/** The page's start (`binary_adder.py`): the two numbers on the eight switches,
 *  the ninth switch, the wider row's places and the seed of its numbers. No
 *  route: the page asks the port (`simulate/adder.ts`). */
export interface AdderRequest {
  a: number;
  b: number;
  one: number;
  width: number;
  seed: number;
}

// ── the machine of four rules ───────────────────────────────────────────────

/** The page's start (`turing_machine.py`): the cards, as `1RB1LB_1LA1RH`, and
 *  the squares that say 1 on the tape beforehand, counted from the head. No
 *  route: the page asks the port (`simulate/turing.ts`). */
export interface TuringRequest {
  code: string;
  ones: number[];
}

// ── the sieve of primes ─────────────────────────────────────────────────────

/** The page's start (`prime_sieve.py`): the table's last number, its numbers a
 *  row, and the list of primes that lacks one. No route: the page asks the port
 *  (`simulate/primes.ts`). */
export interface PrimesRequest {
  highest: number;
  columns: number;
  primes: number[];
}

// ── why a geyser takes breaks ───────────────────────────────────────────────

/** The engine's `Shaft` (`geyser_boiling.py`) and the page's start: how deep the
 *  water stands when the shaft is full, the heat from below, the inflow and
 *  whether its eruptions empty the shaft or stop early. No route: the page asks
 *  the port (`simulate/geyser.ts`). */
export interface GeyserRequest {
  depth_m: number;
  power_w: number;
  inflow_m3_s: number;
  eruption: "long" | "short";
}

// ── summer comes to the cellar in winter ────────────────────────────────────

/** The engine's `Ground` (`ground_temperature.py`) and the page's start: how fast
 *  warmth spreads through the ground, the surface's yearly mean and its swing to
 *  either side, and how deep the thermometer hangs. No route: the page asks the
 *  port (`simulate/cellar.ts`). */
export interface CellarRequest {
  diffusivity_m2_s: number;
  mean_c: number;
  swing_k: number;
  depth_m: number;
}

// ── how fast rain falls ─────────────────────────────────────────────────────

/** The engine's `Drop` (`raindrop_fall.py`) and the page's start: the drop's
 *  diameter as a ball of the same water, and how high it is let go. No route:
 *  the page asks the port (`simulate/raindrop.ts`). */
export interface RaindropRequest {
  diameter_m: number;
  height_m: number;
}

// ── when a slope lets go ────────────────────────────────────────────────────

/** The engine's `Snowpack` (`snow_avalanche.py`) and the page's start: the slope,
 *  the slab's thickness square to it, the friction on the cracked layer, and which
 *  avalanche's friction the flowing snow has. No route: the page asks the port
 *  (`simulate/avalanche.ts`). */
export interface AvalancheRequest {
  slope_deg: number;
  slab_m: number;
  friction: number;
  size: "small" | "large";
}

// ── the wind that goes round ────────────────────────────────────────────────

/** The engine's `Weather` (`geostrophic_wind.py`) and the page's start: how deep
 *  the low is, where on the earth, how much of its speed the ground takes from the
 *  wind in an hour, and how far out the reader's parcel starts. No route: the page
 *  asks the port (`simulate/lows.ts`). */
export interface LowsRequest {
  low_hpa: number;
  latitude_deg: number;
  drag_per_h: number;
  start_km: number;
}

// ── a helper with only two hands ────────────────────────────────────────────

/** The page's start (`enzyme_kinetics.py`): the sugar and the fructose, mM, the
 *  enzyme's places in the picture and the seed of their chance. No route: the
 *  page asks the port (`simulate/enzyme.ts`). */
export interface EnzymeRequest {
  sugar_mm: number;
  helpers: number;
  fructose_mm: number;
  seed: number;
}

// ── Mendel's peas ───────────────────────────────────────────────────────────

/** The engine's `Bed` (`mendel_peas.py`) and the page's start: the grandparents by
 *  their copies of `r`, the child sown, whose pollen dusts it, the peas harvested and
 *  the seed of the dice. No route: the page asks the port (`simulate/peas.ts`). */
export interface PeasRequest {
  mother: number;
  father: number;
  child: number;
  partner: "self" | "wrinkled";
  seeds: number;
  seed: number;
}

// ── the moth that turned black ──────────────────────────────────────────────

/** The engine's `Place` (`peppered_moth.py`) and the page's start: the share of dark
 *  moths in 1848, their young for a pale one's one in sooty and in clean air, the pale
 *  newcomers a year and the first year of clean air. No route: the page asks the port
 *  (`simulate/moth.ts`). */
export interface MothRequest {
  start: number;
  sooty: number;
  clean: number;
  newcomers: number;
  clears: number;
}

// ── four colours are enough ─────────────────────────────────────────────────

/** The engine's `Task` (`map_colouring.py`) and the page's start: which map, the
 *  countries and the seed of a drawn one, the colours in the pot. No route: the
 *  page asks the port (`simulate/fourcolours.ts`). */
export interface FourColoursRequest {
  name: "swiss" | "ring" | "twelve" | "drawn";
  countries: number;
  seed: number;
  colours: number;
}

// ── why thunder rolls ───────────────────────────────────────────────────────

/** The engine's `Flash` (`thunder_roll.py`) and the page's start: how far away
 *  the flash strikes, how far it runs on through the cloud (towards the listener
 *  if negative) and the seed of its jags. No route: the page asks the port
 *  (`simulate/thunder.ts`). */
export interface ThunderRequest {
  distance_m: number;
  cloud_m: number;
  seed: number;
}

// ── the shadow of the earth's core ──────────────────────────────────────────

/** The engine's `Listening` (`seismic_shadow.py`) and the page's start: which earth
 *  (without a core, with a liquid one, with the inner one in it, Lehmann's sketch),
 *  which wave, and how far round the earth the station lies, degrees. No route: the
 *  page asks the port (`simulate/core.ts`). */
export interface CoreRequest {
  earth: "none" | "liquid" | "inner" | "sketch";
  wave: "p" | "s";
  station_deg: number;
}

// ── from one to billions ────────────────────────────────────────────────────

/** The page's start (`dna_copies.py`): the pieces of DNA before the first round,
 *  the share copied in a round, and the rounds already run. No route: the page
 *  asks the port (`simulate/copies.ts`). */
export interface CopiesRequest {
  start: number;
  efficiency: number;
  rounds: number;
}

// ── why one always waits ────────────────────────────────────────────────────

/** The page's start (`waiting_queue.py`): the customers an hour, the tills and
 *  their lines, chance or the clock, and the day's seed. No route: the page asks
 *  the port (`simulate/queue.ts`). */
export interface QueueRequest {
  arrivals_h: number;
  tills: number;
  lines: "one" | "each";
  chance: boolean;
  seed: number;
}

// ── seeing with the ears ───────────────────────────────────────────────────

/** The engine's `Hunt` (`bat_echolocation.py`) and the page's start: how far the insect
 *  is, how fast the two near each other, the call's pitch, the insect's size and the
 *  call's level. No route: the page asks the port (`simulate/bat.ts`). */
export interface BatRequest {
  distance_m: number;
  speed_ms: number;
  pitch_khz: number;
  prey_mm: number;
  level_db: number;
}

// ── how the water gets up the tree ──────────────────────────────────────────

/** The engine's `Tree` (`sap_ascent.py`) and the page's start: its height, its
 *  leaves' share of a redwood's noon, the soil's pull, the narrowest tubes at the top
 *  and the pores in the leaves' walls. No route: the page asks the port
 *  (`simulate/tree.ts`). */
export interface TreeRequest {
  height_m: number;
  evaporation: number;
  soil_bar: number;
  tip_um: number;
  pore_nm: number;
}

// ── the dance that shows the way ────────────────────────────────────────────

/** The engine's `Flowers` (`waggle_dance.py`) and the page's start: how far from the
 *  hive the flowers are and in which direction, the day of the year and the clock in
 *  Winterthur. No route: the page asks the port (`simulate/waggle.ts`). */
export interface WaggleRequest {
  distance_m: number;
  bearing_deg: number;
  day: number;
  clock_h: number;
}

// ── the flock without a leader ──────────────────────────────────────────────

/** The page's start (`bird_flock.py`): how far a bird errs, the birds' spacing in
 *  ranges of sight, whom a bird watches, and the run's seed. No route: the page
 *  asks the port (`simulate/flock.ts`). */
export interface FlockRequest {
  error_deg: number;
  spacing: number;
  sight: "seven" | "distance";
  seed: number;
}

// ── eight queens at peace ───────────────────────────────────────────────────

/** The engine's `Task` (`eight_queens.py`) and the page's start: the rows of the
 *  board, for as many queens. No route: the page asks the port
 *  (`simulate/queens.ts`). */
export interface QueensRequest {
  n: number;
}

// ── a million in twenty questions ───────────────────────────────────────────

/** The engine's `Task` (`binary_search.py`) and the page's start: a number from 1 to
 *  `numbers`, and the per cent of what is left that the lower part gets. No route: the
 *  page asks the port (`simulate/halving.ts`). */
export interface HalvingRequest {
  numbers: number;
  share: number;
}

// ── a picture made of waves ─────────────────────────────────────────────────

/** The engine's `Task` (`image_cosines.py`) and the page's start: the picture, whether
 *  its waves are rounded or only the first ones kept, and how far. No route: the page
 *  asks the port (`simulate/pixels.ts`). */
export interface PixelsRequest {
  picture: "lake" | "face" | "letters" | "wikipedia" | "wallace" | "edge" | "ramp";
  way: "quality" | "waves";
  quality: number;
  waves: number;
}

// ── the text nobody wrote ───────────────────────────────────────────────────

/** The engine's `Task` (`letter_babble.py`) and the page's start: the text the
 *  letters are counted from, Shannon's order (one more than the letters the die
 *  looks back at) and its seed. No route: the page asks the port
 *  (`simulate/babble.ts`). */
export interface BabbleRequest {
  text: "german" | "english" | "abra";
  order: number;
  seed: number;
}

// ── the last digit keeps watch ──────────────────────────────────────────────

/** The engine's `Task` (`check_digit.py`) and the page's start: whose number the
 *  bar code carries. No route: the page asks the port (`simulate/barcode.ts`). */
export interface BarcodeRequest {
  number: "pen" | "book" | "ahv";
}

// ── seven bridges, one walk ─────────────────────────────────────────────────

/** The engine's `Task` (`euler_bridges.py`) and the page's start: which net lies
 *  on the sheet. No route: the page asks the port (`simulate/bridges.ts`). */
export interface BridgesRequest {
  net: "old" | "today" | "house" | "star" | "euler" | "own";
}

// ── the jam out of nothing ──────────────────────────────────────────────────

/** The page's start (`phantom_jam.py`): the cars on the ring, the chance that one
 *  dawdles, the top speed in cells a second, and the run's seed. No route: the
 *  page asks the port (`simulate/jam.ts`). */
export interface JamRequest {
  cars: number;
  dawdle: number;
  top: number;
  seed: number;
}

// ── the shadow of another world ─────────────────────────────────────────────

/** The page's start (`exoplanet_transit.py`): one of the engine's planets and the
 *  error of an hour's mean brightness, millionths. No route: the page asks the
 *  port (`simulate/transit.ts`). */
export interface TransitRequest {
  world: "osiris" | "pegasi" | "trappist" | "earth" | "jupiter";
  noise_ppm: number;
}

// ── when an eye sees sharply ────────────────────────────────────────────────

/** The engine's `Eye` (`eye_accommodation.py`) and the page's start: how much
 *  longer the eyeball is than fits, its age, the glass, the book's distance, the
 *  pupil and what the eye looks at. No route: the page asks the port
 *  (`simulate/eye.ts`). */
export interface EyeRequest {
  extra_mm: number;
  age: number;
  glass_d: number;
  book_m: number;
  pupil_mm: number;
  looks_at: "book" | "mountain";
}

// ── the island drifts away ──────────────────────────────────────────────────

/** The engine's `Slide` (`hotspot_track.py`) and the page's start: the plate's speed,
 *  mm a year, where it goes, degrees from north, how far it turned at the bend, and the
 *  stretch of the chain looked at. No route: the page asks the port (`simulate/hawaii.ts`). */
export interface HawaiiRequest {
  speed_mm_yr: number;
  azimuth_deg: number;
  turn_deg: number;
  reach: "islands" | "hawaiian" | "whole";
}

// ── everything flies away from us ───────────────────────────────────────────

/** The engine's `Look` (`expanding_universe.py`) and the page's start: which
 *  galaxy is home, the Hubble constant and the galaxies' own motions, how long
 *  ago, and the reader's line through Hubble's nebulae. No route: the page asks
 *  the port (`simulate/hubble.ts`). */
export interface HubbleRequest {
  home: number;
  h0: number;
  own_km_s: number;
  ago_gyr: number;
  line: number;
}

// ── the planet that turns back ──────────────────────────────────────────────

/** The engine's `Look` (`retrograde_loop.py`) and the page's start: whose loop, and the
 *  day, counted from noon of 1 January 2000. No route: the page asks the port
 *  (`simulate/retrograde.ts`). */
export interface RetrogradeRequest {
  planet: "venus" | "mars" | "jupiter";
  day: number;
}

// ── who goes with whom ──────────────────────────────────────────────────────

/** The engine's `Task` (`stable_matching.py`) and the page's start: so many
 *  apprentices and as many firms, the seed of their lists, and who asks. No
 *  route: the page asks the port (`simulate/matching.ts`). */
export interface MatchingRequest {
  n: number;
  seed: number;
  ask: "apprentices" | "firms";
}

// ── the pattern behind the crystal ───────────────────────────────────────────

/** The engine's `Setup` (`crystal_diffraction.py`). No route: the page asks the
 *  port (`simulate/bragg.ts`). */
export interface BraggRequest {
  arrangement: "salt" | "graphite" | "quasi" | "glass";
  wavelength_pm: number;
  width_nm: number;
}

// ── one electron after another ───────────────────────────────────────────────

/** The engine's `Setup` (`electron_interference.py`) and the seed of where the
 *  electrons land. No route: the page asks the port (`simulate/electrons.ts`). */
export interface ElectronsRequest {
  volts: number;
  spacing_nm: number;
  known: number;
  slits: "both" | "one";
  seed: number;
}

// ── through the wall ─────────────────────────────────────────────────────────

/** The engine's `Wall` (`quantum_tunnel.py`) and the seed of where the electrons
 *  are found. No route: the page asks the port (`simulate/tunnel.ts`). */
export interface TunnelRequest {
  energy_ev: number;
  height_ev: number;
  width_nm: number;
  seed: number;
}

// ── there are no half seats ─────────────────────────────────────────────────

/** The engine's `Task` (`seat_apportionment.py`) and the page's start: the votes
 *  of four lists, the seats of the council and the rule. No route: the page asks
 *  the port (`simulate/seats.ts`). */
export interface SeatsRequest {
  votes: number[];
  seats: number;
  method: "remainder" | "dhondt" | "sainte";
}

// ── water taken apart into two gases ─────────────────────────────────────────

/** The engine's `Cell` (`water_electrolysis.py`) and the page's start: the current
 *  through both wires, the voltage between them, and the room. No route: the page asks
 *  the port (`simulate/electrolysis.ts`). */
export interface ElectrolysisRequest {
  current_a: number;
  volts: number;
  room_c: number;
}

// ── the zinc that gives itself up ────────────────────────────────────────────

/** The engine's `Sheet` (`corrosion_cell.py`) and the page's start: the coat, the water in
 *  the drop, the scratch across, and how long the sheet has been wet. No route: the page
 *  asks the port (`simulate/rust.ts`). */
export interface RustRequest {
  coat: "none" | "zinc" | "tin";
  water: "rain" | "tap" | "sea";
  scratch_mm: number;
  days: number;
}

// ── current from a lemon ─────────────────────────────────────────────────────

/** The engine's `Battery` (`voltaic_cell.py`) and the page's start: the two plates, the
 *  lemons in a row and one's inner resistance, the lamp, and how long the current has
 *  flowed. No route: the page asks the port (`simulate/voltaic.ts`). */
export interface VoltaicRequest {
  left: "zinc" | "iron" | "nickel" | "copper";
  right: "zinc" | "iron" | "nickel" | "copper";
  lemons: number;
  resistance_ohm: number;
  lamp: "red" | "white" | "bulb" | "resistor";
  hours: number;
}

// ── the black pen drawn apart ────────────────────────────────────────────────

/** The engine's `Strip` (`paper_chromatography.py`) and the page's start: the pen, the minutes
 *  in the water, how hard the paper holds (1 as the page's), a piece of way and the stroke's
 *  width in mm, and the seed its molecules are drawn from. No route: the page asks the port
 *  (`simulate/chromatography.ts`). */
export interface ChromatographyRequest {
  pen: "black" | "other" | "green" | "red";
  time_min: number;
  hold: number;
  step_mm: number;
  stroke_mm: number;
  seed: number;
}

// ── where the wax goes ───────────────────────────────────────────────────────

/** The engine's `Candle` (`candle_flame.py`) and the page's start: the wax, how the candle
 *  stands on the balance, wax an hour in g, its weight in g, the glass in L, the oxygen in %
 *  at which the flame goes out, the time alight in s. No route: the page asks the port
 *  (`simulate/candle.ts`). */
export interface CandleRequest {
  wax: "paraffin" | "stearin" | "beeswax";
  way: "open" | "caught" | "closed";
  rate_g_h: number;
  candle_g: number;
  glass_l: number;
  limit_pct: number;
  time_s: number;
}

// ── the drop that turns it all ───────────────────────────────────────────────

/** Paper, sheet metal or lead: what the plate is of, how thick, mm (the engine's `Plate`,
 *  `radiation_shield.py`), and the first ray's seed. No route: the page asks the port
 *  (`simulate/shielding.ts`). */
export interface ShieldingRequest {
  material: "air" | "paper" | "water" | "aluminium" | "concrete" | "lead";
  thickness_mm: number;
  seed: number;
}

/** Two liquids boiled apart: the pair, how strong the liquid in the pot is, per cent by weight,
 *  how often it is boiled. No route: the page asks the port (`simulate/still.ts`). */
export interface StillRequest {
  pair: "spirit" | "alike";
  start_pct: number;
  times: number;
}

/** The engine's `Drip` (`blood_buffer.py`) and the page's start: the drops of acid in each litre and
 *  the carbon dioxide's pressure the lung keeps, mmHg. No route: the page asks the port
 *  (`simulate/buffer.ts`). */
export interface BufferRequest {
  drops: number;
  pco2_mmhg: number;
}

/** The engine's `Flask` (`acid_titration.py`) and the page's start: the acid, the dye, how
 *  strong acid and lye are, how much acid, the drops of lye so far. No route: the page asks
 *  the port (`simulate/titration.ts`). */
export interface TitrationRequest {
  acid: "hydrochloric" | "acetic";
  indicator: "phenolphthalein" | "bromothymol" | "methyl_orange";
  strength_mol_l: number;
  flask_ml: number;
  drops: number;
}

// ── the gas in the cellar ────────────────────────────────────────────────────

/** The engine's `Cellar` (`decay_chain.py`) and the page's start: what comes in from the
 *  ground, Bq/(m³·h), how often the air changes, the days since it was outdoor air. No
 *  route: the page asks the port (`simulate/radon.ts`). */
export interface RadonRequest {
  inflow_bq_m3_h: number;
  air_per_h: number;
  days: number;
}

// ── how soap carries grease into water ──────────────────────────────────────

/** The engine's `Bath` (`soap_micelles.py`) and the page's start: the carbons of the soap's
 *  tail, how much soap there is, mmol/L. No route: the page asks the port (`simulate/soap.ts`). */
export interface SoapRequest {
  tail: number;
  total_mmol: number;
}

// ── how thin is thin ────────────────────────────────────────────────────────

/** The engine's `Reading` (`oil_monolayer.py`) and the page's start: the place, the oil in nL, the
 *  diameter as read in m, its error, a molecule's height over its width. No route: the page asks
 *  the port (`simulate/oilfilm.ts`). */
export interface OilfilmRequest {
  place: "dish" | "tub" | "pond";
  oil_nl: number;
  read_m: number;
  error: number;
  slender: number;
}

// ── first red, then white, never green ──────────────────────────────────────

/** The engine's `Glow` (`blackbody_glow.py`) and the page's start: the body's temperature, K, and
 *  Planck's account of its light or the old one. No route: the page asks the port
 *  (`simulate/glow.ts`). */
export interface GlowRequest {
  temperature_k: number;
  law: "planck" | "old";
}

// ── why the bottle fizzes ───────────────────────────────────────────────────

/** The engine's `Bottle` (`henry_soda.py`) and the page's start: °C, the gas for each
 *  litre at the cap's last turn, the drink, what bubbles grow from, the cap and the
 *  seconds since. No route: the page asks the port (`simulate/soda.ts`). */
export interface SodaRequest {
  celsius: number;
  grams_l: number;
  litres: number;
  germs: "scratch" | "mint" | "still";
  cap: "new" | "open" | "again";
  time_s: number;
}

// ── the egg that grows in water ─────────────────────────────────────────────

/** The engine's `Bath` (`osmotic_pressure.py`) and the page's start: the cell, what is
 *  dissolved in the water round it, g in a litre, °C, and the seconds gone. No route: the
 *  page asks the port (`simulate/osmosis.ts`). */
export interface OsmosisRequest {
  cell: "egg" | "red" | "leaf";
  solute: "salt" | "sugar" | "glucose";
  grams_l: number;
  celsius: number;
  time_s: number;
}

// ── why salt melts ice ──────────────────────────────────────────────────────

/** The engine's `Mix` (`freezing_point.py`) and the page's start: how cold ice and salt
 *  go in, °C, the salt, g, and the heat the room has let in, kJ. No route: the page asks
 *  the port (`simulate/saltice.ts`). */
export interface SalticeRequest {
  ice_c: number;
  salt_g: number;
  heat_kj: number;
}

// ── the thin shield ──────────────────────────────────────────────────────────

/** The engine's `Sky` (`ozone_cycle.py`) and the page's start: oxygen alone or the real air,
 *  all the chlorine in parts per billion, the sun's height. No route: the page asks the port
 *  (`simulate/ozone.ts`). */
export interface OzoneRequest {
  air: "oxygen" | "real";
  chlorine_ppb: number;
  sun_deg: number;
}

// ── the finger in the field ─────────────────────────────────────────────────

/** The engine's `Setup` (`touchscreen.py`), the page's start: the glass, the glove, the wires'
 *  distance, the noise, the threshold and how the wires are read. No route: the page asks the
 *  port (`simulate/touch.ts`). */
export interface TouchRequest {
  cover_mm: number;
  glove_mm: number;
  pitch_mm: number;
  noise_ff: number;
  threshold_pct: number;
  seed: number;
  read: "crossings" | "lines";
}

// ── Caesar's last breath ────────────────────────────────────────────────────

/** The engine's `Mix` (`caesars_breath.py`) and the page's start: what is mixed into, the
 *  litres poured in and taken out, and the row of draws. No route: the page asks the port
 *  (`simulate/breath.ts`). */
export interface BreathRequest {
  into: "atmosphere" | "lake" | "sea";
  poured_l: number;
  taken_l: number;
  seed: number;
}

// ── scale in the kettle, stone in the cave ──────────────────────────────────

/** The engine's `Way` (`carbonate_water.py`) and the page's start: the soil's carbon
 *  dioxide, %, the ground's temperature, the cave's carbon dioxide, the kettle's
 *  temperature. No route: the page asks the port (`simulate/limescale.ts`). */
export interface LimescaleRequest {
  soil_percent: number;
  ground_c: number;
  cave_percent: number;
  kettle_c: number;
}

// ── the clock whose pendulums are all alike ──────────────────────────────────

/** The engine's `Setup` (`atomic_clock.py`) and the page's start: one flash or two, how high the
 *  atoms rise above the box, cm, how many they are, how far off the microwave is, Hz, and the
 *  first run's seed. No route: the page asks the port (`simulate/atomclock.ts`). */
export interface AtomclockRequest {
  flashes: number;
  height_cm: number;
  atoms: number;
  offset_hz: number;
  seed: number;
}

// ── what carries a wing ──────────────────────────────────────────────────────

/** The engine's `Wing` (`thin_wing.py`) and the page's start: the angle against the wind in
 *  degrees, the bend and the thickness in per cent of the chord, the wind in m/s. No route: the
 *  page asks the port (`simulate/wing.ts`). */
export interface WingRequest {
  angle_deg: number;
  camber_pct: number;
  thickness_pct: number;
  speed_m_s: number;
}

// ── the pages' starting point ────────────────────────────────────────────────

// ── light gives the element away ────────────────────────────────────────────

/** The page's start, the engine's `Look` (`hydrogen_lines.py`): the light, which riddle
 *  lamp, how near two lines may stand and be told apart, hydrogen's jump. No route: the
 *  page asks the port (`simulate/balmer.ts`). */
export interface BalmerRequest {
  light: "hydrogen" | "riddle" | "sun";
  riddle: number;
  sharp_nm: number;
  upper: number;
  lower: number;
}

// ── light knocks electrons out ──────────────────────────────────────────────

/** The engine's `Tube` (`photoelectric.py`) and the page's start: what an electron needs
 *  to leave the plate, eV, the light's wavelength and power, the braking voltage. No
 *  route: the page asks the port (`simulate/photoeffect.ts`). */
export interface PhotoeffectRequest {
  work_ev: number;
  wavelength_nm: number;
  power_mw: number;
  brake_v: number;
}

// ── bread from the air ──────────────────────────────────────────────────────

/** The engine's `Plant` (`haber_equilibrium.py`) and the page's start: the iron's
 *  temperature, °C, the gas's pressure, atm, and how long it is over the iron, s. No
 *  route: the page asks the port (`simulate/ammonia.ts`). */
export interface AmmoniaRequest {
  celsius: number;
  atm: number;
  contact_s: number;
}

// ── balls that order themselves ─────────────────────────────────────────────

/** Light that makes light: how often a resting atom is lifted in a lifetime, the share of the
 *  light the right-hand mirror throws back, the dice's seed. Bounded by `LaserIn`; the page asks
 *  the port (`simulate/laser.ts`). */
export interface LaserRequest {
  pump: number;
  mirror: number;
  seed: number;
}

/** The engine's `Shake` (`sphere_packing.py`) and the page's start: the shaking's strength
 *  in ball widths, how long it fades, s of the picture, and the draw's seed. No route: the
 *  page asks the port (`simulate/packing.ts`). */
export interface PackingRequest {
  strength: number;
  fade_s: number;
  seed: number;
}

// ── cold slows the glow ─────────────────────────────────────────────────────

/** The engine's `Sticks` (`arrhenius_rate.py`) and the page's start: the two glow
 *  sticks' temperatures, °C, and the energy their reaction needs, kJ/mol. No route:
 *  the page asks the port (`simulate/glowstick.ts`). */
export interface GlowstickRequest {
  left_c: number;
  right_c: number;
  energy_kj: number;
}

// ── sugar turns the light ───────────────────────────────────────────────────

/** The engine's `Tube` (`optical_rotation.py`) and the page's start: the sugar and how much of
 *  it is in 100 ml, g, the share of mirror molecules, %, the tube's length, cm, both filters'
 *  angle, °, and the light. No route: the page asks the port (`simulate/sugarlight.ts`). */
export interface SugarlightRequest {
  sugar: "cane" | "grape" | "fruit" | "invert";
  g_per_100ml: number;
  mirror_percent: number;
  cm: number;
  filter_deg: number;
  eyepiece_deg: number;
  light: "white" | "red" | "yellow" | "green" | "blue";
}

// ── the shot that came back ─────────────────────────────────────────────────

/** The engine's `Shot` (`rutherford_scattering.py`) and the page's start: the leaf's metal and
 *  thickness, µm, the alphas' energy, MeV, the aim beside the middle, fm, where the positive
 *  charge sits, the radius of a ball of one's own, fm, and the first burst's seed. No route:
 *  the page asks the port (`simulate/goldfoil.ts`). */
export interface GoldfoilRequest {
  element: "gold" | "silver" | "copper";
  energy_mev: number;
  aim_fm: number;
  charge: "nucleus" | "ball" | "atom";
  ball_fm: number;
  leaf_um: number;
  seed: number;
}

// ── two coins that made no agreement ────────────────────────────────────────

/** The engine's `Game` (`bell_inequality.py`) and the page's start: a plan or a pair, the
 *  plan's four coins (left circle, left star, right circle, right star), the four filters'
 *  angles, degrees, the entangled share of the pairs, and the first round's seed. No route:
 *  the page asks the port (`simulate/entangled.ts`). */
export interface EntangledRequest {
  partners: "plan" | "pair";
  plan: string;
  left_circle_deg: number;
  left_star_deg: number;
  right_circle_deg: number;
  right_star_deg: number;
  purity: number;
  seed: number;
}

// ── the colour comes from the size ──────────────────────────────────────────

/** The engine's `Grain` (`quantum_dots.py`) and the page's start: how wide a grain of
 *  cadmium selenide is. No route: the page asks the port (`simulate/quantumdot.ts`). */
export interface QuantumdotRequest {
  size_nm: number;
}

// ── up or down, never between ───────────────────────────────────────────────

/** The engine's `Setup` (`stern_gerlach.py`) and the page's start: how many magnets, the angle
 *  of each, °, atoms or little arrows, the gradient, T/cm, the oven, °C, and the first run's
 *  seed. No route: the page asks the port (`simulate/spin.ts`). */
export interface SpinRequest {
  magnets: number;
  first_deg: number;
  second_deg: number;
  third_deg: number;
  kind: "atoms" | "arrows";
  gradient_t_cm: number;
  oven_c: number;
  seed: number;
}

// ── the eavesdropper who gives herself away ─────────────────────────────────

/** The engine's `Setup` (`quantum_key.py`) and the page's start: the share of the photons the
 *  listener reads, %, her filter by a coin or at a fixed angle, °, the bits the line itself
 *  spoils, %, how many are compared, and the first run's seed. No route: the page asks the
 *  port (`simulate/photonkey.ts`). */
export interface PhotonkeyRequest {
  read_pct: number;
  filter: "coin" | "fixed";
  filter_deg: number;
  noise_pct: number;
  compared: number;
  seed: number;
}

// ── an atom afloat ────────────────────────────────────────────────────────

/** The engine's `Trap` (`paul_trap.py`) and the page's start: the ion, the voltage's peak, V,
 *  the field's flips a second, MHz, and whether it flips at all. No route: the page asks the
 *  port (`simulate/iontrap.ts`). */
export interface IontrapRequest {
  ion: "magnesium" | "calcium" | "barium";
  volts: number;
  mhz: number;
  field: "flip" | "still";
}

// ── the chain reaction on a leash ───────────────────────────────────────────

/** Why the sun shines: the nucleons of the big nucleus, how many pieces it is made of or falls
 *  into, and which of the two. Bounded by `BindingIn`; the page asks the port
 *  (`simulate/binding.ts`). */
export interface BindingRequest {
  nucleons: number;
  pieces: number;
  way: "join" | "split";
}

/** The engine's `Chain` (`chain_reaction.py`) and the page's start: the neutrons that
 *  follow on a thousand, and whether the chain runs with its latecomers, without them,
 *  or with them and the brake of warmth. No route: the page asks the port
 *  (`simulate/reactor.ts`). */
export interface ReactorRequest {
  next_per_1000: number;
  mode: "late" | "none" | "warm";
}

/** The engine's `Batch` (`chain_growth.py`) and the page's start: the share of the red
 *  arms joined, the red arms for each blue one, the share of them on three-armed
 *  molecules, and the draw. No route: the page asks the port (`simulate/polymer.ts`). */
export interface PolymerRequest {
  progress: number;
  balance: number;
  branched: number;
  seed: number;
}

/** The engine's `State` (`hydrogen_orbitals.py`) and the page's start: the step, the shape and
 *  the turning of hydrogen's electron, and the seed of its looks. No route: the page asks the
 *  port (`simulate/orbitals.ts`). */
export interface OrbitalsRequest {
  n: number;
  l: number;
  m: number;
  seed: number;
}

/** The engine's `Shell` (`electron_repulsion.py`) and the page's start: the pairs that hold an
 *  atom, the pairs that hold none, and how hard one of these pushes against a bond's 1. No
 *  route: the page asks the port (`simulate/molecules.ts`). */
export interface MoleculesRequest {
  bonds: number;
  lone: number;
  push: number;
}

/** The engine's `Sheet` (`alkane_isomers.py`), the page's start: the carbon atoms the molecule
 *  shall have, and by its short name the one that lies on the paper. No route: the page asks
 *  the port (`simulate/isomers.ts`). */
export interface IsomersRequest {
  carbons: number;
  isomer: string;
}

/** The engine's `State` (`shell_filling.py`), the page's start: how many electrons are in, and in
 *  which order the rooms fill. No route: the page asks the port (`simulate/periodic.ts`). */
export interface PeriodicRequest {
  electrons: number;
  order: "rule" | "levels" | "measured";
}

// ── the echo out of the water ───────────────────────────────────────────────

/** The engine's `Scan` (`magnetic_resonance.py`) and the page's start: the tissue, the field's
 *  unevenness in millionths, the second pulse's moment and angle, the repetition time. No route:
 *  the page asks the port (`simulate/mri.ts`). */
export interface MriRequest {
  tissue: "white" | "grey" | "fluid";
  uneven_ppm: number;
  tau_ms: number;
  flip_deg: number;
  tr_ms: number;
}

// ── under one yellow lamp ───────────────────────────────────────────────────

/** The engine's `Look` (`sodium_lamp.py`) and the page's start: the lamp, the visitor's own
 *  lamp's middle and width, nm, and the thing whose light is followed. No route: the page asks
 *  the port (`simulate/sodium.ts`). */
export interface SodiumRequest {
  lamp: "sodium" | "day" | "led" | "candle" | "twin" | "own";
  centre_nm: number;
  width_nm: number;
  thing: "red" | "green" | "blue" | "yellow" | "orange" | "purple" | "white";
}

// ── silence from two sounds ─────────────────────────────────────────────────

/** The engine's `Phones` (`noise_cancelling.py`) and the page's start: the noise and its
 *  pitch, what the loudspeaker plays, how late, µs, and how strong. No route: the page asks
 *  the port (`simulate/silence.ts`). */
export interface SilenceRequest {
  kind: "tone" | "knock";
  pitch_hz: number;
  counter: "off" | "same" | "inverted";
  delay_us: number;
  strength: number;
}

// ── how a car gets round the bend ───────────────────────────────────────────

/** The engine's `Drive` (`car_differential.py`) and the page's start: the front wheels' middle
 *  angle, the track, the axle, the ice and its grip, the slope; and whether the bend or the ice
 *  is shown. No route: the page asks the port (`simulate/differential.ts`). */
export interface DifferentialRequest {
  scene: "bend" | "ice";
  steer_deg: number;
  track_m: number;
  axle: "open" | "locked";
  ice: "none" | "left" | "right" | "both";
  mu_ice: number;
  slope: number;
}

// ── a finger lifts a car ─────────────────────────────────────────────────────

/** The engine's `Press` (`hydraulic_press.py`), the page's start. No route: the
 *  page asks the port (`simulate/press.ts`). */
export interface PressRequest {
  narrow_m: number;
  wide_m: number;
  stroke_m: number;
  load_kg: number;
  air_ml: number;
}

// ── three gears in one hub ──────────────────────────────────────────────────

/** The engine's `Gear` (`planetary_gear.py`), the page's start: the teeth of sun and planet, how
 *  many planets, and the parts' roles. No route: the page asks the port (`simulate/planetary.ts`). */
export interface PlanetaryRequest {
  sun: number;
  planet: number;
  planets: number;
  held: "sun" | "carrier" | "ring";
  driver: "sun" | "carrier" | "ring";
  output: "sun" | "carrier" | "ring";
}

// ── the ball in the tower ───────────────────────────────────────────────────

/** The engine's `Setup` (`tuned_mass_damper.py`), the page's start: the ball's mass (0: none) and
 *  ropes, its pistons' and the tower's own damping, the wind's beat. No route: the page asks the
 *  port (`simulate/damper.ts`). */
export interface DamperRequest {
  ball_t: number;
  rope_m: number;
  damping: number;
  own: number;
  wind_s: number;
}

// ── why gear teeth are curved ────────────────────────────────────────────────

/** The engine's `Pair` (`gear_teeth.py`), the page's start: the two wheels' teeth, their shape,
 *  and the teeth the first has turned by. No route: the page asks the port (`simulate/gears.ts`). */
export interface GearsRequest {
  teeth_1: number;
  teeth_2: number;
  flank: "involute" | "pegs";
  passed: number;
}
// ── a hundred kilos with one hand ────────────────────────────────────────────

/** The engine's `Tackle` (`block_and_tackle.py`): the strands, the load, a sheave's friction and
 *  weight, the hand's pull. No route: the page asks the port (`simulate/pulleys.ts`). */
export interface PulleysRequest {
  parts: number;
  load_kg: number;
  friction: number;
  sheave_kg: number;
  hand_n: number;
}

// ── a lake for a battery ────────────────────────────────────────────────────

/** The engine's `Works` (`pumped_storage.py`): the town, what is generated and by what, the upper lake,
 *  the head, the pipe, the water at midnight. No route: the page asks the port (`simulate/reservoir.ts`). */
export interface ReservoirRequest {
  homes: number;
  supply: number;
  source: "sun" | "steady";
  volume_mm3: number;
  head_m: number;
  pipe_m: number;
  fill: number;
}

// ── hot and cold on one plate ───────────────────────────────────────────────

/** The engine's `Oven` (`microwave_oven.py`), the page's start: the box's edges, the food's
 *  height, the frequency, the quality. No route: the page asks the port (`simulate/microwave.ts`). */
export interface MicrowaveRequest {
  width_cm: number;
  depth_cm: number;
  height_cm: number;
  food_cm: number;
  ghz: number;
  quality: number;
}

// ── the one that is left ─────────────────────────────────────────────────────

/** The page's start (`drug_resistance.py`): the chance that a new cell is resistant, a culture's
 *  cells when the drug comes, the dice's seed, and which of the two stories holds. No route: the
 *  page asks the port (`simulate/resistance.ts`). */
export interface ResistanceRequest {
  rate: number;
  cells: number;
  seed: number;
  story: "before" | "drug";
}
// ── the washboard in the gravel road ──────────────────────────────────────────

/** The engine's `Blade` (`washboard_road.py`), the page's start: its speed and the mass that holds
 *  it down, and the draw of the graded road. No route: the page asks the port
 *  (`simulate/washboard.ts`). */
export interface WashboardRequest {
  speed_ms: number;
  mass_kg: number;
  seed: number;
}

/** The engine's `Lung` (`branching_lung.py`), the page's start: the shrink factor, the divisions,
 *  whether the ends are alveoli, the air's flow. No route: the page asks the port (`simulate/lung.ts`). */
export interface LungRequest {
  shrink: number;
  depth: number;
  alveoli: boolean;
  flow_ml_s: number;
}

/** The engine's `Lock` (`pin_tumbler.py`), the page's start: the depths, the rule for neighbouring
 *  cuts, the lock's own row, the master key's, and the key in it. No route: the page asks the port
 *  (`simulate/lock.ts`). */
export interface LockRequest {
  depths: number;
  step: number;
  code: number[];
  master: number[];
  mastered: boolean;
  key: number[];
}

// ── nothing but triangles ────────────────────────────────────────────────────

/** The engine's `Bridge` (`truss_forces.py`), the page's start: the pattern, the panels, their
 *  length and height, the load and where it stands, the rods' thickness, the rod taken out (0 for
 *  none). No route: the page asks the port (`simulate/truss.ts`). */
export interface TrussRequest {
  kind: "warren" | "pratt" | "howe";
  panels: number;
  panel_m: number;
  height_m: number;
  load_kn: number;
  spread: "one" | "all";
  at_m: number;
  rod_mm: number;
  out: number;
}

// ── the body that always gets up ─────────────────────────────────────────────

/** The engine's `Shape` (`gomboc.py`) and the page's start: the slice or the solid, the
 *  slice's oval, egg and weight, the solid's turn and depth. No route: the page asks the
 *  port (`simulate/gomboc.ts`). */
export interface GombocRequest {
  figure: "slice" | "body";
  oval: number;
  egg: number;
  weight: number;
  turn: number;
  depth: number;
}

// ── against the wind in a zigzag ────────────────────────────────────────────

/** The engine's `Boat` (`upwind_sailing.py`), the page's start: the craft, the wind, the course off
 *  the wind and the sail off the course. No route: the page asks the port (`simulate/sail.ts`). */
export interface SailRequest {
  craft: "keelboat" | "iceboat";
  wind_m_s: number;
  course_deg: number;
  boom_deg: number;
}

// ── what the wind gives a wheel ─────────────────────────────────────────────

/** The engine's `Wheel` (`betz_limit.py`), the page's start: the wind, the wheel across, what is left
 *  of the wind behind it, the year's mean. No route: the page asks the port (`simulate/windturbine.ts`). */
export interface WindturbineRequest {
  wind_m_s: number;
  diameter_m: number;
  rest: number;
  mean_m_s: number;
}

// ── not an eclipse every month ───────────────────────────────────────────────

/** The engine's `Setup` (`eclipse_seasons.py`), the page's start: the new moon by Meeus's
 *  count (334 is 7 January 2027) and the tilt of the moon's path in degrees. No route: the
 *  page asks the port (`simulate/eclipse.ts`). */
export interface EclipseRequest {
  moon: number;
  tilt_deg: number;
}

// ── sharp and blurred ────────────────────────────────────────────────────────

/** The engine's `Sky` (`satellite_position.py`) and the page's start: where the three satellites
 *  stand, degrees at the Earth's middle, how much the phone's clock is fast and what is taken off
 *  it, ms, a reading's scatter, ns, and the first cloud's seed. No route: the page asks the port
 *  (`simulate/gps.ts`). */
export interface GpsRequest {
  left_deg: number;
  right_deg: number;
  third_deg: number;
  fast_ms: number;
  taken_ms: number;
  jitter_ns: number;
  seed: number;
}

/** The engine's `Shot` (`depth_of_field.py`), the page's start: the camera, the glass in or out, the
 *  focal length on the large camera, the stop from f/1.4, the focus, the person behind and the
 *  widest spot that counts as sharp. No route: the page asks the port (`simulate/camera.ts`). */
export interface CameraRequest {
  camera: "large" | "phone";
  glass: "in" | "out";
  focal_mm: number;
  stop: number;
  focus_m: number;
  back_m: number;
  sharp_mm: number;
}

// ── heat uphill ─────────────────────────────────────────────────────────────

/** The engine's `Setup` (`straight_line_linkage.py`) and the page's start: whose linkage, the rods'
 *  lengths, cm, and how far the drive has turned, degrees. No route: the page asks the port
 *  (`simulate/linkage.ts`). */
export interface LinkageRequest {
  linkage: "watt" | "peaucellier";
  beam_cm: number;
  coupler_cm: number;
  long_cm: number;
  short_cm: number;
  pin_cm: number;
  turn_deg: number;
}

/** The engine's `Crash` (`crash_crumple.py`): the speed, km/h, how much of the front crumples and how loose the
 *  belt is, m, what holds the dummy. No route: the page asks the port (`simulate/airbag.ts`). */
export interface AirbagRequest {
  kmh: number;
  crumple_m: number;
  slack_m: number;
  hold: "belt" | "bag" | "none";
}

type ReverbLining = "brick" | "plaster" | "wood" | "carpet" | "curtain" | "felt";

/** The engine's `Room` (`room_reverberation.py`), the page's start: the room in m, its linings, the people in it
 *  and the cushions brought in. No route: the page asks the port (`simulate/reverb.ts`). */
export interface ReverbRequest {
  length_m: number;
  width_m: number;
  height_m: number;
  walls: ReverbLining;
  ceiling: ReverbLining;
  floor: ReverbLining;
  people: number;
  cushions_m2: number;
}

/** The engine's `Cars` (`braking_distance.py`): the slower car's speed and how much more the other does,
 *  km/h, the reaction, the road, the wheels. No route: the page asks the port (`simulate/brakes.ts`). */
export interface BrakesRequest {
  slow_kmh: number;
  more_kmh: number;
  reaction_s: number;
  road: "dry" | "wet" | "snow" | "ice";
  brakes: "abs" | "locked";
}

/** The engine's `Machine` (`heat_pump.py`): a house's heat pump or a fridge, the cold and the warm side
 *  in °C, the share of Carnot's limit. No route: the page asks the port (`simulate/heatpump.ts`). */
export interface HeatpumpRequest {
  place: "house" | "fridge";
  cold_c: number;
  warm_c: number;
  share: number;
}

// ── four strokes, one of them pushes ────────────────────────────────────────

/** The engine's `Motor` (`otto_cycle.py`) and the page's start: how many times the gas is squeezed, the
 *  cylinders, the flywheel's mass, where the crank stands. No route: the page asks the port
 *  (`simulate/engine.ts`). */
export interface EngineRequest {
  ratio: number;
  cylinders: number;
  wheel_kg: number;
  angle_deg: number;
}

// ── the rocket that throws itself away ──────────────────────────────────────

/** The engine's `Rocket` (`rocket_stages.py`): the page's own or the Saturn V, its empty tanks dropped or
 *  kept, its stages, empty weight and payload as shares, the exhaust in km/s. No route: the page asks the
 *  port (`simulate/staging.ts`). */
export interface StagingRequest {
  rocket: "model" | "saturn";
  tanks: "drop" | "keep";
  stages: number;
  structure: number;
  payload: number;
  exhaust_km_s: number;
}

// ── two lenses and the moon ─────────────────────────────────────────────────

/** The engine's `Telescope` (`kepler_telescope.py`): Kepler's or Galilei's, both focal lengths, how wide the
 *  front lens is and the eye's pupil, mm. No route: the page asks the port (`simulate/telescope.ts`). */
export interface TelescopeRequest {
  kind: "kepler" | "galilei";
  objective_mm: number;
  eyepiece_mm: number;
  aperture_mm: number;
  pupil_mm: number;
}

// ── six corners save wax ─────────────────────────────────────────────────────

/** The engine's `Comb` (`honeycomb_cells.py`) and the page's start: how the plane is cut, the bent
 *  cells' width and bend, how far the bottom is pushed out. No route: the page asks the port
 *  (`simulate/honeycomb.ts`). */
export interface HoneycombRequest {
  kind: "triangle" | "square" | "round" | "walls";
  width_mm: number;
  rise_mm: number;
  raise_mm: number;
}

// ── the heap that gets no steeper ────────────────────────────────────────────

/** The page's start: the heap or the grid, the dry sand's angle of repose, how high the heap
 *  is, the water's grip, the grid's side and its seed. No route: the page asks the port
 *  (`simulate/sandpile.ts`). */
export interface SandpileRequest {
  view: "heap" | "grid";
  repose_deg: number;
  height_m: number;
  cohesion_pa: number;
  side: number;
  seed: number;
}

// ── the narrower, the wider ─────────────────────────────────────────────────

/** The engine's `Setup` (`slit_uncertainty.py`), the page's start: what flies through the slit, the
 *  slit's width and the screen's distance. No route: the page asks the port
 *  (`simulate/uncertainty.ts`). */
export interface UncertaintyRequest {
  traveller: "light" | "electron" | "c70";
  slit_um: number;
  screen_m: number;
}

// ── power kept in a wheel ───────────────────────────────────────────────────

/** The engine's `Setup` (`flywheel_store.py`), the page's start: what the ring is of, its mass and
 *  radius, the share of its strength the tension may reach, the train's mass, t, and speed. No
 *  route: the page asks the port (`simulate/flywheel.ts`). */
export interface FlywheelRequest {
  material: "steel" | "aluminium" | "maraging" | "carbon";
  ring_kg: number;
  radius_m: number;
  tension: number;
  train_t: number;
  speed_kmh: number;
}

// ── the balls that throttle the steam ───────────────────────────────────────

/** The engine's `Setup` (`centrifugal_governor.py`), the page's start: the load, the valve's way
 *  closed per metre of lift, the arms' friction, the flywheel's seconds and whether the governor
 *  works the valve. No route: the page asks the port (`simulate/governor.ts`). */
export interface GovernorRequest {
  load: number;
  gain: number;
  friction: number;
  spin_up_s: number;
  regulated: boolean;
}

// ── the small stone that topples the big one ────────────────────────────────

/** The engine's `Row` (`domino_growth.py`), the page's start: the factor from stone to stone, the gap and
 *  the thickness in heights, the first stone's height, the stones and the knock in units of what the first
 *  needs. No route: the page asks the port (`simulate/dominoes.ts`). */
export interface DominoesRequest {
  factor: number;
  gap: number;
  thickness: number;
  first_m: number;
  stones: number;
  knock: number;
}

// ── the falling weight that throws ──────────────────────────────────────────

/** The engine's `Setup` (`trebuchet.py`), the page's start: the weight and the ball, kg, the sling, m,
 *  the hook's angle to the beam, degrees. No route: the page asks the port (`simulate/trebuchet.ts`). */
export interface TrebuchetRequest {
  weight_kg: number;
  ball_kg: number;
  sling_m: number;
  hook_deg: number;
}

// ── first too cold, then too hot ────────────────────────────────────────────

/** The engine's `Shower` (`delayed_control.py`), the page's start: the pipe, the flow, who turns the
 *  tap, how eagerly, and where the visitor's own hand has it. No route: the page asks the port
 *  (`simulate/shower.ts`). */
export interface ShowerRequest {
  pipe_m: number;
  flow_l_min: number;
  hand: "own" | "reacts" | "remembers";
  eager: number;
  own_c: number;
}

// ── why the power goes so high ──────────────────────────────────────────────

/** The engine's `Line` (`high_voltage.py`), the page's start: the voltage at the station, the town's
 *  power, the length and a wire's resistance. No route: the page asks the port (`simulate/powerline.ts`). */
export interface PowerlineRequest {
  voltage_v: number;
  power_w: number;
  length_km: number;
  ohm_per_km: number;
}

// ── fifty times a second ────────────────────────────────────────────────────

/** The engine's `Setup` (`grid_frequency.py`), the page's start: the power that drops out and the grid's
 *  load, GW, its turning masses' starting time, s, the reserve, GW, and how long it takes, s, and whether
 *  the second reserve brings the frequency back. No route: the page asks the port (`simulate/mains.ts`). */
export interface MainsRequest {
  missing_gw: number;
  load_gw: number;
  start_s: number;
  reserve_gw: number;
  ramp_s: number;
  secondary: boolean;
}

// ── the thread that goes round the bobbin ───────────────────────────────────

/** The engine's `Seam` (`lockstitch.py`), the page's start: stitch and cloth in mm, the needle's thread's
 *  pull against the bobbin's, stitches a minute, the bobbin's thread, m, and whether the bobbin lies loose.
 *  No route: the page asks the port (`simulate/sewing.ts`). */
export interface SewingRequest {
  stitch: number;
  cloth: number;
  pull: number;
  rate: number;
  bobbin: number;
  loose: boolean;
}

// ── the crank that walks ────────────────────────────────────────────────────

/** The engine's `Walker` (`strandbeest_leg.py`), the page's start: the thirteen lengths by Theo
 *  Jansen's letters, cm, and how many legs the body stands on. No route: the page asks the port
 *  (`simulate/strider.ts`). */
export type StriderRequest = Record<
  "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m" | "legs",
  number
>;

// ── it says red and it is blue ──────────────────────────────────────────────

/** The engine's `Reader` (`stroop_effect.py`), the page's start: the word's and the colour's lean, the
 *  word's first share of the attention and the time it falls in, the barrier in steps, and seeing and
 *  pressing. No route: the page asks the port (`simulate/stroop.ts`). */
export interface StroopRequest {
  word: number;
  colour: number;
  first: number;
  shift_ms: number;
  barrier: number;
  rest_ms: number;
}

// ── more keys, more thinking time ───────────────────────────────────────────

/** The engine's `Chooser` (`reaction_choice.py`), the page's start: how many lamps, how far one of
 *  them is preferred, the time with nothing to decide and what a bit costs, ms. No route: the page
 *  asks the port (`simulate/choice.ts`). */
export interface ChoiceRequest {
  lamps: number;
  lean: number;
  start_ms: number;
  bit_ms: number;
}

// ── a boost from Jupiter ────────────────────────────────────────────────────

/** The engine's `Flyby` (`gravity_assist.py`), the page's start: how far beside Jupiter the probe
 *  aims, millions of km, positive behind it, how fast it comes and from where. No route: the page
 *  asks the port (`simulate/slingshot.ts`). */
export interface SlingshotRequest {
  aim_mkm: number;
  speed_km_s: number;
  angle_deg: number;
}

// ── the hoop that does not fall ────────────────────────────────────────────

/** The engine's `Setup` (`hula_hoop.py`), the page's start: the hips' circles a second, their radius,
 *  the hoop across, its turning at the launch as a share of the beat, and the body's shape. No
 *  route: the page asks the port (`simulate/hulahoop.ts`). */
export interface HulahoopRequest {
  beat_hz: number;
  swing_m: number;
  hoop_m: number;
  launch: number;
  body: "hourglass" | "cone" | "straight";
}

// ── the colour that is not there ────────────────────────────────────────────

/** The engine's `Stare` (`colour_afterimage.py`), the page's start: the cross's hue, how long one stares
 *  at it, and how far the wall is one looks at then. No route: the page asks the port
 *  (`simulate/afterimage.ts`). */
export interface AfterimageRequest {
  hue_deg: number;
  stare_s: number;
  wall_m: number;
}

// ── the boomerang that comes back ────────────────────────────────────────────

/** The engine's `Throw` (`boomerang_flight.py`), the page's start: how fast the boomerang is thrown
 *  and spins, how far it leans outwards and how far upwards it goes, its mass and its lift
 *  coefficient. No route: the page asks the port (`simulate/boomerang.ts`). */
export interface BoomerangRequest {
  speed_ms: number;
  spin_rev_s: number;
  lean_deg: number;
  climb_deg: number;
  mass_g: number;
  lift: number;
}

// ── twelve fifths do not meet ────────────────────────────────────────────────

/** The engine's `Tuning` (`musical_tuning.py`) and the page's start: how the keyboard is tuned, the
 *  narrowing of a chain's fifths in cents, the triad's root counted in fifths from E♭, the fifths laid.
 *  No route: the page asks the port (`simulate/temperament.ts`). */
export interface TemperamentRequest {
  kind: "chain" | "werckmeister";
  narrowed_ct: number;
  key: number;
  laid: number;
}

// ── the Moon brakes the day ──────────────────────────────────────────────────

/** The engine's `Setup` (`lunar_recession.py`), the page's start: billions of years from now, the
 *  past negative, and the tides' average friction as a share of today's. No route: the page asks
 *  the port (`simulate/moonbrake.ts`). */
export interface MoonbrakeRequest {
  at_ga: number;
  friction: number;
}

// ── the rock that flows upwards ─────────────────────────────────────────────

/** The engine's `Look` (`motion_aftereffect.py`) and the page's start: how long the water
 *  falls, then climbs, how fast the cells tire, s, and the least difference seen. No route:
 *  the page asks the port (`simulate/waterfall.ts`). */
export interface WaterfallRequest {
  down_s: number;
  up_s: number;
  tire_s: number;
  notice: number;
}

// ── where does the sound come from? ─────────────────────────────────────────

/** The engine's `Listening` (`sound_location.py`), the page's start: the source and the nose, degrees
 *  clockwise from the room's front, the nose at the first hearing, the head's radius, the sound and
 *  its pitch. No route: the page asks the port (`simulate/locate.ts`). */
export interface LocateRequest {
  source_deg: number;
  turn_deg: number;
  before_deg: number;
  radius_cm: number;
  kind: "click" | "tone";
  pitch_hz: number;
}

// ── what can be left out ─────────────────────────────────────────────────────

/** The engine's `Sound` (`auditory_masking.py`) and the page's start: two tones, or a chord's lowest
 *  note, its strongest partials' level and their fall per octave. No route: the page asks the port
 *  (`simulate/masking.ts`). */
export interface MaskingRequest {
  kind: "two" | "chord";
  a_hz: number;
  a_db: number;
  b_hz: number;
  b_db: number;
  root_hz: number;
  chord_db: number;
  fall_db: number;
}

/** The engine's `Setup` (`transistor_switch.py`) and the page's start: one transistor with a lamp or
 *  a pair, the gate's voltage, the supply and the lamp. No route: the page asks the port
 *  (`simulate/transistor.ts`). */
export interface TransistorRequest {
  kind: "one" | "pair";
  gate_v: number;
  supply_v: number;
  load_ohm: number;
}

/** The engine's `Setup` (`hologram.py`) and the page's start: the eye aside and before the film, mm; the
 *  piece of the film and its middle, mm; the beam's angle; the light and its wavelength, nm. No route: the
 *  page asks the port (`simulate/hologram.ts`). */
export interface HologramRequest {
  eye_mm: number;
  away_mm: number;
  piece_mm: number;
  middle_mm: number;
  beam_deg: number;
  light: "laser" | "white" | "off";
  nm: number;
}

// ── the field that turns ────────────────────────────────────────────────────

/** The engine's `Setup` (`rotating_field.py`), the page's start: how many coils carry a current, whether two
 *  wires are swapped, the load and the breakdown torque, Nm, and the slip the latter is reached at. No route:
 *  the page asks the port (`simulate/rotor.ts`). */
export interface RotorRequest {
  phases: number;
  swapped: boolean;
  load_nm: number;
  breakdown_nm: number;
  breakdown_slip: number;
}

/** The engine's `Setup` (`light_bending.py`), the page's start: from where one looks, by whose
 *  reckoning, the sun's mass, how far away, and the reader's star in the sun's radii. No route: the
 *  page asks the port (`simulate/lensing.ts`). */
export interface LensingRequest {
  sky: "eclipse" | "far";
  law: "einstein" | "newton";
  mass: number;
  away_au: number;
  x: number;
  y: number;
}

// ── two lights, one movement ────────────────────────────────────────────────

/** The engine's `Flashes` (`apparent_motion.py`) and the page's start: how much later the
 *  second light comes, how long each shines, how long the cell remembers, ms. No route: the
 *  page asks the port (`simulate/phi.ts`). */
export interface PhiRequest {
  delay_ms: number;
  flash_ms: number;
  cell_ms: number;
}

// ── Greenland is not that big ───────────────────────────────────────────────

/** The page's start: the map, the piece of land that is moved, where its centre lies, degrees east and north,
 *  and what is drawn beside it. No route: the page asks the port (`simulate/worldmap.ts`, the engine's
 *  `map_projection.py`). */
export interface WorldmapRequest {
  map: "mercator" | "equal_earth" | "winkel";
  piece: "greenland" | "africa" | "south_america" | "australia";
  lon_deg: number;
  lat_deg: number;
  show: "none" | "circles" | "flight";
}

// ── shorter without loss ────────────────────────────────────────────────────

/** The engine's `Choice` (`deflate.py`), the page's start: what is packed, and how many bytes back a
 *  pointer may reach. No route: the page asks the port (`simulate/zip.ts`). */
export interface ZipRequest {
  source: "text" | "blah" | "run" | "letters";
  back: number;
}

// ── the triangle that cannot be ─────────────────────────────────────────────

/** The engine's `View` (`impossible_figure.py`), the page's start: the eye turned to the side and up from
 *  the one spot, how thick the beams are and how far away the eye stands. No route: the page asks the
 *  port (`simulate/impossible.ts`). */
export interface ImpossibleRequest {
  turn_deg: number;
  tilt_deg: number;
  thick_cm: number;
  distance_m: number;
}

// ── a hand on the wall ──────────────────────────────────────────────────────

/** The engine's `Plan` (`maze_solving.py`), the page's start: the way asked, how the maze is grown,
 *  its side in cells, its islands and its seed; and who walks. No route: the page asks the port
 *  (`simulate/maze.ts`). */
export interface MazeRequest {
  way: "out" | "in" | "through";
  kind: "long" | "short" | "even";
  side: number;
  islands: number;
  seed: number;
  method: "self" | "hand" | "pledge" | "marks" | "drunk" | "water";
}

// ── who takes the last match ────────────────────────────────────────────────

/** The engine's `Start` (`nim_game.py`), the page's start: the matches in the four heaps, the fourth
 *  empty for a game with three, and what the last match does; and who begins. No route: the page asks
 *  the port (`simulate/nim.ts`). */
export interface NimRequest {
  a: number;
  b: number;
  c: number;
  d: number;
  last: "wins" | "loses";
  first: "you" | "page";
}

// ── how chance makes an eye ─────────────────────────────────────────────────

/** The engine's `Setup` (`eye_evolution.py`), the page's start: the scene's light as a power of ten,
 *  whether a lens can come about, and how strictly is chosen. No route: the page asks the port
 *  (`simulate/eyesteps.ts`). */
export interface EyestepsRequest {
  light_log10: number;
  lens: boolean;
  intensity: number;
}

// ── a clock made of two clocks ──────────────────────────────────────────────

/** The engine's `Setup` (`uranium_lead.py`), the page's start: the crystal's age, how long ago it lost
 *  lead and is looked at, in millions of years, and the share of the lead lost. No route: the page asks
 *  the port (`simulate/zircon.ts`). */
export interface ZirconRequest {
  age_myr: number;
  loss_myr: number;
  lost: number;
  now_myr: number;
}

// ── big stars live short lives ──────────────────────────────────────────────

/** The engine's `Setup` (`star_lifetime.py`), the page's start: the star picked, in the Sun's masses,
 *  and the cluster's age in millions of years. No route: the page asks the port
 *  (`simulate/starlife.ts`). */
export interface StarlifeRequest {
  mass_sun: number;
  age_myr: number;
}

// ── a sheet with only one side ──────────────────────────────────────────────

/** The engine's `Strip` (`mobius_strip.py`), the page's start: the half-twists, the cut, the rounds
 *  made and how far the pieces are pulled apart. No route: the page asks the port
 *  (`simulate/mobius.ts`). */
export interface MobiusRequest {
  twists: number;
  cut: "none" | "third" | "middle";
  way: number;
  apart: number;
}

// ── so close that light goes round ──────────────────────────────────────────

/** The engine's `Setup` (`black_hole_orbits.py`), the page's start: how far beside the hole's middle
 *  the ray is aimed, in the hole's radii, and which hole one looks at. No route: the page asks the
 *  port (`simulate/blackhole.ts`). */
export interface BlackholeRequest {
  aim: number;
  hole: "sgra" | "m87";
}

// ── too fast at the edge ───────────────────────────────────────────────────

/** The engine's `Model` (`rotation_curve.py`), the page's start: what holds the galaxy together, the stars'
 *  mass per light, the halo's speed far out, km/s, and its core, kpc, and the ring that is weighed. No
 *  route: the page asks the port (`simulate/darkmatter.ts`). */
export interface DarkmatterRequest {
  mode: "seen" | "halo" | "law";
  stars: number;
  halo_km_s: number;
  core_kpc: number;
  ring: number;
}

// ── a crater far bigger than its stone ─────────────────────────────────────

/** The engine's `Impact` (`crater_size.py`), the page's start: what the body is made of, its
 *  diameter, m, its speed at the ground, km/s, how steeply it comes in, degrees, and the rock it
 *  strikes. No route: the page asks the port (`simulate/crater.ts`). */
export interface CraterRequest {
  stuff: "iron" | "stone" | "ice";
  diameter_m: number;
  speed_km_s: number;
  angle_deg: number;
  ground: "sediment" | "crystalline";
}

// ── the moon that shakes its head ───────────────────────────────────────────

/** The engine's `Setup` (`moon_libration.py`), the page's start: the eccentricity of the moon's path,
 *  its axis' lean, whether the sun disturbs it, and the days gone. No route: the page asks the port
 *  (`simulate/libration.ts`). */
export interface LibrationRequest {
  eccentricity: number;
  tilt_deg: number;
  sun: boolean;
  days: number;
}

// ── the clock that runs slow in flight ──────────────────────────────────────

/** The engine's `Setup` (`time_dilation.py`), the page's start: the muons' speed as a share of light's,
 *  how high up they start and the share of the way flown. No route: the page asks the port
 *  (`simulate/muon.ts`). */
export interface MuonRequest {
  speed: number;
  height_m: number;
  flown: number;
}

// ── clear until the first grain falls ─────────────────────────────────────────

/** The engine's `Setup` (`supersaturation.py`), the page's start: how many times the salt that stays
 *  dissolved, the grain's radius, the water and how far the growth has gone. No route: the page asks the
 *  port (`simulate/crystalgrow.ts`). */
export interface CrystalgrowRequest {
  times: number;
  seed_nm: number;
  water_ml: number;
  grown_nm: number;
}

// ── cooling with light ───────────────────────────────────────────────────────

/** The engine's `Setup` (`laser_cooling.py`), the page's start: the atom, the laser's tuning in line widths beside
 *  the line, one beam's strength. No route: the page asks the port (`simulate/lasercooling.ts`). */
export interface LasercoolingRequest {
  atom: "rubidium" | "sodium";
  detuning: number;
  power: number;
}

// ── lemon on the apple ───────────────────────────────────────────────────────

/** The engine's `Setup` (`redox_browning.py`), the page's start: the kind of apple, the lemon juice and the
 *  vitamin C mixed into 100 g of it, and the clock. No route: the page asks the port (`simulate/browning.ts`). */
export interface BrowningRequest {
  apple: "fuji" | "mutsu" | "orin" | "tsugaru" | "jonagold" | "kogyoku";
  juice_ml: number;
  powder_mg: number;
  minutes: number;
}

// ── red cabbage, blue cabbage ────────────────────────────────────────────────

/** The engine's `Setup` (`natural_indicator.py`), the page's start: the glass's pH and the dye in it, µmol/L.
 *  No route: the page asks the port (`simulate/cabbage.ts`). */
export interface CabbageRequest {
  ph: number;
  strength_umol_l: number;
}

// ── the cup that empties itself ───────────────────────────────────────────────

/** The engine's `Cup` (`superfluid_film.py`), the page's start: the helium's temperature, the cup's inside
 *  across and its depth, and how high the helium stands in it. No route: the page asks the port
 *  (`simulate/helium.ts`). */
export interface HeliumRequest {
  temp_k: number;
  inside_mm: number;
  depth_mm: number;
  level_mm: number;
}

// ── the tail that flies ahead ─────────────────────────────────────────────────

/** The engine's `Setup` (`comet_tails.py`), the page's start: the comet, the day from its nearest point,
 *  the dust grains' radius, µm, and the solar wind, km/s. No route: the page asks the port
 *  (`simulate/comet.ts`). */
export interface CometRequest {
  comet: "halley" | "erasmus";
  day: number;
  grain_um: number;
  wind_km_s: number;
}

// ── gaps that Jupiter sweeps ────────────────────────────────────────────────

/** The engine's `Setup` (`kirkwood_gaps.py`), the page's start: how long the test bodies' ellipses are and
 *  which way they lie, Jupiter's mass in Jupiters, and the body followed. No route: the page asks the port
 *  (`simulate/kirkwood.ts`). */
export interface KirkwoodRequest {
  start_e: number;
  side: "across" | "same";
  mass: number;
  follow_au: number;
}

// ── why the night is black ──────────────────────────────────────────────────

/** The engine's `Setup` (`olbers_paradox.py`), the page's start: the forest or the sky; trees per hectare,
 *  their trunks, cm, and the forest's depth, m; how the stars are strewn, the years light has been under way,
 *  and the seed. No route: the page asks the port (`simulate/nightdark.ts`). */
export interface NightdarkRequest {
  place: "forest" | "sky";
  trees_ha: number;
  trunk_cm: number;
  depth_m: number;
  stars: "mean" | "near" | "kelvin";
  years: number;
  seed: number;
}

// ── a picture made of echoes ────────────────────────────────────────────────

/** The engine's `Setup` (`ultrasound_image.py`), the page's start: the click's pitch, what is between probe and
 *  skin, and the probe's line. No route: the page asks the port (`simulate/ultrasound.ts`). */
export interface UltrasoundRequest {
  mhz: number;
  contact: "gel" | "air";
  line: number;
}

// ── a day longer than the year ──────────────────────────────────────────────

/** The engine's `Setup` (`spin_orbit.py`), the page's start: whose year and distance, the turns in a year,
 *  how long drawn the orbit is, where one stands and the laps gone since the farthest point. No route: the
 *  page asks the port (`simulate/mercury.ts`). */
export interface MercuryRequest {
  body: "mercury" | "venus";
  turns: number;
  e: number;
  place: "noon" | "east" | "west";
  laps: number;
}

// ── the helper that stays behind ────────────────────────────────────────────

/** The engine's `Setup` (`car_catalyst.py`), the page's start: the temperature, air over what the fuel
 *  needs, the time in the channel and the wall. No route: the page asks the port
 *  (`simulate/catalyst.ts`). */
export interface CatalystRequest {
  temperature_c: number;
  air_ratio: number;
  time_ms: number;
  wall: "coated" | "bare";
}

// ── the rope walker's pole ──────────────────────────────────────────────────

/** The engine's `Setup` (`balance_walk.py`), the page's start: the pole's mass, length and droop, and how
 *  late the reckoned walker answers. No route: the page asks the port (`simulate/ropewalk.ts`). */
export interface RopewalkRequest {
  pole_kg: number;
  pole_m: number;
  droop_m: number;
  delay_s: number;
}

// ── the moon that comes late ────────────────────────────────────────────────

/** The engine's `Setup` (`roemer_light.py`), the page's start: the day after the opposition and the
 *  minutes the timetable allows light for the diameter of the earth's orbit. No route: the page asks
 *  the port (`simulate/romer.ts`). */
export interface RomerRequest {
  day: number;
  minutes: number;
}

// ── the blue glow in the water ──────────────────────────────────────────────

/** The engine's `Setup` (`cherenkov_light.py`), the page's start: the electron's kinetic energy, the
 *  refractive index of what it flies through and the share of the drawn time passed. No route: the page
 *  asks the port (`simulate/cherenkov.ts`). */
export interface CherenkovRequest {
  energy_mev: number;
  index: number;
  passed: number;
}

// ── a balance of balances ────────────────────────────────────────────────────

/** The engine's `Mobile` (`mobile_balance.py`), the page's start: the leaves A to E, where the threads hold rods 1 to
 *  4, how high the bails stand and what a centimetre of rod weighs. No route: the page asks the port
 *  (`simulate/mobile.ts`). */
export interface MobileRequest {
  leaves_g: number[];
  threads_cm: number[];
  bail_cm: number;
  rod_g_per_cm: number;
}

// ── into a twist in mid-air ──────────────────────────────────────────────────

/** The engine's `Diver` (`twisting_somersault.py`), the page's start: the somersaults a second at take-off, how far
 *  the arms turn and in what time, and about how many twists they go back. No route: the page asks the port
 *  (`simulate/twist.ts`). */
export interface TwistRequest {
  rate_per_s: number;
  swing_deg: number;
  swing_s: number;
  back_twists: number;
}

// ── stars twinkle, planets do not ───────────────────────────────────────────

/** The engine's `Setup` (`star_twinkling.py`), the page's start: the disc's width (″), its height over the
 *  horizon (°), the opening (m) and the layer's Fried parameter (m). No route: the page asks the port
 *  (`simulate/twinkle.ts`). */
export interface TwinkleRequest {
  size_arcsec: number;
  altitude_deg: number;
  aperture_m: number;
  fried_m: number;
}

// ── the reaction that runs back ─────────────────────────────────────────────

/** The engine's `Setup` (`equilibrium_shift.py`), the page's start: the share of its volume the gas is
 *  pressed to, how long the piston takes, the glass's temperature, whether it is let go, and the moment.
 *  No route: the page asks the port (`simulate/lechatelier.ts`). */
export interface LechatelierRequest {
  volume: number;
  press_s: number;
  wall_c: number;
  release: boolean;
  seconds: number;
}

// ── the golf ball with dents ────────────────────────────────────────────────

/** The engine's `Shot` (`golf_ball_drag.py`), the page's start: how fast, how steeply and with how much
 *  backspin the ball leaves the club, and the smooth one's lift. No route: the page asks the port
 *  (`simulate/golfball.ts`). */
export interface GolfballRequest {
  speed_m_s: number;
  launch_deg: number;
  spin_rpm: number;
  smooth_lift: "none" | "same";
}

// ── the bang that flies along ───────────────────────────────────────────────

/** The engine's `Flight` (`mach_cone.py`), the page's start: how many times as fast as the sound around it
 *  the aeroplane flies, how high, and in which air. No route: the page asks the port (`simulate/boom.ts`). */
export interface BoomRequest {
  mach: number;
  height_m: number;
  air: "standard" | "even";
}

// ── a gram more or less ─────────────────────────────────────────────────────

/** The engine's `Hand` (`just_noticeable.py`), the page's start: the lighter weight and how much more
 *  the other weighs, g, one lift's spread as a share of the weight, and the spread that is always there,
 *  g. No route: the page asks the port (`simulate/weber.ts`). */
export interface WeberRequest {
  weight_g: number;
  more_g: number;
  spread: number;
  floor_g: number;
}

// ── the same grey twice ──────────────────────────────────────────────────────

/** The engine's `Scene` (`simultaneous_contrast.py`) and the page's start: two grounds or stripes and
 *  their greys, the patches' greys, the surround's weight and spread, a patch's height. No route: the
 *  page asks the port (`simulate/samegrey.ts`). */
export interface SamegreyRequest {
  scene: "grounds" | "stripes";
  dark: number;
  light: number;
  left: number;
  right: number;
  weight: number;
  spread: number;
  height: number;
}

// ── one tone made of many ───────────────────────────────────────────────────

/** The page's start (the engine's `Mix`, `harmonic_timbre.py`): the shape whose partials are mixed,
 *  where they start, the lowest and highest that sound, and the pitch. No route: the page asks the
 *  port (`simulate/timbre.ts`). */
export interface TimbreRequest {
  recipe: "triangle" | "square" | "sawtooth";
  phase: "start" | "crest" | "alternate";
  lowest: number;
  highest: number;
  pitch_hz: number;
}

// ── fast when near, slow when far ──────────────────────────────────────────

/** The engine's `Orbit` (`kepler_areas.py`), the page's start: half the long axis of the path round
 *  the sun, au, its eccentricity, and the pieces of equal time a lap is cut into. No route: the page
 *  asks the port (`simulate/areas.ts`). */
export interface AreasRequest {
  a_au: number;
  e: number;
  parts: number;
}

// ── ten violins, twice as loud ───────────────────────────────────────────────

/** The engine's `Players` (`sound_level.py`) and the page's start: how many violins, how far off, and
 *  whose rule for "twice as loud". No route: the page asks the port (`simulate/decibel.ts`). */
export interface DecibelRequest {
  players: number;
  distance_m: number;
  rule: "warren" | "stevens" | "poulton";
}

// ── does falling sand weigh? ────────────────────────────────────────────────

/** The engine's `Glass` (`hourglass_weight.py`), the page's start: a chamber's radius and height, how much
 *  of the lower one the sand fills in the end, its density as it lies, how long the glass runs. No route:
 *  the page asks the port (`simulate/hourglass.ts`). */
export interface HourglassRequest {
  radius_m: number;
  height_m: number;
  fill: number;
  density: number;
  run_s: number;
}

// ── the star that becomes a top ─────────────────────────────────────────────

/** The engine's `Setup` (`collapsing_star.py`), the page's start: how long one turn of the core takes
 *  before its fall, how far it has shrunk, and the neutron star's age. No route: the page asks the port
 *  (`simulate/pulsar.ts`). */
export interface PulsarRequest {
  core_s: number;
  radius_km: number;
  age_a: number;
}

// ── what a car's own headwind costs ─────────────────────────────────────────

/** The engine's `Car` (`driving_energy.py`), the page's start: the speed, the wind from ahead, the drag
 *  area, the mass with the driver, the power besides. No route: the page asks the port
 *  (`simulate/cruising.ts`). */
export interface CruisingRequest {
  speed_km_h: number;
  wind_km_h: number;
  drag_m2: number;
  mass_kg: number;
  aux_kw: number;
}

// ── heavy goes slowly: the muscle ────────────────────────────────────────────

/** The engine's `Setup` (`muscle_force.py`), the page's start: the weight, g, the weight's way over the
 *  muscle's, and `a/F0`. No route: the page asks the port (`simulate/muscle.ts`). */
export interface MuscleRequest {
  weight_g: number;
  gear: number;
  ratio: number;
}

// ── work laid by: the bow ────────────────────────────────────────────────────

/** The engine's `Setup` (`archery_bow.py`), the page's start: the bow, its greatest force, N, the draw, m,
 *  and the arrow, kg. No route: the page asks the port (`simulate/bow.ts`). */
export interface BowRequest {
  bow: "longbow" | "recurve" | "compound";
  force_n: number;
  draw_m: number;
  arrow_kg: number;
}

// ── light that pushes ───────────────────────────────────────────────────────

/** The engine's `Sail` (`light_pressure.py`), the page's start: the square sail's side, the craft's
 *  mass, its share of a perfect mirror's push and its tilt, above naught driving it on. No route:
 *  the page asks the port (`simulate/lightsail.ts`). */
export interface LightsailRequest {
  edge_m: number;
  mass_kg: number;
  share: number;
  tilt_deg: number;
}

// ── the compass without a magnet ────────────────────────────────────────────

/** The engine's `Setup` (`gyro_compass.py`), the page's start: the latitude, the wheel's spin, the damping,
 *  where the axle is let go, and its stand's travel. No route: the page asks the port
 *  (`simulate/gyrocompass.ts`). */
export interface GyrocompassRequest {
  latitude_deg: number;
  spin_rpm: number;
  damping_per_s: number;
  start_deg: number;
  speed_kmh: number;
  course_deg: number;
}

// ── the beat of the ice ages ─────────────────────────────────────────────────

/** The engine's `Setup` (`milankovitch_cycles.py`), the page's start: thousands of years from 1950, the
 *  latitude, and what changes. No route: the page asks the port (`simulate/iceage.ts`). */
export interface IceageRequest {
  at_ka: number;
  lat_deg: number;
  moves: "all" | "tilt" | "turn" | "shape";
}

// ── the pole star will not stay ──────────────────────────────────────────────

/** The engine's `Setup` (`axial_precession.py`), the page's start: the year, the earth's bulge as a
 *  share of today's, and who pulls at it. No route: the page asks the port (`simulate/precession.ts`). */
export interface PrecessionRequest {
  year: number;
  bulge: number;
  pull: "both" | "sun" | "moon";
}

// ── where the blow does not sting ───────────────────────────────────────────

/** The engine's `Rod` (`percussion_centre.py`): its length and mass, a weight on it, the point where the
 *  hand feels it, the place of the blow. No route: the page asks the port (`simulate/sweetspot.ts`). */
export interface SweetspotRequest {
  length_m: number;
  mass_kg: number;
  weight_kg: number;
  weight_at_m: number;
  grip_m: number;
  hit_m: number;
}

// ── scales for atoms ────────────────────────────────────────────────────────

/** The engine's `Look` (`mass_spectrometer.py`), the page's start: the element that is weighed, the voltage,
 *  the magnet's field and the slit's width. No route: the page asks the port (`simulate/massspec.ts`). */
export interface MassspecRequest {
  element: "neon" | "chlorine" | "krypton" | "sodium";
  volts: number;
  tesla: number;
  slit_mm: number;
}

// ── why the sun does not go out ─────────────────────────────────────────────

/** The engine's `Core` (`solar_fusion.py`), the page's start: the temperature of the Sun's centre in
 *  millions of kelvins, its density and hydrogen's share of the mass. No route: the page asks the
 *  port (`simulate/fusion.ts`). */
export interface FusionRequest {
  temp_mk: number;
  density_g_cm3: number;
  hydrogen: number;
}

// ── the battery as a rocking chair ──────────────────────────────────────────

/** The engine's `Phone` (`lithium_cell.py`): charged or used, the current, the cell's resistance and its
 *  level at the start. No route: the page asks the port (`simulate/lithium.ts`). */
export interface LithiumRequest {
  mode: "charge" | "use";
  current_a: number;
  resistance_ohm: number;
  start: number;
}

// ── two flashes, one place ──────────────────────────────────────────────────

/** The engine's `Setup` (`positron_tomography.py`), the page's start: which sources, the seed that hides
 *  them, the pairs seen so far, the way to a picture, and how good the clock is. No route: the page asks
 *  the port (`simulate/positron.ts`). */
export interface PositronRequest {
  scene: "spot" | "three" | "ring";
  seed: number;
  pairs: number;
  way: "lines" | "sharp" | "timed";
  clock_ps: number;
}

/** Too close to Saturn: the distance in planet's radii, the density in kg/m³. */
export interface RocheRequest {
  planet: "saturn" | "jupiter" | "earth";
  body: "loose" | "firm";
  distance: number;
  density: number;
  radius_km: number;
}

// ── three letters, one building block ───────────────────────────────────────

/** The engine's `Setup` (`genetic_code.py`), the page's start: the strand, the letter looked at, counted
 *  from 1, and the rounds of random codes. No route: the page asks the port (`simulate/codon.ts`). */
export interface CodonRequest {
  strand: string;
  place: number;
  rounds: number;
}

// ── two coils and no wire between ───────────────────────────────────────────

/** The engine's `Setup` (`coupled_coils.py`), the page's start: both coils' turns, the width of the iron's
 *  two gaps and the lamp's resistance. No route: the page asks the port (`simulate/transformer.ts`). */
export interface TransformerRequest {
  n1: number;
  n2: number;
  gap_mm: number;
  load_ohm: number;
}

/** The engine's `Setup` (`gradient_descent.py`), the page's start: the land walked down, the step size, the
 *  momentum, the valley's stretch and where the walk begins. No route: the page asks the port
 *  (`simulate/descent.ts`). */
export interface DescentRequest {
  land: "valley" | "hills" | "line";
  step: number;
  momentum: number;
  stretch: number;
  x: number;
  y: number;
}

// ── the tuning fork in the watch ────────────────────────────────────────────

/** The engine's `Watch` (`quartz_watch.py`), the page's start: a tine's length and thickness, the
 *  temperature and how often the beat is halved. No route: the page asks the port (`simulate/quartz.ts`). */
export interface QuartzRequest {
  length_m: number;
  thickness_m: number;
  temperature_c: number;
  stages: number;
}

// ── red light through the finger ────────────────────────────────────────────

/** The engine's `Finger` (`pulse_oximetry.py`), the page's start: the arteries' saturation, the
 *  beat's layer of blood, the share of the red light that gets through and the veins' share of the
 *  beat. No route: the page asks the port (`simulate/oximeter.ts`). */
export interface OximeterRequest {
  saturation: number;
  layer_mm: number;
  red_through: number;
  veins: number;
}

// ── six arms from one grain of ice ───────────────────────────────────────────

/** The engine's `Air` (`snow_crystal.py`), the page's start: the water in every cell of the air, what each
 *  cell at the ice is given a step, how uneven the air is, and its draw. No route: the page asks the port
 *  (`simulate/snowflake.ts`). */
export interface SnowflakeRequest {
  vapour: number;
  added: number;
  uneven_pct: number;
  seed: number;
}

// ── uphill first, then down ─────────────────────────────────────────────────

/** The engine's `Hose` (`siphon_flow.py`), the page's start: the crest above and the outlet below the full
 *  tank's surface, and the height above the sea. No route: the page asks the port (`simulate/siphon.ts`). */
export interface SiphonRequest {
  crest_m: number;
  fall_m: number;
  altitude_m: number;
}

// ── nothing keeps warm ──────────────────────────────────────────────────────

/** The engine's `Flask` (`vacuum_flask.py`), the page's start: the drink and the room, °C, the air left
 *  between the walls, Pa, silver on them or not, and what neck and stopper let through, W/K. No route: the
 *  page asks the port (`simulate/thermos.ts`). */
export interface ThermosRequest {
  drink_c: number;
  room_c: number;
  pressure_pa: number;
  silvered: boolean;
  neck_w_k: number;
}

// ── after the best comes the middling ───────────────────────────────────────

/** The engine's `Crowd` (`regression_mean.py`), the page's start: how many take the two tests, the share
 *  picked at either end, the skill's share of the scores, what praise and blame add in points, whether only
 *  half of the picked are spoken to, and the draw. No route: the page asks the port
 *  (`simulate/regression.ts`). */
export interface RegressionRequest {
  people: number;
  share: number;
  skill: number;
  praise: number;
  blame: number;
  lot: boolean;
  seed: number;
}

// ── the bus to Mars ──────────────────────────────────────────────────────────

/** The engine's `Launch` (`mars_transfer.py`), the page's start: the day of the launch, counted from
 *  the day Mars is closest, and the push. No route: the page asks the port (`simulate/mars.ts`). */
export interface MarsRequest {
  day: number;
  push_km_s: number;
}

// ── a crumb that lights up the sky ───────────────────────────────────────────

/** The engine's `Meteoroid` (`meteor_entry.py`), the page's start: what the body is made of, its diameter,
 *  its speed as it meets the air and how steeply it comes in. No route: the page asks the port
 *  (`simulate/meteor.ts`). */
export interface MeteorRequest {
  kind: "stone" | "carbon" | "comet";
  diameter_mm: number;
  speed_km_s: number;
  angle_deg: number;
}

// ── the star that tells how far it is ───────────────────────────────────────

/** The engine's `Setup` (`standard_candle.py`), the page's start: the star's period and the one the reader has,
 *  days; its mean magnitude as seen, how far that swings and the dust's part; the kind it is taken for; the
 *  drawing's day. No route: the page asks the port (`simulate/cepheid.ts`). */
export interface CepheidRequest {
  period_d: number;
  read_d: number;
  seen_mag: number;
  range_mag: number;
  dust_mag: number;
  kind: "first" | "second";
  day: number;
}

// ── the five Lagrange points ─────────────────────────────────────────────────

/** The engine's `Setup` (`lagrange_points.py`), the page's start: the two bodies, how many times heavier
 *  the larger is, the point, and how far beside it the probe starts, in hundredths of the point's
 *  distance from the smaller body. No route: the page asks the port (`simulate/lagrange.ts`). */
export interface LagrangeRequest {
  pair: "earth" | "jupiter" | "moon";
  ratio: number;
  point: "L1" | "L2" | "L3" | "L4" | "L5";
  offset_pct: number;
}

/** The engine's `Setup` (`free_fall_cabins.py`), the page's start: the cabin, the lift's acceleration
 *  downwards, the aeroplane's climb and the second of its flight, the rail's height and the speed on
 *  it. No route: the page asks the port (`simulate/weightless.ts`). */
export interface WeightlessRequest {
  cabin: "lift" | "plane" | "station";
  accel_m_s2: number;
  climb_m_s: number;
  second: number;
  height_km: number;
  speed_km_s: number;
}

/** The engine's `Setup` (`rope_pull.py`), the page's start: the two masses, the rope between the two and
 *  the pull in it, who hauls it in, and what each stands on. No route: the page asks the port
 *  (`simulate/tugofwar.ts`). */
export interface TugofwarRequest {
  left_kg: number;
  right_kg: number;
  gap_m: number;
  pull_n: number;
  hauler: "left" | "both" | "right";
  floor_left: "smooth" | "skates" | "shoes_ice" | "wood";
  floor_right: "smooth" | "skates" | "shoes_ice" | "wood";
}

/** The engine's `Setup` (`oil_drop.py`), the page's start: the first drop's radius, µm, the elementary
 *  charges on it, the voltage, and the year whose viscosity of the air the reader reckons with. No
 *  route: the page asks the port (`simulate/millikan.ts`). */
export interface MillikanRequest {
  radius_um: number;
  units: number;
  volts: number;
  air: "1936" | "1913";
}

/** The page's start (the engine's `Setup`, `gravitational_chirp.py`): the masses as the wave shows them
 *  here, in suns, the distance in millions of light-years, the wave's tone now. No route: the page
 *  asks the port (`simulate/chirp.ts`). */
export interface ChirpRequest {
  mass_1_sun: number;
  mass_2_sun: number;
  distance_mly: number;
  hz: number;
}

/** The page's start (the engine's `Setup`, `major_axis.py`): the body's length over its width, its turns a
 *  second, its first tilt, degrees, the minutes a small tilt doubles in, and the minutes run. No route: the
 *  page asks the port (`simulate/explorer.ts`). */
export interface ExplorerRequest {
  slender: number;
  spin_hz: number;
  tilt_deg: number;
  doubles_min: number;
  minutes: number;
}
/** The page's start (`radial_velocity.py`): one of the engine's planets, and the error of one
 *  reading of its star's speed, m/s. No route: the page asks the port (`simulate/wobble.ts`). */
export interface WobbleRequest {
  world: "pegasi" | "hd80606" | "jupiter" | "earth";
  error_m_s: number;
}

// ── the rain that comes from ahead ──────────────────────────────────────────

/** The page's start (`stellar_aberration.py`): the star, the day of the year, the earth's speed, km/s, and
 *  the walker's and the rain's, m/s. No route: the page asks the port (`simulate/aberration.ts`). */
export interface AberrationRequest {
  star: "eltanin" | "camel" | "polaris" | "regulus";
  day: number;
  speed_km_s: number;
  walk_m_s: number;
  rain_m_s: number;
}

// ── the channel that carries the whale's song ───────────────────────────────

/** The engine's `Setup` (`sofar_channel.py`), the page's start: the water's warmth at the surface, °C, the
 *  source's depth, m, the angle of the ray followed, degrees, downwards positive, and the listener's distance,
 *  km. No route: the page asks the port (`simulate/whalesong.ts`). */
export interface WhalesongRequest {
  surface_c: number;
  source_m: number;
  launch_deg: number;
  range_km: number;
}

// ── the flame behind the net ────────────────────────────────────────────────

/** The engine's `Setup` (`flame_speed.py`), the page's start: methane in the air, percent by volume, the
 *  width of the net's holes and how long the gas has burnt. No route: the page asks the port
 *  (`simulate/fireflame.ts`). */
export interface FireflameRequest {
  methane_pct: number;
  hole_mm: number;
  passed_s: number;
}

// ── the shirt that shines brighter than white ──────────────────────────────

/** The page's start (`fluorescent_light.py`): the thing looked at and the lamp's one wavelength, nm. No
 *  route: the page asks the port (`simulate/fluorescence.ts`). */
export interface FluorescenceRequest {
  thing: "shirt" | "tonic" | "yellow" | "pink";
  lamp_nm: number;
}

// ── a pinch of salt turns the flame yellow ─────────────────────────────────

/** The page's start (`flame_colours.py`): the metal, sodium's part of the brightness, the panes of blue
 *  glass, and the flame's temperature, K. No route: the page asks the port (`simulate/flamecolour.ts`). */
export interface FlamecolourRequest {
  metal: "lithium" | "sodium" | "potassium" | "calcium" | "strontium" | "barium" | "copper" | "copper_chloride";
  sodium: number;
  panes: number;
  kelvin: number;
}

// ── why the octave melts together ──────────────────────────────────────────

/** The page's start (`consonance_beats.py`): the kind of tone, the interval in cents, and the lower note, Hz.
 *  No route: the page asks the port (`simulate/consonance.ts`). */
export interface ConsonanceRequest {
  tone: "pure" | "harmonic" | "stretched" | "bar";
  cents: number;
  lower_hz: number;
}

// ── the jet that bends ─────────────────────────────────────────────────────

/** The page's start (`jet_deflection.py`): the liquid, the comb's charge, nC, and its distance, cm. No route:
 *  the page asks the port (`simulate/polarwater.ts`). */
export interface PolarwaterRequest {
  liquid: "tap" | "pure" | "kerosene";
  charge_nc: number;
  distance_cm: number;
}

// ── the wave from ahead that tips sideways ──────────────────────────────────

/** The engine's `Voyage` (`roll_resonance.py`), the page's start: the ship's speed, the waves' angle off the
 *  bow, their period and height, the ship's roll period and its damping as a share of the critical one.
 *  No route: the page asks the port (`simulate/rolling.ts`). */
export interface RollingRequest {
  speed_kn: number;
  heading_deg: number;
  wave_s: number;
  wave_m: number;
  roll_s: number;
  damping: number;
}

// ── the radio's knob ────────────────────────────────────────────────────────

/** The engine's `Setup` (`tuned_circuit.py`), the page's start: the circuit's own frequency, kHz, and its
 *  quality. No route: the page asks the port (`simulate/radio.ts`). */
export interface RadioRequest {
  dial_khz: number;
  quality: number;
}

// ── the tone that carries a drop ───────────────────────────────────────────

/** The page's start (`sound_drop.py`): the liquid, the drop across when round, m, and the level, dB.
 *  No route: the page asks the port (`simulate/soundlift.ts`). */
export interface SoundliftRequest {
  liquid: "water" | "ethanol" | "mercury";
  diameter_m: number;
  level_db: number;
}

/** The page's start (the engine's `Setup`, `walking_bridge.py`): the people on the span, its damping as a
 *  share of critical, and how far the walkers' rhythms spread, Hz. No route: the page asks the port
 *  (`simulate/footbridge.ts`). */
export interface FootbridgeRequest {
  people: number;
  damping: number;
  spread_hz: number;
}

// ── the reel that follows its thread ───────────────────────────────────────

/** The page's start (the engine's `Setup`, `quicksand_buoyancy.py`): the grains' share of the volume and their
 *  density, the water's push from below, who stands there, how dense and with what load. No route: the page
 *  asks the port (`simulate/quicksand.ts`). */
export interface QuicksandRequest {
  solids: number;
  grain_kg_m3: number;
  gradient: number;
  who: "man" | "woman";
  body_kg_m3: number;
  load_kg: number;
}

/** The page's start (the engine's `Setup`, `pulled_reel.py`): the thread's angle over the floor, degrees, the
 *  hub's radius, m, the pull, N, and the friction coefficient. No route: the page asks the port
 *  (`simulate/yoyo.ts`). */
export interface YoyoRequest {
  angle_deg: number;
  hub_m: number;
  pull_n: number;
  grip: number;
}

// ── the wall that feels only the depth ─────────────────────────────────────

/** The page's start (`dam_pressure.py`): the wall and its lake, m, the share of the water's pressure left under the
 *  wall, and the friction on the rock. No route: the page asks the port (`simulate/dam.ts`). */
export interface DamRequest {
  height_m: number;
  depth_m: number;
  base_m: number;
  crest_m: number;
  uplift: number;
  friction: number;
  lake_m: number;
}

/** The page's start (the engine's `Setup`, `dead_blow.py`): the shot's share of the head, its free way, m, the
 *  share of the speed a blow gives back, and the face. No route: the page asks the port (`simulate/hammer.ts`). */
export interface HammerRequest {
  share: number;
  gap_m: number;
  restitution: number;
  face: "steel" | "plastic" | "rubber";
}

// ── caraway and mint, mirrored ──────────────────────────────────────────────

/** The engine's `Setup` (`mirror_molecules.py`) and the page's start: the molecule on the left, its
 *  mirror image or a copy on the right, and how the right one is turned, °. No route: the page asks
 *  the port (`simulate/mirrormolecule.ts`). */
export interface MirrormoleculeRequest {
  molecule: "carvone" | "alanine" | "glycine";
  right: "mirror" | "copy";
  turn_deg: number;
  tilt_deg: number;
  roll_deg: number;
}

// ── the thermometer that chirps ────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `cricket_thermometer.py`): the temperature, °C, which cricket sings, and
 *  by which recipe its chirps are read. No route: the page asks the port (`simulate/cricket.ts`). */
export interface CricketRequest {
  temp_c: number;
  singer: "east" | "west" | "riley";
  recipe: "celsius" | "walker" | "west" | "dolbear";
}

// ── where the vessel forks ─────────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `vessel_branching.py`): the trunk's flow, mL/min, the share of it into
 *  the upper branch, and the three widths, mm. No route: the page asks the port (`simulate/vessels.ts`). */
export interface VesselsRequest {
  flow_ml_min: number;
  share: number;
  trunk_mm: number;
  upper_mm: number;
  lower_mm: number;
}

/** The engine's `Setup` (`cement_setting.py`) and the page's start: water to cement by mass, the wall's thickness, m,
 *  the air, °C, the cube's days in water. No route: the page asks the port (`simulate/concrete.ts`). */
export interface ConcreteRequest {
  water: number;
  thick_m: number;
  air_c: number;
  wet_d: number;
}

// ── why a cloud becomes a disc ───────────────────────────────────────────────

/** The engine's `Setup` (`star_birth_disc.py`), the page's start: how many clumps of a hundred go round one way, what
 *  a bump gives back of the closing speed, and which cloud. No route: the page asks the port (`simulate/disc.ts`). */
export interface DiscRequest {
  share_pct: number;
  bounce: number;
  seed: number;
}

// ── why carrots are orange ─────────────────────────────────────────────────

/** The chain's start, the engine's `Setup` (`dye_colour.py`): the double bonds in a row, those of them in end rings,
 *  and the dye, as many centimetres of raw carrot hold it. No route: the page asks the port (`simulate/dyecolour.ts`). */
export interface DyecolourRequest {
  bonds: number;
  rings: number;
  amount: number;
}
// ── how snow keeps one warm ─────────────────────────────────────────────────

/** The engine's `Setup` (`igloo_warmth.py`), the page's start: the air outside, °C, the people, the lamp, W, the wall
 *  when built, cm, its density, kg/m³, and the floor across, m. No route: the page asks the port
 *  (`simulate/igloo.ts`). */
export interface IglooRequest {
  outside_c: number;
  people: number;
  lamp_w: number;
  wall_cm: number;
  density: number;
  floor_m: number;
}

// ── what a lightning rod protects ───────────────────────────────────────────

/** The engine's `Setup` (`lightning_protection.py`), the page's start: the ball's radius, the rods, how high they and
 *  the house are, and where the leader comes down, m. No route: the page asks the port (`simulate/lightningrod.ts`). */
export interface LightningrodRequest {
  radius_m: number;
  rods: number;
  rod_m: number;
  house_m: number;
  leader_m: number;
}

// ── power from hydrogen without a fire ─────────────────────────────────────

/** The page's start (the engine's `Setup`, `rfid_card.py`): how far the card is, cm, its tilt, °, the reader's loop, its
 *  radius in cm, its ampere-turns, whether the card has its capacitor, and what that tunes it to, MHz. No route: the page
 *  asks the port (`simulate/rfid.ts`). */
export interface RfidRequest {
  distance_cm: number;
  tilt_deg: number;
  loop_cm: number;
  amp_turns: number;
  circuit: "tuned" | "bare";
  tuned_mhz: number;
}

/** The page's start (the engine's `Setup`, `induction_cooker.py`): the metal of the pan's bottom, its thickness, mm, how far
 *  it is above the coil, mm, the coil's frequency, kHz, and the power asked for, W. No route: the page asks the port
 *  (`simulate/inductionhob.ts`). */
export interface InductionhobRequest {
  metal: "steel" | "magnetic" | "stainless" | "aluminium" | "copper";
  thickness_mm: number;
  gap_mm: number;
  khz: number;
  asked_w: number;
}

/** The engine's `Island` (`island_biogeography.py`) and the page's start: its area, km², its distance from the mainland,
 *  km, and the seed of the first story. No route: the page asks the port (`simulate/islands.ts`). */
export interface IslandsRequest {
  area_km2: number;
  distance_km: number;
  seed: number;
}

// ── the note the bell does not have ─────────────────────────────────────────

/** The engine's `Setup` (`bell_partials.py`) and the page's start: the bell, how many semitones higher it sounds,
 *  whether only the three partials that make its strike note do, and the time since the stroke, s. No route: the
 *  page asks the port (`simulate/churchbell.ts`). */
export interface ChurchbellRequest {
  bell: "ipswich" | "berlin" | "freiburg";
  shift: number;
  only_three: boolean;
  time_s: number;
}

/** The engine's `Machine` (`xerography.py`) and the page's start: the drum's voltage in the dark, the light under white
 *  paper, mJ/m², the bias, V, and the layer's thickness, µm. No route: the page asks the port (`simulate/copier.ts`). */
export interface CopierRequest {
  charge_v: number;
  light_mj: number;
  bias_v: number;
  layer_um: number;
}

/** The voice in helium's start, the engine's `Setup` (`voice_helium.py`): the gas in the breath and its share, %, the
 *  vowel, and how often the vocal folds beat, Hz. No route: the page asks the port (`simulate/heliumvoice.ts`). */
export interface HeliumvoiceRequest {
  gas: "helium" | "sf6";
  share_pct: number;
  vowel: "a" | "e" | "i" | "o" | "u";
  pitch_hz: number;
}

/** The floating train's start, the engine's `Setup` (`inductrack_levitation.py`): the car's mass, t, the time in which a
 *  coil's current falls to 37 %, ms, and a wave of the magnets, m. No route: the page asks the port
 *  (`simulate/maglev.ts`). */
export interface MaglevRequest {
  mass_t: number;
  decay_ms: number;
  wave_m: number;
}

/** The washing machine's start, the engine's `Setup` (`spin_dryer.py`): how the tub sits, the spin speed, turns a
 *  minute, the wash on one side, kg, the springs, kN/m, the damping, the feet's friction and the tub's mass, kg. No
 *  route: the page asks the port (`simulate/spindryer.ts`). */
export interface SpindryerRequest {
  mount: "bolted" | "springs";
  rpm: number;
  unbalance_kg: number;
  stiffness_kn_m: number;
  damping: number;
  friction: number;
  tub_kg: number;
}

/** The page's start (the engine's `Setup`, `fuel_cell.py`): the current, A, how many times the measured cell's
 *  catalyst, the skin's resistance, mΩ, the supply's most current, A, and the cells in a row. No route: the page
 *  asks the port (`simulate/fuelcell.ts`). */
export interface FuelcellRequest {
  current_a: number;
  catalyst: number;
  skin_mohm: number;
  supply_a: number;
  cells: number;
}

/** The hanging rope's start, the engine's `Setup` (`hanging_cable.py`): the towers' distance, m, the sag as a share of
 *  it, the road's share of the weight, and what a metre of both weighs, kN. No route: the page asks the port
 *  (`simulate/suspension.ts`). */
export interface SuspensionRequest {
  span_m: number;
  sag: number;
  road: number;
  load_kn_m: number;
}

/** The flour's start, the engine's `Setup` (`dust_surface.py`): the width of a grain, mm, and the flour, kg. No route:
 *  the page asks the port (`simulate/surface.ts`). */
export interface SurfaceRequest {
  grain_mm: number;
  mass_kg: number;
}

/** The start of the three counts, the engine's `Setup` (`voting_paradox.py`): how many ballots of each of the six
 *  orders of three destinations, and how many voters an election by lot has. No route: the page asks the port
 *  (`simulate/vote.ts`). */
export interface VoteRequest {
  votes: number[];
  voters: number;
}

/** The page "Equal by eye"'s start, the engine's `Setup` (`size_illusions.py`): a wing's length and the window's width
 *  in lengths of the line, the wings' angle, degrees, the weight of one end's shift, how much a setting scatters, a
 *  share, and how many are averaged. No route: the page asks the port (`simulate/misjudge.ts`). */
export interface MisjudgeRequest {
  wing: number;
  angle_deg: number;
  sigma: number;
  weight: number;
  scatter: number;
  tries: number;
}

/** The start of the beat in the head, the engine's `Tapper` (`beat_keeping.py`): the beat, ms, the scatter of the
 *  timekeeper, per cent, and of the hand, ms, the share taken back at each click, and the tempo's error, per cent. No
 *  route: the page asks the port (`simulate/tapping.ts`). */
export interface TappingRequest {
  beat_ms: number;
  clock_pct: number;
  hand_ms: number;
  catch: number;
  tempo_pct: number;
}

/** The two points' start, the engine's `Touch` (`touch_two_point.py`): the place on the body, the gap between the
 *  points, mm, and how the grid of fibres lies under them, in spacings. No route: the page asks the port
 *  (`simulate/twopoint.ts`). */
export interface TwopointRequest {
  place:
    | "fingertip"
    | "palm"
    | "forehead"
    | "sole"
    | "hand_back"
    | "foot_back"
    | "forearm"
    | "lower_back"
    | "thigh"
    | "shoulder"
    | "calf";
  gap_mm: number;
  shift: number;
}

/** The start of the page on sharp seeing, the engine's `Setup` (`peripheral_vision.py`): equal letters or growing ones,
 *  whether their neighbours count, the distance, cm, the letters' height and spacing, mm, how many times its threshold
 *  a grown one is high, and where the eyes rest, mm. No route: the page asks the port (`simulate/fovea.ts`). */
export interface FoveaRequest {
  page: "even" | "grown";
  limit: "size" | "both";
  distance_cm: number;
  letter_mm: number;
  spacing_mm: number;
  times: number;
  gaze_x_mm: number;
  gaze_y_mm: number;
}

/** The missing window's start, the engine's `Search` (`change_blindness.py`): the street's windows, how many of
 *  them the searcher holds across a blink, and how long a picture stands, ms. No route: the page asks the port
 *  (`simulate/changeblind.ts`). */
export interface ChangeblindRequest {
  things: number;
  held: number;
  shown_ms: number;
}

/** The engine's `Setup` (`hybrid_image.py`) and the page's start: the pair of drawings, the distance, m, the picture's
 *  width, cm, the two cut-offs in waves across it, and which layers are shown. No route: the page asks the port
 *  (`simulate/hybrid.ts`). */
export interface HybridRequest {
  pair: "fish_cat" | "scowl_laugh";
  distance_m: number;
  width_cm: number;
  low_cut: number;
  high_cut: number;
  show: "both" | "far" | "near";
}

/** The engine's `Scale` (`wheatstone_strain.py`) and the page's start: who stands on it, kg, how many of the four
 *  resistances are gauges, the bar's thickness, mm, the bridge's temperature, °C, and the share R₂ is trimmed by. No
 *  route: the page asks the port (`simulate/straingauge.ts`). */
export interface StraingaugeRequest {
  mass_kg: number;
  gauges: 1 | 2 | 4;
  thick_mm: number;
  temp_c: number;
  trim: number;
}

/** The engine's `Setup` (`neutrino_detector.py`) and the page's start: the water that counts, t, the least energy of a struck
 *  electron that is seen, MeV, whether the neutrinos change their kind, and the first run's seed. No route: the page asks
 *  the port (`simulate/neutrino.ts`). */
export interface NeutrinoRequest {
  water_t: number;
  least_mev: number;
  change: "measured" | "none";
  seed: number;
}

/** The page's start (`relaxation_ticker.py`): the flasher's battery, V, its two resistors, kΩ, its store, µF, the
 *  thresholds, V, the pulses a minute, then van der Pol's mu and where his swing starts. No route: the page asks the
 *  port (`simulate/ticking.ts`). */
export interface TickingRequest {
  supply_v: number;
  fill_kohm: number;
  store_uf: number;
  upper_v: number;
  lower_v: number;
  drain_kohm: number;
  pulses_per_min: number;
  mu: number;
  start_x: number;
}

/** The engine's `Setup` (`quake_isolation.py`) and the page's start: the quake's number, its strength in g, the beats of
 *  the ground, the house and the bearings, s, and the bearings' damping. No route: the page asks the port
 *  (`simulate/baseisolation.ts`). */
export interface BaseisolationRequest {
  seed: number;
  strength_g: number;
  ground_s: number;
  house_s: number;
  bearing_s: number;
  bearing_damping: number;
}

/** The engine's `Setup` (`grover_search.py`) and the page's start: the qubits, how many boxes are full, the first full
 *  one's number, the rounds already done, and the first measurement's seed. No route: the page asks the port
 *  (`simulate/grover.ts`). */
export interface GroverRequest {
  qubits: number;
  hits: number;
  box: number;
  rounds: number;
  seed: number;
}

/** The engine's `Tower` (`tower_shape.py`) and the page's start: one's own tower or the real one, the own one's widths, m,
 *  its curve and whether the missing part above the top is reckoned in, the wind, and the cut above the foot, m. No
 *  route: the page asks the port (`simulate/towershape.ts`). */
export interface TowershapeRequest {
  shape: "own" | "eiffel";
  top_m: number;
  base_m: number;
  bow: number;
  tip: boolean;
  wind: "even" | "growing";
  level_m: number;
}

/** The engine's `Setup` (`mach_zehnder.py`) and the page's start: what the first mirror lets through, %, how much later way
 *  2 is, °, the way something stands in, and the first run's seed. No route: the page asks the port
 *  (`simulate/twoways.ts`). */
export interface TwowaysRequest {
  through_pct: number;
  phase_deg: number;
  blocked: "none" | "one" | "two";
  seed: number;
}

/** The engine's `Throw` (`spinning_football.py`) and the page's start: the ball's speed, m/s, the launch, °, the spin, turns
 *  a minute, the nose above the path, °, and whether there is air. No route: the page asks the port
 *  (`simulate/spiralpass.ts`). */
export interface SpiralpassRequest {
  speed_m_s: number;
  launch_deg: number;
  spin_rpm: number;
  tilt_deg: number;
  air: boolean;
}

/** The engine's `Watch` (`sun_rotation.py`) and the page's start: the second spot's latitude, degrees, the day since both
 *  stood in the middle, and from where the sun is seen. No route: the page asks the port (`simulate/sunspots.ts`). */
export interface SunspotsRequest {
  latitude_deg: number;
  day: number;
  seen_from: "earth" | "stars";
}

/** The engine's `Jump` (`parachute_jump.py`) and the page's start: the height of the start, m, the jumper with his gear, kg,
 *  the area in the wind, m², where the canopy opens, m, how long it takes, s, and its diameter, m. No route: the page asks
 *  the port (`simulate/parachute.ts`). */
export interface ParachuteRequest {
  height_m: number;
  mass_kg: number;
  area_m2: number;
  opening_m: number;
  inflate_s: number;
  canopy_m: number;
}

/** The engine's `Setup` (`public_key.py`) and the page's start: the two secret primes, the number locked up, the digits
 *  of the burglar's lock and of the long one. No route: the page asks the port (`simulate/padlock.ts`). */
export interface PadlockRequest {
  p: number;
  q: number;
  m: number;
  digits: number;
  length: number;
}

/** The engine's `Bowing` (`bowed_string.py`) and the page's start: the bow's speed, m/s, its distance from the bridge as
 *  a share of the string, and the force it is pressed with, N. No route: the page asks the port
 *  (`simulate/bowedstring.ts`). */
export interface BowedstringRequest {
  speed_m_s: number;
  place: number;
  force_n: number;
}

/** The engine's `Setup` (`loudspeaker_coil.py`) and the page's start: the amplifier's voltage, V, the tone, Hz, whether
 *  the driver sits in a box or a wall, the box's volume, L, and the magnet against the driver's own. No route: the page
 *  asks the port (`simulate/loudspeaker.ts`). */
export interface LoudspeakerRequest {
  volts: number;
  tone_hz: number;
  mount: "box" | "wall";
  box_l: number;
  magnet: number;
}

/** The engine's `Setup` (`fourier_epicycles.py`) and the page's start: one of its lines, and how many of its circles are
 *  used, the largest first. No route: the page asks the port (`simulate/epicycles.ts`). */
export interface EpicyclesRequest {
  shape: "square" | "star" | "heart" | "eight";
  circles: number;
}

/** The engine's `Nudge` (`asteroid_deflection.py`) and the page's start: how many whole years ahead the probe hits, its
 *  mass, kg, the asteroid's width, m, and how many times the probe's momentum the push is. No route: the page asks the
 *  port (`simulate/asteroid.ts`). */
export interface AsteroidRequest {
  years: number;
  probe_kg: number;
  size_m: number;
  beta: number;
}

/** The engine's `Setup` (`catching_egg.py`) and the page's start: what stops the egg, its speed, m/s, the catcher's way,
 *  m, the egg's mass, g, and the force that breaks it, N. No route: the page asks the port (`simulate/eggcatch.ts`). */
export interface EggcatchRequest {
  catcher: "wall" | "sheet" | "hands";
  speed_ms: number;
  give_m: number;
  mass_g: number;
  break_n: number;
}

/** The engine's `Setup` (`hand_spinner.py`) and the page's start: each weight, g, its distance from the axle, mm, the
 *  flick, turns a minute, the air, kPa, the bearing's braking against the measured one, and the time in which the hand
 *  turns over, s. No route: the page asks the port (`simulate/spinner.ts`). */
export interface SpinnerRequest {
  weight_g: number;
  distance_mm: number;
  start_rpm: number;
  air_kpa: number;
  bearing: number;
  turn_s: number;
}

/** The engine's `Counter` (`geiger_statistics.py`) and the page's start: particles a second at the counter, its dead
 *  time, ms, and the first minute's seed. No route: the page asks the port (`simulate/geiger.ts`). */
export interface GeigerRequest {
  rate_s: number;
  dead_ms: number;
  seed: number;
}

/** The engine's `Tube` (`graham_ring.py`) and the page's start: the pressure of the ammonia and of the hydrogen
 *  chloride at their ends, hPa, and the tube's length, cm. No route: the page asks the port (`simulate/whitering.ts`). */
export interface WhiteringRequest {
  nh3_hpa: number;
  hcl_hpa: number;
  length_cm: number;
}

/** The engine's `Setup` (`colour_metamers.py`) and the page's start: the thing or the single wavelength, nm, to match, the
 *  eye and its cones, and the levels of the screen's three lamps. No route: the page asks the port
 *  (`simulate/metamer.ts`). */
export interface MetamerRequest {
  target: "yellow" | "orange" | "blue" | "white" | "pure";
  nm: number;
  eye: "all" | "no_l" | "no_m" | "no_s";
  red: number;
  green: number;
  blue: number;
}

// ── feeling out atoms ───────────────────────────────────────────────────────

/** The engine's `Setup` (`scanning_tunnel.py`), the page's start: what is kept steady, the set current, the wall,
 *  the control's share and the needle's place. No route: the page asks the port (`simulate/stm.ts`). */
export interface StmRequest {
  mode: "current" | "height";
  set_na: number;
  wall_ev: number;
  gain: number;
  line: number;
  column: number;
}

// ── the wind makes the day longer ───────────────────────────────────────────

/** The engine's `Setup` (`earth_spin.py`) and the page's start: the day of the year and the strength of all winds
 *  against an ordinary year's. No route: the page asks the port (`simulate/daylength.ts`). */
export interface DaylengthRequest {
  day: number;
  strength: number;
}

// ── what the little rotor at the back is for ───────────────────────────────

/** The page's start (the engine's `Setup`, `helicopter_tail.py`): what holds the cabin, whether the engine runs, the
 *  mass, kg, the tail rotor's lever arm, m, and its push, N. No route: the page asks the port
 *  (`simulate/helicopter.ts`). */
export interface HelicopterRequest {
  layout: "tail" | "stopped" | "pair";
  drive: "engine" | "none";
  mass_kg: number;
  arm_m: number;
  push_n: number;
}

// ── seeing without light ─────────────────────────────────────────────────────

/** The page's start (the engine's `Look`, `electron_wave_microscope.py`): the thing looked at, the light's colour, nm,
 *  the electrons' voltage, kV, how far their lens is open, mrad, and which lens. No route: the page asks the port
 *  (`simulate/electronmicroscope.ts`). */
export interface ElectronmicroscopeRequest {
  specimen: "hair" | "blood" | "bacterium" | "flu" | "mosaic" | "dna" | "atoms";
  light_nm: number;
  kilovolts: number;
  opening_mrad: number;
  lens: "round" | "corrected";
}

// ── a motorbike steered into a bend ─────────────────────────────────────────

/** The page's start (the engine's `Setup`, `motorbike_lean.py`): the machine, its speed, m/s, and the push on its
 *  bars, N·m. No route: the page asks the port (`simulate/countersteer.ts`). */
export interface CountersteerRequest {
  machine: "motorbike" | "bicycle";
  speed_m_s: number;
  push_n_m: number;
}

// ── light from a crystal ───────────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `led_light.py`): the supply's voltage, V, the diode looked at, the fifth
 *  one's band gap, eV, the current that counts as lit, mA, and whose voltages the line is laid through. No route:
 *  the page asks the port (`simulate/led.ts`). */
export interface LedRequest {
  supply_v: number;
  diode: "infrared" | "red" | "green" | "blue" | "own";
  own_gap_ev: number;
  glow_ma: number;
  readings: "model" | "diode" | "circuit";
}

// ── why bulbs die as they are switched on ──────────────────────────────────

/** The page's start (the engine's `Setup`, `filament_inrush.py`): the lamp, W, the share of its diameter the thin
 *  place has lost, how long the voltage takes to rise, s, and how hot the wire is before, K. No route: the page asks
 *  the port (`simulate/inrush.ts`). */
export interface InrushRequest {
  power_w: number;
  thinner: number;
  ramp_s: number;
  start_k: number;
}

// ── where noise comes round the corner ─────────────────────────────────────

/** The page's start (the engine's `Setup`, `sound_barrier_wall.py`): what drives past and how fast, km/h, the wall's
 *  height, the road's and the ear's distance from it, and the ear's height, m. No route: the page asks the port
 *  (`simulate/noisewall.ts`). */
export interface NoisewallRequest {
  vehicle: "lorry" | "car";
  speed_kmh: number;
  wall_m: number;
  road_m: number;
  behind_m: number;
  ear_m: number;
}

// ── how a protein finds its shape ──────────────────────────────────────────

/** The page's start (the engine's `Setup`, `protein_folding.py`): the thread by its beads, the temperature in units of one
 *  contact's energy, the draw, and the amino acids of the real protein. No route: the page asks the port
 *  (`simulate/folding.ts`). */
export interface FoldingRequest {
  beads: 4 | 8 | 13 | 20;
  temperature: number;
  seed: number;
  residues: number;
}

// ── why the clarinet sounds so low ─────────────────────────────────────────

/** The page's start (the engine's `Setup`, `reed_clarinet.py`): the clarinet's length, m, the pressure in the mouth over
 *  the one that shuts the reed, and how wide the reed's slit is. No route: the page asks the port
 *  (`simulate/clarinet.ts`). */
export interface ClarinetRequest {
  length_m: number;
  blow: number;
  opening: number;
}

// ── the bay that swings with the tide ─────────────────────────────────────

/** The page's start (the engine's `Setup`, `tidal_bay.py`): the bay's length, km, and depth, m, how long it takes to
 *  slosh down to 1/e, h, and whether the tide comes twice or once a day. No route: the page asks the port
 *  (`simulate/fundy.ts`). */
export interface FundyRequest {
  length_km: number;
  depth_m: number;
  fade_h: number;
  tide: "twice" | "once";
}

// ── the well that flows by itself ─────────────────────────────────────────

/** The page's start (the engine's `Setup`, `artesian_well.py`): the well's distance from the rain's hill, km, what is
 *  taken from it, l/s, and how easily the sand lets water through, m/s. No route: the page asks the port
 *  (`simulate/wellwater.ts`). */
export interface WellwaterRequest {
  place_km: number;
  take_l_s: number;
  sand_m_s: number;
}

// ── the current that steps aside ───────────────────────────────────────────

/** The page's start (the engine's `Setup`, `hall_effect.py`): the strip, the current, A, the field away from the
 *  reader, mT, and the strip's thickness, µm. No route: the page asks the port (`simulate/hall.ts`). */
export interface HallRequest {
  strip: "copper" | "zinc" | "n_germanium" | "p_germanium";
  current_a: number;
  field_mt: number;
  thickness_um: number;
}

// ── billions of keys in the blood ──────────────────────────────────────────

/** The page's start (the engine's `Setup`, `clonal_selection.py`): the cuts of a key, the hours a division takes, how
 *  many fitting cells are enough, how many times as many wait at a second meeting, and the first germ's seed. No route:
 *  the page asks the port (`simulate/antibody.ts`). */
export interface AntibodyRequest {
  cuts: number;
  division_h: number;
  needed: number;
  memory: number;
  germ: number;
}

// ── a thousand fireflies, one flash ────────────────────────────────────────

/** The page's start (the engine's `Swarm`, `firefly_sync.py`, and a seed): how many fireflies, the push of all a
 *  firefly sees together, the bend of her rise, and how far she sees in per cent of the way across the meadow. No
 *  route: the page asks the port (`simulate/firefly.ts`). */
export interface FireflyRequest {
  count: number;
  push: number;
  bend: number;
  reach_pct: number;
  seed: number;
}

// ── the gecko on the pane ──────────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `gecko_foot.py`): the tips the sole is divided into, the load on the
 *  gecko, kg, and how many of a hundred tips touch. No route: the page asks the port (`simulate/gecko.ts`). */
export interface GeckoRequest {
  tips: number;
  load_kg: number;
  touching_pct: number;
}

/** The engine's `Setup` (`body_warmth.py`) and the page's start: the animal's mass, kg, the air, °C, its coat against the
 *  average mammal's, the share of fat, and the hours it sleeps cold. No route: the page asks the port
 *  (`simulate/shrew.ts`). */
export interface ShrewRequest {
  mass_kg: number;
  air_c: number;
  fur: number;
  fat: number;
  cold_h: number;
}

// ── how much light a leaf needs ────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `photosynthesis_light.py`): where the leaf grew, the photons that reach
 *  it, µmol/(m²·s), and their hours a day. No route: the page asks the port (`simulate/leaf.ts`). */
export interface LeafRequest {
  kind: "sun" | "shade";
  light_umol: number;
  hours: number;
}

/** The page "Which machine pays more often?"'s start, the engine's `Setup` (`learning_bandit.py`): the two machines'
 *  chances to pay a point for a coin, the coins, how many test each machine, and the players' seed. No route: the page
 *  asks the port (`simulate/bandit.ts`). */
export interface BanditRequest {
  chance_a: number;
  chance_b: number;
  coins: number;
  tries: number;
  seed: number;
}

/** The code with a hole in it's start, the engine's `Setup` (`error_correcting_qr.py`): the text, the level, the blot's
 *  middle and radius in modules, and whether the reader is told where it lies. No route: the page asks the port
 *  (`simulate/qrcode.ts`). */
export interface QrcodeRequest {
  text: string;
  level: "L" | "M" | "Q" | "H";
  x: number;
  y: number;
  radius: number;
  known: boolean;
}

// ── how often must one listen? ───────────────────────────────────

/** The engine's `Setup` (`tone_sampling.py`) and the page's start: the tone and the samples a second, Hz, the bits a
 *  value is written with, and whether a filter takes out first what the numbers cannot hold. No route: the page asks
 *  the port (`simulate/sampling.ts`). */
export interface SamplingRequest {
  tone_hz: number;
  rate_hz: number;
  bits: number;
  filtered: boolean;
}

// ── why a river winds ────────────────────────────────────────────────────────

/** The engine's `Pass` (`flash_lag.py`) and the page's start: the bar's speed, percent of the picture's width a second,
 *  what it does after the flash and how long after it, the lag and an impression's scatter, ms. No route: the page asks
 *  the port (`simulate/flashlag.ts`). */
export interface FlashlagRequest {
  speed_pct_s: number;
  after: "on" | "stops" | "turns" | "starts";
  change_ms: number;
  lag_ms: number;
  scatter_ms: number;
}

/** The engine's `Throw` (`flying_disc.py`) and the page's start: the disc's speed, m/s, how steeply its way rises, how far
 *  its nose stands above it and its right side hangs, degrees, and its spin, turns a second. No route: the page asks the
 *  port (`simulate/frisbee.ts`). */
export interface FrisbeeRequest {
  speed_m_s: number;
  path_deg: number;
  nose_deg: number;
  bank_deg: number;
  spin_hz: number;
}

/** The page's start (the engine's `Setup`, `river_meander.py`): how the river begins, how high its first bends are, m,
 *  how many even ones there would be, and its width and depth, m. No route: the page asks the port
 *  (`simulate/meander.ts`). */
export interface MeanderRequest {
  start: "one" | "crooked" | "even";
  size_m: number;
  bends: number;
  width_m: number;
  depth_m: number;
}

// ── the telescope that turns by turning a wheel ─────────────────────────────

/** The page's start (the engine's `Setup`, `reaction_wheel.py`): a turn or a star held, the angle, degrees, the motor's
 *  torque, N·m, the wheel's speed, rpm, the torque from outside, N·m, whether the magnetic rods push, and the moments
 *  of inertia, kg·m². No route: the page asks the port (`simulate/reactionwheel.ts`). */
export interface ReactionwheelRequest {
  scene: "turn" | "hold";
  angle_deg: number;
  torque_nm: number;
  start_rpm: number;
  load_nm: number;
  rods: boolean;
  wheel_kg_m2: number;
  craft_kg_m2: number;
}

// ── what a jet engine pushes against ───────────────────────────────────────

/** The engine's `Setup` (`jet_reaction.py`), the page's start: how many times as much air goes round the core as through
 *  it, the flight speed, km/h, and the fuel, kg/s. No route: the page asks the port (`simulate/jetengine.ts`). */
export interface JetengineRequest {
  bypass: number;
  speed_km_h: number;
  fuel_kg_s: number;
}

/** The engine's `Setup` (`heat_pipe.py`), the page's start: the pipe, the chip's heat, W, how far the hot end is raised,
 *  degrees, and the pipe's temperature, °C. No route: the page asks the port (`simulate/heatpipe.ts`). */
export interface HeatpipeRequest {
  pipe: "wide" | "thin";
  heat_w: number;
  tilt_deg: number;
  temp_c: number;
}

/** The engine's `Setup` (`wave_dispersion.py`) and the page's start: the storm's distance, km, the days since, the
 *  longest swell, s, the hours between the readings; the period of the set close up, s, and its waves. No route: the
 *  page asks the port (`simulate/swell.ts`). */
export interface SwellRequest {
  distance_km: number;
  days: number;
  longest_s: number;
  gap_h: number;
  period_s: number;
  set_waves: number;
}

/** The start of the page on sweating in hot air, the engine's `Setup` (`wet_bulb.py`): the air, °C, its relative
 *  humidity, %, the heat the body makes, W, the skin, °C, and the most it can sweat, L/h. No route: the page asks the
 *  port (`simulate/wetbulb.ts`). */
export interface WetbulbRequest {
  air_c: number;
  humidity_pct: number;
  heat_w: number;
  skin_c: number;
  sweat_l_h: number;
}

/** The engine's `Setup` (`lever_arm_muscle.py`) and the page's start: the load, kg, how far from the elbow it hangs and the
 *  muscle is hooked on, cm, forearm and hand, kg, and the elbow's angle, degrees. No route: the page asks the port
 *  (`simulate/forearm.ts`). */
export interface ForearmRequest {
  load_kg: number;
  reach_cm: number;
  attach_cm: number;
  arm_kg: number;
  angle_deg: number;
}

/** The engine's `Setup` (`food_energy.py`) and the page's start: the food and how much of it, g, which way its energy
 *  goes, the car's and the person's mass, kg, and the share muscles make work of. No route: the page asks the port
 *  (`simulate/foodenergy.ts`). */
export interface FoodenergyRequest {
  food: "chocolate" | "butter" | "banana" | "cucumber";
  grams: number;
  way: "lift" | "climb";
  car_kg: number;
  person_kg: number;
  efficiency: number;
}

/** The engine's `Bounce` (`compton_scattering.py`) and the page's start: the light's wavelength, pm, and the angle it is
 *  turned by. No route: the page asks the port (`simulate/compton.ts`). */
export interface ComptonRequest {
  wave_pm: number;
  angle_deg: number;
}

/** The engine's `Hit` (`oblique_collision.py`) and the page's start: the offset over both radii, the struck puck's mass
 *  over the pushed one's, the restitution and the speed. No route: the page asks the port (`simulate/rightangle.ts`). */
export interface RightangleRequest {
  offset: number;
  ratio: number;
  restitution: number;
  speed_m_s: number;
}

/** The engine's `Shot` (`cue_ball.py`) and the page's start: where the cue strikes, in radii above the middle, how
 *  fast the ball leaves it, m/s, how far the object ball lies, m, the cloth's friction and the restitution. No route:
 *  the page asks the port (`simulate/cueball.ts`). */
export interface CueballRequest {
  height: number;
  speed_m_s: number;
  way_m: number;
  friction: number;
  restitution: number;
}

/** The engine's `Balloon` (`hot_air_balloon.py`) and the page's start: the bag, m³, the air inside and outside, °C, and
 *  the people in the basket. No route: the page asks the port (`simulate/balloon.ts`). */
export interface BalloonRequest {
  volume_m3: number;
  inside_c: number;
  outside_c: number;
  people: number;
}

/** The engine's `Chase` (`sand_dunes.py`) and the page's start: by whose measurements the dunes go, and the heights of the
 *  rear and the front one, m. No route: the page asks the port (`simulate/dunes.ts`). */
export interface DunesRequest {
  wind: "finkel" | "hastenrath";
  rear_m: number;
  front_m: number;
}

/** The engine's `Dune` (`booming_dune.py`) and the page's start: even or mixed sand, its grain and the sliding layer, mm,
 *  and the dry sand under it, m. No route: the page asks the port (`simulate/singingsand.ts`). */
export interface SingingsandRequest {
  sand: "even" | "mixed";
  grain_mm: number;
  flow_mm: number;
  dry_m: number;
}

/** The engine's `Tree` (`tree_in_wind.py`) and the page's start: the species, how deep it roots, its height, its diameter
 *  at breast height and the wind at its crown. No route: the page asks the port (`simulate/treewind.ts`). */
export interface TreewindRequest {
  species: "pine" | "spruce";
  roots: "shallow" | "deep";
  height_m: number;
  diameter_cm: number;
  wind_ms: number;
}

/** The engine's `Crane` (`tower_crane.py`) and the page's start: what hangs on the hook and how far out, the counterweight
 *  and the ballast on the base, tonnes, and the base's width. No route: the page asks the port (`simulate/crane.ts`). */
export interface CraneRequest {
  load_t: number;
  reach_m: number;
  counter_t: number;
  ballast_t: number;
  base_m: number;
}

/** The engine's `Setup` (`curling_stone.py`) and the page's start: what slides, which way and how fast it turns, turns a
 *  minute, how the ice grips the stone and how far to the back, and the glass's middle's height, mm. No route: the page
 *  asks the port (`simulate/curling.ts`). */
export interface CurlingRequest {
  thing: "stone" | "glass";
  way: "cw" | "ccw";
  rpm: number;
  grip: "ring" | "point";
  back: number;
  height_mm: number;
}

/** The engine's `Kick` (`curved_kick.py`) and the page's start: how fast the ball leaves the foot, m/s, its turns a
 *  second (positive anticlockwise from above), degrees to the right and up, how far the goal line is, m, and how many
 *  stand in the wall. No route: the page asks the port (`simulate/freekick.ts`). */
export interface FreekickRequest {
  speed_m_s: number;
  spin_rev_s: number;
  direction_deg: number;
  elevation_deg: number;
  distance_m: number;
  players: number;
}

/** The engine's `Setup` (`geostationary_orbit.py`) and the page's start: the satellite's height, km, its orbit's tilt, the
 *  house's latitude and how far east of the house the satellite stands at the start, degrees. No route: the page asks
 *  the port (`simulate/geostation.ts`). */
export interface GeostationRequest {
  height_km: number;
  tilt_deg: number;
  lat_deg: number;
  east_deg: number;
}

/** The engine's `Setup` (`walk_in_boat.py`) and the page's start: the walker's and the boat's mass, kg, the way along the
 *  boat, m, the walking speed, m/s, the law of the water's drag and the drag at half a metre a second, N. No route: the
 *  page asks the port (`simulate/boatwalk.ts`). */
export interface BoatwalkRequest {
  walker_kg: number;
  boat_kg: number;
  way_m: number;
  pace_ms: number;
  water: "none" | "linear" | "towed";
  drag_n: number;
}

/** The engine's `Lift` (`boat_lift.py`) and the page's start: the boats in the rising and the sinking trough, t, how they
 *  get in, the sinking trough's extra water, cm, a trough's water surface, m², and the rise, m. No route: the page asks
 *  the port (`simulate/boatlift.ts`). */
export interface BoatliftRequest {
  rising_t: number;
  sinking_t: number;
  gates: "open" | "shut";
  extra_cm: number;
  area_m2: number;
  height_m: number;
}

/** The engine's `Sea` (`ship_gyro.py`) and the page's start: the height of the waves from the side, m, and their
 *  period, s, the brake on the wheel's frame, N·m·s, and the wheel's speed, turns a minute. No route: the page asks the
 *  port (`simulate/shipgyro.ts`). */
export interface ShipgyroRequest {
  height_m: number;
  period_s: number;
  brake_nms: number;
  spin_rpm: number;
}

/** The engine's `Seed` (`maple_seed.py`) and the page's start: the seed's mass, mg, its area, cm², its length, cm, the
 *  height it falls from, m, and the wind, m/s. No route: the page asks the port (`simulate/mapleseed.ts`). */
export interface MapleseedRequest {
  mass_mg: number;
  area_cm2: number;
  length_cm: number;
  height_m: number;
  wind_m_s: number;
}

/** The engine's `Chimney` (`falling_chimney.py`) and the page's start: the height, m, and over the width, the pull that
 *  breaks it, kPa, and its lean when it is let go, degrees. No route: the page asks the port (`simulate/chimneyfall.ts`). */
export interface ChimneyfallRequest {
  height_m: number;
  slender: number;
  strength_kpa: number;
  tilt_deg: number;
}

// ── sound that takes aim ────────────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `speaker_array.py`): how many loudspeakers, how far apart, cm, the tone, Hz,
 *  how much later each starts than its neighbour on the left, µs, and the direction of the seat, degrees to the right of
 *  straight ahead. No route: the page asks the port (`simulate/soundbeam.ts`). */
export interface SoundbeamRequest {
  speakers: number;
  spacing_cm: number;
  tone_hz: number;
  delay_us: number;
  seat_deg: number;
}

// ── music as a groove ───────────────────────────────────────────────────────

/** The page's start (the engine's `Tone`, `record_groove.py`): the tone, Hz, its level over the reference, dB, the
 *  groove's radius, mm, with the recording curve or without, and which walls carry it. No route: the page asks the port
 *  (`simulate/vinyl.ts`). */
export interface VinylRequest {
  freq_hz: number;
  level_db: number;
  radius_mm: number;
  curve: boolean;
  sides: "same" | "right" | "opposed";
}

// ── the tone nobody plays ───────────────────────────────────────────────────

/** The page's start (the engine's `Tone`, `missing_fundamental.py`): the note, Hz, the partials that sound, the
 *  loudspeaker's lowest frequency, Hz, and the shift of all partials, per cent of the note. No route: the page asks the
 *  port (`simulate/missingtone.ts`). */
export interface MissingtoneRequest {
  note_hz: number;
  partials: number[];
  speaker_hz: number;
  shift_pct: number;
}

// ── the stone that skips over water ─────────────────────────────────────────

/** The page's start (the engine's `Throw`, `stone_skipping.py`): at the first touch the speed, m/s, how steeply the stone
 *  comes down and how far its front edge is raised, degrees; across and thickness, m, and its turns a second. No route:
 *  the page asks the port (`simulate/stoneskip.ts`). */
export interface StoneskipRequest {
  speed_m_s: number;
  down_deg: number;
  tilt_deg: number;
  diameter_m: number;
  thickness_m: number;
  spin_hz: number;
}

// ── every sunset on the moon ────────────────────────────────────────────────

/** The page's start (the engine's `Eclipse`, `lunar_eclipse_colour.py`): the earth's air there or not, a volcano's dust as its
 *  optical depth straight up, how high the clouds reach, km, how far from the shadow's axis the moon passes, minutes of
 *  arc, and the hours from the middle of the eclipse. No route: the page asks the port (`simulate/redmoon.ts`). */
export interface RedmoonRequest {
  there: boolean;
  dust: number;
  cloud_km: number;
  miss_arcmin: number;
  hours: number;
}

// ── braking until the tank is empty ─────────────────────────────────────────

/** The page's start (the engine's `Lander`, `powered_descent.py`): its height, m, its speed downwards, m/s, its full thrust,
 *  kN, the propellant, kg; and the height the engine is lit at, m. No route: the page asks the port
 *  (`simulate/moonlanding.ts`). */
export interface MoonlandingRequest {
  height_m: number;
  speed_m_s: number;
  thrust_kn: number;
  fuel_kg: number;
  ignition_m: number;
}

// ── the race with the soup can ───────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `rolling_race.py`): the ramp, the radius of the three solid bodies, the
 *  can's radius, side, lids and contents, m and kg, and how thick a liquid is, mm²/s. No route: the page asks the port
 *  (`simulate/souprace.ts`). */
export interface SoupraceRequest {
  angle_deg: number;
  length_m: number;
  size_m: number;
  can_radius_m: number;
  side_kg: number;
  lids_kg: number;
  soup_kg: number;
  contents: "free" | "liquid" | "solid";
  viscosity_mm2_s: number;
}

// ── how much fits into the head ──────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `memory_span.py`): what a list is made of, how many items it has, how many go
 *  to a group, and how many places there are. No route: the page asks the port (`simulate/sevendigits.ts`). */
export interface SevendigitsRequest {
  kind: "binary" | "digits" | "letters";
  items: number;
  group: number;
  slots: number;
}

/** The engine's `Night` (`dark_adaptation.py`) and the page's start: the share of the pigment bleached before, the lamp
 *  looked at in the dark, its luminance, cd/m², for how many seconds and from which minute on. No route: the page asks the
 *  port (`simulate/darkadapt.ts`). */
export interface DarkadaptRequest {
  bleached: number;
  lamp: "white" | "red" | "none";
  lamp_cd_m2: number;
  lamp_s: number;
  lamp_min: number;
}

// ── four atoms of silver ─────────────────────────────────────────────────────

/** The page's start (the engine's `Film`, `silver_photography.py`): the edge of a grain, µm, the silver atoms it needs, the
 *  light where the picture is brightest, photons taken up per µm² of grain, and the draw. No route: the page asks the port
 *  (`simulate/darkroom.ts`). */
export interface DarkroomRequest {
  grain_um: number;
  threshold: number;
  light_um2: number;
  seed: number;
}

// ── the energy that was missing ──────────────────────────────────────────────

/** The page's start (the engine's `Decay`, `beta_spectrum.py`): the nucleus, whether the electron flies alone or shares
 *  the energy, the neutrino's mass, eV, and the draw. No route: the page asks the port (`simulate/betadecay.ts`). */
export interface BetadecayRequest {
  nucleus: "tritium" | "carbon" | "phosphorus" | "radium";
  partner: "alone" | "shared";
  mass_ev: number;
  seed: number;
}

// ── one voice in the crowd ───────────────────────────────────────────────────

/** The page's start (the engine's `Party`, `two_ear_unmasking.py`): in a room or in headphones with the tone turned over in
 *  one ear, where the voice and the noise are, degrees from the nose, the tone's pitch, Hz, its level against what one ear
 *  just hears, dB, and how alike the noise is in both ears. No route: the page asks the port (`simulate/cocktail.ts`). */
export interface CocktailRequest {
  kind: "room" | "flipped";
  voice_deg: number;
  noise_deg: number;
  pitch_hz: number;
  level_db: number;
  alike: number;
}

// ── what others do not see ───────────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `colour_vision_types.py`): the eye that looks, the cone that tells number from
 *  ground, how far apart they are and how unequally bright the dots, which plate, and the shares of the X chromosomes with
 *  a fault of the L and of the M kind. No route: the page asks the port (`simulate/colourblind.ts`). */
export interface ColourblindRequest {
  eye: "all" | "no_l" | "no_m";
  cone: "L" | "M" | "S";
  strength: number;
  spread: number;
  seed: number;
  l_share: number;
  m_share: number;
}

// ── the picture in the pattern ───────────────────────────────────────────────

/** The page's start (the engine's `Setup`, `autostereogram.py`): the hidden figure, how many dots narrower the pattern
 *  repeats at its highest, the background's repeat, the page's distance and the eyes', mm, where the eyes look, the
 *  visitor's own figure cell by cell, and the draw's seed. No route: the page asks the port (`simulate/magiceye.ts`). */
export interface MagiceyeRequest {
  shape: "ring" | "steps" | "dome" | "own";
  raise_dots: number;
  repeat_mm: number;
  distance_mm: number;
  eye_mm: number;
  gaze: "behind" | "crossed";
  cells: string;
  seed: number;
}

/** The engine's `Lamp` (`flicker_fusion.py`) and the page's start: the rate, Hz, the mean luminance, cd/m², the swing as a
 *  share of the mean, on and off or softly. No route: the page asks the port (`simulate/flicker.ts`). */
export interface FlickerRequest {
  rate_hz: number;
  luminance: number;
  swing: number;
  hard: boolean;
}

// ── the cube that flips by itself ───────────────────────────────────────────

/** The page's start (the engine's `Rivalry`, `bistable_cube.py`): how much fatigue weakens a reading, the scatter of the
 *  noise, how hard the two readings hold each other down, and how slowly one tires, s. No route: the page asks the port
 *  (`simulate/neckercube.ts`). */
export interface NeckercubeRequest {
  fatigue: number;
  noise: number;
  grip: number;
  recover_s: number;
}

/** The engine's `Setup` (`jump_force.py`) and the page's start: the jumper's mass, kg, the least and the greatest reading
 *  before the flight as shares of the weight, the dip, how much lower the body lands and how far the landing gives, cm.
 *  No route: the page asks the port (`simulate/forceplate.ts`). */
export interface ForceplateRequest {
  mass_kg: number;
  least: number;
  most: number;
  depth_cm: number;
  lower_cm: number;
  give_cm: number;
}

/** The engine's `Setup` (`rising_from_chair.py`) and the page's start: the trunk's and the shins' lean, degrees, the
 *  seat's height, cm, the forward speed on leaving it, m/s, and a load, kg, with its place. No route: the page asks the
 *  port (`simulate/standup.ts`). */
export interface StandupRequest {
  lean_deg: number;
  shin_deg: number;
  seat_cm: number;
  speed_m_s: number;
  load_kg: number;
  load_at: "back" | "hands";
}

/** The engine's `Setup` (`leaning_ladder.py`) and the page's start: the angle from the floor, degrees, the friction at
 *  the feet and at the wall, the climber's and the ladder's mass, kg. No route: the page asks the port
 *  (`simulate/ladder.ts`). */
export interface LadderRequest {
  angle_deg: number;
  friction: number;
  wall_friction: number;
  climber_kg: number;
  ladder_kg: number;
}

/** The engine's `Picture` (`mach_bands.py`) and the page's start: the ramp's width, the share of the light around that is
 *  taken off, and how far around, both lengths of the picture's width. No route: the page asks the port
 *  (`simulate/machbands.ts`). */
export interface MachbandsRequest {
  ramp: number;
  share: number;
  reach: number;
}

/** The engine's `Setting` (`cochlea_map.py`) and the page's start: the first tone, Hz, how many semitones the second lies
 *  above it (naught: none), and whether the outer hair cells work. No route: the page asks the port
 *  (`simulate/cochlea.ts`). */
export interface CochleaRequest {
  tone_hz: number;
  semitones: number;
  amplifier: boolean;
}

/** The engine's `Crown` (`crown_density.py`) and the page's start: the mass, g, the metal mixed into the gold and its share
 *  of the mass, the air on the crown, cm³, and the opening of the story's vessel, cm. No route: the page asks the port
 *  (`simulate/crown.ts`). */
export interface CrownRequest {
  mass_g: number;
  metal: "silver" | "copper" | "both" | "tungsten";
  share: number;
  air_cm3: number;
  opening_cm: number;
}

/** The engine's `Flute` (`tone_holes.py`) and the page's start: six holes from the mouth on, their places from the blow
 *  hole and their widths, mm, whether a finger lies on each, and whether it is blown harder. No route: the page asks the
 *  port (`simulate/fluteholes.ts`). */
export interface FluteholesRequest {
  places_mm: number[];
  widths_mm: number[];
  closed: boolean[];
  upper: boolean;
}

/** The engine's `Dome` (`masonry_dome.py`) and the page's start: the radius, m, the foot and the edge of the hole as
 *  angles from the crown, degrees, the thickness at both, m, the density, kg/m³. No route: the page asks the port
 *  (`simulate/dome.ts`). */
export interface DomeRequest {
  radius_m: number;
  foot_deg: number;
  hole_deg: number;
  top_m: number;
  base_m: number;
  density: number;
}

/** The engine's `Snap` (`cavitation_shrimp.py`) and the page's start: the speed of the claw's jet, m/s, how long the
 *  pressure in it is down, µs, and the depth, m. No route: the page asks the port (`simulate/pistolshrimp.ts`). */
export interface PistolshrimpRequest {
  speed_m_s: number;
  width_us: number;
  depth_m: number;
}

/** The engine's `Setup` (`sound_refraction.py`) and the page's start: how much warmer the air is ten metres up than at the
 *  water, K, the wind there towards the listener, m/s, the listener's distance and ear height, m. No route: the page asks
 *  the port (`simulate/nightsound.ts`). */
export interface NightsoundRequest {
  warmer_k: number;
  wind_m_s: number;
  distance_m: number;
  ear_m: number;
}

/** The engine's `Silo` (`grain_silo.py`) and the page's start: the silo's width and the wheat's height, m, the friction
 *  on the wall, and the share of the pressure that goes sideways. No route: the page asks the port (`simulate/silo.ts`). */
export interface SiloRequest {
  diameter_m: number;
  height_m: number;
  friction: number;
  side: number;
}

/** The engine's `Setup` (`sun_analemma.py`) and the page's start: the orbit's eccentricity, the axis's tilt and the sun's
 *  longitude at the perihelion, degrees, days since noon on 1 January. No route: the page asks the port
 *  (`simulate/analemma.ts`). */
export interface AnalemmaRequest {
  eccentricity: number;
  tilt_deg: number;
  perihelion_deg: number;
  day: number;
}

/** The engine's `Tower` (`leaning_tower.py`) and the page's start: the height and the foundation's width, m, the
 *  ground's stiffness, MPa, the slant the ground alone gives, degrees, the turn back, arc seconds. No route: the page
 *  asks the port (`simulate/pisa.ts`). */
export interface PisaRequest {
  height_m: number;
  width_m: number;
  ground_mpa: number;
  flaw_deg: number;
  eased_arcsec: number;
}

/** The engine's `Octave` (`stretched_octave.py`) and the page's start: the strings, the lower key from the keyboard's left
 *  end, and how much wider than 2 : 1 its octave is tuned, cents. No route: the page asks the port
 *  (`simulate/pianostretch.ts`). */
export interface PianostretchRequest {
  strings: "grand" | "upright" | "ideal";
  key: number;
  stretch_cents: number;
}

/** The page's start (the engine's `Body`, `reentry_heating.py`): the nose's radius over the width, the cone's half-angle,
 *  degrees, the width, m, the mass, kg, the speed, km/s, and how steeply the path goes down, degrees. No route: the page
 *  asks the port (`simulate/heatshield.ts`). */
export interface HeatshieldRequest {
  nose_share: number;
  cone_deg: number;
  diameter_m: number;
  mass_kg: number;
  speed_km_s: number;
  path_deg: number;
}

/** The page's start (the engine's `Watch`, `aperture_synthesis.py`): which places take part, how long they have watched,
 *  h, the wavelength, mm, what stands in the sky, and whether the picture is cleaned. No route: the page asks the port
 *  (`simulate/radiodish.ts`). */
export interface RadiodishRequest {
  places: ("chile" | "hawaii" | "mexico" | "arizona" | "spain" | "greenland" | "france" | "pole")[];
  hours: number;
  wave_mm: number;
  scene: "ring" | "spots";
  clean: boolean;
}

/** The page's start of junk that makes junk (`GET /experiments/defaults`): the band's lower edge, km, the satellites kept
 *  in it, the heavy fragments at the start, and which objects they are. No route of its own: the page asks the port
 *  (`simulate/spacejunk.ts`). */
export interface SpacejunkRequest {
  altitude_km: number;
  satellites: number;
  fragments: number;
  fleet: "all_1999" | "payloads_1999" | "all_2025";
}

/** The engine's `Dwarf` (`white_dwarf.py`) and the page's start: the star's mass in suns and what it is made of. No
 *  route: the page asks the port (`simulate/whitedwarf.ts`). */
export interface WhitedwarfRequest {
  mass_suns: number;
  matter: "carbon" | "iron";
}

/** The engine's `Sky` (`aurora_colours.py`) and the page's start: which electrons come, the fast ones' energy, keV, the
 *  height looked at, km, and the time since the electrons stopped, s. No route: the page asks the port
 *  (`simulate/aurora.ts`). */
export interface AuroraRequest {
  beam: "slow" | "both" | "fast";
  fast_kev: number;
  height_km: number;
  off_s: number;
}

/** The engine's `Whip` (`whip_crack.py`) and the page's start: the cord's length, m, the tip's thickness over the grip's,
 *  the hand's speed and its pull back, m/s, the loop's height, m. No route: the page asks the port
 *  (`simulate/whipcrack.ts`). */
export interface WhipcrackRequest {
  length_m: number;
  tip_share: number;
  hand_m_s: number;
  pull_m_s: number;
  loop_m: number;
}

// ── heat finds the gap ───────────────────────────────────────────────────────

/** The page's start (the engine's `Wall`, `wall_insulation.py`): the wool's thickness, cm, what runs through the wall and
 *  how thick it is, cm, the air outside and in the room, °C, and the room's humidity, %. No route: the page asks the port
 *  (`simulate/thermalbridge.ts`). */
export interface ThermalbridgeRequest {
  wool_cm: number;
  bridge: "none" | "wood" | "concrete" | "steel";
  width_cm: number;
  outside_c: number;
  inside_c: number;
  humidity: number;
}

// ── lime swapped for salt ────────────────────────────────────────────────────

/** The page's start (the engine's `Softener`, `ion_exchange.py`): the water's hardness, French degrees, the beads, litres,
 *  the salt of one regeneration, g, and how much of it a litre of brine holds. No route: the page asks the port
 *  (`simulate/softener.ts`). */
export interface SoftenerRequest {
  hardness_fh: number;
  resin_l: number;
  salt_g: number;
  brine_g_l: number;
}

/** The engine's `Curl` (`hair_bonds.py`) and the page's start: the air's humidity, %, how long the hairs lay on the rod and
 *  how long ago they were cut from it, s, and whether they are in water. No route: the page asks the port
 *  (`simulate/haircurl.ts`). */
export interface HaircurlRequest {
  rh_pct: number;
  held_s: number;
  time_s: number;
  wet: boolean;
}

/** The engine's `Smoke` (`smoke_detector.py`) and the page's start: the droplets' size, µm, their mass in the air, mg/m³, and
 *  how far the current falls before the ion alarm sounds, %. No route: the page asks the port (`simulate/smokealarm.ts`). */
export interface SmokealarmRequest {
  size_um: number;
  mass_mg_m3: number;
  drop_pct: number;
}

/** The engine's `Joint` (`glue_contact.py`) and the page's start: what is in the gap, how wide it is, nm, and the load, kg.
 *  No route: the page asks the port (`simulate/superglue.ts`). */
export interface SuperglueRequest {
  filler: "none" | "water" | "glue";
  gap_nm: number;
  load_kg: number;
}

/** The engine's `Alloy` (`eutectic_alloy.py`) and the page's start: the tin in the alloy, % by weight, and the time since
 *  the pouring, s. No route: the page asks the port (`simulate/solder.ts`). */
export interface SolderRequest {
  tin: number;
  seconds: number;
}

/** The engine's `Rope` (`space_elevator.py`) and the page's start: the material's strength, GPa, and density, kg/m³, the
 *  safety factor, the load at the foot, t, the heights of the upper end and of the cabin, km. No route: the page asks the
 *  port (`simulate/spaceelevator.ts`). */
export interface SpaceelevatorRequest {
  strength_gpa: number;
  density: number;
  margin: number;
  load_t: number;
  top_km: number;
  place_km: number;
}

/** The engine's `Glass` (`swelling_gel.py`) and the page's start: how tightly the gel's net is linked, the powder, g, the
 *  water, mL, and the table salt in it, g/L. No route: the page asks the port (`simulate/diaper.ts`). */
export interface DiaperRequest {
  gel: "loose" | "medium" | "tight";
  powder_g: number;
  water_ml: number;
  salt_g_l: number;
}

/** The engine's `Sea` (`ocean_acidity.py`) and the page's start: the air's carbon dioxide, ppm, and the water's
 *  temperature, °C. No route: the page asks the port (`simulate/oceanacid.ts`). */
export interface OceanacidRequest {
  co2_ppm: number;
  temp_c: number;
}

/** The engine's `Wheel` (`pelton_wheel.py`) and the page's start: the buckets' speed, % of the jet's, how far they turn
 *  the water, degrees, and how much of its speed it keeps, %, the head, m, and the jet's width, mm. No route: the page
 *  asks the port (`simulate/pelton.ts`). */
export interface PeltonRequest {
  speed_pct: number;
  turn_deg: number;
  kept_pct: number;
  head_m: number;
  jet_mm: number;
}

/** The engine's `Tube` (`yield_stress.py`) and the page's start: the tube's width, mm, its tilt, degrees, what the rested
 *  ketchup holds, Pa, the minutes it has stood, and the jolt in g. No route: the page asks the port
 *  (`simulate/ketchup.ts`). */
export interface KetchupRequest {
  diameter_mm: number;
  tilt_deg: number;
  rest_pa: number;
  wait_min: number;
  jolt_g: number;
}

/** The engine's `Nozzle` (`hose_recoil.py`) and the page's start: the pressure at the nozzle, the jet's and the hose's
 *  width, how many people hold it, and whether it is open. No route: the page asks the port (`simulate/firehose.ts`). */
export interface FirehoseRequest {
  pressure_bar: number;
  jet_mm: number;
  hose_mm: number;
  people: number;
  open: boolean;
}

/** The engine's `Blade` (`steel_hardening.py`) and the page's start: what the blade cools in, and its thickness, mm. No
 *  route: the page asks the port (`simulate/steel.ts`). */
export interface SteelRequest {
  medium: "furnace" | "air" | "oil" | "water";
  thickness_mm: number;
}

/** The engine's `Rubber` (`rubber_crosslinks.py`) and the page's start: the bridges for each chain, a chain's mass,
 *  kg/mol, and the sulphur atoms in a bridge. No route: the page asks the port (`simulate/vulcanise.ts`). */
export interface VulcaniseRequest {
  bridges: number;
  mass_kg_mol: number;
  atoms: number;
}

/** The engine's `Recipe` (`chocolate_crystals.py`) and the page's start: what is done before pouring, the cold and the
 *  warm stage, °C and minutes, the seeds as a share of the fat, and the air round the mould, °C. No route: the page asks
 *  the port (`simulate/chocolate.ts`). */
export interface ChocolateRequest {
  method: "none" | "temper" | "seed";
  low_c: number;
  low_min: number;
  work_c: number;
  work_min: number;
  seed: number;
  set_c: number;
}

/** The engine's `Craft` (`ion_thruster.py`), the page's start: the voltage the ions fall through, the engine's power, the
 *  ship without its propellant and the xenon in its tank. No route: the page asks the port (`simulate/iondrive.ts`). */
export interface IondriveRequest {
  voltage_v: number;
  power_w: number;
  ship_kg: number;
  xenon_kg: number;
}

/** The engine's `Kernel` (`popping_corn.py`) and the page's start: water in 100 g of kernels, the air, what the hull holds
 *  over the air outside, whether it is whole, and the time in the heat. No route: the page asks the port
 *  (`simulate/popcorn.ts`). */
export interface PopcornRequest {
  moisture_pct: number;
  air_c: number;
  hull_bar: number;
  hull: "whole" | "cracked";
  seconds: number;
}

/** The engine's `Deck` (`bridge_flutter.py`) and the page's start: the wind, m/s, the deck's own damping, of the critical
 *  one, and its stiffness, times the old bridge's. No route: the page asks the port (`simulate/flutter.ts`). */
export interface FlutterRequest {
  wind_m_s: number;
  damping: number;
  stiffness: number;
}

/** The engine's `Setup` (`dew_point.py`) and the page's start: glasses or a mirror, the room's air, °C and %, the glass at
 *  the start, °C, the air outside, °C and %, and the time since the start, s. No route: the page asks the port
 *  (`simulate/fogmirror.ts`). */
export interface FogmirrorRequest {
  thing: "glasses" | "mirror";
  room_c: number;
  humidity_pct: number;
  surface_c: number;
  outside_c: number;
  outside_pct: number;
  seconds: number;
}

/** The engine's `Setup` (`evaporative_cooler.py`) and the page's start: the air's temperature, °C, and humidity, %, the wind on
 *  the pot, m/s, and the water poured on the sand, L. No route: the page asks the port (`simulate/claycooler.ts`). */
export interface ClaycoolerRequest {
  air_c: number;
  humidity_pct: number;
  wind_m_s: number;
  water_l: number;
}

/** The engine's `Setup` (`quantum_random.py`) and the page's start: whose bits fall, the computer's seed and its length in
 *  bits, the photons' draw, the bits so far, and the share the uneven mirror lets through. No route: the page asks the
 *  port (`simulate/quantumdice.ts`). */
export interface QuantumdiceRequest {
  source: "computer" | "photon" | "pi";
  seed_bits: number;
  seed: number;
  photon_seed: number;
  bits: number;
  through: number;
}

/** The engine's `Setup` (`climbing_fall.py`) and the page's start: each side's rope and fall, m, the weight, kg, and the
 *  force that would stretch the rope to twice its length, kN. No route: the page asks the port
 *  (`simulate/climbingrope.ts`). */
export interface ClimbingropeRequest {
  left_rope_m: number;
  left_fall_m: number;
  right_rope_m: number;
  right_fall_m: number;
  mass_kg: number;
  stiffness_kn: number;
}

/** The engine's `Cooker` (`pressure_cooking.py`) and the page's start: the valve's pressure over the air outside, bar, the
 *  potato cubes' edge, cm, and how high the kitchen lies, m. No route: the page asks the port
 *  (`simulate/pressurecooker.ts`). */
export interface PressurecookerRequest {
  valve_bar: number;
  edge_cm: number;
  height_m: number;
}

/** The engine's `Setup` (`penguin_huddle.py`) and the page's start: the birds, the wind over the mixing, the birds' whim
 *  and the seed of the whims. No route: the page asks the port (`simulate/penguins.ts`). */
export interface PenguinsRequest {
  birds: number;
  wind: number;
  whim: number;
  seed: number;
}

/** The engine's `Seam` (`natural_reactor.py`) and the page's start: how long ago, 10⁶ years, the water molecules to one
 *  uranium atom and what the foreign matter swallows, barns. No route: the page asks the port (`simulate/oklo.ts`). */
export interface OkloRequest {
  age_myr: number;
  water: number;
  poison_b: number;
}

/** The engine's `Lake` (`freezing_lake.py`) and the page's start: the air, °C, the lake's depth and how deep the wind
 *  stirs, m, and which water it holds. No route: the page asks the port (`simulate/lakefreeze.ts`). */
export interface LakefreezeRequest {
  air_c: number;
  depth_m: number;
  stir_m: number;
  world: "real" | "plain" | "sinks";
}

/** The engine's `Chimney` (`chimney_draught.py`) and the page's start: the flue's height and width, the temperatures
 *  inside and outside, the resistance on the way, and the wall. No route: the page asks the port
 *  (`simulate/chimneydraft.ts`). */
export interface ChimneydraftRequest {
  height_m: number;
  diameter_m: number;
  inside_c: number;
  outside_c: number;
  losses: number;
  wall: "soot" | "sheet";
}

/** The engine's `Gas` (`bose_einstein_gas.py`) and the page's start: the atoms, the trap's swings a second and the
 *  temperature, nK. No route: the page asks the port (`simulate/condensate.ts`). */
export interface CondensateRequest {
  atoms: number;
  trap_hz: number;
  temperature_nk: number;
}

/** The engine's `Setup` (`xray_tube.py`) and the page's start: the anode's metal, the tube's voltage, kV, the aluminium in
 *  the beam, mm, and the limb's thickness, cm. No route: the page asks the port (`simulate/xraytube.ts`). */
export interface XraytubeRequest {
  metal: "tungsten" | "molybdenum" | "copper";
  voltage_kv: number;
  filter_mm: number;
  limb_cm: number;
}

/** The engine's `Nail` (`magnetic_domains.py`) and the page's start: the domains across and along the nail, the spread of
 *  their own fields, a neighbour's push, the grip, and which nail. No route: the page asks the port
 *  (`simulate/domains.ts`). */
export interface DomainsRequest {
  rows: number;
  cols: number;
  spread: number;
  coupling: number;
  grip: number;
  seed: number;
}

// ── noise one does not hear ──────────────────────────────────────────────────

/** The page's start (the engine's `Broadcast`, `frequency_modulation.py`): what disturbs, how strong it is against the
 *  station's wave, and how many times the highest tone the beat swings. No route: the page asks the port
 *  (`simulate/fmradio.ts`). */
export interface FmradioRequest {
  kind: "crackle" | "hiss" | "station";
  strength: number;
  spread: number;
}

/** The engine's `Setup` (`seismograph.py`) and the page's start: who moves the floor, its period, s, and way, mm, the
 *  mass's own period, s, and its damping. No route: the page asks the port (`simulate/seismometer.ts`). */
export interface SeismometerRequest {
  shake: "wave" | "hand";
  ground_s: number;
  amplitude_mm: number;
  own_s: number;
  damping: number;
}

/** The engine's `Walk` (`sloshing_cup.py`) and the page's start: how far across the cup is and how deep the coffee, steps
 *  a second, the cup's way with the steps and with twice their beat, mm, and how fast a wave dies away, 1/s. No route:
 *  the page asks the port (`simulate/coffeespill.ts`). */
export interface CoffeespillRequest {
  across_cm: number;
  depth_cm: number;
  steps_hz: number;
  sway_mm: number;
  second_mm: number;
  dying: number;
}

/** The engine's `Circuit` (`residual_current.py`) and the page's start: the appliance's current, A, the side path's resistance,
 *  kΩ, the device's rated residual current, mA, and where that path leads. No route: the page asks the port
 *  (`simulate/rcd.ts`). */
export interface RcdRequest {
  load_a: number;
  path_kohm: number;
  rated_ma: number;
  path: "ground" | "wires";
}

/** The engine's `Setup` (`positive_test.py`) and the page's start: what is sorted, the ill (or the spam) of a thousand,
 *  the test's sensitivity and specificity, %, and how many tests must agree. No route: the page asks the port
 *  (`simulate/bayestest.ts`). */
export interface BayestestRequest {
  kind: "illness" | "mail";
  sick: number;
  sensitivity_pct: number;
  specificity_pct: number;
  tests: number;
}

/** The engine's `Web` (`trusted_start.py`) and the page's start: which web, the probability of following a link, the link
 *  farm's pages, whether a page was taken in, and the start pages, none for every page. No route: the page asks the port
 *  (`simulate/pagerank.ts`). */
export interface PagerankRequest {
  web: "town" | "four";
  d: number;
  farm: number;
  caught: boolean;
  homes: number[];
}

/** The engine's `Ride` (`car_suspension.py`) and the page's start: the damper, N·s/m, the spring, N/m, the bump's
 *  height, m, and the car's speed, km/h. No route: the page asks the port (`simulate/shockabsorber.ts`). */
export interface ShockabsorberRequest {
  damper_nsm: number;
  spring_nm: number;
  height_m: number;
  speed_kmh: number;
}

/** The engine's `Trip` (`gravity_pendulum.py`) and the page's start: the latitudes, degrees, and heights, m, where the
 *  clock was set right and where it goes, how much of the rock counts, %, how much warmer it is, °C. No route: the page
 *  asks the port (`simulate/gravitypendulum.ts`). */
export interface GravitypendulumRequest {
  home_deg: number;
  home_m: number;
  there_deg: number;
  there_m: number;
  rock_pct: number;
  warmer_c: number;
}

// ── the jolt that stops the whirl ───────────────────────────────────────────

/** The page's start (the engine's `Jolt`, `defibrillator.py`): the energy in the capacitor, J, its size, µF, the chest's
 *  resistance, Ω, how far the jolt lifts every cell of the sheet, and whether its pacemaker works. No route: the page
 *  asks the port (`simulate/defib.ts`). */
export interface DefibRequest {
  energy_j: number;
  capacitance_uf: number;
  resistance_ohm: number;
  strength: number;
  pacemaker: boolean;
}

// ── why the föhn is warm ─────────────────────────────────────────────────────

/** The page's start (the engine's `Crossing`, `foehn_wind.py`): where the air comes from and the crest, m; the windward
 *  valley's temperature, °C; how fast the standing air cools with height, K/km; its humidity, %. No route: the page
 *  asks the port (`simulate/foehn.ts`). */
export interface FoehnRequest {
  source_m: number;
  crest_m: number;
  temp_c: number;
  lapse_k_km: number;
  humidity_pct: number;
}

// ── how far one word is from another ─────────────────────────────────────────

/** The page's start (the engine's `Setup`, `edit_distance.py`): the two words, what a change counts, and the word typed in
 *  the second card. No route: the page asks the port (`simulate/editdistance.ts`). */
export interface EditdistanceRequest {
  a: string;
  b: string;
  keys: "alike" | "qwertz" | "qwerty" | "azerty";
  typed: string;
}

/** The engine's `Ball` (`earth_bulge.py`) and the page's start: the radius of the sphere of the same volume, km, the mean
 *  density, kg/m³, the share of the mass in the middle and the length of a turn, h. No route: the page asks the port
 *  (`simulate/earthbulge.ts`). */
export interface EarthbulgeRequest {
  radius_km: number;
  density: number;
  core: number;
  day_h: number;
}

/** The engine's `Setup` (`aperture_problem.py`) and the page's start: the stripes' slope, degrees, their distance, cm, and
 *  speed across themselves, cm/s, the window, cm, the way the sheet moves and what is printed on it. No route: the page
 *  asks the port (`simulate/barberpole.ts`). */
export interface BarberpoleRequest {
  slope_deg: number;
  period_cm: number;
  across_cm_s: number;
  width_cm: number;
  height_cm: number;
  window: "slit" | "round";
  way: "side" | "up" | "across";
  pattern: "stripes" | "dots" | "crossed";
}

/** The engine's `Orbit` (`sun_synchronous_orbit.py`) and the page's start: the height, km, the tilt against the equator,
 *  degrees, and the local time of the crossing southwards on the first day, h. No route: the page asks the port
 *  (`simulate/sunsync.ts`). */
export interface SunsyncRequest {
  height_km: number;
  tilt_deg: number;
  hour: number;
}

/** The engine's `Trial` (`sound_induced_flash.py`) and the page's start: flashes and beeps, how much later the sound comes,
 *  ms, the blur of eye and ear, and the belief beforehand that one event makes both. No route: the page asks the port
 *  (`simulate/soundflash.ts`). */
export interface SoundflashRequest {
  flashes: number;
  beeps: number;
  delay_ms: number;
  eye: number;
  ear: number;
  common: number;
}

/** The engine's `Setup` (`cycloidal_pendulum.py`) and the page's start: both strings, m, the cheeks' size (0 none, 1
 *  Huygens'), and how far out the two pendulums are let go, degrees each side. No route: the page asks the port
 *  (`simulate/cycloidpendulum.ts`). */
export interface CycloidpendulumRequest {
  length_m: number;
  cheeks: number;
  wide_deg: number;
  narrow_deg: number;
}

/** The engine's `Setup` (`tether_winding.py`) and the page's start: the ball, kg, the cord and the pole's radius, m, the
 *  speed at the start, m/s, and the part of the cord left at the end. No route: the page asks the port
 *  (`simulate/tetherball.ts`). */
export interface TetherballRequest {
  mass_kg: number;
  cord_m: number;
  pole_m: number;
  speed_m_s: number;
  left: number;
}

/** The engine's `Approach` (`orbital_rendezvous.py`) and the page's start: the station's height and the gap to the ship behind
 *  it, km, the size of a push, m/s, and the laps the catching up may take. No route: the page asks the port
 *  (`simulate/docking.ts`). */
export interface DockingRequest {
  height_km: number;
  gap_km: number;
  push_m_s: number;
  laps: number;
}

/** What goes in, a tune or the vowels, with the engine's `Setup` (`cochlear_implant.py`): the number of channels, the tune's
 *  first note and the voice's pitch, Hz. No route: the page asks the port (`simulate/implant.ts`). */
export interface ImplantRequest {
  sound: "tune" | "vowels";
  channels: number;
  note_hz: number;
  voice_hz: number;
}
/** The engine's `Setup` (`singers_formant.py`) and the page's start: the voice's level and the orchestra's, dB, the note, Hz, the
 *  fourth resonance and how far the third and the fifth lie apart, Hz. No route: the page asks the port
 *  (`simulate/singersformant.ts`). */
export interface SingersformantRequest {
  voice_db: number;
  orchestra_db: number;
  pitch_hz: number;
  centre_hz: number;
  span_hz: number;
}
/** The engine's `Setup` (`continuity_illusion.py`) and the page's start: what fills the gap, the tone's level and the noise's,
 *  dB, the middle of the noise's band, Hz, its width, octaves, and the gap, ms. No route: the page asks the port
 *  (`simulate/tonethroughnoise.ts`). */
export interface TonethroughnoiseRequest {
  fill: "silence" | "noise";
  tone_db: number;
  noise_db: number;
  noise_hz: number;
  wide_oct: number;
  gap_ms: number;
}
/** The engine's `Setup` (`ball_on_finger.py`) and the page's start: the spin, turns a second, the ball's diameter and
 *  build, the fingertip's radius and the rubbed patch's, m, and the lean as it is let go, degrees. No route: the page
 *  asks the port (`simulate/fingerball.ts`). */
export interface FingerballRequest {
  spin_hz: number;
  diameter_m: number;
  build: "shell" | "solid";
  tip_m: number;
  patch_m: number;
  lean_deg: number;
}
/** The engine's `Eel` (`electric_eel.py`) and the page's start: the cells in a row and the rows, one cell's resistance, Ω,
 *  the water's conductivity, µS/cm, where the current goes, and the way back along the lifted eel and the target, Ω. No
 *  route: the page asks the port (`simulate/electriceel.ts`). */
export interface ElectriceelRequest {
  cells: number;
  columns: number;
  cell_ohm: number;
  water_us_cm: number;
  contact: "water" | "leap" | "arm";
  return_ohm: number;
  target_ohm: number;
}
/** The engine's `Machine` (`motorbike_wheelie.py`) and the page's start: the wheelbase, the centre of mass ahead of the rear
 *  wheel and over the road, m, the mass, kg, the tyres' grip, and the push, m/s², braking if negative. No route: the page
 *  asks the port (`simulate/wheelie.ts`). */
export interface WheelieRequest {
  wheelbase_m: number;
  centre_m: number;
  height_m: number;
  mass_kg: number;
  grip: number;
  push_ms2: number;
}
/** The engine's `Setup` (`knot_friction.py`) and the page's start: the knot, how tight (0 to 1), the friction coefficient,
 *  the pull on each rope and the hand at each free end, N, and the second card's closed rope. No route: the page asks the
 *  port (`simulate/knots.ts`). */
export interface KnotsRequest {
  knot: "reef" | "granny";
  tight: number;
  friction: number;
  pull_n: number;
  held_n: number;
  diagram: "trefoil" | "ring";
}

/** The engine's `Table` (`gamblers_ruin.py`) and the page's start: the chips in both purses, the coin, fair or red on a
 *  wheel with one zero or two, and what is staked a round. No route: the page asks the port (`simulate/ruin.ts`). */
export interface RuinRequest {
  mine: number;
  other: number;
  coin: "fair" | "zero" | "zeros";
  stake: "one" | "all";
}

/** The engine's `Leg` (`counter_current.py`) and the page's start: how artery and vein lie, W/K between them, ml of blood
 *  a minute, the ground in °C. No route: the page asks the port (`simulate/countercurrent.ts`). */
export interface CountercurrentRequest {
  arrangement: "apart" | "same" | "opposite";
  contact_w_k: number;
  flow_ml_min: number;
  ground_c: number;
}

/** The page's start (the engine's `Flock`, `formation_flight.py`): how many geese, the gap between wing tips (below naught
 *  they overlap), how far each flies behind the one before and the span, metres. */
export interface VformationRequest {
  geese: number;
  gap_m: number;
  behind_m: number;
  span_m: number;
}

/** The page's start (the engine's `Setup`, `yoyo_despin.py`): the satellite's spin, rpm, each cord, m, each weight, kg, the
 *  moment of inertia, kg·m², and the radius, m. No route: the page asks the port (`simulate/despin.ts`). */
export interface DespinRequest {
  spin_rpm: number;
  cord_m: number;
  weight_kg: number;
  inertia_kg_m2: number;
  radius_m: number;
}

/** The engine's `Knob` (`equal_loudness.py`) and the page's start: the other tone's pitch, how loud both tones are at first,
 *  and by how many decibels both are turned down. No route: the page asks the port (`simulate/equalloud.ts`). */
export interface EqualloudRequest {
  hz: number;
  loud_phon: number;
  down_db: number;
}

/** The engine's `Setup` (`contrast_sensitivity.py`) and the page's start: how far away the eye is and how wide the picture,
 *  cm, and the visitor's mark, shares of the picture from the left and from the foot. No route: the page asks the port
 *  (`simulate/contrastchart.ts`). */
export interface ContrastchartRequest {
  distance_cm: number;
  width_cm: number;
  across: number;
  up: number;
}

/** The engine's `Throw` (`bowling_hook.py`) and the page's start: the ball's speed, its turns a minute, how far to the
 *  left of its way they would roll it, how far the oil reaches, m, and the aim to the right. No route: the page asks the
 *  port (`simulate/bowlinghook.ts`). */
export interface BowlinghookRequest {
  speed_m_s: number;
  revs_rpm: number;
  rotation_deg: number;
  oil_m: number;
  aim_deg: number;
}

/** The engine's `Search` (`visual_search.py`) and the page's start: the things in the field, the red share of all but the
 *  T, how long a look at one thing takes and how long everything else, ms. No route: the page asks the port
 *  (`simulate/findred.ts`). */
export interface FindredRequest {
  things: number;
  red_share: number;
  look_ms: number;
  start_ms: number;
}

/** The engine's `Setup` (`object_tracking.py`) and the page's start: the balls and how many of them are to be followed, their
 *  speed, diameters a second, and how long the model's look rests on one, ms. No route: the page asks the port
 *  (`simulate/trackballs.ts`). */
export interface TrackballsRequest {
  balls: number;
  targets: number;
  speed: number;
  look_ms: number;
}

/** The engine's `Toast` (`tumbling_toast.py`) and the page's start: the middle beyond the edge, cm, its speed outwards, m/s,
 *  the table's height and the slice's length and thickness, cm, and the static and the sliding friction at the edge. No
 *  route: the page asks the port (`simulate/toast.ts`). */
export interface ToastRequest {
  overhang_cm: number;
  push_m_s: number;
  height_cm: number;
  length_cm: number;
  thick_cm: number;
  grip: number;
  slide: number;
}

/** The engine's `Lamp` (`colour_constancy.py`) and the page's start: the lamp's temperature, K, and its light on the dress, in
 *  screen whites. No route: the page asks the port (`simulate/thedress.ts`). */
export interface ThedressRequest {
  kelvin: number;
  level: number;
}

/** The engine's `Kitchen` (`open_fridge.py`) and the page's start: how the fridge stands, its power, W, the heat it draws for
 *  each unit of electricity, the kitchen's floor, m², and what the kitchen passes on, W/K. No route: the page asks the port
 *  (`simulate/fridgeopen.ts`). */
export interface FridgeopenRequest {
  setup: "closed" | "open" | "outside";
  power_w: number;
  cop: number;
  area_m2: number;
  loss_w_k: number;
}

/** The engine's `Pass` (`regenerative_braking.py`) and the page's start: the pass's height, m, and slope, per cent, the speed
 *  over it, km/h, the car's mass, kg, and the most power its battery takes in, kW. No route: the page asks the port
 *  (`simulate/recuperation.ts`). */
export interface RecuperationRequest {
  height_m: number;
  grade_pct: number;
  speed_km_h: number;
  mass_kg: number;
  limit_kw: number;
}

/** The engine's `Cart` (`fan_and_sail.py`) and the page's start: the share of the fan's air the sail catches, by how much it
 *  turns it, degrees, the share of its speed the air keeps, the jet's speed, m/s, and the wheels' friction, N. No route: the
 *  page asks the port (`simulate/fanboat.ts`). */
export interface FanboatRequest {
  caught: number;
  turn_deg: number;
  kept: number;
  jet_m_s: number;
  friction_n: number;
}

/** The engine's `Drop` (`ruler_drop.py`) and the page's start: how far the ruler fell on Earth before the fingers closed and
 *  how long the banknote is, mm, and where both fall for the drawing. No route: the page asks the port
 *  (`simulate/rulerdrop.ts`). */
export interface RulerdropRequest {
  fell_mm: number;
  note_mm: number;
  place: "earth" | "moon";
}

/** The engine's `Setup` (`guitar_pickup.py`) and the page's start: the pickup's and the pluck's distance from the bridge, m,
 *  the fret, the string's material, the coils, the length of string one coil hears, m, and the hum in one coil, as a
 *  string's speed, m/s. No route: the page asks the port (`simulate/guitarpickup.ts`). */
export interface GuitarpickupRequest {
  pickup_m: number;
  pluck_m: number;
  fret: number;
  material: "steel" | "nylon";
  coils: "one" | "alike" | "turned";
  width_m: number;
  hum_m_s: number;
}

/** The engine's `Funnel` (`horn_loudspeaker.py`) and the page's start: the funnel's shape, its opening's diameter and its length,
 *  cm, the pitch, Hz, and the listener's angle, degrees. No route: the page asks the port (`simulate/megaphone.ts`). */
export interface MegaphoneRequest {
  shape: "cone" | "flared";
  opening_cm: number;
  length_cm: number;
  pitch_hz: number;
  angle_deg: number;
}

/** The engine's `Mouth` (`chilli_heat.py`) and the page's start: the mouth's temperature, °C, capsaicin at the channel, nmol/L,
 *  and the voltage inside against outside, mV. No route: the page asks the port (`simulate/chilli.ts`). */
export interface ChilliRequest {
  temperature_c: number;
  capsaicin_nm: number;
  voltage_mv: number;
}

/** The engine's `Boxes` (`size_weight.py`) and the page's start: both boxes' volumes, cm³, and weights, g. No route: the page
 *  asks the port (`simulate/sizeweight.ts`). */
export interface SizeweightRequest {
  small_cm3: number;
  large_cm3: number;
  small_g: number;
  large_g: number;
}

/** The engine's `Sling` (`spin_launch.py`) and the page's start: the tip's speed, m/s, the arm's length, m, its material and
 *  safety factor, the load's mass, kg, and width, m, and how steeply it flies off, degrees. */
export interface SpinlaunchRequest {
  speed_m_s: number;
  arm_m: number;
  material: "steel" | "composite" | "spectra" | "carbon";
  safety: number;
  mass_kg: number;
  width_m: number;
  angle_deg: number;
}

/** The engine's `Diver` (`somersault_tuck.py`), the page's start: the posture in the air, the angular momentum from the
 *  platform, kg·m²/s, the tower's height, m, and when the diver opens out, s. No route: the page asks the port
 *  (`simulate/somersault.ts`). */
export interface SomersaultRequest {
  posture: "straight" | "pike" | "tuck";
  momentum: number;
  height_m: number;
  open_s: number;
}

/** The engine's `Painting` (`anamorphic_floor.py`) and the page's start: a pit or a block, its depth or height, its front
 *  edge from the painter's spot and the painter's eye, m; the onlooker aside and back from that spot and that eye, m. No
 *  route: the page asks the port (`simulate/streetpainting.ts`). */
export interface StreetpaintingRequest {
  kind: "pit" | "block";
  size_m: number;
  near_m: number;
  eye_m: number;
  aside_m: number;
  back_m: number;
  viewer_m: number;
}

/** The engine's `Blower` (`ionic_wind.py`) and the page's start: the voltage, the gap from the wires to the grid, the voltage
 *  at which ions begin and the face the wind comes out of. No route: the page asks the port (`simulate/ionwind.ts`). */
export interface IonwindRequest {
  voltage_kv: number;
  gap_mm: number;
  onset_kv: number;
  area_cm2: number;
}
/** The engine's `Ride` (`bicycle_dynamo.py`) and the page's start: the speed, the resistance of the lamps and the
 *  inductance of the dynamo's coil. No route: the page asks the port (`simulate/bikedynamo.ts`). */
export interface BikedynamoRequest {
  speed_km_h: number;
  load_ohm: number;
  coil_mh: number;
}

/** The engine's `Flight` (`somatogravic_illusion.py`) and the page's start: the acceleration along the nose, m/s², the nose
 *  over the horizon, degrees, how long the push lasts and how late the feeling comes, s, and what there is to see. No
 *  route: the page asks the port (`simulate/falseclimb.ts`). */
export interface FalseclimbRequest {
  accel_ms2: number;
  pitch_deg: number;
  push_s: number;
  tau_s: number;
  view: "none" | "horizon";
}

/** The engine's `Discs` (`illusory_contours.py`) and the page's start: the triangle's side, cm, the discs' diameter as a
 *  share of it, the wedge cut out and the discs' turn, degrees, and the eye's distance, cm. No route: the page asks the
 *  port (`simulate/illusorytriangle.ts`). */
export interface IllusorytriangleRequest {
  side_cm: number;
  share: number;
  notch_deg: number;
  turn_deg: number;
  distance_cm: number;
}

/** The engine's `Perch` (`bird_on_wire.py`) and the page's start: the conductor and its current, A, the feet's distance, cm,
 *  the voltage between two conductors, kV, the bird's resistance, kΩ, and what else the bird touches. No route: the page
 *  asks the port (`simulate/birdwire.ts`). */
export interface BirdwireRequest {
  wire: "thin" | "middle" | "thick";
  current_a: number;
  feet_cm: number;
  line_kv: number;
  bird_kohm: number;
  touch: "wire" | "earth" | "other";
}

/** The engine's `Storm` (`geomagnetic_storm.py`) and the page's start: how far the magnetic field swings, nT, and in what
 *  time, min, the ground's resistivity, Ω·m, the line's length, km, and its voltage, kV. No route: the page asks the port
 *  (`simulate/solarstorm.ts`). */
export interface SolarstormRequest {
  swing_nt: number;
  period_min: number;
  ground_ohm_m: number;
  length_km: number;
  line_kv: 230 | 345 | 500 | 765;
}

/** The engine's `Asteroid` (`asteroid_spin_limit.py`) and the page's start: the heap's density, kg/m³, its diameter, m, and
 *  how long one turn takes, h. No route: the page asks the port (`simulate/rubblepile.ts`). */
export interface RubblepileRequest {
  density: number;
  diameter_m: number;
  period_h: number;
}

/** The engine's `Pair` (`mental_rotation.py`) and the page's start: which of the things, whether it is mirrored and
 *  turned in space, by how much, and how fast it is turned back in the head, with the time for the rest. No route: the
 *  page asks the port (`simulate/mentalrotation.ts`). */
export interface MentalrotationRequest {
  shape: number;
  mirrored: boolean;
  in_depth: boolean;
  angle_deg: number;
  rate_deg_s: number;
  start_s: number;
}

/** The engine's `Build` (`tesla_coil.py`) and the page's start: the first capacitor's voltage and size, the coupling,
 *  the first circuit's tuning and its loss. No route: the page asks the port (`simulate/teslacoil.ts`). */
export interface TeslacoilRequest {
  volts_kv: number;
  first_nf: number;
  coupling: number;
  tuning_pct: number;
  loss_pct: number;
}

/** The engine's `Line` (`cable_echo.py`) and the page's start: the fault, its place, the cable's length, the fault's resistance,
 *  the pulse's speed and the one the device is set to, shares of light's, the pulse's width, µs, and the loss, dB/km. No route:
 *  the page asks the port (`simulate/cableecho.ts`). */
export interface CableechoRequest {
  kind: "open" | "short" | "joint" | "leak" | "sound";
  place_m: number;
  length_m: number;
  ohm: number;
  factor: number;
  set_factor: number;
  width_us: number;
  loss_db_km: number;
}

/** The engine's `Couple` (`thermocouple.py`) and the page's start: the pair of wires, the temperature in the furnace and
 *  at the terminal. No route: the page asks the port (`simulate/thermocouple.ts`). */
export interface ThermocoupleRequest {
  pair: "k" | "s" | "same";
  hot_c: number;
  cold_c: number;
}

/** The engine's `Strike` (`piezo_igniter.py`) and the page's start: the largest force on the rod, its length and diameter and
 *  the gap in air. No route: the page asks the port (`simulate/piezolighter.ts`). */
export interface PiezolighterRequest {
  force_n: number;
  length_mm: number;
  diameter_mm: number;
  gap_mm: number;
}

/** The engine's `Wire` (`aeolian_tone.py`) and the page's start: the wire's thickness, the wind across it, its length and the
 *  speed of a wave along it. No route: the page asks the port (`simulate/aeolian.ts`). */
export interface AeolianRequest {
  diameter_mm: number;
  wind_ms: number;
  length_m: number;
  wave_ms: number;
}

/** The engine's `Chalk` (`chalk_squeak.py`) and the page's start: which end leads, the angle to the board, the force towards
 *  it, the hand's speed and how much of the chalk sticks out of the fingers. No route: the page asks the port
 *  (`simulate/chalksqueak.ts`). */
export interface ChalksqueakRequest {
  way: "pushed" | "dragged";
  angle_deg: number;
  press_n: number;
  speed_m_s: number;
  free_mm: number;
}

/** The engine's `Press` (`touch_tones.py`) and the page's start: the key, the noise against the tones, dB, how long the
 *  exchange listens, ms, how far off pitch, %, how much stronger the high tone, dB, and which noise. No route: the page asks
 *  the port (`simulate/dtmf.ts`). */
export interface DtmfRequest {
  key: string;
  noise_db: number;
  listen_ms: number;
  off_percent: number;
  twist_db: number;
  seed: number;
}

/** The engine's `Stroke` (`gong_shimmer.py`) and the page's start: the beater's greatest push, N, how long it touches the
 *  sheet, s, and the sheet's thickness, m. No route: the page asks the port (`simulate/gong.ts`). */
export interface GongRequest {
  force_n: number;
  contact_s: number;
  thickness_m: number;
}

/** The engine's `Drum` (`kettledrum.py`) and the page's start: what the head has around it, its tension, where the mallet
 *  lands from the middle, the kettle's depth and the time since the blow. No route: the page asks the port
 *  (`simulate/timpani.ts`). */
export interface TimpaniRequest {
  surround: "none" | "wall" | "kettle";
  tension_n_m: number;
  strike_cm: number;
  depth_cm: number;
  time_s: number;
}

/** The engine's `Crack` (`singing_ice.py`) and the page's start: how far off the crack is, m, and how thick the ice, cm. No
 *  route: the page asks the port (`simulate/lakeice.ts`). */
export interface LakeiceRequest {
  distance_m: number;
  thickness_cm: number;
}

/** The engine's `Setup` (`doppler_ultrasound.py`) and the page's start: the blood's peak speed, cm/s, its angle to the probe,
 *  degrees, the probe's pitch, MHz, and its pulses, thousands a second. No route: the page asks the port
 *  (`simulate/bloodflow.ts`). */
export interface BloodflowRequest {
  peak_cm_s: number;
  angle_deg: number;
  mhz: number;
  pulses_khz: number;
}

/** The engine's `Stereo` (`stereo_panning.py`) and the page's start: how far apart the loudspeakers stand, m, how far right of
 *  the middle the listener sits, cm, how much louder, dB, and how much earlier, ms, the right loudspeaker plays. No route: the
 *  page asks the port (`simulate/stereo.ts`). */
export interface StereoRequest {
  base_m: number;
  seat_cm: number;
  level_db: number;
  lead_ms: number;
}

/** The engine's `World` (`habitable_zone.py`) and the page's start: the star's surface, K, and light, suns, the planet's
 *  distance, astronomical units, its greenhouse, times, and its albedo. No route: the page asks the port
 *  (`simulate/goldilocks.ts`). */
export interface GoldilocksRequest {
  star_k: number;
  light_suns: number;
  distance_au: number;
  greenhouse: number;
  albedo: number;
}

/** The engine's `Watch` (`star_trails.py`) and the page's start: the latitude, how long the shutter has been open, h, and
 *  the marked star's angle from the celestial equator. No route: the page asks the port (`simulate/startrails.ts`). */
export interface StartrailsRequest {
  latitude_deg: number;
  open_h: number;
  declination_deg: number;
}

/** The engine's `Moon` (`io_tides.py`) and the page's start: half the length of the orbit's ellipse, km, how far it is from
 *  a circle, and k₂/Q, how much of the kneading becomes heat. No route: the page asks the port (`simulate/io.ts`). */
export interface IoRequest {
  distance_km: number;
  eccentricity: number;
  loss: number;
}

/** The engine's `Shower` (`element_origin.py`) and the page's start: the power of ten of the neutrons per cm³ and how many of
 *  them a nucleus catches. No route: the page asks the port (`simulate/goldorigin.ts`). */
export interface GoldoriginRequest {
  power: number;
  caught: number;
}

/** The engine's `Joint` (`knuckle_crack.py`) and the page's start: the pull, N, the gap at rest, mm, the last crack's gas as a
 *  ball's radius, mm, the share of gas the fluid already holds, and the minutes since that crack. No route: the page asks the
 *  port (`simulate/knucklecrack.ts`). */
export interface KnucklecrackRequest {
  pull_n: number;
  gap_mm: number;
  bubble_mm: number;
  dissolved: number;
  minutes: number;
}

/** The page's start (the engine's `Setup`, `adaptive_optics.py`): the telescope's width, m, a calm patch of air in visible
 *  light, m, the wind, m/s, the pushers in a row, and how often a second the mirror is set, Hz. No route: the page asks
 *  the port (`simulate/adaptivemirror.ts`). */
export interface AdaptivemirrorRequest {
  diameter_m: number;
  fried_m: number;
  wind_m_s: number;
  across: number;
  rate_hz: number;
}

/** The engine's `Calendar` (`leap_year.py`) and the page's start: the rule for leap years, the year in which spring begins on
 *  21 March, the years since, the seasons' round, days, and the own rule's leap days in its years. No route: the page asks
 *  the port (`simulate/leapyear.ts`). */
export interface LeapyearRequest {
  rule: "none" | "julian" | "gregorian" | "own";
  from_year: number;
  years: number;
  year_days: number;
  leap: number;
  cycle: number;
}

/** The engine's `Balance` (`cavendish_balance.py`) and the page's start: a large lead ball's mass, kg, its distance from the
 *  small one, cm, the time of a whole swing, min, and a steady draught's push on each small ball, nN. No route: the page asks
 *  the port (`simulate/weighearth.ts`). */
export interface WeighearthRequest {
  lead_kg: number;
  gap_cm: number;
  swing_min: number;
  push_nn: number;
}
/** The engine's `Gas` (`atmospheric_escape.py`) and the page's start: the escape speed, km/s, the distance from the world's
 *  centre, km, the gas's temperature, K, and one molecule's mass, u. No route: the page asks the port
 *  (`simulate/airless.ts`). */
export interface AirlessRequest {
  escape_km_s: number;
  radius_km: number;
  kelvin: number;
  mass_u: number;
}

/** The engine's `Jelly` (`gelatin_gel.py`) and the page's start: the gelatine in 100 g, g, the temperature it set at and the
 *  one it has, °C. No route: the page asks the port (`simulate/jelly.ts`). */
export interface JellyRequest {
  gelatine_g: number;
  set_c: number;
  now_c: number;
}

/** The engine's `Raft` (`bubble_raft.py`) and the page's start: the row, how firmly its bubbles hold together, the push,
 *  percent of a valley's most, the foreign bubble's surplus, percent, and copper's dislocations a square metre. No route:
 *  the page asks the port (`simulate/bubbleraft.ts`). */
export interface BubbleraftRequest {
  row: "perfect" | "gap" | "foreign";
  stiffness: number;
  push_percent: number;
  foreign_percent: number;
  per_m2: number;
}

/** The engine's `Lake` (`lake_seiche.py`) and the page's start: the lake's length, km, and depth, m, the wind before the
 *  start, m/s, the time to fade to 1/e, h, and how the water starts. No route: the page asks the port
 *  (`simulate/seiche.ts`). */
export interface SeicheRequest {
  length_km: number;
  depth_m: number;
  wind_m_s: number;
  fade_h: number;
  swing: "wind" | "one" | "two";
}

/** The engine's `Clock` (`circadian_clock.py`) and the page's start: the inner clock's own day, h, how far light pulls it at
 *  most, h a day, and the time zones crossed. No route: the page asks the port (`simulate/jetlag.ts`). */
export interface JetlagRequest {
  period_h: number;
  pull_h: number;
  zones: number;
}

/** The engine's `Sea` (`enso_oscillator.py`) and the page's start: the way from the region's middle to the western shore,
 *  the echo's strength, the spread of a month's weather, °C a year, and which weather is drawn. No route: the page asks
 *  the port (`simulate/elnino.ts`). */
export interface ElninoRequest {
  shore_km: number;
  echo: number;
  weather: number;
  seed: number;
}

/** The engine's `Sample` (`uranium_chain.py`) and the page's start: which station of the chain the sample is made of (0 is
 *  uranium-238) and its age, s. No route: the page asks the port (`simulate/decaychain.ts`). */
export interface DecaychainRequest {
  first: number;
  seconds: number;
}

/** The engine's `Setup` (`maxwell_demon.py`) and the page's start: from which energy a molecule counts as fast, in means of the
 *  start, the temperature at the start, K, and which start is drawn. No route: the page asks the port
 *  (`simulate/maxwelldemon.ts`). */
export interface MaxwelldemonRequest {
  threshold: number;
  temperature_k: number;
  seed: number;
}
/** The engine's `Sending` (`quantum_teleportation.py`) and the page's start: the arrow's tilt and turn, degrees, the
 *  entangled share of the pair, the way, km, and whether the two bits are phoned. No route: the page asks the port
 *  (`simulate/teleportation.ts`). */
export interface TeleportationRequest {
  tilt_deg: number;
  turn_deg: number;
  purity: number;
  distance_km: number;
  phone: "call" | "silent";
}

/** The engine's `Bottle` (`glugging_bottle.py`) and the page's start: the body's height and width, cm, the opening, mm, the
 *  neck's length, cm, and the swirled bottle's air core, % of the opening's width. No route: the page asks the port
 *  (`simulate/glugging.ts`). */
export interface GluggingRequest {
  height_cm: number;
  width_cm: number;
  opening_mm: number;
  neck_cm: number;
  core_percent: number;
}

/** The engine's `Pane` (`glass_transition.py`) and the page's start: how warm the pane is, how long it stands, how tall
 *  it is, m, and where it was cut thicker. No route: the page asks the port (`simulate/windowglass.ts`). */
export interface WindowglassRequest {
  temperature_c: number;
  span: "hour" | "year" | "cathedral" | "billion" | "universe";
  height_m: number;
  cut: "even" | "foot" | "head";
}

/** The engine's `Tube` (`franck_hertz.py`) and the page's start: the gas, the voltage, V, the one held against the
 *  electrons, V, and their mean way to a hit, mm. No route: the page asks the port (`simulate/franckhertz.ts`). */
export interface FranckhertzRequest {
  gas: "mercury" | "neon" | "empty";
  volts: number;
  hold_v: number;
  way_mm: number;
}

/** The engine's `Light` (`co2_vibration.py`) and the page's start: the molecule, the light's wavelength, µm, and the ground's
 *  temperature, °C. No route: the page asks the port (`simulate/carbondioxide.ts`). */
export interface CarbondioxideRequest {
  molecule: "co2" | "c13o2" | "n2" | "o2";
  wavelength_um: number;
  celsius: number;
}

/** The engine's `Fleet` (`survivorship_bias.py`) and the page's start: how many planes, their mean number of hits, the chance
 *  that a hit on each part downs the plane, and the armoured part. No route: the page asks the port (`simulate/planeholes.ts`). */
export interface PlaneholesRequest {
  planes: number;
  hits: number;
  engines: number;
  fuselage: number;
  fuel: number;
  rest: number;
  armour: "none" | "engines" | "fuselage" | "fuel" | "rest";
}

/** The engine's `Meal` (`banana_dose.py`) and the page's start: a banana's flesh, g, how many, the person's weight, kg, and
 *  the hours after which half of the surplus has left the body. No route: the page asks the port (`simulate/banana.ts`). */
export interface BananaRequest {
  mass_g: number;
  count: number;
  person_kg: number;
  half_h: number;
}

/** The engine's `Glass` (`tears_of_wine.py`) and the page's start: alcohol by volume, per cent, the wall's steepness,
 *  degrees, the film's thickness, μm, the still air over it, mm, and whether a lid is on. No route: the page asks the
 *  port (`simulate/wineglass.ts`). */
export interface WineglassRequest {
  strength_pct: number;
  slope_deg: number;
  film_um: number;
  air_mm: number;
  covered: boolean;
}

/** The engine's `Drive` (`balloon_in_car.py`) and the page's start: the car's acceleration, m/s², how long it lasts, s, the
 *  strings' length and the balloon's diameter, m. No route: the page asks the port (`simulate/carballoon.ts`). */
export interface CarballoonRequest {
  accel_ms2: number;
  push_s: number;
  string_m: number;
  diameter_m: number;
}

/** The engine's `Pipe` (`water_hammer.py`) and the page's start: the wall's material, the pipe's length, m, its bore and wall, mm,
 *  the water's speed, m/s, the time the tap takes to shut, ms, and the pressure in the main, bar. No route: the page asks the
 *  port (`simulate/waterhammer.ts`). */
export interface WaterhammerRequest {
  material: "copper" | "steel" | "pvc" | "pe";
  length_m: number;
  bore_mm: number;
  wall_mm: number;
  speed_m_s: number;
  close_ms: number;
  main_bar: number;
}

/** The engine's `Filter` (`activated_carbon.py`) and the page's start: the pores' width, nm, the charcoal, g, and the dye in the
 *  water, mg/L. No route: the page asks the port (`simulate/activecarbon.ts`). */
export interface ActivecarbonRequest {
  pore_nm: number;
  carbon_g: number;
  dye_mg_l: number;
}

/** The engine's `Outlook` (`ensemble_forecast.py`) and the page's start: the error of the forecast's start in per cent of
 *  the usual spread, the drive of the toy atmosphere, and which weather is forecast. No route: the page asks the port
 *  (`simulate/forecast.ts`). */
export interface ForecastRequest {
  error: number;
  drive: number;
  seed: number;
}

/** The engine's `Setup` (`inspection_paradox.py`) and the page's start: the mean gap between two buses, min, the gaps' standard
 *  deviation over that mean, and which day is drawn. No route: the page asks the port (`simulate/buswait.ts`). */
export interface BuswaitRequest {
  every_min: number;
  spread: number;
  seed: number;
}

/** The engine's `Hanging` (`picture_hanging.py`) and the page's start: the nails, and the cord's turns in order, small
 *  clockwise, capital counterclockwise. No route: the page asks the port (`simulate/picturenails.ts`). */
export interface PicturenailsRequest {
  nails: number;
  word: string;
}

/** The engine's `Parking` (`parallel_parking.py`) and the page's start: the gap, m, the turn before the wheel goes over, degrees,
 *  how far the rear stands ahead of the front car's at the start, the turning circle, the car's wheelbase, overhangs and width,
 *  and the parked cars' width, m. No route: the page asks the port (`simulate/parking.ts`). */
export interface ParkingRequest {
  gap_m: number;
  angle_deg: number;
  ahead_m: number;
  circle_m: number;
  wheelbase_m: number;
  front_m: number;
  rear_m: number;
  width_m: number;
  parked_m: number;
}

/** The engine's `Setup` (`house_of_cards.py`) and the page's start: how far the cards lean from the vertical, degrees, the
 *  friction on the table and on a laid card, and the storeys. No route: the page asks the port (`simulate/cardhouse.ts`). */
export interface CardhouseRequest {
  lean_deg: number;
  table: number;
  card: number;
  storeys: number;
}

/** The engine's `Start` (`minimax.py`) and the page's: the board, row by row with a point for an empty square, the visitor's
 *  mark, and the share of the page's moves drawn by lot. No route: the page asks the port (`simulate/tictactoe.ts`). */
export interface TictactoeRequest {
  board: string;
  you: "x" | "o";
  mistakes: number;
}

/** The engine's `Floor` (`einstein_hat.py`) and the page's start: the steps the floor has grown, and the copy's move over it
 *  in columns and rows of the kite grid. No route: the page asks the port (`simulate/hattile.ts`). */
export interface HattileRequest {
  steps: number;
  columns: number;
  rows: number;
}

export interface ExperimentsDefaults {
  sphere: SphereRequest;
  coil: CoilExhibitRequest;
  platform: PlatformExhibitRequest;
  race: RaceRequest;
  elephant: ElephantRequest;
  smoke: SmokeExhibitRequest;
  cannon: BallStackRequest;
  wave: WaveRequest;
  harmonograph: HarmonographRequest;
  cone: ConeExhibitRequest;
  parabola: VesselRequest;
  coupled: CoupledPendulumsRequest;
  peg: PegPendulumRequest;
  maxwell: MaxwellWheelRequest;
  chaos: DoublePendulumRequest;
  kapitza: KapitzaPendulumRequest;
  waterwheel: WaterWheelRequest;
  foucault: FoucaultPendulumRequest;
  coriolis: CarouselRequest;
  cradle: CradleRequest;
  well: FunnelRequest;
  resonance: ResonanceRackRequest;
  gyroscope: GyroWheelRequest;
  arch: StoneArchRequest;
  chladni: ChladniPlateRequest;
  levitation: LevitationRequest;
  circuit: CircuitRequest;
  plates: PlatesRequest;
  vessel: DrainingVesselRequest;
  leidenfrost: LeidenfrostRequest;
  bounce: BounceRequest;
  overhang: OverhangRequest;
  film: FilmRequest;
  galton: GaltonRequest;
  needle: BuffonNeedleRequest;
  diver: DiverRequest;
  ship: ShipRequest;
  rainbow: RainbowRequest;
  sky: SkyRequest;
  slits: SlitsRequest;
  polarizer: PolarizerSheetRequest;
  contact: ContactTableRequest;
  coffee: CoffeeRequest;
  jet: WaterJetRequest;
  beats: BeatsRequest;
  string: StringCordRequest;
  spring: WilberforceSpringRequest;
  metronomes: MetronomesRequest;
  doppler: DopplerPassRequest;
  buckling: BucklingRulerRequest;
  cage: CageRequest;
  strobe: StrobeRequest;
  pulfrich: PulfrichRequest;
  moire: MoireRequest;
  stirling: StirlingEngineRequest;
  unstir: CouetteRequest;
  convection: ConvectionRequest;
  wheels: SquareWheelRequest;
  rollers: RollerRequest;
  slot: SlotRodRequest;
  brownian: BrownianRequest;
  mirage: MirageRequest;
  kelvin: KelvinDropperRequest;
  rubens: RubensTubeRequest;
  glass: SingingGlassRequest;
  whisper: WhisperDishesRequest;
  shepard: ShepardEnvelopeRequest;
  rijke: RijkeTubeRequest;
  slinky: SlinkyRequest;
  decay: DiceDecayRequest;
  dice: EfronDiceRequest;
  snake: DiceSnakeRequest;
  caustic: CausticRequest;
  kaleidoscope: KaleidoscopeRequest;
  orbit: OrbitCannonRequest;
  reaction: ReactionRequest;
  ring: JumpingRingRequest;
  beam: BeamRequest;
  inductor: InductorRequest;
  lasso: LassoRequest;
  rocket: WaterRocketRequest;
  oloid: OloidRequest;
  bell: WaterBellRequest;
  window: SkyWindowRequest;
  disk: EulerDiskRequest;
  swivel: SwivelRequest;
  pi: PiDateRequest;
  siren: SirenDiscRequest;
  theremin: ThereminRequest;
  mozart: MozartDiceRequest;
  dance: ElectrostaticDanceRequest;
  mill: EdgeMillRequest;
  leonardo: LeonardoBridgeRequest;
  pluck: PluckedStringRequest;
  trapezoid: TrapezoidRequest;
  room: AmesRoomRequest;
  pipes: OrganPipesRequest;
  forks: ForkBalanceRequest;
  moon: MoonWalkerRequest;
  thermal: ThermalSceneRequest;
  bicycle: BicycleExhibitRequest;
  doors: MontyHallRequest;
  album: StickerAlbumRequest;
  egg: BoiledEggRequest;
  forest: ForestFireRequest;
  wander: RandomWalkRequest;
  blindspot: BlindSpotRequest;
  ice: LakeIceRequest;
  guess: CrowdGuessRequest;
  hose: HoseExhibitRequest;
  ferrofluid: FerrofluidDishRequest;
  mask: MaskRequest;
  billiards: BilliardsRequest;
  front: WarmFrontRequest;
  chill: WindChillRequest;
  ramp: RampRequest;
  tiles: TilesRequest;
  launcher: LauncherRequest;
  compass: CompassDiscRequest;
  shadows: ShadowsSceneRequest;
  drum: DrumMembraneRequest;
  cartpole: CartPoleExhibitRequest;
  teacup: TeacupRequest;
  rattleback: RattlebackRequest;
  birthday: BirthdayRequest;
  cloud: CloudChamberRequest;
  couette: TaylorCouetteRequest;
  vowels: VowelsRequest;
  penrose: PenroseRequest;
  conics: ConicsRequest;
  triangles: TrianglesRequest;
  chain: ChainFountainRequest;
  tuningfork: TuningForkRequest;
  xylophone: XylophoneRequest;
  graphite: GraphiteRequest;
  caesar: CaesarRequest;
  vortex: VortexStreetRequest;
  magdeburg: MagdeburgRequest;
  wire: WireRequest;
  whirl: WhirlRequest;
  drain: DrainRequest;
  hover: AirCushionRequest;
  pedal: PedalRequest;
  tablecloth: TableclothRequest;
  pupil: PupilRequest;
  hotspot: HotspotRequest;
  solar: SolarRequest;
  terrella: TerrellaRequest;
  sundial: SundialRequest;
  hermann: HermannRequest;
  depth: DepthRequest;
  echo: EchoTubeRequest;
  ink: InkFractalRequest;
  superconductor: SuperconductorRequest;
  coins: CoinSorterRequest;
  bird: BirdRequest;
  sinking: SinkingPlatformRequest;
  tornado: FireWhirlRequest;
  feel: FeelRequest;
  stack: StackRequest;
  arcs: ArcsRequest;
  piston: PistonRequest;
  ballistic: BallisticRequest;
  dilemma: DilemmaRequest;
  shares: SharesRequest;
  bucket: BucketRequest;
  bottles: BottlesRequest;
  rupert: RupertRequest;
  bubbles: BubblesRequest;
  jump: JumpRequest;
  faraday: FaradayRequest;
  rings: RingsRequest;
  cylinder: CylinderRequest;
  goggles: GogglesRequest;
  spark: SparkRequest;
  pumping: PumpingRequest;
  loop: LoopRequest;
  racket: RacketRequest;
  tippe: TippeRequest;
  blocks: BlocksRequest;
  capstan: CapstanRequest;
  girder: GirderRequest;
  parrondo: ParrondoRequest;
  runs: RunsRequest;
  bimetal: BimetalRequest;
  heatpack: HeatpackRequest;
  vacuum: VacuumRequest;
  acoustic: AcousticRequest;
  catseye: CatseyeRequest;
  stairs: StairsRequest;
  benford: BenfordRequest;
  secretary: SecretaryRequest;
  table: TableRequest;
  spar: SparRequest;
  curie: CurieRequest;
  escapement: EscapementRequest;
  stone: StoneRequest;
  ram: RamRequest;
  bone: BoneRequest;
  tensegrity: TensegrityRequest;
  photometer: PhotometerRequest;
  homopolar: HomopolarRequest;
  bungee: BungeeRequest;
  scale: ScaleRequest;
  clutch: ClutchRequest;
  cat: CatRequest;
  tension: TensionRequest;
  cloak: CloakRequest;
  rubber: RubberRequest;
  predator: PredatorRequest;
  epidemic: EpidemicRequest;
  compost: CompostRequest;
  heart: HeartRequest;
  nerve: NerveRequest;
  ants: AntsRequest;
  scaling: ScalingRequest;
  zebra: ZebraRequest;
  greenhouse: GreenhouseRequest;
  tides: TidesRequest;
  phases: PhasesRequest;
  seasons: SeasonsRequest;
  quake: QuakeRequest;
  sorting: SortingRequest;
  mountain: MountainRequest;
  hanoi: HanoiRequest;
  conway: ConwayRequest;
  lights: LightsRequest;
  hamming: HammingRequest;
  entropy: EntropyRequest;
  keys: KeysRequest;
  eratosthenes: EratosthenesRequest;
  yeast: YeastRequest;
  dose: DoseRequest;
  drift: DriftRequest;
  surfer: SurferRequest;
  sunflower: SunflowerRequest;
  salesman: SalesmanRequest;
  perceptron: PerceptronRequest;
  parallax: ParallaxRequest;
  tsunami: TsunamiRequest;
  glacier: GlacierRequest;
  iceberg: IcebergRequest;
  carbon: CarbonRequest;
  oxygen: OxygenRequest;
  adder: AdderRequest;
  turing: TuringRequest;
  enzyme: EnzymeRequest;
  copies: CopiesRequest;
  peas: PeasRequest;
  moth: MothRequest;
  raindrop: RaindropRequest;
  geyser: GeyserRequest;
  cellar: CellarRequest;
  avalanche: AvalancheRequest;
  lows: LowsRequest;
  thunder: ThunderRequest;
  core: CoreRequest;
  fourcolours: FourColoursRequest;
  primes: PrimesRequest;
  queue: QueueRequest;
  jam: JamRequest;
  queens: QueensRequest;
  halving: HalvingRequest;
  bridges: BridgesRequest;
  barcode: BarcodeRequest;
  pixels: PixelsRequest;
  babble: BabbleRequest;
  flock: FlockRequest;
  waggle: WaggleRequest;
  tree: TreeRequest;
  bat: BatRequest;
  sleep: SleepRequest;
  transit: TransitRequest;
  eye: EyeRequest;
  hawaii: HawaiiRequest;
  retrograde: RetrogradeRequest;
  hubble: HubbleRequest;
  matching: MatchingRequest;
  seats: SeatsRequest;
  tunnel: TunnelRequest;
  electrons: ElectronsRequest;
  bragg: BraggRequest;
  entangled: EntangledRequest;
  voltaic: VoltaicRequest;
  rust: RustRequest;
  electrolysis: ElectrolysisRequest;
  balmer: BalmerRequest;
  photoeffect: PhotoeffectRequest;
  ammonia: AmmoniaRequest;
  titration: TitrationRequest;
  goldfoil: GoldfoilRequest;
  sugarlight: SugarlightRequest;
  glowstick: GlowstickRequest;
  candle: CandleRequest;
  quantumdot: QuantumdotRequest;
  spin: SpinRequest;
  radon: RadonRequest;
  saltice: SalticeRequest;
  packing: PackingRequest;
  laser: LaserRequest;
  photonkey: PhotonkeyRequest;
  osmosis: OsmosisRequest;
  still: StillRequest;
  chromatography: ChromatographyRequest;
  shielding: ShieldingRequest;
  soap: SoapRequest;
  reactor: ReactorRequest;
  binding: BindingRequest;
  iontrap: IontrapRequest;
  polymer: PolymerRequest;
  molecules: MoleculesRequest;
  orbitals: OrbitalsRequest;
  breath: BreathRequest;
  ozone: OzoneRequest;
  soda: SodaRequest;
  limescale: LimescaleRequest;
  oilfilm: OilfilmRequest;
  glow: GlowRequest;
  isomers: IsomersRequest;
  periodic: PeriodicRequest;
  mri: MriRequest;
  buffer: BufferRequest;
  touch: TouchRequest;
  gears: GearsRequest;
  damper: DamperRequest;
  differential: DifferentialRequest;
  planetary: PlanetaryRequest;
  press: PressRequest;
  silence: SilenceRequest;
  pulleys: PulleysRequest;
  washboard: WashboardRequest;
  resistance: ResistanceRequest;
  sodium: SodiumRequest;
  atomclock: AtomclockRequest;
  lung: LungRequest;
  sandpile: SandpileRequest;
  microwave: MicrowaveRequest;
  lock: LockRequest;
  truss: TrussRequest;
  eclipse: EclipseRequest;
  gomboc: GombocRequest;
  windturbine: WindturbineRequest;
  wing: WingRequest;
  camera: CameraRequest;
  gps: GpsRequest;
  reservoir: ReservoirRequest;
  honeycomb: HoneycombRequest;
  heatpump: HeatpumpRequest;
  brakes: BrakesRequest;
  engine: EngineRequest;
  governor: GovernorRequest;
  flywheel: FlywheelRequest;
  uncertainty: UncertaintyRequest;
  shower: ShowerRequest;
  powerline: PowerlineRequest;
  strider: StriderRequest;
  linkage: LinkageRequest;
  gyrocompass: GyrocompassRequest;
  cruising: CruisingRequest;
  rotor: RotorRequest;
  mains: MainsRequest;
  sewing: SewingRequest;
  airbag: AirbagRequest;
  staging: StagingRequest;
  slingshot: SlingshotRequest;
  stroop: StroopRequest;
  choice: ChoiceRequest;
  reverb: ReverbRequest;
  afterimage: AfterimageRequest;
  trebuchet: TrebuchetRequest;
  boomerang: BoomerangRequest;
  dominoes: DominoesRequest;
  hulahoop: HulahoopRequest;
  temperament: TemperamentRequest;
  moonbrake: MoonbrakeRequest;
  locate: LocateRequest;
  waterfall: WaterfallRequest;
  lensing: LensingRequest;
  transistor: TransistorRequest;
  masking: MaskingRequest;
  maze: MazeRequest;
  hologram: HologramRequest;
  phi: PhiRequest;
  worldmap: WorldmapRequest;
  zip: ZipRequest;
  impossible: ImpossibleRequest;
  weber: WeberRequest;
  golfball: GolfballRequest;
  boom: BoomRequest;
  samegrey: SamegreyRequest;
  timbre: TimbreRequest;
  areas: AreasRequest;
  decibel: DecibelRequest;
  hourglass: HourglassRequest;
  pulsar: PulsarRequest;
  sail: SailRequest;
  lightsail: LightsailRequest;
  fusion: FusionRequest;
  bow: BowRequest;
  muscle: MuscleRequest;
  precession: PrecessionRequest;
  sweetspot: SweetspotRequest;
  iceage: IceageRequest;
  lithium: LithiumRequest;
  massspec: MassspecRequest;
  positron: PositronRequest;
  roche: RocheRequest;
  siphon: SiphonRequest;
  regression: RegressionRequest;
  thermos: ThermosRequest;
  nim: NimRequest;
  codon: CodonRequest;
  transformer: TransformerRequest;
  descent: DescentRequest;
  oximeter: OximeterRequest;
  snowflake: SnowflakeRequest;
  quartz: QuartzRequest;
  telescope: TelescopeRequest;
  mobius: MobiusRequest;
  mercury: MercuryRequest;
  nightdark: NightdarkRequest;
  crater: CraterRequest;
  darkmatter: DarkmatterRequest;
  starlife: StarlifeRequest;
  blackhole: BlackholeRequest;
  mars: MarsRequest;
  meteor: MeteorRequest;
  libration: LibrationRequest;
  muon: MuonRequest;
  crystalgrow: CrystalgrowRequest;
  browning: BrowningRequest;
  cabbage: CabbageRequest;
  romer: RomerRequest;
  ropewalk: RopewalkRequest;
  catalyst: CatalystRequest;
  twinkle: TwinkleRequest;
  twist: TwistRequest;
  mobile: MobileRequest;
  comet: CometRequest;
  cepheid: CepheidRequest;
  kirkwood: KirkwoodRequest;
  lagrange: LagrangeRequest;
  wobble: WobbleRequest;
  chirp: ChirpRequest;
  weightless: WeightlessRequest;
  tugofwar: TugofwarRequest;
  millikan: MillikanRequest;
  cherenkov: CherenkovRequest;
  helium: HeliumRequest;
  aberration: AberrationRequest;
  whalesong: WhalesongRequest;
  fireflame: FireflameRequest;
  fluorescence: FluorescenceRequest;
  ultrasound: UltrasoundRequest;
  zircon: ZirconRequest;
  eyesteps: EyestepsRequest;
  lechatelier: LechatelierRequest;
  flamecolour: FlamecolourRequest;
  consonance: ConsonanceRequest;
  polarwater: PolarwaterRequest;
  footbridge: FootbridgeRequest;
  explorer: ExplorerRequest;
  rolling: RollingRequest;
  radio: RadioRequest;
  soundlift: SoundliftRequest;
  yoyo: YoyoRequest;
  vessels: VesselsRequest;
  surface: SurfaceRequest;
  quicksand: QuicksandRequest;
  dam: DamRequest;
  hammer: HammerRequest;
  cricket: CricketRequest;
  mirrormolecule: MirrormoleculeRequest;
  fuelcell: FuelcellRequest;
  concrete: ConcreteRequest;
  changeblind: ChangeblindRequest;
  fovea: FoveaRequest;
  twopoint: TwopointRequest;
  tapping: TappingRequest;
  helicopter: HelicopterRequest;
  hybrid: HybridRequest;
  dyecolour: DyecolourRequest;
  disc: DiscRequest;
  whitering: WhiteringRequest;
  metamer: MetamerRequest;
  misjudge: MisjudgeRequest;
  spiralpass: SpiralpassRequest;
  stm: StmRequest;
  electronmicroscope: ElectronmicroscopeRequest;
  twoways: TwowaysRequest;
  neutrino: NeutrinoRequest;
  straingauge: StraingaugeRequest;
  rfid: RfidRequest;
  daylength: DaylengthRequest;
  countersteer: CountersteerRequest;
  spindryer: SpindryerRequest;
  lasercooling: LasercoolingRequest;
  led: LedRequest;
  hall: HallRequest;
  spinner: SpinnerRequest;
  shrew: ShrewRequest;
  antibody: AntibodyRequest;
  geiger: GeigerRequest;
  lightningrod: LightningrodRequest;
  igloo: IglooRequest;
  loudspeaker: LoudspeakerRequest;
  inrush: InrushRequest;
  maglev: MaglevRequest;
  gecko: GeckoRequest;
  firefly: FireflyRequest;
  heliumvoice: HeliumvoiceRequest;
  copier: CopierRequest;
  churchbell: ChurchbellRequest;
  islands: IslandsRequest;
  clarinet: ClarinetRequest;
  noisewall: NoisewallRequest;
  bowedstring: BowedstringRequest;
  leaf: LeafRequest;
  vote: VoteRequest;
  epicycles: EpicyclesRequest;
  sampling: SamplingRequest;
  qrcode: QrcodeRequest;
  folding: FoldingRequest;
  padlock: PadlockRequest;
  parachute: ParachuteRequest;
  sunspots: SunspotsRequest;
  grover: GroverRequest;
  baseisolation: BaseisolationRequest;
  ticking: TickingRequest;
  bandit: BanditRequest;
  eggcatch: EggcatchRequest;
  asteroid: AsteroidRequest;
  fundy: FundyRequest;
  jetengine: JetengineRequest;
  heatpipe: HeatpipeRequest;
  swell: SwellRequest;
  inductionhob: InductionhobRequest;
  towershape: TowershapeRequest;
  wetbulb: WetbulbRequest;
  foodenergy: FoodenergyRequest;
  forearm: ForearmRequest;
  suspension: SuspensionRequest;
  wellwater: WellwaterRequest;
  meander: MeanderRequest;
  reactionwheel: ReactionwheelRequest;
  cueball: CueballRequest;
  rightangle: RightangleRequest;
  compton: ComptonRequest;
  crane: CraneRequest;
  treewind: TreewindRequest;
  singingsand: SingingsandRequest;
  dunes: DunesRequest;
  balloon: BalloonRequest;
  stoneskip: StoneskipRequest;
  freekick: FreekickRequest;
  curling: CurlingRequest;
  chimneyfall: ChimneyfallRequest;
  missingtone: MissingtoneRequest;
  vinyl: VinylRequest;
  soundbeam: SoundbeamRequest;
  mapleseed: MapleseedRequest;
  frisbee: FrisbeeRequest;
  flashlag: FlashlagRequest;
  shipgyro: ShipgyroRequest;
  shockabsorber: ShockabsorberRequest;
  pagerank: PagerankRequest;
  vformation: VformationRequest;
  rcd: RcdRequest;
  boatlift: BoatliftRequest;
  boatwalk: BoatwalkRequest;
  geostation: GeostationRequest;
  souprace: SoupraceRequest;
  magiceye: MagiceyeRequest;
  sevendigits: SevendigitsRequest;
  darkadapt: DarkadaptRequest;
  darkroom: DarkroomRequest;
  colourblind: ColourblindRequest;
  neckercube: NeckercubeRequest;
  cocktail: CocktailRequest;
  flicker: FlickerRequest;
  ladder: LadderRequest;
  standup: StandupRequest;
  machbands: MachbandsRequest;
  crown: CrownRequest;
  cochlea: CochleaRequest;
  dome: DomeRequest;
  fluteholes: FluteholesRequest;
  pistolshrimp: PistolshrimpRequest;
  silo: SiloRequest;
  nightsound: NightsoundRequest;
  pisa: PisaRequest;
  analemma: AnalemmaRequest;
  moonlanding: MoonlandingRequest;
  whipcrack: WhipcrackRequest;
  aurora: AuroraRequest;
  whitedwarf: WhitedwarfRequest;
  spacejunk: SpacejunkRequest;
  radiodish: RadiodishRequest;
  solder: SolderRequest;
  thermalbridge: ThermalbridgeRequest;
  heatshield: HeatshieldRequest;
  pianostretch: PianostretchRequest;
  spaceelevator: SpaceelevatorRequest;
  redmoon: RedmoonRequest;
  superglue: SuperglueRequest;
  smokealarm: SmokealarmRequest;
  haircurl: HaircurlRequest;
  softener: SoftenerRequest;
  iondrive: IondriveRequest;
  diaper: DiaperRequest;
  oceanacid: OceanacidRequest;
  firehose: FirehoseRequest;
  ketchup: KetchupRequest;
  pelton: PeltonRequest;
  steel: SteelRequest;
  vulcanise: VulcaniseRequest;
  forceplate: ForceplateRequest;
  chocolate: ChocolateRequest;
  popcorn: PopcornRequest;
  climbingrope: ClimbingropeRequest;
  claycooler: ClaycoolerRequest;
  pressurecooker: PressurecookerRequest;
  penguins: PenguinsRequest;
  lakefreeze: LakefreezeRequest;
  chimneydraft: ChimneydraftRequest;
  condensate: CondensateRequest;
  fogmirror: FogmirrorRequest;
  flutter: FlutterRequest;
  xraytube: XraytubeRequest;
  betadecay: BetadecayRequest;
  oklo: OkloRequest;
  quantumdice: QuantumdiceRequest;
  domains: DomainsRequest;
  gravitypendulum: GravitypendulumRequest;
  seismometer: SeismometerRequest;
  coffeespill: CoffeespillRequest;
  fmradio: FmradioRequest;
  defib: DefibRequest;
  editdistance: EditdistanceRequest;
  bayestest: BayestestRequest;
  countercurrent: CountercurrentRequest;
  foehn: FoehnRequest;
  ruin: RuinRequest;
  knots: KnotsRequest;
  wheelie: WheelieRequest;
  electriceel: ElectriceelRequest;
  fingerball: FingerballRequest;
  tonethroughnoise: TonethroughnoiseRequest;
  singersformant: SingersformantRequest;
  implant: ImplantRequest;
  docking: DockingRequest;
  tetherball: TetherballRequest;
  cycloidpendulum: CycloidpendulumRequest;
  soundflash: SoundflashRequest;
  despin: DespinRequest;
  earthbulge: EarthbulgeRequest;
  spinlaunch: SpinlaunchRequest;
  bowlinghook: BowlinghookRequest;
  falseclimb: FalseclimbRequest;
  carballoon: CarballoonRequest;
  bikedynamo: BikedynamoRequest;
  aeolian: AeolianRequest;
  chalksqueak: ChalksqueakRequest;
  thermocouple: ThermocoupleRequest;
  timpani: TimpaniRequest;
  gong: GongRequest;
  recuperation: RecuperationRequest;
  somersault: SomersaultRequest;
  toast: ToastRequest;
  einsteindehaas: EinsteindehaasRequest;
  sizeweight: SizeweightRequest;
  chilli: ChilliRequest;
  megaphone: MegaphoneRequest;
  thedress: ThedressRequest;
  contrastchart: ContrastchartRequest;
  equalloud: EqualloudRequest;
  sunsync: SunsyncRequest;
  neptune: NeptuneRequest;
  weighearth: WeighearthRequest;
  candlesync: CandlesyncRequest;
  leapyear: LeapyearRequest;
  hattile: HattileRequest;
  motionsilence: MotionsilenceRequest;
  crowding: CrowdingRequest;
  followinggaze: FollowinggazeRequest;
  moonresonance: MoonresonanceRequest;
  perihelion: PerihelionRequest;
  cosmicglow: CosmicglowRequest;
  neutronstar: NeutronstarRequest;
  moseley: MoseleyRequest;
  fpu: FpuRequest;
  superball: SuperballRequest;
  moonmirror: MoonmirrorRequest;
  mirrorswap: MirrorswapRequest;
  concerthall: ConcerthallRequest;
  bolas: BolasRequest;
  spacethrow: SpacethrowRequest;
  weighinorbit: WeighinorbitRequest;
  uraniumpellet: UraniumpelletRequest;
  fleajump: FleajumpRequest;
  expandingspace: ExpandingspaceRequest;
  vocalfolds: VocalfoldsRequest;
  smog: SmogRequest;
  leanoff: LeanoffRequest;
  wallrider: WallriderRequest;
  packets: PacketsRequest;
  photochrom: PhotochromRequest;
  greenflash: GreenflashRequest;
  sunsetlate: SunsetlateRequest;
  cablestay: CablestayRequest;
  countatoms: CountatomsRequest;
  faintsmell: FaintsmellRequest;
  randomparking: RandomparkingRequest;
  eightrules: EightrulesRequest;
  tiredbattery: TiredbatteryRequest;
  lavalamp: LavalampRequest;
  slipstream: SlipstreamRequest;
  poissonrain: PoissonrainRequest;
  spamfilter: SpamfilterRequest;
  oneminute: OneminuteRequest;
  wrongpresent: WrongpresentRequest;
  greystrip: GreystripRequest;
  databump: DatabumpRequest;
  fingerprint: FingerprintRequest;
  tyrepressure: TyrepressureRequest;
  hollowwire: HollowwireRequest;
  coolingfins: CoolingfinsRequest;
  coolingtower: CoolingtowerRequest;
  flush: FlushRequest;
  chimneyspiral: ChimneyspiralRequest;
  sextant: SextantRequest;
  sunoven: SunovenRequest;
  coolroof: CoolroofRequest;
  invisibleink: InvisibleinkRequest;
  bicyclegears: BicyclegearsRequest;
  antikythera: AntikytheraRequest;
  marsday: MarsdayRequest;
  chandler: ChandlerRequest;
  smallworld: SmallworldRequest;
  bikecomputer: BikecomputerRequest;
  oceancurrent: OceancurrentRequest;
  migrationbird: MigrationbirdRequest;
  drake: DrakeRequest;
  glassbreak: GlassbreakRequest;
  doorbell: DoorbellRequest;
  rulerbuzz: RulerbuzzRequest;
  watchbalance: WatchbalanceRequest;
  wavepower: WavepowerRequest;
  flag: FlagRequest;
  soliton: SolitonRequest;
  shipwake: ShipwakeRequest;
  electricfence: ElectricfenceRequest;
  flamefridge: FlamefridgeRequest;
  squid: SquidRequest;
  elephantcall: ElephantcallRequest;
  starspectrum: StarspectrumRequest;
  starcolour: StarcolourRequest;
  ropewave: RopewaveRequest;
  stadiumwave: StadiumwaveRequest;
  antenna: AntennaRequest;
  upwelling: UpwellingRequest;
  cellsize: CellsizeRequest;
  plasticsort: PlasticsortRequest;
  dnathread: DnathreadRequest;
  downjacket: DownjacketRequest;
  retainingwall: RetainingwallRequest;
  liftweight: LiftweightRequest;
  hummingbird: HummingbirdRequest;
  landslide: LandslideRequest;
  zeeman: ZeemanRequest;
  heavywater: HeavywaterRequest;
  indigo: IndigoRequest;
  handwarmer: HandwarmerRequest;
  beerfoam: BeerfoamRequest;
  welding: WeldingRequest;
  wifihole: WifiholeRequest;
  stepvoltage: StepvoltageRequest;
  cyclotron: CyclotronRequest;
  troxler: TroxlerRequest;
  pointwalker: PointwalkerRequest;
  ventriloquist: VentriloquistRequest;
  forgetting: ForgettingRequest;
  precedence: PrecedenceRequest;
  overtonesing: OvertonesingRequest;
  hearingage: HearingageRequest;
  twostreams: TwostreamsRequest;
  attentionblink: AttentionblinkRequest;
  starcover: StarcoverRequest;
  oberth: OberthRequest;
  frets: FretsRequest;
  trumpet: TrumpetRequest;
  cupphone: CupphoneRequest;
  gasspeeds: GasspeedsRequest;
  gasthermometer: GasthermometerRequest;
  krakatoa: KrakatoaRequest;
  easter: EasterRequest;
  twelvecoins: TwelvecoinsRequest;
  cicadas: CicadasRequest;
  hundredprisoners: HundredprisonersRequest;
  diamond: DiamondRequest;
  quantumzeno: QuantumzenoRequest;
  bakingpowder: BakingpowderRequest;
  condensing: CondensingRequest;
  juggling: JugglingRequest;
  highjump: HighjumpRequest;
  karate: KarateRequest;
  thirdtone: ThirdtoneRequest;
  pluckpoint: PluckpointRequest;
  centrifuge: CentrifugeRequest;
  soapboat: SoapboatRequest;
  waterstrider: WaterstriderRequest;
  submarine: SubmarineRequest;
  tidalpower: TidalpowerRequest;
  hydrogenstore: HydrogenstoreRequest;
  firstgirl: FirstgirlRequest;
  heavywall: HeavywallRequest;
  warmrock: WarmrockRequest;
  bandgap: BandgapRequest;
  drawers: DrawersRequest;
  screwthread: ScrewthreadRequest;
  boltstretch: BoltstretchRequest;
  bonfire: BonfireRequest;
  phonebooks: PhonebooksRequest;
  ashcloud: AshcloudRequest;
  stairclimb: StairclimbRequest;
  steamburn: SteamburnRequest;
  crust: CrustRequest;
  writingdoll: WritingdollRequest;
  curvedtrack: CurvedtrackRequest;
  gaslimits: GaslimitsRequest;
  mpemba: MpembaRequest;
  ignition: IgnitionRequest;
  stutterbrake: StutterbrakeRequest;
  conveyor: ConveyorRequest;
  missingpiece: MissingpieceRequest;
  blinkers: BlinkersRequest;
  taxinumbers: TaxinumbersRequest;
  recommender: RecommenderRequest;
  stpetersburg: StpetersburgRequest;
  gasgenerator: GasgeneratorRequest;
  smokefilter: SmokefilterRequest;
  supercooling: SupercoolingRequest;
  simpson: SimpsonRequest;
  zeroknowledge: ZeroknowledgeRequest;
  pitchfinder: PitchfinderRequest;
  glancecount: GlancecountRequest;
  driftillusion: DriftillusionRequest;
  railwheel: RailwheelRequest;
  spinhabitat: SpinhabitatRequest;
  gravitytunnel: GravitytunnelRequest;
  dizzy: DizzyRequest;
  banana: BananaRequest;
  seiche: SeicheRequest;
  bubbleraft: BubbleraftRequest;
  jelly: JellyRequest;
  planeholes: PlaneholesRequest;
  silver: SilverRequest;
  franckhertz: FranckhertzRequest;
  windowglass: WindowglassRequest;
  melting: MeltingRequest;
  dryice: DryiceRequest;
  teleportation: TeleportationRequest;
  maxwelldemon: MaxwelldemonRequest;
  io: IoRequest;
  startrails: StartrailsRequest;
  findred: FindredRequest;
  trackballs: TrackballsRequest;
  barberpole: BarberpoleRequest;
  streetpainting: StreetpaintingRequest;
  illusorytriangle: IllusorytriangleRequest;
  birdwire: BirdwireRequest;
  solarstorm: SolarstormRequest;
  rubblepile: RubblepileRequest;
  mentalrotation: MentalrotationRequest;
  rulerdrop: RulerdropRequest;
  flashcharge: FlashchargeRequest;
  cableecho: CableechoRequest;
  waterhammer: WaterhammerRequest;
  fanboat: FanboatRequest;
  bloodflow: BloodflowRequest;
  lakeice: LakeiceRequest;
  piezolighter: PiezolighterRequest;
  stereo: StereoRequest;
  dtmf: DtmfRequest;
  guitarpickup: GuitarpickupRequest;
  dimmer: DimmerRequest;
  aluminium: AluminiumRequest;
  teslacoil: TeslacoilRequest;
  dram: DramRequest;
  ionwind: IonwindRequest;
  goldilocks: GoldilocksRequest;
  goldorigin: GoldoriginRequest;
  knucklecrack: KnucklecrackRequest;
  adaptivemirror: AdaptivemirrorRequest;
  airless: AirlessRequest;
  jetlag: JetlagRequest;
  elnino: ElninoRequest;
  decaychain: DecaychainRequest;
  glugging: GluggingRequest;
  carbondioxide: CarbondioxideRequest;
  mayonnaise: MayonnaiseRequest;
  activecarbon: ActivecarbonRequest;
  matchstick: MatchstickRequest;
  wineglass: WineglassRequest;
  seawater: SeawaterRequest;
  forecast: ForecastRequest;
  buswait: BuswaitRequest;
  picturenails: PicturenailsRequest;
  cardhouse: CardhouseRequest;
  parking: ParkingRequest;
  secretshare: SecretshareRequest;
  fridgeopen: FridgeopenRequest;
  tictactoe: TictactoeRequest;
  hurricane: HurricaneRequest;
  echosounder: EchosounderRequest;
  golfswing: GolfswingRequest;
  microphone: MicrophoneRequest;
  eggspin: EggspinRequest;
  kettlewhistle: KettlewhistleRequest;
  moonillusion: MoonillusionRequest;
  gyrocar: GyrocarRequest;
  hammerthrow: HammerthrowRequest;
  trampoline: TrampolineRequest;
  whichthread: WhichthreadRequest;
  sprinkler: SprinklerRequest;
  steppermotor: SteppermotorRequest;
  staircaseswitch: StaircaseswitchRequest;
  tubelight: TubelightRequest;
  electroplating: ElectroplatingRequest;
  threephase: ThreephaseRequest;
  flashmemory: FlashmemoryRequest;
  ecg: EcgRequest;
  fuse: FuseRequest;
  supercapacitor: SupercapacitorRequest;
  peltier: PeltierRequest;
  kettlesong: KettlesongRequest;
  stethoscope: StethoscopeRequest;
  harddisk: HarddiskRequest;
  iodineclock: IodineclockRequest;
  coffeering: CoffeeringRequest;
  decaf: DecafRequest;
  sofa: SofaRequest;
  clothesline: ClotheslineRequest;
  lottery: LotteryRequest;
  coastline: CoastlineRequest;
  routefinder: RoutefinderRequest;
  tesseract: TesseractRequest;
  rollingshutter: RollingshutterRequest;
  rainwindow: RainwindowRequest;
  tentpeg: TentpegRequest;
  spacefill: SpacefillRequest;
  longrail: LongrailRequest;
  cdrainbow: CdrainbowRequest;
  halo: HaloRequest;
  saturnrings: SaturnringsRequest;
  glory: GloryRequest;
  canedge: CanedgeRequest;
  ebbinghaus: EbbinghausRequest;
  goldenratio: GoldenratioRequest;
  topspin: TopspinRequest;
  hiddenplanet: HiddenplanetRequest;
  blockchain: BlockchainRequest;
  ballbearing: BallbearingRequest;
  papertowel: PapertowelRequest;
  picketfence: PicketfenceRequest;
  flettner: FlettnerRequest;
  discusthrow: DiscusthrowRequest;
  longjump: LongjumpRequest;
  hydrogenline: HydrogenlineRequest;
  spraycan: SpraycanRequest;
  wordlist: WordlistRequest;
  wordvectors: WordvectorsRequest;
  kitefly: KiteflyRequest;
  magicmug: MagicmugRequest;
  earpop: EarpopRequest;
  doorcloser: DoorcloserRequest;
  sugarcurve: SugarcurveRequest;
  eggwhite: EggwhiteRequest;
  dough: DoughRequest;
  sauerkraut: SauerkrautRequest;
  doorviewer: DoorviewerRequest;
  flytrap: FlytrapRequest;
  lookback: LookbackRequest;
  kochisland: KochislandRequest;
  splittune: SplittuneRequest;
  metaldetector: MetaldetectorRequest;
  overshootdot: OvershootdotRequest;
  bombtest: BombtestRequest;
  chaosgame: ChaosgameRequest;
  origami: OrigamiRequest;
  layerprint: LayerprintRequest;
  randomplayer: RandomplayerRequest;
  oilwave: OilwaveRequest;
  fourdegrees: FourdegreesRequest;
  weighsun: WeighsunRequest;
  hailstone: HailstoneRequest;
  snowball: SnowballRequest;
  vanishingdots: VanishingdotsRequest;
  fastestslide: FastestslideRequest;
  honeycoil: HoneycoilRequest;
  numberlock: NumberlockRequest;
  permafrost: PermafrostRequest;
  gaussgun: GaussgunRequest;
  headon: HeadonRequest;
  hibernate: HibernateRequest;
  rectifier: RectifierRequest;
  knothold: KnotholdRequest;
  clingballoon: ClingballoonRequest;
  smallvillages: SmallvillagesRequest;
  friendsfriends: FriendsfriendsRequest;
  herdimmunity: HerdimmunityRequest;
  warmcity: WarmcityRequest;
  escalator: EscalatorRequest;
  bankedcurve: BankedcurveRequest;
  eulersolid: EulersolidRequest;
  edgedetect: EdgedetectRequest;
  archimedes: ArchimedesRequest;
  wirelesscharge: WirelesschargeRequest;
  fireworks: FireworksRequest;
  groupwave: GroupwaveRequest;
  distantthunder: DistantthunderRequest;
  halfmoon: HalfmoonRequest;
  mousefall: MousefallRequest;
  hammernail: HammernailRequest;
  autopilot: AutopilotRequest;
  cablereel: CablereelRequest;
  noglare: NoglareRequest;
  upwardstem: UpwardstemRequest;
  atommilk: AtommilkRequest;
  tapbeads: TapbeadsRequest;
  pinhole: PinholeRequest;
  lumens: LumensRequest;
  dustcyclone: DustcycloneRequest;
  plumbline: PlumblineRequest;
  robotarm: RobotarmRequest;
  lotus: LotusRequest;
  butterflyeffect: ButterflyeffectRequest;
  bicyclepump: BicyclepumpRequest;
  earbones: EarbonesRequest;
  batterycar: BatterycarRequest;
  deathspiral: DeathspiralRequest;
  firstnumber: FirstnumberRequest;
  gammaspec: GammaspecRequest;
  binarycards: BinarycardsRequest;
  polling: PollingRequest;
  hundredflood: HundredfloodRequest;
  mandelbrot: MandelbrotRequest;
  threeflips: ThreeflipsRequest;
  turnedice: TurnediceRequest;
  twotasks: TwotasksRequest;
  rulercompass: RulercompassRequest;
  riverstones: RiverstonesRequest;
  doorhandle: DoorhandleRequest;
  horsecart: HorsecartRequest;
  creakingdoor: CreakingdoorRequest;
  kidney: KidneyRequest;
  speedyvoice: SpeedyvoiceRequest;
  patina: PatinaRequest;
  crackedglass: CrackedglassRequest;
  glasstear: GlasstearRequest;
  glassmaking: GlassmakingRequest;
  wedge: WedgeRequest;
  outfielder: OutfielderRequest;
  freethrow: FreethrowRequest;
  seasalt: SeasaltRequest;
  shunting: ShuntingRequest;
  numbersound: NumbersoundRequest;
  nylonrope: NylonropeRequest;
  sauna: SaunaRequest;
  potlid: PotlidRequest;
  polevault: PolevaultRequest;
  risingland: RisinglandRequest;
  ringingearth: RingingearthRequest;
  baton: BatonRequest;
  standbypower: StandbypowerRequest;
  fermisea: FermiseaRequest;
  giantatom: GiantatomRequest;
  roundabout: RoundaboutRequest;
  exitcrowd: ExitcrowdRequest;
  moonface: MoonfaceRequest;
  neutronbrake: NeutronbrakeRequest;
  collider: ColliderRequest;
  jumpoff: JumpoffRequest;
  giantswing: GiantswingRequest;
  motojump: MotojumpRequest;
  skijump: SkijumpRequest;
  leaningcoin: LeaningcoinRequest;
  wheelbarrow: WheelbarrowRequest;
  ollie: OllieRequest;
  spinningplate: SpinningplateRequest;
  buckywave: BuckywaveRequest;
  propeller: PropellerRequest;
  chairoplane: ChairoplaneRequest;
  contrail: ContrailRequest;
  magnetswitch: MagnetswitchRequest;
  electromagnet: ElectromagnetRequest;
  rocketequation: RocketequationRequest;
  revolvingdoor: RevolvingdoorRequest;
  liquefaction: LiquefactionRequest;
  snowshoe: SnowshoeRequest;
  corrugated: CorrugatedRequest;
  eggstrength: EggstrengthRequest;
  billionbeats: BillionbeatsRequest;
  impactodds: ImpactoddsRequest;
  camouflage: CamouflageRequest;
  icecream: IcecreamRequest;
  memorywire: MemorywireRequest;
  twentytests: TwentytestsRequest;
  pegboard: PegboardRequest;
  riverwave: RiverwaveRequest;
  percolate: PercolateRequest;
  badrandom: BadrandomRequest;
  rockpaper: RockpaperRequest;
  howmuchbet: HowmuchbetRequest;
  shortestflight: ShortestflightRequest;
  vinegaregg: VinegareggRequest;
  ruby: RubyRequest;
  missingsquare: MissingsquareRequest;
  wholewords: WholewordsRequest;
  corkpop: CorkpopRequest;
  stoutbubbles: StoutbubblesRequest;
  pythagoras: PythagorasRequest;
  ropeearth: RopeearthRequest;
  meteorradiant: MeteorradiantRequest;
  highestmountain: HighestmountainRequest;
  lightmill: LightmillRequest;
  glassfibre: GlassfibreRequest;
  cutdiamond: CutdiamondRequest;
  seashell: SeashellRequest;
  lighthouse: LighthouseRequest;
  galaxyspiral: GalaxyspiralRequest;
  pianoanswers: PianoanswersRequest;
  voronoi: VoronoiRequest;
  perioddoubling: PerioddoublingRequest;
  musicbox: MusicboxRequest;
  polereversal: PolereversalRequest;
  newtonprism: NewtonprismRequest;
  hashing: HashingRequest;
  squidjet: SquidjetRequest;
  bullroarer: BullroarerRequest;
  feedbackhowl: FeedbackhowlRequest;
  treerings: TreeringsRequest;
  cloudcharge: CloudchargeRequest;
  granitefountain: GranitefountainRequest;
  causality: CausalityRequest;
  quorum: QuorumRequest;
  evensexes: EvensexesRequest;
  valleyfog: ValleyfogRequest;
  greenleaf: GreenleafRequest;
  morpho: MorphoRequest;
  cloudform: CloudformRequest;
  shotput: ShotputRequest;
  lightcogwheel: LightcogwheelRequest;
  candlepower: CandlepowerRequest;
  eyejump: EyejumpRequest;
  cardanjoint: CardanjointRequest;
  airhockeyspin: AirhockeyspinRequest;
  roast: RoastRequest;
  upsidedownface: UpsidedownfaceRequest;
  brokenline: BrokenlineRequest;
  antimatter: AntimatterRequest;
  bloodtype: BloodtypeRequest;
  inkthread: InkthreadRequest;
  password: PasswordRequest;
  dancingpair: DancingpairRequest;
  capturefish: CapturefishRequest;
  boubakiki: BoubakikiRequest;
  brazilnut: BrazilnutRequest;
  spirograph: SpirographRequest;
  gunshot: GunshotRequest;
  delayedrover: DelayedroverRequest;
  drone: DroneRequest;
  sudoku: SudokuRequest;
  basaltcolumns: BasaltcolumnsRequest;
  corridor: CorridorRequest;
  dambreak: DambreakRequest;
  firewheel: FirewheelRequest;
  paperplane: PaperplaneRequest;
  paperclip: PaperclipRequest;
  triplepoint: TriplepointRequest;
  liquidnitrogen: LiquidnitrogenRequest;
  movingtrain: MovingtrainRequest;
  levers: LeversRequest;
  steamlocomotive: SteamlocomotiveRequest;
  hydrometer: HydrometerRequest;
  enigma: EnigmaRequest;
  fourweights: FourweightsRequest;
  meter_range_a: number;
  settle_s: number;
  spinup: SpinupRequest;
  didgeridoo: DidgeridooRequest;
  trickroping: TrickropingRequest;
  loopingpendulum: LoopingpendulumRequest;
  papersize: PapersizeRequest;
  shortestnet: ShortestnetRequest;
  diabolo: DiaboloRequest;
  spacegyros: SpacegyrosRequest;
  xrayvision: XrayvisionRequest;
  lightstring: LightstringRequest;
  liftsafety: LiftsafetyRequest;
  spidersilk: SpidersilkRequest;
  rowingboat: RowingboatRequest;
  carpet: CarpetRequest;
  applause: ApplauseRequest;
  emptyforce: EmptyforceRequest;
  magicnuclei: MagicnucleiRequest;
  atomhop: AtomhopRequest;
  superheavy: SuperheavyRequest;
  dropjet: DropjetRequest;
  freereturn: FreereturnRequest;
  stackedballs: StackedballsRequest;
  deadball: DeadballRequest;
  pairmaking: PairmakingRequest;
  fallinglight: FallinglightRequest;
  fallingapple: FallingappleRequest;
  silentchain: SilentchainRequest;
  microscopelimit: MicroscopelimitRequest;
  nuclearbattery: NuclearbatteryRequest;
  rollingtyre: RollingtyreRequest;
  bubblecolours: BubblecoloursRequest;
  graphene: GrapheneRequest;
  fishbladder: FishbladderRequest;
  craneload: CraneloadRequest;
  woodpecker: WoodpeckerRequest;
  hairraiser: HairraiserRequest;
  shakerfeed: ShakerfeedRequest;
  tumbledryer: TumbledryerRequest;
  firewalk: FirewalkRequest;
  faradaywaves: FaradaywavesRequest;
  stallcurrent: StallcurrentRequest;
  winterrange: WinterrangeRequest;
  backspinhoop: BackspinhoopRequest;
  swingingmasses: SwingingmassesRequest;
  magnetpendulum: MagnetpendulumRequest;
  lidar: LidarRequest;
  buttress: ButtressRequest;
  protonmass: ProtonmassRequest;
  tanker: TankerRequest;
  slipperyice: SlipperyiceRequest;
  blocktower: BlocktowerRequest;
  birdduet: BirdduetRequest;
  blackout: BlackoutRequest;
  chemgarden: ChemgardenRequest;
  zipper: ZipperRequest;
  magnitude: MagnitudeRequest;
  venusphases: VenusphasesRequest;
}

/** The engine's `Setup` (`robot_kinematics.py`) and the page's start: the two links, cm, the cup's place seen from the shoulder, cm, who
 *  sets the joints, on which side the elbow lies, and the reader's own two angles, degrees. No route: the page asks the port
 *  (`simulate/robotarm.ts`). */
export interface RobotarmRequest {
  upper_cm: number;
  fore_cm: number;
  x_cm: number;
  y_cm: number;
  who: "you" | "arm";
  side: "left" | "right";
  shoulder_deg: number;
  elbow_deg: number;
}

/** The engine's `Setup` (`head_on_crash.py`) and the page's start: the masses, kg, and speeds, km/h, of the reader's car and of what
 *  comes the other way, and the speed of the same car against a wall. No route: the page asks the port (`simulate/headon.ts`). */
export interface HeadonRequest {
  own_kg: number;
  other_kg: number;
  own_kmh: number;
  other_kmh: number;
  wall_kmh: number;
}
/** The engine's `Setup` (`hitch_friction.py`) and the page's start: a hitch or only turns, the friction of rope on post, the
 *  rope's and the post's diameters, mm, the load and the hand at the free end, N. No route: the page asks the port
 *  (`simulate/knothold.ts`). */
export interface KnotholdRequest {
  way: "hitch" | "turns";
  friction: number;
  rope_mm: number;
  post_mm: number;
  load_n: number;
  hand_n: number;
}

/** The engine's `Setup` (`convolution_filter.py`) and the page's start: the picture, the noise on it, the nine weights row by row and
 *  the divisor, and the pixel looked at, counted from 0. No route: the page asks the port (`simulate/edgedetect.ts`). */
export interface EdgedetectRequest {
  picture: "house" | "disc" | "sharp" | "soft";
  noise: number;
  weights: number[];
  divisor: number;
  x: number;
  y: number;
}

/** The engine's `Setup` (`thaw_depth.py`) and the page's start: the soil, the air's mean over the year and how far summer and winter
 *  lie from it, and the share of the winter's cold that the snow lets through. No route: the page asks the port
 *  (`simulate/permafrost.ts`). */
export interface PermafrostRequest {
  soil: "peat" | "silt" | "gravel";
  mean_c: number;
  swing_c: number;
  through: number;
}

/** The engine's `Setup` (`combination_lock.py`) and the page's start: the wheels, the positions on each, whether the lock answers
 *  for all at once or for each, the seconds a try takes, and the seed its number is drawn from. No route: the page asks the port
 *  (`simulate/numberlock.ts`). */
export interface NumberlockRequest {
  wheels: number;
  positions: number;
  way: "whole" | "wheels";
  try_s: number;
  seed: number;
}

/** The engine's `Setup` (`representational_momentum.py`) and the page's start: how many picture widths away one sits, the dot's
 *  speed, percent of the width a second, how long it runs on, ms, and the scatter of the model's pointing, percent of the
 *  width. No route: the page asks the port (`simulate/overshootdot.ts`). */
export interface OvershootdotRequest {
  widths_away: number;
  speed_pct_s: number;
  run_on_ms: number;
  scatter_pct: number;
}

/** The engine's `Jumper` (`trampoline.py`) and the page's start: the mass, kg, how much the legs stretch, m, when in the contact, from
 *  0 to 1, the share a bounce loses and the first fall's height, m. No route: the page asks the port (`simulate/trampoline.ts`). */
export interface TrampolineRequest {
  mass_kg: number;
  stretch_m: number;
  moment: number;
  loss: number;
  first_m: number;
}

/** The engine's `Pull` (`two_threads.py`) and the page's start: the thread, how long the hand takes to the force that snaps it, s, the
 *  ball's mass, kg, and each thread's length, m. No route: the page asks the port (`simulate/whichthread.ts`). */
export interface WhichthreadRequest {
  thread: "sewing" | "fishing";
  pull_s: number;
  mass_kg: number;
  length_m: number;
}

/** The engine's `Throw` (`hammer_throw.py`) and the page's start: the hammer, the thrower, kg, the ball's circle, m, its speed
 *  as it is let go, m/s, the turns and the angle it is let go at, degrees. No route: the page asks the port
 *  (`simulate/hammerthrow.ts`). */
export interface HammerthrowRequest {
  hammer: "men" | "women";
  thrower_kg: number;
  radius_m: number;
  release_ms: number;
  turns: number;
  angle_deg: number;
}

/** The engine's `Swing` (`golf_swing.py`) and the page's start: the angle between arms and club, degrees, the shoulders' torque
 *  and the wrists' push, N·m, and the arms' turn from which on they push, degrees. No route: the page asks the port
 *  (`simulate/golfswing.ts`). */
export interface GolfswingRequest {
  cock_deg: number;
  shoulder_nm: number;
  push_nm: number;
  push_from_deg: number;
}

/** The engine's `Drive` (`gyro_car.py`) and the page's start: what holds the wheel's frame; the wheel's speed, turns a minute; the
 *  motor's push by the car's lean and by the wheel's tip, N·m a degree; the brake, N·m·s; the load on the running board, kg.
 *  No route: the page asks the port (`simulate/gyrocar.ts`). */
export interface GyrocarRequest {
  frame: "locked" | "free" | "driven";
  spin_rpm: number;
  push_nm_deg: number;
  centre_nm_deg: number;
  brake_nms: number;
  load_kg: number;
}

/** The engine's `Setup` (`stepper_motor.py`) and the page's start: how the windings are switched, full steps a second, whether
 *  it speeds up and slows down, the head's mass, kg, and the pull backwards, N. No route: the page asks the port
 *  (`simulate/steppermotor.ts`). */
export interface SteppermotorRequest {
  drive: "full" | "half" | "micro";
  rate: number;
  ramp: boolean;
  mass_kg: number;
  pull_n: number;
}

/** The engine's `Setup` (`supercapacitor.py`) and the page's start: whether both stores are filled or drained, and at what
 *  power, W. No route: the page asks the port (`simulate/supercapacitor.ts`). */
export interface SupercapacitorRequest {
  task: "fill" | "drain";
  power_w: number;
}

/** The engine's `Setup` (`blowing_fuse.py`) and the page's start: the wire's diameter, mm, the cable's copper, mm², and the
 *  current, A. No route: the page asks the port (`simulate/fuse.ts`). */
export interface FuseRequest {
  wire_mm: number;
  cable_mm2: 1.5 | 2.5;
  current_a: number;
}

/** The engine's `Setup` (`molecular_speeds.py`) and the page's start: the gas, its temperature, °C, from how many times the
 *  mean speed a molecule counts as fast, how the balls start, and which start is drawn. No route: the page asks the port
 *  (`simulate/gasspeeds.ts`). */
export interface GasspeedsRequest {
  gas: "hydrogen" | "helium" | "nitrogen" | "oxygen" | "carbon_dioxide" | "xenon";
  temperature_c: number;
  limit: number;
  start: "equal" | "few";
  seed: number;
}

/** The engine's `Setup` (`peltier_cooler.py`) and the page's start: the current, A, the load on the cold plate, W, and the
 *  heat sink, K/W. No route: the page asks the port (`simulate/peltier.ts`). */
export interface PeltierRequest {
  current_a: number;
  load_w: number;
  sink_k_w: number;
}

/** The engine's `Setup` (`simmering_kettle.py`) and the page's start: the kettle's power, W, how wide a bubble leaves its
 *  plate, mm, and the water, °C. No route: the page asks the port (`simulate/kettlesong.ts`). */
export interface KettlesongRequest {
  power_w: number;
  bubble_mm: number;
  water_c: number;
}

/** The engine's `Setup` (`hard_disk.py`) and the page's start: the pieces 100 MB lie in, the part of the disc in use, %, and the
 *  head's height, nm. No route: the page asks the port (`simulate/harddisk.ts`). */
export interface HarddiskRequest {
  pieces: number;
  used_percent: number;
  height_nm: number;
}

/** The engine's `Sounding` (`sea_sounding.py`) and the page's start: the ground; the plain's depth, m; the beam's full
 *  width, degrees; the water's warmth on top, °C; its salt, parts per thousand; the ship's place, in depths of the plain;
 *  the slope, degrees. No route: the page asks the port (`simulate/echosounder.ts`). */
export interface EchosounderRequest {
  ground: "trough" | "mount" | "slope";
  depth_m: number;
  beam_deg: number;
  surface_c: number;
  salt: number;
  place: number;
  tilt_deg: number;
}
/** The engine's `Storm` (`hurricane_eye.py`) and the page's start: the latitude, degrees; how deep the low is, hPa; the
 *  drag coefficient, thousandths; how far out the ring of air starts, km; the sea, °C. No route: the page asks the port
 *  (`simulate/hurricane.ts`). */
export interface HurricaneRequest {
  latitude_deg: number;
  low_hpa: number;
  drag: number;
  start_km: number;
  sea_c: number;
}

/** The engine's `Push` (`reverse_osmosis.py`) and the page's start: the water's salt, g/L, the pressure, bar, and whether the
 *  brine's pressure is used again. No route: the page asks the port (`simulate/seawater.ts`). */
export interface SeawaterRequest {
  salt_g_l: number;
  pressure_bar: number;
  exchanger: boolean;
}

/** The engine's `Flash` (`camera_flash.py`) and the page's start: the capacitor, the voltage it is filled to, the power that
 *  fills it, the resistance of the lit tube, and how long it has been charging. No route: the page asks the port
 *  (`simulate/flashcharge.ts`). */
export interface FlashchargeRequest {
  capacitance_uf: number;
  volts: number;
  power_w: number;
  tube_ohm: number;
  waited_s: number;
}

/** The engine's `Memory` (`dram_refresh.py`) and the page's start: whether the memory has power, how often every row is
 *  refreshed, s, and its temperature, °C. No route: the page asks the port (`simulate/dram.ts`). */
export interface DramRequest {
  power: boolean;
  interval_s: number;
  temperature_c: number;
}

/** The engine's `Dimmer` (`phase_dimmer.py`) and the page's start: how much of each half wave is blocked, degrees, whether its
 *  beginning or its end, and how slowly the light follows, ms. No route: the page asks the port (`simulate/dimmer.ts`). */
export interface DimmerRequest {
  blocked_deg: number;
  edge: "leading" | "trailing";
  lag_ms: number;
}

/** The engine's `Rod` (`einstein_de_haas.py`) and the page's start: the rod's thickness, its magnetism and what carries it,
 *  the inertia of mirror and holder, a swing's time and how fast it fades, the scale's distance and how often the magnetism
 *  goes up and down in the time of a swing. No route: the page asks the port (`simulate/einsteindehaas.ts`). */
export interface EinsteindehaasRequest {
  diameter_mm: number;
  magnet_ka_m: number;
  bearer: "orbit" | "iron" | "spin";
  extra_pct: number;
  swing_s: number;
  fade_s: number;
  scale_m: number;
  beat: number;
}

/** The engine's `Spoon` (`silver_tarnish.py`) and the page's start: foil touching the spoon, apart from it, or a cloth; the black
 *  layer, nm, its area, cm², and how long it takes, minutes. No route: the page asks the port (`simulate/silver.ts`). */
export interface SilverRequest {
  way: "foil" | "apart" | "polish";
  layer_nm: number;
  area_cm2: number;
  minutes: number;
}

/** The engine's `Cell` (`aluminium_smelting.py`) and the page's start: the current through the cell, kA, the carbon's distance
 *  from the liquid metal, cm, and the share of the current that ends up in metal, per cent. No route: the page asks the port
 *  (`simulate/aluminium.ts`). */
export interface AluminiumRequest {
  current_ka: number;
  gap_cm: number;
  yield_pct: number;
}

/** The engine's `Planet` (`neptune_discovery.py`) and the page's start: the unseen planet's direction on 1 January 1847,
 *  degrees, its distance from the Sun, au, and its mass, Earth masses. No route: the page asks the port
 *  (`simulate/neptune.ts`). */
export interface NeptuneRequest {
  direction_deg: number;
  distance_au: number;
  mass_earths: number;
}

/** The engine's `Bowl` (`emulsion.py`) and the page's start: oil, mL, egg yolk, g, vinegar or water, mL, and the drops the
 *  whisk makes, µm. No route: the page asks the port (`simulate/mayonnaise.ts`). */
export interface MayonnaiseRequest {
  oil_ml: number;
  yolk_g: number;
  water_ml: number;
  whisk_um: number;
}

/** The engine's `Setup` (`candle_oscillator.py`) and the page's start: one bundle or two, the candles of one alone, the
 *  distance of two, cm, how much of a pulse the second is behind, and whether they share their air. No route: the page
 *  asks the port (`simulate/candlesync.ts`). */
export interface CandlesyncRequest {
  bundles: number;
  candles: number;
  distance_cm: number;
  lag: number;
  coupled: boolean;
}

/** The engine's `Stroke` (`match_ignition.py`) and the page's start: which match on which surface, the force and the speed, at
 *  how many spots the head touches, the strip's assumed ignition temperature. No route: the page asks the port
 *  (`simulate/matchstick.ts`). */
export interface MatchstickRequest {
  pair: "strip" | "sandpaper" | "anywhere";
  force_n: number;
  speed_m_s: number;
  spots: number;
  strip_c: number;
}

/** The engine's `Setup` (`dry_ice.py`) and the page's start: the pressure held, bar, the temperature, °C, how much of a
 *  change of state is done, the ice, kg, and the room it ends in, m³. No route: the page asks the port (`simulate/dryice.ts`). */
export interface DryiceRequest {
  pressure_bar: number;
  celsius: number;
  turned: number;
  ice_kg: number;
  room_m3: number;
}

/** The engine's `Setup` (`melting_crystal.py`) and the page's start: the heat put in, kJ/mol a nanosecond, whether the
 *  sheet has a hole, and the first pushes' draw. No route: the page asks the port (`simulate/melting.ts`). */
export interface MeltingRequest {
  heat_kj_mol_ns: number;
  hole: boolean;
  seed: number;
}

/** The engine's `Safe` (`secret_sharing.py`) and the page's start: the safe's number, the curve's two coefficients, the
 *  prime, how it is reckoned, who has come and the number tried. No route: the page asks the port
 *  (`simulate/secretshare.ts`). */
export interface SecretshareRequest {
  secret: number;
  a1: number;
  a2: number;
  prime: number;
  reckoning: "remainders" | "plain";
  present: number[];
  guess: number;
}

/** The engine's `Setup` (`rotating_habitat.py`) and the page's start: from the axis to the floor, m, turns a minute, the
 *  hand above the floor, m, what is done with the ball and how fast it is thrown, m/s. No route: the page asks the port
 *  (`simulate/spinhabitat.ts`). */
export interface SpinhabitatRequest {
  radius_m: number;
  rpm: number;
  height_m: number;
  throw: "drop" | "up" | "with" | "against";
  speed_m_s: number;
}

/** The engine's `Run` (`reverse_sprinkler.py`) and the page's start: whether the pump blows or sucks, the water through
 *  both arms, mL/s, an arm's length, m, the bearing's dry friction, µN·m, and how far the inner jets miss the middle, mm.
 *  No route: the page asks the port (`simulate/sprinkler.ts`). */
export interface SprinklerRequest {
  mode: "blow" | "suck";
  flow_ml_s: number;
  arm_m: number;
  friction_unm: number;
  offset_mm: number;
}

/** The engine's `Setup` (`railway_wheelset.py`) and the page's start: the wheels' taper and radius, m, the flanges' play, m,
 *  the track, the bend's radius, m, the start off the middle, m, and the train's speed, km/h. No route: the page asks the
 *  port (`simulate/railwheel.ts`). */
export interface RailwheelRequest {
  taper: number;
  radius_m: number;
  play_m: number;
  track: "bend" | "straight";
  bend_m: number;
  start_m: number;
  speed_kmh: number;
}

/** The engine's `Pattern` (`peripheral_drift.py`) and the page's start: the two greys, per cent of white's light, the
 *  detectors' curve and its steepness, and how fast the wheels are turned back, degrees a second. No route: the page asks
 *  the port (`simulate/driftillusion.ts`). */
export interface DriftillusionRequest {
  first_percent: number;
  second_percent: number;
  curve: "saturating" | "straight" | "accelerating";
  steepness: number;
  turn_deg_s: number;
}

/** The engine's `Ring` (`troxler_fading.py`) and the page's start: the edge's width and the distance from the cross, degrees,
 *  the strength in times the faintest seen, and the eye's jumps a second. No route: the page asks the port
 *  (`simulate/troxler.ts`). */
export interface TroxlerRequest {
  edge_deg: number;
  distance_deg: number;
  strength: number;
  jumps_per_s: number;
}
/** The engine's `Throw` (`superball_bounce.py`) and the page's start: the throw's speed, m/s, its angle below the horizontal,
 *  degrees, the spin, turns a second, and how much a bounce reverses along the surface and across it. No route: the page
 *  asks the port (`simulate/superball.ts`). */
export interface SuperballRequest {
  speed_m_s: number;
  angle_deg: number;
  spin_s: number;
  grip: number;
  lift: number;
}

/** The engine's `Moon` (`moon_illusion.py`) and the page's start: how high the middle of the disc is seen, degrees, and the
 *  moon's distance from the earth's centre, km. No route: the page asks the port (`simulate/moonillusion.ts`). */
export interface MoonillusionRequest {
  altitude_deg: number;
  distance_km: number;
}

// ── raw or boiled ────────────────────────────────────────────────────────────

/** The page's start (the engine's `Egg`, `egg_spin.py`): how long it is turned and then held, s, how thick its inside
 *  is, Pa·s, and the radius of the ball it is taken for, m. No route: the page asks the port
 *  (`simulate/eggspin.ts`). */
export interface EggspinRequest {
  before_s: number;
  hold_s: number;
  viscosity_pa_s: number;
  radius_m: number;
}

/** The engine's `Spin` (`semicircular_canals.py`) and the page's start: the chair's speed, degrees a second, the time until
 *  the brake and the braking, s, and how slowly the feeling fades, s. No route: the page asks the port
 *  (`simulate/dizzy.ts`). */
export interface DizzyRequest {
  speed_deg_s: number;
  turn_s: number;
  brake_s: number;
  tau_s: number;
}

/** The engine's `Causes` (`mercury_perihelion.py`) and the page's start: which planets pull at Mercury, how many Mercuries Vulcan
 *  weighs, and whether Einstein's term counts. No route: the page asks the port (`simulate/perihelion.ts`). */
export interface PerihelionRequest {
  venus: boolean;
  jupiter: boolean;
  earth: boolean;
  others: boolean;
  vulcan: number;
  einstein: boolean;
}

/** The engine's `Setup` (`attentional_blink.py`) and the page's start: ms from sign to sign, how many signs after the first
 *  digit the second comes, how long the first keeps the second stage busy, ms, and how fast a waiting trace fades, ms. No
 *  route: the page asks the port (`simulate/attentionblink.ts`). */
export interface AttentionblinkRequest {
  pace_ms: number;
  gap: number;
  busy_ms: number;
  fade_ms: number;
}

/** The engine's `Plan` (`forgetting_curve.py`) and the page's start: the gap from learning to the repeat and the delay from there
 *  to the test, days, and how long ago the first card's row was learned, hours. No route: the page asks the port
 *  (`simulate/forgetting.ts`). */
export interface ForgettingRequest {
  gap_d: number;
  delay_d: number;
  after_h: number;
}

/** The engine's `Stage` (`cue_combination.py`) and the page's start, in degrees: how widely the eye's reading and the ear's
 *  scatter, and how far the puppet's mouth is beside the performer's. No route: the page asks the port
 *  (`simulate/ventriloquist.ts`). */
export interface VentriloquistRequest {
  eye_deg: number;
  ear_deg: number;
  apart_deg: number;
}

/** The engine's `Show` (`biological_motion.py`) and the page's start: which dots are lit, whether they stand on their heads and
 *  are scattered, which scattering, and a gait cycle's length, s. No route: the page asks the port
 *  (`simulate/pointwalker.ts`). */
export interface PointwalkerRequest {
  dots: "all" | "inner" | "ends" | "ankles";
  upside_down: boolean;
  scattered: boolean;
  seed: number;
  cycle_s: number;
}

/** The engine's `Tune` (`auditory_streaming.py`) and the page's start: ms from tone to tone, the interval, semitones, and what the
 *  listener follows. No route: the page asks the port (`simulate/twostreams.ts`). */
export interface TwostreamsRequest {
  gap_ms: number;
  interval_st: number;
  listen: "whole" | "voice";
}

/** The engine's `Visit` (`picture_gaze.py`) and the page's start: where the visitor stands, degrees from straight ahead and
 *  metres away, and how far the painted eyes are turned, degrees. No route: the page asks the port
 *  (`simulate/followinggaze.ts`). */
export interface FollowinggazeRequest {
  angle_deg: number;
  gaze_deg: number;
  distance_m: number;
}

/** The engine's `Setup` (`visual_crowding.py`) and the page's start: the letter's angle to the gaze, its neighbours' spacing
 *  and the letters' height, degrees, where the neighbours stand, and Bouma's factor. No route: the page asks the port
 *  (`simulate/crowding.ts`). */
export interface CrowdingRequest {
  angle_deg: number;
  spacing_deg: number;
  letter_deg: number;
  neighbours: "line" | "across";
  factor: number;
}

/** The engine's `Machine` (`cyclotron.py`) and the page's start: the particle, the field in the middle, T, the chamber's
 *  radius, m, the voltage across the gap, kV, how far it is tuned off, %, and the field's kind. No route: the page asks the
 *  port (`simulate/cyclotron.ts`). */
export interface CyclotronRequest {
  particle: "proton" | "deuteron" | "alpha";
  field_t: number;
  radius_m: number;
  gap_kv: number;
  tuned_percent: number;
  field: "uniform" | "growing";
}

/** The engine's `Ring` (`motion_silencing.py`) and the page's start: how many dots stand in the ring, how long one takes
 *  through its round of colours, s, and how fast the ring turns, °/s. No route: the page asks the port
 *  (`simulate/motionsilence.ts`). */
export interface MotionsilenceRequest {
  dots: number;
  period_s: number;
  speed_deg_s: number;
}

/** The engine's `Tone` (`hearing_range.py`) and the page's start: the tone's pitch, how strong it is where the listener is, and
 *  whose ears hear it. No route: the page asks the port (`simulate/hearingage.ts`). */
export interface HearingageRequest {
  hz: number;
  level_db: number;
  ears: "men" | "women";
}

/** The engine's `Setup` (`subitizing.py`) and the page's start: how many dots, for how long they stand, ms, and the most
 *  bits a glance yields. No route: the page asks the port (`simulate/glancecount.ts`). */
export interface GlancecountRequest {
  shown: number;
  time_ms: number;
  most_bits: number;
}

/** The engine's `Echo` (`precedence_effect.py`) and the page's start: how much later the second loudspeaker says the same, ms,
 *  how much louder than the first, dB, and the speech's speed in syllables a second. No route: the page asks the port
 *  (`simulate/precedence.ts`). */
export interface PrecedenceRequest {
  delay_ms: number;
  level_db: number;
  speed: number;
}

/** The engine's `Setup` (`wifi_dead_spot.py`) and the page's start: the band, GHz, which walls reflect and of what they are,
 *  the phone's antennas and their distance, cm, the loss on the way, dB, and the phone's place on the patch, cm. No route: the
 *  page asks the port (`simulate/wifihole.ts`). */
export interface WifiholeRequest {
  band: "2.4" | "5";
  walls: "none" | "one" | "all";
  material: "concrete" | "plasterboard";
  antennas: number;
  apart_cm: number;
  loss_db: number;
  x_cm: number;
  y_cm: number;
}

/** The engine's `Setup` (`three_phase.py`) and the page's start: six wires, four or three, and what each of the three houses
 *  draws at 230 V, kW. No route: the page asks the port (`simulate/threephase.ts`). */
export interface ThreephaseRequest {
  wires: "six" | "four" | "three";
  a_kw: number;
  b_kw: number;
  c_kw: number;
}

/** The engine's `Piece` (`carbon_forms.py`) and the page's start: where the crystal is cut, which says whether it is graphite or
 *  diamond, and how far apart graphite's sheets are, pm. No route: the page asks the port (`simulate/diamond.ts`). */
export interface DiamondRequest {
  cut: "between" | "through" | "face" | "cube";
  sheets_pm: number;
}

/** The engine's `Cake` (`baking_powder.py`) and the page's start: the powder, g, its acid, the air beaten in, mL, the share of the
 *  cold gas that got away, and where the crumb sets, °C. No route: the page asks the port (`simulate/bakingpowder.ts`). */
export interface BakingpowderRequest {
  powder_g: number;
  kind: "tartar" | "mcp" | "sapp40" | "sapp10";
  air_ml: number;
  escaped: number;
  set_c: number;
}

/** The engine's `Bath` (`electroplating.py`) and the page's start: the metal and its ion, the current, A, and the spoon's whole
 *  surface, cm². No route: the page asks the port (`simulate/electroplating.ts`). */
export interface ElectroplatingRequest {
  metal: "silver" | "copper" | "gold1" | "gold3";
  current_a: number;
  area_cm2: number;
}

/** The engine's `Tube` (`fluorescent_tube.py`) and the page's start: the coat, a white one or one powder alone, its thickness in
 *  layers of grains, and the electric power, W. No route: the page asks the port (`simulate/tubelight.ts`). */
export interface TubelightRequest {
  coat: "warm" | "neutral" | "cool" | "red" | "green" | "blue";
  layers: number;
  power_w: number;
}

/** The engine's `Setup` (`two_way_switching.py`) and the page's start: how the switches are wired, how many there are, and
 *  which are down, a binary number with the first switch as its ones. No route: the page asks the port
 *  (`simulate/staircaseswitch.ts`). */
export interface StaircaseswitchRequest {
  wiring: "stairs" | "series" | "parallel";
  count: number;
  down: number;
}

/** The engine's `Stance` (`step_voltage.py`) and the page's start: the stroke's current, kA, the ground's resistivity, ohm
 *  metres, the strike's distance, m, how far apart the feet are, m, and the angle between the line from foot to foot and
 *  the way to the strike, degrees. No route: the page asks the port (`simulate/stepvoltage.ts`). */
export interface StepvoltageRequest {
  current_ka: number;
  resistivity_ohm_m: number;
  distance_m: number;
  span_m: number;
  angle_deg: number;
}

/** The engine's `Setup` (`condenser_microphone.py`) and the page's start: the sound's level, dB, and tone, Hz, the skin's tension,
 *  N/m, the gap, µm, the voltage, V, and the resistor, GΩ. No route: the page asks the port (`simulate/microphone.ts`). */
export interface MicrophoneRequest {
  level_db: number;
  tone_hz: number;
  tension_n_m: number;
  gap_um: number;
  volts: number;
  resistor_gohm: number;
}

/** The engine's `Cell` (`flash_memory.py`) and the page's start: the wall's thickness, nm, the island's side, nm, the voltage
 *  that writes, V, and the bits in a cell. No route: the page asks the port (`simulate/flashmemory.ts`). */
export interface FlashmemoryRequest {
  wall_nm: number;
  size_nm: number;
  volts: number;
  bits: number;
}

/** The engine's `Setup` (`electrocardiogram.py`) and the page's start: the mean direction of the heart's arrow, degrees, and
 *  how the three cables are plugged. No route: the page asks the port (`simulate/ecg.ts`). */
export interface EcgRequest {
  axis_deg: number;
  cables: "right" | "arms" | "right_leg" | "left_leg";
}

/** The engine's `Setup` (`arc_welding.py`) and the page's start: the plates' thickness, mm, the current, A, and the arc's
 *  pace, mm/s. No route: the page asks the port (`simulate/welding.ts`). */
export interface WeldingRequest {
  plate_mm: number;
  current_a: number;
  speed_mm_s: number;
}

/** The engine's `Whistle` (`whistling_kettle.py`) and the page's start: the heat that goes into the steam, W, the two holes,
 *  the chamber's width and depth and the spout, mm. No route: the page asks the port (`simulate/kettlewhistle.ts`). */
export interface KettlewhistleRequest {
  power_w: number;
  hole_mm: number;
  width_mm: number;
  gap_mm: number;
  spout_mm: number;
}

/** The engine's `Bell` (`electric_bell.py`) and the page's start: the battery, V, the arm's spring, N/m, the coil's
 *  inductance, mH, and the gong's distance, mm. No route: the page asks the port (`simulate/doorbell.ts`). */
export interface DoorbellRequest {
  battery_v: number;
  spring_n_m: number;
  inductance_mh: number;
  gong_mm: number;
}

/** The engine's `Setup` (`guitar_frets.py`) and the page's start: how the frets are laid, the string's length, mm, which string,
 *  its height over the twelfth fret, the saddle's shift and the fret pressed. No route: the page asks the port
 *  (`simulate/frets.ts`). */
export interface FretsRequest {
  rule: "root" | "eighteen" | "even";
  scale_mm: number;
  string: number;
  action_mm: number;
  setback_mm: number;
  fret: number;
}

/** The engine's `Listening` (`stethoscope.py`) and the page's start: the pitch, Hz, the skin's tension, N/m, the way to the
 *  ear, cm, and the bell's width, mm. No route: the page asks the port (`simulate/stethoscope.ts`). */
export interface StethoscopeRequest {
  hz: number;
  tension_n_m: number;
  length_cm: number;
  bell_mm: number;
}

/** The engine's `Song` (`overtone_singing.py`) and the page's start: the drone, Hz, where the second and third resonance meet, Hz,
 *  and how far they have come, per cent. No route: the page asks the port (`simulate/overtonesing.ts`). */
export interface OvertonesingRequest {
  pitch_hz: number;
  target_hz: number;
  tight: number;
}

/** The engine's `Horn` (`natural_trumpet.py`) and the page's start: the tube, the piece of pipe put in, m, and the lips' own pitch,
 *  Hz. No route: the page asks the port (`simulate/trumpet.ts`). */
export interface TrumpetRequest {
  build: "pipe" | "bell" | "whole";
  extra_m: number;
  lips_hz: number;
}

/** The engine's `Setup` (`pitch_detection.py`) and the page's start: the string as its piano key, how many cents it is out of
 *  tune, its sound, the hiss, per cent, and which one, the share of the highest peak that is good enough, per cent, and the
 *  reader's own shift, ms. No route: the page asks the port (`simulate/pitchfinder.ts`). */
export interface PitchfinderRequest {
  key: number;
  cents: number;
  sound: "pure" | "full" | "octave" | "missing";
  hiss_pct: number;
  seed: number;
  enough_pct: number;
  shift_ms: number;
}

/** The engine's `Phone` (`string_telephone.py`) and the page's start: the voice a metre from the mouth, dB, the thread, m, its
 *  pull, N, and what the thread does. No route: the page asks the port (`simulate/cupphone.ts`). */
export interface CupphoneRequest {
  level_db: number;
  length_m: number;
  pull_n: number;
  thread: "free" | "held" | "slack";
}

/** The engine's `Song` (`shattering_glass.py`) and the page's start: the sound at the glass, dB, how far it lies beside the
 *  glass's own note, Hz, the glass's quality, its wall, mm, and the deepest scratch at the rim, µm. No route: the page asks the
 *  port (`simulate/glassbreak.ts`). */
export interface GlassbreakRequest {
  level_db: number;
  off_hz: number;
  quality: number;
  wall_mm: number;
  scratch_um: number;
}

/** The engine's `Guess` (`drake_equation.py`) and the page's start: a number for each of Drake's seven factors, and how uncertain
 *  life's rate is, powers of ten. No route: the page asks the port (`simulate/drake.ts`). */
export interface DrakeRequest {
  rate: number;
  planets: number;
  habitable: number;
  life: number;
  mind: number;
  signal: number;
  years: number;
  spread: number;
}

/** The engine's `Watch` (`balance_wheel.py`) and the page's start: the wheel's swing to each side, °, how far it is out of
 *  balance, µg·cm, how the watch hangs and lies, its beats an hour, its temperature, °C, and its spring. No route: the page
 *  asks the port (`simulate/watchbalance.ts`). */
export interface WatchbalanceRequest {
  amplitude_deg: number;
  imbalance_ug_cm: number;
  turn_deg: number;
  posture: "upright" | "flat";
  beats_h: number;
  temperature_c: number;
  spring: "alloy" | "steel";
}

/** The engine's `Ruler` (`ruler_buzz.py`) and the page's start: what hangs over the edge, cm, the thickness, mm, the finger's
 *  distance behind the edge, cm, and the material. No route: the page asks the port (`simulate/rulerbuzz.ts`). */
export interface RulerbuzzRequest {
  length_cm: number;
  thickness_mm: number;
  gap_cm: number;
  material: "steel" | "beech" | "polystyrene";
}

/** The engine's `Setup` (`oberth_effect.py`) and the page's start: the planet, how long after the closest moment the later probe
 *  fires, minutes, and the push, km/s. No route: the page asks the port (`simulate/oberth.ts`). */
export interface OberthRequest {
  planet: "earth" | "jupiter";
  wait_min: number;
  push_km_s: number;
}

/** The engine's `Setup` (`stellar_occultation.py`) and the page's start: the stone, its length, km, its width as a share of it
 *  and its tilt, degrees, the shadow's speed, km/s, how many observe, how far the clocks and a press are off, s, and the seed
 *  of these errors. No route: the page asks the port (`simulate/starcover.ts`). */
export interface StarcoverRequest {
  shape: "ellipse" | "twin";
  length_km: number;
  ratio: number;
  tilt_deg: number;
  speed_km_s: number;
  count: number;
  clock_s: number;
  press_s: number;
  seed: number;
}

/** The engine's `Setup` (`atmospheric_pulse.py`) and the page's start: the volcano, where the barometer stands, the wave's speed
 *  in still air and the wind along the way to the barometer, m/s. No route: the page asks the port (`simulate/krakatoa.ts`). */
export interface KrakatoaRequest {
  volcano: "krakatau" | "hunga";
  station: "kew" | "toronto" | "mauritius" | "sydney" | "zurich" | "hohenpeissenberg";
  speed_m_s: number;
  wind_m_s: number;
}

/** The engine's `Setup` (`laplace_resonance.py`) and the page's start: how far Io starts ahead, degrees, how much longer its lap
 *  is, percent, and whether the moons pull at one another. No route: the page asks the port (`simulate/moonresonance.ts`). */
export interface MoonresonanceRequest {
  ahead_deg: number;
  longer_percent: number;
  pull: boolean;
}

/** The engine's `Setup` (`gravity_tunnel.py`) and the page's start: how far apart the tunnel's ends are along the ground,
 *  km, and whether the Earth is evenly dense or layered. No route: the page asks the port (`simulate/gravitytunnel.ts`). */
export interface GravitytunnelRequest {
  distance_km: number;
  earth: "uniform" | "layered";
}

/** The engine's `Look` (`cosmic_background.py`) and the page's start: how many times all distances have grown since the light
 *  went free, and the black body laid over the measured points, K. No route: the page asks the port
 *  (`simulate/cosmicglow.ts`). */
export interface CosmicglowRequest {
  stretch: number;
  guess_k: number;
}

/** The engine's `Link` (`lunar_laser_ranging.py`) and the page's start: what the light is sent to, the prisms' state, the
 *  distance, km, the beam's angle, arcseconds, the telescope's diameter, m. No route: the page asks the port
 *  (`simulate/moonmirror.ts`). */
export interface MoonmirrorRequest {
  target: "apollo15" | "apollo11" | "ground";
  prisms: "dusty" | "clean";
  distance_km: number;
  beam_arcsec: number;
  telescope_m: number;
}

/** The engine's `Easter` (`computus.py`) and the page's start: the year whose Easter is asked for. No route: the page asks
 *  the port (`simulate/easter.ts`). */
export interface EasterRequest {
  year: number;
}

/** The engine's `Buoy` (`wave_power_buoy.py`) and the page's start: the wave's height, m, and period, s, the buoy's draught,
 *  m, and the generator's brake, kN for each m/s. No route: the page asks the port (`simulate/wavepower.ts`). */
export interface WavepowerRequest {
  height_m: number;
  period_s: number;
  draft_m: number;
  brake: number;
}

/** The engine's `Flag` (`flapping_flag.py`) and the page's start: the wind, m/s, the flag's length along it, cm, its mass, g/m²,
 *  and the sheet, whose stiffness it has. No route: the page asks the port (`simulate/flag.ts`). */
export interface FlagRequest {
  wind_ms: number;
  length_cm: number;
  mass_g: number;
  sheet: "paper" | "film" | "thick" | "cotton";
}

/** The engine's `Chain` (`fermi_pasta_ulam.py`) and the page's start: the springs, how uneven they are and how the time is
 *  stepped. No route: the page asks the port (`simulate/fpu.ts`). */
export interface FpuRequest {
  springs: 16 | 32;
  strength: number;
  method: "fine" | "maniac";
}

/** The engine's `Ladder` (`moseley_law.py`) and the page's start: the spot looked at, nickel or cobalt first, and the places
 *  left empty at 43, 61, 72 and 75. No route: the page asks the port (`simulate/moseley.ts`). */
export interface MoseleyRequest {
  spot: "cobalt" | "43" | "61" | "72" | "75";
  order: "weight" | "xray";
  empty_43: number;
  empty_61: number;
  empty_72: number;
  empty_75: number;
}

/** The engine's `Star` (`neutron_star_matter.py`) and the page's start: the mass in suns and the radius, km. No route: the page
 *  asks the port (`simulate/neutronstar.ts`). */
export interface NeutronstarRequest {
  mass_suns: number;
  radius_km: number;
}

/** The engine's `Spot` (`zeeman_splitting.py`) and the page's start: the line of iron, the field in the spot's middle, T, its
 *  angle to the line of sight, degrees, the gas's temperature, K, its other unrest, km/s, the place on the slit in radii of
 *  the spot, and the filter. No route: the page asks the port (`simulate/zeeman.ts`). */
export interface ZeemanRequest {
  line: "fe6302" | "fe5250" | "fe15648" | "fe5434";
  field_t: number;
  angle_deg: number;
  kelvin: number;
  motion_km_s: number;
  across: number;
  filter: "none" | "one" | "other";
}

/** The engine's `Setup` (`canal_soliton.py`) and the page's start: the canal's depth and the tall wave's height, m, the low
 *  wave's height as a share of it, and what runs. No route: the page asks the port (`simulate/soliton.ts`). */
export interface SolitonRequest {
  depth_m: number;
  height_m: number;
  share: number;
  kind: "alone" | "two" | "spread" | "steep";
}

/** The engine's `Setup` (`iodine_clock.py`) and the page's start: iodide, persulfate and thiosulfate, mmol/l, and the
 *  temperature, °C. No route: the page asks the port (`simulate/iodineclock.ts`). */
export interface IodineclockRequest {
  iodide: number;
  persulfate: number;
  thiosulfate: number;
  celsius: number;
}

/** The engine's `Drop` (`coffee_ring.py`) and the page's start: the drop's radius, mm, the angle at its edge, degrees, the
 *  air's humidity, %, and where the vapour gets away. No route: the page asks the port (`simulate/coffeering.ts`). */
export interface CoffeeringRequest {
  radius_mm: number;
  angle_deg: number;
  humidity: number;
  air: "open" | "bath" | "hole";
}

/** The engine's `Setup` (`quantum_zeno.py`) and the page's start: the number of looks, how far the field turns an atom nobody
 *  looks at, degrees, and how long a look takes. No route: the page asks the port (`simulate/quantumzeno.ts`). */
export interface QuantumzenoRequest {
  looks: number;
  turn_deg: number;
  kind: "instant" | "pulse";
}

/** The engine's `Setup` (`gas_thermometer.py`) and the page's start: the flask looked at, the three flasks' pressures at
 *  0 °C, bar, the warmest bath, °C, how far a reading is off, mbar, and which luck the readings had. No route: the page asks
 *  the port (`simulate/gasthermometer.ts`). */
export interface GasthermometerRequest {
  gas: "hydrogen" | "nitrogen" | "dioxide";
  hydrogen_bar: number;
  nitrogen_bar: number;
  dioxide_bar: number;
  hot_c: number;
  error_mbar: number;
  seed: number;
}

/** The engine's `Setup` (`hundred_drawers.py`) and the page's start: how many play, how many drawers each may open, by the
 *  numbers or blind, the seed of the slips' order and whether two slips are swapped. No route: the page asks the port
 *  (`simulate/hundredprisoners.ts`). */
export interface HundredprisonersRequest {
  people: number;
  tries: number;
  plan: "numbers" | "blind";
  seed: number;
  swap: boolean;
}

/** The engine's `Cicadas` (`periodical_cicadas.py`) and the page's start: the swarm's cycle, the rival's and its first
 *  year. No route: the page asks the port (`simulate/cicadas.ts`). */
export interface CicadasRequest {
  cycle: number;
  rival: number;
  start: number;
}

/** The engine's `Setup` (`beer_foam.py`) and the page's start: the beer, the law laid through its points, the time until half of the
 *  foam is gone and the moment looked at, s. No route: the page asks the port (`simulate/beerfoam.ts`). */
export interface BeerfoamRequest {
  beer: "erdinger" | "augustiner" | "budvar";
  law: "halves" | "same";
  half_s: number;
  time_s: number;
}

/** The engine's `Tip` (`lottery_odds.py`) and the page's start: six numbers out of 42, the lucky one out of six, and the seed
 *  of the preview's draws. No route: the page asks the port (`simulate/lottery.ts`). */
export interface LotteryRequest {
  numbers: number[];
  lucky: number;
  seed: number;
}

/** The engine's `Line` (`taut_line.py`) and the page's start: the posts' distance, m, the load, kg, the pull before anything
 *  hangs, N, the pull that would double the line's length, N, and what a metre of it weighs, kg. No route: the page asks the
 *  port (`simulate/clothesline.ts`). */
export interface ClotheslineRequest {
  span_m: number;
  load_kg: number;
  tight_n: number;
  stiff_n: number;
  own_kg_m: number;
}

/** The engine's `Tank` (`supercritical_decaf.py`) and the page's start: the gas's pressure, bar, and its kilograms an hour for a
 *  kilogram of coffee. No route: the page asks the port (`simulate/decaf.ts`). */
export interface DecafRequest {
  pressure_bar: number;
  flow_kg: number;
}

/** The engine's `Glass` (`heavy_water.py`) and the page's start: the share of heavy water in the cube and in the glass, %. No
 *  route: the page asks the port (`simulate/heavywater.ts`). */
export interface HeavywaterRequest {
  cube_pct: number;
  glass_pct: number;
}

/** The engine's `Bag` (`iron_handwarmer.py`) and the page's start: the iron, g, the air through the cloth, L/h, the clothes
 *  round the bag, mm, and the temperature behind them, °C. No route: the page asks the port (`simulate/handwarmer.ts`). */
export interface HandwarmerRequest {
  iron_g: number;
  air_l_h: number;
  cloth_mm: number;
  around_c: number;
}

/** The engine's `Setup` (`supercooled_water.py`) and the page's start: pure water in glass or with silver iodide in it, how far
 *  below zero, K, seconds in the bath, and the draw. No route: the page asks the port (`simulate/supercooling.ts`). */
export interface SupercoolingRequest {
  water: "glass" | "iodide";
  below_k: number;
  elapsed_s: number;
  seed: number;
}

/** The engine's `Setup` (`gas_condensation.py`) and the page's start: the temperature the bath holds, K, the box's width, nm,
 *  and the first pushes' draw. No route: the page asks the port (`simulate/condensing.ts`). */
export interface CondensingRequest {
  kelvin: number;
  width_nm: number;
  seed: number;
}

/** The engine's `Jump` (`fosbury_flop.py`) and the page's start: the body's bend and the knees', degrees, when the body folds, s after
 *  the peak, the speed upwards, m/s, the peak's place behind the bar and the bar's height, cm. No route: the page asks the port
 *  (`simulate/highjump.ts`). */
export interface HighjumpRequest {
  bend_deg: number;
  knee_deg: number;
  unbend_s: number;
  speed_m_s: number;
  peak_cm: number;
  bar_cm: number;
}

/** The engine's `Setup` (`juggling_theorem.py`) and the page's start: the row of throws, a digit each, throws a second out of
 *  each hand, and the share of its cycle a hand holds a ball. No route: the page asks the port (`simulate/juggling.ts`). */
export interface JugglingRequest {
  pattern: string;
  rate: number;
  dwell: number;
}
/** The engine's `Vat` (`indigo_vat.py`) and the page's start: dips, seconds in the vat and in the air after each, g/L of indigo,
 *  and µm of dyed ring and of wear. No route: the page asks the port (`simulate/indigo.ts`). */
export interface IndigoRequest {
  dips: number;
  dip_s: number;
  air_s: number;
  bath_g_l: number;
  ring_um: number;
  wear_um: number;
}

/** The engine's `Setup` (`coastline_length.py`) and the page's start: the coast, the dividers' stride, km, and where the walk
 *  begins, in hundredths of the ring's points. No route: the page asks the port (`simulate/coastline.ts`). */
export interface CoastlineRequest {
  shape: "britain" | "west" | "snowflake" | "circle";
  ruler_km: number;
  start: number;
}

/** The engine's `Setup` (`shortest_path.py`) and the page's start: start and goal as crossings, the through roads' speed, km/h,
 *  the river, the search and the closed streets. No route: the page asks the port (`simulate/routefinder.ts`). */
export interface RoutefinderRequest {
  start: number;
  goal: number;
  fast_kmh: number;
  river: boolean;
  method: "even" | "aimed" | "hasty";
  closed: number[];
}

/** The engine's `Setup` (`zero_knowledge.py`) and the page's start: the map, who sits opposite, whether the colours are swapped
 *  before every round, the seed of all that is drawn, and how many rounds have been played. No route: the page asks the port
 *  (`simulate/zeroknowledge.ts`). */
export interface ZeroknowledgeRequest {
  map: "small" | "middle" | "large";
  prover: "knows" | "cheats";
  shuffle: boolean;
  seed: number;
  rounds: number;
}

/** The engine's `Mix` (`simpson_paradox.py`) and the page's start, per cent: how many easy and how many hard cases succeed, and how
 *  many of a side's cases are hard. No route: the page asks the port (`simulate/simpson.ts`). */
export interface SimpsonRequest {
  easy_a: number;
  hard_a: number;
  share_a: number;
  easy_b: number;
  hard_b: number;
  share_b: number;
}

/** The engine's `Setup` (`twelve_coins.py`) and the page's start: coins, whether a good one lies beside them, the false one's
 *  number and kind, and whether the balance dodges. No route: the page asks the port (`simulate/twelvecoins.ts`). */
export interface TwelvecoinsRequest {
  coins: number;
  spare: boolean;
  odd: number;
  heavy: boolean;
  dodges: boolean;
}

/** The engine's `Setup` (`moving_sofa.py`) and the page's start: the sofa's shape, the corridor's width, m, and the handset's middle
 *  piece and its hole's radius, in corridor widths. No route: the page asks the port (`simulate/sofa.ts`). */
export interface SofaRequest {
  shape: "square" | "halfdisc" | "handset" | "gerver";
  width_m: number;
  middle: number;
  hole: number;
}

/** The engine's `Pose` (`mirror_reversal.py`) and the page's start: the mirror, how far the two mirrors' joint is tilted from
 *  upright, degrees, which way you turn to stand like the image, and by how much, degrees. No route: the page asks the port
 *  (`simulate/mirrorswap.ts`). */
export interface MirrorswapRequest {
  mirror: "wall" | "floor" | "side" | "corner";
  joint_deg: number;
  turn: "round" | "over";
  angle_deg: number;
}

/** The engine's `Ring` (`squid_ring.py`) and the page's start: the field through the superconducting ring, nT, the area that
 *  collects it, and the current sent through, µA. No route: the page asks the port (`simulate/squid.ts`). */
export interface SquidRequest {
  field_nt: number;
  area_mm2: number;
  bias_ua: number;
}

/** The engine's `Setup` (`inductive_kick.py`) and the page's start: how long the switch was closed, ms, how long the break of the
 *  current takes, µs, the secondary's turns for one of the primary, and the spark gap, mm. No route: the page asks the port
 *  (`simulate/ignition.ts`). */
export interface IgnitionRequest {
  closed_ms: number;
  break_us: number;
  turns: number;
  gap_mm: number;
}

/** The engine's `Fridge` (`absorption_fridge.py`) and the page's start: the boiler, the room and the evaporator in °C, the heat into
 *  the boiler in W and the share of the limit reached. No route: the page asks the port (`simulate/flamefridge.ts`). */
export interface FlamefridgeRequest {
  hot_c: number;
  room_c: number;
  cold_c: number;
  heat_w: number;
  share: number;
}

/** The engine's `Fence` (`fence_pulse.py`) and the page's start: the pulse's voltage on the untouched wire, the energy in the
 *  capacitor and the body's resistance. No route: the page asks the port (`simulate/electricfence.ts`). */
export interface ElectricfenceRequest {
  voltage_kv: number;
  energy_j: number;
  body_ohm: number;
}

/** The engine's `Setup` (`kelvin_wake.py`) and the page's start: what crosses the water, its speed in km/h, and the direction up
 *  to which its waves are added up. No route: the page asks the port (`simulate/shipwake.ts`). */
export interface ShipwakeRequest {
  craft: "duck" | "tanker" | "speedboat";
  speed_kmh: number;
  upto_deg: number;
}

/** The engine's `Cell` (`cell_diffusion.py`) and the page's start: the cell's shape, how wide it is, µm, the oxygen it uses against
 *  the measured use, and the oxygen's pressure outside, mmHg. No route: the page asks the port (`simulate/cellsize.ts`). */
export interface CellsizeRequest {
  shape: "ball" | "thread" | "sheet";
  diameter_um: number;
  use: number;
  outside_mmhg: number;
}

/** The engine's `Setup` (`bolas_wrap.py`) and the page's start: the bola's speed, m/s, its turns a second, the cord and the
 *  post's radius, m, and the first cord's angle to the flight, degrees. No route: the page asks the port (`simulate/bolas.ts`). */
export interface BolasRequest {
  speed_m_s: number;
  spin_s: number;
  cord_m: number;
  post_m: number;
  angle_deg: number;
}

/** The engine's `Flush` (`flush_toilet.py`) and the page's start: the valve's opening, the tube's bore and the height the float lets
 *  the tank fill to, mm. No route: the page asks the port (`simulate/flush.ts`). */
export interface FlushRequest {
  valve_mm: number;
  bore_mm: number;
  level_mm: number;
}

/** The engine's `Rig` (`tyre_footprint.py`) and the page's start: a car or a bicycle, everything on its wheels, kg, and the tyres'
 *  overpressure, bar. No route: the page asks the port (`simulate/tyrepressure.ts`). */
export interface TyrepressureRequest {
  kind: "car" | "bike";
  mass_kg: number;
  bar: number;
}

/** The engine's `Setup` (`electrostatic_precipitator.py`) and the page's start: the switch, the wires' kilovolts, a grain's size, µm,
 *  the plates' length, m, and the gas's speed, m/s. No route: the page asks the port (`simulate/smokefilter.ts`). */
export interface SmokefilterRequest {
  on: boolean;
  kilovolts: number;
  grain_um: number;
  plates_m: number;
  speed_m_s: number;
}

/** The engine's `Generator` (`gas_generator.py`) and the page's start: what the tablets are of and their mass, g, the bag, L, the
 *  gas's temperature, °C, and a tablet's size, mm. No route: the page asks the port (`simulate/gasgenerator.ts`). */
export interface GasgeneratorRequest {
  fuel: "azide" | "guanidine";
  grams: number;
  bag_l: number;
  temp_c: number;
  tablet_mm: number;
}

/** The engine's `Setup` (`melody_gap.py`) and the page's start: the tune, which of its notes is cut out, how many notes are heard
 *  before and after the hole, and what fills it. No route: the page asks the port (`simulate/missingpiece.ts`). */
export interface MissingpieceRequest {
  tune: "ode" | "twinkle" | "scale" | "pair" | "dice";
  cut: number;
  before: number;
  after: number;
  fill: "silence" | "noise";
}

/** The engine's `Drop` (`friction_belt.py`) and the page's start: the suitcase's mass, the speed it is to reach, its friction on the
 *  belts and how many belts take it there in equal steps. No route: the page asks the port (`simulate/conveyor.ts`). */
export interface ConveyorRequest {
  mass_kg: number;
  speed_m_s: number;
  friction: number;
  belts: number;
}

/** The engine's `Blow` (`board_break.py`) and the page's start: the board's year rings or the wrong way round, the span between
 *  its supports and its thickness, the hand's mass and speed, and how hard the arm goes on pushing. No route: the page asks the
 *  port (`simulate/karate.ts`). */
export interface KarateRequest {
  grain: "wide" | "narrow" | "along";
  span_cm: number;
  thick_mm: number;
  hand_kg: number;
  speed_m_s: number;
  push_n: number;
}

/** The engine's `Setup` (`hypercube.py`) and the page's start: the three turns, degrees, in the planes of the fourth direction, the
 *  lamp's height over the centre, in edges, and the light. No route: the page asks the port (`simulate/tesseract.ts`). */
export interface TesseractRequest {
  turn_deg: number;
  second_deg: number;
  third_deg: number;
  lamp: number;
  light: "lamp" | "sun";
}

/** The engine's `Setup` (`bicycle_gearing.py`) and the page's start: the slope in %, the effort as oxygen uptake in l/min, the
 *  mass with the rider in kg, the teeth in front and behind. No route: the page asks the port (`simulate/bicyclegears.ts`). */
export interface BicyclegearsRequest {
  slope_pct: number;
  oxygen_l: number;
  mass_kg: number;
  ring: number;
  sprocket: number;
}

/** The engine's `Hall` (`early_reflections.py`) and the page's start: the hall's length, width and height, m, how long it rings,
 *  s, how far the seat is from the players, m, and by how much a curved back wall gathers the sound, dB. No route: the page asks
 *  the port (`simulate/concerthall.ts`). */
export interface ConcerthallRequest {
  length_m: number;
  width_m: number;
  height_m: number;
  reverb_s: number;
  seat_m: number;
  focus_db: number;
}

/** The engine's `Setup` (`sun_compass_route.py`) and the page's start: the journey, the compass, the first evening's course from north
 *  through east, degrees, and how far a steady west wind carries the bird east in a night, km. No route: the page asks the port
 *  (`simulate/migrationbird.ts`). */
export interface MigrationbirdRequest {
  journey: "greenland" | "alaska";
  compass: "stars" | "sunset" | "home_clock";
  course_deg: number;
  wind_km: number;
}

/** The engine's `Sea` (`thermohaline.py`) and the page's start: the fresh water the air carries north, Sv, how much warmer the
 *  tropics are, °C, and the exchange that does not ask for the density, Sv. No route: the page asks the port
 *  (`simulate/oceancurrent.ts`). */
export interface OceancurrentRequest {
  fresh_sv: number;
  contrast_k: number;
  mixing_sv: number;
}

/** The engine's `Cooker` (`solar_cooker.py`) and the page's start: the dish across, m, the direct sun, W/m², how much of its light
 *  becomes heat in the pot, the water, kg, the pot's loss for each degree, W/K, and the air, °C. No route: the page asks the port
 *  (`simulate/sunoven.ts`). */
export interface SunovenRequest {
  dish_m: number;
  sun_w_m2: number;
  share: number;
  water_kg: number;
  loss_w_k: number;
  air_c: number;
}

/** The engine's `Setup` (`particle_bump.py`) and the page's start: the data against ATLAS's of summer 2012, how often the
 *  particle comes up, its mass, GeV, and the draw. No route: the page asks the port (`simulate/databump.ts`). */
export interface DatabumpRequest {
  data: number;
  strength: number;
  mass_gev: number;
  seed: number;
}

/** The engine's `Setup` (`green_flash.py`) and the page's start: the latitude, degrees, the season, how much warmer the sea is
 *  than the air, K, the eye above the sea, m, and the haze's optical depth straight up. No route: the page asks the port
 *  (`simulate/greenflash.ts`). */
export interface GreenflashRequest {
  latitude_deg: number;
  season: "equinox" | "solstice";
  warm_k: number;
  eye_m: number;
  haze: number;
}

/** The engine's `Setup` (`rolling_shutter.py`) and the page's start: the light, how often it comes in a second, the share of the time
 *  a screen is lit; the camera's pictures a second, its read-out and its exposure in ms. No route: the page asks the port
 *  (`simulate/rollingshutter.ts`). */
export interface RollingshutterRequest {
  light: "screen" | "lamp";
  light_hz: number;
  duty: number;
  fps: number;
  readout_ms: number;
  exposure_ms: number;
}

/** The engine's `Setup` (`serial_numbers.py`), the page's start: the hidden town's seed, the taxis seen there and the reader's
 *  guess; the taxis of the thousand towns and how many are met in each. No route: the page asks the port
 *  (`simulate/taxinumbers.ts`). */
export interface TaxinumbersRequest {
  seed: number;
  seen: number;
  guess: number;
  taxis: number;
  met: number;
}

/** The engine's `Pair` (`vernier_beat.py`) and the page's start: the two indicators' periods, and how much later the second's
 *  round begins. No route: the page asks the port (`simulate/blinkers.ts`). */
export interface BlinkersRequest {
  first_s: number;
  second_s: number;
  late_s: number;
}

/** The engine's `Sight` (`sextant_sight.py`) and the page's start: the ship's place and the latitude under the Sun, degrees, the eye
 *  above the water, m, the reading, degrees, and how far the clock is ahead, s. No route: the page asks the port
 *  (`simulate/sextant.ts`). */
export interface SextantRequest {
  latitude_deg: number;
  longitude_deg: number;
  declination_deg: number;
  eye_m: number;
  reading_deg: number;
  clock_s: number;
}

/** The engine's `Pane` (`creeping_drop.py`) and the page's start: what the pane is made of, the drop's diameter as a ball, mm, the
 *  pane's tilt, 90° being upright, and how many small drops rest on a cm². No route: the page asks the port
 *  (`simulate/rainwindow.ts`). */
export interface RainwindowRequest {
  surface: "glass" | "acrylic" | "teflon";
  drop_mm: number;
  tilt_deg: number;
  per_cm2: number;
}

/** The engine's `Setup` (`down_insulation.py`) and the page's start: the air, °C, how thick the filling is when dry, cm, and
 *  whether it is wet. No route: the page asks the port (`simulate/downjacket.ts`). */
export interface DownjacketRequest {
  air_c: number;
  thickness_cm: number;
  filling: "dry" | "wet";
}

/** The engine's `Thread` (`dna_length.py`) and the page's start: the pairs of letters in a nucleus, thousand millions, how wide it
 *  is, µm, and the share of the thread pulled out. No route: the page asks the port (`simulate/dnathread.ts`). */
export interface DnathreadRequest {
  letters_bn: number;
  nucleus_um: number;
  pulled: number;
}

/** The engine's `Setup` (`bicycle_computer.py`) and the page's start: the even speed in km/h, the wheel's circumference and the
 *  one entered in mm, whether the clicks are timed or counted, and for how long in s. No route: the page asks the port
 *  (`simulate/bikecomputer.ts`). */
export interface BikecomputerRequest {
  speed_kmh: number;
  wheel_mm: number;
  set_mm: number;
  method: "time" | "count";
  gate_s: number;
}

/** The engine's `Pitch` (`tent_guy.py`) and the page's start: the wind's push on this line, N, the line's slope and the peg's lean,
 *  degrees, and which peg in which ground. No route: the page asks the port (`simulate/tentpeg.ts`). */
export interface TentpegRequest {
  wind_n: number;
  line_deg: number;
  lean_deg: number;
  peg: "loam_long" | "loam_short" | "sand_long" | "sand_short";
}

/** The engine's `Drive` (`abs_brake.py`) and the page's start: the speed as the pedal goes down, km/h, the angle the driver
 *  steers, degrees, how far ahead the obstacle stands, m, and the road. No route: the page asks the port
 *  (`simulate/stutterbrake.ts`). */
export interface StutterbrakeRequest {
  speed_kmh: number;
  steer_deg: number;
  ahead_m: number;
  road: "dry" | "wet" | "gravel";
}

/** The engine's `Tub` (`density_sorting.py`) and the page's start: what is in the water, its share and the talc in the
 *  polypropylene, % by mass. No route: the page asks the port (`simulate/plasticsort.ts`). */
export interface PlasticsortRequest {
  additive: "alcohol" | "salt";
  share_pct: number;
  talc_pct: number;
}

/** The engine's `Setup` (`nearest_taste.py`) and the page's start: the stars for the five films, 0 for one not seen, and the table
 *  they are read against; the town's seed, the films a newcomer has rated, and the typical size of what tastes and chance add to a
 *  rating, in stars. No route: the page asks the port (`simulate/recommender.ts`). */
export interface RecommenderRequest {
  stars: number[];
  table: "eight" | "paper";
  seed: number;
  rated: number;
  taste: number;
  chance: number;
}

/** The engine's `Setup` (`lean_angle.py`) and the page's start: the speed, km/h, the bend's radius, m, the rider's way to the
 *  inside and the tyre's width, cm, and the centre of mass's height, m. No route: the page asks the port (`simulate/leanoff.ts`). */
export interface LeanoffRequest {
  speed_kmh: number;
  radius_m: number;
  shift_cm: number;
  tyre_cm: number;
  height_m: number;
}

/** The engine's `Setup` (`slope_stability.py`) and the page's start: the slope, the soil's depth upright, m, its angle of
 *  friction, what roots add, kPa, its density over water's, and the rain, mm a day. No route: the page asks the port
 *  (`simulate/landslide.ts`). */
export interface LandslideRequest {
  slope_deg: number;
  soil_m: number;
  friction_deg: number;
  cohesion_kpa: number;
  density: number;
  rain_mm: number;
}

/** The engine's `Ride` (`elevator_counterweight.py`) and the page's start: the people in the car and the counterweight, kg, and
 *  which way. No route: the page asks the port (`simulate/liftweight.ts`). */
export interface LiftweightRequest {
  load_kg: number;
  weight_kg: number;
  way: "up" | "down";
}

/** The engine's `Call` (`infrasound_elephant.py`) and the page's start: how much warmer the air is 100 m up than at the ground, K,
 *  the level the listener needs, dB, and the call's pitch, Hz. No route: the page asks the port (`simulate/elephantcall.ts`). */
export interface ElephantcallRequest {
  warmer_k: number;
  needs_db: number;
  pitch_hz: number;
}

/** The engine's `Setup` (`space_filling.py`) and the page's start: the kit of solids, how many pieces stand round the edge, how far
 *  they are pulled apart, in edges, and what is built. No route: the page asks the port (`simulate/spacefill.ts`). */
export interface SpacefillRequest {
  kit: "tetrahedron" | "cube" | "octahedron" | "dodecahedron" | "icosahedron" | "rhombic" | "truncated" | "mixed";
  count: number;
  pull: number;
  build: "ring" | "block";
}

/** The engine's `Setup` (`kidney_filter.py`) and the page's start: what the kidneys filter, mL/min, the dialyses a week and their length, h,
 *  the urea made in a day, g, and the body's water, L. No route: the page asks the port (`simulate/kidney.ts`). */
export interface KidneyRequest {
  gfr_ml_min: number;
  sessions: number;
  hours: number;
  made_g: number;
  water_l: number;
}

/** The engine's `Box` (`stick_slip.py`) and the page's start: the belt's speed, the spring, the box and its friction at rest. No route:
 *  the page asks the port (`simulate/creakingdoor.ts`). */
export interface CreakingdoorRequest {
  speed_m_s: number;
  spring_n_m: number;
  mass_kg: number;
  stick_mu: number;
}

/** The engine's `Star` (`star_colour.py`) and the page's start: the star's surface temperature, K, and its radius in the Sun's. No route:
 *  the page asks the port (`simulate/starcolour.ts`). */
export interface StarcolourRequest {
  temperature_k: number;
  radius_sun: number;
}

/** The engine's `Star` (`star_spectrum.py`) and the page's start: the star's surface temperature, K, and the pressure of the loose
 *  electrons in its outer layer, Pa. No route: the page asks the port (`simulate/starspectrum.ts`). */
export interface StarspectrumRequest {
  temperature_k: number;
  electron_pa: number;
}

/** The engine's `Setup` (`st_petersburg.py`), the page's start: the seed of the tosses, the games played and the stake of a game;
 *  the bank's money and one's own wealth, francs. No route: the page asks the port (`simulate/stpetersburg.ts`). */
export interface StpetersburgRequest {
  seed: number;
  games: number;
  stake: number;
  bank: number;
  wealth: number;
}

/** The engine's `Track` (`rail_expansion.py`) and the page's start: the rail's temperature and the one it was laid at, °C, the
 *  ballast's hold across and along, kN a metre, which rail, and how far the track is pushed aside, cm. No route: the page asks the
 *  port (`simulate/longrail.ts`). */
export interface LongrailRequest {
  rail_c: number;
  neutral_c: number;
  across_kn_m: number;
  along_kn_m: number;
  rail: "s49" | "uic54" | "uic60" | "re132";
  push_cm: number;
}

/** The engine's `Setup` (`soap_boat.py`) and the page's start: what drives the boat and by how much it lowers the water's surface
 *  tension at the stern, the boat's length, width and depth in the water, and the dish. No route: the page asks the port
 *  (`simulate/soapboat.ts`). */
export interface SoapboatRequest {
  fuel: "soap" | "camphor";
  drop_mn_m: number;
  length_cm: number;
  width_cm: number;
  draft_mm: number;
  dish_cm: number;
}

/** The engine's `Setup` (`can_on_edge.py`) and the page's start: the can, what is printed on it in ml, the water in it, ml, and
 *  what it weighs empty, g. No route: the page asks the port (`simulate/canedge.ts`). */
export interface CanedgeRequest {
  can: "330" | "355" | "500";
  water_ml: number;
  shell_g: number;
}

/** The engine's `Setup` (`glory_brocken.py`) and the page's start: at one's shadow or towards the Sun, the droplets' average radius, µm, and
 *  spread, %, how far the cloud lies below, m, and the seat, % of the way to the tail. No route: the page asks the port
 *  (`simulate/glory.ts`). */
export interface GloryRequest {
  side: "glory" | "corona";
  radius_um: number;
  spread_pct: number;
  cloud_m: number;
  seat_pct: number;
}

/** The engine's `Setup` (`ice_halo.py`) and the page's start: how the ice crystals fall, the angle at which light meets the first face of
 *  the one in hand, the Sun's height, degrees, and the wavelength. No route: the page asks the port (`simulate/halo.ts`). */
export interface HaloRequest {
  kind: "tumbling" | "flat";
  incidence_deg: number;
  sun_deg: number;
  nm: number;
}

/** The engine's `Setup` (`cd_grating.py`) and the page's start: the disc, the lamp's and the eye's direction from the upright, positive
 *  on the right, the light tube's length, cm, and the place looked at, mm from the disc's middle. No route: the page asks the port
 *  (`simulate/cdrainbow.ts`). */
export interface CdrainbowRequest {
  disc: "cd" | "dvd" | "bluray";
  lamp_deg: number;
  eye_deg: number;
  tube_cm: number;
  place_mm: number;
}

/** The engine's `Smog` (`ozone_smog.py`) and the page's start: the solar time, h, the street's NOx and the oxidant that comes with
 *  the region's air, ppb, and the share of a clear sky's sunshine. No route: the page asks the port (`simulate/smog.ts`). */
export interface SmogRequest {
  hour: number;
  nox_ppb: number;
  ox_ppb: number;
  sun: number;
}

/** The engine's `Lens` (`photochromic_lens.py`) and the page's start: the lens's temperature, °C, the ultraviolet as a share of the
 *  simulated sun's, how long that has lasted, s, and the share of open molecules it began with. No route: the page asks the
 *  port (`simulate/photochrom.ts`). */
export interface PhotochromRequest {
  temperature_c: number;
  uv: number;
  seconds: number;
  start: number;
}

/** The engine's `Setup` (`ebbinghaus_circles.py`) and the page's start: which circles stand round the disc, and how far from its edge
 *  to theirs, in widths of the disc. No route: the page asks the port (`simulate/ebbinghaus.ts`). */
export interface EbbinghausRequest {
  ring: "small" | "large";
  gap: number;
}

/** The engine's `Sheet` (`lemon_ink.py`) and the page's start: how warm the sheet is kept, °C, how many times faster than bare
 *  paper the ink browns, and for how long, s. No route: the page asks the port (`simulate/invisibleink.ts`). */
export interface InvisibleinkRequest {
  temperature_c: number;
  head_start: number;
  seconds: number;
}

/** The engine's `Setup` (`excitable_wave.py`) and the page's start: how many stand up to start the wave, the share of the
 *  neighbours that carries one along, %, how one-sided the attention is, %, the reaction time and the rest after a rise, s.
 *  No route: the page asks the port (`simulate/stadiumwave.ts`). */
export interface StadiumwaveRequest {
  group: number;
  threshold_pct: number;
  side_pct: number;
  reaction_s: number;
  rest_s: number;
}

/** The engine's `Setup` (`rope_reflection.py`) and the page's start: what the rope ends at, the pull on it, N, its mass and the
 *  second rope's, g a metre, and how long the hand's flick takes, s. No route: the page asks the port (`simulate/ropewave.ts`). */
export interface RopewaveRequest {
  end: "wall" | "ring" | "rope";
  tension_n: number;
  rope_g_m: number;
  second_g_m: number;
  flick_s: number;
}

/** The engine's `Setup` (`difference_tone.py`) and the page's start: the two flutes' tones, Hz, how loud each is, dB above the
 *  threshold of hearing, and the line the sound goes through. No route: the page asks the port (`simulate/thirdtone.ts`). */
export interface ThirdtoneRequest {
  first_hz: number;
  second_hz: number;
  level_db: number;
  bend: "straight" | "one_side" | "both_sides";
}

/** The engine's `Setup` (`space_throw.py`) and the page's start: the astronaut in her suit and one tool, kg, how many tools, the
 *  throw and the drift, m/s, the distance, m, and which way she throws. No route: the page asks the port (`simulate/spacethrow.ts`). */
export interface SpacethrowRequest {
  astronaut_kg: number;
  tool_kg: number;
  tools: number;
  throw_m_s: number;
  drift_m_s: number;
  gap_m: number;
  way: "away" | "towards";
}

/** The engine's `Coast` (`ekman_transport.py`) and the page's start: the wind along the coast, m/s, positive to the north, the
 *  latitude, positive in the north, and the warm layer, m. No route: the page asks the port (`simulate/upwelling.ts`). */
export interface UpwellingRequest {
  wind_m_s: number;
  latitude_deg: number;
  layer_m: number;
}

/** The engine's `Setup` (`wall_of_death.py`) and the page's start: the speed, km/h, the wall's diameter, m, the grip, and the
 *  centre of mass's distance from the wall, m. No route: the page asks the port (`simulate/wallrider.ts`). */
export interface WallriderRequest {
  speed_kmh: number;
  diameter_m: number;
  grip: number;
  height_m: number;
}

/** The engine's `Setup` (`packet_routing.py`) and the page's start: the share of pieces lost by chance, percent, the most pieces
 *  under way at once, the seed of the chance. No route: the page asks the port (`simulate/packets.ts`). */
export interface PacketsRequest {
  loss_percent: number;
  most: number;
  seed: number;
}

/** The engine's `Setup` (`gear_train_calendar.py`) and the page's start: the whole years and the days cranked, the teeth of the last
 *  driver in the Moon's train, the axles' distance in mm. No route: the page asks the port (`simulate/antikythera.ts`). */
export interface AntikytheraRequest {
  years: number;
  day: number;
  teeth: number;
  offset_mm: number;
}

/** The engine's `Setup` (`supernova_expansion.py`) and the page's start: matter and dark energy, shares of the critical density, and
 *  which measured point is looked at, from 0. No route: the page asks the port (`simulate/expandingspace.ts`). */
export interface ExpandingspaceRequest {
  matter: number;
  dark: number;
  point: number;
}

/** The engine's `Setup` (`chaos_game.py`) and the page's start: the polygon's corners, the share of the way that is jumped, how the
 *  next corner is found, how many jumps are done, and the draws' seed. No route: the page asks the port (`simulate/chaosgame.ts`). */
export interface ChaosgameRequest {
  sides: number;
  share: number;
  draw: "free" | "no_repeat" | "in_turn";
  points: number;
  seed: number;
}

/** The engine's `Setup` (`quantum_bomb.py`) and the page's start: what stands in the way, how many beam splitters the photon meets,
 *  and the photons lost from one to the next, percent. No route: the page asks the port (`simulate/bombtest.ts`). */
export interface BombtestRequest {
  way: "sensor" | "empty";
  splitters: number;
  loss_pct: number;
}

/** The engine's `Setup` (`golden_ratio.py`) and the page's start: what is measured, how many sticks and which draw of them, the ratio
 *  looked for, the tolerance in percent, and the two lengths shown. No route: the page asks the port (`simulate/goldenratio.ts`). */
export interface GoldenratioRequest {
  thing: "pentagram" | "parthenon" | "sticks";
  sticks: number;
  seed: number;
  target: "root2" | "threehalves" | "phi" | "root3" | "two";
  tolerance_pct: number;
  first: number;
  second: number;
}

/** The engine's `Setup` (`mars_time.py`) and the page's start: the sol of Curiosity's mission, when the team's shift begins on the rover's
 *  clock and how long it lasts in Martian hours, the office's clock ahead of UTC in hours. No route: the page asks the port
 *  (`simulate/marsday.ts`). */
export interface MarsdayRequest {
  sol: number;
  shift_h: number;
  length_h: number;
  zone_h: number;
}

/** The engine's `Setup` (`vortex_lock_in.py`) and the page's start: the wind, m/s, the share of the height that wears the spiral, %,
 *  the steel's logarithmic decrement and the chimney's height, m. No route: the page asks the port (`simulate/chimneyspiral.ts`). */
export interface ChimneyspiralRequest {
  wind_m_s: number;
  spiral_pct: number;
  decrement: number;
  height_m: number;
}

/** The engine's `Setup` (`carnot_limit.py`) and the page's start: the heat, MW, the steam and the cooling water, °C, the share of
 *  Carnot's limit, where the rest goes, and the river, m³/s. No route: the page asks the port (`simulate/coolingtower.ts`). */
export interface CoolingtowerRequest {
  heat_mw: number;
  hot_c: number;
  cold_c: number;
  share: number;
  cooling: "tower" | "river";
  river_m3_s: number;
}

/** The engine's `Setup` (`odour_threshold.py`) and the page's start: the substance, how many times a tenth was taken of one
 *  gram, the room in m³. No route: the page asks the port (`simulate/faintsmell.ts`). */
export interface FaintsmellRequest {
  substance: "propane" | "ethanol" | "limonene" | "sulphide" | "mercaptan" | "geosmin" | "cork";
  tenths: number;
  room_m3: number;
}

/** The engine's `Stroke` (`topspin_drop.py`) and the page's start: the speed off the racket, turns a second (topspin plus), the
 *  angle above the horizontal, the height it is hit at, and the surface. No route: the page asks the port (`simulate/topspin.ts`). */
export interface TopspinRequest {
  speed_m_s: number;
  spin_rev_s: number;
  angle_deg: number;
  height_m: number;
  court: "clay" | "grass";
}

/** The engine's `Setup` (`avogadro_count.py`) and the page's start: the silicon ball's diameter, mm, by how much it, nm, and the
 *  crystal's box, fm, may be off, and the zoom in powers of ten. No route: the page asks the port (`simulate/countatoms.ts`). */
export interface CountatomsRequest {
  diameter_mm: number;
  diameter_off_nm: number;
  spacing_off_fm: number;
  zoom: number;
}

/** The engine's `Setup` (`cable_stayed.py`) and the page's start: the road to a side and the pylon above it, m, cables to a side,
 *  how many hang already, and over how much of the pylon they are spread. No route: the page asks the port
 *  (`simulate/cablestay.ts`). */
export interface CablestayRequest {
  arm_m: number;
  height_m: number;
  cables: number;
  built: number;
  spread: number;
}

/** The engine's `Setup` (`horizon_refraction.py`) and the page's start: the latitude, degrees, the day of the year and the air's
 *  temperature at the eye, °C. No route: the page asks the port (`simulate/sunsetlate.ts`). */
export interface SunsetlateRequest {
  latitude_deg: number;
  season: "equinox" | "summer" | "winter";
  air_c: number;
}

/** The engine's `Setup` (`flea_jump.py`) and the page's start: the take-off speed, the length of the push, the time to load the
 *  spring, the muscles' power and share of the body, the angle, the flea's mass, and whether there is air. No route: the page asks
 *  the port (`simulate/fleajump.ts`). */
export interface FleajumpRequest {
  speed_m_s: number;
  push_mm: number;
  load_ms: number;
  muscle_w_kg: number;
  share: number;
  angle_deg: number;
  mass_mg: number;
  air: boolean;
}

/** The engine's `Bird` (`hover_flight.py`) and the page's start: the mass, g, the span and the wings' mean width, cm. No route:
 *  the page asks the port (`simulate/hummingbird.ts`). */
export interface HummingbirdRequest {
  mass_g: number;
  span_cm: number;
  width_cm: number;
}

/** The engine's `Setup` (`small_world.py`) and the page's start: the people on the ring, how many of the nearest each knows, the links
 *  moved, the other person's place on the ring, and the dice. No route: the page asks the port (`simulate/smallworld.ts`). */
export interface SmallworldRequest {
  people: number;
  friends: number;
  moved: number;
  other: number;
  seed: number;
}

/** The engine's `Setup` (`chandler_wobble.py`) and the page's start: how far the Earth yields, in per cent of a liquid one, and the radii
 *  of the free wobble and of the yearly swing, m. No route: the page asks the port (`simulate/chandler.ts`). */
export interface ChandlerRequest {
  yielding_pct: number;
  chandler_m: number;
  yearly_m: number;
}

/** The engine's `Throat` (`vocal_folds.py`) and the page's start: the breath's pressure, cm of water, the folds' tension against
 *  the usual, the gap at rest, mm, and whether the lower and the upper edge move on their own. No route: the page asks the port
 *  (`simulate/vocalfolds.ts`). */
export interface VocalfoldsRequest {
  pressure_cm: number;
  tension: number;
  gap_mm: number;
  edges: "free" | "locked";
}

/** The engine's `Fold` (`miura_fold.py`) and the page's start: the pull, per cent, the creases' slant, degrees, the panels along
 *  and across, and the sheet's thickness, mm. No route: the page asks the port (`simulate/origami.ts`). */
export interface OrigamiRequest {
  pull_pct: number;
  slant_deg: number;
  columns: number;
  strips: number;
  sheet_mm: number;
}

/** The engine's `Setup` (`submarine_ballast.py`) and the page's start: what the hull loses a metre, how much denser the water is below
 *  the layer, how much too deep the boat starts, and the water in its tank. No route: the page asks the port
 *  (`simulate/submarine.ts`). */
export interface SubmarineRequest {
  squeeze_kg_m: number;
  layer_kg_m3: number;
  offset_m: number;
  ballast_kg: number;
}

/** The engine's `Plant` (`tidal_barrage.py`) and the page's start: the tide's range, m, the wait after high water, h, the basin, km²,
 *  the turbines. No route: the page asks the port (`simulate/tidalpower.ts`). */
export interface TidalpowerRequest {
  range_m: number;
  wait_h: number;
  area_km2: number;
  turbines: number;
}

/** The engine's `Setup` (`mpemba_effect.py`) and the page's start: the two waters and the freezer, °C, what the beaker's wall lets
 *  through, W/(m²·K), a lid, how far the water can supercool, K, and the draw. No route: the page asks the port
 *  (`simulate/mpemba.ts`). */
export interface MpembaRequest {
  hot_c: number;
  cold_c: number;
  air_c: number;
  wall_w_m2k: number;
  lid: boolean;
  below_k: number;
  seed: number;
}

/** The engine's `Setup` (`layer_printing.py`) and the page's start: how the ball is printed, its diameter and wall, the layers' height
 *  and the thread's width, whether supports are printed, and how far the print is. No route: the page asks the port
 *  (`simulate/layerprint.ts`). */
export interface LayerprintRequest {
  way: "whole" | "domes" | "bowls";
  diameter_mm: number;
  wall_mm: number;
  layer_mm: number;
  width_mm: number;
  support: "on" | "off";
  done_pct: number;
}

/** The engine's `Setup` (`water_anomaly.py`) and the page's start: what the flask is made of, how warm its water is, and the share of
 *  it that is ice. No route: the page asks the port (`simulate/fourdegrees.ts`). */
export interface FourdegreesRequest {
  vessel: "quartz" | "lab" | "glass";
  temp_c: number;
  frozen: number;
}

/** The engine's `Setup` (`oil_on_waves.py`) and the page's start: the length of the short waves, and how strongly the film pulls
 *  itself together when it is stretched. No route: the page asks the port (`simulate/oilwave.ts`). */
export interface OilwaveRequest {
  wave_cm: number;
  film_mn_m: number;
}

/** The engine's `Setup` (`monte_carlo_tree.py`) and the page's start: the game so far as the string of its columns, the reader's side,
 *  how the games by lot are shared out, how many a move costs, and the lots' seed. No route: the page asks the port
 *  (`simulate/randomplayer.ts`). */
export interface RandomplayerRequest {
  moves: string;
  you: "first" | "second";
  way: "even" | "tree";
  games: number;
  seed: number;
}

/** The engine's `Roof` (`white_paint_cooling.py`) and the page's start: the shares of the sunlight it reflects and of a black
 *  body's heat it radiates, the noon sun, W/m², the air, °C, its relative humidity, %, the wind, m/s, and a film over it or not.
 *  No route: the page asks the port (`simulate/coolroof.ts`). */
export interface CoolroofRequest {
  reflects: number;
  emits: number;
  noon_w_m2: number;
  air_c: number;
  humidity_pct: number;
  wind_m_s: number;
  film: boolean;
}

/** The engine's `Setup` (`dipole_antenna.py`) and the page's start: the radio's frequency, MHz, the rod's whole length, m, and
 *  whether a coil sits in its middle. No route: the page asks the port (`simulate/antenna.ts`). */
export interface AntennaRequest {
  frequency_mhz: number;
  length_m: number;
  coil: boolean;
}

/** The engine's `Setup` (`lab_centrifuge.py`) and the page's start: the rotor's turns a minute, the tube's middle from the axle, cm, the
 *  red cells' share of the blood, %, and how many sink as one clump. No route: the page asks the port (`simulate/centrifuge.ts`). */
export interface CentrifugeRequest {
  rpm: number;
  radius_cm: number;
  haematocrit_pct: number;
  cells: number;
}

/** The engine's `Setup` (`touched_string.py`) and the page's start: where the string is plucked and where the finger touches it,
 *  shares of its length from the bridge. No route: the page asks the port (`simulate/pluckpoint.ts`). */
export interface PluckpointRequest {
  pluck_at: number;
  touch_at: number;
}

/** The engine's `Setup` (`weigh_sun.py`) and the page's start: whom to weigh, how far off its companion is, how long a lap takes and the
 *  trial weight, in that system's units. No route: the page asks the port (`simulate/weighsun.ts`). */
export interface WeighsunRequest {
  system: "sun" | "earth" | "jupiter" | "double" | "hole";
  distance: number;
  lap: number;
  trial: number;
}

/** The engine's `Setup` (`motion_blind.py`) and the page's start: how the pattern turns, the dots' brightness step, one dot or three,
 *  the picture's width on the reader's screen, cm, and how wide a dot is drawn, degrees. No route: the page asks the port
 *  (`simulate/vanishingdots.ts`). */
export interface VanishingdotsRequest {
  pattern: "fast" | "slow" | "static" | "none";
  step: number;
  dots: number;
  wide_cm: number;
  dot_deg: number;
}

/** The engine's `World` (`ice_albedo.py`) and the page's start: the Sun in percent of today's, and the heat a stronger greenhouse
 *  holds back beyond today's. No route: the page asks the port (`simulate/snowball.ts`). */
export interface SnowballRequest {
  sun_pct: number;
  gas_w_m2: number;
}

/** The engine's `Hail` (`hail_impact.py`) and the page's start: the reader's stone and the one beside it, cm across, and the drag
 *  coefficient of both. No route: the page asks the port (`simulate/hailstone.ts`). */
export interface HailstoneRequest {
  stone_cm: number;
  other_cm: number;
  drag: number;
}

/** The engine's `Setup` (`surface_walker.py`) and the page's start: which water strider, how many times nature's size, how many more
 *  of its kind it carries, the water's surface tension and the angle at which it touches the legs. No route: the page asks the
 *  port (`simulate/waterstrider.ts`). */
export interface WaterstriderRequest {
  animal: "paludum" | "tigrina" | "gigas";
  times: number;
  riders: number;
  tension_mn_m: number;
  contact_deg: number;
}

/** The engine's `Slide` (`drawn_slide.py`) and the page's start: how far along the finish lies and the five corners' depths below
 *  the start, m. No route: the page asks the port (`simulate/fastestslide.ts`). */
export interface FastestslideRequest {
  run_m: number;
  depths_m: number[];
}

/** The engine's `Setup` (`hydrogen_storage.py`) and the page's start: the shares that electrolyser, fuel cell and electronics keep, the
 *  kWh to squeeze a kilogram, the hours the store lasts, its fillings a year, the electricity's price, ct. No route: the page asks the
 *  port (`simulate/hydrogenstore.ts`). */
export interface HydrogenstoreRequest {
  electrolyser: number;
  squeeze_kwh_kg: number;
  cell: number;
  electronics: number;
  hours: number;
  fills: number;
  price_ct: number;
}

/** The engine's `Setup` (`retaining_wall.py`) and the page's start: the wall's height and the width of its foot, m, the soil's
 *  angle of friction and its density without the rain's water, t/m³, and the friction at the foot. No route: the page asks the
 *  port (`simulate/retainingwall.ts`). */
export interface RetainingwallRequest {
  height_m: number;
  foot_m: number;
  friction_deg: number;
  density: number;
  grip: number;
}

/** The engine's `Setup` (`stopping_rule.py`), the page's start: the seed of the draws, the families, when they stop, the most
 *  children of a family and a girl's chance, %. No route: the page asks the port (`simulate/firstgirl.ts`). */
export interface FirstgirlRequest {
  seed: number;
  families: number;
  rule: "girl" | "ahead" | "both" | "two";
  most: number;
  girl_pct: number;
}

/** The engine's `Setup` (`flammability_limits.py`) and the page's start: the gas, its share of the room's air in percent by
 *  volume, the room in m³. No route: the page asks the port (`simulate/gaslimits.ts`). */
export interface GaslimitsRequest {
  gas: "methane" | "propane" | "butane" | "hydrogen";
  share_pct: number;
  room_m3: number;
}

/** The engine's `Setup` (`magnetic_track.py`) and the page's start: the particle, its charge, whether it comes from below, its
 *  momentum in MeV/c, the field, and the lead plate, 0 for none. No route: the page asks the port (`simulate/curvedtrack.ts`). */
export interface CurvedtrackRequest {
  particle: "electron" | "muon" | "proton";
  charge: number;
  from_below: boolean;
  momentum_mev: number;
  field_t: number;
  plate_mm: number;
}

/** The engine's `Setup` (`liquid_rope.py`) and the page's start: how thick the liquid is, how much of it flows, how wide the opening
 *  is and how far the thread falls. No route: the page asks the port (`simulate/honeycoil.ts`). */
export interface HoneycoilRequest {
  viscosity_cm2_s: number;
  flow_ml_s: number;
  opening_mm: number;
  height_cm: number;
}

/** The engine's `Setup` (`ridge_matching.py`) and the page's start: how many points must agree, the share of them that is read, and
 *  the draw of the fingers. No route: the page asks the port (`simulate/fingerprint.ts`). */
export interface FingerprintRequest {
  needed: number;
  read: number;
  seed: number;
}

/** The engine's `Setup` (`mass_law.py`) and the page's start: a square metre of the wall, kg, its leaves, the gap between them
 *  and the slit at the foot, mm, and the tone, Hz. No route: the page asks the port (`simulate/heavywall.ts`). */
export interface HeavywallRequest {
  mass_kg_m2: number;
  leaves: number;
  gap_mm: number;
  slit_mm: number;
  tone_hz: number;
}

/** The engine's `Balloon` (`static_cling.py`) and the page's start: the charge on a square metre, µC, the rubbed spot's radius, cm,
 *  the rubber's mass, g, the friction coefficient, the charge's half-life and the time since rubbing, min, and the wall. No route:
 *  the page asks the port (`simulate/clingballoon.ts`). */
export interface ClingballoonRequest {
  density_uc: number;
  spot_cm: number;
  mass_g: number;
  friction: number;
  half_life_min: number;
  time_min: number;
  wall: "metal" | "concrete" | "plastic" | "paper";
}

/** The engine's `Setup` (`inertial_scale.py`) and the page's start: the person and what of it is loose, kg, how often a second the
 *  loose part would swing by itself, how many swings are timed, and where. No route: the page asks the port (`simulate/weighinorbit.ts`). */
export interface WeighinorbitRequest {
  person_kg: number;
  loose_kg: number;
  loose_hz: number;
  swings: number;
  where: "orbit" | "moon" | "earth";
}

/** The engine's `Setup` (`gauss_rifle.py`) and the page's start: the steel balls in front of the middle one and behind it, how fast
 *  the ball is sent off, and what lies in the middle. No route: the page asks the port (`simulate/gaussgun.ts`). */
export interface GaussgunRequest {
  front: number;
  behind: number;
  push_m_s: number;
  middle: "magnet" | "steel";
}

/** The engine's `Setup` (`koch_snowflake.py`) and the page's start: how often bumps were set on, how steeply a bump rises, degrees, and
 *  how often the lens has enlarged the tip. No route: the page asks the port (`simulate/kochisland.ts`). */
export interface KochislandRequest {
  steps: number;
  bend_deg: number;
  zoom: number;
}

/** The engine's `Crock` (`lactic_ferment.py`) and the page's start: how warm it stands, °C, the salt, %, the lactic bacteria at the
 *  start as a power of ten in a millilitre, and whether there are any. No route: the page asks the port (`simulate/sauerkraut.ts`). */
export interface SauerkrautRequest {
  temp_c: number;
  salt_pct: number;
  start_log: number;
  lactic: boolean;
}

/** The engine's `Dough` (`gluten_dough.py`) and the page's start: how strongly the dough stiffens as it is stretched, by how much a
 *  wall's thinnest spot is thinner, %, and the fresh yeast, g. No route: the page asks the port (`simulate/dough.ts`). */
export interface DoughRequest {
  stiffening: number;
  thinner_pct: number;
  yeast_g: number;
}

/** The engine's `Bowl` (`egg_foam.py`) and the page's start: how long the whisk has run, s, and how many drops of yolk fell in. No route:
 *  the page asks the port (`simulate/eggwhite.ts`). */
export interface EggwhiteRequest {
  whisk_s: number;
  yolk_drops: number;
}

/** The engine's `Setup` (`insulin_loop.py`) and the page's start: the glucose eaten, g, after how long half of it has left the stomach,
 *  min, the fasting glucose, mmol/L, and how strongly the pancreas answers, 1 as published. No route: the page asks the port
 *  (`simulate/sugarcurve.ts`). */
export interface SugarcurveRequest {
  sugar_g: number;
  half_min: number;
  fasting_mmol_l: number;
  answer: number;
}

/** The engine's `Setup` (`gravitropism.py`) and the page's start: the angle the pot is laid at, degrees, the length that can bend, cm,
 *  the straightening, 1/h, and whether and after how many hours the pot is put on the turning disc. No route: the page asks the port
 *  (`simulate/upwardstem.ts`). */
export interface UpwardstemRequest {
  tilt_deg: number;
  length_cm: number;
  straighten_h: number;
  pot: "still" | "disc";
  disc_h: number;
}

/** The engine's `Door` (`critical_damping.py`) and the page's start: in a frame or swinging through, the door's mass, kg, the spring,
 *  N·m a radian, and the oil, N·m·s a radian. No route: the page asks the port (`simulate/doorcloser.ts`). */
export interface DoorcloserRequest {
  kind: "frame" | "swing";
  mass_kg: number;
  spring_nm: number;
  oil_nms: number;
}

/** The engine's `Setup` (`interleaved_songs.py`) and the page's start: the second song, how far it is moved up, semitones, and the
 *  time from tone to tone, ms. No route: the page asks the port (`simulate/splittune.ts`). */
export interface SplittuneRequest {
  song: "twinkle" | "lamb" | "joy";
  shift_st: number;
  gap_ms: number;
}

/** The engine's `Den` (`hibernation.py`) and the page's start: the burrow, °C, the days in torpor, the hours awake, the fat, g, and
 *  whether the marmot hibernates. No route: the page asks the port (`simulate/hibernate.ts`). */
export interface HibernateRequest {
  burrow_c: number;
  torpor_d: number;
  awake_h: number;
  fat_g: number;
  hibernates: boolean;
}

/** The engine's `Supply` (`diode_bridge.py`) and the page's start: how many diodes, whether the capacitor is in, its capacitance, the
 *  load, the source's frequency and the voltage one diode keeps. No route: the page asks the port (`simulate/rectifier.ts`). */
export interface RectifierRequest {
  diodes: 0 | 1 | 4;
  smoothed: boolean;
  capacitor_uf: number;
  load_ohm: number;
  hertz: number;
  drop_v: number;
}

/** The engine's `Can` (`spray_cooling.py`) and the page's start: the propellant, whether vapour or liquid leaves, the filling, g, the
 *  valve's flow at 20 °C, g/s, and the room, °C. No route: the page asks the port (`simulate/spraycan.ts`). */
export interface SpraycanRequest {
  gas: "butane" | "isobutane" | "r134a";
  tap: "vapour" | "liquid";
  fill_g: number;
  flow_g_s: number;
  room_c: number;
}

/** The engine's `Setup` (`hyperfine_21cm.py`) and the page's start: the telescope's direction, degrees from the galaxy's centre, the
 *  speed looked at, km/s, and the galaxy's rotation, km/s. No route: the page asks the port (`simulate/hydrogenline.ts`). */
export interface HydrogenlineRequest {
  longitude: number;
  speed: number;
  rotation: number;
}

/** The engine's `Jump` (`long_jump_angle.py`) and the page's start: which of the three men, the take-off angle and his speeds in percent
 *  of the measured ones. No route: the page asks the port (`simulate/longjump.ts`). */
export interface LongjumpRequest {
  athlete: "first" | "second" | "third";
  angle_deg: number;
  pace: number;
}
/** The engine's `Swing` (`hammer_nail.py`) and the page's start: the hand's push, the way over which it pushes the hammer, and the
 *  hammer's mass. No route: the page asks the port (`simulate/hammernail.ts`). */
export interface HammernailRequest {
  push_n: number;
  path_m: number;
  hammer_kg: number;
}
/** The engine's `Drop` (`terminal_fall.py`) and the page's start: how deep it goes down, the reader's own body's mass and how much
 *  area it turns to the air. No route: the page asks the port (`simulate/mousefall.ts`). */
export interface MousefallRequest {
  height_m: number;
  mass_kg: number;
  spread: number;
}
/** The engine's `Throw` (`discus_flight.py`) and the page's start: the wind, minus from behind, the speed, the direction above the
 *  level and how far the disc's front stands up. No route: the page asks the port (`simulate/discusthrow.ts`). */
export interface DiscusthrowRequest {
  wind_m_s: number;
  speed_m_s: number;
  release_deg: number;
  tilt_deg: number;
}

/** The engine's `Trip` (`flettner_rotor.py`) and the page's start: the wind, how many degrees off the bow it comes from, and the
 *  rotors' turns a minute (minus the wrong way round). No route: the page asks the port (`simulate/flettner.ts`). */
export interface FlettnerRequest {
  wind_m_s: number;
  wind_deg: number;
  turns_min: number;
}

/** The engine's `Setup` (`euler_polyhedron.py`) and the page's start: the solid, how many of its corners are cut off and on how many
 *  of its faces a roof stands. No route: the page asks the port (`simulate/eulersolid.ts`). */
export interface EulersolidRequest {
  solid: "tetrahedron" | "cube" | "octahedron" | "dodecahedron" | "icosahedron" | "ring";
  cuts: number;
  roofs: number;
}

/** The engine's `Setup` (`herd_immunity.py`) and the page's start: how contagious, the vaccinated share, the share of the
 *  unprotected who live together, and who meets whom. No route: the page asks the port (`simulate/herdimmunity.ts`). */
export interface HerdimmunityRequest {
  r0: number;
  vaccinated: number;
  clustered: number;
  meet: "neighbours" | "anyone";
}

/** The engine's `Setup` (`poll_margin.py`) and the page's start: the true share of yes, the country's people, how many are asked, how
 *  much more readily those answer who say no, and the dice. No route: the page asks the port (`simulate/polling.ts`). */
export interface PollingRequest {
  share: number;
  people: number;
  asked: number;
  eager: number;
  seed: number;
}

/** The engine's `Setup` (`return_period.py`) and the page's start: the flood the houses are safe up to and the years looked at, the
 *  river's drift in m³/s a year, the years measured, and the dice. No route: the page asks the port (`simulate/hundredflood.ts`). */
export interface HundredfloodRequest {
  period: number;
  years: number;
  drift: number;
  measured: number;
  seed: number;
}

/** The engine's `Setup` (`small_samples.py`) and the page's start: every pupil's chance to pass, the spread of the schools' real
 *  differences, the smallest school's pupils, and the dice. No route: the page asks the port (`simulate/smallvillages.ts`). */
export interface SmallvillagesRequest {
  chance: number;
  differ: number;
  smallest: number;
  seed: number;
}

/** The engine's `Setup` (`friendship_paradox.py`) and the page's start: which net of friends, and for the town drawn at random how
 *  unevenly friendships fall, how many there are, and the dice. No route: the page asks the port (`simulate/friendsfriends.ts`). */
export interface FriendsfriendsRequest {
  net: "eight" | "star" | "six" | "town";
  uneven: number;
  links: number;
  seed: number;
}

/** One of the nine words the page makes points of (`word_vectors.py`). */
type Vectorword = "king" | "queen" | "prince" | "princess" | "man" | "woman" | "boy" | "girl" | "pawn";

/** The engine's `Setup` (`word_vectors.py`) and the page's start: the question a − b + c, the king's lines from chess, and the rule by
 *  which the answer is sought. No route: the page asks the port (`simulate/wordvectors.ts`). */
export interface WordvectorsRequest {
  a: Vectorword;
  b: Vectorword;
  c: Vectorword;
  chess: number;
  rule: "usual" | "open" | "alone";
}

/** The engine's `Setup` (`serial_position.py`) and the page's start: how many words, how long each one stands, how long one counts
 *  backwards before recall, seconds, and the place of the word looked at. No route: the page asks the port (`simulate/wordlist.ts`). */
export interface WordlistRequest {
  words: number;
  pace_s: number;
  pause_s: number;
  place: number;
}

/** The engine's `Bearing` (`ball_bearing.py`) and the page's start: which ring turns, the balls' diameter and number, the wheel's
 *  mass and its turns a minute. No route: the page asks the port (`simulate/ballbearing.ts`). */
export interface BallbearingRequest {
  driven: "inner" | "outer";
  ball_mm: number;
  balls: number;
  mass_kg: number;
  turns_min: number;
}

/** The engine's `Setup` (`hash_chain.py`) and the page's start: the zero bits a fingerprint must begin with, the forged entry (0: none),
 *  the forger's share of the computing power, and the blocks the others have found meanwhile. No route: the page asks the port
 *  (`simulate/blockchain.ts`). */
export interface BlockchainRequest {
  bits: number;
  altered: number;
  share: number;
  behind: number;
}

/** The engine's `Setup` (`direct_imaging.py`) and the page's start: the planet, how far off its star is, the telescope's diameter,
 *  the wavelength, whether a disc covers the star, and the light wave's error. No route: the page asks the port
 *  (`simulate/hiddenplanet.ts`). */
export interface HiddenplanetRequest {
  planet: "earth" | "jupiter" | "young";
  distance_ly: number;
  telescope_m: number;
  wave_um: number;
  disc: "off" | "on";
  rough_nm: number;
}

/** The engine's `Setup` (`uranium_pellet.py`) and the page's start: the fuel pellet, mm, its burn-up and the coal's heat. No route: the
 *  page asks the port (`simulate/uraniumpellet.ts`). */
export interface UraniumpelletRequest {
  diameter_mm: number;
  length_mm: number;
  burnup_gwd_t: number;
  coal_mj_kg: number;
}

/** The engine's `Race` (`capillary_rise.py`) and the page's start: the glass tube's inner width, mm, the contact angle, degrees, what
 *  each side of the wet paper gives off, g/(m²·h), and the time, min. No route: the page asks the port (`simulate/papertowel.ts`). */
export interface PapertowelRequest {
  width_mm: number;
  angle_deg: number;
  drying_g: number;
  time_min: number;
}

/** The engine's `Fence` (`picket_echo.py`) and the page's start: from picket to picket, m, how many pickets, the clapper's distance from
 *  the fence's line and how far along it the first picket stands, m. No route: the page asks the port (`simulate/picketfence.ts`). */
export interface PicketfenceRequest {
  spacing_m: number;
  pickets: number;
  distance_m: number;
  beside_m: number;
}

/** The engine's `Mug` (`thermochromic.py`) and the page's start: the coating, whether the mug was cold or hot before, the drink and
 *  the room, °C. No route: the page asks the port (`simulate/magicmug.ts`). */
export interface MagicmugRequest {
  coating: "mixture" | "capsules" | "pen";
  before: "cold" | "hot";
  drink_c: number;
  room_c: number;
}

/** The engine's `Setup` (`band_gap.py`) and the page's start: the row's atoms, their spacing in nm and outer electrons each; a real
 *  solid's gap in eV, its temperature in °C and the light on it in nm. No route: the page asks the port (`simulate/bandgap.ts`). */
export interface BandgapRequest {
  atoms: number;
  spacing_nm: number;
  electrons: number;
  gap_ev: number;
  warmth_c: number;
  light_nm: number;
}

/** The engine's `Setup` (`banked_curve.py`) and the page's start: the speed, km/h, the bend's radius, m, the road's tilt, degrees, and
 *  the tyres' grip. No route: the page asks the port (`simulate/bankedcurve.ts`). */
export interface BankedcurveRequest {
  speed_kmh: number;
  radius_m: number;
  bank_deg: number;
  grip: number;
}

/** The engine's `Setup` (`escalator_flow.py`) and the page's start: the crowd, the share that walks, how it queues, the height, m, the
 *  escalator's and a walker's speed on it, m/s, the steps a standing person takes up. No route: the page asks the port
 *  (`simulate/escalator.ts`). */
export interface EscalatorRequest {
  people: number;
  share: number;
  queue: "mixed" | "sorted";
  rise_m: number;
  belt_m_s: number;
  walk_m_s: number;
  stand_steps: number;
}

/** The engine's `Setup` (`urban_heat.py`) and the page's start: the houses' height in street widths, the stone's heat penetration,
 *  J/(m²·K·√s), the share of its sunlight that evaporates water in the town, the wind, m/s, and the noon sun, W/m². No route: the
 *  page asks the port (`simulate/warmcity.ts`). */
export interface WarmcityRequest {
  walls: number;
  stone: number;
  green: number;
  wind_m_s: number;
  sun_w_m2: number;
}

/** The engine's `Vent` (`eruption_column.py`) and the page's start: ash and steam, kg a second, how fast they come out, m/s, how much of
 *  them is steam, per cent, and how hot they are, °C. No route: the page asks the port (`simulate/ashcloud.ts`). */
export interface AshcloudRequest {
  rate_kg_s: number;
  speed_m_s: number;
  gas_pct: number;
  heat_c: number;
}

/** The engine's `Setup` (`interleaved_books.py`) and the page's start: the sheets in each book, the gap from a spine to where the books
 *  overlap, mm, a sheet's thickness, mm, the friction of paper on paper, and whether every other sheet is out. No route: the page asks the
 *  port (`simulate/phonebooks.ts`). */
export interface PhonebooksRequest {
  sheets: number;
  gap_mm: number;
  thickness_mm: number;
  friction: number;
  books: "whole" | "thinned";
}

/** The engine's `Setup` (`chest_tipping.py`) and the page's start: the drawers pulled out and how far, m, the clothes in each, kg, the
 *  chest's depth, m, its cabinet, kg, and the child at an open drawer, kg. No route: the page asks the port (`simulate/drawers.ts`). */
export interface DrawersRequest {
  open: number;
  reach_m: number;
  clothes_kg: number;
  depth_m: number;
  body_kg: number;
  child_kg: number;
  child: "still" | "climbs";
}

/** The engine's `Setup` (`saturn_rings.py`) and the page's start: pieces or one disc, the marked piece's distance from Saturn's middle,
 *  km, how steeply one looks down on the ring, degrees, its thickness, m, and the model's width, km. No route: the page asks the port
 *  (`simulate/saturnrings.ts`). */
export interface SaturnringsRequest {
  kind: "pieces" | "disc";
  radius_km: number;
  look_deg: number;
  thick_m: number;
  model_km: number;
}

/** The engine's `Look` (`door_viewer.py`) and the page's start: the viewer or the bare hole, the eye's side of the door, its distance
 *  from the glass, mm, and the visitor beside and before the door, m. No route: the page asks the port (`simulate/doorviewer.ts`). */
export interface DoorviewerRequest {
  build: "wide" | "slim" | "hole";
  side: "inside" | "outside";
  eye_mm: number;
  aside_m: number;
  away_m: number;
}

/** The engine's `Setup` (`kite_equilibrium.py`) and the page's start: the wind, m/s, how steeply the kite stands to it, degrees, its mass,
 *  kg, and how fast the hand reels, m/s. No route: the page asks the port (`simulate/kitefly.ts`). */
export interface KiteflyRequest {
  wind_m_s: number;
  tilt_deg: number;
  mass_kg: number;
  reel_m_s: number;
}

/** The engine's `Setup` (`geothermal_gradient.py`) and the page's start: the tunnel's depth under the summit and the summit's height
 *  over the valley, m, km from valley to valley, the heat from below, mW/m², what the rock conducts, W/(m·K), and the place in the
 *  tunnel, 0 to 1. No route: the page asks the port (`simulate/warmrock.ts`). */
export interface WarmrockRequest {
  depth_m: number;
  relief_m: number;
  width_km: number;
  flow_mw_m2: number;
  conducts_w_mk: number;
  place: number;
}

/** The engine's `Setup` (`metal_detector.py`) and the page's start: what lies in the sand, how deep and how far beside the coil's middle,
 *  m, the coil's diameter, m, and the shortest fall let through, µs. No route: the page asks the port (`simulate/metaldetector.ts`). */
export interface MetaldetectorRequest {
  find: "silver" | "franc" | "pull" | "gold" | "foil";
  depth_m: number;
  side_m: number;
  coil_m: number;
  reject_us: number;
}

/** The engine's `Setup` (`stair_climb.py`) and the page's start: how far up, the climber's mass, kg, steps a minute, a step's height, cm,
 *  and the share of their energy the muscles make work of. No route: the page asks the port (`simulate/stairclimb.ts`). */
export interface StairclimbRequest {
  goal: "storey" | "stairwell" | "eiffel" | "everest";
  person_kg: number;
  pace_min: number;
  step_cm: number;
  efficiency: number;
}

/** The engine's `Ride` (`eardrum_pressure.py`) and the page's start: the valley and the climb in m, the minutes each way, the tube's
 *  opening pressure in hPa, whether the passenger swallows every minute. No route: the page asks the port (`simulate/earpop.ts`). */
export interface EarpopRequest {
  valley_m: number;
  rise_m: number;
  minutes: number;
  opening_hpa: number;
  swallow: "never" | "minute";
}

/** The engine's `Look` (`lookback_time.py`) and the page's start: which of the fifteen things one looks at, from 0, and how much of
 *  its light's time has passed, percent. No route: the page asks the port (`simulate/lookback.ts`). */
export interface LookbackRequest {
  target: number;
  way_pct: number;
}

/** The engine's `Setup` (`flytrap_count.py`) and the page's start: the seconds between the clock's touches, and the open leaf's bulge,
 *  1/m. No route: the page asks the port (`simulate/flytrap.ts`). */
export interface FlytrapRequest {
  gap_s: number;
  bulge_per_m: number;
}

/** The engine's `Burst` (`firework_shell.py`) and the page's start: the shell's size, how fast its stars leave, by what share this
 *  differs, how fast the shell still flies sideways, and air or none. No route: the page asks the port (`simulate/fireworks.ts`). */
export interface FireworksRequest {
  shell: "2.5" | "4" | "5" | "6";
  speed_m_s: number;
  scatter: number;
  drift_m_s: number;
  air: boolean;
}

/** The engine's `Setup` (`group_velocity.py`) and the page's start: from crest to crest, cm, and how many waves stand in the group.
 *  No route: the page asks the port (`simulate/groupwave.ts`). */
export interface GroupwaveRequest {
  wave_cm: number;
  waves: number;
}

/** The engine's `Setup` (`ball_cone_cylinder.py`) and the page's start: side by side or on the lever, where the cut lies, how long the
 *  ball is for its width. No route: the page asks the port (`simulate/archimedes.ts`). */
export interface ArchimedesRequest {
  way: "slices" | "lever";
  cut_pct: number;
  stretch_pct: number;
}

/** The engine's `Setup` (`steam_heat.py`) and the page's start: a gram each or two jugs of milk, how far the gram cools, °C, the milk, g,
 *  its temperature before and after, °C, and the steam's share of vapour. No route: the page asks the port (`simulate/steamburn.ts`). */
export interface SteamburnRequest {
  scene: "gram" | "milk";
  end_c: number;
  milk_g: number;
  start_c: number;
  goal_c: number;
  dry: number;
}

/** The engine's `Setup` (`resonant_coupling.py`) and the page's start: how far the phone's coil is from the charger's and how far beside
 *  it, mm, both coils' quality, and whether the phone's capacitor is there. No route: the page asks the port (`simulate/wirelesscharge.ts`). */
export interface WirelesschargeRequest {
  gap_mm: number;
  offset_mm: number;
  quality: number;
  tuned: boolean;
}

/** The engine's `Setup` (`binary_magic.py`) and the page's start: how many cards, the number thought of, and the first number of the
 *  card told wrongly (0: none). No route: the page asks the port (`simulate/binarycards.ts`). */
export interface BinarycardsRequest {
  cards: number;
  number: number;
  slip: number;
}

/** The engine's `Night` (`moon_brightness.py`) and the page's start: days from full moon, negative before it. No route: the page asks
 *  the port (`simulate/halfmoon.ts`). */
export interface HalfmoonRequest {
  day: number;
}

/** The engine's `Way` (`sound_absorption_air.py`) and the page's start: how far the flash is, m, the air's temperature, °C, and its
 *  relative humidity, %. No route: the page asks the port (`simulate/distantthunder.ts`). */
export interface DistantthunderRequest {
  distance_m: number;
  celsius: number;
  humidity: number;
}

/** The engine's `Cruise` (`pid_control.py`) and the page's start: the cruise control's three gains, shares of full throttle a m/s, a
 *  metre and a m/s², the hill, degrees, the engine's lag, s, and whether the integral part is held back at full throttle. No route:
 *  the page asks the port (`simulate/autopilot.ts`). */
export interface AutopilotRequest {
  p: number;
  i: number;
  d: number;
  slope_deg: number;
  lag_s: number;
  capped: boolean;
}

/** The engine's `Look` (`gamma_spectrum.py`) and the page's start: the sample, the crystal, its blur in per cent at 661.7 keV, how many
 *  pulses are counted and where the mark stands, keV. No route: the page asks the port (`simulate/gammaspec.ts`). */
export interface GammaspecRequest {
  sample: "banana" | "granite" | "bolete" | "smoke" | "cobalt";
  crystal: "nai" | "germanium";
  blur_pct: number;
  counts: number;
  mark_kev: number;
}

/** The engine's `Setup` (`screw_thread.py`) and the page's start: the metric thread's size, mm, how many threads wind side by side, the
 *  friction, the torque it is tightened with, N·m, what the head runs on and whether the joint slides. No route: the page asks the port
 *  (`simulate/screwthread.ts`). */
export interface ScrewthreadRequest {
  size: 4 | 6 | 8 | 12;
  starts: number;
  friction: number;
  torque_nm: number;
  head: "rubs" | "rolls";
  joint: "still" | "slides";
}

/** The engine's `Setup` (`energy_density.py`) and the page's start: car or plane, the range, the battery's Wh a kilogram, the shares that
 *  reach the wheels from battery and fuel, the car's speed, the plane's glide ratio. No route: the page asks the port
 *  (`simulate/batterycar.ts`). */
export interface BatterycarRequest {
  vehicle: "car" | "plane";
  range_km: number;
  battery_wh_kg: number;
  electric: number;
  engine: number;
  speed_km_h: number;
  glide: number;
}

/** The engine's `Setup` (`anchoring.py`), the page's start: the seed of the wheel and of the invented people, how many are in each
 *  group, the low and the high number they see, and the pull, %. No route: the page asks the port (`simulate/firstnumber.ts`). */
export interface FirstnumberRequest {
  seed: number;
  people: number;
  low: number;
  high: number;
  pull_pct: number;
}

/** The engine's `Rig` (`adiabatic_pump.py`) and the page's start: the tyre's overpressure, bar, and volume, L, the pump's bore, mm, and
 *  stroke, cm, and how a stroke goes. No route: the page asks the port (`simulate/bicyclepump.ts`). */
export interface BicyclepumpRequest {
  bar: number;
  tyre_l: number;
  bore_mm: number;
  stroke_cm: number;
  manner: "quick" | "slow";
}

/** The engine's `Setup` (`lorenz_attractor.py`) and the page's start: the air, the digit after the point in which the two starts differ,
 *  the numbered weather and the moment, units of time. No route: the page asks the port (`simulate/butterflyeffect.ts`). */
export interface ButterflyeffectRequest {
  air: "calm" | "wild";
  digit: number;
  weather: number;
  t: number;
}

/** The engine's `Setup` (`lotus_leaf.py`) and the page's start: the skin, the drop, the leaf's tilt, the angle of water on the smooth
 *  wax, the share of tops under the drop, the roughness, and whether dirt lies on it. No route: the page asks the port
 *  (`simulate/lotus.ts`). */
export interface LotusRequest {
  surface: "air" | "wet" | "smooth";
  volume_ul: number;
  tilt_deg: number;
  wax_deg: number;
  share_pct: number;
  roughness: number;
  dirty: boolean;
}

/** The engine's `Setup` (`pair_spin.py`) and the page's start: the two masses, how far apart their centres of mass are and how far the
 *  common one is from the axis, m, the turning, rad/s, and the share of every distance left once they have pulled in. No route: the
 *  page asks the port (`simulate/deathspiral.ts`). */
export interface DeathspiralRequest {
  he_kg: number;
  she_kg: number;
  apart_m: number;
  offset_m: number;
  turn_rad_s: number;
  closer: number;
}

/** The engine's `Setup` (`mandelbrot_set.py`) and the page's start: the place `c`, the middle of the map, its magnification in noughts,
 *  the rounds a place of the map is given, and how many rounds of the one place are drawn. No route: the page asks the port
 *  (`simulate/mandelbrot.ts`). */
export interface MandelbrotRequest {
  re: number;
  im: number;
  at_re: number;
  at_im: number;
  zeros: number;
  limit: number;
  shown: number;
}

/** The engine's `Stream` (`plateau_rayleigh.py`) and the page's start: the stream's thickness and speed at the tap, how far it falls,
 *  left alone or pushed, and the pushed ripple's length, in radii, and height. No route: the page asks the port
 *  (`simulate/tapbeads.ts`). */
export interface TapbeadsRequest {
  diameter_m: number;
  speed_m_s: number;
  height_m: number;
  mode: "still" | "push";
  wave_radii: number;
  ripple_m: number;
}

/** The engine's `Cow` (`isotope_generator.py`) and the page's start: milked by the clock every so many hours (0: never), the hours
 *  since the week began. No route: the page asks the port (`simulate/atommilk.ts`). */
export interface AtommilkRequest {
  every: number;
  hours: number;
}

/** The engine's `Setup` (`cable_reel.py`) and the page's start: what the device draws, how many layers are still on the reel, the air.
 *  No route: the page asks the port (`simulate/cablereel.ts`). */
export interface CablereelRequest {
  watts: number;
  layers: number;
  room_c: number;
}

/** The engine's `Ear` (`middle_ear.py`) and the page's start: the areas of eardrum and footplate, the lever, what lies behind the oval
 *  window, and whether the bones are there. No route: the page asks the port (`simulate/earbones.ts`). */
export interface EarbonesRequest {
  drum_mm2: number;
  plate_mm2: number;
  lever: number;
  behind: "inner" | "water";
  bones: "with" | "without";
}

/** The engine's `Setup` (`pinhole_camera.py`) and the page's start: the hole's shape and width, how far the screen is, and how much of
 *  the Sun's width the Moon covers. No route: the page asks the port (`simulate/pinhole.ts`). */
export interface PinholeRequest {
  shape: "triangle" | "square" | "round";
  hole_mm: number;
  distance_m: number;
  covered: number;
}

/** The engine's `Setup` (`dust_cyclone.py`) and the page's start: a grain's size, µm, how many cyclones, how wide each, cm, the air
 *  through all of them, L/s, and the dust's density, kg/m³. No route: the page asks the port (`simulate/dustcyclone.ts`). */
export interface DustcycloneRequest {
  grain_um: number;
  cyclones: number;
  wide_cm: number;
  air_l_s: number;
  dust_kg_m3: number;
}

/** The engine's `Lamp` (`luminous_efficacy.py`) and the page's start: the kind of lamp, how hot its wire is, K, the share of the
 *  power a diode turns into light, and the single colour's wavelength, nm. No route: the page asks the port (`simulate/lumens.ts`). */
export interface LumensRequest {
  kind: "wire" | "led" | "line";
  temperature_k: number;
  light_share: number;
  wavelength_nm: number;
}

/** The engine's `Setup` (`penney_game.py`) and the page's start: the seed of the tosses, the games played, the first player's row of
 *  three heads (H) or tails (T) and the second's. No route: the page asks the port (`simulate/threeflips.ts`). */
export interface ThreeflipsRequest {
  seed: number;
  games: number;
  first: string;
  second: string;
}

/** The engine's `Setup` (`plumb_line_mountain.py`) and the page's start: the mountain, how far up the two plumb lines hang (a share of its
 *  height), and the densities of the mountain and the Earth. No route: the page asks the port (`simulate/plumbline.ts`). */
export interface PlumblineRequest {
  shape: "cone" | "pyramid" | "dome";
  height_m: number;
  slope_deg: number;
  share: number;
  rock_kg_m3: number;
  earth_kg_m3: number;
}

/** The engine's `Setup` (`stove_radiation.py`) and the page's start: the fire's width, the way from its edge and the spot's height, m,
 *  the air, °C, the wind, m/s, and a board between. No route: the page asks the port (`simulate/bonfire.ts`). */
export interface BonfireRequest {
  width_m: number;
  distance_m: number;
  height_m: number;
  air_c: number;
  wind_m_s: number;
  board: boolean;
}

/** The engine's `Setup` (`bolt_preload.py`) and the page's start: the bolt's size, mm, and property class, the friction, how hard the hand
 *  pulls, N, how long the spanner is, cm, and the load on the joint, kN. No route: the page asks the port (`simulate/boltstretch.ts`). */
export interface BoltstretchRequest {
  size: 6 | 8 | 10 | 12;
  grade: "4.6" | "8.8" | "10.9";
  friction: number;
  hand_n: number;
  spanner_cm: number;
  load_kn: number;
}

/** The engine's `Pair` (`task_switching.py`) and the page's start: how long after the first the second card comes, and how long each stage
 *  of an answer takes. No route: the page asks the port. */
export interface TwotasksRequest {
  delay_ms: number;
  see_ms: number;
  decide_ms: number;
  switch_ms: number;
  press_ms: number;
}

/** The engine's `Block` (`floating_block.py`) and the page's start: how wide the end of the block is, and the share of it under water. No
 *  route: the page asks the port (`simulate/turnedice.ts`). */
export interface TurnediceRequest {
  width_m: number;
  under: number;
}

/** The engine's `Setup` (`river_sorting.py`) and the page's start: the stone's width at the source, the share of its width it loses for
 *  each km once round, and the flood's depth. No route: the page asks the port (`simulate/riverstones.ts`). */
export interface RiverstonesRequest {
  stone_mm: number;
  wear_per_km: number;
  depth_m: number;
}

/** The engine's `Setup` (`angle_trisection.py`) and the page's start: the way, the angle, how many halvings, where the ruler's first mark
 *  lies and where the paper's corner lands. No route: the page asks the port (`simulate/rulercompass.ts`). */
export interface RulercompassRequest {
  way: "halve" | "ruler" | "paper";
  angle_deg: number;
  steps: number;
  mark_cm: number;
  corner_cm: number;
}

/** The engine's `Setup` (`antireflection.py`) and the page's start: the layer's refractive index and thickness, the glass's index, and
 *  the wavelength the waves are drawn for. No route: the page asks the port (`simulate/noglare.ts`). */
export interface NoglareRequest {
  layer_n: number;
  thickness_nm: number;
  glass_n: number;
  wave_nm: number;
}

/** The engine's `Setup` (`horse_and_cart.py`) and the page's start: the hooves' push, the ground, horse and cart, the wheels' share.
 *  No route: the page asks the port (`simulate/horsecart.ts`). */
export interface HorsecartRequest {
  push_n: number;
  ground: "firm" | "ice" | "smooth";
  horse_kg: number;
  cart_kg: number;
  rolling: number;
}

/** The engine's `Walk` (`static_shock.py`) and the page's start: the steps, the charge each leaves, the resistance of soles and floor
 *  and the body's capacitance. No route: the page asks the port (`simulate/doorhandle.ts`). */
export interface DoorhandleRequest {
  steps: number;
  step_uc: number;
  leak_gohm: number;
  body_pf: number;
}

/** The engine's `Setup` (`pitch_time.py`) and the page's start: the way, the speed, the voice's pitch, a piece's length and how far it
 *  may be moved. No route: the page asks the port (`simulate/speedyvoice.ts`). */
export interface SpeedyvoiceRequest {
  method: "tape" | "blind" | "matched";
  speed: number;
  pitch_hz: number;
  piece_ms: number;
  tolerance_ms: number;
}

/** The engine's `Ollie` (`skateboard_ollie.py`) and the page's start: the tail's speed at the strike, m/s, the front foot's push, N, and its
 *  place ahead of the middle, m, the grip and the rise of the rider's centre of mass, m. No route: the page asks the port
 *  (`simulate/ollie.ts`). */
export interface OllieRequest {
  tail_m_s: number;
  foot_n: number;
  foot_m: number;
  grip: number;
  jump_m: number;
}

/** The engine's `Jump` (`throttle_in_air.py`) and the page's start: the speed at the lip, m/s, the ramp, °, the nose's turning, °/s, what is
 *  done when, s, the gear's highest rim speed, m/s, the torque, N·m, the two moments of inertia, kg·m², and the landing's slope, °. No route:
 *  the page asks the port (`simulate/motojump.ts`). */
export interface MotojumpRequest {
  speed_m_s: number;
  ramp_deg: number;
  rate_deg_s: number;
  action: "none" | "throttle" | "brake";
  at_s: number;
  top_m_s: number;
  torque_nm: number;
  wheel_kg_m2: number;
  body_kg_m2: number;
  slope_deg: number;
}

/** The engine's `Setup` (`xray_contrast.py`) and the page's start: the energy of every ray, keV, the limb with the bone in it, cm, the
 *  rays sent to each pixel of the film, and the draw. No route: the page asks the port (`simulate/xrayvision.ts`). */
export interface XrayvisionRequest {
  energy_kev: number;
  limb_cm: number;
  rays: number;
  seed: number;
}

/** The engine's `Setup` (`graphene_sheet.py`) and the page's start: the layers of graphene on one another. No route: the page asks the
 *  port (`simulate/graphene.ts`). */
export interface GrapheneRequest {
  layers: number;
}

/** The engine's `Setup` (`safety_brake.py`) and the page's start: the governor's tripping speed, m/s, the wedge's angle, its friction on
 *  the rail, the spring's full force, kN, and the load, kg. No route: the page asks the port (`simulate/liftsafety.ts`). */
export interface LiftsafetyRequest {
  trip_m_s: number;
  angle_deg: number;
  mu: number;
  spring_kn: number;
  load_kg: number;
}

/** The engine's `Setup` (`orb_web.py`) and the page's start: the insect's mass, mg, and speed, m/s, the radial threads it strikes, their
 *  thickness, µm, and the share of the work the silk turns to heat, %. No route: the page asks the port (`simulate/spidersilk.ts`). */
export interface SpidersilkRequest {
  mass_mg: number;
  speed_m_s: number;
  threads: number;
  diameter_um: number;
  loss_pct: number;
}

/** The engine's `Throw` (`thrown_baton.py`) and the page's start: the stick from end to end, m, its rod, ball and tip, kg, the balance
 *  point's speed at the release, m/s, the turns a second and the marked point, m from the ball's end. No route: the page asks the port
 *  (`simulate/baton.ts`). */
export interface BatonRequest {
  length_m: number;
  rod_kg: number;
  ball_kg: number;
  tip_kg: number;
  up_m_s: number;
  along_m_s: number;
  turns_s: number;
  mark_m: number;
}

/** The engine's `Setup` (`postglacial_rebound.py`) and the page's start: the year from today, today's rise, mm a year, and the decay time,
 *  years. No route: the page asks the port (`simulate/risingland.ts`). */
export interface RisinglandRequest {
  years: number;
  rate: number;
  decay: number;
}

/** The engine's `Setup` (`stovetop_efficiency.py`) and the page's start: the temperature kept, °C, the pot's width and height, cm, its
 *  filling, %, the hob's most heat, W, and the time, min. No route: the page asks the port (`simulate/potlid.ts`). */
export interface PotlidRequest {
  hold_c: number;
  diameter_cm: number;
  height_cm: number;
  fill_pct: number;
  heat_w: number;
  minutes: number;
}

/** The engine's `Setup` (`motor_back_emf.py`) and the page's start: the supply's voltage, the load's torque, mN·m, whether the shaft is held,
 *  and the time since the cold start, s. No route: the page asks the port (`simulate/stallcurrent.ts`). */
export interface StallcurrentRequest {
  volts: number;
  load_mnm: number;
  held: boolean;
  seconds: number;
}

/** The engine's `Setup` (`sauna_air.py`) and the page's start: the sauna's temperature, °C, and humidity, %, the ladles poured at the fourth
 *  minute, the water in the tub, °C, and the time, s. No route: the page asks the port (`simulate/sauna.ts`). */
export interface SaunaRequest {
  air_c: number;
  humidity_pct: number;
  ladles: number;
  water_c: number;
  seconds: number;
}

/** The engine's `Setup` (`resistor_ladder.py`) and the page's start: the number on the switches, how many binary digits, the voltage of a 1, V,
 *  and how far the top resistor is off, per cent. No route: the page asks the port (`simulate/numbersound.ts`). */
export interface NumbersoundRequest {
  number: number;
  bits: number;
  reference_v: number;
  off_pct: number;
}

/** The engine's `Setup` (`ocean_salt.py`) and the page's start: what the sea begins with, whether its salt leaves again, how long the rivers have
 *  run, millions of years, and their salt as a multiple of today's. No route: the page asks the port (`simulate/seasalt.ts`). */
export interface SeasaltRequest {
  start: "fresh" | "today";
  loss: "share" | "none";
  age_myr: number;
  rivers: number;
}
/** The engine's `Setup` (`chemical_garden.py`) and the page's start: the liquid that flows into the stalk, mL/h, and the copper sulfate dissolved
 *  in it, mol/L. No route: the page asks the port (`simulate/chemgarden.ts`). */
export interface ChemgardenRequest {
  flow_ml_h: number;
  copper_mol_l: number;
}
/** The engine's `Setup` (`lava_lamp.py`) and the page's start: the water at the foot, °C, how much cooler it is at the top, K, and the heavy
 *  liquid's share of the wax's weight, %. No route: the page asks the port (`simulate/lavalamp.ts`). */
export interface LavalampRequest {
  foot_c: number;
  drop_k: number;
  heavy_pct: number;
}

/** The engine's `Stone` (`crystal_colour.py`) and the page's start: the crystal, the field round its chromium, eV, how many of a thousand
 *  aluminium places hold chromium, the way through it, mm, and the lamp. No route: the page asks the port (`simulate/ruby.ts`). */
export interface RubyRequest {
  host: "corundum" | "beryl";
  field_ev: number;
  per_thousand: number;
  thick_mm: number;
  light: "daylight" | "bulb";
}

/** The engine's `Setup` (`eggshell_acid.py`) and the page's start: the vinegar over the egg, mL, its acid, g in 100 mL, the shell, g, whether
 *  the vinegar is changed after a day, and the hours gone by. No route: the page asks the port (`simulate/vinegaregg.ts`). */
export interface VinegareggRequest {
  vinegar_ml: number;
  strength: number;
  shell_g: number;
  change: "none" | "day";
  hours: number;
}

/** The engine's `Setup` (`copper_patina.py`) and the page's start: the place, the roof's age, years, the copper the rain takes, g/m² a year, and
 *  the green layer's thickness over the brown one's. No route: the page asks the port (`simulate/patina.ts`). */
export interface PatinaRequest {
  place: "industry" | "town" | "country";
  years: number;
  runoff: number;
  ratio: number;
}

/** The engine's `Setup` (`cam_writer.py`) and the page's start: the discs' lowest place over the axle, mm, how round the tips are, mm, how
 *  many pieces of writing share a disc, and the word. No route: the page asks the port (`simulate/writingdoll.ts`). */
export interface WritingdollRequest {
  base_mm: number;
  tip_mm: number;
  pieces: number;
  shape: "hi" | "a" | "w";
}

/** The engine's `Giant` (`high_bar_giant.py`) and the page's start: how much nearer the bar the bend brings the centre of mass, m, the
 *  loss a turn, J, the speed in the handstand, m/s, the middles of bend and stretch, °, and who bends. No route: the page asks the port
 *  (`simulate/giantswing.ts`). */
export interface GiantswingRequest {
  shorten_m: number;
  loss_j: number;
  push_ms: number;
  bend_deg: number;
  stretch_deg: number;
  hand: "auto" | "own";
}

/** The engine's `Setup` (`bread_crust.py`) and the page's start: oven or boiling water, the oven, °C, the water in the dough, kg per kg of dry
 *  matter, and the minutes it is heated. No route: the page asks the port (`simulate/crust.ts`). */
export interface CrustRequest {
  way: "oven" | "pot";
  oven_c: number;
  water: number;
  minutes: number;
}

/** The engine's `Setup` (`series_parallel.py`) and the page's start: the supply, V, the lamps in a string, how many have burnt out, each
 *  one's power, W, and a bridge's resistance as a share of a lamp's. No route: the page asks the port (`simulate/lightstring.ts`). */
export interface LightstringRequest {
  supply_v: number;
  lamps: number;
  failed: number;
  lamp_w: number;
  bridge: number;
}

/** The engine's `Setup` (`standby.py`) and the page's start: the devices on standby, what each draws, W, the hours a day they are unplugged,
 *  litres boiled and minutes showered a day, and the days gone by. No route: the page asks the port (`simulate/standbypower.ts`). */
export interface StandbypowerRequest {
  devices: number;
  power_w: number;
  off_h: number;
  kettle_l: number;
  shower_min: number;
  days: number;
}

/** The engine's `Setup` (`battery_internal_resistance.py`) and the page's start: the charge left as a part of the whole, what the
 *  torch draws, W, and how cold the cell in it is, °C. No route: the page asks the port (`simulate/tiredbattery.ts`). */
export interface TiredbatteryRequest {
  charge: number;
  power_w: number;
  celsius: number;
}

/** The engine's `Setup` (`poisson_process.py`) and the page's start: the accidents in a year, by chance or spread out, and the draw.
 *  No route: the page asks the port (`simulate/poissonrain.ts`). */
export interface PoissonrainRequest {
  accidents: number;
  way: "chance" | "spread";
  seed: number;
}

/** The engine's `Player` (`didgeridoo_tube.py`) and the page's start: the tube, the mouth and the breath. No route: the page asks the
 *  port (`simulate/didgeridoo.ts`). */
export interface DidgeridooRequest {
  length_m: number;
  bell_mm: number;
  passage_mm: number;
  formant_hz: number;
  flow_l_s: number;
  cheeks_ml: number;
  sniff_s: number;
  blow_s: number;
}

/** The engine's `Discs` (`disc_coupling.py`) and the page's start: the second disc's mass, kg, the two speeds before they touch, turns a
 *  minute, and the force that presses them together, N. No route: the page asks the port (`simulate/spinup.ts`). */
export interface SpinupRequest {
  second_kg: number;
  first_rpm: number;
  second_rpm: number;
  press_n: number;
}

/** The engine's `Setup` (`fermi_sea.py`) and the page's start: the metal, its temperature, K, and whether Pauli's rule holds. No route:
 *  the page asks the port (`simulate/fermisea.ts`). */
export interface FermiseaRequest {
  metal: "gold" | "copper" | "aluminium" | "beryllium";
  temperature_k: number;
  rule: "exclusion" | "none";
}

/** The engine's `Ride` (`jump_on_roundabout.py`) and the page's start: the roundabout's mass, kg, its radius, m, and turns a second, the
 *  child's mass and run, and the way it jumps on. No route: the page asks the port (`simulate/roundabout.ts`). */
export interface RoundaboutRequest {
  disc_kg: number;
  radius_m: number;
  turns_s: number;
  child_kg: number;
  run_m_s: number;
  way: "with" | "in" | "against";
}

/** The engine's `Setup` (`crowd_flow.py`) and the page's start: the pace everyone wants, the pillar before the door, the free space
 *  between the two, m, and the crowd's seed. No route: the page asks the port (`simulate/exitcrowd.ts`). */
export interface ExitcrowdRequest {
  pace_m_s: number;
  pillar: "none" | "middle" | "aside";
  gap_m: number;
  seed: number;
}

/** The engine's `Hall` (`clapping_rhythm.py`) and the page's start: how many clap, the mean fast pace, claps a second, the spread of the
 *  paces, %, the heed for the others, claps a second, the pace asked for, and the seed. No route: the page asks the port
 *  (`simulate/applause.ts`). */
export interface ApplauseRequest {
  count: number;
  rate_hz: number;
  spread_pct: number;
  heed_hz: number;
  mode: "evening" | "fast" | "half";
  seed: number;
}

/** The engine's `Leap` (`escape_velocity.py`) and the page's start: the world's diameter, m, its mean density, kg/m³, and how high the same
 *  jump goes on Earth, m. No route: the page asks the port (`simulate/jumpoff.ts`). */
export interface JumpoffRequest {
  diameter_m: number;
  density: number;
  jump_m: number;
}

/** The engine's `Setup` (`tidal_locking.py`) and the page's start: the moon, its distance as a share of the real one, how long one turn takes
 *  at first, h, and how much of the time shown has gone. No route: the page asks the port (`simulate/moonface.ts`). */
export interface MoonfaceRequest {
  moon: "moon" | "titan" | "iapetus" | "himalia";
  distance: number;
  turn_h: number;
  gone: number;
}

/** The engine's `Setup` (`rolling_disc_turn.py`) and the page's start: the coin's size, how fast it sets off, its lean, and the share of
 *  its spin it loses a second. No route: the page asks the port (`simulate/leaningcoin.ts`). */
export interface LeaningcoinRequest {
  diameter_mm: number;
  speed_m_s: number;
  lean_deg: number;
  slowing_1_s: number;
}

/** The engine's `Setup` (`naive_bayes.py`) and the page's start: the mail, a bit for every word, the mailbox, whose mail the filter has
 *  learnt from, and the limit, %. No route: the page asks the port (`simulate/spamfilter.ts`). */
export interface SpamfilterRequest {
  mail: number;
  mailbox: "private" | "bank";
  learned: "own" | "other";
  limit_pct: number;
}

/** The engine's `Lasso` (`flat_loop_lasso.py`) and the page's start: the rope's length, m, and mass, g/m, the hand's turns a second, and
 *  the share of the rope that is in the loop at the start. No route: the page asks the port (`simulate/trickroping.ts`). */
export interface TrickropingRequest {
  rope_m: number;
  gram_per_m: number;
  hand_hz: number;
  start_share: number;
}

/** The engine's `Barrow` (`wheelbarrow_lever.py`) and the page's start: the mass, kg, its centre of gravity and the hands behind the axle,
 *  the wheel's radius, the handles' height and the kerb, all m, and the way. No route: the page asks the port (`simulate/wheelbarrow.ts`). */
export interface WheelbarrowRequest {
  total_kg: number;
  load_m: number;
  hands_m: number;
  wheel_m: number;
  handle_m: number;
  kerb_m: number;
  way: "level" | "push" | "pull";
}

/** The engine's `Setup` (`looping_pendulum.py`) and the page's start: the mug, g, how far below level the nut's string points, degrees,
 *  the string between pencil and nut, m, the pencil's diameter, mm, and the friction coefficient. No route: the page asks the port
 *  (`simulate/loopingpendulum.ts`). */
export interface LoopingpendulumRequest {
  mug_g: number;
  below_deg: number;
  string_m: number;
  rod_mm: number;
  mu: number;
}

/** The engine's `Plate` (`plate_spinning.py`) and the page's start: turns a second, the centre of mass over the stick's point, m, the
 *  plate's radius, m, how its mass lies, the point's radius, m, and the lean, degrees. No route: the page asks the port
 *  (`simulate/spinningplate.ts`). */
export interface SpinningplateRequest {
  turns_s: number;
  height_m: number;
  radius_m: number;
  shape: "disc" | "hoop";
  point_m: number;
  lean_deg: number;
}

/** The engine's `Play` (`diabolo_spin.py`) and the page's start: the spool's size, its spin, turns a minute, the string's place beside
 *  the axle's middle, mm, the right stick drawn back, cm, and the near end's height, degrees. No route: the page asks the port
 *  (`simulate/diabolo.ts`). */
export interface DiaboloRequest {
  size: "big" | "middle" | "small";
  spin_rpm: number;
  off_mm: number;
  back_cm: number;
  tilt_deg: number;
}

/** The engine's `Setup` (`steiner_tree.py`) and the page's start: the towns' rectangle, km, where the road between the two crossings lies, and
 *  how far apart they are, km. No route: the page asks the port (`simulate/shortestnet.ts`). */
export interface ShortestnetRequest {
  width: number;
  height: number;
  way: "across" | "up";
  gap: number;
}

/** The engine's `Setup` (`unrolling_carpet.py`) and the page's start: the carpet's length and thickness, the nudge's speed, and the
 *  resistance as a share of the roll's weight. No route: the page asks the port (`simulate/carpet.ts`). */
export interface CarpetRequest {
  length_m: number;
  thick_mm: number;
  nudge_m_s: number;
  resist: number;
}

/** The engine's `Setup` (`drafting.py`) and the page's start: the gap between the wheels, m, the riders in the line and their speed,
 *  km/h. No route: the page asks the port (`simulate/slipstream.ts`). */
export interface SlipstreamRequest {
  gap_m: number;
  riders: number;
  speed_km_h: number;
}

/** The engine's `Setup` (`rowing_surge.py`) and the page's start: the crew's and the boat's mass, kg, how far the crew's centre of mass
 *  goes in the boat, m, the strokes a minute, and the boat's mean speed, m/s. No route: the page asks the port
 *  (`simulate/rowingboat.ts`). */
export interface RowingboatRequest {
  crew_kg: number;
  hull_kg: number;
  travel_m: number;
  rate: number;
  speed_m_s: number;
}

/** The engine's `Setup` (`interval_sense.py`) and the page's start: the time asked for, s, the inner seconds that go by in sixty outside,
 *  the scatter, %, and whether the time is guessed or counted. No route: the page asks the port (`simulate/oneminute.ts`). */
export interface OneminuteRequest {
  target_s: number;
  inner_s: number;
  spread_pct: number;
  way: "guess" | "count";
}

/** The engine's `Setup` (`casimir_force.py`) and the page's start: what the mirrors are made of, the gap between them, nm, and the hanging
 *  one's thickness, µm. No route: the page asks the port (`simulate/emptyforce.ts`). */
export interface EmptyforceRequest {
  mirror: "perfect" | "aluminium" | "gold";
  gap_nm: number;
  thick_um: number;
}

/** The engine's `Setup` (`circumlunar_flight.py`) and the page's start: the landing course or the free return, the Moon's distance and the
 *  free return's height above it, km, and one push along the path, m/s, and its hour. No route: the page asks the port
 *  (`simulate/freereturn.ts`). */
export interface FreereturnRequest {
  course: "landing" | "free";
  distance_km: number;
  aim_km: number;
  push_m_s: number;
  push_h: number;
}

/** The engine's `Fish` (`swim_bladder.py`) and the page's start: the depth at which the fish's gas balances it and the depth where it is,
 *  m. No route: the page asks the port (`simulate/fishbladder.ts`). */
export interface FishbladderRequest {
  balance_m: number;
  depth_m: number;
}

/** The engine's `Setup` (`neutron_moderation.py`) and the page's start: the nuclei, how they are hit, how far off the middle an aimed hit
 *  is, the draw, and how many hits are done. No route: the page asks the port (`simulate/neutronbrake.ts`). */
export interface NeutronbrakeRequest {
  nucleus: "hydrogen" | "deuterium" | "carbon" | "oxygen" | "lead";
  way: "chance" | "aimed";
  offset: number;
  seed: number;
  hits: number;
}

/** The engine's `Turn` (`control_moment_gyros.py`) and the page's start: how far the station is to turn, degrees, in how many minutes, how
 *  many gyros work, and whether gravity pulls unevenly on it. No route: the page asks the port (`simulate/spacegyros.ts`). */
export interface SpacegyrosRequest {
  angle_deg: number;
  minutes: number;
  gyros: number;
  pull: "on" | "off";
}

/** The engine's `Setup` (`nuclear_shells.py`) and the page's start: the element, its nucleus's neutrons, the model's spin-orbit coupling as
 *  a share of nature's, and the well's floor. No route: the page asks the port (`simulate/magicnuclei.ts`). */
export interface MagicnucleiRequest {
  element: "oxygen" | "calcium" | "zirconium" | "tin" | "lead";
  neutrons: number;
  coupling: number;
  well: "round" | "flat";
}

/** The engine's `Bubble` (`bubble_colours.py`) and the page's start: seconds since the bubble was blown, the height looked at, a share of
 *  the whole, and how steeply from above one looks, degrees. No route: the page asks the port (`simulate/bubblecolours.ts`). */
export interface BubblecoloursRequest {
  time_s: number;
  spot: number;
  view_deg: number;
}

/** The engine's `Setup` (`vacancy_diffusion.py`) and the page's start: what hops in the picture, the rods' temperature, °C, and time, years,
 *  and the draw. No route: the page asks the port (`simulate/atomhop.ts`). */
export interface AtomhopRequest {
  way: "lead" | "gold";
  celsius: number;
  years: number;
  seed: number;
}

/** The engine's `Setup` (`molecule_interference.py`) and the page's start: what flies, how fast, m/s, and the speeds' spread as a share. No
 *  route: the page asks the port (`simulate/buckywave.ts`). */
export interface BuckywaveRequest {
  thing: "c60" | "c70" | "dye" | "giant" | "clump";
  speed_m_s: number;
  spread: number;
}

/** The engine's `Setup` (`prince_rupert.py`) and the page's start: the head's and the tail's thickness, mm, the cooling, W/(m²·K), and the
 *  crack's depth, mm. No route: the page asks the port (`simulate/glasstear.ts`). */
export interface GlasstearRequest {
  head_mm: number;
  tail_mm: number;
  cooling: number;
  depth_mm: number;
}

/** The engine's `Setup` (`railway_shunting.py`) and the page's start: the rolling and the standing wagon, t, the speed at which the brake
 *  lets go, m/s, the way to the standing wagon, m, and the rolling resistance in thousandths of the weight. No route: the page asks the
 *  port (`simulate/shunting.ts`). */
export interface ShuntingRequest {
  wagon_t: number;
  standing_t: number;
  release_m_s: number;
  distance_m: number;
  resistance_permille: number;
}

/** The engine's `Setup` (`input_shaping.py`) and the page's start: the rope, m, the trolley's speed in the end, m/s, in how many pushes it
 *  gets there, and the wait from one to the next, s. No route: the page asks the port (`simulate/craneload.ts`). */
export interface CraneloadRequest {
  rope_m: number;
  speed_m_s: number;
  pushes: number;
  wait_s: number;
}

/** The engine's `Setup` (`rolling_resistance.py`) and the page's start: the speed at which car and train are let go, km/h, what tyres and
 *  steel wheels cost, in thousandths of the weight, and who stands on which. No route: the page asks the port (`simulate/rollingtyre.ts`). */
export interface RollingtyreRequest {
  speed_km_h: number;
  tyres_permille: number;
  steel_permille: number;
  car_wheels: "tyres" | "steel";
  train_wheels: "tyres" | "steel";
}

/** The engine's `Throw` (`falling_target.py`) and the page's start: the branch from the hand, along and up, m, the ball's speed, m/s, how far above
 *  the apple is aimed, m, whether the apple lets go and how late, s, and whether there is air. No route: the page asks the port
 *  (`simulate/fallingapple.ts`). */
export interface FallingappleRequest {
  apart_m: number;
  up_m: number;
  speed_m_s: number;
  above_m: number;
  apple: "falls" | "stays";
  late_s: number;
  air: "without" | "with";
}

/** The engine's `Place`, `Aim` and `Hand` (`basketball_arc.py`) and the page's start: the release height and the distance to the ring's
 *  middle, m, the angle, °, the speed, m/s, and the hand's errors, ° and per cent. No route: the page asks the port
 *  (`simulate/freethrow.ts`). */
export interface FreethrowRequest {
  height_m: number;
  distance_m: number;
  angle_deg: number;
  speed_m_s: number;
  angle_error_deg: number;
  speed_error_pct: number;
}

/** The engine's `Setup` (`gravitational_redshift.py`) and the page's start: which way the light goes, the tower's height, m, the absorber's
 *  speed away from the source, µm/s, and the rays counted, millions. No route: the page asks the port (`simulate/fallinglight.ts`). */
export interface FallinglightRequest {
  light: "falls" | "climbs";
  height_m: number;
  speed_um_s: number;
  rays_m: number;
}

/** The engine's `Setup` (`radioisotope_battery.py`) and the page's start: years since the launch, whether the thermocouples age, and the solar
 *  panel's area, m². No route: the page asks the port (`simulate/nuclearbattery.ts`). */
export interface NuclearbatteryRequest {
  years: number;
  couples: "ageing" | "fresh";
  panel_m2: number;
}

/** The engine's `Setup` (`pair_production.py`) and the page's start: the photon's energy, MeV, the positron's share of the motion, %, the magnetic
 *  field, T, and the metal. No route: the page asks the port (`simulate/pairmaking.ts`). */
export interface PairmakingRequest {
  photon_mev: number;
  share_pct: number;
  field_t: number;
  metal: "aluminium" | "copper" | "lead";
}

/** The engine's `Setup` (`derangement.py`) and the page's start: the guests who draw a name, and the draw. No route: the page
 *  asks the port (`simulate/wrongpresent.ts`). */
export interface WrongpresentRequest {
  guests: number;
  seed: number;
}

/** The engine's `Setup` (`collision_energy.py`) and the page's start: whether the other proton rests or comes head-on, and the kinetic
 *  energy, GeV, of each that moves. No route: the page asks the port (`simulate/collider.ts`). */
export interface ColliderRequest {
  way: "resting" | "headon";
  beam_gev: number;
}

/** The engine's `Setup` (`superheavy_elements.py`) and the page's start: what is sought, the beam, 10^12 ions a second, the days of beam, and
 *  the draw. No route: the page asks the port (`simulate/superheavy.ts`). */
export interface SuperheavyRequest {
  element: "moscovium" | "oganesson" | "nihonium" | "unknown";
  beam: number;
  days: number;
  seed: number;
}

/** The engine's `Setup` (`rydberg_giant.py`) and the page's start: the electron's level, how many levels it falls to get there, and the
 *  electric field outside, V/m. No route: the page asks the port (`simulate/giantatom.ts`). */
export interface GiantatomRequest {
  level: number;
  jump: number;
  field_v_m: number;
}

/** The engine's `Jump` (`ski_jump_landing.py`) and the page's start: the speed at the table, m/s, whose drag and lift, and the ground at the
 *  touchdown, the hill's or one of its own steepness, °. No route: the page asks the port (`simulate/skijump.ts`). */
export interface SkijumpRequest {
  speed_m_s: number;
  flyer: "first" | "second" | "third" | "none";
  surface: "hill" | "own";
  ground_deg: number;
}

/** The engine's `Propeller` (`propeller_disc.py`) and the page's start: the disc's diameter, m, the thrust, N, the speed of travel, m/s,
 *  and the density of the air or the water, kg/m³. No route: the page asks the port (`simulate/propeller.ts`). */
export interface PropellerRequest {
  diameter_m: number;
  thrust_n: number;
  speed_m_s: number;
  density: number;
}

/** The engine's `Setup` (`galilean_cannon.py`) and the page's start: the drop, m, the lower and the upper ball, g, and the share of the speed
 *  given back by the floor and between the balls. No route: the page asks the port (`simulate/stackedballs.ts`). */
export interface StackedballsRequest {
  drop_m: number;
  lower_g: number;
  upper_g: number;
  floor_e: number;
  ball_e: number;
}

/** The engine's `Throw` (`catching_fly_ball.py`) and the page's start: the ball's speed, m/s, how steeply it goes up, °, the air's drag, 1/m;
 *  the runner's highest speed, m/s, how long he only looks, s, and what he goes by. No route: the page asks the port
 *  (`simulate/outfielder.ts`). */
export interface OutfielderRequest {
  speed_m_s: number;
  angle_deg: number;
  drag_per_m: number;
  top_m_s: number;
  wait_s: number;
  runner: "rule" | "angle" | "parabola" | "stand";
}

/** The engine's `Setup` (`wedge_split.py`) and the page's start: the wedge's full angle, degrees, the friction coefficient, the push, N, and the
 *  depth in the wood, mm. No route: the page asks the port (`simulate/wedge.ts`). */
export interface WedgeRequest {
  angle_deg: number;
  friction: number;
  push_n: number;
  depth_mm: number;
}

/** The engine's `Peck` (`woodpecker_head.py`) and the page's start: the head's speed, m/s, the wood's stiffness, kN/m, how far a cushion
 *  in the head gives way, mm for 100 N, and the brain's length, mm. No route: the page asks the port (`simulate/woodpecker.ts`). */
export interface WoodpeckerRequest {
  speed_ms: number;
  wood_kn_m: number;
  give_mm: number;
  brain_mm: number;
}

/** The engine's `Throw` (`backspin_hoop.py`) and the page's start: the speed forwards, m/s, the turns backwards per second, the sliding
 *  friction, and the moment of inertia over `m·R²`. No route: the page asks the port (`simulate/backspinhoop.ts`). */
export interface BackspinhoopRequest {
  speed_m_s: number;
  spin_per_s: number;
  friction: number;
  inertia: number;
}

/** The engine's `Setup` (`a4_ratio.py`) and the page's start: which sheet, the reader's own ratio of its sides, and how many times it has been
 *  halved. No route: the page asks the port (`simulate/papersize.ts`). */
export interface PapersizeRequest {
  sheet: "a" | "letter" | "own";
  ratio: number;
  cuts: number;
}

/** The engine's `Setup` (`glass_network.py`) and the page's start: what is in the glass, its soda and its lime in mol%, the furnace, °C, and
 *  how long the lump stays in it. No route: the page asks the port (`simulate/glassmaking.ts`). */
export interface GlassmakingRequest {
  recipe: "sand" | "soda" | "glass";
  soda: number;
  lime: number;
  temperature_c: number;
  span: "second" | "minute" | "hour" | "day";
}

/** The engine's `Setup` (`happy_sad_ball.py`) and the page's start: how high the balls start, cm, a ball's mass, g, the block's width, cm, and
 *  mass, g, and the bounce of the lively and of the dead ball. No route: the page asks the port (`simulate/deadball.ts`). */
export interface DeadballRequest {
  drop_cm: number;
  ball_g: number;
  width_cm: number;
  block_g: number;
  live: number;
  dead: number;
}

/** The engine's `Setup` (`worthington_jet.py`) and the page's start: the fall, cm, and the liquid of drop and pool. No route: the page asks
 *  the port (`simulate/dropjet.ts`). */
export interface DropjetRequest {
  height_cm: number;
  liquid: "water" | "ethanol";
}

/** The engine's `Setup` (`phonon_gap.py`) and the page's start: the light and the heavy balls' masses, g, and how often the hand moves to and
 *  fro, Hz. No route: the page asks the port (`simulate/silentchain.ts`). */
export interface SilentchainRequest {
  light_g: number;
  heavy_g: number;
  beat_hz: number;
}

/** The engine's `Setup` (`swinging_atwood.py`) and the page's start: the heavy weight, g, the angle from straight down at which the light
 *  one is let go, degrees, and the string from its pulley to it, m. No route: the page asks the port (`simulate/swingingmasses.ts`). */
export interface SwingingmassesRequest {
  heavy_g: number;
  angle_deg: number;
  string_m: number;
}

/** The engine's `Setup` (`magnet_pendulum.py`) and the page's start: where the ball is let go, cm from the middle, the friction in the
 *  paper's units, the height over the magnets, cm, and how far beside it the second ball is let go, mm. No route: the page asks the port
 *  (`simulate/magnetpendulum.ts`). */
export interface MagnetpendulumRequest {
  x_cm: number;
  y_cm: number;
  damping: number;
  height_cm: number;
  nudge_mm: number;
}

/** The engine's `Setup` (`time_of_flight.py`) and the page's start: where the scanner stands, m, what the partition is made of, the clock's
 *  error, ns, and how far away the scanner still sees white, m. No route: the page asks the port (`simulate/lidar.ts`). */
export interface LidarRequest {
  x_m: number;
  y_m: number;
  pane: "white" | "black" | "glass" | "mirror";
  error_ns: number;
  reach_m: number;
}

/** The engine's `Setup` (`simultaneous_colour.py`) and the page's start: the grounds' hues, degrees, and strength, the strips'
 *  tints and the share of the ground the eye takes away. No route: the page asks the port (`simulate/greystrip.ts`). */
export interface GreystripRequest {
  hue_left: number;
  hue_right: number;
  strength: number;
  left: number;
  right: number;
  share: number;
}

/** The engine's `Setup` (`vibratory_feeder.py`) and the page's start: the track's slope and the shaking's direction against it, degrees, the
 *  swing, mm, the rate, Hz, and the friction coefficient. No route: the page asks the port (`simulate/shakerfeed.ts`). */
export interface ShakerfeedRequest {
  slope_deg: number;
  shake_deg: number;
  swing_mm: number;
  rate_hz: number;
  friction: number;
}

/** The engine's `Vault` (`pole_vault.py`) and the page's start: the run-up, m/s, the grip, m, the force at which the pole gives way, % of the
 *  weight, how far the body swings up, m, within what time, s, and the bar, m. No route: the page asks the port (`simulate/polevault.ts`). */
export interface PolevaultRequest {
  run_m_s: number;
  grip_m: number;
  pole_pct: number;
  swing_m: number;
  swing_s: number;
  bar_m: number;
}

/** The engine's `Setup` (`quark_masses.py`) and the page's start: the thing on the scales, its mass, kg, and how far it is taken apart.
 *  No route: the page asks the port (`simulate/protonmass.ts`). */
export interface ProtonmassRequest {
  thing: "body" | "water" | "iron" | "gold";
  mass_kg: number;
  stage: "whole" | "atoms" | "nucleons" | "quarks";
}

/** The engine's `Setup` (`flying_buttress.py`) and the page's start: the vault's push, kN, the height of the arm's foot and the pier's depth,
 *  m, the pinnacle's weight, kN, the wall's thickness, m, and what takes the push. No route: the page asks the port (`simulate/buttress.ts`). */
export interface ButtressRequest {
  thrust_kn: number;
  foot_m: number;
  depth_m: number;
  pinnacle_kn: number;
  wall_m: number;
  way: "arm" | "wall";
}

/** The engine's `Listener` (`earth_free_oscillations.py`) and the page's start: the tone, the quake that started it, the place where it is
 *  measured, °, and whether the Earth turns. No route: the page asks the port (`simulate/ringingearth.ts`). */
export interface RingingearthRequest {
  tone: "football" | "pear" | "four" | "breathing";
  quake: "sumatra" | "chile";
  lat_deg: number;
  lon_deg: number;
  earth: "turns" | "still";
}

/** The engine's `Setup` (`ice_friction.py`) and the page's start: the ice's temperature, °C, the ball's radius, mm, and the load on it, N.
 *  No route: the page asks the port (`simulate/slipperyice.ts`). */
export interface SlipperyiceRequest {
  temperature_c: number;
  radius_mm: number;
  load_n: number;
}

/** The engine's `Setup` (`tank_sloshing.py`) and the page's start: the share of the tank that is filled, how hard the lorry brakes, m/s²,
 *  from what speed, km/h, and the chambers of the tank. No route: the page asks the port (`simulate/tanker.ts`). */
export interface TankerRequest {
  fill: number;
  brake_m_s2: number;
  speed_km_h: number;
  chambers: number;
}

/** The engine's `Setup` (`abbe_limit.py`) and the page's start: how far apart the two points lie, nm, half the cone of light the lens takes
 *  in, degrees, the wavelength, nm, and what fills the gap before the lens. No route: the page asks the port (`simulate/microscopelimit.ts`). */
export interface MicroscopelimitRequest {
  apart_nm: number;
  half_angle_deg: number;
  light_nm: number;
  medium: "air" | "water" | "oil";
}

/** The engine's `Drive` (`ev_winter_range.py`) and the page's start: the air outside, °C, the length of a trip, km, the speed, km/h, the
 *  cabin, °C, a heat pump or a plain heater, and whether the car is warmed up at the socket. No route: the page asks the port
 *  (`simulate/winterrange.ts`). */
export interface WinterrangeRequest {
  outside_c: number;
  trip_km: number;
  speed_km_h: number;
  cabin_c: number;
  pump: boolean;
  preheated: boolean;
}

/** The engine's `Setup` (`ember_contact.py`) and the page's start: the block beside the embers, both beds' temperature, °C, the step, s, and
 *  the density of the wood the embers were, kg/m³. No route: the page asks the port (`simulate/firewalk.ts`). */
export interface FirewalkRequest {
  block: "steel" | "granite" | "aluminium";
  bed_c: number;
  step_s: number;
  wood_kg_m3: number;
}

/** The engine's `Wash` (`clothes_drying.py`) and the page's start: the dry wash, kg, the spin, turns a minute, and what dries it. No route:
 *  the page asks the port (`simulate/tumbledryer.ts`). */
export interface TumbledryerRequest {
  load_kg: number;
  rpm: number;
  dryer: "vented" | "condenser" | "heatpump" | "line";
}

/** The engine's `Setup` (`car_parking_problem.py`) and the page's start: the kerb's length and a painted bay's, in car lengths, how the
 *  cars park, and the draw. No route: the page asks the port (`simulate/randomparking.ts`). */
export interface RandomparkingRequest {
  street: number;
  way: "random" | "close" | "bays";
  bay: number;
  seed: number;
}

/** The engine's `Setup` (`gravity_battery.py`) and the page's start: the blocks up on the tower, each one's mass, t, how far each goes down,
 *  m, the households in the village, and the hour of the night. No route: the page asks the port (`simulate/blocktower.ts`). */
export interface BlocktowerRequest {
  blocks: number;
  block_t: number;
  lift_m: number;
  homes: number;
  hour: number;
}

/** The engine's `Setup` (`faraday_wave.py`) and the page's start: the liquid in the dish, water or one of two silicone oils, the shakes a
 *  second, the depth, mm, and the dish's greatest acceleration, g. No route: the page asks the port (`simulate/faradaywaves.ts`). */
export interface FaradaywavesRequest {
  liquid: "water" | "thin" | "thick";
  hz: number;
  depth_mm: number;
  shake_g: number;
}

/** The engine's `Setup` (`skin_effect.py`) and the page's start: the bar's diameter, mm, the current's frequency, Hz, the hole as a share of
 *  the diameter, %, and the metal. No route: the page asks the port (`simulate/hollowwire.ts`). */
export interface HollowwireRequest {
  diameter_mm: number;
  frequency_hz: number;
  hole_pct: number;
  metal: "copper" | "aluminium";
}

/** The engine's `Setup` (`cooling_fins.py`) and the page's start: how many fins, their height and thickness, mm, the chip's heat, W, and
 *  what moves the air. No route: the page asks the port (`simulate/coolingfins.ts`). */
export interface CoolingfinsRequest {
  fins: number;
  height_mm: number;
  thick_mm: number;
  power_w: number;
  wind: "fan" | "steady";
}

/** The engine's `Setup` (`elementary_automaton.py`) and the page's start: the rule set's number, the rows drawn, one black cell or a
 *  row by lot, and the draw. No route: the page asks the port (`simulate/eightrules.ts`). */
export interface EightrulesRequest {
  rule: number;
  rows: number;
  start: "one" | "lot";
  seed: number;
}

/** The engine's `Setup` (`swing_ride.py`) and the page's start: the turns a minute, how far from the axis the chains are hooked on,
 *  their length, and the two riders' masses with their seats. No route: the page asks the port (`simulate/chairoplane.ts`). */
export interface ChairoplaneRequest {
  turns_min: number;
  arm_m: number;
  chain_m: number;
  child_kg: number;
  adult_kg: number;
}

/** The engine's `Setup` (`contrail_formation.py`) and the page's start: the height, km, how much warmer than the standard the air is, K, its
 *  humidity over liquid water, %, the two aircraft's efficiencies, %, and the clock, s. No route: the page asks the port
 *  (`simulate/contrail.ts`). */
export interface ContrailRequest {
  height_km: number;
  warmer_k: number;
  humidity_pct: number;
  a_pct: number;
  b_pct: number;
  seconds: number;
}
/** The engine's `Setup` (`nylon_drawing.py`) and the page's start: which nylon, the acid chloride and the diamine, g, what takes up the acid,
 *  the thread's mass, mg a metre, the pull, m/s, and how many times its length it is drawn to. No route: the page asks the port
 *  (`simulate/nylonrope.ts`). */
export interface NylonropeRequest {
  kind: "six_ten" | "six_six";
  acid_g: number;
  amine_g: number;
  taker: "amine" | "soda";
  fineness_mg_m: number;
  speed_m_s: number;
  stretch: number;
}

/** The engine's `Setup` (`earthquake_magnitude.py`) and the page's start: the magnitudes of the two earthquakes. No route: the page asks the
 *  port (`simulate/magnitude.ts`). */
export interface MagnitudeRequest {
  first: number;
  second: number;
}

/** The engine's `Setup` (`zip_fastener.py`) and the page's start: the radius the slider bends the tapes to, the knob's height and its reach, mm,
 *  the slider's angle, degrees, the pull across on each tape, N, and how much is closed, mm. No route: the page asks the port
 *  (`simulate/zipper.ts`). */
export interface ZipperRequest {
  bend_mm: number;
  knob_mm: number;
  reach_mm: number;
  angle_deg: number;
  side_n: number;
  closed_mm: number;
  size: "3" | "5" | "8" | "10";
  kind: "brass" | "coil";
  missing: "none" | "one";
}

/** The engine's `Setup` (`brilliant_cut.py`) and the page's start: the pavilion's angle, the lamp's beside the vertical, both in degrees, and
 *  what the stone is of. No route: the page asks the port (`simulate/cutdiamond.ts`). */
export interface CutdiamondRequest {
  pavilion_deg: number;
  light_deg: number;
  stone: "diamond" | "zirconia" | "glass";
}

/** The engine's `Setup` (`fibre_loss.py`) and the page's start: the light's wavelength, nm, the cable's length, km, and how many amplifiers
 *  stand along it. No route: the page asks the port (`simulate/glassfibre.ts`). */
export interface GlassfibreRequest {
  wave_nm: number;
  length_km: number;
  amplifiers: number;
}

/** The engine's `Setup` (`crookes_radiometer.py`) and the page's start: the air's pressure, Pa, the light, W/m², by how much the black side is
 *  warmer in full sun, K, a vane's diameter, mm, and the bearing's torque, nN·m. No route: the page asks the port (`simulate/lightmill.ts`). */
export interface LightmillRequest {
  pressure_pa: number;
  light_w_m2: number;
  gap_k: number;
  vane_mm: number;
  friction_nnm: number;
}

/** The engine's `Setup` (`river_wave.py`) and the page's start: the river's flow for each metre of its width, m²/s, its depth below the ramp, m,
 *  how far the ramp falls, m, and where the wave begins, m from the ramp's upper end. No route: the page asks the port
 *  (`simulate/riverwave.ts`). */
export interface RiverwaveRequest {
  flow_m2_s: number;
  level_m: number;
  ramp_m: number;
  front_m: number;
}

/** The engine's `Setup` (`sinking_bubbles.py`) and the page's start: the wall's lean, ° from upright, positive if the glass widens upwards, the
 *  bubbles' diameter, µm, and the gas's share of the beer, %. No route: the page asks the port (`simulate/stoutbubbles.ts`). */
export interface StoutbubblesRequest {
  angle_deg: number;
  bubble_um: number;
  gas_percent: number;
}

/** The engine's `Setup` (`cork_pop.py`) and the page's start: the bottle's temperature, °C, the gas under the cork, mL, and the time since the
 *  cork cleared the mouth, ms. No route: the page asks the port (`simulate/corkpop.ts`). */
export interface CorkpopRequest {
  temperature_c: number;
  headspace_ml: number;
  time_ms: number;
}

/** The engine's `Swim` (`squid_jet.py`) and the page's start: the water taken in, by the body's mass, the jet's speed, m/s, the drag
 *  coefficient, and how many squeezes. No route: the page asks the port (`simulate/squidjet.ts`). */
export interface SquidjetRequest {
  water: number;
  jet_m_s: number;
  drag: number;
  jets: number;
}

/** The engine's `Held` (`shell_resonance.py`) and the page's start: the vessel at the ear, its length and mouth, cm, the gap at its rim, cm²,
 *  the skin's share, %, and the room's noise, dB. No route: the page asks the port (`simulate/seashell.ts`). */
export interface SeashellRequest {
  vessel: "shell" | "cup";
  length_cm: number;
  mouth_cm: number;
  opening_cm2: number;
  skin_percent: number;
  room_db: number;
}

/** The engine's `Song` (`sympathetic_string.py`) and the page's start: the voice, its key, the cents beside it and how long it sings, s; how
 *  long a string rings to a tenth of its amplitude, s; which dampers are up, and the key held. No route: the page asks the port
 *  (`simulate/pianoanswers.ts`). */
export interface PianoanswersRequest {
  voice: "whistle" | "a" | "i" | "u";
  key: number;
  cents: number;
  sing_s: number;
  ring_s: number;
  free: "pedal" | "one";
  held: number;
}

/** The engine's `Setup` (`word_superiority.py`) and the page's start: what is shown, after how many cycles the mask comes, and how strongly
 *  words excite their letters. No route: the page asks the port (`simulate/wholewords.ts`). */
export interface WholewordsRequest {
  kind: "word" | "near" | "jumble" | "alone";
  mask_at: number;
  feedback: number;
}

/** The engine's `Walk` (`snowshoe_pressure.py`) and the page's start: who steps on the snow, how many times larger its soles are, the snow's
 *  density, kg/m³, and its depth, cm. No route: the page asks the port (`simulate/snowshoe.ts`). */
export interface SnowshoeRequest {
  walker: "person" | "lynx" | "coyote" | "wolf" | "caribou" | "deer" | "moose";
  sole: number;
  density: number;
  depth_cm: number;
}

/** The engine's `Setup` (`folded_paper.py`) and the page's start: the folded sheet's walls, how steeply they lean, the gap, the load in its
 *  middle, g, and the paper's weight, g/m². No route: the page asks the port (`simulate/corrugated.ts`). */
export interface CorrugatedRequest {
  walls: number;
  angle_deg: number;
  span_mm: number;
  load_g: number;
  grammage: number;
}

/** The engine's `Setup` (`soil_liquefaction.py`) and the page's start: the jolt as a share of gravity, the magnitude, the water table's depth, m,
 *  the blows for a foot of sand and the depth looked at, m. No route: the page asks the port (`simulate/liquefaction.ts`). */
export interface LiquefactionRequest {
  accel_g: number;
  magnitude: number;
  water_m: number;
  blows: number;
  depth_m: number;
}

/** The engine's `Setup` (`rocket_equation.py`) and the page's start: the speed the rocket is to gain and its exhaust's, km/s. No route: the
 *  page asks the port (`simulate/rocketequation.ts`). */
export interface RocketequationRequest {
  speed_km_s: number;
  exhaust_km_s: number;
}

/** The engine's `Machine` (`van_de_graaff.py`) and the page's start: the ball's radius, cm, the belt's speed, m/s, and charge, µC/m², the leak,
 *  GΩ, the hairs on a square centimetre and their length, cm. No route: the page asks the port (`simulate/hairraiser.ts`). */
export interface HairraiserRequest {
  radius_cm: number;
  speed_m_s: number;
  charge_uc: number;
  leak_gohm: number;
  hairs_cm2: number;
  hair_cm: number;
}

/** The engine's `Setup` (`voronoi_cells.py`) and the page's start: how the wells start, how many are scattered and by which draw, the rounds of
 *  centring, and where the house stands, m. No route: the page asks the port (`simulate/voronoi.ts`). */
export interface VoronoiRequest {
  start: "scattered" | "grid" | "london";
  count: number;
  seed: number;
  rounds: number;
  house_x: number;
  house_y: number;
}

/** The engine's `Setup` (`switchable_magnet.py`) and the page's start: how far the upper magnet is turned from "on", degrees, the gap at each
 *  pole, mm, the magnets' remanence, T, and the load, kg. No route: the page asks the port (`simulate/magnetswitch.ts`). */
export interface MagnetswitchRequest {
  angle_deg: number;
  gap_mm: number;
  remanence_t: number;
  load_kg: number;
}

/** The engine's `Roarer` (`bull_roarer.py`) and the page's start: the arm's turns a minute, the slat's width and the cord's thickness,
 *  mm. No route: the page asks the port (`simulate/bullroarer.ts`). */
export interface BullroarerRequest {
  arm_rpm: number;
  width_mm: number;
  cord_mm: number;
}

/** The engine's `Setup` (`audio_feedback.py`) and the page's start: the microphone's distance, m, the loop's gain at 1 m, dB, how far the
 *  microphone is turned away, degrees, its pattern, and the equipment's favourite frequency, Hz. No route: the page asks the port
 *  (`simulate/feedbackhowl.ts`). */
export interface FeedbackhowlRequest {
  distance_m: number;
  gain_db: number;
  angle_deg: number;
  pattern: "cardioid" | "omni";
  favourite_hz: number;
}

/** The engine's `Setup` (`tree_rings.py`) and the page's start: a wood's rings, the years it shares with the one before, the weather's share,
 *  per cent, and the seed. No route: the page asks the port (`simulate/treerings.ts`). */
export interface TreeringsRequest {
  rings: number;
  overlap: number;
  share_pct: number;
  seed: number;
}

/** The engine's `Setup` (`thundercloud_charging.py`) and the page's start: the layer's temperature, °C, the charge of a touch, fC, soft hail's
 *  diameter, mm, and number in a cubic metre, and ice crystals in a litre. No route: the page asks the port (`simulate/cloudcharge.ts`). */
export interface CloudchargeRequest {
  temp_c: number;
  charge_fc: number;
  size_mm: number;
  graupel_m3: number;
  crystals_l: number;
}

/** The engine's `Look` (`chronostasis.py`) and the page's start: how wide the eye jumps, °, how far before the jump the brain sets the
 *  picture back, how long the first step and the next one last, ms, and what the eye and the clock do. No route: the page asks the port
 *  (`simulate/eyejump.ts`). */
export interface EyejumpRequest {
  angle_deg: number;
  lead_ms: number;
  first_ms: number;
  next_ms: number;
  way: "jump" | "still" | "moved";
}

/** The engine's `Setup` (`universal_joint.py`) and the page's start: the bends at the two joints and the middle shaft's forks against each
 *  other, degrees, and the drive's turns a minute. No route: the page asks the port (`simulate/cardanjoint.ts`). */
export interface CardanjointRequest {
  first_deg: number;
  second_deg: number;
  twist_deg: number;
  rpm: number;
}

/** The engine's `Turning` (`thatcher_effect.py`) and the page's start: where the face's expression tips and how far apart on the two
 *  ways, degrees, how fast the face turns and how late the hand is. No route: the page asks the port (`simulate/upsidedownface.ts`). */
export interface UpsidedownfaceRequest {
  centre_deg: number;
  overlap_deg: number;
  speed_deg_s: number;
  delay_s: number;
}

/** The engine's `Roast` (`roast_core.py`) and the page's start: the joint's mass, kg, the oven, °C, and the middle's temperature at which
 *  it comes out, °C. No route: the page asks the port (`simulate/roast.ts`). */
export interface RoastRequest {
  mass_kg: number;
  oven_c: number;
  pull_c: number;
}

/** The engine's `Fountain` (`floating_granite_ball.py`) and the page's start: the ball's diameter, m, the pump, L/min, the hand's push, N, and
 *  the axis it turns the ball about. No route: the page asks the port (`simulate/granitefountain.ts`). */
export interface GranitefountainRequest {
  diameter_m: number;
  flow_l_min: number;
  push_n: number;
  axis: "level" | "upright";
}

/** The engine's `Setup` (`annihilation_energy.py`) and the page's start: the antimatter's mass as a power of ten of a gram, what it is, and the
 *  share that an imagined power station turns into electricity, %. No route: the page asks the port (`simulate/antimatter.ts`). */
export interface AntimatterRequest {
  power: number;
  kind: "positrons" | "antihydrogen";
  turned_pct: number;
}

/** The engine's `Setup` (`poggendorff.py`) and the page's start: the line's angle to the bar's edge, the bar's width in the drawing's units
 *  and by how much the eye turns the hidden piece. No route: the page asks the port (`simulate/brokenline.ts`). */
export interface BrokenlineRequest {
  angle_deg: number;
  width: number;
  turn_deg: number;
}

/** The engine's `Setup` (`causal_launch.py`) and the page's start: the red ball's wait after the touch, ms, the angle at which it leaves, degrees,
 *  and the group that judges, by its share of direct pushes, percent. No route: the page asks the port (`simulate/causality.ts`). */
export interface CausalityRequest {
  wait_ms: number;
  angle_deg: number;
  group: number;
}

/** The engine's `Setup` (`bouba_kiki.py`) and the page's start: how many were asked, how many of them placed the words as expected, the
 *  chance of guessing one person's answer; and the seed of the first game. No route: the page asks the port (`simulate/boubakiki.ts`). */
export interface BoubakikiRequest {
  people: number;
  matches: number;
  chance: number;
  seed: number;
}

/** The engine's `Setup` (`prism_dispersion.py`) and the page's start: what stands behind the first prism, the wavelength in the middle of the
 *  slit or the stick, nm, and its width, mm. No route: the page asks the port (`simulate/newtonprism.ts`). */
export interface NewtonprismRequest {
  arrangement: "fan" | "again" | "joined" | "without";
  nm: number;
  width_mm: number;
}

/** The engine's `Setup` (`logistic_map.py`) and the page's start: where the knob stands, the growth factor r. No route: the page asks the port
 *  (`simulate/perioddoubling.ts`). */
export interface PerioddoublingRequest {
  growth: number;
}

/** The engine's `Setup` (`rock_paper_scissors.py`) and the page's start: the stand-in's habit, %, and the seed of all lots. No route:
 *  the page asks the port (`simulate/rockpaper.ts`). */
export interface RockpaperRequest {
  habit_pct: number;
  seed: number;
}

/** The engine's `Setup` (`human_power.py`) and the page's start: sex, from which age the equation holds, mass, kg, the time of day, h, the hours
 *  of housework, walking and running, and the people in the hall. No route: the page asks the port (`simulate/candlepower.ts`). */
export interface CandlepowerRequest {
  sex: string;
  age_from: number;
  mass_kg: number;
  hour: number;
  house_h: number;
  walk_h: number;
  run_h: number;
  people: number;
}

/** The engine's `Setup` (`fizeau_wheel.py`) and the page's start: the wheel's turns a second, the way to the mirror in km, and the wheel's
 *  teeth. No route: the page asks the port (`simulate/lightcogwheel.ts`). */
export interface LightcogwheelRequest {
  turns: number;
  distance_km: number;
  teeth: number;
}

/** The engine's `Wing` (`morpho_blue.py`) and the page's start: the refractive index of what fills the gaps, a gap's width, nm, the light's
 *  slant, degrees, and how many layers there are. No route: the page asks the port (`simulate/morpho.ts`). */
export interface MorphoRequest {
  index: number;
  gap_nm: number;
  tilt_deg: number;
  layers: number;
}

/** The engine's `Setup` (`hash_avalanche.py`) and the page's start: the text and the changed one, after how many rounds one looks, and to how
 *  many bits the fingerprint is cut for the search. No route: the page asks the port (`simulate/hashing.ts`). */
export interface HashingRequest {
  text: string;
  changed: string;
  rounds: number;
  short_bits: number;
}

/** The engine's `Look` (`fresnel_lens.py`) and the page's start: the lens's steps, the angle it spans seen from the flame, the distance to it,
 *  mm, the thickness at every ring's edge, mm, what 4 cm of glass swallow, %, and the flame's width, mm. No route: the page asks the port
 *  (`simulate/lighthouse.ts`). */
export interface LighthouseRequest {
  steps: number;
  angle_deg: number;
  focal_mm: number;
  edge_mm: number;
  murk_percent: number;
  flame_mm: number;
}

/** The engine's `Setup` (`water_pythagoras.py`) and the page's start: two sides of the triangle, cm, the angle between them, °, and what
 *  stands on its sides. No route: the page asks the port (`simulate/pythagoras.ts`). */
export interface PythagorasRequest {
  a_cm: number;
  b_cm: number;
  angle_deg: number;
  shape: "square" | "triangle" | "strip";
}

/** The engine's `Setup` (`cloud_base.py`) and the page's start: the ground air's temperature and dew point, °C, how much higher the dew point
 *  is over the lake, K, and how high the bubbles have risen, m. No route: the page asks the port (`simulate/cloudform.ts`). */
export interface CloudformRequest {
  temp_c: number;
  dew_c: number;
  lake_k: number;
  height_m: number;
}

/** The engine's `Setup` (`offcentre_hit.py`) and the page's start: the body, what is the same for both, how far beside its middle the second
 *  is struck, mm, the hammer's mass, g, and speed, cm/s, and the coefficient of restitution. No route: the page asks the port
 *  (`simulate/airhockeyspin.ts`). */
export interface AirhockeyspinRequest {
  shape: "disc" | "bar";
  way: "push" | "swing";
  offset_mm: number;
  hammer_g: number;
  speed_cm_s: number;
  bounce: number;
}

/** The engine's `Setup` (`percolation.py`) and the page's start: the pores' share, the cells along a side, and the draw. No route: the
 *  page asks the port (`simulate/percolate.ts`). */
export interface PercolateRequest {
  open: number;
  side: number;
  seed: number;
}

/** The engine's `Setup` (`bad_random.py`) and the page's start: the machine, its first number, an odd one, how many points, and the
 *  look, degrees. No route: the page asks the port (`simulate/badrandom.ts`). */
export interface BadrandomRequest {
  machine: "randu" | "minstd" | "tiny";
  seed: number;
  points: number;
  yaw_deg: number;
  tilt_deg: number;
}

/** The engine's `Setup` (`kelly_criterion.py`) and the page's start: the chance to win a toss and the share staked, %, the tosses
 *  played and the seed of the players' luck. No route: the page asks the port (`simulate/howmuchbet.ts`). */
export interface HowmuchbetRequest {
  chance_pct: number;
  share_pct: number;
  tosses: number;
  seed: number;
}

/** The engine's `Setup` (`pick_theorem.py`) and the page's start: which shape the band shows, and what is drawn into it. No route: the page asks
 *  the port (`simulate/pegboard.ts`). */
export interface PegboardRequest {
  shape: "fish" | "star" | "splinter" | "frame" | "round";
  look: "nails" | "halves" | "turns";
}

/** The engine's `Setup` (`multiple_testing.py`) and the page's start: how many colours are tested, how often chance may pass the line, %,
 *  whether the line is Bonferroni's, and the draw's seed. No route: the page asks the port (`simulate/twentytests.ts`). */
export interface TwentytestsRequest {
  tests: number;
  level_pct: number;
  corrected: boolean;
  seed: number;
}

/** The engine's `Setup` (`lifting_magnet.py`) and the page's start: the current, A, the winding's turns, the gap at each pole, mm, and
 *  the car's mass, kg. No route: the page asks the port (`simulate/electromagnet.ts`). */
export interface ElectromagnetRequest {
  current_a: number;
  turns: number;
  gap_mm: number;
  car_kg: number;
}

/** The engine's `Disc` (`spiral_density_wave.py`) and the page's start: what the arms are made of, the stars' speed, km/s, the arms' pitch
 *  angle at the start, degrees, how far the paths are out of round, %, the wave's speed, km/s per kpc, the ring of the reader's star, kpc,
 *  and the time since the start, million years. No route: the page asks the port (`simulate/galaxyspiral.ts`). */
export interface GalaxyspiralRequest {
  mode: "material" | "ovals" | "wave";
  speed_km_s: number;
  pitch_deg: number;
  oval_percent: number;
  pattern_km_s_kpc: number;
  radius_kpc: number;
  myr: number;
}

/** The engine's `Put` (`shot_put_angle.py`) and the page's start: who puts, what of him is reckoned with, how steeply, degrees, and his
 *  force in percent of the fitted one. No route: the page asks the port (`simulate/shotput.ts`). */
export interface ShotputRequest {
  athlete: "first" | "second" | "third" | "fourth" | "fifth";
  counts: "ground" | "shoulder" | "weight" | "body";
  angle_deg: number;
  force_pct: number;
}

/** The engine's `Setup` (`spirograph.py`) and the page's start: the teeth of the ring and of the wheel, and how far the pen's hole is from the
 *  wheel's middle, in hundredths of its radius. No route: the page asks the port (`simulate/spirograph.ts`). */
export interface SpirographRequest {
  ring_teeth: number;
  wheel_teeth: number;
  hole_pct: number;
}

/** The engine's `Setup` (`curry_triangle.py`) and the page's start: which of the six figures, its width on paper, cm, and which way the pieces
 *  are laid. No route: the page asks the port (`simulate/missingsquare.ts`). */
export interface MissingsquareRequest {
  size: number;
  width_cm: number;
  laid: "full" | "gap";
}

/** The engine's `Setup` (`bullet_crack.py`) and the page's start: the microphone, m along the bullet's way and m beside it, the bullet's speed
 *  at the muzzle, m/s, the air's temperature, °C, and whether it brakes the bullet. No route: the page asks the port
 *  (`simulate/gunshot.ts`). */
export interface GunshotRequest {
  along_m: number;
  beside_m: number;
  muzzle_m_s: number;
  temperature_c: number;
  air: "brakes" | "even";
}

/** The engine's `Setup` (`abo_groups.py`) and the page's start: what the parents carry, who is given what, and how common the forms A and B of
 *  the gene are, %. No route: the page asks the port (`simulate/bloodtype.ts`). */
export interface BloodtypeRequest {
  mother: "AA" | "AO" | "BB" | "BO" | "AB" | "OO";
  father: "AA" | "AO" | "BB" | "BO" | "AB" | "OO";
  receiver: "O" | "A" | "B" | "AB";
  product: "cells" | "plasma";
  a_pct: number;
  b_pct: number;
}

/** The engine's `Setup` (`rope_around_earth.py`) and the page's start: the ball, the rope that is added, m, and how it is raised. No route:
 *  the page asks the port (`simulate/ropeearth.ts`). */
export interface RopeearthRequest {
  ball: "football" | "atomium" | "moon" | "earth" | "sun";
  extra_m: number;
  lift: "even" | "point";
}

/** The engine's `Flight` (`great_circle.py`) and the page's start: two towns, degrees north and east, and the latitude at which the
 *  finger holds the string between them. No route: the page asks the port (`simulate/shortestflight.ts`). */
export interface ShortestflightRequest {
  start_lat: number;
  start_lon: number;
  goal_lat: number;
  goal_lon: number;
  finger_deg: number;
}

/** The engine's `Setup` (`temperature_inversion.py`) and the page's start: the month, how far the evening's air is above its dew point, K, the
 *  shares of the light the fog throws back and of the width the floor has, and the time since the first sunset, h. No route: the page asks the
 *  port (`simulate/valleyfog.ts`). */
export interface ValleyfogRequest {
  month: number;
  gap_k: number;
  albedo: number;
  floor_share: number;
  hours: number;
}

/** The engine's `Setup` (`ponzo_corridor.py`) and the page's start: how far away the drawing puts the far figure, metres, and how much of
 *  that depth the eye goes along with, 0 to 1. No route: the page asks the port (`simulate/corridor.ts`). */
export interface CorridorRequest {
  far_m: number;
  index: number;
}

/** The engine's `Setup` (`thermal_shock.py`) and the page's start: the wall, mm, the glass's and the water's temperature, °C, the heat
 *  transfer, W/(m²·K), what the glass bears, MPa, which glass it is, and whether a spoon stands in it. No route: the page asks the port
 *  (`simulate/crackedglass.ts`). */
export interface CrackedglassRequest {
  wall_mm: number;
  glass_c: number;
  water_c: number;
  transfer: number;
  strength_mpa: number;
  kind: "soda" | "boro";
  spoon: boolean;
}

/** The engine's `Setup` (`columnar_jointing.py`) and the page's start: the material, how wide its columns are, m, how often the cracks have
 *  advanced, and by which draw the ground first broke. No route: the page asks the port (`simulate/basaltcolumns.ts`). */
export interface BasaltcolumnsRequest {
  material: "lava" | "starch";
  width_m: number;
  striae: number;
  seed: number;
}

/** The engine's `Setup` (`shaken_nuts.py`) and the page's start: the nut's width and how high a shake lifts, both in grain widths, and the
 *  draw. No route: the page asks the port (`simulate/brazilnut.ts`). */
export interface BrazilnutRequest {
  size: number;
  lift: number;
  seed: number;
}

/** The engine's `Setup` (`quorum_sensing.py`) and the page's start: bacteria in the cube, how many times an hour its water is exchanged, how many
 *  times the basic rate a switched-on one makes on top of it, and whether they multiply. No route: the page asks the port (`simulate/quorum.ts`). */
export interface QuorumRequest {
  cells: number;
  loss_h: number;
  feedback: number;
  grows: boolean;
}

/** The engine's `Setup` (`capture_recapture.py`) and the page's start: the fish in the lake, those marked, those in the second net, how many
 *  times as readily a marked fish is caught, the marks lost, %, and the seed of the nets. No route: the page asks the port
 *  (`simulate/capturefish.ts`). */
export interface CapturefishRequest {
  fish: number;
  marked: number;
  caught: number;
  ready: number;
  lost_pct: number;
  seed: number;
}

/** The engine's `Setup` (`leaf_colour.py`) and the page's start: chlorophyll and carotenoids, µg on a cm² of leaf. No route: the page asks
 *  the port (`simulate/greenleaf.ts`). */
export interface GreenleafRequest {
  chlorophyll: number;
  carotenoids: number;
}

/** The engine's `Setup` (`revolving_door.py`) and the page's start: the cold outside (°C), people a minute, how long the swing door stands open (s),
 *  how high up the stairwell is open (m, 0 for not at all), and the revolving door's turns a minute. No route: the page asks the port
 *  (`simulate/revolvingdoor.ts`). */
export interface RevolvingdoorRequest {
  outside_c: number;
  people_min: number;
  hold_s: number;
  shaft_m: number;
  rpm: number;
}

/** The animals the page `billionbeats` names. */
type BillionbeatsAnimal =
  | "shrew"
  | "mouse"
  | "guineapig"
  | "cat"
  | "sloth"
  | "human"
  | "dog"
  | "donkey"
  | "dromedary"
  | "orca"
  | "elephant"
  | "bluewhale"
  | "fowl";

/** The engine's `Race` (`lifetime_heartbeats.py`) and the page's start: two animals born together, and the years since. No route: the page
 *  asks the port (`simulate/billionbeats.ts`). */
export interface BillionbeatsRequest {
  one: BillionbeatsAnimal;
  other: BillionbeatsAnimal;
  years: number;
}

/** The engine's `Setup` (`fisher_sex_ratio.py`) and the page's start: the males of the first generation, %, the cost of a son in
 *  daughters, the males that become fathers, %, and the seed of all lots. No route: the page asks the port (`simulate/evensexes.ts`). */
export interface EvensexesRequest {
  start_pct: number;
  cost: number;
  fathers_pct: number;
  seed: number;
}

/** The engine's `Setup` (`signal_delay.py`) and the page's start: where the rover drives, the day from noon of 1 January 2000, the rover's
 *  speed, cm/s, and how far ahead its camera makes out a rock, m. No route: the page asks the port (`simulate/delayedrover.ts`). */
export interface DelayedroverRequest {
  place: "mars" | "moon";
  day: number;
  speed_cm_s: number;
  sight_m: number;
}

/** The engine's `Setup` (`barycentre.py`) and the page's start: the pair, the lighter body's mass as a share of the heavier one's, and the
 *  distance as a share of the real one. No route: the page asks the port (`simulate/dancingpair.ts`). */
export interface DancingpairRequest {
  pair: "pluto" | "moon" | "jupiter" | "earth";
  ratio: number;
  distance: number;
}

/** The engine's `Setup` (`password_entropy.py`) and the page's start: the set the characters are drawn from and their number, the number of
 *  drawn words, the digits at the habit's end, and the thief's guesses a second. No route: the page asks the port
 *  (`simulate/password.ts`), and no password is ever asked for. */
export interface PasswordRequest {
  kind: "digits" | "lower" | "lower_digits" | "letters_digits" | "all";
  length: number;
  words: number;
  digits: number;
  rate: number;
}

/** The engine's `Setup` (`meteor_radiant.py`) and the page's start: hours from solar midnight, the way one looks (north 0, east 90), the
 *  faintest star one sees, and whether the meteors fly side by side. No route: the page asks the port (`simulate/meteorradiant.ts`). */
export interface MeteorradiantRequest {
  hours: number;
  look_deg: number;
  limit_mag: number;
  flight: "parallel" | "any";
}

/** The engine's `Flow` (`pipe_transition.py`) and the page's start: the pipe's width, mm, the water's mean speed, m/s, its temperature,
 *  °C, and how it comes in. No route: the page asks the port (`simulate/inkthread.ts`). */
export interface InkthreadRequest {
  width_mm: number;
  speed_m_s: number;
  water_c: number;
  inflow: "ordinary" | "calm";
}

/** The engine's `Setup` (`mountain_height_limit.py`) and the page's start: the height piled up, km, gravity, m/s², and the rock's strength,
 *  MPa. No route: the page asks the port (`simulate/highestmountain.ts`). */
export interface HighestmountainRequest {
  height: number;
  gravity: number;
  strength: number;
}

/** The engine's `Setup` (`liquid_nitrogen.py`) and the page's start: the nitrogen, L, the flowers dipped, a petal's and a stem's thickness, mm,
 *  the room, m³, and the time since the dip, s. No route: the page asks the port (`simulate/liquidnitrogen.ts`). */
export interface LiquidnitrogenRequest {
  litres: number;
  flowers: number;
  petal_mm: number;
  stem_mm: number;
  room_m3: number;
  seconds: number;
}
/** The engine's `Setup` (`triple_point.py`) and the page's start: the water, g, its temperature, °C, the heat let in from the room, W/K,
 *  and whether the valve to the pump is open. No route: the page asks the port (`simulate/triplepoint.ts`). */
export interface TriplepointRequest {
  water_g: number;
  celsius: number;
  leak_w_k: number;
  pump: boolean;
}
/** The engine's `Setup` (`dam_break.py`) and the page's start: the water's depth behind the wall, m, the ground's drag, and how far below the
 *  wall the pole stands, m. No route: the page asks the port (`simulate/dambreak.ts`). */
export interface DambreakRequest {
  depth_m: number;
  drag: number;
  place_m: number;
}

/** The engine's `Setup` (`rocket_wheel.py`) and the page's start: how many of the two rockets burn, one's thrust and time, the wheel's
 *  radius, its bar's thickness, the pin's friction and the air's density. No route: the page asks the port (`simulate/firewheel.ts`). */
export interface FirewheelRequest {
  rockets: number;
  thrust_n: number;
  burn_s: number;
  radius_m: number;
  bar_mm: number;
  friction_mnm: number;
  air_kg_m3: number;
}

/** The engine's `Setup` (`venus_phases.py`) and the page's start: the day, counted from the one on which Venus is nearest, and what she
 *  circles, the sun or a point below or beyond it. No route: the page asks the port (`simulate/venusphases.ts`). */
export interface VenusphasesRequest {
  day: number;
  world: "around" | "below" | "beyond";
}

/** The engine's `Throw` (`paper_plane.py`) and the page's start: the clip on the front edge, g, how fast the hand lets go, m/s, and which
 *  way, degrees above the level. No route: the page asks the port (`simulate/paperplane.ts`). */
export interface PaperplaneRequest {
  clip_g: number;
  speed_m_s: number;
  launch_deg: number;
}

/** The engine's `Setup` (`metal_fatigue.py`) and the page's start: how far the wire is bent, degrees, its thickness and the length that the
 *  bend takes up, mm, and to which sides. No route: the page asks the port (`simulate/paperclip.ts`). */
export interface PaperclipRequest {
  angle_deg: number;
  wire_mm: number;
  length_mm: number;
  sides: "both" | "one";
}

/** The engine's `Setup` (`cuttlefish_skin.py`) and the page's start: how far the yellow, red and brown dots are open, per cent, and the
 *  ground. No route: the page asks the port (`simulate/camouflage.ts`). */
export interface CamouflageRequest {
  yellow: number;
  red: number;
  brown: number;
  ground: "sand" | "gravel" | "rock" | "weed";
}

/** The engine's `Watch` (`impact_rate.py`) and the page's start: the body one asks about, the years one waits, and which draw of the hits. No
 *  route: the page asks the port (`simulate/impactodds.ts`). */
export interface ImpactoddsRequest {
  size_m: number;
  years: number;
  seed: number;
}

/** The engine's `Setup` (`shape_memory.py`) and the page's start: how far the wire is bent, degrees, how warm it is then and how warm the water
 *  is, °C, and by how much the alloy's four temperatures are moved, K. No route: the page asks the port (`simulate/memorywire.ts`). */
export interface MemorywireRequest {
  angle_deg: number;
  bend_c: number;
  bath_c: number;
  shift_k: number;
}

/** The engine's `Setup` (`ice_cream.py`) and the page's start: the sugar in the mix, g in 100 g, the air beaten in, % of the mix's volume, the
 *  ice crystals' size at the start, µm, the warmest hours of every day, °C, and the days gone by. No route: the page asks the port
 *  (`simulate/icecream.ts`). */
export interface IcecreamRequest {
  sugar: number;
  overrun: number;
  start_um: number;
  warm_c: number;
  days: number;
}

/** The engine's `Setup` (`rikitake_dynamo.py`) and the page's start: the ridge's speed, mm a year, the ship's distance from it, km, and by how
 *  much the second disc turns more slowly. No route: the page asks the port (`simulate/polereversal.ts`). */
export interface PolereversalRequest {
  rate_mm: number;
  ship_km: number;
  apart: number;
}

/** The engine's `Setup` (`bird_syrinx.py`) and the page's start: both sides of the syrinx at once or one after the other, and which are
 *  open; each side's pitch at the start, Hz, and its glide, semitones; the shared glide's ends and the pitch of the change, Hz. No route:
 *  the page asks the port (`simulate/birdduet.ts`). */
export interface BirdduetRequest {
  way: "duet" | "relay";
  open: "both" | "left" | "right";
  left_hz: number;
  left_glide: number;
  right_hz: number;
  right_glide: number;
  high_hz: number;
  low_hz: number;
  switch_hz: number;
}

/** The engine's `Setup` (`grid_cascade.py`) and the page's start: the grid, how its reserve is spread, the consumption and the reserve as
 *  shares, the line that drops out (0 for none) and whether the control room acts. No route: the page asks the port
 *  (`simulate/blackout.ts`). */
export interface BlackoutRequest {
  grid: string;
  rule: string;
  use: number;
  reserve: number;
  cut: number;
  acts: boolean;
}

/** The engine's `Setup` (`galilean_relativity.py`) and the page's start: the train's speed as the ball is let go, km/h, what it does from then
 *  on and how hard, m/s², and the ball's height, m. No route: the page asks the port (`simulate/movingtrain.ts`). */
export interface MovingtrainRequest {
  speed_km_h: number;
  ride: "steady" | "brakes" | "gains";
  change_m_s2: number;
  height_m: number;
}

/** The engine's `Box` (`music_box.py`) and the page's start: a turn of the drum and how long a tooth must be left alone, s, whether a
 *  note may have spare teeth, and the tune on the drum. No route: the page asks the port (`simulate/musicbox.ts`). */
export interface MusicboxRequest {
  turn_s: number;
  rest_s: number;
  spare: boolean;
  tune: "twinkle" | "jacques" | "scale" | "roll";
}

/** The engine's `Setup` (`enigma_machine.py`) and the page's start: the rotors from left to right, the letters in their windows, the plugboard's
 *  cables, what was typed; whose message is looked at, the guessed word, and how far along the message it lies. No route: the page asks the
 *  port (`simulate/enigma.ts`). */
export interface EnigmaRequest {
  rotors: string;
  start: string;
  cables: number;
  text: string;
  message: string;
  crib: string;
  place: number;
}
/** The engine's `Dip` (`hydrometer.py`) and the page's start: the sugar in the juice, g/L, the stem's width, mm, and the temperature of
 *  both liquids, °C. No route: the page asks the port (`simulate/hydrometer.ts`). */
export interface HydrometerRequest {
  sugar_g_l: number;
  stem_mm: number;
  celsius: number;
}

/** The engine's `Setup` (`steam_engine_cutoff.py`) and the page's start: when the valve shuts, per cent of the stroke, the fresh steam's
 *  pressure, bar, the clearance, per cent of the stroke's volume, and the back pressure, bar. No route: the page asks the port
 *  (`simulate/steamlocomotive.ts`). */
export interface SteamlocomotiveRequest {
  cutoff_pct: number;
  pressure_bar: number;
  clearance_pct: number;
  back_bar: number;
}

/** The engine's `Lever` (`lever_classes.py`) and the page's start: whether the load is across the joint, hand and load from it, cm, and the
 *  hand's force, N, and way, mm, on each arm. No route: the page asks the port (`simulate/levers.ts`). */
export interface LeversRequest {
  across: boolean;
  hand_cm: number;
  load_cm: number;
  hand_n: number;
  way_mm: number;
}

/** The engine's `Weighing` (`balanced_ternary.py`) and the page's start: the load on the left pan, kg, the weights, kg, and where each
 *  stands (1 on the right, -1 beside the load, 0 aside). No route: the page asks the port (`simulate/fourweights.ts`). */
export interface FourweightsRequest {
  load_kg: number;
  weights: number[];
  places: number[];
}

/** The engine's `Egg` (`egg_shell_load.py`) and the page's start: who presses, the shell's thickness, its radius and the pressed spot's width,
 *  mm, one egg's force, N, the person, kg, and the eggs. No route: the page asks the port (`simulate/eggstrength.ts`). */
export interface EggstrengthRequest {
  way: "stand" | "press" | "peck";
  thickness_mm: number;
  radius_mm: number;
  spot_mm: number;
  force_n: number;
  person_kg: number;
  eggs: number;
}

/** The engine's `Setup` (`sudoku_search.py`) and the page's start: the clues line by line, a dot for an empty cell, and the way the search
 *  takes. No route: the page asks the port (`simulate/sudoku.ts`). */
export interface SudokuRequest {
  clues: string;
  way: "turn" | "fewest" | "think";
}

/** The engine's `Setup` (`quadcopter.py`) and the page's start: the order's tilt forward and to the right, degrees, its turn, degrees a second,
 *  and its climb, m/s²; the controller's brake, 1/s; and whether a gust comes. No route: the page asks the port (`simulate/drone.ts`). */
export interface DroneRequest {
  pitch_deg: number;
  roll_deg: number;
  turn_deg_s: number;
  climb_m_s2: number;
  brake: number;
  air: "gust" | "calm";
}
