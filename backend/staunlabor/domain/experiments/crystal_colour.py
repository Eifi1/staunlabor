"""Why the ruby is red (the page ``ruby``): one aluminium atom in a hundred swapped for chromium colours a clear crystal, red in
corundum and green in beryl, since the oxygen round the chromium sets which light it takes.

**The two bands** (:func:`bands_ev`). A chromium ion ``Cr³⁺`` with six oxygen neighbours has three electrons in its d shell. The
neighbours split that shell by the energy ``Δ`` (the crystal field, 10Dq), and light lifts an electron in two broad bands. The first
lies at ``Δ`` itself; the second at ``E = 7.5B + 1.5Δ − ½·√(225B² + Δ² − 18BΔ)``, ``B`` Racah's
number for how the electrons push each other (W. Euler, University of Rhode Island, CHM 501, lecture 15). Used: ``Δ = 2.23 eV`` in ruby and ``2.05 eV`` in emerald (webexhibits.org, "Causes of Color", after K. Nassau) and
``B = 0.080 eV``, this page's own number, chosen so that ruby's second band stands near its measured 409 nm, and the same in both. That
gives 556 and 406 nm in ruby, 605 and 434 nm in emerald; an emerald from Afghanistan has them at 605 and 434 nm (Caltech, GRR 3570).

**How strongly and how broadly** (:func:`taking`). E. V. Dubinsky, J. Stone-Sundberg and J. L. Emmett (Gems & Gemology 56, 2020, 2)
measured ruby's cross section on crystals with a known amount of chromium: ``1.62·10⁻¹⁹ cm²`` at the peak of the band near 560 nm,
the light along the crystal's axis. Their curve (as Emmett gave it to the Caltech mineral spectroscopy server) has the violet band as
high within 2 %. Each band is drawn as two halves of bell curves in energy, steeper towards the red than towards the violet; the four
half widths are this page's fit to that curve, within some hundredths of the peak.

**The colour** (:func:`figures`). ``T = exp(−n·d·σ)``: ``n`` chromium ions a cm³, the crystal ``d`` thick. The share of the aluminium
places that hold chromium times the places a cm³: ``4.71·10²²`` in corundum (five atoms to ``1.178·10¹⁷`` a cm³ and ppm, two of them
aluminium), ``6.2·10²¹`` in beryl (density 2.76, molar mass 537.5). The lamp's light after that becomes a colour by :mod:`colour`.

**What it leaves out.** That the field differs between two crystals is taken from measurement, not worked out: the chromium's
distance to the oxygen is the same in both within 0.01 Å, so the old explanation by distance does not hold, and the ions further
away matter (García-Lastra and others, arXiv 0805.3186). Emerald gets ruby's strength and widths, though its own bands are
broader. The crystals' second direction, in which both take other light; the red glow at 694 nm, which makes a real ruby redder;
the narrow lines; iron and vanadium; chromium so dense that the field itself weakens; every reflection in a cut stone.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, on_screen, seen, tristimulus

#: Planck's constant times the speed of light, eV·nm.
HC_EV_NM = 1239.841984
#: Racah's B in ruby, eV, and the cross section at a band's peak, cm².
RACAH_B_EV = 0.080
CROSS_SECTION_CM2 = 1.62e-19
#: Each band's half widths at half its height, eV: towards the red, towards the violet.
FIRST_HALF_EV = (0.108, 0.187)
SECOND_HALF_EV = (0.155, 0.244)
#: The field in each crystal, eV, and its aluminium places a cm³.
HOST_FIELD_EV = {"corundum": 2.23, "beryl": 2.05}
PLACES_CM3 = {"corundum": 4.712e22, "beryl": 6.18e21}
#: The lamps as glowing bodies, K: daylight and a light bulb.
LAMPS_K = {"daylight": 6500.0, "bulb": 2856.0}
#: From here on the page calls light yellow to red, nm.
RED_FROM_NM = 580
#: The colours' names by hue on the screen, degrees up to which each holds, and how grey is hardly coloured, how dark almost black, %.
TONES = (
    (20.0, "red"),
    (170.0, "green"),
    (195.0, "teal"),
    (228.0, "blue"),
    (285.0, "violet"),
    (320.0, "purple"),
    (345.0, "crimson"),
)
FAINT = 0.08
DARK_PCT = 1.0
#: The page's bounds: the field, eV, the chromium on a thousand aluminium places, the thickness, mm.
FIELD_EV = (1.95, 2.35)
PER_THOUSAND = (0.0, 20.0)
THICK_MM = (1.0, 10.0)


@dataclass(frozen=True)
class Stone:
    #: The crystal, the field round its chromium, how many of a thousand aluminium places hold chromium, the way through it, the lamp.
    host: str = "corundum"
    field_ev: float = 2.23
    per_thousand: float = 10.0
    thick_mm: float = 5.0
    light: str = "daylight"

    def __post_init__(self) -> None:
        if self.host not in PLACES_CM3:
            raise ValueError("the crystal is corundum or beryl")
        if self.light not in LAMPS_K:
            raise ValueError("the light is daylight or a bulb")
        for value, (low, high), what in (
            (self.field_ev, FIELD_EV, "the field is 1.95 to 2.35 eV"),
            (self.per_thousand, PER_THOUSAND, "chromium holds 0 to 20 of a thousand places"),
            (self.thick_mm, THICK_MM, "the crystal is 1 to 10 mm thick"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


def bands_ev(field_ev: float) -> tuple[float, float]:
    """Where the two bands stand, eV: at ``Δ``, and at the lower ``⁴T₁``."""
    b = RACAH_B_EV
    root = math.sqrt(225 * b * b + field_ev * field_ev - 18 * b * field_ev)
    return field_ev, 7.5 * b + 1.5 * field_ev - root / 2


def _bell(energy: float, peak: float, halves: tuple[float, float]) -> float:
    """A band's height at ``energy``, 1 at its peak: half a bell curve on each side."""
    off = (energy - peak) / (halves[0] if energy < peak else halves[1])
    return math.exp(-math.log(2) * off * off)


