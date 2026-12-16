"""The tea leaves in the cup (the page ``teacup``): stir tea and stop, and the
leaves on the bottom gather in the middle, not at the rim, where the turning
water would seem to fling them; spin the cup instead, and they go out.

The exhibit is a glass cylinder of water with light flakes on its floor. Set
the water turning and leave the cylinder still (stirred tea), and the flakes
gather in the middle of the floor. Turn the cylinder from rest instead, and
they go out to the wall. Einstein used the cup to explain why rivers meander
(*Die Naturwissenschaften* 14, 1926): "Versetzt man die Flüssigkeit mit einem
Löffel in Rotation, so sammeln sich die Teeblättchen alsbald in der Mitte des
Bodens der Tasse."

**Why.** Turning water needs a push towards the middle to stay on its
circles: the pressure rises outwards, by ``∂p/∂r = ρ·ω²·r``. Near the floor
friction slows the water, its turn needs less push, but the pressure from
above is the same: it drives the water inwards along the floor, up in the
middle and out again higher up (the secondary flow; the boundary layer of a
turning fluid over a floor at rest is Bödewadt's). The flakes, heavier than
water, lie in that layer and go where it goes. Spun up, the floor turns faster
than the water above it, the layer is flung outwards, and the flakes with it.

**The layer** (:func:`spiral`, :func:`layer_flow`). The linear, or Ekman,
approximation (Greenspan's, as Davidson & Pothérat, *Eur. J. Mech. B/Fluids*
21, 2002, give it in their eq. 19): over a floor that turns at ``Ω_c``, under
water that turns at ``ω``, the water ``z`` above the floor moves, relative to
the floor, at ``Δ·r·(1 − e^(−ζ)·cos ζ)`` along its circle and
``−Δ·r·e^(−ζ)·sin ζ`` outwards, ``Δ = ω − Ω_c`` and ``ζ = z/δ``, the
thickness ``δ = √(ν/Ω)`` (:func:`layer_m`, Ekman's scale) taken at the rate
that turns the frame: the cup's while it turns, the water's while the cup is
still (Davidson & Pothérat's ``δ_Ω``, with ``ΔΩ`` set equal to ``Ω``). At the
floor it runs 45° inwards of the water's turn, at ``ζ = π`` parallel to it again.
Its upflow into the water above is ``w = Δ·δ`` (:func:`upflow_m_s`); Bödewadt's
exact layer sends about a third more (``H∞ = 1.349``), which this model leaves
out and the page says so.

**The water's turn** (:func:`water_rate`), what the layer's upflow does to it,
in closed form. The cup at rest, the stirred water slows as ``ω = ω₀/(1 +
t/(2τ))²``, ``τ = H/√(ν·ω₀)`` (Davidson & Pothérat, eq. 86, the free surface a
plane of symmetry): the layer thickens as the water slows, so the spin-down
slows too. The cup turning at ``Ω_c``, the water follows as ``ω = Ω_c + (ω₀ −
Ω_c)·e^(−t/τ)``, ``τ = H/√(ν·Ω_c)`` (Greenspan & Howard, *J. Fluid Mech.* 17,
1963, their ``(L²/νΩ)^½`` with the depth for ``L``, the half of their
container between two disks). :func:`spin_time_s` is ``τ``.

**The flakes** (:func:`flake_velocity`, :func:`advance`), a stated model: a
flake lies on the floor with its middle :data:`FLAKE_LIFT_M` above it and goes
with the water there, slower by :data:`SLIP_M_S`, what its friction on the
floor takes off; where that water is slower still, it lies still. Stepped
with classical Runge–Kutta in steps of at most :data:`FRAME_S`; a flake that
reaches the wall stays at it. They are scattered evenly from a generator of
this module's own, Mulberry32 (galton's, written again here so a change there
unchecks nothing here).

**What it leaves out.** The wall's own layer, where the water goes down and
which brakes the water too in a narrow cup; the turbulence of a real stir; the
free surface's waves and its dip in the middle, taken as flat (as Davidson &
Pothérat take it, a plane of symmetry); the Bödewadt layer's exact profile, thicker and pumping more than the
linear one; how a spun-up cup's water really catches up, from the wall inwards
(Wedemeyer 1964), where the linear law has it catch up everywhere at once; the
flakes' own weight beyond friction, their inertia, and how they lie on top of
one another in the heap.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water at 20 °C: 1.0016 mPa·s (Wikipedia, "Viscosity", after the CRC
#: Handbook) and 998.2 kg/m³ (Wikipedia, "Properties of water").
WATER_PA_S = 1.0016e-3
WATER_KG_M3 = 998.2
#: Its kinematic viscosity ``ν``, m²/s.
WATER_M2_S = WATER_PA_S / WATER_KG_M3

#: The cylinder's inner radius, m: a glass cylinder 20 cm across (assumed).
CUP_RADIUS_M = 0.1
#: The speed set and the water's depth, as far as the page's sliders go:
#: turns a minute and m.
SLOWEST_RPM = 10.0
FASTEST_RPM = 90.0
SHALLOWEST_M = 0.02
DEEPEST_M = 0.2

#: A flake's middle above the floor, m: flakes 0.2 mm thick (assumed).
FLAKE_LIFT_M = 1e-4
#: What a flake's friction on the floor takes off the water's speed, m/s (assumed).
SLIP_M_S = 0.002
#: Half a flake's width, m: how close its middle comes to the wall.
FLAKE_HALF_M = 0.003
#: The flakes: how many, out to what share of the radius they are scattered at
#: first, and the generator's seed (the year of Einstein's paper).
FLAKES = 48
MOST_FLAKES = 200
SCATTER = 0.9
SEED = 1926
#: The longest step a flake takes, s: the page's frame.
FRAME_S = 1 / 60

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Cup:
    """The exhibit as the reader sets it: how fast a stir or the cup turns, and
    how deep the water stands."""

    speed_rpm: float = 30.0
    depth_m: float = 0.1

    def __post_init__(self) -> None:
        if not SLOWEST_RPM <= self.speed_rpm <= FASTEST_RPM:
            raise ValueError(f"the speed lies between {SLOWEST_RPM:g} and {FASTEST_RPM:g} turns a minute")
        if not SHALLOWEST_M <= self.depth_m <= DEEPEST_M:
            raise ValueError("the water stands between 2 and 20 cm deep")


def rate_rad_s(speed_rpm: float) -> float:
    """Turns a minute as an angular speed, rad/s."""
    return speed_rpm * 2 * math.pi / 60


@dataclass(frozen=True)
class Spin:
    """From a press on: how fast the cup turns (naught while it is held still)
    and how fast the water turned at the press, rad/s."""

    cup_rad_s: float
    water_rad_s: float

    def __post_init__(self) -> None:
        most = rate_rad_s(FASTEST_RPM)
        if not (0 <= self.cup_rad_s <= most and 0 <= self.water_rad_s <= most):
            raise ValueError("the cup and the water turn between naught and the fastest the page sets")


def stir(cup: Cup) -> Spin:
    """The water set turning at the speed set, the cup held still: stirred tea."""
    return Spin(0.0, rate_rad_s(cup.speed_rpm))


def turn(cup: Cup, water_rad_s: float) -> Spin:
    """The cup turned at the speed set, the water as it turns now."""
    return Spin(rate_rad_s(cup.speed_rpm), water_rad_s)


def brake(water_rad_s: float) -> Spin:
    """The cup stopped, the water as it turns now."""
    return Spin(0.0, water_rad_s)


def layer_m(rate: float) -> float:
    """The layer's thickness ``δ = √(ν/Ω)``, m: Ekman's scale at the rate ``Ω``."""
    return math.sqrt(WATER_M2_S / rate)


def spin_time_s(depth_m: float, rate: float) -> float:
    """The spin-down time ``τ = H/√(ν·Ω)``, s."""
    return depth_m / math.sqrt(WATER_M2_S * rate)


def water_rate(cup: Cup, spin: Spin, t: float) -> float:
    """How fast the water turns ``t`` seconds after the press, rad/s: slowing
    as ``ω₀/(1 + t/(2τ))²`` over a still floor, following a turning cup as
    ``Ω_c + (ω₀ − Ω_c)·e^(−t/τ)``."""
    if t < 0:
        raise ValueError("the water turns from the press on")
    if spin.cup_rad_s == 0:
        if spin.water_rad_s == 0:
            return 0.0
        q = 1 + t / (2 * spin_time_s(cup.depth_m, spin.water_rad_s))
        return spin.water_rad_s / (q * q)
    lag = spin.water_rad_s - spin.cup_rad_s
    return spin.cup_rad_s + lag * math.exp(-t / spin_time_s(cup.depth_m, spin.cup_rad_s))


def water_turned_rad(cup: Cup, spin: Spin, t: float) -> float:
    """How far the water has turned ``t`` seconds after the press, rad: the
    integral of :func:`water_rate`."""
    if spin.cup_rad_s == 0:
        if spin.water_rad_s == 0:
            return 0.0
        tau = spin_time_s(cup.depth_m, spin.water_rad_s)
        return spin.water_rad_s * t / (1 + t / (2 * tau))
    tau = spin_time_s(cup.depth_m, spin.cup_rad_s)
    lag = spin.water_rad_s - spin.cup_rad_s
    return spin.cup_rad_s * t + lag * tau * (1 - math.exp(-t / tau))


def frame_rate(spin: Spin, water: float) -> float:
    """The rate that sets the layer's thickness: the cup's while it turns, the
    water's while the cup is still, rad/s."""
    return spin.cup_rad_s if spin.cup_rad_s > 0 else water


