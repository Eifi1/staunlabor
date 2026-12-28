"""The soap bubble that turns black, checked: the thinnest film that sends green light back brightly, against Wikipedia's
condition; the whitest and the next darkest film of all, against the thicknesses of water in Newton's table; how much thicker a
film must be to look the same at a slant, against his other table; the black film's light, its reflections added up one by one
(derived); and when a thin line of colour has slid half way down, from the scaling that Monier and others measured (derived).

Newton's thicknesses are his, from 1704, and reckoned from rings between glasses: the two cases allow the few per cent by which
the page's daylight and observer differ from his eye. No source fetched gives a bubble's own pace; the films were flat.
"""

from __future__ import annotations

import cmath
import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bubble_colours as engine

_URL_THIN = "https://en.wikipedia.org/wiki/Thin-film_interference"
_URL_OPTICKS = "https://www.gutenberg.org/cache/epub/33504/pg33504.txt"
_URL_MONIER = "https://arxiv.org/abs/2401.03931"
_CITE_MONIER = (
    "A. Monier, F.-X. Gauci, C. Claudet, F. Celestini, C. Brouzet, C. Raufaste, “Self-similar and Universal Dynamics in "
    "Drainage of Mobile Soap Films”, arXiv:2401.03931v2 (2024)"
)

_BRIGHT = Source(
    cite="Wikipedia, “Thin-film interference”, §Soap bubble",
    url=_URL_THIN,
    quote="2 n_film d cos(θ_2) = (m − 1/2) λ for constructive interference of reflected light; 2 n_film d cos(θ_2) = m λ for "
    "destructive interference of reflected light. Where d is the film thickness, n_film is the refractive index of the film, "
    "θ_2 is the angle of incidence of the wave on the lower boundary, m is an integer, and λ is the wavelength of light.",
)
_TABLE = Source(
    cite="I. Newton, Opticks (4th ed., 1730), book II, part II, “The thickness of colour'd Plates and Particles”, Project Gutenberg",
    url=_URL_OPTICKS,
    quote="the thickness of Air, Water, and Glass, at which each Colour is most intense and specifick, is expressed in parts of an "
    "Inch divided into ten hundred thousand equal parts. … [Water:] Very black 3/8, Black 3/4, Beginning of Black 1-1/2, Blue "
    "1-4/5, White 3-7/8, Yellow 5-1/3, Orange 6, Red 6-3/4 … Violet 8-3/8, Indigo 9-5/8, Blue 10-1/2",
)
_BUBBLE = Source(
    cite="I. Newton, Opticks (4th ed., 1730), book II, part I, observation 17, Project Gutenberg",
    url=_URL_OPTICKS,
    quote="And as the Bubble grew thinner by the continual subsiding of the Water, these Rings dilated slowly and overspread the "
    "whole Bubble, descending in order to the bottom of it, where they vanish'd successively. In the mean while, after all the "
    "Colours were emerged at the top, there grew in the center of the Rings a small round black Spot",
)
_SLANT = Source(
    cite="I. Newton, Opticks (4th ed., 1730), book II, part I, observation 19, Project Gutenberg",
    url=_URL_OPTICKS,
    quote="I collect the thickness of the Water requisite to exhibit any one and the same Colour, at several Obliquities, to be "
    "very nearly in the Proportion expressed in this Table. … 00 00 | 00 00 | 10 … 75 00 | 46 25 | 14-1/2",
)
_INTENSITY = Source(
    cite="Wikipedia, “Thin-film interference”, §Theory",
    url=_URL_THIN,
    quote="The Fresnel equations provide a quantitative description of how much of the light will be transmitted or reflected at "
    "an interface. The light reflected from the upper and lower surfaces will interfere.",
)
_SPOTS = Source(
    cite="Wikipedia, “Soap film”, §Black spots",
    url="https://en.wikipedia.org/wiki/Soap_film",
    quote="During the late stages of draining, sharp-edged black spots start to form. These spots are significantly thinner "
    "(< 100 nm) than the normal soap film, giving rise to their black interference colour. … Newton black films, around 4 nm in "
    "thickness",
)
_SCALING = Source(
    cite=f"{_CITE_MONIER}, equations (1) and (5)",
    url=_URL_MONIER,
    quote="z(h,t) = H f((t − t_0)/T(h)) … T(h) = κ h^(−n) … the best fit with a power law, as proposed in Eq. (5), gives n = 0.72",
)
_RANGE = Source(
    cite=f"{_CITE_MONIER}, sections II and VI",
    url=_URL_MONIER,
    quote="Depending on the parameters, it took between 20 s and 30 min for the 0.2 μm-thick fringe to reach z/H = 0.5. … a time "
    "scale around 4000 s for the 1 μm-thick fringe to be advected, in comparison to the 10 s measured in the present study.",
)

