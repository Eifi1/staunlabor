"""The water bell: a jet of water against a small disc spreads into a thin
sheet that curves down and closes into a glassy bell.

The exhibit is a fountain: water rises through a pipe, leaves its nozzle as a
jet and hits a small flat disc just above it. The disc turns the water
outwards into a thin sheet, which leaves the disc's edge, curves down and
closes on the pipe below: a bell of water, smooth as glass. A finger poked in
leaves a hole that the water carries away, and the bell is whole again at
once. More water makes a bigger bell; too little, and the water only runs
over the disc's edge.

**Why it closes.** The sheet has two surfaces, each pulling with the surface
tension ``σ``. Round the bell, a ring of the sheet is like a stretched rubber
band: the further out it is, the more its tension pulls it back towards the
axis. Along the sheet, the water's momentum flux ``ρ·h·u²`` works against the
same tension ``2σ``. Near the disc the momentum wins, so the sheet flies out;
but the pull round the ring bends it in, more strongly the more the sheet
heads down, and the sheet closes on the axis. Gravity only speeds the water up
and bends it down sooner; without it the bell is a catenary (Boussinesq 1869,
Clanet 2001).

**The model.** The sheet leaves the disc's edge (radius ``R``) at the jet's
speed ``U = Q/(πD²/4)``, ``D`` the nozzle's bore, at the angle ``θ₀`` the hand
sets. Along it the speed follows Bernoulli, ``u² = U² − 2g·z`` (``z`` up from
the disc), the thickness continuity, ``h = Q/(2π·r·u)``. Across it, the
momentum flux against the tension of the two surfaces balances the pull round
the ring and gravity (Taylor 1959; Bush's notes, eq. 13.17):
``(ρ·h·u² − 2σ)·κ = 2σ·cos φ/r + ρ·g·h·sin φ − Δp``, ``κ`` the sheet's
curvature in the plane through the axis, ``φ`` its angle from the vertical.
With ``τ = ρQ/(4πσ)`` this is the turning rate of the tangent ``(c, s)`` (its
angle ``ψ`` from the horizontal) along the sheet:
``dψ/ds = (s − (τg/u)·c)/(τ·u − r)``, where ``τ·u`` is Taylor's radius at the
local speed, the radius at which a flat sheet's own momentum flux falls to
``2σ``. The sheet's path, its speed and the water's time along it are stepped
in the arc length by classical Runge–Kutta: :data:`STEPS_PER_RADIUS` steps per
Taylor radius at the disc, shorter near that radius (:data:`GAP_SHARE`), so
the step resolves the turn. It ends where it meets the pipe below the disc
(the bell closed), the axis or the disc's top above it (an upside-down bell),
the basin (an open bell), or its own Taylor radius (a rim, where it tears into
drops). Where Taylor's radius at the disc's speed lies inside the disc, no
sheet leaves at all.

Without gravity, ``u = U`` throughout and the balance integrates to
``(L − r)·|sin ψ| = (L − R)·sin θ₀``, ``L = τU``: a catenary
``L − r = a·cosh((z − z_e)/a)``, ``a = (L − R)·sin θ₀``, widest at
``r = L − a``. The checks hold the steps to it.

**What it leaves out.** The air inside: a closed bell traps it, and a pressure
difference across the sheet makes the bell fatter or slimmer; the model takes
it as the room's (``Δp = 0``, an open bell). How the exit angle comes about
(Clanet derives it from the disc and the jet; here it is the hand's), the
jet's slowing between the nozzle and the disc, and the water's friction on the
disc; the air's drag on the fast sheet and the waves it raises, which make a
fast sheet flap; the sheet's own thickness near the closing point, where it
is no longer thin; how the closed bell's water runs down the pipe.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Water at 20 °C: its density, kg/m³, and its surface tension, N/m.
WATER_DENSITY = 998.2
WATER_TENSION = 0.0728

#: The pipe's wall round the nozzle's bore: the bell closes on the pipe's
#: outside, this much beyond the bore.
WALL_M = 0.001

#: How far below the disc the basin's water stands.
BASIN_M = 0.4

#: Runge–Kutta steps per Taylor radius at the disc: the bell's size, so every
#: bell is stepped as finely, some 500 to 900 steps from the disc to the pipe.
STEPS_PER_RADIUS = 400

#: A step is at most this share of the way to the local Taylor radius, divided
#: by how fast that way can shrink (``1 + τg/u``): close to it the sheet turns
#: sharply, and a stage of a step must not reach it.
GAP_SHARE = 0.1

#: The sheet has reached its rim when it is this share of the Taylor radius at
#: the disc from the local one.
RIM_SHARE = 1e-6

#: Halvings of a step that place an end, the widest point or the top within
#: it: from the step to below 10⁻¹⁸ of it.
HALVINGS = 60

#: Steps at most, far more than any sheet in the bounds takes; a sheet still
#: crawling along its Taylor radius after them is taken to end in its rim.
MAX_STEPS = 50000


@dataclass(frozen=True)
class Bell:
    #: The water through the nozzle, litres a minute: the hand's tap.
    flow_l_min: float = 5.0
    #: The disc's diameter: the sheet leaves at its edge.
    disc_m: float = 0.03
    #: The angle the sheet leaves the disc's edge at, from the horizontal,
    #: upwards positive, degrees.
    angle_deg: float = 0.0
    #: The nozzle's bore: the jet's diameter, which with the flow sets its speed.
    nozzle_m: float = 0.008
    #: The liquid's surface tension: water's at 20 °C.
    tension_n_m: float = WATER_TENSION
    #: The gravity the bell hangs in: the Earth's, or none in orbit.
    gravity_m_s2: float = G

    def __post_init__(self) -> None:
        if not 0.5 <= self.flow_l_min <= 12:
            raise ValueError("the flow is 0.5 to 12 litres a minute")
        if not 0.003 <= self.nozzle_m <= 0.015:
            raise ValueError("the nozzle's bore is 3 to 15 mm")
        if not 0.01 <= self.disc_m <= 0.08:
            raise ValueError("the disc is 1 to 8 cm across")
        if self.disc_m <= self.nozzle_m + 2 * WALL_M:
            raise ValueError("the disc reaches past the pipe")
        if not -60 <= self.angle_deg <= 45:
            raise ValueError("the sheet leaves at 60° down to 45° up")
        if not 0.02 <= self.tension_n_m <= 0.08:
            raise ValueError("a surface tension of 0.02 to 0.08 N/m")
        if not 0 <= self.gravity_m_s2 <= 10:
            raise ValueError("gravity from none to 10 m/s²")


def flow_m3_s(bell: Bell) -> float:
    """``Q`` in m³/s."""
    return bell.flow_l_min / 60000


def speed_m_s(bell: Bell) -> float:
    """``U = Q/(πD²/4)``: the jet's speed, and the sheet's as it leaves the disc."""
    return flow_m3_s(bell) / (math.pi * bell.nozzle_m**2 / 4)


def _tau_s(bell: Bell) -> float:
    """``τ = ρQ/(4πσ)``: Taylor's radius over the speed."""
    return WATER_DENSITY * flow_m3_s(bell) / (4 * math.pi * bell.tension_n_m)


