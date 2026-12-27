"""A star's colour and light, checked: the thermometer made of the colour index against the Sun's temperature and Procyon's index, the
light of a large hot star and of a tiny hot one from their size and temperature against their boxes' light, the strongest wavelength
of Betelgeuse against Wien's law, and what a square metre of Betelgeuse sends (derived).

What is measured is the engine's :func:`star_colour.figures` and :func:`star_colour.thermometer_k`, which the browser port
(``simulate/starcolour.ts``) is held to. The stars' numbers are those in the boxes of the English Wikipedia's articles; the papers
behind them were not read. A star's effective temperature is defined by ``L = 4πR²σT⁴``, so the two cases of light test the page's sums
and units, not the law: a box whose numbers fit together must agree.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_colour as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_FORMULA = Source(
    cite="F. J. Ballesteros, “New insights into black bodies”, EPL 97 (2012), 34008, equation 14",
    url="https://arxiv.org/abs/1201.1809",
    quote="T = 4600 (1/(0.92(B−V)+1.7) + 1/(0.92(B−V)+0.62))",
)
_SUN = Source(cite="Wikipedia, “Sun”", url=_WIKI + "Sun", quote="Colour (B-V) 0.656±0.005")
_SUN_K = Source(
    cite="Wikipedia, “Bellatrix”", url=_WIKI + "Bellatrix", quote="considerably hotter than the 5,772 K on the Sun"
)
_LIGHT = Source(
    cite="Wikipedia, “Stefan–Boltzmann law”",
    url=_WIKI + "Stefan%E2%80%93Boltzmann_law",
    quote="L/L⊙ = (R/R⊙)² (T/T⊙)⁴",
)
_SIRIUS = Source(
    cite="Wikipedia, “Sirius”, the box, Sirius A",
    url=_WIKI + "Sirius",
    quote="Radius 1.7144±0.0090 R☉, Luminosity 24.74±0.70 L☉, Temperature 9,845±64 K",
)
_DWARF = Source(
    cite="Wikipedia, “Sirius”, the box, Sirius B",
    url=_WIKI + "Sirius",
    quote="Radius 0.008098±0.6% R☉, Luminosity 0.02448±1.3% L☉, Temperature 25,369±46 K",
)
_PROCYON = Source(
    cite="Wikipedia, “Procyon”, the box, Procyon A",
    url=_WIKI + "Procyon",
    quote="B−V color index +0.42, Temperature 6,582±5 K",
)
_WIEN = Source(
    cite="Wikipedia, “Wien's displacement law”",
    url=_WIKI + "Wien%27s_displacement_law",
    quote="b ≈ 2898 μm⋅K",
)
_BETELGEUSE = Source(cite="Wikipedia, “Betelgeuse”, the box", url=_WIKI + "Betelgeuse", quote="Temperature 3,779±38 K")


def _star(name: str) -> engine.Star:
    real = engine.REAL[name]
    return engine.Star(real.temperature_k, real.radius_sun)


CASES: tuple[Case, ...] = (
    Case(
        key="thermometer",
        unit="K",
        expected=lambda: 5772.0,
        measured=lambda: engine.thermometer_k(engine.REAL["sun"].index),
        # The measured index may be off by 0.005, some 18 K, and the Sun is only roughly a black body.
        tolerance=0.01,
        sources=(_FORMULA, _SUN, _SUN_K),
        setting=asdict(_star("sun")),
    ),
    Case(
        key="index",
        unit="",
        expected=lambda: 0.42,
        measured=lambda: engine.figures(_star("procyon")).index,
        # A star's lines take light away, more of the blue: the black body misses by some hundredths of a magnitude.
        tolerance=0.1,
        sources=(_FORMULA, _PROCYON),
        setting=asdict(_star("procyon")),
    ),
    Case(
        key="sirius",
        unit="",
        expected=lambda: 24.74,
        measured=lambda: engine.figures(_star("sirius")).luminosity_sun,
        # The source's own margin, 0.70 in 24.74.
        tolerance=0.028,
        sources=(_LIGHT, _SIRIUS),
        setting=asdict(_star("sirius")),
    ),
    Case(
        key="dwarf",
        unit="",
        expected=lambda: 0.02448,
        measured=lambda: engine.figures(_star("sirius_b")).luminosity_sun,
        # The source's own margin.
        tolerance=0.013,
        sources=(_LIGHT, _DWARF),
        setting=asdict(_star("sirius_b")),
    ),
    Case(
        key="wien",
        unit="nm",
        expected=lambda: 2898e3 / 3779,
        measured=lambda: engine.figures(_star("betelgeuse")).peak_nm,
        # The constant is rounded to four digits.
        tolerance=1e-3,
        sources=(_WIEN, _BETELGEUSE),
        setting=asdict(_star("betelgeuse")),
    ),
    Case(
        key="surface",
        unit="",
        expected=lambda: (3779 / 5772) ** 4,
        measured=lambda: engine.figures(_star("betelgeuse")).surface_sun,
        tolerance=1e-6,
        sources=(_LIGHT, _BETELGEUSE, _SUN_K),
        derived=True,
        setting=asdict(_star("betelgeuse")),
    ),
)
