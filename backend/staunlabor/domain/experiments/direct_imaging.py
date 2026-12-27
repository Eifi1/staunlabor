"""The planet in its star's glare (the page ``hiddenplanet``): when a telescope's picture shows a planet of another star, and what
the disc that covers the star does about it.

Everything but the third planet's measures is from W. A. Traub and B. R. Oppenheimer, "Direct Imaging of Exoplanets", in S. Seager
(ed.), *Exoplanets* (2010), whose equations are named by their numbers.

**How faint** (:func:`_shares`). A planet beside its star, half of it lit (the phase law ``1/π``), sends back ``p/π·(r/a)²`` of the
star's light (14, 15); it glows by itself, both bodies taken as black, with ``B(T)·r²/(B(T_s)·r_s²)`` of it (22).

**How close**. The angle is the distance from the star over the distance from us (12), with the planet at its widest. It is counted in
*widths* ``λ/D``, wavelength over the telescope's diameter: a star's image does not get smaller than that.

**The glare** (:func:`_glare`). Round a star's image lie rings (61): ``(2·J₁(x)/x)²``, ``x = π·q`` at ``q`` widths. The page reckons with
their crests, ``8/(π·x³)``, not with the dark gaps between them.

**The disc** (:func:`_through`). A band-limited mask, ``c·(1 − sin(u)/u)`` in amplitude (78): dark in the middle, wholly clear at
4.9 widths, and further out swinging, less and less, about ``c²``, two thirds of the light. With a
stop behind it that leaves the inner ``s`` of the mirror's width it takes a point-like star's light away wholly, and lets a planet's
through times the mask's value where the planet stands: both exact for a band-limited mask. The mask here lets half of the light by
at 3 widths, between the theoretical 2 and the demonstrated 4 of the source's table 2; that sets ``s``.

**The ripples** (:func:`_ripple`). A mirror that is not quite even bends the wave; each ripple throws a pair of faint copies of the star to
either side (113), which look like planets. With a mirror corrected by ``N × N`` pushers the mean of them all over the star is
``π·(4h/(N·λ))²`` (124), ``h`` the wave's root mean square error. The stop makes them ``1/s²`` times as strong beside a planet's light.

**The picture** (:func:`picture`) is the sum of the star's rings (without the disc), one copy of the star per whole width with phases drawn
once, and the planet: its mean is equation 124. It is exposed so that the planet, were it not covered, is just white.

**The rule**: a planet counts as seen when it is ten times as bright as the mean rest of the star's light at its place, and, with the
disc, when at least half of its light passes. Chosen here: a speckle ten times the mean has the chance ``e⁻¹⁰``.

**What it leaves out**: the air (the telescope stands in space), the star's own size and any trembling of the pointing, how many
particles of light arrive, the telescope's own warmth in the infrared, dust round the other star, a band of colours instead of one,
and the comparing of many pictures by which real planets are found *under* the speckles.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.star_twinkling import airy

PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299792458.0
BOLTZMANN_J_K = 1.380649e-23
AU_M = 149597870700.0
LIGHT_YEAR_M = 9460730472580800.0
ARCSEC = math.pi / 648000
#: The disc lets half of the light by at so many widths, and ``u`` there: ``c·(1 − sin(u)/u) = √½``.
INNER = 3.0
HALF_U = 2.748706823577077
#: One over the mask's ``c``: the most that ``1 − sin(u)/u`` reaches.
MOST_SINC = 1.2172336282112217
#: The share of the mirror's width that the stop behind the disc leaves.
STOP = 1 - HALF_U / (math.pi * INNER)
#: Pushers in a row behind the mirror.
PUSHERS = 64
#: From here on the star's image has a dark ring between itself and the planet's.
APART = 1.22
#: So many times the rest of the star's light a planet has to have.
CLEAR = 10.0
#: The picture: widths across, pixels to a width, how far a copy of the star is drawn, and how far from the middle the planet may go.
WINDOW = 24
FINE = 4
REACH = 4
EDGE = 8
#: Where in a pixel the star's rings are taken, widths from its middle: they are as fine as four pixels, and one point a pixel would
#: draw dots where a dark gap happens to be met.
WITHIN = tuple((dx / (4 * FINE), dy / (4 * FINE)) for dx in (-1, 1) for dy in (-1, 1))
SEED = 767
TELESCOPE_M = (1.0, 40.0)
WAVE_UM = (0.4, 20.0)
DISTANCE_LY = (10.0, 150.0)
ROUGH_NM = (0.005, 20.0)

PlanetName = Literal["earth", "jupiter", "young"]
Disc = Literal["off", "on"]
State = Literal["merged", "glare", "covered", "ripple", "seen"]


@dataclass(frozen=True)
class Planet:
    """A planet and its star: the distance between them, the planet's radius, its reflectance (geometric albedo) and temperature,
    the star's radius and temperature."""

    apart_au: float
    radius_m: float
    albedo: float
    kelvin: float
    star_m: float
    star_kelvin: float


