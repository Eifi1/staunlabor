"""The rail without a gap (the page ``longrail``): a welded track wants to grow in the heat, may not, and pushes instead.

**The force.** A free rail of length ``L`` grows by ``ΔL = α·L·ΔT``. Welded into a long track and clipped to sleepers that lie
in ballast it cannot, and "a compression force ``N = E·A·α·ΔT`` builds up in the rails" (A. D. Kerr, "Thermal Buckling of
Straight Tracks; Fundamentals, Analyses, and Preventive Measures", Federal Railroad Administration, report FRA/ORD-78/49, 1978,
equations 2.1 and 2.2), ``A`` being the section of both rails and ``ΔT`` counted from the temperature at which the rail was laid
free of force. The length does not enter. Below that temperature the same formula gives a pull.

**The ends.** Only near a free end does a track move: the ballast holds it with a force ``r`` for each metre, so the force grows
from naught to ``N`` over ``b = N/r`` (Kerr's "breathing" region), and the end creeps by ``N²/(2·r·E·A)``. A strand shorter than
``2b`` moves throughout.

**The bow.** Kerr's analysis: both rails are one beam, stiff sideways by ``2I``, on ballast that resists every sideways shift with
the same force ``p`` for each metre. The bow is an S, two equal halves of length ``ℓ``. In each half ``E·I·w'''' + P·w'' = p``
with ``w = w'' = 0`` in the middle and ``w = w' = w'' = 0`` at the end, which has the solution (worked out here; the report shows
only its curves)

    P = 4π²·E·I/ℓ²,   w = p·ℓ⁴/(E·I) · k²·[x²/2 − x/2 − k·sin(x/k)/2 + k²·(cos(x/k) − 1)],   k = 1/(2π), x from 0 to 1.

The bow takes up length, ``½∫w'²``, and what it takes up is what the steel beside it gives by easing: ``P`` stands in the bow,
``D = N − P`` more in the track beyond, falling off by ``r`` a metre, so ``D·ℓ/(E·A) + D²/(2·r·E·A) = ½∫w'²``. Every ``ℓ`` thus
belongs to one warming, and that warming has a least value: **below it the track has no bent shape to rest in**, only the
straight one. Above it there are two, a small one it cannot stay in and a large one it can. The report's numbers for its own
track come out: 48.5, 33.5 and 37 K, and a bow of 32 cm at 50 K.

**The push.** The page compares how far the track is pushed aside with the smaller bent shape: less, and it goes back; more, and
it goes on to the larger one. Judging by the sideways way alone is a simplification of this page.

**What it leaves out.** Curves, which buckle sooner; a track that is not straight to begin with; trains, which push, shake and
lift; the clips' own stiffness against turning; ballast that yields a little first and slips more easily afterwards; steel that
stays bent; rails that do not have one temperature throughout; breaks in the cold. The least warming is a safe bound, not the
warming at which tracks buckle: Kerr's test tracks went at more.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The kilogram-force the report reckons in, N.
KGF_N = 9.80665
#: Rail steel (Kerr's 4.2): Young's modulus 2.1·10⁶ kgf/cm² in Pa, and how much it grows, 1/K.
E_PA = 2.1e10 * KGF_N
ALPHA_K = 1.15e-5
#: One rail's section, cm², and its second moment of area for a bend sideways, cm⁴ (Kerr's appendix A).
RAILS: dict[str, tuple[float, float]] = {
    "s49": (62.97, 320.0),
    "uic54": (69.34, 413.0),
    "uic60": (76.86, 513.0),
    "re132": (83.55, 607.0),
}
#: The strand whose growth and ends the page gives, m.
STRAND_M = 1000.0

#: The bounds: the rail's temperature and the one it was laid at, °C, the ballast's hold across and along, kN/m, the push, cm.
RAIL_C = (-20.0, 70.0)
NEUTRAL_C = (10.0, 40.0)
ACROSS_KN_M = (4.0, 15.0)
ALONG_KN_M = (4.0, 18.0)
PUSH_CM = (1.0, 40.0)
#: Where the half bow's length is looked for, m: at both ends the warming is far above any the page can set.
HALF_M = (0.5, 200.0)

_K = 1 / (2 * math.pi)
#: ``∫w'²`` over the half bow, in units of ``(p/E·I)²·ℓ⁷``.
_SLOPES = (5 / 24 + 5 * _K**2 / 2) * _K**4


@dataclass(frozen=True)
class Track:
    #: °C; kN for each metre of track; which rail; how far it is pushed aside, cm.
    rail_c: float = 60.0
    neutral_c: float = 25.0
    across_kn_m: float = 12.0
    along_kn_m: float = 10.0
    rail: str = "uic60"
    push_cm: float = 15.0

    def __post_init__(self) -> None:
        if not RAIL_C[0] <= self.rail_c <= RAIL_C[1]:
            raise ValueError("the rail has -20 to 70 degrees")
        if not NEUTRAL_C[0] <= self.neutral_c <= NEUTRAL_C[1]:
            raise ValueError("the rail was laid at 10 to 40 degrees")
        if not ACROSS_KN_M[0] <= self.across_kn_m <= ACROSS_KN_M[1]:
            raise ValueError("the ballast holds with 4 to 15 kN a metre across")
        if not ALONG_KN_M[0] <= self.along_kn_m <= ALONG_KN_M[1]:
            raise ValueError("the ballast holds with 4 to 18 kN a metre along")
        if not PUSH_CM[0] <= self.push_cm <= PUSH_CM[1]:
            raise ValueError("the push is 1 to 40 cm")
        if self.rail not in RAILS:
            raise ValueError("the rail is one of the four profiles")


def _stiffness(track: Track) -> tuple[float, float]:
    """``E·A``, N, and ``E·I``, N·m², of both rails."""
    area, moment = RAILS[track.rail]
    return E_PA * 2 * area * 1e-4, E_PA * 2 * moment * 1e-8


def bend(x: float) -> float:
    """The half bow's shape, ``x`` from the middle (0) to its end (1), in units of ``p·ℓ⁴/(E·I)``."""
    return _K**2 * (x * (x - 1) / 2 - _K * math.sin(x / _K) / 2 + _K**2 * (math.cos(x / _K) - 1))


