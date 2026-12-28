"""The drop that jumps back (the page ``dropjet``): a drop 2.7 mm across falls into a deep pool of the same liquid, digs a crater, and as the
crater falls shut a jet shoots up from its middle and throws a drop off its tip. The Worthington jet, after the man who first photographed it.

**The fall** (:func:`impact_ms`). Quadratic drag with the end speed that G.-J. Michon, C. Josserand and T. Séon give for their drop, 8.9 m/s
("Jet dynamics post drop impact on a deep pool", Physical Review Fluids 2, 023601, 2017, doi:10.1103/PhysRevFluids.2.023601, read in the
authors' copy). Ethanol's end speed is that one times the root of its density: the same drop shape is assumed.

**The crater** (:func:`crater_mm`, :func:`opening_ms`). V. Lherm and R. Deguen ("Velocity field and cavity dynamics in drop impact
experiments", arXiv:2305.03709): the energy of a hemispherical hole in the liquid, ``π·ρ·g·R⁴/4``, is the share Φ of the drop's energy, with
``Φ = Fr^−0.156`` fitted, ``Fr = V²/(g·r)`` by the drop's *radius*. Between, the same energy drives the walls: ``t`` runs with
``∫ sin(θ)^(1/4) dθ``, where ``sin θ = (R/R_max)²``, which is their beta function written out. They neglect the new surface's own energy
and fitted Φ at ``Fr`` and Weber numbers ``We = ρV²r/σ`` of 100 to 1000. For this drop in water We = 100 is a fall of about 28 cm: from less
high the crater comes out too large, by much where no jet forms (from 1 cm the surface alone would take more than the drop has). There,
and below their Froude numbers, :func:`figures` gives no share of the energy. Michon and others cite a quarter from older work.

**The jet** (:func:`jet_shares`). No short formula gives it. The page follows what Michon and others measured: the speed of the jet's tip as it
passes the pool's level, in shares of the drop's speed, their figure 4(a) for water and 7(a) for ethanol, and the first drop's radius in
shares of the fallen drop's, figure 4(b). The points were read off the paper's own vector drawing; each knot here is a group's middle Froude
number with the least, the middle and the greatest value. Their regimes for water: no jet below a Froude number of 60 (by the *diameter*),
slow jets to 90, needles to 210, then jets of the whole crater. Ethanol's bounds are read off figure 7 for this page, from few points.

**The rule** (:func:`rule_ms`). For the last regime they find ``V_jet ∝ √(γ/(ρ·D))``, whatever the height and the viscosity. The factor 8 is
this page's: the middle of the points between Froude 300 and 650 is 8.3 for water and 7.4 for ethanol. Their figure 7(b) shows about 6
instead; that agrees with their own figures 4(a) and 7(a) only if it was drawn with the drop's radius, √2 less. The speeds of a photo series
in the same paper (figure 3d) agree with 4(a), and so does this module.

**Drawn, not found out** (:func:`moment`): the crater closes as it opened, backwards, until the jet starts at 1.5 opening times (Lherm and
Deguen see it from about there); the tip then runs from the crater's floor to the level at the measured speed, and above it only gravity
brakes it. Left out: the crown, the bubble that some needles leave below, the waves on the crater, the thread's pull on the drop, the air's
on the droplets, craters that close into a dome, and other sizes of drop: nobody's numbers here cover them.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81
#: Across the falling drop, mm: the only size measured.
DROP_MM = 2.7
#: What a water drop of that size ends up falling at, m/s (Michon and others).
END_WATER_MS = 8.9
#: Density, kg/m³, and surface tension, N/m (Michon and others).
LIQUIDS: dict[str, tuple[float, float]] = {"water": (1000.0, 0.072), "ethanol": (780.0, 0.022)}
#: The fall, cm: the page's ends. Nothing was measured below 8 cm in water, and the ethanol's points end near 95 cm.
HEIGHT_CM = (1.0, 100.0)
#: The fall that gives the needles, cm, by liquid: where the middle of the points is highest.
NEEDLE_CM = {"water": 22.0, "ethanol": 5.5}

#: Froude numbers, by the drop's diameter, where slow jets, needles and crater jets begin.
REGIMES: dict[str, tuple[float, float, float]] = {"water": (60.0, 90.0, 210.0), "ethanol": (18.0, 25.0, 80.0)}
#: The jet's speed at the level in shares of the drop's: Froude number, least, middle, greatest.
JETS: dict[str, tuple[tuple[float, float, float, float], ...]] = {
    "water": (
        (59.0, 0.10, 0.13, 0.19),
        (72.0, 0.21, 0.47, 1.32),
        (84.0, 0.28, 0.49, 1.79),
        (98.0, 0.37, 0.51, 1.57),
        (112.0, 0.33, 0.50, 1.93),
        (128.0, 0.80, 2.34, 3.55),
        (147.0, 0.87, 2.43, 3.07),
        (162.0, 1.28, 2.50, 3.23),
        (175.0, 1.42, 1.64, 2.53),
        (183.0, 0.71, 0.97, 3.04),
        (200.0, 0.67, 1.05, 1.88),
        (224.0, 0.60, 0.74, 1.77),
        (244.0, 0.49, 0.65, 0.84),
        (264.0, 0.46, 0.53, 0.60),
        (285.0, 0.48, 0.55, 0.64),
        (327.0, 0.44, 0.48, 0.53),
        (377.0, 0.41, 0.44, 0.53),
        (424.0, 0.39, 0.42, 0.46),
        (472.0, 0.29, 0.34, 0.42),
        (524.0, 0.29, 0.34, 0.40),
        (580.0, 0.22, 0.29, 0.33),
        (620.0, 0.15, 0.24, 0.29),
        (680.0, 0.23, 0.26, 0.35),
    ),
    "ethanol": (
        (16.0, 0.00, 0.21, 0.30),
        (26.0, 0.40, 1.05, 1.70),
        (42.0, 0.69, 2.31, 3.92),
        (55.0, 0.53, 0.86, 1.19),
        (64.0, 0.54, 0.81, 2.31),
        (90.0, 0.64, 0.77, 0.80),
        (120.0, 0.62, 0.65, 0.73),
        (152.0, 0.52, 0.60, 0.72),
        (182.0, 0.50, 0.55, 0.65),
        (238.0, 0.31, 0.38, 0.64),
        (290.0, 0.32, 0.41, 0.43),
        (354.0, 0.20, 0.26, 0.28),
        (437.0, 0.19, 0.22, 0.24),
        (524.0, 0.14, 0.21, 0.22),
        (572.0, 0.13, 0.20, 0.22),
    ),
}
#: The first drop's radius in shares of the fallen one's, water only: Froude number, middle.
DROPS: tuple[tuple[float, float], ...] = (
    (98.0, 0.27),
    (113.0, 0.33),
    (129.0, 0.06),
    (145.0, 0.04),
    (161.0, 0.04),
    (175.0, 0.05),
    (183.0, 0.18),
    (200.0, 0.13),
    (224.0, 0.31),
    (244.0, 0.40),
    (264.0, 0.55),
    (287.0, 0.56),
    (325.0, 0.61),
    (378.0, 0.60),
    (420.0, 0.63),
    (472.0, 1.07),
    (524.0, 0.89),
    (581.0, 1.31),
    (620.0, 1.53),
    (680.0, 1.55),
)

#: The energy's fit and the walls' share of the flow's energy (Lherm and Deguen).
PHI_POWER = -0.156
XI = 0.34
#: The least Froude number, by the drop's radius, that the fit was made for, rounded.
FITTED_FROM = 100.0
#: The jet starts this many opening times after the impact.
JET_FROM = 1.5
#: The rule's factor, rounded between the two liquids' points.
RULE = 8.0
#: The picture reaches this far above the level, mm.
VIEW_MM = 22.0
#: Steps of the angle in the crater's clock.
CLOCK_STEPS = 400


@dataclass(frozen=True)
class Setup:
    """The fall, cm, from the drop's start to the level, and the liquid of drop and pool."""

    height_cm: float = 50.0
    liquid: str = "water"

    def __post_init__(self) -> None:
        if self.liquid not in LIQUIDS:
            raise ValueError("liquid must be water or ethanol")
        if not HEIGHT_CM[0] <= self.height_cm <= HEIGHT_CM[1]:
            raise ValueError("height_cm must be 1 to 100")


