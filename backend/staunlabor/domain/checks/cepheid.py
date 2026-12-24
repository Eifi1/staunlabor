"""The star that tells how far it is, checked: δ Cephei's true brightness against
Benedict's law worked by hand; its distance against its parallax; the first Cepheid of the
Andromeda galaxy against a pair of eclipsing stars there; Hubble's distance of 1929 from his
own difference of magnitudes; the slope of Leavitt's lines of 1912, fitted again from her
table, against the 0.48 she gives; and what taking a star for the other kind does (derived).

Two of them are weaker than they look, and their words say so: δ Cephei is one of the ten
stars the law was made from, and M31-V1's dust is not known, so the page finds it too far.

There is no time loop; the page draws the browser port (``simulate/cepheid.ts``), held to
this engine by ``engine-cases.json``. The expected values are the sources' formulas and
numbers written out again, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import standard_candle as engine

_LAW = Source(
    cite="Wikipedia, “Classical Cepheid variable”, §Period–luminosity relation",
    url="https://en.wikipedia.org/wiki/Classical_Cepheid_variable",
    quote="The following experimental correlations between a Population I Cepheid's period P and its mean absolute "
    "magnitude Mv was established from Hubble Space Telescope trigonometric parallaxes for 10 nearby Cepheids: "
    "Mv = (−2.43 ± 0.12)(log10 P − 1) − (4.05 ± 0.02)",
)
_BENEDICT = Source(
    cite="G. F. Benedict et al., “Hubble Space Telescope Fine Guidance Sensor Parallaxes of Galactic Cepheid Variable "
    "Stars: Period-Luminosity Relations”, Astronomical Journal 133 (2007) 1810, Tables 2 and 11",
    url="https://arxiv.org/abs/astro-ph/0612465",
    quote="Target Cepheid Apparent Properties … ID, P(days), log P, ⟨V⟩ … AV … δ Cep 5.36627 0.7297 3.960 … 0.23 … "
    "πabs (mas) … 3.66 ± 0.15",
)
_MODULUS = Source(
    cite="Wikipedia, “Distance modulus”, §Definition",
    url="https://en.wikipedia.org/wiki/Distance_modulus",
    quote="Isolating d from the equation 5 log10(d) − 5 = μ, finds that the distance (or, the luminosity distance) in "
    "parsecs is given by d = 10^(μ/5+1)",
)
_PARSEC = Source(
    cite="Wikipedia, “Stellar parallax”",
    url="https://en.wikipedia.org/wiki/Stellar_parallax",
    quote="Therefore, the distance, measured in parsecs, is simply d=1/p, when the parallax is given in arcseconds.",
)
_V1 = Source(
    cite="M. Templeton et al., “Modern observations of Hubble's first-discovered Cepheid in M31” (2011), §2 and §4.1",
    url="https://arxiv.org/abs/1111.0262",
    quote="M31-V1 has a magnitude around V ≃ 19.4 … only slightly longer than Hubble's own measurement of P = 31.390d.",
)
_BINARY = Source(
    cite="Wikipedia, “Andromeda Galaxy”, §Distance estimate",
    url="https://en.wikipedia.org/wiki/Andromeda_Galaxy",
    quote="In 2005, an eclipsing binary star was discovered in the Andromeda Galaxy. … When the visual and absolute "
    "magnitudes are known, the distance to the star can be calculated. The stars lie at a distance of 2.52 ± 0.14 "
    "million ly",
)
_HUBBLE = Source(
    cite="E. Hubble, “A Spiral Nebula as a Stellar System, Messier 31”, Astrophysical Journal 69 (1929) 103, p. 123",
    url="https://articles.adsabs.harvard.edu/pdf/1929ApJ....69..103H",
    quote="Using Shapley's value for the cloud (m−M = 17.55), we find for M 31 m−M = 22.2 … Distance = 275,000 parsecs "
    "= 900,000 light-years",
)
_LEAVITT = Source(
    cite="H. S. Leavitt, E. C. Pickering, “Periods of 25 Variable Stars in the Small Magellanic Cloud”, Harvard College "
    "Observatory Circular 173 (1912), p. 2",
    url="https://articles.adsabs.harvard.edu/pdf/1912HarCi.173....1L",
    quote="A straight line can readily be drawn among each of the two series of points corresponding to maxima and "
    "minima, thus showing that there is a simple relation between the brightness of the variables and their periods. "
    "The logarithm of the period increases by about 0.48 for each increase of one magnitude in brightness.",
)
_KINDS = Source(
    cite="Wikipedia, “Cepheid variable”, §History",
    url="https://en.wikipedia.org/wiki/Cepheid_variable",
    quote="The luminosity of type II Cepheids is, on average, less than classical Cepheids by about 1.5 magnitudes "
    "(but still brighter than RR Lyrae stars). Baade's seminal discovery led to a twofold increase in the distance to "
    "M31 and the extragalactic distance scale.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_DELTA_D = 5.36627
_V1_D = 31.39
_V1_MAG = 19.4


def _law(period_d: float) -> float:
    return -2.43 * (math.log10(period_d) - 1) - 4.05


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the first Cepheid of Andromeda, its period read
    from crest to crest, and what the case changes."""
    out: dict[str, float | str] = {
        "period_d": _V1_D,
        "read_d": _V1_D,
        "seen_mag": _V1_MAG,
        "range_mag": 1.2,
        "dust_mag": 0.0,
        "kind": "first",
    }
    out.update(values)
    return out