#: Earth and Jupiter beside the sun (Traub and Oppenheimer, table 3), and HR 8799 d with its star (Wikipedia, December 2026); how much light
#: that one sends back is not known and assumed.
PLANETS: dict[str, Planet] = {
    "earth": Planet(1.0, 6.378e6, 0.367, 254.0, 6.957e8, 5778.0),
    "jupiter": Planet(5.203, 7.1492e7, 0.52, 124.4, 6.957e8, 5778.0),
    "young": Planet(25.85, 1.26 * 7.1492e7, 0.5, 1179.0, 1.502 * 6.957e8, 7193.0),
}


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the planet, how far off the star is, the telescope's diameter, the wavelength, the disc, and the wave's
    error behind the mirror."""

    planet: PlanetName = "jupiter"
    distance_ly: float = 33.0
    telescope_m: float = 6.0
    wave_um: float = 0.5
    disc: Disc = "off"
    rough_nm: float = 5.0

    def __post_init__(self) -> None:
        if self.planet not in PLANETS:
            raise ValueError("the planet is earth, jupiter or young")
        if self.disc not in ("off", "on"):
            raise ValueError("the disc is off or on")
        for value, (low, high), says in (
            (self.distance_ly, DISTANCE_LY, "the star is 10 to 150 light-years off"),
            (self.telescope_m, TELESCOPE_M, "the telescope is 1 to 40 m across"),
            (self.wave_um, WAVE_UM, "the light has 0.4 to 20 micrometres"),
            (self.rough_nm, ROUGH_NM, "the wave is 0.005 to 20 nm uneven"),
        ):
            if not low <= value <= high:
                raise ValueError(says)


@dataclass(frozen=True)
class HiddenFigures:
    state: State
    #: Between star and planet, and the width of a star's image (arcseconds); the one over the other.
    apart_arcsec: float
    width_arcsec: float
    widths: float
    #: The planet's light over the star's: sent back, glowing, together.
    reflected: float
    glow: float
    contrast: float
    #: What is left of the star's light at the planet's place, over the star's image: rings' crests, speckles, together.
    glare: float
    ripple: float
    rest: float
    #: The share of the planet's light that the disc lets by.
    passes: float
    #: The planet over the rest of the star's light.
    ratio: float
    #: The telescope that has the planet clear of the disc (m), and the error with which the disc shows it (nm).
    least_m: float
    most_nm: float


def _black(wave_m: float, kelvin: float) -> float:
    """What a black body sends at one wavelength, up to a factor that all bodies share."""
    return 1 / math.expm1(PLANCK_J_S * LIGHT_M_S / (wave_m * BOLTZMANN_J_K * kelvin))


def _shares(setup: Setup) -> tuple[float, float]:
    """The planet's light over the star's: sent back, and glowing."""
    p = PLANETS[setup.planet]
    wave = setup.wave_um * 1e-6
    reflected = p.albedo / math.pi * (p.radius_m / (p.apart_au * AU_M)) ** 2
    return reflected, _black(wave, p.kelvin) / _black(wave, p.star_kelvin) * (p.radius_m / p.star_m) ** 2


def _angles(setup: Setup) -> tuple[float, float]:
    """Between star and planet, and the width of a star's image (rad)."""
    apart = PLANETS[setup.planet].apart_au * AU_M / (setup.distance_ly * LIGHT_YEAR_M)
    return apart, setup.wave_um * 1e-6 / setup.telescope_m


def _glare(widths: float) -> float:
    """The crests of a star's rings, over its middle."""
    return min(1.0, 8 / (math.pi * (math.pi * widths) ** 3))


def _through(widths: float) -> float:
    """What the disc lets by of an amplitude ``widths`` from its middle."""
    u = HALF_U * widths / INNER
    return (1 - math.sin(u) / u) / MOST_SINC if u > 0 else 0.0


def _ripple(rough_nm: float, wave_um: float) -> float:
    """The speckles' mean light over the star's image, without disc and stop."""
    return math.pi * (4 * rough_nm / (PUSHERS * wave_um * 1e3)) ** 2


def rest(setup: Setup, widths: float) -> tuple[float, float]:
    """The star's light ``widths`` off its middle, as the planet's own is counted: the rings' crests and the mean of the speckles."""
    ripple = _ripple(setup.rough_nm, setup.wave_um)
    return (_glare(widths), ripple) if setup.disc == "off" else (0.0, ripple / STOP**2)


def _state(setup: Setup, widths: float, glare: float, ripple: float, ratio: float) -> State:
    if setup.disc == "off" and widths < APART:
        return "merged"
    if setup.disc == "on" and widths < INNER:
        return "covered"
    if ratio >= CLEAR:
        return "seen"
    return "glare" if glare >= ripple else "ripple"