#: The sources' numbers, written out again by hand: water's index, green light, an inch's millionth.
_N = 1.333
_GREEN = 550.0
_MIL_NM = 25.4


def _peak(value: Callable[[float], float], low: float, high: float) -> float:
    """Where ``value`` is greatest between ``low`` and ``high``: the bracket cut in thirds again and again."""
    for _ in range(200):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        if value(a) < value(b):
            low = a
        else:
            high = b
    return (low + high) / 2


def _black_by_hand() -> float:
    """The green light a film of 4 nm sends back, %: the wave from the front and those that went to and fro in the film once,
    twice …, each with Fresnel's amplitudes, added one by one."""
    front = (1 - _N) / (1 + _N)
    through = 1 - front * front
    turn = cmath.exp(4j * math.pi * _N * 4.0 / _GREEN)
    wave = complex(front)
    for k in range(20):
        wave += through * (-front) * (front * front) ** k * turn ** (k + 1)
    return 100 * abs(wave) ** 2


def _half_way() -> float:
    """The engine's second at which the 200 nm line stands at half the height, halved."""
    low, high = 1.0, 300.0
    for _ in range(100):
        middle = (low + high) / 2
        if engine.height_of(200.0, middle) > 0.5:
            low = middle
        else:
            high = middle
    return low


def _setting(thick_nm: float, spot: float = 0.8, view_deg: float = 25.0) -> dict[str, float | str]:
    """The page with the spot at ``spot``, at the moment the film there is ``thick_nm`` thick."""
    slid = (4 * (1 - spot) / spot) ** (1 / 2.5)
    return {"time_s": round(10 * slid * (1000 / thick_nm) ** 0.72, 1), "spot": spot, "view_deg": view_deg}


_COS_75 = math.cos(math.radians(75))

CASES: tuple[Case, ...] = (
    Case(
        key="bright",
        unit="nm",
        # 2·n·d = λ/2: d = 550/(4·1.333) = 103.15 nm.
        expected=lambda: _GREEN / (4 * _N),
        measured=lambda: _peak(lambda d: engine.share(d, _GREEN), 50.0, 150.0),
        # A maximum is flat: its place is found to half a double's digits.
        tolerance=1e-6,
        sources=(_BRIGHT,),
        setting=_setting(_GREEN / (4 * _N)),
    ),
    Case(
        key="white",
        unit="nm",
        # 3 7/8 millionths of an inch: 98.4 nm.
        expected=lambda: 3.875 * _MIL_NM,
        measured=lambda: _peak(engine.brightness, 60.0, 140.0),
        # Newton's white lies 4.7 % thinner than the page's brightest film.
        tolerance=0.06,
        sources=(_TABLE, _BUBBLE),
        setting=_setting(3.875 * _MIL_NM),
    ),
    Case(
        key="violet",
        unit="nm",
        # 8 3/8 millionths of an inch: 212.7 nm.
        expected=lambda: 8.375 * _MIL_NM,
        measured=lambda: _peak(lambda d: -engine.brightness(d), 150.0, 260.0),
        # The darkest film between white and the second blue lies 3 % thinner than Newton's violet.
        tolerance=0.04,
        sources=(_TABLE, _BRIGHT),
        setting=_setting(8.375 * _MIL_NM),
    ),
    Case(
        key="slant",
        unit="",
        # Newton's 14 1/2 to 10 at 75 degrees.
        expected=lambda: 1.45,
        measured=lambda: (
            _peak(lambda d: engine.share(d, _GREEN, _COS_75), 100.0, 200.0)
            / _peak(lambda d: engine.share(d, _GREEN), 50.0, 150.0)
        ),
        # Newton's number is rounded to a half.
        tolerance=0.01,
        sources=(_SLANT, _BRIGHT),
        # Seen from the side the light meets the film at 75 degrees where the height is sin 75°.
        setting=_setting(150.0, spot=0.97, view_deg=0.0),
    ),
    Case(
        key="black",
        unit="%",
        expected=_black_by_hand,
        measured=lambda: engine.figures(engine.Bubble(150.0, 0.8)).green_pct,
        # The same light by another way: rounding only.
        tolerance=1e-9,
        sources=(_INTENSITY, _BRIGHT, _SPOTS),
        derived=True,
        setting={"time_s": 150.0, "spot": 0.8, "view_deg": 25.0},
    ),
    Case(
        key="halfway",
        unit="s",
        # 10 s · 5^0.72 · 4^(1/2.5) = 55.5 s.
        expected=lambda: 10 * (1.0 / 0.2) ** 0.72 * 4 ** (1 / 2.5),
        measured=_half_way,
        # Halved past a double's digits.
        tolerance=1e-9,
        sources=(_SCALING, _RANGE),
        derived=True,
        setting=_setting(200.0, spot=0.5),
    ),
)
