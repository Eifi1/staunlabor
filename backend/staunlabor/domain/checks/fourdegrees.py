"""Colder, and yet bigger, checked: the turn of the level in a quartz flask against the University of Maryland's
demonstration, the level at 12 °C against 3B Scientific's own reading, the growth on freezing and the distance between
neighbours in ice against their sources; and, derived, the turn in ordinary glass and how much 250 mL grow from the
densest down to 0 °C.

What is measured is the engine's :func:`water_anomaly.figures`, which the browser port (``simulate/fourdegrees.ts``) is
held to. Two cases compare the model with a real flask and one with a rounded figure; their tolerances are that
difference and are not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_anomaly as engine

_QUARTZ = Source(
    cite="University of Maryland, Physics Lecture Demonstration Facility, I1-21 “Water near 4 degrees Celcius”",
    url="https://lecdem.physics.umd.edu/i/i1/2194-i1-21.html",
    quote="A quartz flask (very small thermal expansion) holds water at 0 degrees centigrade (in an ice bath). … The water "
    "level in the capillary tube initially goes down, but reaches a minimum level at about 4 degrees and then rises as the "
    "temperature continues to increase.",
)
_MAKER = Source(
    cite="3B Scientific, “The water anomaly”, experiment UE2010301 (04/16), table 1 (level h of the water in the riser tube)",
    url="https://3bscientific.com/product-manual/UE2010301.pdf",
    quote="4.0 3.3 … 12.0 67.2",
)
_DEVICE = Source(
    cite="3B Scientific, “Device for Demonstrating the Anomaly of Water”, 1024284 (U14318), specifications",
    url="https://3bscientific.com/ie/device-for-demonstrating-the-anomaly-of-water-1024284-3b-scientific-u14318,p_583_33691.html",
    quote="Volume: 250 ml Riser tube: 400 mm Capillary: 1.5 mm Ø",
)
_APPARENT = Source(
    cite="Wikipedia, “Thermal expansion”, §Apparent and absolute; the table gives glass 25.5 · 10⁻⁶ K⁻¹ by volume",
    url="https://en.wikipedia.org/wiki/Thermal_expansion",
    quote="The expansion of the liquid relative to the container is called its apparent expansion, while the actual expansion "
    "of the liquid is called real expansion or absolute expansion.",
)
_DENSITY = Source(
    cite="Wikipedia, “Properties of water”, the box, density at 1 atm (after Tanaka and others 2001)",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="0.99984283(84) g/mL at 0 °C … 0.99997495(84) g/mL at 3.983035(670) °C (temperature of maximum density, "
    "often 4 °C)",
)
_ICE = Source(
    cite="Wikipedia, “Ice”, §Physical properties",
    url="https://en.wikipedia.org/wiki/Ice",
    quote="An unusual property of water is that its solid form—ice frozen at atmospheric pressure—is approximately 8.3% less "
    "dense than its liquid form; this is equivalent to a volumetric expansion of 9%.",
)
_LATTICE = Source(
    cite="L. R. Scott, “A Mathematical Primer on Water Ice”, arXiv:2512.22194v1, §1.1",
    url="https://arxiv.org/pdf/2512.22194",
    quote="the density of ice Ih and Ic in our units is one water per eight cubic units … at 0 degrees Centigrade, its density "
    "is only 0.9167 grams per cubic centimeter [28]. … This would imply that the distance between two oxygens in ice I is "
    "2.767 Ångstroms at 0 degrees Centigrade.",
)

_IN_QUARTZ = engine.Setup("quartz", 4.1)
_WARM = engine.Setup("lab", 12.0)
_IN_GLASS = engine.Setup("glass", 5.6)
_COLD = engine.Setup("lab", 0.0)
_SOLID = engine.Setup("lab", 0.0, 1.0)


def _water(temp_c: float) -> float:
    """Tanaka's volume of water, as a multiple of its least, written out again here."""
    off = temp_c - 3.983035
    return 1 / (1 - off * off * (temp_c + 301.797) / (522528.9 * (temp_c + 69.34881)))


def _turn_in_glass() -> float:
    """Where the water's volume, stepped by a thousandth of a degree each way, grows as fast as glass."""
    low, high = 4.0, 12.0
    while high - low > 1e-10:
        middle = (low + high) / 2
        if (_water(middle + 1e-3) - _water(middle - 1e-3)) / 2e-3 < 25.5e-6:
            low = middle
        else:
            high = middle
    return low


CASES: tuple[Case, ...] = (
    Case(
        key="quartz",
        unit="°C",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_IN_QUARTZ).lowest_c,
        # "about 4 degrees" is read off a thermometer; quartz grows a little too: 4.09.
        tolerance=0.03,
        sources=(_QUARTZ,),
        setting=asdict(_IN_QUARTZ),
    ),
    Case(
        key="reading",
        unit="mm",
        # 67.2 − 3.3 = 63.9 mm; the model gives 56.4.
        expected=lambda: 67.2 - 3.3,
        measured=lambda: engine.figures(_WARM).above_mm,
        tolerance=0.15,
        sources=(_MAKER, _DEVICE),
        setting=asdict(_WARM),
    ),
    Case(
        key="glass",
        unit="°C",
        expected=_turn_in_glass,
        measured=lambda: engine.figures(_IN_GLASS).lowest_c,
        tolerance=1e-6,
        sources=(_APPARENT, _DENSITY),
        derived=True,
        setting=asdict(_IN_GLASS),
    ),
    Case(
        key="swells",
        unit="mL",
        # 250 · (0.99997495/0.99984283 − 1) = 0.03304 mL.
        expected=lambda: 250 * (0.99997495 / 0.99984283 - 1),
        measured=lambda: engine.figures(_COLD).swollen_ml,
        # A difference of two densities printed to eight digits: half of the last digit of each is up to 8 parts in 10⁵ of it.
        tolerance=1e-4,
        sources=(_DENSITY, _DEVICE),
        derived=True,
        setting=asdict(_COLD),
    ),
    Case(
        key="freezes",
        unit="%",
        expected=lambda: 9.0,
        measured=lambda: 100 * (engine.figures(_COLD).density_kg_m3 / engine.figures(_SOLID).density_kg_m3 - 1),
        # The source rounds to whole per cent; the page has 9.07.
        tolerance=0.01,
        sources=(_ICE,),
        setting=asdict(_SOLID),
    ),
    Case(
        key="lattice",
        unit="Å",
        expected=lambda: 2.767,
        measured=lambda: engine.packing()[0],
        # Half of the last printed digit: 0.0005 of 2.767.
        tolerance=2e-4,
        sources=(_LATTICE,),
        setting=asdict(_SOLID),
    ),
)