def spiral(zeta: float) -> tuple[float, float]:
    """The layer's flow ``ζ = z/δ`` above the floor, relative to the floor and
    as shares of the water's speed over it above the layer: outwards,
    ``−e^(−ζ)·sin ζ``, and along its turn, ``1 − e^(−ζ)·cos ζ``."""
    e = math.exp(-zeta)
    return -e * math.sin(zeta), 1 - e * math.cos(zeta)


def layer_flow(lag: float, rate: float, r: float, z: float) -> tuple[float, float]:
    """The water ``z`` above the floor and ``r`` from the axis, relative to the
    floor, m/s: outwards and along the turn, for the water turning ``lag``
    faster than the floor and the layer set by ``rate``."""
    if rate == 0:
        return 0.0, 0.0
    out, along = spiral(z / layer_m(rate))
    v = lag * r
    return v * out, v * along


def upflow_m_s(lag: float, rate: float) -> float:
    """What the layer sends up into the water above it, ``w = Δ·δ``, m/s:
    downwards, into the layer, where the floor turns faster than the water."""
    return 0.0 if rate == 0 else lag * layer_m(rate)


def core_flow(depth_m: float, lag: float, rate: float, r: float, z: float) -> tuple[float, float]:
    """The secondary flow in the water above the layer, outwards and upwards,
    m/s: the layer's upflow, falling to naught at the surface, and the
    outflow that carries it, ``u = w·r/(2H)``, from continuity."""
    w = upflow_m_s(lag, rate)
    return w * r / (2 * depth_m), w * (1 - z / depth_m)


