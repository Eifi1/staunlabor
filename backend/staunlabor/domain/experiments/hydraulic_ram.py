"""The pump without a motor: the hydraulic ram. Water falls from a source down
a drive pipe and out of a valve at its foot; once it runs fast enough the
valve slams, and the water hammer pushes part of it through a second valve up
a pipe far higher than it fell from. Then the first valve opens again, over
and over, with no motor.

**The model is Verspuy and Tijsseling's** ("Hydraulic ram analysis", *J.
Hydraulic Research* 31, 267–278, 1993), a ram as two valves that open and shut
at once at the foot of an elastic drive pipe, compared there with Tacke's
measurements at Delft. Heads are measured from the waste valve: the source's
surface stands ``H_s`` above it, the tank's ``H_d``.

**The waste valve open** (their position 1, the head at the valve naught): the
column of water in the drive pipe speeds up under the supply head. The
pressure waves of this phase are weak, and the phase "can be well described by
rigid column theory" (their §5): their momentum equation (eq. 2) with one
speed along the whole pipe gives ``L·dV/dt = g·H_s − f·L·V·|V|/(2·D)``, which
the engine solves in closed form (derived): from a back flow ``V < 0`` along a
tangent, ``V = V_∞·tan(…)``, then ``V = V_∞·tanh(…)`` towards the speed at
which friction would take the whole head, ``V_∞ = √(2·g·H_s·D/(f·L))``. The
valve shuts when the water reaches ``V_c`` (their critical velocity, set by
the valve's weight and stroke); a valve set at or above ``V_∞`` never shuts,
and the water only runs.

**The hammer.** The valve shut, the water at the valve stops, and its pressure
head jumps by Joukowsky's ``c·V_c/g`` (Wikipedia, "Hydraulic shock": "ΔP = ρ
a₀ Δv"; Verspuy and Tijsseling: "according to Joukowsky the pressure head rise
equals (c/g)V_c = 165 m"), ``c`` the speed of the pressure wave in water in an
elastic pipe, ``c = 1/√(ρ/K + D·ρ/(e·E))`` (their eq. 3). A rise above the
tank's head opens the delivery valve; one below it never does: the highest
tank a ram reaches is ``H_s + c·V_c/g`` (the ceiling).

**The delivery valve open** (their position 2, the head at the valve ``H_d``):
"severe pressure waves retard the fluid column, by decreasing the fluid
velocity by an amount ΔV₂ every time that they reflect at a boundary",
``ΔV₂ = (g/c)·(H_d − H_s)`` (their eq. 7b, friction disregarded): at the valve
the water runs at ``V_c − ΔV₂`` for the first ``2L/c``, ``V_c − 3·ΔV₂`` for the
next, and so on, each step pushing water into the air vessel, until a step
would turn it back. Then the delivery valve shuts, the whole column standing
at ``u = V_c − 2k·ΔV₂`` after ``k`` steps (derived from the waves' bookkeeping,
the method of characteristics without friction). With ``u ≤ 0`` the water
flows back and the waste valve opens at once (their usual case); with
``u > 0`` "there is no back flow to open the waste valve", both valves stay
shut for ``2L/c`` while the head at the valve stands at ``H_s + c·u/g``, and
the wave comes back turning the column round to ``−u`` (their special case,
"remains in this position for 2L/c seconds"). Either way the next rise starts
from ``−|u|``, so every beat after the first is the same; the first starts
from rest. The water lifted in a beat is ``A·(2L/c)·(k·V_c − k²·ΔV₂)``; over
many small steps it is the rigid column's ``A·L·V_c²/(2·g·(H_d − H_s))``, the
rule Montgolfier gave in 1803 for the time the delivery valve stays open
(*Journal des Mines* 13, 42–51: the length of the columns times the speed,
over 30 times the height).

**The page's ram is Tacke's test rig** as Verspuy and Tijsseling simulated it:
a fall of 3 m, a lift of 35 m, 11.9 m of steel drive pipe 38 mm wide with a
3.5 mm wall (E = 210 GPa), water with ``K = 2.02 GPa`` (their value for the
measured wave speed, 1352 m/s), the friction factor ``f = 0.04`` (their fit,
"a parameter accounting for all dissipative mechanisms"), the valve shutting
at 1.2 m/s. The beat's figures: how long it rises, lifts and stands shut, the
water lifted and spilt, the share lifted, the litres a day and the efficiency
as Rankine's, ``q·(H_d − H_s)/(Q·H_s)``, the energy of the water lifted over
that of the water spilt (de Jong, *Hydraulic rams, a consumers guide*, Delft).

**What it leaves out.** The valves' own mass, travel and losses: both open and
shut at once, and the waste valve throws away no head of its own (``f`` stands
for all of it); the friction while the waves bring the column to rest (Verspuy
and Tijsseling's Fig. 12: it changes the rise, not the lifting); the waves of
the rise phase (the rigid column takes their mean); the air vessel's give and
the tank's pipe (the head at the valve is the tank's while it lifts); the
air sucked in by the snifter; the hammer's spike before the delivery valve
opens. So its efficiency lies above real rams' ("typical … 60%, but up to 80%
is possible", Wikipedia, "Hydraulic ram").
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: ρ: water's density, kg/m³; K: its bulk modulus, Pa, as Verspuy and Tijsseling
#: took it to match the wave speed measured in Tacke's rig (1352 m/s).
WATER_KG_M3 = 1000.0
BULK_PA = 2.02e9
#: E: the steel drive pipe's Young's modulus, Pa; e: its wall, m (both theirs).
STEEL_PA = 2.10e11
WALL_M = 0.0035
#: f: Darcy–Weisbach's friction factor, standing for every loss of the drive (their fit).
FRICTION = 0.04

#: The engine's bounds: the fall from the source to the waste valve, m; the lift
#: from the valve to the tank, m; the drive pipe's length and inner diameter, m;
#: the speed at which the waste valve shuts, m/s.
SUPPLY_M = (0.2, 10.0)
DELIVERY_M = (1.0, 500.0)
LENGTH_M = (1.0, 100.0)
DIAMETER_M = (0.01, 0.2)
CLOSING_M_S = (0.1, 4.0)
#: The tank stands at least this much above the source's surface, m: a ram
#: lifts, and the waves' steps stay a few hundred at most.
RISE_ABOVE_M = 0.5

#: What the ram is doing: the waste valve open, the water speeding up; the
#: delivery valve open, the water lifted; both shut; the waste valve never shuts.
OPEN, LIFT, SHUT, RUN = "open", "lift", "shut", "run"


@dataclass(frozen=True)
class Ram:
    """The ram as the page starts it: Tacke's rig at Delft."""

    #: H_s: the source's surface above the waste valve.
    supply_m: float = 3.0
    #: H_d: the tank's surface above the waste valve.
    delivery_m: float = 35.0
    #: L: the drive pipe from the source to the waste valve.
    length_m: float = 11.9
    #: D: its inner diameter.
    diameter_m: float = 0.038
    #: V_c: the speed of the water at which the waste valve shuts.
    closing_m_s: float = 1.2

    def __post_init__(self) -> None:
        _within(self.supply_m, SUPPLY_M, "the source stands 0.2 to 10 m above the waste valve")
        _within(self.delivery_m, DELIVERY_M, "the tank stands 1 to 500 m above the waste valve")
        if not self.delivery_m >= self.supply_m + RISE_ABOVE_M:
            raise ValueError("the tank stands at least half a metre above the source")
        _within(self.length_m, LENGTH_M, "the drive pipe is 1 to 100 m long")
        _within(self.diameter_m, DIAMETER_M, "the drive pipe is 1 to 20 cm wide")
        _within(self.closing_m_s, CLOSING_M_S, "the waste valve shuts at 0.1 to 4 m/s")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def area_m2(ram: Ram) -> float:
    """``A = π·D²/4``: the drive pipe's bore."""
    return math.pi * ram.diameter_m**2 / 4


