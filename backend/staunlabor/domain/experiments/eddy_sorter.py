"""The coin sorter: coins of different metals lie at the end of a track, a
magnet sweeps under them very fast, and each coin is thrown off, at its own
speed. The better its metal conducts for its weight, the faster; a steel coin
is pulled down and stays.

**The force** is Reitz's for a magnet moving at a steady speed over a thin
conducting plate (J. R. Reitz, *J. Appl. Phys.* 41, 2067, 1970), as
Kraftmakher quotes it (*Eur. J. Phys.* 29, 663, 2008, eqs. 2–3): a vertical
dipole of moment ``m`` at a height ``h`` over a plate of conductivity ``σ`` and
thickness ``d``, moving at ``v``, is lifted by

    F_L = F_I·[1 − w/√(v² + w²)],   F_I = 3μ₀m²/(32πh⁴),   w = 2/(μ₀σd),

and held back by ``F_D = (w/v)·F_L``. ``F_I`` is the push of the magnet's
mirror image in a plate that let no field through; ``w``, a speed, is how fast
the plate's currents die away. The plate feels the opposite: it is pulled
along and pushed away. Slow (``v ≪ w``), ``F_D → F_I·v/(2w)``, which grows
with ``σ·d``; fast (``v ≫ w``), the lift nears ``F_I`` and the drag falls as
``1/v``.

**The coin** is a flat disc of the 20-Rappen piece's size (21.05 mm across,
1.65 mm thick, the Swiss National Bank's figures) in each metal. While the
magnet's axis is under it, over a run of one diameter ``2a`` relative to it,
it feels what a plate without end would feel; before and after, nothing. Its
speed ``u`` grows as it goes, so the magnet passes it at ``v − u``:
``m·du/ds = F_D(v − u)/(v − u)`` along the run ``s``, which separates. With
``x = (v − u)/w`` the drag over the relative speed is ``F_I/(2w)·η(x)``,
``η(x) = 2/x²·(1 − 1/√(1 + x²))``, and ``1/η(x) = (1 + x² + √(1 + x²))/2``:

    G(x₀) − G(x₁) = F_I·a/(m·w²),   G(x) = ½·[x + x³/3 + ½(x√(1 + x²) + arsinh x)],

from ``x₀ = v/w`` to the ``x₁`` the coin leaves with, found by halving
(:func:`throw`); ``u = v − w·x₁``. Slow, ``G(x) ≈ x`` and ``u → F_I·a/(m·w)
= μ₀·F_I·σ/(2π·a·ρ)``: the coin's speed is its metal's conductivity over its
density, times a number of the magnet and the disc alone, whatever the
sweep's speed. The time the run takes, ``(m·w/F_I)·[K(x₀) − K(x₁)]`` with
``K(x) = 2 ln x + x²/2 + √(1 + x²) − ln(1 + √(1 + x²))``; the lift's push
over it, ``∫F_L dt = m·w·(x₀² − x₁²)/2``, since ``F_L dt = −m·w·x dx``. Less
the weight's ``m·g·T``, that is the speed upwards it leaves with, if it is
more than none: the lift only falls through the run, so a coin it lifts at the
end was lifted throughout. How far it rose meanwhile, ``∫v_z dt``, closed as
well (:func:`throw`).

**The flight**: from the track's end, ``DROP_M`` above a tray, thrown with
``u`` forwards and that speed upwards, it lands ``u·(u_z + √(u_z² +
2gH))/g`` further on, in still air.

**The metals.** Aluminium, copper and silver as Wikipedia's table of
resistivity and density gives them (26.50, 16.78 and 15.87 nΩ·m; 2.70, 8.96
and 10.49 g/cm³); brass with 30 % zinc as its table of conductivity gives it
(5.99·10⁻⁸ Ω·m) and 8.5 g/cm³, within the 8.4 to 8.73 its article on brass
gives; cupronickel as its article's table gives the 70–30 alloy (34 µΩ·cm,
8.95 g/cm³), the nearest the tables have to the Swiss coins' 75–25 (Swissmint).
Steel is magnetic: it is pulled towards the magnet and stays, and the model,
which is a non-magnetic plate's, says nothing of it (its numbers are iron's
from the same table, and are not used).

**The magnet** is a cylinder of neodymium magnet 10 mm across and 10 mm high,
magnetised along its axis with a remanence of 1.3 T (Kraftmakher's magnet:
"up to about 1.3 T"): ``m = B_r·V/μ₀`` = 0.8125 A·m², the dipole at its middle,
its face 1 mm under the coin (the track between). Assumed, as no exhibit's
build is published.

**What it leaves out**, and the page says so: the coin's rim, which turns its
currents back sooner than a plate without end would, and the field reaching
past it before and after the run; the coin rising during the run (the force
is taken at its height on the track: the run lasts some 2 ms at the page's
start, and the aluminium coin rises 1.2 mm in it, the copper coin 0.75 mm,
:attr:`Throw.rise_m`, so the push late in the run is overstated); the rub
of the track while the magnet passes; the air; a magnetic coin's pull, and
the steel coin's own eddy currents; the skin effect (the plate is thin against
the depth the field reaches in a run, as Reitz assumes).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The magnetic constant, N/A² (CODATA 2022).
MU0 = 1.25663706127e-6

#: The magnet: remanence T, diameter and height m; the track between its
#: face and the coin, m (assumed, see the module's text).
REMANENCE_T = 1.3
MAGNET_DIAMETER_M = 0.010
MAGNET_HEIGHT_M = 0.010
TRACK_M = 0.001

#: The coins: flat discs of the 20-Rappen piece's diameter and thickness, m
#: (Swiss National Bank: 21,05 mm, 1,65 mm).
COIN_DIAMETER_M = 0.02105
COIN_THICKNESS_M = 0.00165

#: How far below the track's end the coins land, m (assumed).
DROP_M = 0.20

#: The sweep's speed, m/s: the page's start and its range. Below some 3 m/s
#: the aluminium coin keeps up with the magnet (:func:`throw` refuses it).
SWEEP_M_S = 10.0
SWEEP_MIN_M_S = 5.0
SWEEP_MAX_M_S = 40.0

#: Halvings of the relative speed the coin leaves with: past a double's last
#: bit from any bracket the page asks.
HALVINGS = 64


@dataclass(frozen=True)
class Metal:
    """A coin's metal: its name (the page's key), resistivity Ω·m and density
    kg/m³; a magnetic one is pulled, not thrown."""

    name: str
    resistivity_ohm_m: float
    density_kg_m3: float
    magnetic: bool = False


#: The coins on the track, in the page's order (sources in the module's text).
METALS: tuple[Metal, ...] = (
    Metal("aluminium", 26.50e-9, 2700.0),
    Metal("copper", 16.78e-9, 8960.0),
    Metal("silver", 15.87e-9, 10490.0),
    Metal("brass", 5.99e-8, 8500.0),
    Metal("cupronickel", 34e-8, 8950.0),
    Metal("steel", 96.1e-9, 7874.0, magnetic=True),
)


def metal(name: str) -> Metal:
    for m in METALS:
        if m.name == name:
            return m
    raise ValueError(f"no coin of {name!r}")


@dataclass(frozen=True)
class Sorter:
    """The page's exhibit: how fast the magnet sweeps under the coins, m/s."""

    sweep_m_s: float = SWEEP_M_S

    def __post_init__(self) -> None:
        if not SWEEP_MIN_M_S <= self.sweep_m_s <= SWEEP_MAX_M_S:
            raise ValueError("the magnet sweeps at 5 to 40 m/s")


