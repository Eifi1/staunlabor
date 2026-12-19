"""The bottle organ, checked: Ra Inta's resonator as Wolfe works it, 90 Hz,
against the page's formula; the bottle of tea of Monteiro, Stari, Cabeza and
Martí, whose blows gave the speed of sound 345(5) m/s, against the formula in
the room's air; Irvine's 2-litre bottle, blown at 106 Hz, against the page's
tone; a quarter of the air left, an octave up, against the equal-tempered
octave (derived); the neck's end corrections, 1.5 radii, against Levine and
Schwinger's unflanged end and Rayleigh's flanged one; and the page's tone
three quarters full against the neck's wave to its first order (derived).

The task's references were written from memory. Wikipedia's "Helmholtz
resonance" holds; its end correction ``L + 0.3·D`` is one end's, and the
bottles' sources take both ends, ``L + 1.5·r``. Rayleigh's *Theory of Sound*
II §303–307 was read from the Internet Archive's scan (its formulas lost in
the text layer; the words quoted are the scan's): the formula's limit, the
end corrections. Neither he nor any source read gives the tone of a bottle
nearly full; the page's tone there is the neck's wave (derived, and said).

There is no time loop: the page draws the browser port (``simulate/bottles.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import helmholtz as engine

_URL_WOLFE = "https://newt.phys.unsw.edu.au/jw/Helmholtz.html"
_CITE_WOLFE = "J. Wolfe, “Helmholtz Resonance”, Music Acoustics, University of New South Wales"
_URL_TEA = "https://arxiv.org/abs/1805.04014"
_CITE_TEA = (
    "M. Monteiro, C. Stari, C. Cabeza, A. C. Martí, “A bottle of tea as a universal Helmholtz resonator”, "
    "arXiv:1805.04014 (2018)"
)
_URL_IRVINE = "https://web.archive.org/web/20160411144030/http://www.vibrationdata.com/Newsletters/January2004_NL.pdf"
_CITE_IRVINE = "T. Irvine, “Beverage Bottles as Helmholtz Resonators”, Vibrationdata Newsletter, January 2004"
_URL_RAYLEIGH = "https://archive.org/details/theoryofsound02raylrich"
_CITE_RAYLEIGH = "Lord Rayleigh, The Theory of Sound, vol. II (1896)"

_FORMULA = Source(
    cite="Wikipedia, “Helmholtz resonance”, §Resonant frequency",
    url="https://en.wikipedia.org/wiki/Helmholtz_resonance",
    quote="Finally, dividing by 2π gives the resonant frequency: f_H = (v/2π)·√(A/(V_0·L_eq)). The length of the "
    "neck appears in the denominator because the inertia of the air in the neck is proportional to the length. The "
    "volume of the cavity appears in the denominator because the spring constant of the air in the cavity is "
    "inversely proportional to its volume.",
)
_INTA = Source(
    cite=f"{_CITE_WOLFE}, §An example",
    url=_URL_WOLFE,
    quote="Ra Inta made this example. He took a spherical Helmholtz resonator with a volume of 0.00292 m3 and a "
    "cylindrical neck with length 0.080 m and cross-sectional area 0.00083 m2. … The length of the neck is "
    "increased by one baffled and one unbaffled end effect, giving it an effective length of 0.105 m. With a speed "
    "of sound of 343 m/s, the expression above gives a resonant frequency of 90 Hz.",
)
_WOLFE_END = Source(
    cite=f"{_CITE_WOLFE}, §Complications involving the effective length",
    url=_URL_WOLFE,
    quote="The extra length that should be added to the geometrical length of the neck is typically (and very "
    "approximately) of 0.6 times the radius at the outside end, and one radius at the inside end).",
)
_TEA_END = Source(
    cite=f"{_CITE_TEA}, §Helmholtz resonator",
    url=_URL_TEA,
    quote="In this expression c is the sound speed and L' is the equivalent length of the neck, accounting for the "
    "end correction, which in the case of outer end unflanged, results L'=L+ 1.5 a . The previous expressions are "
    "valid provided that the linear dimensions are smaller than the typical wavelength (L ≪ λ, a ≪ λ, h ≪ λ).",
)
_TEA = Source(
    cite=f"{_CITE_TEA}, §A smartphone-based experiment, §Results and analysis, Fig. 1",
    url=_URL_TEA,
    quote="the bottle is filled with water until the neck (7.0 cm below the opening) and the reading in the scale, "
    "in this case, 435 g, indicates the cavity volume, that is, V =435 cm3. … In our experiment, the sound speed "
    "obtained is c=345(5) m/s resulting in an uncertainty of less than 2%. Taking into account that the ambient "
    "temperature was 22.3 ºC, the value exhibits a great coherence with reference value, 344 m/s, at this "
    "temperature. … dimensions: d=29,0(2) mm and L=70(1) mm.",
)
_IRVINE = Source(
    cite=f"{_CITE_IRVINE}, Eq. (2), Tables 1 and 2",
    url=_URL_IRVINE,
    quote="Le = L + 1.5 r (2) … Each bottle opening had an inside diameter of 0.875 inch, with an area of 0.60 "
    "inch^2. … In each case, the measured frequency was slightly lower than the calculated frequency. … Table 1 … "
    "Sprite 2. 122.1 1.2 0.44 1.86 110 A … Table 2 … Arrowhead Spring Water 236 209 12.9% … Sprite 110 106 3.8%",
)
_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="In addition, we switch to the Celsius temperature θ = T − 273.15 K, which is useful to calculate air "
    "speed in the region near 0 °C (273.15 K). Then, for dry air, … c_air ≈ 331.32 m/s × √(1 + θ/273.15)",
)
_TEMPERED = Source(
    cite="Wikipedia, “Equal temperament”, lead",
    url="https://en.wikipedia.org/wiki/Equal_temperament",
    quote="The 12-note chromatic scale employs a semitone ratio equal to the 12th root of 2 (¹²√2 ≈ 1.05946).",
)
_LEVINE = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="A finite diameter pipe acts acoustically as though it were somewhat longer than its physical length. … The "
    "end correction for ideal cylindrical tubes was calculated to be 0.6133·r by Levine and Schwinger.",
)
_RAYLEIGH_END = Source(
    cite=f"{_CITE_RAYLEIGH}, §307 (the text of the Internet Archive's scan)",
    url=_URL_RAYLEIGH,
    quote="It must be observed that α here denotes the correction for one end. … It appears that in the case of an "
    "infinitely long tube α cannot be so great as ·82422 R. The real value of α is probably not far from ·82 R.",
)
_RAYLEIGH_LIMIT = Source(
    cite=f"{_CITE_RAYLEIGH}, §303 (the text of the Internet Archive's scan)",
    url=_URL_RAYLEIGH,
    quote="The suppositions on which we are about to proceed are not of course strictly correct as applied to actual "
    "resonators such as are used in experiment, but they are near enough to the mark to afford an instructive view "
    "of the subject … They become rigorous only in the limit when the wave-length is indefinitely great in "
    "comparison with the dimensions of the vessel.",
)
_SPRING = Source(
    cite="Wikipedia (de), “Helmholtz-Resonator”, §Aufbau und Funktion",
    url="https://de.wikipedia.org/wiki/Helmholtz-Resonator",
    quote="Die träge Masse der im Hals befindlichen Luft beträgt: m = ρ₀·L·S₀ … Die Federkonstante K des "
    "Masse-Feder-Systems kann in Abhängigkeit von der Querschnittsfläche und dem eingeschlossenen Luftvolumen "
    "berechnet werden: K = ρ₀·S₀²·c²/V₀ … ω₀ = √(K/m) = c·√(S₀/(V₀·L))",
)
_CLOSED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at one end",
    url="https://en.wikipedia.org/wiki/Acoustic_resonance",
    quote="A closed tube will have approximate resonances of: f = nv/(4L) where “n” here is an odd number (1, 3, "
    "5...).",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_INCH = 0.0254
_WINE = {"body_d_m": 0.070, "volume_m3": 750e-6, "neck_d_m": 0.0185, "neck_l_m": 0.090}
_INTA_AREA = 0.00083
_INTA_VOLUME = 0.00292
_INTA_NECK = 0.080
#: The sphere of 2.92 L is 17.7 cm across: the drawing's body, which the tone does not feel.
_INTA_BODY = 0.177


def _c(celsius: float) -> float:
    """The source's ``331.32·√(1 + θ/273.15)``."""
    return 331.32 * math.sqrt(1 + celsius / 273.15)


