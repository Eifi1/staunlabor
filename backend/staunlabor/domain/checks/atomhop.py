"""Atoms wandering through solid metal, checked: gold in lead at lead's melting point, at 251 °C against Roberts-Austen's rods of 1896, and after four
years against the slices he assayed in 1900; how much faster gold is than lead itself; how often a lead atom changes its place; how far marked lead
gets in the same four years.

Read on 2026-12-28: Roberts-Austen 1896 and 1900 (whole, scans at the Internet Archive), Decker, Melville and Vanfleet 1979 (whole), Mehrer and
Stolwijk 2009 (whole), Wikipedia on Fick's laws and lead. Of Nachtrieb and Handler 1955 only the abstract was read.

Roberts-Austen's paper of 1900 does not agree with itself on the first slice: 1 oz. 6 dwt. a ton is 40 g a tonne, but the 0.00005 g he says its gold
weighed would be 97 g a tonne in a slice 0.88 cm across and 0.75 mm thick. ``slices`` takes his two contents a ton, which are of one kind. With the
weight the fourth slice would hold 2.4 % of the first and the depth be 3.9 mm, not 4.6: the model would then lie 43 % above it and miss the tolerance.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vacancy_diffusion as engine

_DECKER_CITE = (
    "D. L. Decker, J. G. Melville and H. B. Vanfleet, “De-enhancement of gold diffusion in lead by impurities in the lead”, "
    "Physical Review B 20, 3036 (1979)"
)
_DECKER_URL = "https://doi.org/10.1103/PhysRevB.20.3036"
_MELT = Source(
    cite=f"{_DECKER_CITE}, p. 3040",
    url=_DECKER_URL,
    quote="and the diffusion constant at the melting temperature of lead D melt = (2.265 ± 0.029) × 10⁻⁶ cm²/sec.",
)
_GOLD = Source(
    cite=f"{_DECKER_CITE}, p. 3040",
    url=_DECKER_URL,
    quote="An analysis of our diffusion measurements of Au in pure lead over the range 60 to 300 °C yielded the results: the pre-exponential factor "
    "D₀ = (5.2 ± 0.3) × 10⁻³ cm²/sec, the activation energy Q = 9230 ± 70 cal/mole",
)
_ORDERS = Source(
    cite=f"{_DECKER_CITE}, introduction",
    url=_DECKER_URL,
    quote="The diffusion rate was found to be some five orders of magnitude faster than that of self-diffusion in lead",
)
_HISTORY_URL = "https://doi.org/10.62721/diffusion-fundamentals.11.453"
_ROD = Source(
    cite="H. Mehrer and N. A. Stolwijk, “Heroes and Highlights in the History of Diffusion”, Diffusion Fundamentals 11, 1 (2009), § 2.3",
    url=_HISTORY_URL,
    quote="Our analysis yields D_Au = 5.1x10⁻⁷ cm²s⁻¹ (0.044 cm²d⁻¹) at 251 °C, which is about 50% higher than the initially reported value",
)
_HOPS = Source(
    cite="H. Mehrer and N. A. Stolwijk 2009, § 2.9, eq. (18) and the table of correlation factors",
    url=_HISTORY_URL,
    quote="For a cubic Bravais lattice the tracer self-diffusion coefficient can be written as D = 1/6 f d² n/t … Face-centered cubic … "
    "Vacancy mechanism 0.7815",
)
_LEAD = Source(
    cite="N. H. Nachtrieb and G. S. Handler, “Self-Diffusion in Lead”, Journal of Chemical Physics 23, 1569 (1955), abstract",
    url="https://doi.org/10.1063/1.1742387",
    quote="The rate of self-diffusion in single crystals of high purity lead has been measured over the temperature range 174° to 322°C by means of "
    "RaD. The data are fitted by the least squares equation D=0.281 ×exp[—24 210/RT] cm2 sec-1.",
)
_ASSAY = Source(
    cite="W. Roberts-Austen, “On the Diffusion of Gold in Solid Lead at the Ordinary Temperature”, Proceedings of the Royal Society 67, 101 (1900)",
    url="https://archive.org/details/paper-doi-10_1098_rspl_1900_0004",
    quote="its temperature varied but little from a mean of 18° C. … the first slice was approximately 0·75 mm. thick, but the succeeding layers were "
    "about 2·3 mm. thick. … the amount of gold found in the richest layer of lead represents no less than 1 oz. 6 dwts. of gold per ton … while the "
    "amount in even the poorest layer is 1½ dwt. per ton.",
)
_FICK = Source(
    cite="Wikipedia, “Fick's laws of diffusion”, example solution 1",
    url="https://en.wikipedia.org/wiki/Fick%27s_laws_of_diffusion",
    quote="n(x,t) = n₀ erfc(x/(2√(Dt))), where erfc is the complementary error function.",
)
_LATTICE = Source(
    cite="Wikipedia, “Lead”, infobox",
    url="https://en.wikipedia.org/wiki/Lead",
    quote="lattice constant = a = 494.99 pm (at 20 °C)",
)

#: The gas constant, cal/(mol·K); four years, s; lead's neighbours, m.
_R = 1.98720425864
_FOUR_YEARS_S = 4 * 31_557_600
_NEIGHBOUR_M = 494.99e-12 / 2**0.5


def _lead_m2_s(celsius: float) -> float:
    return 0.281e-4 * math.exp(-24210 / (_R * (celsius + 273.15)))


def _mean(depth: float, start: float, end: float) -> float:
    """``erfc(x/depth)`` over a slice, a thousand thin ones added up."""
    step = (end - start) / 1000
    return sum(math.erfc((start + (i + 0.5) * step) / depth) for i in range(1000)) / 1000


def _assayed_depth_mm() -> float:
    """The depth ``2√(D·t)`` at which the fourth slice holds 1.5 parts of gold where the first holds 26, by halving."""
    low, high = 1.0, 20.0
    for _ in range(60):
        middle = (low + high) / 2
        if _mean(middle, 5.35, 7.65) / _mean(middle, 0.0, 0.75) < 1.5 / 26:
            low = middle
        else:
            high = middle
    return low


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"way": s.way, "celsius": s.celsius, "years": s.years}


_HOT = engine.Setup("gold", 320.0, 0.01)
_RODS = engine.Setup("gold", 251.0, 0.08)
_WARM = engine.Setup("gold", 200.0, 0.03)
_YEARS = engine.Setup("gold", 18.0, 4.0)
_WAIT = engine.Setup("lead", 251.0, 0.08)
_STILL = engine.Setup("lead", 18.0, 4.0)

CASES: tuple[Case, ...] = (
    Case(
        key="melt",
        unit="cm²/s",
        # The source's value at 327.46 °C, brought to 320 °C with its own Q.
        expected=lambda: 2.265e-6 * math.exp(-9230 / _R * (1 / 593.15 - 1 / 600.61)),
        measured=lambda: engine.figures(_HOT).gold_cm2_s,
        # The source rounds D₀ to two digits; its D at the melting point is good to 1.3 %.
        tolerance=0.013,
        sources=(_MELT, _GOLD),
        setting=_setting(_HOT),
        derived=True,
    ),
    Case(
        key="rod",
        unit="cm²/s",
        expected=lambda: 5.1e-7,
        measured=lambda: engine.figures(_RODS).gold_cm2_s,
        # Older values lie below the newer ones, by impurities and by the gold itself (Decker and others).
        tolerance=0.5,
        sources=(_ROD,),
        setting=_setting(_RODS),
    ),
    Case(
        key="orders",
        unit="",
        expected=lambda: 5.0,
        measured=lambda: math.log10(engine.figures(_WARM).ratio),
        # "Some five orders of magnitude", with no temperature named: 5.2 at 200 °C.
        tolerance=0.05,
        sources=(_ORDERS,),
        setting=_setting(_WARM),
    ),
    Case(
        key="slices",
        unit="mm",
        expected=_assayed_depth_mm,
        measured=lambda: engine.figures(_YEARS).gold_mm,
        # One of four rods, "of the same order", their contact uneven. Not covered: the first slice's gold by its weight (see above).
        tolerance=0.25,
        sources=(_ASSAY, _FICK),
        setting=_setting(_YEARS),
        derived=True,
    ),
    Case(
        key="wait",
        unit="µs",
        expected=lambda: 1e6 * 0.7815 * _NEIGHBOUR_M**2 / (6 * _lead_m2_s(251)),
        measured=lambda: 1e6 * engine.figures(_WAIT).wait_s,
        tolerance=1e-6,
        sources=(_HOPS, _LEAD, _LATTICE),
        setting=_setting(_WAIT),
        derived=True,
    ),
    Case(
        key="still",
        unit="nm",
        expected=lambda: 2e9 * math.sqrt(_lead_m2_s(18) * _FOUR_YEARS_S),
        measured=lambda: 1e6 * engine.figures(_STILL).lead_mm,
        tolerance=1e-6,
        sources=(_LEAD, _FICK),
        setting=_setting(_STILL),
        derived=True,
    ),
)
