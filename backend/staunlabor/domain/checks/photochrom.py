"""Glasses that darken by themselves, checked: the light through commercial lenses in simulated sunlight at 10 and at 35 °C, against the
means of eleven lenses in a patent application's table; how much longer the colour lasts ten degrees colder, against a measurement in
a solvent; and three derived: the lens after a minute in the sun, stepped through time; behind the average windscreen; and
the temperature at which a quarter of the ultraviolet does as much.

The first two are not independent: the engine's two densities come from the same table, whose transmittances are a column of
their own. The third is. No source gives the balance of the two rates as a formula for a lens; the patent says in words that the
activation is mostly photochemical, the way back mostly thermal, and that warmth shifts the balance. So the derived cases build
both rates again from the sources' numbers, by halving and by small steps, never by the engine's closed forms.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import photochromic_lens as engine

_KUMAR = "A. Kumar and others, “Photochromic articles with reduced temperature dependency and methods for preparation”, US patent "
_KUMAR += "application 2004/0191520 A1"
_KUMAR_URL = "https://patents.google.com/patent/US20040191520A1/en"
_MOON = "B.-Y. Moon, S.-Y. Kim, D.-S. Yu, “Differences in the optical properties of photochromic lenses between cold and warm "
_MOON += "temperatures”, PLoS ONE 15, e0234066 (2020)"
_MOON_URL = "https://doi.org/10.1371/journal.pone.0234066"

_LIGHT = Source(
    cite=_KUMAR + ", table 7A",
    url=_KUMAR_URL,
    quote="Table 7A shows that all of the commercially available plastic photochromic lenses evaluated, demonstrated a difference in "
    "the activated luminous percent transmittance measured at 10 and 35°, of 22 percent or higher in the Photochromic Temperature "
    "Dependence Test.",
)
_DENSITY = Source(
    cite=_KUMAR + ", table 7",
    url=_KUMAR_URL,
    quote="Table 7 shows that all of the commercially available plastic photochromic lenses evaluated, demonstrated an optical density "
    "response loss of 55 percent or higher in the Photochromic Temperature Dependence Test.",
)
_SUN = Source(
    cite=_KUMAR,
    url=_KUMAR_URL,
    quote="said photochromic article being activated by simulated sunlight from a xenon arc lamp set at 6.7 Watts/meter 2 UVA and "
    "50,000 lumens/meter 2",
)
_HALVES = Source(
    cite=_MOON + ", table 4",
    url=_MOON_URL,
    quote="t1(1/2) | t2(1/2) | t3(1/2) | T80% | … Warm | 102 ± 44 | 56 ± 10 | 94 ± 27 | 209 ± 51 | Cold | 262 ± 50 | 301 ± 87 | "
    "307 ± 61 | 1340 ± 646",
)
_FIRST_ORDER = Source(
    cite=_MOON + ", Fading rate",
    url=_MOON_URL,
    quote="In particular, the fading process is the first-order reaction accompanying a closed ring within photochromic materials",
)
_CHU = Source(
    cite=_MOON + ", Comparison of fading rates",
    url=_MOON_URL,
    quote="In another study [36], the fading rate of naphthoxazine in a common organic solvent was reported to increase three times for "
    "every 10°C increase in temperature.",
)
_ARRHENIUS = Source(
    cite="Wikipedia, “Arrhenius equation”, §Formulation",
    url="https://en.wikipedia.org/wiki/Arrhenius_equation",
    quote="The Arrhenius equation describes the exponential dependence of the rate constant of a chemical reaction on the absolute "
    "temperature",
)
_BALANCE = Source(
    cite="R. W. Walters and others, “Photochromic indeno-fused naphthopyran compounds with reduced temperature dependence”, US patent "
    "11,518,751 B2",
    url="https://patents.google.com/patent/US11518751B2/en",
    quote="The activation reaction (from unactivated to activated) is primarily photochemical while the deactivation reaction (from "
    "activated to deactivated) is primarily thermal. … As the temperature increases, the equilibrium is shifted towards the "
    "unactivated (e.g., bleached) state. As the temperature decreases, the equilibrium is shifted towards the activated (e.g., "
    "tinted) state.",
)
_WINDSCREEN = Source(
    cite="G. E. Axelson and others, “Evaluation of UV-A and UV-B transmission through the windows of gas, hybrid, and electric "
    "vehicles”, Archives of Dermatological Research 317, 294 (2025)",
    url="https://doi.org/10.1007/s00403-024-03771-x",
    quote="The front windshield and driver side window have statistically significant differences in UV-A attenuation across all "
    "vehicles with an average of 99.25% and 88.78% (p < 0.001), respectively.",
)

#: The eleven commercial lenses: the light let through in simulated sunlight, %, at 10 and at 35 °C (table 7A).
_AT_10 = (11.1, 15.5, 10.8, 8.0, 13.0, 6.0, 12.0, 12.0, 11.0, 10.0, 7.0)
_AT_35 = (41.5, 47.7, 41.3, 45.0, 42.0, 28.0, 51.0, 35.0, 40.0, 41.0, 33.0)
#: The density they gained (table 7).
_GAINED_10 = (0.92, 0.76, 0.93, 1.04, 0.82, 1.19, 0.86, 0.90, 0.90, 0.89, 1.08)
_GAINED_35 = (0.34, 0.27, 0.34, 0.30, 0.31, 0.51, 0.21, 0.40, 0.33, 0.32, 0.42)
#: A clear lens lets 88 % through, as the engine rounds it.
_CLEAR = 0.88


def _mean(values: tuple[float, ...]) -> float:
    return sum(values) / len(values)


def _halved(low: float, high: float, too_low: Callable[[float], bool]) -> float:
    """Where ``too_low`` turns false between ``low`` and ``high``, by halving."""
    for _ in range(200):
        middle = (low + high) / 2
        low, high = (middle, high) if too_low(middle) else (low, middle)
    return (low + high) / 2


def _closes(celsius: float) -> float:
    """The closing rate, 1/s: ln 2 over the half-life, whose logarithm is a straight line over 1/T through 56 s at 21 °C and 301 s at
    6 °C."""
    warm, cold, here = (1 / (c + 273.15) for c in (21.0, 6.0, celsius))
    along = (here - warm) / (cold - warm)
    return math.log(2) / (56.0 ** (1 - along) * 301.0**along)


def _opens() -> float:
    """The opening rate in the whole simulated sun, 1/s, by halving: the densities at 35 and 10 °C have their measured ratio."""
    target = _mean(_GAINED_35) / _mean(_GAINED_10)
    return _halved(1e-6, 1.0, lambda k: (k + _closes(10.0)) / (k + _closes(35.0)) < target)


def _light(share: float) -> float:
    """The light let through, %, with ``share`` of the molecules open: the balance at 10 °C gives the mean density."""
    opens = _opens()
    at_10 = opens / (opens + _closes(10.0))
    return 100 * _CLEAR * 10 ** (-_mean(_GAINED_10) * share / at_10)


def _after_a_minute() -> float:
    """The light after 60 s at 21 °C in the simulated sun, %: ``dx/dt = k(1 − x) − c·x`` in 6000 steps, by the midpoint."""
    opens, closes, step, share = _opens(), _closes(21.0), 0.01, 0.0
    for _ in range(6000):
        half = share + step / 2 * (opens * (1 - share) - closes * share)
        share += step * (opens * (1 - half) - closes * half)
    return _light(share)


def _behind_glass() -> float:
    """The light at the balance behind the average windscreen at 21 °C, %: the share at which as many open as close, by halving."""
    opens, closes = _opens() * (1 - 0.9925), _closes(21.0)
    return _light(_halved(0.0, 1.0, lambda share: closes * share < opens * (1 - share)))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a clear lens at 21 °C, a quarter of an hour in the simulated sun, and what the case changes."""
    return {"temperature_c": 21.0, "uv": 1.0, "seconds": 900.0, "start": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="cool_sun",
        unit="%",
        # The mean of the eleven, 10.6 %; the model has 10.2, since the mean of densities is not the density of the mean.
        expected=lambda: _mean(_AT_10),
        measured=lambda: 100 * engine.figures(engine.Lens(10.0)).light_end,
        tolerance=0.05,
        sources=(_LIGHT, _SUN),
        setting=_setting(temperature_c=10.0),
    ),
    Case(
        key="hot_sun",
        unit="%",
        # The mean of the eleven, 40.5 %; the model has 40.1.
        expected=lambda: _mean(_AT_35),
        measured=lambda: 100 * engine.figures(engine.Lens(35.0)).light_end,
        tolerance=0.02,
        sources=(_LIGHT, _SUN),
        setting=_setting(temperature_c=35.0),
    ),
    Case(
        key="ten",
        unit="",
        # Another dye in a liquid, and "three times" is a round number: the lenses' half-lives give 3.13 between 6 and 16 °C.
        expected=lambda: 3.0,
        measured=lambda: engine.figures(engine.Lens(6.0)).half_life_s / engine.figures(engine.Lens(16.0)).half_life_s,
        tolerance=0.1,
        sources=(_CHU, _HALVES),
        setting=_setting(temperature_c=16.0),
    ),
    Case(
        key="minute",
        unit="%",
        # 20.7 % after a minute, on the way from 88 to 17.2.
        expected=_after_a_minute,
        measured=lambda: 100 * engine.figures(engine.Lens(seconds=60.0)).light_now,
        # Steps of a hundredth of a second against the closed form.
        tolerance=1e-6,
        sources=(_BALANCE, _FIRST_ORDER, _HALVES, _DENSITY),
        derived=True,
        setting=_setting(seconds=60.0),
    ),
    Case(
        key="windscreen",
        unit="%",
        # 0.75 % of the ultraviolet opens 1.4 % of the molecules: 85.0 % of the light, 88 without any.
        expected=_behind_glass,
        measured=lambda: 100 * engine.figures(engine.Lens(uv=0.0075)).light_end,
        tolerance=1e-6,
        sources=(_WINDSCREEN, _BALANCE, _HALVES, _DENSITY),
        derived=True,
        setting=_setting(uv=0.0075),
    ),
    Case(
        key="quarter",
        unit="°C",
        # Where the colour fades a quarter as fast as at 21 °C: 8.5 °C.
        expected=lambda: _halved(-20.0, 21.0, lambda c: 4 * _closes(c) < _closes(21.0)),
        measured=lambda: engine.figures(engine.Lens()).quarter_c,
        tolerance=1e-6,
        sources=(_HALVES, _ARRHENIUS, _BALANCE),
        derived=True,
        setting=_setting(),
    ),
)