@dataclass(frozen=True)
class Throw:
    """One coin thrown by one sweep."""

    #: Forwards and upwards as it leaves, m/s.
    speed_m_s: float
    up_m_s: float
    #: How long the magnet's axis takes to pass under it, s.
    pass_s: float
    #: How far it rose during that run (the model keeps its height), m.
    rise_m: float
    #: Where it lands on the tray, from the track's end, m.
    landing_m: float


@dataclass(frozen=True)
class CoinFigures:
    """What the page shows of one coin at the sweep's speed; a magnetic coin
    has only its name and mass."""

    name: str
    magnetic: bool
    mass_g: float
    #: ``σ/ρ``, S·m²/kg, and ``w = 2/(μ₀σd)``, m/s.
    per_density: float | None = None
    own_speed_m_s: float | None = None
    #: As the magnet reaches it: lift and drag, N.
    lift_n: float | None = None
    drag_n: float | None = None
    #: The speed a slow sweep would give it, ``F_I·a/(m·w)``, m/s.
    slow_m_s: float | None = None
    speed_m_s: float | None = None
    up_m_s: float | None = None
    landing_m: float | None = None
    pass_ms: float | None = None
    rise_mm: float | None = None


@dataclass(frozen=True)
class SorterFigures:
    moment_a_m2: float
    depth_m: float
    image_force_n: float
    coins: tuple[CoinFigures, ...]