def flake_velocity(lag: float, rate: float, r: float) -> tuple[float, float]:
    """How a flake ``r`` from the axis moves over the floor, m/s, outwards and
    along: with the water at its middle, slower by the friction's
    :data:`SLIP_M_S`, or not at all where that water is slower still."""
    out, along = layer_flow(lag, rate, r, FLAKE_LIFT_M)
    speed = math.sqrt(out * out + along * along)
    if speed <= SLIP_M_S:
        return 0.0, 0.0
    keep = 1 - SLIP_M_S / speed
    return out * keep, along * keep


@dataclass(frozen=True)
class Tea:
    """The flakes and how far things have turned."""

    #: Each flake's distance from the axis, m.
    r_m: tuple[float, ...]
    #: Each flake's angle round the axis, rad, counted on past a turn.
    theta: tuple[float, ...]
    #: Since the last press, s.
    t_s: float
    #: How far the cup and the water have turned since the flakes were scattered, rad.
    cup_rad: float
    water_rad: float


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """``count`` draws in ``[0, 1)`` from Mulberry32 started at ``seed``: 32-bit
    integer steps, so a browser's ``Math.imul`` and ``>>>`` give the same
    numbers bit for bit."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    if not 0 <= count <= 2 * MOST_FLAKES:
        raise ValueError("too many draws for the flakes")
    state = seed
    out = []
    for _ in range(count):
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        out.append(((t ^ (t >> 14)) & _MASK) / 4294967296)
    return tuple(out)


def scatter(seed: int = SEED, count: int = FLAKES) -> Tea:
    """The flakes scattered evenly over the floor out to :data:`SCATTER` of the
    radius, the cup and the water at rest: ``r = R·√u``, an even share of the
    floor's area for an even draw."""
    if not 1 <= count <= MOST_FLAKES:
        raise ValueError(f"the floor holds 1 to {MOST_FLAKES} flakes")
    u = uniforms(seed, 2 * count)
    reach = SCATTER * CUP_RADIUS_M
    r = tuple(reach * math.sqrt(u[2 * k]) for k in range(count))
    theta = tuple(2 * math.pi * u[2 * k + 1] for k in range(count))
    return Tea(r, theta, 0.0, 0.0, 0.0)