def taylor_radius_m(bell: Bell) -> float:
    """``R_T = ρ·Q·U/(4πσ)`` (Taylor): where a flat sheet at the disc's speed
    ends, its momentum flux ``ρhU²`` down to the ``2σ`` of its two surfaces."""
    return _tau_s(bell) * speed_m_s(bell)


def pipe_radius_m(bell: Bell) -> float:
    """The pipe's outside, which the bell closes on."""
    return bell.nozzle_m / 2 + WALL_M


def least_flow_l_min(bell: Bell) -> float:
    """The least flow that leaves the disc as a sheet: Taylor's radius at the
    disc's edge, ``ρQ²/(π²σD²) = R``, so ``Q = πD·√(Rσ/ρ)``."""
    radius = bell.disc_m / 2
    return math.pi * bell.nozzle_m * math.sqrt(radius * bell.tension_n_m / WATER_DENSITY) * 60000


def weber(bell: Bell) -> float:
    """``We = ρU²D/σ``: the jet's momentum against its surface tension."""
    u = speed_m_s(bell)
    return WATER_DENSITY * u * u * bell.nozzle_m / bell.tension_n_m


def sheet_speed_m_s(bell: Bell, z_m: float) -> float:
    """Bernoulli: ``u = √(U² − 2g·z)``, ``z`` up from the disc's edge."""
    u = speed_m_s(bell)
    return math.sqrt(u * u - 2 * bell.gravity_m_s2 * z_m)


def thickness_m(bell: Bell, r_m: float, z_m: float) -> float:
    """``h = Q/(2π·r·u)``: the sheet's thickness at ``r_m`` from the axis."""
    return flow_m3_s(bell) / (2 * math.pi * r_m * sheet_speed_m_s(bell, z_m))


