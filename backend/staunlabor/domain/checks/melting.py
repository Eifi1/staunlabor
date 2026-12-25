"""When the lattice gives way, checked: the resting sheet's spacing against the potential's own minimum; the temperature of
the molten sheet, in both recorded runs, against the tens of thousands of atoms of Asenjo and others and against a layer of argon on graphite as
Patrykiejew quotes its measurement; half of the motion given going into the springs, and how far neighbours tremble when
cold, both derived from equipartition; and the heat's share stored while the sheet melts, derived from the balance.

The two temperatures and the balance are read off the runs the page draws behind the visitor's own
(:data:`~staunlabor.domain.experiments.melting_crystal.WHOLE` and ``HOLE``); ``simulate.test.ts`` runs both again, step by
step, and the unit test their first rows in the engine.

Migone, Li and Chan's own paper on argon on graphite (1984) was not read: its page stands behind a bot check, so the
measured 49.7 K is Patrykiejew's sentence about it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import melting_crystal as engine

_URL_LJ = "https://en.wikipedia.org/wiki/Lennard-Jones_potential"
_URL_EQUI = "https://en.wikipedia.org/wiki/Equipartition_theorem"
_MINIMUM = Source(
    cite="Wikipedia, “Lennard-Jones potential”, §Overview",
    url=_URL_LJ,
    quote="The Lennard-Jones 12-6 potential has its minimum at a distance of r=rmin=2^(1/6)σ, where the potential energy "
    "has the value V=−ε.",
)
_ARGON = Source(
    cite="Wikipedia, “Lennard-Jones potential”, §Applications of the Lennard-Jones potential",
    url=_URL_LJ,
    quote="the molecular model has only the two parameters of the Lennard-Jones potential ε and σ that can be used for the "
    "fitting, e.g. ε/kB=120K and σ=0.34nm can be used for argon.",
)
_ASENJO = Source(
    cite="D. Asenjo, F. Lund, S. Poblete, R. Soto, M. Sotomayor, “Characterization of the Melting Transition in Two "
    "Dimensions at Vanishing External Pressure Using Molecular Dynamics Simulations” (2011), fig. 3",
    url="https://arxiv.org/abs/1101.4337",
    quote="Final enthalpy as a function of temperature. It presents a significant increase at Tc = 0.40815 ± 0.00090. The "
    "low temperature phase is a solid, as evidenced by the behavior of pair and orientational correlation functions. The "
    "high temperature phase is a liquid",
)
_LAYER = Source(
    cite="A. Patrykiejew, “On the phase behavior of mixed Ar–Xe submonolayer films on graphite”, Condensed Matter Physics 15, "
    "23601 (2012), §1",
    url="https://arxiv.org/abs/1207.2995",
    quote="Experimental data [10–14] as well as computer simulations [15, 16] have demonstrated that submonolayer films of "
    "argon melt via continuous phase transition at the triple point temperature equal to Tt ≈ 49.7 K [17].",
)
_HALVES = Source(
    cite="Wikipedia, “Equipartition theorem”, §Potential energy and harmonic oscillators",
    url=_URL_EQUI,
    quote="Equipartition therefore implies that in thermal equilibrium, the oscillator has average energy "
    "⟨H⟩=⟨Hkin⟩+⟨Hpot⟩=½kBT+½kBT=kBT",
)
_SOLID = Source(
    cite="Wikipedia, “Equipartition theorem”, §Specific heat capacity of solids",
    url=_URL_EQUI,
    quote="Each atom in such a solid can oscillate in three independent directions, so the solid can be viewed as a system "
    "of 3N independent simple harmonic oscillators, where N denotes the number of atoms in the lattice.",
)
_INDEX = Source(
    cite="Wikipedia, “Lindemann index”, first paragraph",
    url="https://en.wikipedia.org/wiki/Lindemann_index",
    quote="In statistical physics, the Lindemann index is a simple measure of thermally driven disorder in atoms or "
    "molecules.",
)
_STORED = Source(
    cite="Wikipedia, “Enthalpy of fusion”",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="The liquid phase has a higher internal energy than the solid phase. This means energy must be supplied to a solid "
    "in order to melt it and energy is released from a liquid when it freezes, because the molecules in the liquid "
    "experience weaker intermolecular forces and so have a higher potential energy",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_EPS_K = 120.0
_SIGMA_NM = 0.34
_MELTS = 0.40815
_R_KJ = 8.314462618e-3
#: The motion the page gives the resting lattice, and what is left of it by the halves.
_GIVEN_K = 20.0
_COLD_K = _GIVEN_K / 2


def _tremble() -> float:
    """The scatter of a neighbour's distance over the distance, %, at 10 K: two directions an atom, so ``N·kT`` in all the
    springs, ``3N`` pairs of neighbours, ``c·⟨δ²⟩/2`` in each; ``c = V''(a)`` by hand from the potential."""
    a = engine.SPACING
    stiff = 4 * (156 / a**14 - 42 / a**8)
    return 100 * math.sqrt(2 * _COLD_K / _EPS_K / (3 * stiff)) / a


def _still_stored() -> float:
    """The heat put in by the recorded run's last row less the motion gained, ``R·(T − T₀)`` a mole in two directions."""
    heat, kelvin, _, _ = engine.WHOLE[-1]
    return heat - _R_KJ * (kelvin - _start().kelvin)