def wave_m_s(ram: Ram) -> float:
    """``c = 1/√(ρ/K + D·ρ/(e·E))``: the pressure wave's speed in the water of
    the elastic steel pipe (Verspuy and Tijsseling's eq. 3)."""
    return 1 / math.sqrt(WATER_KG_M3 / BULK_PA + ram.diameter_m * WATER_KG_M3 / (WALL_M * STEEL_PA))


def round_trip_s(ram: Ram) -> float:
    """``2L/c``: a wave up the drive pipe and back."""
    return 2 * ram.length_m / wave_m_s(ram)


def hammer_m(ram: Ram) -> float:
    """``c·V_c/g``: Joukowsky's rise of the head at the valve as it shuts."""
    return wave_m_s(ram) * ram.closing_m_s / G


def ceiling_m(ram: Ram) -> float:
    """``H_s + c·V_c/g``: the highest tank whose valve the hammer opens."""
    return ram.supply_m + hammer_m(ram)


def step_m_s(ram: Ram) -> float:
    """``ΔV₂ = (g/c)·(H_d − H_s)``: what each wave takes off the water's speed
    while the delivery valve is open (Verspuy and Tijsseling's eq. 7b)."""
    return G * (ram.delivery_m - ram.supply_m) / wave_m_s(ram)


