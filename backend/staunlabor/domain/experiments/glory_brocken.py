"""The shadow with a halo (the page ``glory``): the coloured rings round an aeroplane's shadow on a cloud, and those round the Sun behind one.

**What a droplet sends back.** A cloud droplet is some dozens of wavelengths of light across, so it is no lens and no mirror: it scatters the
wave as a whole. For a round droplet Maxwell's equations have an exact answer (Mie's), a sum over ``n`` with ``x = 2πr/λ`` as its only
measure of size (:func:`_scattered`): ``S₁ = Σ (2n+1)/(n(n+1))·(aₙπₙ + bₙτₙ)``, ``S₂`` with ``πₙ`` and ``τₙ`` exchanged, and the light sent under an
angle is ``λ²(|S₁|² + |S₂|²)/(8π²)`` a unit of solid angle. Straight back from the Sun it gives the glory, close round the Sun the corona;
the corona is almost what a disc of the droplet's size does (Fraunhofer), the glory is not. **Mie's sum says what happens, not how**: that
light grazing the droplet's edge is mirrored once inside and creeps along the surface (van de Hulst, 1947; Laven) is told, not computed.

**The colours.** Every colour has the same rings in another size. As ``x`` alone counts, but for water's index, which hardly changes with
the colour, the sum over all wavelengths and all sizes of droplets is one sum over ``x`` (:func:`light`): each ``x`` is calculated once
and given the colour of all pairs of size and wavelength that make it. The index is that of the droplet of average size. The result is
the screen's red, green and blue (``colour``), smeared over the Sun's disc.

**The rings.** What one calls a red ring is where red has the greatest share, not where it is brightest (:func:`rings`).

**The shadow** of an aeroplane as long as an Airbus A320 is seen under ``arctan(s/D)`` to the nose and the tail; the Sun stands upright
over the cloud. The rings stand round the shadow of one's own seat.

Water's index is that of P. Laven's table (IAPWS, 5 °C). **Left out**: light scattered more than once (the cloud's white, over which the
rings are faint), what the air does, droplets that are not round, a mixture of sizes other than the bell curve, and the shadow the
aeroplane casts into the depth of the cloud. No route: the page asks the port (``simulate/glory.ts``).
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

from staunlabor.domain.experiments.colour import linear_rgb, matching, planck

#: Looking away from the Sun, at one's shadow, or towards the Sun.
Side = Literal["glory", "corona"]
Rgb = tuple[float, float, float]

RADIUS_UM = (4.0, 20.0)
SPREAD_PCT = (0.0, 20.0)
CLOUD_M = (100.0, 2000.0)
SEAT_PCT = (0.0, 100.0)
#: The aeroplane's length: Wikipedia, "Airbus A320 family".
LENGTH_M = 37.57
#: The Sun's radius in the sky: Wikipedia, "Angular diameter" (1952″ to 1887″ across), the middle.
SUN_RADIUS_DEG = 1919.5 / 7200
#: Only the light's colour enters: the Sun as a glowing body, as in ``newton_rings``.
SUN_K = 5778.0
SEEN_NM = (400.0, 700.0)
#: Water at 5 °C every 25 nm from 400 to 700 nm: P. Laven, "Refractive index", after the IAPWS.
INDEX_STEP_NM = 25.0
WATER_INDEX = (
    1.34451,
    1.34235,
    1.34055,
    1.33903,
    1.33772,
    1.33659,
    1.3356,
    1.33472,
    1.33393,
    1.33322,
    1.33257,
    1.33197,
    1.33141,
)
#: The angles from the middle of the rings: 0 to 9 degrees.
STEP_DEG = 0.06
ANGLES = 151
#: The sum over ``x``: so many steps, even in its logarithm; and so many sizes, up to twice the spread to either side.
STEPS = 240
SIZES = 21
REACH = 2.0
#: More terms than the largest droplet asks for.
MOST_TERMS = 500
#: The Sun's disc as points of equal weight: at so many of its radii, so many of them.
SUN_POINTS = ((0.0, 1), (0.58, 6), (0.9, 12))
#: Red rings are looked for at an angle times radius from here to there, degrees times micrometres; one counts if red's share rises to it
#: by so much.
SOUGHT_DEG_UM = (10.0, 100.0)
LEAST_RISE = 0.05
#: The picture is exposed for the light from here on: the glory's rings, and the corona's from its first red one, its middle glaring.
EXPOSED_DEG_UM = {"glory": 10.0, "corona": 16.0}


@dataclass(frozen=True)
class Setup:
    side: Side = "glory"
    radius_um: float = 10.0
    #: How unequal the droplets are: the standard deviation of their radii, a share of the average.
    spread_pct: float = 5.0
    #: How far the cloud lies below the aeroplane.
    cloud_m: float = 800.0
    #: Where one sits: 0 at the nose, 100 at the tail.
    seat_pct: float = 40.0

    def __post_init__(self) -> None:
        if self.side not in ("glory", "corona"):
            raise ValueError("one looks at the glory or at the corona")
        if not RADIUS_UM[0] <= self.radius_um <= RADIUS_UM[1]:
            raise ValueError("a droplet's radius is 4 to 20 micrometres")
        if not SPREAD_PCT[0] <= self.spread_pct <= SPREAD_PCT[1]:
            raise ValueError("the droplets' radii spread by 0 to 20 percent")
        if not CLOUD_M[0] <= self.cloud_m <= CLOUD_M[1]:
            raise ValueError("the cloud lies 100 to 2000 metres below")
        if not SEAT_PCT[0] <= self.seat_pct <= SEAT_PCT[1]:
            raise ValueError("the seat is 0 to 100 percent of the way to the tail")


@dataclass(frozen=True)
class GloryFigures:
    #: The first three red rings within the picture, degrees from the middle; fewer if fewer stand out.
    rings_deg: tuple[float, ...]
    #: How many red rings stand out within the picture.
    count: int
    #: How much further light from one edge of the droplet has gone than light from the other, in the first red ring, micrometres.
    detour_um: float | None
    #: The first red ring's radius on the cloud; none for the corona.
    ring_m: float | None
    nose_deg: float | None
    tail_deg: float | None
    #: The brightest of the three colours where the picture is exposed for.
    exposure: float


def index_at(nm: float) -> float:
    at = min(max((nm - SEEN_NM[0]) / INDEX_STEP_NM, 0.0), len(WATER_INDEX) - 1.0)
    k = min(int(at), len(WATER_INDEX) - 2)
    return WATER_INDEX[k] + (at - k) * (WATER_INDEX[k + 1] - WATER_INDEX[k])


def _coefficients(x: float, index: float) -> list[tuple[float, float, float, float]]:
    """Mie's ``aₙ`` and ``bₙ``, real and imaginary parts, up to ``n = x + 4x^⅓ + 2`` (Wiscombe): the droplet absorbs nothing."""
    terms = int(x + 4 * x ** (1 / 3) + 2)
    inside = index * x
    # The logarithmic derivative inside the droplet, from far above downwards, where that is stable.
    slope = [0.0] * (int(max(terms, inside)) + 17)
    for n in range(len(slope) - 1, 0, -1):
        slope[n - 1] = n / inside - 1 / (slope[n] + n / inside)
    psi_before, psi = math.cos(x), math.sin(x)
    chi_before, chi = -math.sin(x), math.cos(x)
    found = []
    for n in range(1, terms + 1):
        psi_next = (2 * n - 1) / x * psi - psi_before
        chi_next = (2 * n - 1) / x * chi - chi_before
        row = []
        for ratio in (slope[n] / index + n / x, slope[n] * index + n / x):
            p, q = ratio * psi_next - psi, ratio * chi_next - chi
            row += [p * p / (p * p + q * q), p * q / (p * p + q * q)]
        found.append((row[0], row[1], row[2], row[3]))
        psi_before, psi, chi_before, chi = psi, psi_next, chi, chi_next
    return found


