"""Caesar's last breath, checked: Jeans' one molecule a breath, the molecules in a litre of
air, the atmosphere's by weighing it with the barometer (derived), the chance of at least one
where one is expected, the molecules in a drop, and Kelvin's glass in the sea (derived).

The task's references were written from memory. Jeans' passage holds, word for word, with a
breath of 400 cm³; for the half litre usual today the reckoning gives one and a half. Kelvin's
"about a hundred", as Schrödinger tells it, does not hold with today's figures: a glass of
2 dl gives about a thousand, and a hundred would take one of 63 mL. That case is therefore
worked by hand from the sea's volume, and its text says what the quotation has.

The page draws the browser port (``simulate/breath.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers or their formulas worked
by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import caesars_breath as engine

_JEANS = Source(
    cite="J. Jeans, An Introduction to the Kinetic Theory of Gases (Cambridge 1940), §17, p. 32",
    url="https://archive.org/details/introductiontoth000487mbp",
    quote="Again, a man is known to breathe out about 400 c.c. of air at each breath, so that a single breath of air must "
    "contain about 10²² molecules. The whole atmosphere of the earth consists of about 10⁴⁴ molecules. Thus one molecule "
    "bears the same relation to a breath of air as the latter does to the whole atmosphere of the earth. If we assume that "
    "the last breath of, say, Julius Caesar has by now become thoroughly scattered through the atmosphere, then the chances "
    "are that each of us inhales one molecule of it with every breath we take.",
)
_MOLAR = Source(
    cite="Wikipedia, “Molar volume”, §Ideal gases",
    url="https://en.wikipedia.org/wiki/Molar_volume",
    quote="The molar volume of an ideal gas at 1 atmosphere of pressure is 0.022413969545014... m³/mol at 0 °C",
)
_AVOGADRO = Source(
    cite="Wikipedia, “Avogadro constant”",
    url="https://en.wikipedia.org/wiki/Avogadro_constant",
    quote="It is an SI defining constant with the exact value 6.02214076×10²³ mol⁻¹ (reciprocal mole).",
)
_TRENBERTH = Source(
    cite="K. E. Trenberth, L. Smith, “The Mass of the Atmosphere: A Constraint on Global Analyses”, "
    "J. Climate 18 (2005) 864–875, abstract",
    url="https://doi.org/10.1175/JCLI-3299.1",
    quote="Global mean total surface pressure is 985.50 hPa … The mean mass of water vapor is estimated as 1.27 × 10¹⁶ kg "
    "and the dry air mass as 5.1352 ± 0.0003 × 10¹⁸ kg.",
)
_POISSON = Source(
    cite="Wikipedia, “Poisson distribution”, §Examples of probability for Poisson distributions",
    url="https://en.wikipedia.org/wiki/Poisson_distribution",
    quote="P(k = 0 overflow floods in 100 years) = 1⁰ e⁻¹ / 0! = e⁻¹ / 1 ≈ 0.368",
)
_DROP_ATOMS = Source(
    cite="Wikipedia, “Orders of magnitude (numbers)”",
    url="https://en.wikipedia.org/wiki/Orders_of_magnitude_(numbers)",
    quote="There are about 5×10²¹ atoms in a drop of water.",
)
_DROP = Source(
    cite="Wikipedia, “Drop (unit)”",
    url="https://en.wikipedia.org/wiki/Drop_(unit)",
    quote="Pharmacists have since moved to metric measurements, with a drop being rounded to exactly 0.05 mL (50 μL, that "
    "is, 20 drops per milliliter).",
)
_KELVIN = Source(
    cite="E. Schrödinger, What is Life? (Cambridge 1944), chapter 1",
    url="https://www.inist.org/library/1944.Schrodinger.What-is-Life.pdf",
    quote="Suppose that you could mark the molecules in a glass of water; then pour the contents of the glass into the ocean "
    "and stir the latter thoroughly so as to distribute the marked molecules uniformly throughout the seven seas; if then "
    "you took a glass of water anywhere out of the ocean, you would find in it about a hundred of your marked molecules.",
)
_SEA = Source(
    cite="Wikipedia, “Ocean”",
    url="https://en.wikipedia.org/wiki/Ocean",
    quote="The combined volume of water in all the oceans is roughly 1.335 billion cubic kilometers (1.335 sextillion "
    "liters, 320.3 million cubic miles).",
)

#: The portion of which, by the reckoning, exactly one molecule comes back, in litres.
_ONE_L = 0.41274178


def _glass() -> float:
    """What the engine says: a glass's molecules shared out among all the glasses of the sea."""
    f = engine.figures(engine.Mix("sea", engine.GLASS_L, engine.GLASS_L))
    return f.poured / f.portions


def _air(poured_l: float, taken_l: float) -> dict[str, float | str]:
    return {"into": "atmosphere", "poured_l": poured_l, "taken_l": taken_l}


CASES: tuple[Case, ...] = (
    Case(
        key="jeans",
        unit="",
        expected=lambda: 1e22 * 1e22 / 1e44,
        measured=lambda: engine.expected(engine.Mix(poured_l=engine.JEANS_L, taken_l=engine.JEANS_L)),
        tolerance=0.1,
        sources=(_JEANS,),
        setting=_air(0.4, 0.4),
    ),
    Case(
        key="litre",
        unit="·10²²",
        expected=lambda: 60.2214076 / (22.413969545 * 293.15 / 273.15),
        measured=lambda: engine.air_molecules(1.0) / 1e22,
        tolerance=1e-6,
        sources=(_MOLAR, _AVOGADRO),
        setting=_air(1.0, 1.0),
    ),
    Case(
        key="barometer",
        unit="·10⁴⁴",
        # Weight over gravity, less the water vapour, over a molecule of dry air.
        expected=lambda: (98_550 * 4 * math.pi * 6.371e6**2 / 9.80665 - 1.27e16) / 0.0289644 * 6.02214076e23 / 1e44,
        measured=lambda: engine.atmosphere_molecules() / 1e44,
        tolerance=0.01,
        sources=(_TRENBERTH,),
        setting=_air(0.5, 0.5),
        derived=True,
    ),
    Case(
        key="chance",
        unit="",
        expected=lambda: 1 - 0.368,
        measured=lambda: engine.figures(engine.Mix(poured_l=_ONE_L, taken_l=_ONE_L)).chance,
        tolerance=1e-3,
        sources=(_POISSON,),
        setting=_air(_ONE_L, _ONE_L),
    ),
    Case(
        key="drop",
        unit="·10²¹",
        # A water molecule is three atoms.
        expected=lambda: 5 / 3,
        measured=lambda: engine.figures(engine.Mix("lake", engine.DROP_L, engine.DROP_L)).poured / 1e21,
        tolerance=0.01,
        sources=(_DROP_ATOMS, _DROP),
        setting={"into": "lake", "poured_l": 0.00005, "taken_l": 0.00005},
    ),
    Case(
        key="glass",
        unit="",
        expected=lambda: 200 / 18 * 6.022e23 * 0.2 / 1.335e21,
        measured=_glass,
        tolerance=0.01,
        sources=(_KELVIN, _SEA),
        setting={"into": "sea", "poured_l": 0.2, "taken_l": 0.2},
        derived=True,
    ),
)