def top_m_s(ram: Ram) -> float:
    """``V_∞ = √(2·g·H_s·D/(f·L))``: where friction takes the whole fall."""
    return math.sqrt(2 * G * ram.supply_m * ram.diameter_m / (FRICTION * ram.length_m))


def beats(ram: Ram) -> bool:
    """Whether the waste valve shuts at all: the water reaches ``V_c`` below ``V_∞``."""
    return ram.closing_m_s / top_m_s(ram) < 1


def surges(ram: Ram) -> int:
    """``k``: the waves that push water into the air vessel, each for ``2L/c``,
    while the water at the valve still runs forwards."""
    dv, k = step_m_s(ram), 0
    while ram.closing_m_s - (2 * k + 1) * dv > 0:
        k += 1
    return k


def rest_m_s(ram: Ram) -> float:
    """``u = V_c − 2k·ΔV₂``: the whole column's speed as the delivery valve shuts."""
    return ram.closing_m_s - 2 * surges(ram) * step_m_s(ram)


def _ln_cosh(y: float) -> float:
    """``ln cosh y`` without overflow."""
    a = abs(y)
    return a + math.log1p(math.exp(-2 * a)) - math.log(2)


@dataclass(frozen=True)
class Rise:
    """The column some seconds after the waste valve opened: its speed, m/s,
    and how far it moved, m (the water through the valve over the bore)."""

    speed_m_s: float
    moved_m: float


def _check_start(ram: Ram, start_m_s: float) -> None:
    if not (math.isfinite(start_m_s) and -ram.closing_m_s <= start_m_s <= 0):
        raise ValueError("the column starts from rest or a back flow no faster than the valve's speed")


def rise(ram: Ram, start_m_s: float, t_s: float) -> Rise:
    """``L·dV/dt = g·H_s − f·L·V·|V|/(2·D)`` from ``start_m_s`` (naught or a
    back flow) solved: along ``V_∞·tan`` while the water flows back, friction
    helping it round, then ``V_∞·tanh`` towards ``V_∞``. Whether the valve
    shuts on the way is the caller's matter."""
    _check_start(ram, start_m_s)
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a moment is naught or more seconds on")
    top = top_m_s(ram)
    scale = top * ram.length_m / (G * ram.supply_m)
    phi = math.atan(start_m_s / top)
    back_s = -scale * phi
    if t_s <= back_s:
        angle = phi + t_s / scale
        return Rise(top * math.tan(angle), top * scale * (math.log(math.cos(phi)) - math.log(math.cos(angle))))
    back_m = top * scale * math.log(math.cos(phi))
    y = (t_s - back_s) / scale
    return Rise(top * math.tanh(y), back_m + top * scale * _ln_cosh(y))