@lru_cache(maxsize=2)
def _angular(side: Side) -> tuple[tuple[list[float], list[float]], ...]:
    """For every angle ``(2n+1)/(n(n+1))·(πₙ ± τₙ)/√2``, over ``n``: with them ``S₁ ± S₂`` are plain sums."""
    towards = 1.0 if side == "corona" else -1.0
    table = []
    for k in range(ANGLES):
        mu = towards * math.cos(math.radians(k * STEP_DEG))
        before, pi = 0.0, 1.0
        plus, minus = [], []
        for n in range(1, MOST_TERMS + 1):
            tau = n * mu * pi - (n + 1) * before
            weight = (2 * n + 1) / (n * (n + 1)) / math.sqrt(2)
            plus.append(weight * (pi + tau))
            minus.append(weight * (pi - tau))
            before, pi = pi, ((2 * n + 1) * mu * pi - (n + 1) * before) / n
        table.append((plus, minus))
    return tuple(table)


def _scattered(side: Side, x: float, index: float) -> list[float]:
    """``|S₁|² + |S₂|²`` at every angle."""
    rows = _coefficients(x, index)
    terms = len(rows)
    sums = ([a + c for a, _, c, _ in rows], [b + d for _, b, _, d in rows])
    gaps = ([a - c for a, _, c, _ in rows], [b - d for _, b, _, d in rows])
    found = []
    for plus, minus in _angular(side):
        p, m = plus[:terms], minus[:terms]
        found.append(sum(math.sumprod(s, p) ** 2 for s in sums) + sum(math.sumprod(g, m) ** 2 for g in gaps))
    return found