def _start() -> engine.Reading:
    reading = engine.begin(engine.Setup()).reading
    assert reading is not None
    return reading


def _sheet(hole: float = 0.0) -> dict[str, float | str]:
    return {"heat_kj_mol_ns": 2.0, "hole": hole, "seed": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="spacing",
        unit="nm",
        # 2^(1/6) · 0.34 nm = 0.38164 nm for two atoms alone.
        expected=lambda: 2 ** (1 / 6) * _SIGMA_NM,
        measured=lambda: engine.SPACING * engine.SIGMA_NM,
        # In the sheet the atoms further off pull the nearest ones 0.8 % closer.
        tolerance=0.01,
        sources=(_MINIMUM, _ARGON),
        setting=_sheet(),
    ),
    Case(
        key="melts",
        unit="K",
        # 0.40815 · 120 K = 48.98 K.
        expected=lambda: _MELTS * _EPS_K,
        measured=lambda: engine.melt_k(engine.WHOLE),
        # 224 atoms in one run, their attraction cut at 2.5σ instead of 4σ: single rows scatter by up to 3 %.
        tolerance=0.05,
        sources=(_ASENJO, _ARGON),
        setting=_sheet(),
    ),
    Case(
        key="layer",
        unit="K",
        expected=lambda: 49.7,
        measured=lambda: engine.melt_k(engine.HOLE),
        # A real layer lies on graphite and is far larger; the run's rows here go from 45.8 to 51.0 K.
        tolerance=0.08,
        sources=(_LAYER,),
        setting=_sheet(hole=1.0),
    ),
    Case(
        key="half",
        unit="K",
        # 20 K of motion, half of it handed to the springs: 10 K.
        expected=lambda: _COLD_K,
        measured=lambda: _start().kelvin,
        # The mean over 8.6 ps of 224 atoms still swings by a few per cent.
        tolerance=0.08,
        sources=(_HALVES, _SOLID),
        setting=_sheet(),
        derived=True,
    ),
    Case(
        key="tremble",
        unit="%",
        expected=_tremble,
        measured=lambda: 100 * _start().tremble,
        # One moment of 672 pairs, and springs that are not quite springs.
        tolerance=0.1,
        sources=(_INDEX, _HALVES, _ARGON),
        setting=_sheet(),
        derived=True,
    ),
    Case(
        key="stored",
        unit="kJ/mol",
        # 1.3597 − 0.0083145 · (48.92 − 9.56) = 1.0324.
        expected=_still_stored,
        measured=lambda: engine.WHOLE[-1][3],
        # The steps' own error, 3 J a mole after 32 400 of them.
        tolerance=0.005,
        sources=(_STORED, _HALVES),
        setting=_sheet(),
        derived=True,
    ),
)