def rise_s(ram: Ram, start_m_s: float) -> float:
    """The seconds from ``start_m_s`` to ``V_c``, where the waste valve shuts."""
    if not beats(ram):
        raise ValueError("the waste valve never shuts: it is set at or above the water's top speed")
    _check_start(ram, start_m_s)
    top = top_m_s(ram)
    scale = top * ram.length_m / (G * ram.supply_m)
    return -scale * math.atan(start_m_s / top) + scale * math.atanh(ram.closing_m_s / top)


@dataclass(frozen=True)
class Beat:
    """One beat, the valve open to open again: how long the water rises, is
    lifted and stands shut, s; what it lifts and spills, m³; from what speed
    the next one starts, m/s."""

    rise_s: float
    lift_s: float
    shut_s: float
    lifted_m3: float
    wasted_m3: float
    next_m_s: float


def beat(ram: Ram, start_m_s: float) -> Beat:
    """The beat that starts from ``start_m_s``: rising to ``V_c``, then the
    waves' ``k`` steps, then ``2L/c`` shut if the column still ran forwards."""
    up = rise_s(ram, start_m_s)
    trip, dv, k = round_trip_s(ram), step_m_s(ram), surges(ram)
    u = rest_m_s(ram)
    lifted = area_m2(ram) * trip * (k * ram.closing_m_s - k * k * dv)
    return Beat(
        rise_s=up,
        lift_s=k * trip,
        shut_s=trip if u > 0 else 0.0,
        lifted_m3=lifted,
        wasted_m3=area_m2(ram) * rise(ram, start_m_s, up).moved_m,
        next_m_s=-abs(u),
    )


@dataclass(frozen=True)
class Moment:
    """The ram at a moment: what it does (:data:`OPEN`, :data:`LIFT`,
    :data:`SHUT`, :data:`RUN`), the water's speed at the valves, m/s, the head
    at them, m, the beats so far, and the water lifted and spilt since the
    start, m³."""

    phase: str
    speed_m_s: float
    head_m: float
    beats: int
    lifted_m3: float
    wasted_m3: float


def _within_beat(ram: Ram, one: Beat, start_m_s: float, s: float) -> Moment:
    """The ram ``s`` seconds into ``one``, which started from ``start_m_s``;
    its volumes those of the beat so far, its beats naught."""
    if s < one.rise_s:
        now = rise(ram, start_m_s, s)
        return Moment(OPEN, now.speed_m_s, 0.0, 0, 0.0, area_m2(ram) * now.moved_m)
    trip, dv = round_trip_s(ram), step_m_s(ram)
    into = s - one.rise_s
    if into < one.lift_s:
        # floor of the quotient, as the browser takes it (a float `//` can differ by one).
        j = min(math.floor(into / trip), surges(ram) - 1)
        speed = ram.closing_m_s - (2 * j + 1) * dv
        done = trip * (j * ram.closing_m_s - j * j * dv) + (into - j * trip) * speed
        return Moment(LIFT, speed, ram.delivery_m, 0, area_m2(ram) * done, one.wasted_m3)
    head = ram.supply_m + wave_m_s(ram) * rest_m_s(ram) / G
    return Moment(SHUT, 0.0, head, 0, one.lifted_m3, one.wasted_m3)


