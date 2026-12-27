"""The checks of "Better, and yet worse": the two overall rates of the kidney stones, Berkeley's women, a baseball player, and two
figures worked out from the stones' counts.

The expected values are the sources' own counts, divided here and not by the engine; the page's rates are rounded to three
decimals of a per cent, which is what the tolerances allow for."""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import simpson_paradox as engine

_STONES = Source(
    cite="C. R. Charig, D. R. Webb, S. R. Payne, J. E. Wickham, “Comparison of treatment of renal calculi by open surgery, "
    "percutaneous nephrolithotomy, and extracorporeal shockwave lithotripsy”, Br Med J 292 (1986) 879 (abstract)",
    url="https://doi.org/10.1136/bmj.292.6524.879",
    quote="Success was achieved in 273 (78%) patients after open surgery, 289 (83%) after percutaneous nephrolithotomy, 301 "
    "(92%) after ESWL",
)
_BY_SIZE = Source(
    cite="Wikipedia, “Simpson's paradox”, §Kidney stone treatment (after Charig et al. 1986 and Julious and Mullee 1994)",
    url="https://en.wikipedia.org/wiki/Simpson%27s_paradox",
    quote="Small stones … 93% (81/87) … 87% (234/270) … Large stones … 73% (192/263) … 69% (55/80) … Both … 78% (273/350) … "
    "83% (289/350)",
)
_BASEBALL = Source(
    cite="Wikipedia, “Simpson's paradox”, §Batting averages (after K. Ross, “A Mathematician at the Ballpark”, 2004)",
    url="https://en.wikipedia.org/wiki/Simpson%27s_paradox",
    quote="Derek Jeter … 12/48 … .250 … 183/582 … .314 … 195/630 … .310",
)
_BERKELEY = Source(
    cite="R, package datasets, “Student Admissions at UC Berkeley” (UCBAdmissions, after Bickel, Hammel and O'Connell 1975)",
    url="https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/UCBAdmissions.html",
    quote="There were 2691 male applicants, of whom 1198 (44.5%) were admitted, compared with 1835 female applicants of whom 557 "
    "(30.4%) were admitted.",
)


def _page(example: str) -> engine.Outcome:
    return engine.outcome(engine.EXAMPLES[example])


def _setting(example: str) -> dict[str, float | str]:
    return dict(asdict(engine.EXAMPLES[example]))


CASES: tuple[Case, ...] = (
    Case(
        key="open",
        unit="%",
        expected=lambda: 100 * 273 / 350,
        measured=lambda: _page("stones").total_a,
        tolerance=2e-5,
        sources=(_STONES,),
        setting=_setting("stones"),
    ),
    Case(
        key="keyhole",
        unit="%",
        expected=lambda: 100 * 289 / 350,
        measured=lambda: _page("stones").total_b,
        tolerance=2e-5,
        sources=(_STONES,),
        setting=_setting("stones"),
    ),
    Case(
        key="berkeley",
        unit="%",
        # The counts of the data set: 557 women admitted of 1835, the page has them in two groups of departments.
        expected=lambda: 100 * 557 / 1835,
        measured=lambda: _page("berkeley").total_a,
        tolerance=2e-5,
        sources=(_BERKELEY,),
        setting=_setting("berkeley"),
    ),
    Case(
        key="baseball",
        unit="%",
        expected=lambda: 100 * 195 / 630,
        measured=lambda: _page("baseball").total_b,
        tolerance=2e-5,
        sources=(_BASEBALL,),
        setting=_setting("baseball"),
    ),
    Case(
        key="level",
        unit="%",
        # B's mean set equal to A's 273 of 350 and solved for the share of large stones.
        expected=lambda: 100 * (234 / 270 - 273 / 350) / (234 / 270 - 55 / 80),
        measured=lambda: _page("stones").level_share or 0.0,
        # Not 1e-6: the difference of two rates rounded to a thousandth of a per cent, divided by a small one.
        tolerance=1e-4,
        sources=(_BY_SIZE,),
        derived=True,
        setting=_setting("stones"),
    ),
    Case(
        key="same_mix",
        unit="%",
        # Both had 350 patients, so the mix halfway is that of all 700: 357 small stones, 343 large ones.
        expected=lambda: 100 * (357 * 81 / 87 + 343 * 192 / 263) / 700,
        measured=lambda: _page("stones").same_a,
        # Not 1e-6: the page's rates are rounded to a thousandth of a per cent.
        tolerance=2e-5,
        sources=(_BY_SIZE,),
        derived=True,
        setting=_setting("stones"),
    ),
)