@dataclass(frozen=True)
class DropjetFigures:
    """What the page shows of one drop. ``None`` where there is no jet, or nothing was measured."""

    impact_ms: float
    froude: float
    #: ``none``, ``slow``, ``needle`` or ``cavity``.
    regime: str
    crater_mm: float
    #: ``None`` where no jet forms or the fit does not reach: the crater is only a rough one there.
    crater_pct: float | None
    opening_ms: float
    jet_ms: float
    jet_low_ms: float
    jet_high_ms: float
    #: The jet's speed over the drop's.
    times: float
    rule_ms: float
    #: Across the first drop off the tip.
    drop_mm: float | None
    #: Its energy of motion in per cent of the fallen drop's.
    drop_pct: float | None
    #: How high it would get if only gravity braked it; not for needles, whose droplets the air stops.
    rise_cm: float | None
    #: The jet's start and the picture's end, ms after the impact.
    jet_from_ms: float
    end_ms: float


@dataclass(frozen=True)
class Moment:
    """The scene at one time: the falling drop's middle above the level, the crater's radius and the jet's tip, mm."""

    falling_mm: float | None
    crater_mm: float
    tip_mm: float | None


def impact_ms(setup: Setup) -> float:
    """The drop's speed at the level, m/s."""
    end = END_WATER_MS * math.sqrt(LIQUIDS[setup.liquid][0] / LIQUIDS["water"][0])
    return end * math.sqrt(-math.expm1(-2 * G * setup.height_cm / 100 / end**2))