_DELTA = _setting(period_d=_DELTA_D, read_d=_DELTA_D, seen_mag=3.960, range_mag=0.89, dust_mag=0.23)
#: The magnitude at which M31-V1's modulus is Hubble's 22.2.
_HUBBLE_SEEN = 22.2 + _law(_V1_D)


def _figures(setting: dict[str, float | str]) -> engine.CandleFigures:
    return engine.figures(engine.Setup(**setting))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="law",
        unit="mag",
        # −2.43·(0.72968 − 1) − 4.05 = −3.3931.
        expected=lambda: _law(_DELTA_D),
        measured=lambda: _figures(_DELTA).absolute_mag,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_LAW, _BENEDICT),
        setting=_DELTA,
    ),
    Case(
        key="parallax",
        unit="pc",
        # 1000/3.66 = 273.2 pc; the page has 265.8.
        expected=lambda: 1000 / 3.66,
        measured=lambda: _figures(_DELTA).distance_pc,
        # The parallax's own error, 0.15 in 3.66.
        tolerance=0.041,
        sources=(_BENEDICT, _PARSEC),
        setting=_DELTA,
    ),
    Case(
        key="andromeda",
        unit="",
        # 2.52 million light-years; the page has 2.79 with no dust at all.
        expected=lambda: 2.52,
        measured=lambda: _figures(_setting()).distance_ly / 1e6,
        # A tenth from the dust nobody knows, a quarter magnitude, over the pair's own 6 %.
        tolerance=0.12,
        sources=(_BINARY, _V1, _LAW),
        setting=_setting(),
    ),
    Case(
        key="hubble",
        unit="pc",
        expected=lambda: 275_000.0,
        # 10^(22.2/5 + 1) = 275,423 pc.
        measured=lambda: _figures(_setting(seen_mag=_HUBBLE_SEEN)).distance_pc,
        # Hubble rounded to thousands of parsecs.
        tolerance=0.002,
        sources=(_HUBBLE, _MODULUS),
        setting=_setting(seen_mag=_HUBBLE_SEEN),
    ),
    Case(
        key="leavitt",
        unit="",
        expected=lambda: 0.48,
        # The mean of both lines: 1/2.018 and 1/2.049, 0.492.
        measured=lambda: -(1 / engine.leavitt_line(1)[1] + 1 / engine.leavitt_line(2)[1]) / 2,
        # She says "about": half a step of her last digit is 1 %, her lines are not said to be least squares.
        tolerance=0.04,
        sources=(_LEAVITT,),
        setting=_setting(),
    ),
    Case(
        key="kinds",
        unit="",
        # 10^(1.5/5) = 1.995.
        expected=lambda: 10 ** (1.5 / 5),
        measured=lambda: _figures(_setting()).distance_pc / _figures(_setting(kind="second")).distance_pc,
        # A quotient of two powers against one: rounding only.
        tolerance=1e-9,
        sources=(_KINDS, _MODULUS),
        derived=True,
        setting=_setting(kind="second"),
    ),
)