def _helmholtz(c: float, area: float, volume: float, length: float) -> float:
    """``f = (v/2π)·√(A/(V·L_eq))``, by hand."""
    return c / (2 * math.pi) * math.sqrt(area / (volume * length))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wine bottle at 20 °C, the first of
    the eight chosen and empty, and what the case changes."""
    out: dict[str, float | str] = {**_WINE, "air_c": 20.0, "slot": 1.0, "share": 0.0}
    out.update(values)
    return out


def _tea_by_hand() -> float:
    """The bottle of tea empty, by the formula with the sources' ``L + 1.5·a`` and their measured 345 m/s."""
    a = 0.029 / 2
    return _helmholtz(345.0, math.pi * a * a, 435e-6, 0.070 + 1.5 * a)


def _series_by_hand() -> float:
    """The wine bottle three quarters full: the formula over ``√(1 + q/3)``,
    ``q = A·L′/V``, the neck's wave ``x·tan x = q`` to its first order."""
    r = 0.0185 / 2
    area = math.pi * r * r
    length = 0.090 + 1.5 * r
    air = 750e-6 / 4
    q = area * length / air
    return _helmholtz(_c(20.0), area, air, length) / math.sqrt(1 + q / 3)


_INTA_BOTTLE = engine.Bottle(
    body_d_m=_INTA_BODY, volume_m3=_INTA_VOLUME, neck_d_m=2 * math.sqrt(_INTA_AREA / math.pi), neck_l_m=_INTA_NECK
)
_TEA_BOTTLE = engine.bottle("tea", air_c=22.3)
_SODA_BOTTLE = engine.bottle("soda")
_WINE_BOTTLE = engine.bottle("wine")