def turning_per_m(bell: Bell, r_m: float, z_m: float, c: float, s: float) -> float:
    """``dψ/ds = (s − (τg/u)·c)/(τu − r)``: how fast the sheet's tangent
    ``(c, s)`` turns along it, per metre, anticlockwise positive (with the
    sheet heading out from the axis to the right, positive is up)."""
    u = sheet_speed_m_s(bell, z_m)
    tau = _tau_s(bell)
    return (s - tau * bell.gravity_m_s2 / u * c) / (tau * u - r_m)


#: A point of the sheet: its radius and height, its unit tangent, and the time
#: the water took to get there.
State = tuple[float, float, float, float, float]


def _rates(bell: Bell, tau: float, u0: float, state: State) -> State:
    r, z, c, s, _ = state
    u = math.sqrt(u0 * u0 - 2 * bell.gravity_m_s2 * z)
    k = (s - tau * bell.gravity_m_s2 / u * c) / (tau * u - r)
    return (c, s, -k * s, k * c, 1 / u)


def _ahead(state: State, rates: State, ds_m: float) -> State:
    return (
        state[0] + ds_m * rates[0],
        state[1] + ds_m * rates[1],
        state[2] + ds_m * rates[2],
        state[3] + ds_m * rates[3],
        state[4] + ds_m * rates[4],
    )


