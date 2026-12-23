"""How soap carries grease into water, checked: the limits of a tail of eleven
carbons and of SDS, against the Bureau of Standards' list of 1971 (the page's rule
is laid through three other values of it); the single molecules left at six times
the limit, by the law of mass action as Wikipedia writes it; the molecules in a
ball against the 62 usually given; the grease in three per cent of SDS against the
measured one; and the soap a gram of grease takes (derived).

The task's references were written from memory. Mukerjee and Mysels's list is open
and has every limit used here; its scan was read, and the letters it garbles were
read off the page's sense. The aggregation number of 62 (Turro and Yekta 1978) and
the solubility of hexadecane (Ariyaprakai and Dungan 2007) were read in the
sources that quote them, not in the papers, which are not open.

There is no time loop: the page draws the browser port (``simulate/soap.ts``), held
to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import soap_micelles as engine

_URL_NBS = "https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds36.pdf"
_CITE_NBS = (
    "P. Mukerjee and K. J. Mysels, Critical Micelle Concentrations of Aqueous Surfactant Systems, NSRDS-NBS 36 (1971)"
)
_URL_THERMO = "https://en.wikipedia.org/wiki/Thermodynamics_of_micellization"

_MEANS = Source(
    cite=f"{_CITE_NBS}, §3",
    url=_URL_NBS,
    quote="micelles are undetectable in dilute solutions of the monomers, and become detectable over a narrow range of "
    "concentrations as the total concentration of solute is increased, above which nearly all additional solute "
    "material forms micelles.",
)
_UNDECYL = Source(
    cite=f"{_CITE_NBS}, Table of Recommended and Selected Critical Micelle Concentrations, compound 311",
    url=_URL_NBS,
    quote="SODIUM UNDECYL 1-SULFATE … 21 … 1.60 × 10-2 M … TURBIDITY PLT LITE SCATR … HUIS",
)
_SDS = Source(
    cite=f"{_CITE_NBS}, Table of Recommended and Selected Critical Micelle Concentrations, compound 1",
    url=_URL_NBS,
    quote="SODIUM DODECYL 1 SULFATE … 25 … 8.2 × 10-3 M … AA … SURFACE TNSN LINEAR PLOT … ELWO MYSE",
)
_MASS_ACTION = Source(
    cite="Wikipedia, “Thermodynamics of micellization”, §Non-ionic micelles",
    url=_URL_THERMO,
    quote="In combination with the law of conservation of mass, the system is fully specified by: S_tot = [S] + nK[S]^n, "
    "where S_tot is the total surfactant concentration. … the micellization constant is given by "
    "K = (n−2)/(n²(2n−1)) (CMC · (2n²−n)/(2n²−2))^(1−n) for n > 2.",
)
_COUNT = Source(
    cite="Wikipedia, “Sodium dodecyl sulfate”, §Physicochemical properties",
    url="https://en.wikipedia.org/wiki/Sodium_dodecyl_sulfate",
    quote="The critical micelle concentration (CMC) in water at 25 °C is 8.2 mM, and the aggregation number at this "
    "concentration is usually considered to be about 62.",
)
_FULL = Source(
    cite="R. Nagarajan, Molecular Packing Parameter and Surfactant Self-Assembly, Langmuir 18 (2002) 31, Table 1",
    url="https://doi.org/10.1021/la010831y",
    quote="largest aggregation number gmax … 4πlo³/3vo … gmax is the largest aggregation number possible for the given "
    "geometry based on the constraint that the aggregate core is filled and the tail cannot stretch beyond its "
    "extended length.",
)
_HELD = Source(
    cite="K. Rahn-Chique, O. Barrientos and G. Urbina-Villalba, Nanoemulsion stability above the critical micelle "
    "concentration, arXiv:1710.09503, after Ariyaprakai and Dungan 2007",
    url="https://arxiv.org/abs/1710.09503",
    quote="SDS solutions of 1, 2, 3 and 4 wt% can solubilize: 0.007, 0.036, 0.067 and 0.109 wt% of hexadecane after 700 "
    "hours [Ariyaprakai, 2007]. These values suggest an approximate average of two molecules of hexadecane per SDS "
    "micelle [Ariyaprakai, 2007].",
)

#: The sources' numbers, written out again by hand; the molar masses from the formulas.
_SDS_G_MOL = 288.38
_CETANE_G_MOL = 226.448
_FLOCKHART = {10: 32.7, 12: 8.16, 14: 2.05}
#: Three per cent by weight, 30 g/L.
_THREE_PER_CENT = 30 / _SDS_G_MOL * 1000


def _setting(tail: int, total: float) -> dict[str, float | str]:
    return {"tail": float(tail), "total_mmol": total}


def _shown(tail: int, total: float) -> engine.SoapFigures:
    return engine.figures(engine.Bath(tail, total))


def _singles_by_hand(total: float) -> float:
    """``[S] = ((S_tot − [S])/(nK))^(1/n)`` put into itself, from the limit: a power of 1/56 settles at once."""
    n = 56
    limit = (_FLOCKHART[10] * _FLOCKHART[12] * _FLOCKHART[14]) ** (1 / 3)
    k_part = (n - 2) / (n * (2 * n - 1))
    bend = limit * (2 * n * n - n) / (2 * n * n - 2)
    s = limit
    for _ in range(40):
        s = bend * ((total - s) / (k_part * bend)) ** (1 / n)
    return s


def _price() -> float:
    """Grams of soap that carry one more gram of grease, read off two baths of the page."""
    less, more = _shown(12, 50.0), _shown(12, 100.0)
    return (more.in_balls_mmol - less.in_balls_mmol) * _SDS_G_MOL / 1000 / (more.grease_g_l - less.grease_g_l)


CASES: tuple[Case, ...] = (
    Case(
        key="eleven",
        unit="mmol/L",
        expected=lambda: 16.0,
        measured=lambda: _shown(11, 16.0).limit_mmol,
        # The list's other method has 14.2, and 16.0 is 13 per cent above it.
        tolerance=0.13,
        sources=(_UNDECYL, _MEANS),
        setting=_setting(11, 16.0),
    ),
    Case(
        key="sds",
        unit="mmol/L",
        expected=lambda: 8.2,
        measured=lambda: _shown(12, 8.2).limit_mmol,
        # The list's selected values at 25 °C lie between 8.06 and 8.4.
        tolerance=0.025,
        sources=(_SDS, _MEANS),
        setting=_setting(12, 8.2),
    ),
    Case(
        key="singles",
        unit="mmol/L",
        # 9.08 of 50: the rest, 40.9, is in balls.
        expected=lambda: _singles_by_hand(50.0),
        measured=lambda: _shown(12, 50.0).singles_mmol,
        tolerance=1e-9,
        sources=(_MASS_ACTION, _MEANS),
        setting=_setting(12, 50.0),
    ),
    Case(
        key="ball",
        unit="",
        expected=lambda: 62.0,
        measured=lambda: float(_shown(12, 20.0).ball),
        # A perfect ball, full, its tails stretched: 56 is all it takes.
        tolerance=0.12,
        sources=(_COUNT, _FULL),
        setting=_setting(12, 20.0),
    ),
    Case(
        key="grease",
        unit="g/L",
        expected=lambda: 0.67,
        measured=lambda: _shown(12, _THREE_PER_CENT).grease_g_l,
        # "An approximate average of two": the four measured baths come to 0.7, 1.5, 1.7 and 2.1 a ball of 56.
        tolerance=0.25,
        sources=(_HELD,),
        setting=_setting(12, round(_THREE_PER_CENT, 1)),
    ),
    Case(
        key="price",
        unit="",
        # 28 of SDS to one of hexadecane: 28·288.38/226.448 = 35.7 g.
        expected=lambda: 56 / 2 * _SDS_G_MOL / _CETANE_G_MOL,
        measured=_price,
        tolerance=1e-9,
        sources=(_HELD, _FULL),
        derived=True,
        setting=_setting(12, 100.0),
    ),
)
