"""A breath of silver, checked: the silver that once defined the ampere; an hour's silver in a textbook; copper with its two
electrons and gold with three; the layer of cutlery marked 90; and the middle of a disc, which gets half of the average.

The expected values are the sources' printed ones, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electroplating as engine

_EQUIVALENTS = "https://en.wikipedia.org/wiki/Electrochemical_equivalent"

_AMPERE = Source(
    cite="English Wikipedia, “International System of Electrical and Magnetic Units”, the international ampere",
    url="https://en.wikipedia.org/wiki/International_System_of_Electrical_and_Magnetic_Units",
    quote="The unvarying current which, when passed through a solution of silver nitrate in water, deposits silver at the "
    "rate of 0.001 118 00 grams per second",
)
_TEXTBOOK = Source(
    cite="OpenStax, “Chemistry 2e”, §17.7, Example 17.9",
    url="https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis",
    quote="In one process used for electroplating silver, a current of 10.23 A was passed through an electrolytic cell for "
    "exactly 1 hour. … What mass of silver was deposited at the cathode from the silver nitrate solution? … 41.19 g Ag",
)
_COPPER = Source(
    cite="English Wikipedia, “Electrochemical equivalent”, table “Eq values of some elements in kg/C”",
    url=_EQUIVALENTS,
    quote="Copper (Cu) … 3.295×10^(-7)",
)
_GOLD = Source(
    cite="English Wikipedia, “Electrochemical equivalent”, table “Eq values of some elements in kg/C”",
    url=_EQUIVALENTS,
    quote="Gold (Au) … 6.812×10^(-7)",
)
_CUTLERY = Source(
    cite="Deutsche Wikipedia, «Versilbern», Abschnitt «Grad der Versilberung»",
    url="https://de.wikipedia.org/wiki/Versilbern",
    quote="Die bei Essbesteck gebräuchliche Bezeichnung 90 oder 100 bezieht sich nicht auf die Schichtstärke des "
    "Silberüberzugs, sondern auf dessen Masse in Gramm auf 24 dm² Oberfläche. … wobei Schichtstärken von ca. 34 bis 37 µm "
    "bei 90er- sowie 45 µm bei 100er-Versilberungen entstehen.",
)
_DISC = Source(
    cite="Boshuo Wang and James D. Weiland, “Review of Newman’s Analytical Series on Disk Electrodes”, arXiv:1908.00051, "
    "equation 35 and Figure 6, after J. Newman (1966)",
    url="https://arxiv.org/abs/1908.00051",
    quote="Normalized primary current distribution. The current density at the center is only half the average.",
)

#: The minutes in which one ampere lays 90 g over the 24 pieces of 24 dm², 3.75 g a piece of 1 dm², at the old ampere's rate.
CUTLERY_MIN = 55.9


def _setting(metal: str, minutes: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the metal and the clock, at 1 A on 100 cm²."""
    return {"metal": metal, "current_a": 1.0, "area_cm2": 100.0, "minutes": minutes}


def _mg_per_coulomb(metal: str) -> float:
    """From the metal an ampere lays on in ten minutes, 600 coulombs."""
    return engine.figures(engine.Bath(metal), 10.0).mass_mg / 600


CASES: tuple[Case, ...] = (
    Case(
        key="ampere",
        unit="mg/s",
        expected=lambda: 1.118,
        measured=lambda: _mg_per_coulomb("silver"),
        # Later measurements found the old ampere 0.02 % off today's (Wikipedia, "Ampere": 1.000165 A).
        tolerance=0.0002,
        sources=(_AMPERE,),
        setting=_setting("silver", 10.0),
    ),
    Case(
        key="textbook",
        unit="g",
        expected=lambda: 41.19,
        # The page's current ends at 2 A: an hour at 1 A, times 10.23.
        measured=lambda: 10.23 * engine.figures(engine.Bath(), 60.0).mass_mg / 1000,
        # The book takes 107.9 for silver's atomic weight, 0.03 % more, and rounds the moles to four figures.
        tolerance=0.0005,
        sources=(_TEXTBOOK,),
        setting=_setting("silver", 60.0),
    ),
    Case(
        key="copper",
        unit="mg/C",
        expected=lambda: 0.3295,
        measured=lambda: _mg_per_coulomb("copper"),
        # A measurement of 1899, 0.06 % above today's constants.
        tolerance=0.001,
        sources=(_COPPER,),
        setting=_setting("copper", 10.0),
    ),
    Case(
        key="gold",
        unit="mg/C",
        expected=lambda: 0.6812,
        measured=lambda: _mg_per_coulomb("gold3"),
        # The table's figure is 0.1 % above today's constants.
        tolerance=0.0015,
        sources=(_GOLD,),
        setting=_setting("gold3", 10.0),
    ),
    Case(
        key="cutlery",
        unit="µm",
        expected=lambda: 35.5,
        measured=lambda: engine.figures(engine.Bath(), CUTLERY_MIN).layer_um,
        # The middle of "34 bis 37": either end is 4.3 % away.
        tolerance=0.043,
        sources=(_CUTLERY,),
        setting=_setting("silver", CUTLERY_MIN),
    ),
    Case(
        key="disc",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: (lambda f: f.middle_um / f.layer_um)(engine.figures(engine.Bath(), CUTLERY_MIN)),
        # The page averages over the inner tenth of the radius, 0.25 % more than at the very middle.
        tolerance=0.003,
        sources=(_DISC,),
        setting=_setting("silver", CUTLERY_MIN),
    ),
)