def taking(nm: float, field_ev: float) -> float:
    """How strongly chromium takes light of ``nm``, as a share of a band's peak."""
    energy = HC_EV_NM / nm
    first, second = bands_ev(field_ev)
    return _bell(energy, first, FIRST_HALF_EV) + _bell(energy, second, SECOND_HALF_EV)


def depth(stone: Stone) -> float:
    """``n·d·σ`` at a band's peak: how many times the light falls to 1/e on its way."""
    ions_cm3 = PLACES_CM3[stone.host] * stone.per_thousand / 1000
    return ions_cm3 * (stone.thick_mm / 10) * CROSS_SECTION_CM2


def passing(field_ev: float, thick: float) -> list[float]:
    """The share of each of :data:`WAVELENGTHS_NM` that comes through a crystal whose :func:`depth` is ``thick``."""
    return [math.exp(-thick * taking(nm, field_ev)) for nm in WAVELENGTHS_NM]


def colour(field_ev: float, thick: float, light: str) -> tuple[float, float, float]:
    """The light through the crystal as linear red, green and blue, 1 each for the lamp itself."""
    return seen(lamp(LAMPS_K[light]), passing(field_ev, thick))


def tone(field_ev: float, thick: float, light: str, bright_pct: float) -> str:
    """The name of the crystal's colour as the screen shows it, by its hue; "clear" or "dark" where it has hardly any."""
    if bright_pct < DARK_PCT:
        return "dark"
    rgb = on_screen(colour(field_ev, thick, light))
    low, high = min(rgb), max(rgb)
    if high - low < FAINT * high:
        return "clear"
    top = rgb.index(high)
    hue = (60 * (2 * top + (rgb[(top + 1) % 3] - rgb[(top + 2) % 3]) / (high - low))) % 360
    return next((name for to, name in TONES if hue < to), "red")


def _bright(power: Sequence[float]) -> float:
    return tristimulus(power)[1]


@dataclass(frozen=True)
class StoneFigures:
    #: Where the two bands take most, nm, and the light between them that passes best.
    first_nm: float
    second_nm: float
    window_nm: int
    #: How many times the light falls to 1/e at a band's peak.
    depth: float
    #: How bright the stone is, % of the lamp; how much of that brightness is yellow to red light, %, and how much of the lamp's.
    bright_pct: float
    red_pct: float
    lamp_red_pct: float
    #: The colour's name.
    tone: str


def figures(stone: Stone) -> StoneFigures:
    """The page's numbers for ``stone``."""
    first, second = (HC_EV_NM / energy for energy in bands_ev(stone.field_ev))
    between = range(math.ceil(second), math.floor(first) + 1)
    source = lamp(LAMPS_K[stone.light])
    thick = depth(stone)
    through = [s * f for s, f in zip(source, passing(stone.field_ev, thick), strict=True)]

    def red_pct(power: Sequence[float]) -> float:
        return (
            100
            * _bright([p if nm >= RED_FROM_NM else 0.0 for nm, p in zip(WAVELENGTHS_NM, power, strict=True)])
            / _bright(power)
        )

    bright_pct = 100 * _bright(through) / _bright(source)
    return StoneFigures(
        first_nm=first,
        second_nm=second,
        window_nm=min(between, key=lambda nm: taking(nm, stone.field_ev)),
        depth=thick,
        bright_pct=bright_pct,
        red_pct=red_pct(through),
        lamp_red_pct=red_pct(source),
        tone=tone(stone.field_ev, thick, stone.light, bright_pct),
    )
