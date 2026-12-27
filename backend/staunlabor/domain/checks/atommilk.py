"""Milking atoms, checked: the hour at which the column is fullest and the hour at which it is half full, against two papers of
the Journal of Nuclear Medicine Technology; the balance after a week, against the LNHB's table; three hours more patience;
what a day leaves of a flask; and, derived, two milkings a day against one.

Expected values are the sources' numbers and formulas worked by hand, never the engine's.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import isotope_generator as engine

_LAMSON_CITE = (
    "M. Lamson, C. E. Hotte and R. D. Ice, “Practical Generator Kinetics”, "
    "Journal of Nuclear Medicine Technology 4, 21–27 (1976)"
)
_LAMSON_URL = "https://tech.snmjournals.org/content/4/1/21.full.pdf"

_FULLEST = Source(
    cite="G. J. Morrissey, “Generator Technology”, Journal of Nuclear Medicine Technology 24, 245–246 (1996)",
    url="https://tech.snmjournals.org/content/24/3/245.full.pdf",
    quote="Table 1 shows that the maximum amount of 99mTc present on the generator occurs at 23 hr (actually 22.83 hr).",
)
_BALANCE = Source(
    cite="LNE – LNHB/CEA, Table de Radionucléides, Mo-99, § 1",
    url="https://www.lnhb.fr/nuclides/Mo-99_tables.pdf",
    quote="A(Tc-99m) / A(Mo-99) = p × T1/2 (Mo-99) / [ T1/2 (Mo-99) - T1/2 (Tc-99m)] = 0,963(21) […] with p = 0,876(19)",
)
_HALF_FULL = Source(
    cite=f"{_LAMSON_CITE}, fig. 3",
    url=_LAMSON_URL,
    quote="Technetium activity is 50% of maximum at 4.5 hr after prior elution",
)
_THREE_MORE = Source(
    cite=f"{_LAMSON_CITE}, example 1",
    url=_LAMSON_URL,
    quote="9 pm-7 am = 10 hr 0.817; 9 pm-10 am = 13 hr 0.907 […] The yield of a 10 am elution will be 11% greater than at 7 am.",
)
_A_DAY = Source(
    cite="Wikipedia, “Technetium-99m”",
    url="https://en.wikipedia.org/wiki/Technetium-99m",
    quote="its half-life is 6.0066 hours (meaning 93.7% of it decays to 99Tc in 24 hours)",
)
_BATEMAN = Source(
    cite="Wikipedia, “Transient equilibrium”, § Activity in transient equilibrium",
    url="https://en.wikipedia.org/wiki/Transient_equilibrium",
    quote="A_d = A_P(0) λ_d/(λ_d − λ_P) × (e^(−λ_P t) − e^(−λ_d t)) × BR + A_d(0) e^(−λ_d t)",
)
_HALF_LIVES = Source(
    cite="NUBASE2020, F. G. Kondev and others, Chinese Physics C 45, 030001 (2021), data file nubase_4.mas20",
    url="https://www-nds.iaea.org/amdc/ame2020/nubase_4.mas20.txt",
    quote="99Mo […] 65.932 h 0.005 […] 99Tc m […] 6.0066 h 0.0002",
)

_AT_BEST = engine.Cow(0.0, 22.8)
_A_WEEK = engine.Cow(0.0, 168.0)
_EARLY = engine.Cow(0.0, 4.5)
_PATIENT = engine.Cow(0.0, 13.0)
_NEXT_DAY = engine.Cow(48.0, 72.0)
_TWICE = engine.Cow(12.0, 24.0)


def _balance() -> float:
    shown = engine.figures(_A_WEEK)
    return shown.column / shown.mother


def _three_more() -> float:
    sooner = engine.figures(engine.Cow(0.0, 10.0)).column
    return 100 * (engine.figures(_PATIENT).column / sooner - 1)


def _a_day() -> float:
    shown = engine.figures(_NEXT_DAY)
    return 100 * (1 - shown.flask / shown.portion)


def _twice() -> float:
    return engine.figures(_TWICE).total / engine.figures(engine.Cow(24.0, 24.0)).total


def _twice_by_hand() -> float:
    """What twelve and what twenty-four hours bring, the common factor left out; the mother is weaker at noon."""

    def grown(hours: float) -> float:
        return 2 ** (-hours / 65.932) - 2 ** (-hours / 6.0066)

    return grown(12) * (1 + 2 ** (-12 / 65.932)) / grown(24)


CASES: tuple[Case, ...] = (
    Case(
        key="fullest",
        unit="h",
        expected=lambda: 22.83,
        measured=engine.best_wait,
        tolerance=2e-3,
        sources=(_FULLEST,),
        setting=dict(asdict(_AT_BEST)),
    ),
    Case(
        key="balance",
        unit="",
        expected=lambda: 0.963,
        measured=_balance,
        # The share of 87.6 per cent is itself uncertain by 2 per cent.
        tolerance=2e-3,
        sources=(_BALANCE,),
        setting=dict(asdict(_A_WEEK)),
    ),
    Case(
        key="half_full",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(_EARLY).fullness,
        # The paper took 6.02 and 66.48 hours, and gives the hour to one decimal.
        tolerance=0.01,
        sources=(_HALF_FULL,),
        setting=dict(asdict(_EARLY)),
    ),
    Case(
        key="three_more",
        unit="%",
        expected=lambda: 11.0,
        measured=_three_more,
        tolerance=0.02,
        sources=(_THREE_MORE,),
        setting=dict(asdict(_PATIENT)),
    ),
    Case(
        key="a_day",
        unit="%",
        expected=lambda: 93.7,
        measured=_a_day,
        tolerance=1e-3,
        sources=(_A_DAY,),
        setting=dict(asdict(_NEXT_DAY)),
    ),
    Case(
        key="twice",
        unit="",
        expected=_twice_by_hand,
        measured=_twice,
        tolerance=1e-6,
        sources=(_BATEMAN, _HALF_LIVES),
        setting=dict(asdict(_TWICE)),
        derived=True,
    ),
)