def figures(setup: Setup) -> HiddenFigures:
    apart, width = _angles(setup)
    widths = apart / width
    reflected, glow = _shares(setup)
    contrast = reflected + glow
    glare, ripple = rest(setup, widths)
    ratio = contrast / (glare + ripple)
    # Equation 124, turned round, with the stop.
    error = PUSHERS * setup.wave_um * 1e3 * STOP * math.sqrt(contrast / CLEAR / math.pi) / 4
    return HiddenFigures(
        state=_state(setup, widths, glare, ripple, ratio),
        apart_arcsec=apart / ARCSEC,
        width_arcsec=width / ARCSEC,
        widths=widths,
        reflected=reflected,
        glow=glow,
        contrast=contrast,
        glare=glare,
        ripple=ripple,
        rest=glare + ripple,
        passes=_through(widths) ** 2 if setup.disc == "on" else 1.0,
        ratio=ratio,
        least_m=INNER * setup.wave_um * 1e-6 / apart,
        most_nm=error,
    )


def middle(widths: float) -> int:
    """How many whole widths the picture's middle stands off the star, so that the planet stays in it."""
    return max(0, math.ceil(widths) - EDGE)


def _phase(i: int, j: int) -> float:
    """The drawn phase of the star's copy ``i`` widths across and ``j`` up (mulberry32 on the place)."""
    a = (i * 73856093 ^ j * 19349663 ^ SEED) + 0x6D2B79F5 & 0xFFFFFFFF
    t = (a ^ a >> 15) * (a | 1) & 0xFFFFFFFF
    t = t ^ (t + ((t ^ t >> 7) * (t | 61) & 0xFFFFFFFF) & 0xFFFFFFFF)
    return 2 * math.pi * ((t ^ t >> 14) & 0xFFFFFFFF) / 4294967296


def _copy(i: int, j: int, covered: bool) -> tuple[float, float]:
    """The field of the star's copy at ``(i, j)``: a ripple's two copies have opposite phases, and there is none on the star."""
    if i == 0 and j == 0:
        return 0.0, 0.0
    turned = i < 0 or (i == 0 and j < 0)
    phase = -_phase(-i, -j) if turned else _phase(i, j)
    size = _through(math.hypot(i, j)) if covered else 1.0
    return -size * math.sin(phase), size * math.cos(phase)


def _speckles(covered: bool, first: int, pixels: int) -> tuple[list[float], list[float]]:
    """The field of all copies in the picture's pixels, row by row from the top, over the amplitude of one."""
    stop = STOP if covered else 1.0
    span = 2 * REACH * FINE
    kernel = [
        [airy(math.pi * stop * math.hypot((k + 0.5) / FINE - REACH, (m + 0.5) / FINE - REACH)) for k in range(span)]
        for m in range(span)
    ]
    real, imaginary = [0.0] * pixels**2, [0.0] * pixels**2
    half = WINDOW // 2
    for j in range(-half - REACH, half + REACH + 1):
        top = (half - j - REACH) * FINE
        for i in range(first - REACH, first + WINDOW + REACH + 1):
            re, im = _copy(i, j, covered)
            left = (i - first - REACH) * FINE
            for m in range(max(0, -top), min(span, pixels - top)):
                for k in range(max(0, -left), min(span, pixels - left)):
                    weight = kernel[m][k]
                    real[(top + m) * pixels + left + k] += re * weight
                    imaginary[(top + m) * pixels + left + k] += im * weight
    return real, imaginary


def picture(setup: Setup) -> list[float]:
    """The telescope's picture, ``WINDOW`` widths across and ``FINE`` pixels to a width, row by row from the top: each pixel's light over
    the light of the planet's middle, were it not covered; 1, white, is the most."""
    f = figures(setup)
    covered = setup.disc == "on"
    stop = STOP if covered else 1.0
    pixels, first = WINDOW * FINE, middle(f.widths) - WINDOW // 2
    real, imaginary = _speckles(covered, first, pixels)
    # One copy's amplitude: a speckle's mean light is that of the copies within reach, 4/π of them over the stop's share.
    size = math.sqrt(math.pi * _ripple(setup.rough_nm, setup.wave_um) / 4)
    out = []
    for n in range(pixels**2):
        x, y = first + (n % pixels + 0.5) / FINE, WINDOW / 2 - (n // pixels + 0.5) / FINE
        stars = (0.0,) if covered else [airy(math.pi * math.hypot(x + dx, y + dy)) for dx, dy in WITHIN]
        planet = f.passes * airy(math.pi * stop * math.hypot(x - f.widths, y)) ** 2
        light = sum((star + size * real[n]) ** 2 for star in stars) / len(stars) + (size * imaginary[n]) ** 2
        out.append(min(1.0, light / f.contrast + planet))
    return out