def _crest() -> float:
    """How far out the half bow stands at most, in the same units: where its slope is naught."""
    low, high = 0.2, 0.5
    for _ in range(60):
        mid = (low + high) / 2
        slope = mid - 0.5 - math.cos(mid / _K) / 2 - _K * math.sin(mid / _K)
        low, high = (mid, high) if slope < 0 else (low, mid)
    return -bend(low)


CREST = _crest()


@dataclass(frozen=True)
class Bow:
    #: Half its length, how far it stands out to each side, m; the force left in it, N; the warming it belongs to, K.
    half_m: float
    out_m: float
    force_n: float
    rise_k: float


def _balance(track: Track, half_m: float) -> tuple[Bow, float]:
    """The bow of this half length at rest, and which way its warming goes with the length (the sign of the derivative)."""
    ea, ei = _stiffness(track)
    p, r = 1000 * track.across_kn_m, 1000 * track.along_kn_m
    force = 4 * math.pi**2 * ei / half_m**2
    taken = _SLOPES / 2 * (p / ei) ** 2 * half_m**7
    drop = math.sqrt((r * half_m) ** 2 + 2 * r * ea * taken) - r * half_m
    slope = -2 * force / half_m + (7 * ea * taken / half_m - drop) / (drop / r + half_m)
    out = CREST * p * half_m**4 / ei
    return Bow(half_m, out, force, (force + drop) / (ea * ALPHA_K)), slope


def bow(track: Track, half_m: float) -> Bow:
    """The bent shape of this half length: how far out it stands and the warming at which it is at rest."""
    return _balance(track, half_m)[0]


def least_bow(track: Track) -> Bow:
    """The bent shape that needs the least warming of all: the track is safe below it."""
    low, high = HALF_M
    for _ in range(80):
        mid = (low + high) / 2
        low, high = (mid, high) if _balance(track, mid)[1] < 0 else (low, mid)
    return bow(track, low)


def _bow_at(track: Track, rise_k: float, low: float, high: float) -> Bow:
    """The bent shape at rest at this warming between two half lengths; ``low`` is the end where the warming is too high."""
    for _ in range(80):
        mid = (low + high) / 2
        low, high = (mid, high) if bow(track, mid).rise_k > rise_k else (low, mid)
    return bow(track, low)


@dataclass(frozen=True)
class LongrailFigures:
    #: How much warmer than laid, K; how much longer a free kilometre would be, m.
    rise_k: float
    free_m: float
    #: The stress in the steel, MPa, and the force in both rails, N: above naught they push.
    stress_mpa: float
    force_n: float
    #: The kilometre with free ends: how far from each end it moves at all, and how far the end itself goes, m.
    breathing_m: float
    end_m: float
    #: The bent shape with the least warming, and the rail temperature that makes, °C.
    least: Bow
    limit_c: float
    #: The two bent shapes at this warming; none where it is no more than the least.
    near: Bow | None
    far: Bow | None
    #: Whether the push carries the track over to the larger one.
    buckles: bool


def figures(track: Track) -> LongrailFigures:
    """The page's numbers for one track."""
    ea, _ = _stiffness(track)
    r = 1000 * track.along_kn_m
    rise = track.rail_c - track.neutral_c
    force = ea * ALPHA_K * rise
    moving = min(STRAND_M / 2, abs(force) / r)
    creep = ALPHA_K * abs(rise) * moving - r * moving**2 / (2 * ea)
    least = least_bow(track)
    near = far = None
    if rise > least.rise_k:
        near = _bow_at(track, rise, HALF_M[0], least.half_m)
        far = _bow_at(track, rise, HALF_M[1], least.half_m)
    return LongrailFigures(
        rise_k=rise,
        free_m=ALPHA_K * STRAND_M * rise,
        stress_mpa=E_PA * ALPHA_K * rise / 1e6,
        force_n=force,
        breathing_m=moving,
        end_m=math.copysign(creep, rise) if rise else 0.0,
        least=least,
        limit_c=track.neutral_c + least.rise_k,
        near=near,
        far=far,
        buckles=near is not None and track.push_cm / 100 >= near.out_m,
    )