def step(bell: Bell, state: State, ds_m: float) -> State:
    """The sheet ``ds_m`` further along: one classical Runge–Kutta step of its
    position, its tangent and the water's time."""
    tau, u0 = _tau_s(bell), speed_m_s(bell)
    k1 = _rates(bell, tau, u0, state)
    k2 = _rates(bell, tau, u0, _ahead(state, k1, ds_m / 2))
    k3 = _rates(bell, tau, u0, _ahead(state, k2, ds_m / 2))
    k4 = _rates(bell, tau, u0, _ahead(state, k3, ds_m))
    mean = (
        (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
        (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6,
        (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6,
        (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) / 6,
        (k1[4] + 2 * k2[4] + 2 * k3[4] + k4[4]) / 6,
    )
    return _ahead(state, mean, ds_m)


def _within(bell: Bell, state: State, ds_m: float, holds: Callable[[State], bool]) -> tuple[float, State]:
    """Where, within a step of ``ds_m`` from ``state``, ``holds`` (true at its
    start, false at its end) stops holding: the step's length halved
    :data:`HALVINGS` times; that length and the state there."""
    lo, hi = 0.0, ds_m
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if holds(step(bell, state, mid)):
            lo = mid
        else:
            hi = mid
    at = (lo + hi) / 2
    return at, step(bell, state, at)


@dataclass(frozen=True)
class Sheet:
    #: The sheet's path from the disc's edge, its radius and its height over the
    #: disc's edge at every step, the end included.
    r_m: tuple[float, ...]
    z_m: tuple[float, ...]
    #: The water's time from the disc's edge to each point, s.
    t_s: tuple[float, ...]
    #: How it ends: ``closed`` on the pipe below the disc, ``above`` on the axis
    #: or the disc's top over it (upside down), ``basin`` in the basin's water,
    #: ``rim`` at its own Taylor radius, ``none`` where no sheet leaves.
    ends: str
    #: Where it ends.
    end_r_m: float
    end_z_m: float
    #: Its widest radius, and that point's height.
    widest_m: float
    widest_z_m: float
    #: Its highest point over the disc's edge: naught when it leaves level or down.
    top_m: float
    #: The time the water takes from the disc's edge to the end, s.
    transit_s: float
    #: Its length along the path.
    length_m: float


def _end(bell: Bell, state: State, after: State, ds_m: float) -> tuple[str, float, State] | None:
    """Whether the sheet ends within the step from ``state`` to ``after``: how,
    the step's length to the end, and the state there; ``None`` where it goes on."""
    radius, pipe = bell.disc_m / 2, pipe_radius_m(bell)
    if state[1] > 0 and after[1] <= 0:
        # Down through the disc's plane: onto the disc's top, or past its edge.
        ds, crossing = _within(bell, state, ds_m, lambda p: p[1] > 0)
        if crossing[0] < radius:
            return "above", ds, crossing
    if after[1] > 0 and after[0] <= 0:
        return "above", *_within(bell, state, ds_m, lambda p: p[0] > 0)
    if after[1] <= 0 and after[0] <= pipe:
        return "closed", *_within(bell, state, ds_m, lambda p: not (p[1] <= 0 and p[0] <= pipe))
    if after[1] <= -BASIN_M:
        return "basin", *_within(bell, state, ds_m, lambda p: p[1] > -BASIN_M)
    return None


def sheet(bell: Bell) -> Sheet:
    """The sheet stepped from the disc's edge to its end (the module's
    docstring); the widest point, the top and the end each placed within
    their step by halving it."""
    radius = bell.disc_m / 2
    tau, u0 = _tau_s(bell), speed_m_s(bell)
    taylor = tau * u0
    if taylor - radius <= RIM_SHARE * taylor:
        return Sheet((radius,), (0.0,), (0.0,), "none", radius, 0.0, radius, 0.0, 0.0, 0.0, 0.0)
    angle = math.radians(bell.angle_deg)
    state: State = (radius, 0.0, math.cos(angle), math.sin(angle), 0.0)
    rs, zs, ts = [radius], [0.0], [0.0]
    widest, widest_z, top, length = radius, 0.0, 0.0, 0.0
    ends = "rim"
    for _ in range(MAX_STEPS):
        r, z, c, s, _ = state
        u = math.sqrt(u0 * u0 - 2 * bell.gravity_m_s2 * z)
        gap = tau * u - r
        if gap <= RIM_SHARE * taylor:
            break
        ds = min(taylor / STEPS_PER_RADIUS, GAP_SHARE * gap / (1 + tau * bell.gravity_m_s2 / u))
        after = step(bell, state, ds)
        if c > 0 and after[2] <= 0:
            _, turn = _within(bell, state, ds, lambda p: p[2] > 0)
            if turn[0] > widest:
                widest, widest_z = turn[0], turn[1]
        if s > 0 and after[3] <= 0:
            top = max(top, _within(bell, state, ds, lambda p: p[3] > 0)[1][1])
        end = _end(bell, state, after, ds)
        if end is not None:
            ends, ds, after = end
        state = after
        length += ds
        rs.append(after[0])
        zs.append(after[1])
        ts.append(after[4])
        top = max(top, after[1])
        if after[0] > widest:
            widest, widest_z = after[0], after[1]
        if end is not None:
            break
    return Sheet(
        r_m=tuple(rs),
        z_m=tuple(zs),
        t_s=tuple(ts),
        ends=ends,
        end_r_m=state[0],
        end_z_m=state[1],
        widest_m=widest,
        widest_z_m=widest_z,
        top_m=top,
        transit_s=state[4],
        length_m=length,
    )


def throw_z_m(bell: Bell, r_m: float) -> float:
    """The water without surface tension, thrown from the disc's edge as a
    stone: ``z = tan θ₀·x − g·x²/(2U²cos²θ₀)``, ``x = r − R``."""
    x = r_m - bell.disc_m / 2
    angle = math.radians(bell.angle_deg)
    u = speed_m_s(bell)
    return math.tan(angle) * x - bell.gravity_m_s2 * x * x / (2 * u * u * math.cos(angle) ** 2)


@dataclass(frozen=True)
class BellFigures:
    #: The jet's speed, and the sheet's as it leaves the disc.
    speed_m_s: float
    #: ``ρU²D/σ``.
    weber: float
    #: Taylor's radius at the disc's speed: a flat sheet's size.
    taylor_m: float
    #: The least flow that leaves the disc as a sheet.
    least_flow_l_min: float
    #: The sheet's thickness at the disc's edge, and where it is widest.
    thickness_m: float
    widest_thickness_m: float
    #: How it ends (:class:`Sheet`).
    ends: str
    #: Its widest diameter.
    width_m: float
    #: How far below the disc it closes on the pipe; ``None`` where it does not.
    depth_m: float | None
    #: How long the water takes from the disc's edge to the end, s.
    transit_s: float
    #: How sharply it turns as it leaves the disc, 1/m: down negative.
    turning_per_m: float


def figures(bell: Bell, made: Sheet | None = None) -> BellFigures:
    """The page's figures, from ``made`` (the bell's sheet, stepped here if not given)."""
    path = made if made is not None else sheet(bell)
    radius = bell.disc_m / 2
    angle = math.radians(bell.angle_deg)
    flows = path.ends != "none"
    return BellFigures(
        speed_m_s=speed_m_s(bell),
        weber=weber(bell),
        taylor_m=taylor_radius_m(bell),
        least_flow_l_min=least_flow_l_min(bell),
        thickness_m=thickness_m(bell, radius, 0.0),
        widest_thickness_m=thickness_m(bell, path.widest_m, path.widest_z_m),
        ends=path.ends,
        width_m=2 * path.widest_m,
        depth_m=-path.end_z_m if path.ends == "closed" else None,
        transit_s=path.transit_s,
        turning_per_m=turning_per_m(bell, radius, 0.0, math.cos(angle), math.sin(angle)) if flows else 0.0,
    )
