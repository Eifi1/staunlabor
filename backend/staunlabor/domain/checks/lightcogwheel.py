"""The cogwheel that times light, checked: Fizeau's numbers multiplied out, how far they are off, his first darkness, the wheel tried in
Marseille in 2010, and two derived: the light's time there and back, and the brightness by counting.

What is measured is the engine's :func:`fizeau_wheel.figures`, which the browser port (``simulate/lightcogwheel.ts``) is held to.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fizeau_wheel as engine

_WIKI = "https://en.wikipedia.org/wiki/Fizeau%27s_measurement_of_the_speed_of_light_in_air"
_CITE = "Wikipedia, “Fizeau's measurement of the speed of light in air”"
_PRODUCT = Source(
    cite=_CITE,
    url=_WIKI,
    quote="Fizeau was able to calculate a value of 2 × 8633m × 720 × 25.2/s = 313,274,304 m/s for the speed of light.",
)
_ERROR = Source(
    cite=_CITE,
    url=_WIKI,
    quote="Fizeau's value for the speed of light was 4.5% too high.",
)
_FIRST = Source(
    cite="H. Fizeau, “Sur une expérience relative à la vitesse de propagation de la lumière”, Comptes rendus 29 (1849), p. 90–92, "
    "transcribed at Skulls in the Stars",
    url="https://skullsinthestars.com/2008/03/31/fizeaus-experiment-the-original-paper/",
    quote="Dans les circonstances ou l’expérience a été faite, la première éclipse se produit vers 12,6 tours par seconde.",
)
_ARXIV = "https://arxiv.org/abs/1011.1770"
_MODERN = "O. Morizot and others, “A modern Fizeau experiment for education and outreach purposes” (2010)"
_WHEEL = Source(
    cite=_MODERN + ", section 3; the wheel “presents 360 holes”, and the way is d = 2423.175 m (section 2)",
    url=_ARXIV,
    quote="The wheel then only needs to turn at a frequency of approximately 85 Hz.",
)
_AIR = Source(
    cite=_MODERN + ", section 4.1",
    url=_ARXIV,
    quote="For a refractive index of air evaluated as n = 1.000296, this value fits the expected speed of light",
)
_CUT = Source(
    cite=_MODERN + ", section 1",
    url=_ARXIV,
    quote="But with increasing rotation rate, a higher and higher percentage of the transmitted light is cut on its way back by the "
    "incoming tooth of the wheel",
)

_PAGE = engine.Setup()
_FIZEAU = engine.Setup(turns=12.6)
_MARSEILLE = engine.Setup(turns=85.9, distance_km=2.423, teeth=360)
_FLASHES = 20_000


def _counted() -> float:
    """20 000 flashes spread evenly over a gap: which of them find a gap again when they are back?"""
    gap_s = 1 / (720 * 6.0)
    under_way = 2 * 8.633 * 1.000296 / 299_792.458
    back = sum(((i + 0.5) / _FLASHES / 2 + under_way / gap_s) % 1 < 0.5 for i in range(_FLASHES))
    return 100 * back / _FLASHES


CASES: tuple[Case, ...] = (
    Case(
        key="product",
        unit="km/s",
        expected=lambda: 313_274.304,
        measured=lambda: engine.figures(_FIZEAU).reading_km_s,
        tolerance=1e-9,
        sources=(_PRODUCT,),
        setting=asdict(_FIZEAU),
    ),
    Case(
        key="error",
        unit="%",
        expected=lambda: 4.5,
        measured=lambda: engine.figures(_FIZEAU).error_pct,
        # Against light in empty space, as the source has it, 4.50; against light in air, as here, 4.53.
        tolerance=0.01,
        sources=(_ERROR,),
        setting=asdict(_FIZEAU),
    ),
    Case(
        key="first",
        unit="1/s",
        expected=lambda: 12.6,
        measured=lambda: engine.figures(_PAGE).first_dark,
        # Fizeau's own measurement was that far off: today's light has it at 12.05.
        tolerance=0.05,
        sources=(_FIRST,),
        setting=asdict(_FIZEAU),
    ),
    Case(
        key="marseille",
        unit="1/s",
        expected=lambda: 85.0,
        measured=lambda: engine.figures(_MARSEILLE).first_dark,
        # "approximately": 85.9.
        tolerance=0.02,
        sources=(_WHEEL,),
        setting=asdict(_MARSEILLE),
    ),
    Case(
        key="travel",
        unit="µs",
        expected=lambda: 2 * 8633 / 299_792_458 * 1.000296 * 1e6,
        measured=lambda: engine.figures(_PAGE).travel_us,
        tolerance=1e-9,
        sources=(_AIR,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="counted",
        unit="%",
        expected=_counted,
        measured=lambda: engine.figures(_PAGE).brightness_pct,
        # One flash of the 20 000 is 0.005 per cent of them: the count cannot be finer.
        tolerance=2e-4,
        sources=(_CUT,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
