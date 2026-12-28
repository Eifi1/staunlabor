"""Where the soap bubble turns black (the page ``bubblecolours``): a soap film drains, its bands of colour slide down, and
at the top, where it is far thinner than a wave of light, it reflects next to nothing.

**The light a film sends back** (:func:`share`). Light is reflected at the front of the film, from air into water, and at
its back, from water into air. The first turns the wave over, the second does not (Wikipedia, "Thin-film interference",
its soap bubble: ``2·n·d·cos θ₂ = (m − ½)·λ`` is bright, ``m·λ`` dark). With Fresnel's amplitude ``r`` at one face and every
further reflection added up, ``R = 4r²·sin²(δ/2)/((1 − r²)² + 4r²·sin²(δ/2))``, ``δ = 4π·n·d·cos θ₂/λ``, the mean of the two
polarisations; as ``newton_rings.py`` has it for a gap between glasses. For the page's comparison ``both_turned`` lets the back
turn the wave over as well: ``sin²`` becomes ``cos²`` and the thinnest film is the brightest. That is a thought, not a film.

**The colour** (:func:`colour`): that share of daylight (a body at 5778 K) at every wavelength, seen by :mod:`colour`.
Brightness is relative to the most one wavelength can send back at right angles, 7.8 % (:func:`most`).

**How thick, where and when** (:func:`thickness_nm`). A. Monier and others, "Self-similar and Universal Dynamics in Drainage
of Mobile Soap Films" (arXiv 2401.03931v2, 2024), filmed flat vertical films 5 to 30 mm tall. A line of one thickness ``h``
slides down as ``z/H = f(t/T(h))``, ``T ∝ h^(−n)``, the same ``f`` for all. Used here: ``n = 0.72``, their film 16 mm wide and
25 mm tall, and ``T = 10 s`` at 1 µm, their text's "10 s measured in the present study". ``f(u) = 1/(1 + u^p/4)`` with ``p = 2.5``
is this page's own curve through their figures 3b and 5a, within some 0.03 of the height; it keeps their 0.8 at ``u = 1``.
Their printed ``κ = 2.4·10⁻⁴`` would give 5 s at 1 µm, while their own plot has some 13 s: not used.

**What is black.** Newton watched soap bubbles under a glass (*Opticks*, book II, part I, observations 17 to 19) and gave
the thickness of water for each colour (part II, the table; :data:`NEWTON`), in millionths of an inch. His "beginning of
black", 1½ or 38 nm, is where the page lets the film go black: where it would drain to less, it is drawn as a Newton black
film of 4 nm (Wikipedia, "Soap film": "sharp-edged black spots", 50 or 4 nm). That a film snaps thin has its reason in the
pull between its faces (UNSW Physclips, "Thin film interference and reflections"); at which thickness it does so is assumed.

**What it leaves out.** That a bubble is no flat film in a frame: its pace is borrowed. The wind, the swirls and the thin
patches that rise from the edge; evaporation; bursting, which may come at any time; the soap's own skins, a molecule thick each.
The bubble's far wall, whose light would add to the near one's. Water's index is 1.333 for every colour.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, seen

#: Water's refractive index, and daylight as a glowing body, K.
INDEX = 1.333
DAYLIGHT_K = 5778.0
#: The black film and the thickest, nm: a Newton black film (Wikipedia, "Soap film"), and "a few microns" at the start.
BLACK_FILM_NM = 4.0
THICKEST_NM = 4000.0
#: The drainage: T at 1 µm, s; n; the curve's power.
MICRON_S = 10.0
POWER_N = 0.72
CURVE_P = 2.5
#: Newton's thickness of water for a colour, millionths of an inch: the order, the colour, the thickness.
INCH_NM = 0.0254
NEWTON: tuple[tuple[int, str, float], ...] = (
    (1, "black", 3 / 8),
    (1, "dark", 3 / 2),
    (1, "blue", 9 / 5),
    (1, "white", 31 / 8),
    (1, "yellow", 16 / 3),
    (1, "orange", 6.0),
    (1, "red", 27 / 4),
    (2, "violet", 67 / 8),
    (2, "indigo", 77 / 8),
    (2, "blue", 21 / 2),
    (2, "green", 35 / 3),
    (2, "yellow", 61 / 5),
    (2, "orange", 13.0),
    (2, "red", 55 / 4),
    (2, "scarlet", 59 / 4),
    (3, "purple", 63 / 4),
    (3, "indigo", 116 / 7),
    (3, "blue", 351 / 20),
    (3, "green", 189 / 10),
    (3, "yellow", 61 / 3),
    (3, "red", 87 / 4),
)
#: Newton's "beginning of black", nm: a film that would drain to less is black.
BLACK_NM = 1500 * INCH_NM
#: The green light the page counts with, nm.
GREEN_NM = 550.0
#: The page's bounds: the time, s; the spot's height, a share of the bubble's; how steeply one looks down, degrees.
TIME_S = (1.0, 300.0)
SPOT = (0.0, 1.0)
VIEW_DEG = (0.0, 90.0)


@dataclass(frozen=True)
class Bubble:
    #: Seconds since the film was made, the height looked at, and how steeply from above one looks.
    time_s: float = 40.0
    spot: float = 0.8
    view_deg: float = 25.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.time_s, TIME_S, "the film is 1 to 300 seconds old"),
            (self.spot, SPOT, "the spot is between the foot and the top"),
            (self.view_deg, VIEW_DEG, "one looks from the side, from above or in between"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


def inside_cos(slant_cos: float) -> float:
    """``cos θ₂`` in the film for light that meets it at ``cos θ₁``: Snell's law."""
    return math.sqrt(1 - (1 - slant_cos * slant_cos) / INDEX**2)


