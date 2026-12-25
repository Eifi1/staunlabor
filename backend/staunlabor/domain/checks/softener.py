"""Lime swapped for salt, checked: the sodium the water takes along against the leaflet of the Swiss water trade; the beads
beside a brine of rock salt, and what they later let through, against the worked example of a patent on softening; the water
half a litre of beads lasts (derived); and the share of full beads that 100 g of salt frees, by the theory of the
undisturbed column (derived).

The task named three articles of Wikipedia; they tell the principle and no numbers. The balance with its ``K`` and the example
come from US patent 8,663,476 (its equation 3), the capacity from a resin's data sheet, the degrees from the leaflet W10 027.
Dow's table of selectivity (sodium 1.56, calcium 4.06, both against hydrogen) was read and not used: it does not say in which
units its numbers for ions of two charges are. How many beads a dishwasher holds no source read states: half a litre is assumed.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ion_exchange as engine

_URL_PATENT = "https://patents.google.com/patent/US8663476B2/en"
_CITE_PATENT = "US patent 8,663,476 B2, Water softener regeneration (2014)"
_URL_LEAFLET = (
    "https://www.wvrj.ch/assets/docs/Merkblaetter/W10027_Merkblatt-Enthaertungsanlagen-Ionenaustauscher_2015.pdf"
)
_CITE_LEAFLET = "SVGW, Merkblatt W10 027 d, Enthärtungsanlagen – Ionenaustauscher (Juni 2015)"

_SODIUM = Source(
    cite=f"{_CITE_LEAFLET}, §8",
    url=_URL_LEAFLET,
    quote="Um die Wasserhärte in einem Liter um 1°fH zu vermindern, werden 4,6 mg Natrium benötigt.",
)
_DEGREES = Source(
    cite=f"{_CITE_LEAFLET}, §4, Tab. 1",
    url=_URL_LEAFLET,
    quote="Stoffmenge mmol/l … 1 … Grad französische Härte °fH … 10",
)
_BALANCE = Source(
    cite=f"{_CITE_PATENT}, equations 3 and 4",
    url=_URL_PATENT,
    quote="where r and s are the resin and water phases respectively, Hr and Hs are the equivalent fractions of divalent "
    "ions in the resin and water phases respectively, Cr and Co are the ion exchange capacity and TDS expressed as ppm CaCO3 "
    "of the resin and water respectively … and Cr for common SAC resins is generally equal to 2 eq/l … or an average value "
    "for both of 3 for typical mixed water, then Equation 3 reduces to: Hr/(1−Hr)^2=300,000/Co·Hs/(1−Hs)^2",
)
_BRINE = Source(
    cite=f"{_CITE_PATENT}, worked example, first step",
    url=_URL_PATENT,
    quote="also assume a typical brine concentration of 10% as NaCl or 8.547% when expressed as CaCO3 or 85,470 ppm as "
    "CaCO3 … Hr/(1−Hr)^2=300,000/85470·(0.01879/(1−0.01879)^2 Hr/(1−Hr)^2=0.06850",
)
_LEAK = Source(
    cite=f"{_CITE_PATENT}, worked example, second step",
    url=_URL_PATENT,
    quote="0.06850=300,000/6000·Hs/(1−Hs)^2 Solving this for Hs provides: Hs=˜0.00137=fraction of the raw water TDS=8.2 ppm "
    "total hardness.",
)
_CAPACITY = Source(
    cite="Dow, Product Data Sheet AMBERLITE IR120 Na, Form No. 177-03000-0313",
    url="https://carbotecnia.info/PDF/medfiltrantes/IR-120.pdf",
    quote="It is used for water softening (in Na+ form) … Total exchange capacity ≥ 2.00 eq/L (Na+ form)",
)
_REVERSED = Source(
    cite="F. de Dardel, Ion exchange, “Regeneration of a water softener”",
    url="https://dardel.info/IX/IX_Intro.html",
    quote="Regeneration can only be performed when the concentration of the regenerant is high, typically 1000 times higher "
    "than the concentration in normal water. For instance, salt is used as a brine with 10 % (about 100 g/L) concentration. "
    "At this stage, you will have understood why you put salt in your dishwasher",
)

#: The sources' numbers, written out again by hand. A gram of CaCO3 in a litre is 0.02 equivalents.
_BRINE_EQ_L = 85_470 / 50_000
_WATER_EQ_L = 6_000 / 50_000
_K, _Q = 3.0, 2.0


def _setting(phase: str, **values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's softener, what flows and how far, and what the case changes."""
    page = {"hardness_fh": 30.0, "resin_l": 0.5, "salt_g": 100.0, "brine_g_l": 100.0, "part": 120.0}
    return {**page, **values, "phase": phase}