def _flake_rates(cup: Cup, spin: Spin, t: float, r: float) -> tuple[float, float]:
    """A flake's ``dr/dt`` and ``dθ/dt`` ``t`` seconds after the press, the
    cup's own turn added to its slide over the floor."""
    water = water_rate(cup, spin, t)
    out, along = flake_velocity(water - spin.cup_rad_s, frame_rate(spin, water), r)
    return out, spin.cup_rad_s + (along / r if r > 0 else 0.0)


def _flake_step(cup: Cup, spin: Spin, t: float, r: float, theta: float, h: float) -> tuple[float, float]:
    """One classical Runge–Kutta step of a flake; one that reaches the wall stays at it."""
    k1 = _flake_rates(cup, spin, t, r)
    k2 = _flake_rates(cup, spin, t + h / 2, r + h / 2 * k1[0])
    k3 = _flake_rates(cup, spin, t + h / 2, r + h / 2 * k2[0])
    k4 = _flake_rates(cup, spin, t + h, r + h * k3[0])
    r_next = r + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
    theta_next = theta + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
    return min(max(r_next, 0.0), CUP_RADIUS_M - FLAKE_HALF_M), theta_next


def advance(cup: Cup, spin: Spin, tea: Tea, dt: float) -> Tea:
    """The flakes ``dt`` seconds on, in equal steps of at most :data:`FRAME_S`."""
    if dt < 0:
        raise ValueError("time runs forwards")
    n = max(1, math.ceil(dt / FRAME_S))
    h = dt / n
    r, theta = list(tea.r_m), list(tea.theta)
    t = tea.t_s
    for _ in range(n):
        for k in range(len(r)):
            r[k], theta[k] = _flake_step(cup, spin, t, r[k], theta[k], h)
        t += h
    return Tea(
        r_m=tuple(r),
        theta=tuple(theta),
        t_s=t,
        cup_rad=tea.cup_rad + spin.cup_rad_s * (t - tea.t_s),
        water_rad=tea.water_rad + water_turned_rad(cup, spin, t) - water_turned_rad(cup, spin, tea.t_s),
    )


#: The page's buttons: stir, turn the cup, stop it.
PRESSES = ("stir", "turn", "brake")


def press(cup: Cup, button: str, spin: Spin, tea: Tea) -> tuple[Spin, Tea]:
    """A button pressed ``tea.t_s`` seconds after the last: the new spin, from
    the water as it turns now, and the clock since the press back to naught.
    The page presses again with the cup's own button when the reader changes
    the cup, so the water goes on from where it is."""
    water = water_rate(cup, spin, tea.t_s)
    if button == "stir":
        after = stir(cup)
    elif button == "turn":
        after = turn(cup, water)
    elif button == "brake":
        after = brake(water)
    else:
        raise ValueError(f"the buttons are {', '.join(PRESSES)}")
    return after, Tea(tea.r_m, tea.theta, 0.0, tea.cup_rad, tea.water_rad)


#: The layer's inflow at its fastest, as a share of the water's speed over the
#: floor: ``e^(−π/4)·sin(π/4)``, a ``π/4`` of the layer up.
PEAK_INFLOW = math.exp(-math.pi / 4) * math.sin(math.pi / 4)


@dataclass(frozen=True)
class TeaFigures:
    """What the page states ``t`` seconds after a press."""

    water_rpm: float
    cup_rpm: float
    #: The layer's thickness now, m (naught while nothing turns).
    layer_m: float
    #: The spin-down time at the speed set, s.
    spin_s: float
    #: What the layer sends up into the water, m/s (downwards below naught).
    upflow_m_s: float
    #: The layer's flow at the rim, where it is fastest: inwards above naught, m/s.
    inflow_m_s: float


def figures(cup: Cup, spin: Spin, t: float) -> TeaFigures:
    water = water_rate(cup, spin, t)
    rate = frame_rate(spin, water)
    lag = water - spin.cup_rad_s
    per_rpm = 60 / (2 * math.pi)
    return TeaFigures(
        water_rpm=water * per_rpm,
        cup_rpm=spin.cup_rad_s * per_rpm,
        layer_m=layer_m(rate) if rate > 0 else 0.0,
        spin_s=spin_time_s(cup.depth_m, rate_rad_s(cup.speed_rpm)),
        upflow_m_s=upflow_m_s(lag, rate),
        inflow_m_s=PEAK_INFLOW * lag * CUP_RADIUS_M,
    )
