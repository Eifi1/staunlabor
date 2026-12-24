"""A shooting star: a crumb of stone or comet meets the air at tens of
kilometres a second, wears away and lights up, tens of kilometres up.

The page is ``meteor``. What is modelled is the *single body*: one ball that
neither breaks nor changes its shape, on a straight path into an atmosphere
that thins out exponentially.

**The equations** (E. Peña-Asensio, M. Gritsevich, arXiv:2504.10715, eqs. 1-3;
the same in M. D. Campbell-Brown, D. Koschny, *A&A* 418 (2004) 751, eqs. 2
and 3): the air met brakes the ball, ``M·dV/dt = −Γ·ρ·V²·S`` (``Γ``, the drag
coefficient, is half the aerodynamic ``c_d``), and a share of its energy
carries mass away, ``dM/dt = −σ·Γ·ρ·V³·S``, with the ablation coefficient
``σ = c_h/(c_d·H*)``. Two numbers carry everything (their eqs. 7, 8 and 11 for a
ball that keeps its shape): ``α = Γ·ρ₀·H·S/(M·sin γ)`` and ``β = σ·V²/6``. With
``s`` the diameter left as a share and ``u = (v/V)²``,

    s = exp(−β·(1 − u)),    X = 2αβ·e^(−h/H) = ∫ ds/u from s to 1,

which is their eq. 7 with its exponential integral written out. The mass is
``s³``. Unbraked (``β ≫ 1``) this is a straight line, ``s = 1 − X``: the ball is
gone where ``X = 1``, at ``h = H·ln(2αβ)`` (their eq. 24), and brightest at
``X = 1/3``, with 8/27 of its mass left (:func:`peak_w` solves it with the
braking).

**The light** (Campbell-Brown and Koschny, eqs. 10 and 11): a fixed share
``τ`` = 0.002 of the energy of the mass lost, ``I = τ·(dM/dt)·v²/2``, and the
magnitude ``6.8 − 1.086·ln I``. They call the light "the most uncertain portion
of the model"; the braking's own energy is left out of it, as in their formula.
Their model is for bodies of 10 µm to 2 mm, whose speed hardly changes. For
anything larger ``τ`` is assumed, and for a stone of a metre, which slows from 15
to 3 km/s, the magnitude is no more than a rough guide; the page says so.

**The kinds** (:data:`KINDS`): density and apparent ablation coefficient of the
fireball types I, II and IIIA (Ceplecha et al. 1998, as Table 1 of
arXiv:2504.10715 has them), which M. D. Campbell-Brown's review
(arXiv:1903.06572) associates with ordinary chondrites, carbonaceous
chondrites and strong cometary material. That they hold for a millimetre's
crumb as well is an assumption.

**One by one, or a cushion** (:func:`mean_path_m`): 12 cm between two
collisions of an air molecule at 100 km (Campbell-Brown and Koschny, §2.1), more
the thinner the air. Over ten radii the molecules strike singly; under a
hundredth of one "a shock forms in front of the object".

**The end.** Burnt out is a tenth of the diameter left, a thousandth of the mass
(:data:`GONE`); or, for a big one, it has slowed to 3 km/s and goes dark
(Wikipedia's "Meteor": "about 2-4 km/s"), and what is left falls.

**What it leaves out.** Breaking up, above all, which most real ones do, great
and small; the first warming, before anything evaporates (so the light's faint
beginning high up is no statement about the sky); the earth's
curvature and pull; the real air, which is not equally warm all the way; that
``σ``, ``Γ`` and ``τ`` change on the way.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The air's density at the ground (kg/m³) and the height over which it thins to 1/e,
#: both as Peña-Asensio and Gritsevich take them (their Appendix A).
AIR_KG_M3 = 1.29
SCALE_M = 7_160.0
#: Γ, the drag coefficient: Campbell-Brown and Koschny's "close to unity".
DRAG = 1.0
#: τ, the share of the lost mass's energy that becomes light; the magnitude of one watt and its step.
LIGHT_SHARE = 2e-3
WATT_MAGNITUDE = 6.8
MAGNITUDE_STEP = 1.086
#: The faintest magnitude the eye sees on the darkest night, and what a fireball is brighter than:
#: any of the planets, −4 (the International Astronomical Union's word for it).
FAINTEST = 6.5
FIREBALL = -4.0
#: The bright stretch: where the light is at least this share of its greatest.
BRIGHT = 0.1
#: The diameter left at which the ball counts as burnt out, and the speed at which it goes dark.
GONE = 0.1
DARK_M_S = 3_000.0
#: An air molecule's way between two collisions 100 km up, and that height.
MEAN_PATH_M = 0.12
MEAN_PATH_AT_M = 100_000.0
#: Knudsen's number (that way over the radius): above, single hits; below, a shock ahead.
SINGLE_HITS = 10.0
SHOCK = 0.01
#: What a kilogram of TNT releases, J.
TNT_J_KG = 4.184e6
#: Where the path starts, and its steps down to the end; the steps of the integral for the end.
TOP_M = 180_000.0
STEPS = 400
PARTS = 200

#: Each kind's density (kg/m³) and ablation coefficient (s²/m²).
KINDS: dict[str, tuple[float, float]] = {
    "stone": (3700.0, 0.014e-6),
    "carbon": (2000.0, 0.042e-6),
    "comet": (750.0, 0.1e-6),
}


@dataclass(frozen=True)
class Meteoroid:
    #: What it is made of: ``stone``, ``carbon`` or ``comet``.
    kind: str = "comet"
    #: Its diameter before the air, mm.
    diameter_mm: float = 5.0
    #: V: its speed as it meets the air, km/s.
    speed_km_s: float = 59.0
    #: γ: how steeply it comes in, degrees above the horizontal.
    angle_deg: float = 45.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError(f"the kind is one of {', '.join(KINDS)}")
        if not (math.isfinite(self.diameter_mm) and 0.2 <= self.diameter_mm <= 1000):
            raise ValueError("the body is 0.2 mm to 1 m across")
        if not (math.isfinite(self.speed_km_s) and 11 <= self.speed_km_s <= 72):
            raise ValueError("the body comes in at 11 to 72 km/s")
        if not (math.isfinite(self.angle_deg) and 10 <= self.angle_deg <= 90):
            raise ValueError("the path is 10 to 90 degrees steep")


def mass_kg(b: Meteoroid) -> float:
    """``M = ρ_m·π·d³/6``: the ball's mass before the air."""
    return KINDS[b.kind][0] * math.pi * (b.diameter_mm / 1000) ** 3 / 6


