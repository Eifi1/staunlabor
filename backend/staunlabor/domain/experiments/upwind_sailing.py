"""Against the wind in a zigzag (the page ``sail``): how a boat gets to a buoy the wind blows from.

A boat seen from above, a wind, a course against the wind's direction and a sail let out to an
angle from the boat's middle line. The page asks how it can sail against the wind, and answers
with two forces: the sail's, mostly across the wind it feels, and the keel's, which takes the
part to the side and leaves the part ahead.

**The wind felt** (:func:`apparent`): the true wind and the boat's own headwind added (English
Wikipedia, "Apparent wind"): ``V_A² = W² + V² + 2WV·cos γ``, at ``β`` off the course.

**The sail** (:func:`polar`). Lift ``½ρV_A²A·C_L`` across the felt wind, drag ``½ρV_A²A·C_D`` along
it. The coefficients to 28° are the mainsail's of the Offshore Racing Congress's speed prediction
(*ORC VPP Documentation 2023*, table 5.1, the "low" set), which are listed over the angle of the
felt wind; **they are read here as the angle between that wind and the sail**, as if the sail stood
amidships there, and for all of the keelboat's sail, its foresail included: assumptions, and the page says
so. The drag of the lift is added as that document has it,
``k·C_L²`` with ``k = k_pp + A/(π·h²)``, ``h`` 1.1 times the rig's height. Beyond 28° the sail has
stalled and follows Viterna's and Janetzke's equations for stalled blades (NASA TM-82944, 1982,
equations 7 to 17), joined on without a step and ending at the drag the ORC's table has straight
before the wind. A sail let out past the felt wind flutters: no lift, a flag's drag.

**What holds the boat back** (:func:`resistance`). Two craft:

* the keelboat, with the sizes of a J/24 (its record in the ORC's data: 32.98 m² of sail, 11.73 m²
  of wetted hull, a draught of 1.23 m; 6.10 m of waterline from Wikipedia). Friction on the hull; form
  drag, three tenths of it; waves, as large as the friction at the hull's speed (the shares Anderson
  gives in *Physics Today*, February 2008) and growing with the sixth power of the speed (assumed); and the
  keel's price for its side force ``S``, ``S²/(½ρ_wV²·π·T²)``. That last one grows without bound as
  the boat slows down: a keel holds only while it moves, and so there is a zone no course reaches;
* the ice yacht, with the sizes of a DN as Dill lists them (2003): 67 square feet on a 16-foot mast,
  150 lb and a sailor; runners that drag with 0.8 % of the weight and give nothing to the side. The
  wind on its hull, mast and sailor is **set** (0.6 m²) so that it goes three times as fast as the wind
  on its best way to windward in 10 mph, as Dill's track of a race shows; that it then runs
  about four times as fast downwind, as the same track has it, is not set.

**The speed** (:func:`speed`) is where the push ahead equals the resistance, the fastest such speed:
the boat is under way already (an ice yacht is pushed off). **The course theorem** (Garrett's, in
Wikipedia's "High-performance sailing") follows and is not put in: ``β = δ_A + δ_H``, the sail's angle
of drag to lift plus the hull's of resistance to side force. For a craft whose ``β`` stayed the same
on every course the best one to windward would be ``45° + β/2`` (:func:`steady_course`, derived).

**What it leaves out**: heeling, and with it that a crew spills wind when it blows hard (the ice yacht's
lead over the wind shrinks in strong wind, here it grows); waves and gusts; the drift, some degrees by which
the boat points higher than it goes, so the sail's angle is counted from the course; the sail's twist; the
time a tack costs; the spinnaker.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Craft = Literal["keelboat", "iceboat"]
State = Literal["flutters", "pulls", "stalled"]

#: Air at the ground and sea water, kg/m³; standard gravity.
AIR_KG_M3 = 1.225
WATER_KG_M3 = 1025.0
G0 = 9.80665
#: The ORC's mainsail (table 5.1, cdnc and clnc): the angle in degrees, the drag, the lift.
ATTACHED = (
    (0.0, 0.0431, 0.0),
    (7.0, 0.02586, 0.86207),
    (9.0, 0.02328, 1.05172),
    (12.0, 0.02328, 1.16379),
    (28.0, 0.03259, 1.34698),
)
#: The last of them, where the sail stalls; the same table's drag straight before the wind (180°).
STALL_DEG = 28.0
SQUARE_CD = 1.34483
#: The ORC's quadratic viscous drag (kpmm) and its effective span, times the rig's height.
KPP = 0.01379
SPAN = 1.1

#: The keelboat: sail (15.76 + 17.22 m²), wetted hull, draught, waterline; the rig's top over the water and
#: the area the wind catches on hull, mast and crew (both assumed); the hull's friction coefficient.
KEEL_SAIL_M2 = 32.98
KEEL_RIG_M = 10.0
KEEL_WINDAGE_M2 = 1.5
WETTED_M2 = 11.73
DRAUGHT_M = 1.23
WATERLINE_M = 6.10
FRICTION = 0.0029
#: Form drag and waves against the friction, the waves at the hull's speed.
FORM = 0.3
WAVES = 1.0
#: The ice yacht: 67 square feet, a 16-foot mast, 150 lb and a sailor of 80 kg; its runners; its windage (set).
ICE_SAIL_M2 = 67 * 0.3048**2
ICE_RIG_M = 16 * 0.3048
ICE_KG = 150 * 0.45359237 + 80.0
ICE_FRICTION = 0.008
ICE_WINDAGE_M2 = 0.6

#: The bounds: the wind in m/s; the course and the sail in degrees.
WIND_M_S = (1.0, 12.0)
COURSE_DEG = (0.0, 180.0)
BOOM_DEG = (0.0, 90.0)
#: How far the buoy lies straight to windward, m.
MARK_M = 300.0
#: The search for the speed: steps from the fastest down, halvings of the step found; how
#: fast it looks at most, in hull speeds and in winds.
STEPS = 100
HALVINGS = 45
MOST_HULL = 3.0
MOST_WINDS = 10.0
#: The search for the sail and the course, degrees.
BOOM_STEP = 3
COURSE_STEP = 5
#: Slower than this towards the wind, m/s, the buoy is not reached.
CREEP = 1e-6


@dataclass(frozen=True)
class Boat:
    """The craft, the true wind in m/s, the course in degrees off the wind (0 straight against it, 180
    before it), and how far the sail is let out from the course, degrees."""

    craft: Craft = "keelboat"
    wind_m_s: float = 5.0
    course_deg: float = 60.0
    boom_deg: float = 25.0

    def __post_init__(self) -> None:
        if self.craft not in ("keelboat", "iceboat"):
            raise ValueError("the craft is a keelboat or an iceboat")
        for name, value, (low, high) in (
            ("the wind", self.wind_m_s, WIND_M_S),
            ("the course", self.course_deg, COURSE_DEG),
            ("the sail", self.boom_deg, BOOM_DEG),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Balance:
    """At one speed: the felt wind, m/s and degrees off the course; the sail's angle to it; lift and drag
    (the hull's in the wind with it); the push ahead and to the side, N."""

    apparent_m_s: float
    apparent_deg: float
    attack_deg: float
    lift_n: float
    drag_n: float
    drive_n: float
    side_n: float


def hull_speed_m_s() -> float:
    """``√(gL/2π)``: the speed of a wave as long as the waterline."""
    return math.sqrt(G0 * WATERLINE_M / (2 * math.pi))


def sail_m2(craft: Craft) -> float:
    return KEEL_SAIL_M2 if craft == "keelboat" else ICE_SAIL_M2


def lift_price(craft: Craft) -> float:
    """``k = k_pp + A/(π·h²)``: what the square of the lift costs in drag."""
    rig = KEEL_RIG_M if craft == "keelboat" else ICE_RIG_M
    return KPP + sail_m2(craft) / (math.pi * (SPAN * rig) ** 2)


def polar(craft: Craft, attack_deg: float) -> tuple[float, float]:
    """``(C_L, C_D)`` of the sail at an angle to the felt wind, the lift's own drag in it."""
    if attack_deg <= 0:
        return 0.0, ATTACHED[0][1]
    k = lift_price(craft)
    if attack_deg <= STALL_DEG:
        i = 1
        while attack_deg > ATTACHED[i][0]:
            i += 1
        (a0, d0, l0), (a1, d1, l1) = ATTACHED[i - 1], ATTACHED[i]
        share = (attack_deg - a0) / (a1 - a0)
        cl = l0 + share * (l1 - l0)
        return cl, d0 + share * (d1 - d0) + k * cl * cl
    _, viscous, ls = ATTACHED[-1]
    ds = viscous + k * ls * ls
    s, c = math.sin(math.radians(STALL_DEG)), math.cos(math.radians(STALL_DEG))
    a2 = (ls - SQUARE_CD * s * c) * s / (c * c)
    b2 = (ds - SQUARE_CD * s * s) / c
    s, c = math.sin(math.radians(attack_deg)), math.cos(math.radians(attack_deg))
    return SQUARE_CD * s * c + a2 * c * c / s, SQUARE_CD * s * s + b2 * c


def apparent(wind: float, course_deg: float, speed: float) -> tuple[float, float]:
    """The felt wind's speed and its angle off the course, degrees."""
    ahead = wind * math.cos(math.radians(course_deg)) + speed
    across = wind * math.sin(math.radians(course_deg))
    return math.hypot(ahead, across), math.degrees(math.atan2(across, ahead))


def balance(b: Boat, speed: float) -> Balance:
    """The sail's forces with the boat at ``speed`` m/s."""
    felt, beta = apparent(b.wind_m_s, b.course_deg, speed)
    attack = beta - b.boom_deg
    cl, cd = polar(b.craft, attack)
    press = 0.5 * AIR_KG_M3 * felt * felt
    area = sail_m2(b.craft)
    lift = press * area * cl
    drag = press * (area * cd + (KEEL_WINDAGE_M2 if b.craft == "keelboat" else ICE_WINDAGE_M2))
    s, c = math.sin(math.radians(beta)), math.cos(math.radians(beta))
    return Balance(felt, beta, attack, lift, drag, lift * s - drag * c, lift * c + drag * s)


def resistance(craft: Craft, speed: float, side_n: float) -> float:
    """What holds the craft back at ``speed`` while it takes ``side_n`` from the side, N."""
    if craft == "iceboat":
        return ICE_FRICTION * ICE_KG * G0
    press = 0.5 * WATER_KG_M3 * speed * speed
    hull = press * WETTED_M2 * FRICTION * (1 + FORM + WAVES * (speed / hull_speed_m_s()) ** 4)
    return hull + side_n * side_n / (press * math.pi * DRAUGHT_M**2)


def _spare(b: Boat, speed: float) -> float:
    at = balance(b, speed)
    return at.drive_n - resistance(b.craft, speed, at.side_n)


def speed(b: Boat) -> float:
    """The fastest speed the wind keeps up, m/s; naught where it keeps up none."""
    most = MOST_HULL * hull_speed_m_s() if b.craft == "keelboat" else MOST_WINDS * b.wind_m_s
    step = most / STEPS
    for i in range(STEPS, 0, -1):
        if _spare(b, i * step) > 0:
            low, high = i * step, (i + 1) * step
            for _ in range(HALVINGS):
                middle = (low + high) / 2
                if _spare(b, middle) > 0:
                    low = middle
                else:
                    high = middle
            return low
    return 0.0


@dataclass(frozen=True)
class Trim:
    """A course, the sail that is fastest on it, and how fast, m/s."""

    course_deg: float
    boom_deg: float
    speed_m_s: float


def best_boom(craft: Craft, wind: float, course_deg: float) -> Trim:
    """The sail let out to the whole degree that is fastest on this course."""

    def tried(boom: int) -> float:
        return speed(Boat(craft, wind, course_deg, float(boom)))

    coarse = [(tried(boom), boom) for boom in range(0, 91, BOOM_STEP)]
    fast, boom = coarse[0]
    for v, at in coarse:
        if v > fast:
            fast, boom = v, at
    middle = boom
    for at in range(max(0, middle - BOOM_STEP + 1), min(90, middle + BOOM_STEP - 1) + 1):
        v = tried(at)
        if v > fast:
            fast, boom = v, at
    return Trim(course_deg, float(boom), fast)


def to_windward(course_deg: float, speed_m_s: float) -> float:
    """``V·cos γ``: how fast the craft comes nearer to where the wind comes from."""
    return speed_m_s * math.cos(math.radians(course_deg))


@dataclass(frozen=True)
class Courses:
    """The best sail on every fifth course, and the whole degree best to windward."""

    trims: list[Trim]
    best: Trim


def courses(craft: Craft, wind: float) -> Courses:
    """Every course with its best sail, and the one that gains most to windward."""
    trims = [best_boom(craft, wind, float(c)) for c in range(0, 181, COURSE_STEP)]
    best = trims[0]
    for trim in trims:
        if to_windward(trim.course_deg, trim.speed_m_s) > to_windward(best.course_deg, best.speed_m_s):
            best = trim
    middle = int(best.course_deg)
    for course in range(max(0, middle - COURSE_STEP + 1), middle + COURSE_STEP):
        trim = best_boom(craft, wind, float(course))
        if to_windward(trim.course_deg, trim.speed_m_s) > to_windward(best.course_deg, best.speed_m_s):
            best = trim
    return Courses(trims, best)


def steady_ratio(course_deg: float, beta_deg: float) -> float:
    """``sin(γ − β)/sin β``: the craft's speed in winds if the felt wind stands at ``beta_deg``."""
    if not 0 < beta_deg < 180:
        raise ValueError("the felt wind stands between 0 and 180 degrees")
    return max(0.0, math.sin(math.radians(course_deg - beta_deg)) / math.sin(math.radians(beta_deg)))


def steady_course(beta_deg: float) -> float:
    """``45° + β/2``: the best course to windward of a craft that keeps ``beta_deg`` on every course."""
    if not 0 < beta_deg < 90:
        raise ValueError("such a craft feels the wind between 0 and 90 degrees")
    return 45 + beta_deg / 2


@dataclass(frozen=True)
class SailFigures:
    #: How fast, m/s, in winds, and towards the wind's origin, m/s.
    speed_m_s: float
    ratio: float
    windward_m_s: float
    #: The felt wind, m/s, and its angle off the course; the sail's angle to it, and what the sail does.
    apparent_m_s: float
    apparent_deg: float
    attack_deg: float
    state: State
    #: Lift and drag; ahead and to the side, N.
    lift_n: float
    drag_n: float
    drive_n: float
    side_n: float
    #: δ_A and δ_H: the sail's and the hull's angle, degrees; the hull's None at a standstill.
    sail_deg: float
    hull_deg: float | None
    #: The zigzag to the buoy 300 m to windward: its length in m and its time in s; None if it is not reached.
    way_m: float | None
    time_s: float | None


def figures(b: Boat) -> SailFigures:
    """The page's numbers for this craft, wind, course and sail."""
    v = speed(b)
    at = balance(b, v)
    gain = to_windward(b.course_deg, v)
    reached = gain > CREEP
    held = resistance(b.craft, v, at.side_n) if v > 0 else 0.0
    return SailFigures(
        speed_m_s=v,
        ratio=v / b.wind_m_s,
        windward_m_s=gain,
        apparent_m_s=at.apparent_m_s,
        apparent_deg=at.apparent_deg,
        attack_deg=at.attack_deg,
        state="flutters" if at.attack_deg <= 0 else "pulls" if at.attack_deg <= STALL_DEG else "stalled",
        lift_n=at.lift_n,
        drag_n=at.drag_n,
        drive_n=at.drive_n,
        side_n=at.side_n,
        sail_deg=math.degrees(math.atan2(at.drag_n, at.lift_n)),
        hull_deg=math.degrees(math.atan2(held, at.side_n)) if v > 0 else None,
        way_m=MARK_M / math.cos(math.radians(b.course_deg)) if reached else None,
        time_s=MARK_M / gain if reached else None,
    )