def moment_a_m2() -> float:
    """``m = B_r·V/μ₀``, the magnet's moment."""
    volume = math.pi * (MAGNET_DIAMETER_M / 2) ** 2 * MAGNET_HEIGHT_M
    return REMANENCE_T * volume / MU0


def depth_m() -> float:
    """From the dipole, at the magnet's middle, to the coin's middle."""
    return MAGNET_HEIGHT_M / 2 + TRACK_M + COIN_THICKNESS_M / 2


def image_force_n() -> float:
    """``F_I = 3μ₀m²/(32πh⁴)``: the mirror image's push, ``2h`` away."""
    m, h = moment_a_m2(), depth_m()
    return 3 * MU0 * m * m / (32 * math.pi * (h * h) * (h * h))


def radius_m() -> float:
    return COIN_DIAMETER_M / 2


def mass_kg(coin: Metal) -> float:
    return coin.density_kg_m3 * math.pi * radius_m() ** 2 * COIN_THICKNESS_M


def _plate(coin: Metal) -> Metal:
    if coin.magnetic:
        raise ValueError(f"{coin.name} is magnetic: it is pulled, not thrown")
    return coin


def per_density(coin: Metal) -> float:
    """``σ/ρ``, S·m²/kg: conductivity over density."""
    c = _plate(coin)
    return 1 / (c.resistivity_ohm_m * c.density_kg_m3)


def own_speed_m_s(coin: Metal) -> float:
    """``w = 2/(μ₀σd)``: how fast the plate's currents die away, as a speed."""
    return 2 * _plate(coin).resistivity_ohm_m / (MU0 * COIN_THICKNESS_M)


def _check_speed(v: float) -> float:
    if not (math.isfinite(v) and v > 0):
        raise ValueError("the magnet moves: a speed above naught")
    return v


def lift_n(coin: Metal, v: float) -> float:
    """``F_L = F_I·[1 − w/√(v² + w²)]``, written ``F_I·x²/(r(1 + r))`` with
    ``x = v/w``, ``r = √(1 + x²)``, which keeps its digits when ``v ≪ w``."""
    x = _check_speed(v) / own_speed_m_s(coin)
    r = math.sqrt(1 + x * x)
    return image_force_n() * x * x / (r * (1 + r))


def drag_n(coin: Metal, v: float) -> float:
    """``F_D = (w/v)·F_L``."""
    x = _check_speed(v) / own_speed_m_s(coin)
    r = math.sqrt(1 + x * x)
    return image_force_n() * x / (r * (1 + r))


def slow_m_s(coin: Metal) -> float:
    """The speed a slow sweep gives the coin, ``F_I·a/(m·w)``, which is
    ``μ₀·F_I·σ/(2π·a·ρ)``, whatever the sweep's speed."""
    return image_force_n() * radius_m() / (mass_kg(coin) * own_speed_m_s(coin))


def sweep_area(x: float) -> float:
    """``G(x) = ½·[x + x³/3 + ½(x√(1 + x²) + arsinh x)]``, ``∫₀ˣ 1/η``."""
    r = math.sqrt(1 + x * x)
    return (x + x * x * x / 3 + (x * r + math.asinh(x)) / 2) / 2