def beta(b: Meteoroid) -> float:
    """``β = σ·V²/6``: how much its own energy can wear away."""
    return KINDS[b.kind][1] * (b.speed_km_s * 1000) ** 2 / 6


def alpha(b: Meteoroid) -> float:
    """``α = Γ·ρ₀·H·S/(M·sin γ)``, for a ball ``3·Γ·ρ₀·H/(2·ρ_m·d·sin γ)``: the air
    on its way over its own mass."""
    across = KINDS[b.kind][0] * b.diameter_mm / 1000 * math.sin(math.radians(b.angle_deg))
    return 1.5 * DRAG * AIR_KG_M3 * SCALE_M / across


def left(beta_: float, w: float) -> float:
    """``s = exp(−β·(1 − e^{2w}))``: the diameter left at the speed ``V·e^w``."""
    return math.exp(beta_ * math.expm1(2 * w))


def air_met(beta_: float, w: float) -> float:
    """``X = ∫ ds/u = ∫ 2β·s dw`` from ``w`` to naught, by Simpson's rule: the
    air it takes to slow the ball to ``V·e^w``."""
    step = -w / PARTS
    total = left(beta_, w) + 1.0
    for k in range(1, PARTS):
        total += (4 if k % 2 else 2) * left(beta_, w + k * step)
    return 2 * beta_ * total * step / 3


