"""The funnel in front of a mouth, checked against Olson's *Elements of Acoustical Engineering* (1940): the share of a tone that
leaves a bare 4 cm mouth, from his load on a piston, the share that leaves through a cone and through a flared funnel, from his two
throat impedances, and the edge of the beam, from his circular source; the flared funnel's cutoff against Kolbrek's formula and
the pitch whose wave is as long as the opening's rim against Wikipedia's.

Read on 2026-12-25: Olson's pages 29, 80 to 82 and 89 to 92 in the Internet Archive's scan, the first half of Kolbrek's
part 1. Two of Olson's formulas cannot stand as printed: 5.50 gives a negative resistance, so its sign is turned here,
and a missing cosine set; in 5.53 the two signs of θ are exchanged, without which an endless horn would not match
itself. The unit test solves Webster's equation in small steps and finds the formulas so mended. The expected values are
worked out here with the series for both functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import horn_loudspeaker as engine

_OLSON = "H. F. Olson, “Elements of Acoustical Engineering”, Van Nostrand, New York 1940"
_OLSON_URL = "https://archive.org/details/elementsofacoust00olso"

_PISTON = Source(
    cite=f"{_OLSON}, section 5.7, eqs. 5.10 to 5.12",
    url=_OLSON_URL,
    quote="The resistive and reactive components of the air load per unit area on one side of a vibrating piston set in an infinite "
    "baffle is shown in Fig. 5.1. … It is also customary to use these characteristics for the impedance at the mouth of a finite "
    "horn in computing the throat impedance.",
)
_CONE = Source(
    cite=f"{_OLSON}, section 5.19, eq. 5.50",
    url=_OLSON_URL,
    quote="The impedance of the mouth of the horn is usually assumed to be the same as that of a piston in an infinite baffle.",
)
_FLARED = Source(
    cite=f"{_OLSON}, section 5.20, eq. 5.53",
    url=_OLSON_URL,
    quote="These characteristics show that the exponential horn has a definite low-frequency cutoff above which the throat "
    "resistance increases rapidly and becomes a constant.",
)
_BEAM = Source(
    cite=f"{_OLSON}, section 2.7, eq. 2.28",
    url=_OLSON_URL,
    quote="The directional characteristics of a circular surface source with all parts of the surface vibrating with the same "
    "intensity and phase is R_α = 2J₁((2πR/λ) sin α) / ((2πR/λ) sin α)",
)
_CUTOFF = Source(
    cite="B. Kolbrek, “Horn Theory: An Introduction, Part 1”, audioXpress (2008)",
    url="https://audioxpress.com/assets/upload/files/kolbrek2884.pdf",
    quote="When m = 2k or f = mc/4π, the throat resistance becomes zero, and the horn is said to cut off.",
)
_RIM = Source(
    cite="Wikipedia, “Horn loudspeaker”",
    url="https://en.wikipedia.org/wiki/Horn_loudspeaker",
    quote="The cutoff frequency corresponds to the wavelength equal to the circumference of the horn mouth.",
)

#: The page's funnel: the radii of both openings and its length, m.
_A, _B, _LENGTH = 0.02, 0.12, 0.4


def _bessel(x: float) -> float:
    """J₁ by its power series."""
    return sum((-1) ** n * (x / 2) ** (2 * n + 1) / (math.factorial(n) * math.factorial(n + 1)) for n in range(40))


def _struve(x: float) -> float:
    """H₁ by its power series."""
    return sum((-1) ** n * (x / 2) ** (2 * n + 2) / (math.gamma(n + 1.5) * math.gamma(n + 2.5)) for n in range(40))


def _load(ka: float) -> complex:
    return complex(1 - _bessel(2 * ka) / ka, _struve(2 * ka) / ka)


def _share(z: complex) -> float:
    """What a load lets out of a wave: all but the square of the reflection, per cent."""
    return 100 * (1 - abs((z - 1) / (z + 1)) ** 2)


def _k(pitch_hz: float) -> float:
    return 2 * math.pi * pitch_hz / 343


def _cone(k: float) -> complex:
    """Olson's 5.50, its lengths counted from the cone's tip, over ``ρc/S₁``."""
    tip = _A * _LENGTH / (_B - _A)
    far = tip + _LENGTH
    z, sine, cosine = _load(k * _B), math.sin(k * _LENGTH), math.cos(k * _LENGTH)
    above = z * k * tip * far * cosine + (1j * k * tip * far - z * tip) * sine
    below = (1j * k * far - z * (1 + k * k * far * tip)) * sine + (1j * k * k * far * tip + z * k * _LENGTH) * cosine
    return 1j * k * above / below


def _flared(k: float) -> complex:
    """Olson's 5.53 over ``ρc/S₁``."""
    m = 2 * math.log(_B / _A) / _LENGTH
    b = math.sqrt(4 * k * k - m * m) / 2
    z, theta, turn = _load(k * _B), math.atan(m / 2 / b), b * _LENGTH
    return (z * math.cos(turn + theta) + 1j * math.sin(turn)) / (1j * z * math.sin(turn) + math.cos(turn - theta))


def _edge() -> float:
    """The angle at which J₁ is first naught for the 24 cm opening at 4000 Hz, by halving."""
    low, high = 3.0, 4.5
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _bessel(middle) > 0 else (low, middle)
    return math.degrees(math.asin(low / (_k(4000) * _B)))


def _funnel(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    start = {"shape": "cone", "opening_cm": 24.0, "length_cm": 40.0, "pitch_hz": 1000.0, "angle_deg": 0.0}
    return {**start, **values}


def _page(**values: float | str) -> engine.Figures:
    return engine.figures(engine.Funnel(**values))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="bare",
        unit="%",
        expected=lambda: _share(_load(_k(1000) * _A)),
        measured=lambda: 100 * _page().gain.out_bare,
        tolerance=1e-6,
        sources=(_PISTON,),
        derived=True,
        setting=_funnel(),
    ),
    Case(
        key="cone",
        unit="%",
        expected=lambda: _share(_cone(_k(1000))),
        measured=lambda: 100 * _page().gain.out,
        tolerance=1e-6,
        sources=(_CONE, _PISTON),
        derived=True,
        setting=_funnel(),
    ),
    Case(
        key="flared",
        unit="%",
        expected=lambda: _share(_flared(_k(500))),
        measured=lambda: 100 * _page(shape="flared", pitch_hz=500.0).gain.out,
        tolerance=1e-6,
        sources=(_FLARED, _PISTON),
        derived=True,
        setting=_funnel(shape="flared", pitch_hz=500.0),
    ),
    Case(
        key="cutoff",
        unit="Hz",
        expected=lambda: 2 * math.log(6) / 0.4 * 343 / (4 * math.pi),
        measured=lambda: _page(shape="flared").cutoff_hz or 0.0,
        tolerance=1e-9,
        sources=(_CUTOFF,),
        setting=_funnel(shape="flared", pitch_hz=245.0),
    ),
    Case(
        key="rim",
        unit="Hz",
        expected=lambda: 343 / (math.pi * 0.24),
        measured=lambda: _page().rim_hz,
        tolerance=1e-9,
        sources=(_RIM,),
        setting=_funnel(pitch_hz=455.0),
    ),
    Case(
        key="edge",
        unit="°",
        expected=_edge,
        measured=lambda: _page(pitch_hz=4000.0).edge_deg or 0.0,
        tolerance=1e-9,
        sources=(_BEAM,),
        derived=True,
        setting=_funnel(pitch_hz=4000.0, angle_deg=26.0),
    ),
)