def _time_span(x0: float, x1: float) -> float:
    """``K(x₀) − K(x₁)``, each difference taken so that it keeps its digits
    when ``x`` is small."""
    r0, r1 = math.sqrt(1 + x0 * x0), math.sqrt(1 + x1 * x1)
    squares = x0 * x0 - x1 * x1
    roots = squares / (r0 + r1)
    return 2 * math.log(x0 / x1) + squares / 2 + roots - math.log1p(roots / (1 + r1))


def _square_span(x0: float, x1: float) -> float:
    """``P(x₀) − P(x₁)``, ``P(x) = x²/2 + x⁴/4 + (1 + x²)^{3/2}/3``: the
    integral of ``x²·(1 + x² + √(1 + x²))/x`` over ``x``."""
    r0, r1 = math.sqrt(1 + x0 * x0), math.sqrt(1 + x1 * x1)
    squares = x0 * x0 - x1 * x1
    roots = squares / (r0 + r1)
    return squares / 2 + squares * (x0 * x0 + x1 * x1) / 4 + roots * (r0 * r0 + r0 * r1 + r1 * r1) / 3


def landing_m(speed: float, up: float) -> float:
    """``u·(u_z + √(u_z² + 2gH))/g``: from the track's end to where it lands."""
    return speed * (up + math.sqrt(up * up + 2 * G * DROP_M)) / G


def _leaving_x(x0: float, gap: float) -> float:
    """The ``x₁`` with ``G(x₁) = G(x₀) − gap``, halved between 0 and ``x₀``."""
    target = sweep_area(x0) - gap
    if target <= 0:
        raise ValueError("the coin keeps up with the magnet: sweep faster")
    lo, hi = 0.0, x0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if sweep_area(mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def throw(coin: Metal, v: float) -> Throw:
    """The coin after the magnet's axis has passed under it at ``v``."""
    w = own_speed_m_s(coin)
    m, f = mass_kg(coin), image_force_n()
    x0 = _check_speed(v) / w
    x1 = _leaving_x(x0, f * radius_m() / (m * w * w))
    u = v - w * x1
    t = m * w / f * _time_span(x0, x1)
    up = w * (x0 * x0 - x1 * x1) / 2 - G * t
    if up <= 0:
        return Throw(u, 0.0, t, 0.0, landing_m(u, 0.0))
    # ∫v_z dt with v_z = w(x₀² − x²)/2 − g·t: lifted throughout (see the module's text).
    rise = w * x0 * x0 / 2 * t - w / 2 * (m * w / f) * _square_span(x0, x1) - G * t * t / 2
    return Throw(u, up, t, rise, landing_m(u, up))


def place_m(t: Throw, after_s: float) -> tuple[float, float]:
    """Where the coin is ``after_s`` after it left the track's end: forwards
    and up from there, m; on the tray once it has landed."""
    if after_s < 0:
        raise ValueError("the flight starts as the coin leaves")
    x = t.speed_m_s * after_s
    if x >= t.landing_m:
        return t.landing_m, -DROP_M
    return x, t.up_m_s * after_s - G * after_s * after_s / 2


def figures(s: Sorter) -> SorterFigures:
    v = s.sweep_m_s
    coins = []
    for coin in METALS:
        grams = 1000 * mass_kg(coin)
        if coin.magnetic:
            coins.append(CoinFigures(coin.name, True, grams))
            continue
        thrown = throw(coin, v)
        coins.append(
            CoinFigures(
                name=coin.name,
                magnetic=False,
                mass_g=grams,
                per_density=per_density(coin),
                own_speed_m_s=own_speed_m_s(coin),
                lift_n=lift_n(coin, v),
                drag_n=drag_n(coin, v),
                slow_m_s=slow_m_s(coin),
                speed_m_s=thrown.speed_m_s,
                up_m_s=thrown.up_m_s,
                landing_m=thrown.landing_m,
                pass_ms=1000 * thrown.pass_s,
                rise_mm=1000 * thrown.rise_m,
            )
        )
    return SorterFigures(moment_a_m2(), depth_m(), image_force_n(), tuple(coins))