def _between(knots: tuple[tuple[float, ...], ...], at: float) -> tuple[float, ...]:
    """The knots' values at ``at``, straight between them, held beyond the ends."""
    k = bisect_right([knot[0] for knot in knots], at)
    if k == 0:
        return knots[0][1:]
    if k == len(knots):
        return knots[-1][1:]
    low, high = knots[k - 1], knots[k]
    share = (at - low[0]) / (high[0] - low[0])
    return tuple(a + share * (b - a) for a, b in zip(low[1:], high[1:], strict=True))


def jet_shares(liquid: str, froude: float) -> tuple[float, ...]:
    """The jet's least, middle and greatest speed in shares of the drop's; naught where no jet forms."""
    return _between(JETS[liquid], froude) if froude >= REGIMES[liquid][0] else (0.0, 0.0, 0.0)


def rule_ms(liquid: str) -> float:
    """The crater jet's speed by the rule, m/s."""
    density, tension = LIQUIDS[liquid]
    return RULE * math.sqrt(tension / (density * DROP_MM / 1000))


def _clock() -> tuple[float, ...]:
    """The time to each step of the angle, from naught to a right angle, by the midpoints; its last is the whole."""
    step = math.pi / 2 / CLOCK_STEPS
    times = [0.0]
    for k in range(CLOCK_STEPS):
        times.append(times[-1] + step * math.sin((k + 0.5) * step) ** 0.25)
    return tuple(times)


CLOCK = _clock()


def crater_share(opened: float) -> float:
    """The crater's radius in shares of its largest, ``opened`` opening times after the impact; closing is opening backwards."""
    if not 0 < opened < 2:
        return 0.0
    due = (opened if opened <= 1 else 2 - opened) * CLOCK[-1]
    k = min(bisect_right(CLOCK, due) - 1, CLOCK_STEPS - 1)
    angle = (k + (due - CLOCK[k]) / (CLOCK[k + 1] - CLOCK[k])) * math.pi / 2 / CLOCK_STEPS
    return math.sqrt(math.sin(angle))


def _regime(liquid: str, froude: float) -> str:
    return ("none", "slow", "needle", "cavity")[bisect_right(REGIMES[liquid], froude)]


def figures(setup: Setup) -> DropjetFigures:
    """Everything the page shows of one drop."""
    speed = impact_ms(setup)
    radius = DROP_MM / 2000
    by_radius = speed**2 / (G * radius)
    froude = by_radius / 2
    regime = _regime(setup.liquid, froude)
    phi = by_radius**PHI_POWER
    crater = radius * (8 / 3 * phi * by_radius) ** 0.25
    # The whole of the clock is half of the source's beta function, B(1/2, 5/8).
    opening = CLOCK[-1] * math.sqrt(XI * crater / G)
    low, middle, high = (share * speed for share in jet_shares(setup.liquid, froude))
    thrown = _between(DROPS, froude)[0] if setup.liquid == "water" and froude >= DROPS[0][0] else None
    jet_from = JET_FROM * opening
    end = 2 * opening
    if middle > 0:
        top = VIEW_MM / 1000
        climbs = middle**2 / (2 * G)
        above = (middle - math.sqrt(middle**2 - 2 * G * top)) / G if climbs > top else middle / G
        end = max(end, jet_from + crater * crater_share(JET_FROM) / middle + above)
    return DropjetFigures(
        impact_ms=speed,
        froude=froude,
        regime=regime,
        crater_mm=1000 * crater,
        crater_pct=100 * phi if regime != "none" and by_radius >= FITTED_FROM else None,
        opening_ms=1000 * opening,
        jet_ms=middle,
        jet_low_ms=low,
        jet_high_ms=high,
        times=middle / speed,
        rule_ms=rule_ms(setup.liquid),
        drop_mm=None if thrown is None else thrown * DROP_MM,
        drop_pct=None if thrown is None else 100 * thrown**3 * (middle / speed) ** 2,
        rise_cm=100 * middle**2 / (2 * G) if regime in ("slow", "cavity") else None,
        jet_from_ms=1000 * jet_from,
        end_ms=1000 * end,
    )


def moment(shown: DropjetFigures, t_ms: float) -> Moment:
    """The scene ``t_ms`` after the impact, before it with a minus; metres a second are millimetres a millisecond."""
    if t_ms < 0:
        return Moment(-shown.impact_ms * t_ms, 0.0, None)
    crater = shown.crater_mm * crater_share(t_ms / shown.opening_ms)
    since = t_ms - shown.jet_from_ms
    if shown.jet_ms <= 0 or since < 0:
        return Moment(None, crater, None)
    tip = shown.jet_ms * since - shown.crater_mm * crater_share(JET_FROM)
    if tip > 0:
        above = tip / shown.jet_ms
        tip -= G * above**2 / 2000
    return Moment(None, crater, tip)
