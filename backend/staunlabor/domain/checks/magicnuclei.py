"""Numbers that nuclei like, checked: the numbers at which a plain oscillator closes, against its
formula; the largest of the seven magic numbers, against Goeppert Mayer's list; the gap at 28 by
hand from the Hamiltonian (derived); what the last neutron of tin-132 and the first one too many in
lead cost, against the Atomic Mass Evaluation's own separation energies; and the model's gap at tin's
82 against the step measured there (derived, and only roughly alike).

The engine works the separation energies out of the evaluation's masses (``mass_1.mas20``); the values
they are held to are printed in another of its files (``rct2_1.mas20``). Goeppert Mayer's Nobel lecture
gives tin eleven stable isotopes; today's count, ten, is the page's, after Wikipedia.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import nuclear_shells as engine

_URL_SHELL = "https://en.wikipedia.org/wiki/Nuclear_shell_model"
_URL_NILSSON = "https://en.wikipedia.org/wiki/Nilsson_model"
_URL_MAYER = "https://www.nobelprize.org/uploads/2018/06/mayer-lecture.pdf"
_CITE_MAYER = "M. Goeppert Mayer, “The shell model”, Nobel Lecture, December 12, 1963"

_OSCILLATOR = Source(
    cite="Wikipedia, “Nuclear shell model”, §Modified harmonic oscillator model",
    url=_URL_SHELL,
    quote="Thus, the magic numbers would be \\sum_{n=0}^k (n+1)(n+2) = \\frac{(k+1)(k+2)(k+3)} 3 for all integer k. "
    "This gives the following magic numbers: 2, 8, 20, 40, 70, 112, ..., which agree with experiment only in the "
    "first three entries.",
)
_NO_TRACE = Source(
    cite=f"{_CITE_MAYER}, p. 28",
    url=_URL_MAYER,
    quote="There is no experimental trace of a gap in the level system at the oscillator shell numbers of 40, 70 and "
    "112, and no reason seen for the observed gaps at 28, 50 and 82, and 126.",
)
_LIST = Source(
    cite=f"{_CITE_MAYER}, p. 21",
    url=_URL_MAYER,
    quote="The magic numbers, as we know them now are : 2, 8, 20, 28, 50, 82, 126 and most importantly, they are the "
    "same for neutrons and protons.",
)
_COUPLING = Source(
    cite=f"{_CITE_MAYER}, pp. 29–30",
    url=_URL_MAYER,
    quote="There are two different series of numbers, 2, 8, 20, 40..., of which 40 is no longer noticeable, and "
    "another, 6, 14, 28, 50, 82, 126 of which the first two at 6 and 14 are hardly noticeable. The second series is "
    "due to spin-orbit coupling. … The basic assumption of the shell model is that there is a strong interaction "
    "between spin and orbital angular momentum, giving the level j = l + 1/2 a considerably lower energy.",
)
_HAMILTONIAN = Source(
    cite="Wikipedia, “Nilsson model”, §Hamiltonian",
    url=_URL_NILSSON,
    quote="H=\\frac{1}{2}m\\omega_z^2 z^2+\\frac{1}{2}m\\omega_\\perp^2 (x^2+y^2)-c_1\\ell\\cdot s-c_2(\\ell^2-"
    "\\langle\\ell^2\\rangle_N). … \\langle\\ell^2\\rangle_N=(1/2)N(N+3) is the average value of \\ell^2 over the N "
    "shell … The two adjustable constants are conventionally parametrized as c_1=2\\kappa\\hbar\\omega_0 and "
    "c_2=\\mu\\kappa\\hbar\\omega_0. Typical values of κ and μ for heavy nuclei are 0.06 and 0.5.",
)
_STEP = Source(
    cite="Wikipedia, “Nilsson model”, §Hamiltonian",
    url=_URL_NILSSON,
    quote="Reproducing the observed density of nuclear matter requires \\hbar\\omega_0\\approx (42\\ \\text{MeV})"
    "A^{-1/3}, where A is the mass number.",
)
_SEPARATION = Source(
    cite="M. Wang, W. J. Huang, F. G. Kondev, G. Audi, S. Naimi, “The AME 2020 atomic mass evaluation (II)”, Chinese "
    "Physics C 45, 030003 (2021), file rct2_1.mas20, column S(n), keV",
    url="https://www-nds.iaea.org/amdc/ame2020/rct2_1.mas20.txt",
    quote="132 Sn 50 7353.2928 4.1249 … 133 Sn 50 2398.6548 2.7438 … 208 Pb 82 7367.8686 0.0520 … 209 Pb 82 "
    "3937.3726 1.3444",
)
_MASSES = Source(
    cite="The same evaluation, file mass_1.mas20, column MASS EXCESS, keV",
    url="https://www-nds.iaea.org/amdc/ame2020/mass_1.mas20.txt",
    quote="1 n 8071.31806 … 131 Sn -77264.579 … 132 Sn -76546.554 … 208 Pb -21748.519 … 209 Pb -17614.574",
)
_TEN = Source(
    cite="Wikipedia, “Tin”, §Isotopes",
    url="https://en.wikipedia.org/wiki/Tin",
    quote="Tin has seven to ten stable isotopes, the greatest number of any element. Their mass numbers are 112, 114, "
    "115, 116, 117, 118, 119, 120, 122, and 124. Seven, 114-120Sn, are theoretically stable, while the remaining "
    "three, 112Sn, 122Sn, and 124Sn, are potentially radioactive to double beta decay, but have not been observed to "
    "decay.",
)


def _setting(element: str, neutrons: int, coupling: float, well: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"element": element, "neutrons": float(neutrons), "coupling": coupling, "well": well}


def _gap_at_28() -> float:
    """From 1f7/2 (l = 3, spin along: l·s = 3/2) up to 2p3/2 (l = 1: l·s = 1/2), both of the group N = 3, whose mean
    l² is 9; κ = 0.06 and μ = 0.4."""
    mean = 3 * (3 + 3) / 2
    seven_halves = -2 * 0.06 * 3 / 2 - 0.4 * 0.06 * (3 * 4 - mean)
    three_halves = -2 * 0.06 * 1 / 2 - 0.4 * 0.06 * (1 * 2 - mean)
    return three_halves - seven_halves


CASES: tuple[Case, ...] = (
    Case(
        key="oscillator",
        unit="",
        # Five groups: 5·6·7/3 = 70.
        expected=lambda: 5 * 6 * 7 / 3,
        measured=lambda: float(engine.figures(engine.Setup("tin", 70, 0.0, "round")).wrong[1]),
        # A count.
        tolerance=1e-9,
        sources=(_OSCILLATOR, _NO_TRACE),
        setting=_setting("tin", 70, 0.0, "round"),
    ),
    Case(
        key="magic",
        unit="",
        expected=lambda: 126.0,
        # The seventh big gap: with one missing or one too many it would be another number, or none.
        measured=lambda: float(engine.figures(engine.Setup("lead", 126, 1.0, "flat")).hits[6]),
        # A count.
        tolerance=1e-9,
        sources=(_LIST, _COUPLING),
        setting=_setting("lead", 126, 1.0, "flat"),
    ),
    Case(
        key="twentyeight",
        unit="ħω",
        # 0.06·(3 - 1) + 0.024·(3 + 7) = 0.36.
        expected=_gap_at_28,
        measured=lambda: engine.figures(engine.Setup("calcium", 28, 1.0, "flat")).gap,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_HAMILTONIAN, _COUPLING),
        derived=True,
        setting=_setting("calcium", 28, 1.0, "flat"),
    ),
    Case(
        key="tin",
        unit="MeV",
        expected=lambda: 7.3532928,
        measured=lambda: engine.figures(engine.Setup("tin", 82, 1.0, "flat")).last_mev,
        # The masses stand there to 1 eV: 1e-6 MeV of 7.
        tolerance=1e-6,
        sources=(_SEPARATION, _MASSES, _TEN),
        setting=_setting("tin", 82, 1.0, "flat"),
    ),
    Case(
        key="lead",
        unit="MeV",
        expected=lambda: 3.9373726,
        measured=lambda: engine.figures(engine.Setup("lead", 126, 1.0, "flat")).next_mev,
        # The masses stand there to 1 eV.
        tolerance=1e-6,
        sources=(_SEPARATION, _MASSES),
        setting=_setting("lead", 126, 1.0, "flat"),
    ),
    Case(
        key="gap",
        unit="MeV",
        # What the 82nd costs more than the 83rd: 7.3533 - 2.3987 = 4.9546.
        expected=lambda: 7.3532928 - 2.3986548,
        measured=lambda: engine.figures(engine.Setup("tin", 82, 1.0, "flat")).gap_mev,
        # 4.55, 8 % less: one pair of constants for all nuclei, and the measured step has the pairing in it. Over the
        # page's six magic numbers the model is between 22 % under and 6 % over.
        tolerance=0.1,
        sources=(_SEPARATION, _STEP, _HAMILTONIAN),
        derived=True,
        setting=_setting("tin", 82, 1.0, "flat"),
    ),
)