CASES: tuple[Case, ...] = (
    Case(
        key="inta",
        unit="Hz",
        # 343/(2π)·√(0.00083/(0.00292·0.105)) = 89.82 Hz; the page's 104.4 mm and 343.2 m/s give 90.14 Hz.
        expected=lambda: _helmholtz(343.0, _INTA_AREA, _INTA_VOLUME, 0.105),
        measured=lambda: engine.figures(_INTA_BOTTLE, 0.0).formula_hz or math.nan,
        # His effective length against the page's 1.5 radii, 0.6 % of the length, 0.3 % of the tone,
        # and his rounded speed of sound: 1 %.
        tolerance=0.01,
        sources=(_INTA, _FORMULA, _TEA_END),
        setting=_setting(
            body_d_m=_INTA_BODY, volume_m3=_INTA_VOLUME, neck_d_m=2 * math.sqrt(_INTA_AREA / math.pi), neck_l_m=0.08
        ),
    ),
    Case(
        key="tea",
        unit="Hz",
        # 345/(2π)·√(6.61 cm²/(435 cm³·91.75 mm)) = 223.4 Hz; the page's air at 22.3 °C, 344.6 m/s: 223.1 Hz.
        expected=_tea_by_hand,
        measured=lambda: engine.figures(_TEA_BOTTLE, 0.0).formula_hz or math.nan,
        # Their speed of sound measured to ±5 m/s: 1.45 %.
        tolerance=5 / 345,
        sources=(_TEA, _TEA_END, _FORMULA, _SPEED),
        setting=_setting(body_d_m=0.065, volume_m3=435e-6, neck_d_m=0.029, neck_l_m=0.070, air_c=22.3),
    ),
    Case(
        key="sprite",
        unit="Hz",
        # Blown, 106 Hz; the page's tone of 2 L under a neck 0.875 in across and 1.2 in long, 110.6 Hz.
        expected=lambda: 106.0,
        measured=lambda: engine.figures(_SODA_BOTTLE, 0.0).tone_hz,
        # As far as Irvine's own four bottles lay under his formula: 12.9 %.
        tolerance=0.129,
        sources=(_IRVINE, _FORMULA),
        setting=_setting(body_d_m=0.104, volume_m3=2e-3, neck_d_m=0.875 * _INCH, neck_l_m=1.2 * _INCH),
    ),
    Case(
        key="octave",
        unit="",
        # A quarter of the air: √4 = 2 = (¹²√2)¹², the octave.
        expected=lambda: 2 ** (12 / 12),
        measured=lambda: (
            (engine.figures(_WINE_BOTTLE, 0.75).formula_hz or math.nan)
            / (engine.figures(_WINE_BOTTLE, 0.0).formula_hz or math.nan)
        ),
        # Rounding only.
        tolerance=1e-12,
        sources=(_FORMULA, _TEMPERED),
        derived=True,
        setting=_setting(slot=8.0, share=0.75),
    ),
    Case(
        key="end",
        unit="",
        # Levine and Schwinger's 0.6133 outside and Rayleigh's ·82 inside: 1.4333 radii; the page's 1.5.
        expected=lambda: 0.6133 + 0.82,
        measured=lambda: (lambda f: f.end_m / (0.0185 / 2))(engine.figures(_WINE_BOTTLE, 0.0)),
        # As far as Wolfe's "very approximately" 1.6 radii lies above the two: 11.6 %.
        tolerance=1.6 / (0.6133 + 0.82) - 1,
        sources=(_TEA_END, _IRVINE, _LEVINE, _RAYLEIGH_END, _WOLFE_END),
        setting=_setting(),
    ),
    Case(
        key="series",
        unit="Hz",
        # q = 0.149: 202.94 Hz/√1.0496 = 198.09 Hz.
        expected=_series_by_hand,
        measured=lambda: engine.figures(_WINE_BOTTLE, 0.75).tone_hz,
        # The series' next terms, q²/90 of the tone and on: 2.9·10⁻⁴; allowed 10⁻³.
        tolerance=1e-3,
        sources=(_SPRING, _CLOSED, _RAYLEIGH_LIMIT, _SPEED),
        derived=True,
        setting=_setting(slot=8.0, share=0.75),
    ),
)