def _tint(x: float, radius_um: float, spread: float, step: float) -> tuple[Rgb, Rgb]:
    """The light of all pairs of droplet and wavelength that make this ``x``, as the screen's three colours: as it is, and times ``λ²/(8π²)``."""
    plain, scaled = [0.0] * 3, [0.0] * 3
    offs = [REACH * (2 * k / (SIZES - 1) - 1) for k in range(SIZES)] if spread > 0 else [0.0]
    bells = [math.exp(-off * off / 2) for off in offs]
    for off, bell in zip(offs, bells, strict=True):
        nm = 2 * math.pi * radius_um * (1 + spread * off) * 1000 / x
        if not SEEN_NM[0] <= nm <= SEEN_NM[1]:
            continue
        # An even step in ln x is a step of λ·step in the wavelength.
        power = planck(nm, SUN_K) * bell / sum(bells) * nm * step
        for i, part in enumerate(linear_rgb([power * eye for eye in matching(nm)])):
            plain[i] += part
            scaled[i] += part * (nm / 1000) ** 2 / (8 * math.pi**2)
    return (plain[0], plain[1], plain[2]), (scaled[0], scaled[1], scaled[2])


def _smeared(rows: Sequence[Rgb]) -> tuple[Rgb, ...]:
    """The rings of every point of the Sun's disc, laid over each other."""
    points = [
        (
            SUN_RADIUS_DEG * out * math.cos(2 * math.pi * k / many),
            SUN_RADIUS_DEG * out * math.sin(2 * math.pi * k / many),
        )
        for out, many in SUN_POINTS
        for k in range(many)
    ]
    found = []
    for k in range(ANGLES):
        total = [0.0, 0.0, 0.0]
        for right, up in points:
            at = min(math.hypot(k * STEP_DEG + right, up) / STEP_DEG, ANGLES - 1.0)
            j = min(int(at), ANGLES - 2)
            for i in range(3):
                total[i] += rows[j][i] + (at - j) * (rows[j + 1][i] - rows[j][i])
        found.append((total[0] / len(points), total[1] / len(points), total[2] / len(points)))
    return tuple(found)


@lru_cache(maxsize=32)
def light(side: Side, radius_um: float, spread_pct: float) -> tuple[Rgb, ...]:
    """What a droplet sends at every angle, on average over the droplets: the screen's red, green and blue, square micrometres a steradian,
    the sunlight itself being white."""
    Setup(side=side, radius_um=radius_um, spread_pct=spread_pct)
    spread = spread_pct / 100
    around = 2 * math.pi * radius_um * 1000
    low, high = around * (1 - REACH * spread) / SEEN_NM[1], around * (1 + REACH * spread) / SEEN_NM[0]
    step = math.log(high / low) / STEPS
    white = [0.0] * 3
    rows = [[0.0] * 3 for _ in range(ANGLES)]
    for j in range(STEPS):
        x = low * math.exp((j + 0.5) * step)
        plain, scaled = _tint(x, radius_um, spread, step)
        for i in range(3):
            white[i] += plain[i]
        for row, sent in zip(rows, _scattered(side, x, index_at(around / x)), strict=True):
            for i in range(3):
                row[i] += scaled[i] * sent
    return _smeared([(r / white[0], g / white[1], b / white[2]) for r, g, b in rows])


def _redness(rgb: Rgb) -> float:
    parts = [max(0.0, part) for part in rgb]
    return parts[0] / sum(parts)


def rings(radius_um: float, rows: Sequence[Rgb]) -> list[float]:
    """Where red has the greatest share of the light, degrees from the middle: the red rings that stand out, from the inside."""
    share = [_redness(rgb) for rgb in rows]
    found = []
    for k in range(1, ANGLES - 1):
        if not (share[k] > share[k - 1] and share[k] >= share[k + 1]):
            continue
        valley = k
        while valley > 0 and share[valley - 1] <= share[valley]:
            valley -= 1
        # The top of the parabola through the three points.
        top = k + (share[k - 1] - share[k + 1]) / (2 * (share[k - 1] - 2 * share[k] + share[k + 1]))
        sought = SOUGHT_DEG_UM[0] <= top * STEP_DEG * radius_um <= SOUGHT_DEG_UM[1]
        if sought and share[k] - share[valley] >= LEAST_RISE:
            found.append(top * STEP_DEG)
    return found


def figures(setup: Setup) -> GloryFigures:
    rows = light(setup.side, setup.radius_um, setup.spread_pct)
    found = rings(setup.radius_um, rows)
    first = found[0] if found else None
    glory = setup.side == "glory"
    exposed = [max(row) for k, row in enumerate(rows) if k * STEP_DEG * setup.radius_um >= EXPOSED_DEG_UM[setup.side]]
    ahead = LENGTH_M * setup.seat_pct / 100
    return GloryFigures(
        rings_deg=tuple(found[:3]),
        count=len(found),
        detour_um=None if first is None else 2 * setup.radius_um * math.sin(math.radians(first)),
        ring_m=setup.cloud_m * math.tan(math.radians(first)) if glory and first is not None else None,
        nose_deg=math.degrees(math.atan(ahead / setup.cloud_m)) if glory else None,
        tail_deg=math.degrees(math.atan((LENGTH_M - ahead) / setup.cloud_m)) if glory else None,
        exposure=max(exposed),
    )