def height_m(b: Meteoroid, met: float) -> float:
    """``h = H·ln(2αβ/X)``: where the air met has added up to ``met``."""
    return SCALE_M * math.log(2 * alpha(b) * beta(b) / met)


def end_w(b: Meteoroid) -> tuple[float, bool]:
    """``ln(v/V)`` where the light ends, and whether the ball is burnt out there
    (or has only grown too slow)."""
    dark = math.log(DARK_M_S / (b.speed_km_s * 1000))
    if left(beta(b), dark) > GONE:
        return dark, False
    return 0.5 * math.log1p(math.log(GONE) / beta(b)), True


def peak_w(b: Meteoroid) -> float:
    """``ln(v/V)`` at the greatest light: ``s²·X·v⁵`` is greatest where
    ``X·(4β·u + 5) = 2β·s``, found by halving; at the end if it is not reached before."""
    k = beta(b)
    low, high = end_w(b)[0], 0.0

    def past(w: float) -> bool:
        return air_met(k, w) * (4 * k * math.exp(2 * w) + 5) > 2 * k * left(k, w)

    if not past(low):
        return low
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if past(middle) else (low, middle)
    return (low + high) / 2


def light_w(b: Meteoroid, met: float, w: float) -> float:
    """``I = τ·(dM/dt)·v²/2`` with ``dM/dt = 3·M·s²·X·v³·sin γ/(V²·H)``, watts."""
    v0 = b.speed_km_s * 1000
    v = v0 * math.exp(w)
    s = left(beta(b), w)
    lost = 3 * mass_kg(b) * s * s * met * v**3 * math.sin(math.radians(b.angle_deg)) / (v0 * v0 * SCALE_M)
    return LIGHT_SHARE * lost * v * v / 2


def magnitude(watts: float) -> float:
    """``6.8 − 1.086·ln I``: how bright it looks 100 km away; the smaller the brighter."""
    return WATT_MAGNITUDE - MAGNITUDE_STEP * math.log(watts)


def mean_path_m(height: float) -> float:
    """An air molecule's way between two collisions: 12 cm at 100 km, longer as the air thins."""
    return MEAN_PATH_M * math.exp((height - MEAN_PATH_AT_M) / SCALE_M)


@dataclass(frozen=True)
class Path:
    """The way down in equal steps of height, from :data:`TOP_M` to the end of the light."""

    height_m: list[float]
    time_s: list[float]
    speed_m_s: list[float]
    #: The mass left, as a share.
    mass_left: list[float]
    light_w: list[float]


def path(b: Meteoroid) -> Path:
    """The way down: ``ln(v/V)`` and the time by the classical Runge-Kutta step
    over the height, to the end :func:`end_w` gives."""
    k, v0, sine = beta(b), b.speed_km_s * 1000, math.sin(math.radians(b.angle_deg))
    whole = 2 * alpha(b) * k
    end = height_m(b, air_met(k, end_w(b)[0]))
    step = (TOP_M - end) / STEPS

    def met(h: float) -> float:
        return whole * math.exp(-h / SCALE_M)

    def slope(h: float, w: float) -> tuple[float, float]:
        return -met(h) / (2 * k * left(k, w) * SCALE_M), math.exp(-w) / (v0 * sine)

    w, t = -met(TOP_M) / (2 * k), 0.0
    out = Path([], [], [], [], [])
    for i in range(STEPS + 1):
        h = TOP_M - i * step
        out.height_m.append(h)
        out.time_s.append(t)
        out.speed_m_s.append(v0 * math.exp(w))
        out.mass_left.append(left(k, w) ** 3)
        out.light_w.append(light_w(b, met(h), w))
        a1, b1 = slope(h, w)
        a2, b2 = slope(h - step / 2, w + step / 2 * a1)
        a3, b3 = slope(h - step / 2, w + step / 2 * a2)
        a4, b4 = slope(h - step, w + step * a3)
        w += step / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        t += step / 6 * (b1 + 2 * b2 + 2 * b3 + b4)
    return out


@dataclass(frozen=True)
class Stretch:
    """The bright stretch: its heights, when it starts and how long it lasts."""

    from_m: float
    to_m: float
    start_s: float
    seconds: float