def _odds(y: float) -> float:
    return y / (1 - y) ** 2


def _undisturbed(poured: float, conc: float) -> float:
    """The freed share of full beads after ``poured`` times their charge of pure brine, without any mixing: each composition
    ``x`` leaves once ``dy/dx = poured``; by then ``poured·x`` has left with the water on top of what the beads still lost."""
    lean = _K * _Q / conc

    def y(x: float) -> float:
        a = lean * x / (1 - x) ** 2
        return 1 + 1 / (2 * a) - math.sqrt(1 / a + 1 / (4 * a * a))

    low, high = 1e-6, 1 - 1e-6
    for _ in range(60):
        x = (low + high) / 2
        slope = (y(x + 5e-7) - y(x - 5e-7)) / 1e-6
        low, high = (x, high) if slope > poured else (low, x)
    return poured * x + 1 - y(x)


CASES: tuple[Case, ...] = (
    Case(
        key="sodium",
        unit="mg/L",
        # 30 · 4.6 mg = 138 mg; the page 137.94.
        expected=lambda: 30 * 4.6,
        measured=lambda: engine.figures(engine.Softener()).sodium_mg_l,
        # The leaflet gives two figures.
        tolerance=0.01,
        sources=(_SODIUM,),
        setting=_setting("water", part=60.0),
    ),
    Case(
        key="brine",
        unit="",
        expected=lambda: 0.06850,
        measured=lambda: _odds(engine.beads_share(0.01879, _BRINE_EQ_L)),
        # The source rounds to four figures.
        tolerance=1e-3,
        sources=(_BRINE, _BALANCE),
        setting=_setting("brine"),
    ),
    Case(
        key="leak",
        unit="mg/L",
        expected=lambda: 8.2,
        measured=lambda: 6000 * engine.water_share(engine.beads_share(0.01879, _BRINE_EQ_L), _WATER_EQ_L),
        # The source rounds to two figures.
        tolerance=0.01,
        sources=(_LEAK, _BRINE, _BALANCE),
        # The source's water carries ten times the ions of the hardest on the slider: the page shows the brine before it.
        setting=_setting("brine", hardness_fh=60.0),
    ),
    Case(
        key="lasts",
        unit="L",
        # 0.5 L · 2 eq/L over 2 · 3 mmol/L: 166.7 L.
        expected=lambda: 0.5 * 2 / (2 * 30 / 10 * 1e-3),
        measured=lambda: engine.figures(engine.Softener()).full_l,
        tolerance=1e-9,
        sources=(_CAPACITY, _DEGREES),
        derived=True,
        setting=_setting("water", part=80.0),
    ),
    Case(
        key="freed",
        unit="%",
        # 92.4 % without mixing, 90.6 % in the page's column.
        expected=lambda: 100 * _undisturbed(100 / 58.44, 100 / 58.44),
        measured=lambda: 100 * engine.figures(engine.Softener()).freed,
        # The page's 40 slices mix the brine a little, which costs two hundredths.
        tolerance=0.03,
        sources=(_BALANCE, _CAPACITY, _REVERSED),
        derived=True,
        setting=_setting("brine"),
    ),
)