def share(thick_nm: float, nm: float, slant_cos: float = 1.0, both_turned: bool = False) -> float:
    """``R``: the share of the light at ``nm`` that a film ``thick_nm`` thick sends back, met at ``cos θ₁ = slant_cos``."""
    if not (math.isfinite(thick_nm) and thick_nm >= 0 and nm > 0 and 0 <= slant_cos <= 1):
        raise ValueError("a film is naught or more thick and met from the front")
    inner = inside_cos(slant_cos)
    half = 2 * math.pi * INDEX * thick_nm * inner / nm
    wave = math.cos(half) ** 2 if both_turned else math.sin(half) ** 2
    total = 0.0
    for r in (
        (slant_cos - INDEX * inner) / (slant_cos + INDEX * inner),
        (INDEX * slant_cos - inner) / (INDEX * slant_cos + inner),
    ):
        part = 4 * r * r * wave
        rest = (1 - r * r) ** 2
        # Straight along the film (r² = 1) everything is sent back, whatever its thickness.
        total += part / (rest + part) if rest > 0 else 1.0
    return total / 2


def most() -> float:
    """``4r²/(1 + r²)²``: the most a film sends back at right angles, the two waves in step."""
    r = (INDEX - 1) / (INDEX + 1)
    return 4 * r * r / (1 + r * r) ** 2


def colour(thick_nm: float, slant_cos: float = 1.0, both_turned: bool = False) -> tuple[float, float, float]:
    """The film's light under a white sky as linear red, green and blue: 1 for :func:`most` at every wavelength."""
    top = most()
    return seen(lamp(DAYLIGHT_K), [share(thick_nm, nm, slant_cos, both_turned) / top for nm in WAVELENGTHS_NM])


def brightness(thick_nm: float) -> float:
    """The film's brightness to the eye at right angles, 1 for :func:`most` at every wavelength: sRGB's weights."""
    r, g, b = colour(thick_nm)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def slid(place: float) -> float:
    """``f⁻¹``: how many ``T(h)`` it takes a line of one thickness to slide down to ``place``, a share of the height."""
    if place <= 0:
        return math.inf
    return (4 * (1 - place) / place) ** (1 / CURVE_P)


def thickness_nm(time_s: float, place: float) -> float:
    """``h(z, t)``: the film's thickness at ``place``, at most the thickest; the black film's where it would be under
    :data:`BLACK_NM`."""
    thick = 1000 * (MICRON_S * slid(place) / time_s) ** (1 / POWER_N)
    return BLACK_FILM_NM if thick < BLACK_NM else min(THICKEST_NM, thick)


def height_of(thick_nm: float, time_s: float) -> float:
    """``f(t/T(h))``: how high the line of thickness ``thick_nm`` stands, a share of the height."""
    u = time_s / (MICRON_S * (1000 / thick_nm) ** POWER_N)
    return 1 / (1 + u**CURVE_P / 4)


def newton_index(thick_nm: float) -> int:
    """Which of :data:`NEWTON`'s colours is nearest in thickness; -1 where the film is thicker than his third order."""
    parts = thick_nm / (1000 * INCH_NM)
    if parts > 23:
        return -1
    return min(range(len(NEWTON)), key=lambda k: abs(NEWTON[k][2] - parts))


@dataclass(frozen=True)
class BubbleFigures:
    #: The spot: its thickness, what it sends back of green light (550 nm), %, its brightness of the brightest, Newton's colour.
    thick_nm: float
    green_pct: float
    bright: float
    newton: int
    #: How far down the film is black: the edge's height.
    black_from: float
    #: When that edge reaches the spot, s; None at the foot, which it never reaches.
    black_at_s: float | None
    #: The way the wave from the back is longer, 2nh, nm.
    detour_nm: float


def figures(bubble: Bubble) -> BubbleFigures:
    """The page's numbers for ``bubble``."""
    thick = thickness_nm(bubble.time_s, bubble.spot)
    when = MICRON_S * (1000 / BLACK_NM) ** POWER_N * slid(bubble.spot)
    return BubbleFigures(
        thick_nm=thick,
        green_pct=100 * share(thick, GREEN_NM),
        bright=brightness(thick),
        newton=newton_index(thick),
        black_from=height_of(BLACK_NM, bubble.time_s),
        black_at_s=when if math.isfinite(when) else None,
        detour_nm=2 * INDEX * thick,
    )