def stretch(p: Path, greatest_w: float) -> Stretch:
    """Where the light is at least :data:`BRIGHT` of its greatest, between two
    steps by the straight line. Its beginning needs no eye and no camera, and it
    lies low enough that the warming the model leaves out matters less."""
    enough = BRIGHT * greatest_w
    within = [k for k, light in enumerate(p.light_w) if light >= enough]

    def crossing(k: int) -> tuple[float, float]:
        part = (enough - p.light_w[k]) / (p.light_w[k + 1] - p.light_w[k])
        return (
            p.height_m[k] + part * (p.height_m[k + 1] - p.height_m[k]),
            p.time_s[k] + part * (p.time_s[k + 1] - p.time_s[k]),
        )

    top, start = crossing(within[0] - 1)
    if within[-1] < STEPS:
        bottom, stop = crossing(within[-1])
    else:
        bottom, stop = p.height_m[-1], p.time_s[-1]
    return Stretch(from_m=top, to_m=bottom, start_s=start, seconds=stop - start)


def sight(at_peak: float) -> str:
    """How it looks 100 km away at the magnitude ``at_peak``: ``unseen`` by the eye,
    a ``star``, or a ``fireball``, brighter than any planet."""
    if at_peak > FAINTEST:
        return "unseen"
    return "star" if at_peak >= FIREBALL else "fireball"


def flow(knudsen: float) -> str:
    """How the air strikes: ``single`` molecules, a ``shock`` ahead, or ``between``."""
    if knudsen > SINGLE_HITS:
        return "single"
    return "shock" if knudsen < SHOCK else "between"


def tnt(speed_km_s: float) -> float:
    """``V²/2`` over TNT's energy: how many times its own mass in TNT a body carries."""
    return (speed_km_s * 1000) ** 2 / 2 / TNT_J_KG


@dataclass(frozen=True)
class MeteorFigures:
    #: M, its energy M·V²/2, and how many times its mass in TNT that is.
    mass_kg: float
    energy_j: float
    tnt: float
    #: α and β, and H·ln(2αβ), where it would be gone if nothing braked it.
    alpha: float
    beta: float
    unbraked_end_m: float
    #: The greatest light: where, how bright, and the mass left there as a share.
    peak_m: float
    peak_w: float
    peak_magnitude: float
    peak_mass_left: float
    #: The air's molecules there: the way between two collisions, and that over its radius there.
    mean_path_m: float
    knudsen: float
    #: What follows of it: how it looks and how the air strikes.
    sight: str
    flow: str
    #: The end of the light: where, how fast, whether burnt out, and the mass left as a share.
    end_m: float
    end_m_s: float
    burnt: bool
    end_mass_left: float
    #: Where the light is at least a tenth of its greatest.
    stretch: Stretch


def figures(b: Meteoroid) -> MeteorFigures:
    """The page's numbers for ``b``."""
    k, m, v0 = beta(b), mass_kg(b), b.speed_km_s * 1000
    top, (low, burnt) = peak_w(b), end_w(b)
    met = air_met(k, top)
    peak, light, share = height_m(b, met), light_w(b, met, top), left(k, top)
    free = mean_path_m(peak)
    knudsen = free / (share * b.diameter_mm / 2000)
    return MeteorFigures(
        mass_kg=m,
        energy_j=m * v0 * v0 / 2,
        tnt=tnt(b.speed_km_s),
        alpha=alpha(b),
        beta=k,
        unbraked_end_m=height_m(b, 1.0),
        peak_m=peak,
        peak_w=light,
        peak_magnitude=magnitude(light),
        peak_mass_left=share**3,
        mean_path_m=free,
        knudsen=knudsen,
        sight=sight(magnitude(light)),
        flow=flow(knudsen),
        end_m=height_m(b, air_met(k, low)),
        end_m_s=v0 * math.exp(low),
        burnt=burnt,
        end_mass_left=left(k, low) ** 3,
        stretch=stretch(path(b), light),
    )