def moment(ram: Ram, t_s: float) -> Moment:
    """The ram ``t_s`` seconds after its start from rest, the waste valve
    opened by hand: the first beat from rest, every later one from ``−|u|``."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a moment is naught or more seconds on")
    if not beats(ram):
        now = rise(ram, 0.0, t_s)
        return Moment(RUN, now.speed_m_s, 0.0, 0, 0.0, area_m2(ram) * now.moved_m)
    first = beat(ram, 0.0)
    first_s = first.rise_s + first.lift_s + first.shut_s
    if t_s < first_s:
        now = _within_beat(ram, first, 0.0, t_s)
        return Moment(now.phase, now.speed_m_s, now.head_m, int(t_s >= first.rise_s), now.lifted_m3, now.wasted_m3)
    later = beat(ram, first.next_m_s)
    period = later.rise_s + later.lift_s + later.shut_s
    done = math.floor((t_s - first_s) / period)
    now = _within_beat(ram, later, first.next_m_s, t_s - first_s - done * period)
    return Moment(
        phase=now.phase,
        speed_m_s=now.speed_m_s,
        head_m=now.head_m,
        beats=1 + done + int(now.phase != OPEN),
        lifted_m3=first.lifted_m3 + done * later.lifted_m3 + now.lifted_m3,
        wasted_m3=first.wasted_m3 + done * later.wasted_m3 + now.wasted_m3,
    )


@dataclass(frozen=True)
class RamFigures:
    #: c, 2L/c, Joukowsky's rise, the highest tank, the water's top speed.
    wave_m_s: float
    round_trip_s: float
    hammer_m: float
    ceiling_m: float
    top_m_s: float
    #: Whether the waste valve shuts; the waves that lift, the column's speed
    #: as the delivery valve shuts, and whether both valves then stand shut.
    beats: bool
    surges: int
    rest_m_s: float
    shut: bool
    #: The steady beat (none where the valve never shuts): rising, lifting,
    #: shut and in all, s; beats a minute; the first beat's rise from rest, s.
    rise_s: float | None
    lift_s: float
    shut_s: float
    period_s: float | None
    per_minute: float | None
    first_rise_s: float | None
    #: A beat's water lifted and spilt, L; lifted a day, L; drawn from the
    #: source, L/min; the share of it lifted; Rankine's efficiency.
    lifted_l: float
    wasted_l: float | None
    lifted_l_day: float
    drawn_l_min: float
    share: float
    efficiency: float


def figures(ram: Ram) -> RamFigures:
    """The page's numbers for ``ram``, its steady beat; where the waste valve
    never shuts, the water only runs at its top speed, all of it spilt."""
    common = (wave_m_s(ram), round_trip_s(ram), hammer_m(ram), ceiling_m(ram), top_m_s(ram))
    k, u = surges(ram), rest_m_s(ram)
    if not beats(ram):
        return RamFigures(
            *common,
            beats=False,
            surges=k,
            rest_m_s=u,
            shut=u > 0,
            rise_s=None,
            lift_s=0.0,
            shut_s=0.0,
            period_s=None,
            per_minute=None,
            first_rise_s=None,
            lifted_l=0.0,
            wasted_l=None,
            lifted_l_day=0.0,
            drawn_l_min=area_m2(ram) * top_m_s(ram) * 60_000,
            share=0.0,
            efficiency=0.0,
        )
    steady = beat(ram, beat(ram, 0.0).next_m_s)
    period = steady.rise_s + steady.lift_s + steady.shut_s
    lifted, wasted = steady.lifted_m3, steady.wasted_m3
    useful = lifted * (ram.delivery_m - ram.supply_m)
    return RamFigures(
        *common,
        beats=True,
        surges=k,
        rest_m_s=u,
        shut=u > 0,
        rise_s=steady.rise_s,
        lift_s=steady.lift_s,
        shut_s=steady.shut_s,
        period_s=period,
        per_minute=60 / period,
        first_rise_s=rise_s(ram, 0.0),
        lifted_l=lifted * 1000,
        wasted_l=wasted * 1000,
        lifted_l_day=lifted * 1000 * 86_400 / period,
        drawn_l_min=(lifted + wasted) * 60_000 / period,
        share=lifted / (lifted + wasted),
        efficiency=useful / (wasted * ram.supply_m) if lifted > 0 and wasted > 0 else 0.0,
    )
