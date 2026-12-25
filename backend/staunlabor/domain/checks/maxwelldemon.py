"""Maxwell's demon, checked against Landauer's least heat for a wiped bit, as it is quoted and as it was measured; and derived,
where sorting must end if the sides hold very many molecules, what that is worth, and the bill for the notes.

Read on 2026-12-25: Bérut, Petrosyan and Ciliberto as arXiv keeps it, whole; three articles of Wikipedia from their wikitext.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import maxwell_demon as engine

_BERUT = (
    "A. Bérut, A. Petrosyan, S. Ciliberto, “Information and thermodynamics: Experimental verification of Landauer's erasure "
    "principle”, J. Stat. Mech. 2015, P06015"
)
_BERUT_URL = "https://arxiv.org/abs/1503.06537"

_BIT = Source(
    cite=f"{_BERUT}, section 1",
    url=_BERUT_URL,
    quote="It states that any logically irreversible transformation of classical information is necessarily accompanied by the "
    "dissipation of at least kB T ln 2 of heat per lost bit, where kB is the Boltzmann constant and T is the temperature. "
    "This quantity represents only ∼ 3 × 10−21 J at room temperature (300 K)",
)
_FIT = Source(
    cite=f"{_BERUT}, section 3.2",
    url=_BERUT_URL,
    quote="If we do a fit with two free parameters ⟨Q⟩→0 = A + B/τ, we find A = 0.72 kB T which is close to kB T ln 2 ≈ 0.693 kB T.",
)
_ERROR = Source(
    cite=f"{_BERUT}, figure 8, caption",
    url=_BERUT_URL,
    quote="The errors bars are ±0.15 kB T estimated from the reproductibility of measurement with same parameters.",
)
_SORT = Source(
    cite="J. C. Maxwell, Theory of Heat (1871), quoted in Wikipedia, “Maxwell's demon”",
    url="https://en.wikipedia.org/wiki/Maxwell%27s_demon",
    quote="opens and closes this hole, so as to allow only the swifter molecules to pass from A to B, and only the slower "
    "molecules to pass from B to A. He will thus, without expenditure of work, raise the temperature of B and lower that of A, "
    "in contradiction to the second law of thermodynamics.",
)
_PLANE = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, § Relaxation to the 2D Maxwell–Boltzmann distribution",
    url="https://en.wikipedia.org/wiki/Maxwell%E2%80%93Boltzmann_distribution",
    quote="For particles confined to move in a plane, the speed distribution is given by "
    "P(s < |v| < s + ds) = (m s / k_B T) exp(−m s² / 2 k_B T) ds",
)
_ENTROPY = Source(
    cite="Wikipedia, “Ideal gas”, § Thermodynamic potentials",
    url="https://en.wikipedia.org/wiki/Ideal_gas",
    quote="Expressing the entropy as a function of T, V, and N: S/(k_B N) = ln(V T^ĉ_V / (N Φ))",
)

_K = 1.380649e-23
#: Read off the paper, in k·T.
_MEASURED, _MEASURED_ERROR = 0.72, 0.15


def _part(low: float, high: float) -> tuple[float, float]:
    """Of a flat gas the share with energies between two bounds, in ``k·T``, and their mean energy, summed slice by slice."""
    slices = 200_000
    width = (high - low) / slices
    share = energy = 0.0
    for i in range(slices):
        e = low + (i + 0.5) * width
        share += math.exp(-e) * width
        energy += e * math.exp(-e) * width
    return share, energy / share


def _worth_zj() -> float:
    """What sixty molecules sorted at the mean energy are worth, were each side as even as one of very many."""
    fallen = 0.0
    for share, mean in (_part(0.0, 1.0), _part(1.0, 40.0)):
        # Thirty of a side at the start: 2·share is how many times as many stand there now.
        fallen -= 60 * share * math.log(mean / (2 * share))
    return _K * 300 * fallen / 1e-21


def _sorted() -> engine.Figures:
    setup = engine.Setup()
    return engine.figures(engine.to_end(engine.fresh(setup), setup), setup)


def _setting(sort: float) -> dict[str, float | str]:
    """The page's start; with ``sorted`` 1 the demon has finished."""
    return {"threshold": 1.0, "temperature_k": 300.0, "seed": 2, "sorted": sort}


def _bit() -> float:
    return engine.figures(engine.fresh(engine.Setup()), engine.Setup()).bit_zj


CASES: tuple[Case, ...] = (
    Case(
        key="bit",
        unit="10⁻²¹ J",
        expected=lambda: 3.0,
        measured=_bit,
        # The source gives one digit.
        tolerance=0.05,
        sources=(_BIT,),
        setting=_setting(0),
    ),
    Case(
        key="measured",
        unit="kT",
        expected=lambda: _MEASURED,
        measured=lambda: _bit() * 1e-21 / (_K * 300),
        # The error bar of the paper's points; the fit's own error is not given.
        tolerance=_MEASURED_ERROR / _MEASURED,
        sources=(_FIT, _ERROR),
        setting=_setting(0),
    ),
    Case(
        key="hot",
        unit="K",
        expected=lambda: 300 * _part(1.0, 40.0)[1],
        measured=lambda: _sorted().right_k or 0.0,
        # Sixty molecules stand for very many.
        tolerance=0.005,
        sources=(_SORT, _PLANE),
        derived=True,
        setting=_setting(1),
    ),
    Case(
        key="cold",
        unit="K",
        expected=lambda: 300 * _part(0.0, 1.0)[1],
        measured=lambda: _sorted().left_k or 0.0,
        tolerance=0.02,
        sources=(_SORT, _PLANE),
        derived=True,
        setting=_setting(1),
    ),
    Case(
        key="worth",
        unit="10⁻²¹ J",
        expected=_worth_zj,
        measured=lambda: _sorted().worth_zj,
        tolerance=0.02,
        sources=(_ENTROPY, _PLANE),
        derived=True,
        setting=_setting(1),
    ),
    Case(
        key="bill",
        unit="10⁻²¹ J",
        # The page's tile says how often the demon looked in this start.
        expected=lambda: 412 * _K * 300 * math.log(2) / 1e-21,
        measured=lambda: engine.course(engine.Setup())[-1][2],
        tolerance=1e-9,
        sources=(_BIT,),
        derived=True,
        setting=_setting(1),
    ),
)
