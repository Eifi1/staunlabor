"""An atom as thick as a hair, checked: the width of the giant carbon atoms before Cassiopeia A and the frequency their waves came at
against the paper that found them; the radius on level 137 and the binding energy against Wikipedia's "Rydberg atom"; the first wave of
the kind to be received (all sourced); the field that tears level 90, from the electron's well (derived).

The paper gives "near 26 MHz" for a whole band of lines, 1.2 MHz wide, round the level 1009, and Wikipedia "~1 µm" for the radius: their
rounding is what those two cases allow.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rydberg_giant as engine

_STEPKIN = "S. V. Stepkin et al., “Radio recombination lines from the largest bound atoms in space” (2007)"
_STEPKIN_URL = "https://arxiv.org/pdf/astro-ph/0610407"
_WIDTH = Source(
    cite=f"{_STEPKIN}, section 3",
    url=_STEPKIN_URL,
    quote="Our detection of the highest bound level at n=1,005 (1,009) is thus well within this range and close to the value quoted "
    "earlier (Shaver P.A. 1975). This carbon atom is expected to have a classical diameter of about 108 µ ( 0.1 mm).",
)
_NEAR_26 = Source(
    cite=f"{_STEPKIN}, abstract",
    url=_STEPKIN_URL,
    quote="we report the detection of a series of radio recombination lines (RRLs) in absorption near 26 MHz arising from the largest "
    "bound carbon atoms detected in space. These atoms … are undergoing delta transitions (n ∼ 1009, ∆n = 4)",
)
_RADIUS = Source(
    cite="Wikipedia, “Rydberg atom”, section “Formulation”",
    url="https://en.wikipedia.org/wiki/Rydberg_atom",
    quote="the radius of the orbit scales as n² (the n = 137 state of hydrogen has an atomic radius ~1 μm)",
)
_ENERGY = Source(
    cite="Wikipedia, “Rydberg atom”, section “Quantum-mechanical details”",
    url="https://en.wikipedia.org/wiki/Rydberg_atom",
    quote=r"In hydrogen the binding energy is given by: E_\text{B} = -\frac{\rm Ry}{n^2}, where Ry = 13.6 eV is the Rydberg constant.",
)
_FIRST = Source(
    cite="Wikipedia, “Radio recombination lines”",
    url="https://en.wikipedia.org/wiki/Radio_recombination_lines",
    quote="The group detected the H90α transition, at a rest frequency of 8872.5 MHz and produced in the Omega Nebula.",
)
_WELL = Source(
    cite="Wikipedia, “Rydberg atom”, section “Hydrogenic potential”",
    url="https://en.wikipedia.org/wiki/Rydberg_atom",
    quote=r"An electron in the spherically symmetric Coulomb potential has potential energy: U_\text{C} = -\dfrac{e^2}{4\pi\varepsilon_0r}.",
)
_THRESHOLD = Source(
    cite="L. Perotti, “Quasi-static Ionization of Rydberg Alkali-metal Atoms: a classical view of the n⁻⁵ scaling”, introduction (2005; atomic units)",
    url="https://arxiv.org/pdf/physics/0511046",
    quote="ionization of high angular momentum states follows the classical hydrogenic behaviour Fth ≃ (16n₀⁴)⁻¹",
)

#: Coulomb's constant times the elementary charge, V m, and the Rydberg energy, eV (CODATA 2022).
_KE = 1.439964548e-9
_RY = 13.605693123

_GIANT = engine.Setup(1009, 1, 0.0)
_DELTA = engine.Setup(1009, 4, 0.0)
_MICRON = engine.Setup(137, 1, 0.0)
_LAB = engine.Setup(300, 1, 0.005)
_START = engine.Setup()

CASES: tuple[Case, ...] = (
    Case(
        key="giant",
        unit="m",
        expected=lambda: 108e-6,
        measured=lambda: engine.figures(_GIANT).diameter_m,
        tolerance=0.005,
        sources=(_WIDTH,),
        setting=asdict(_GIANT),
    ),
    Case(
        key="micron",
        unit="m",
        expected=lambda: 1e-6,
        measured=lambda: engine.figures(_MICRON).diameter_m / 2,
        tolerance=0.01,
        sources=(_RADIUS,),
        setting=asdict(_MICRON),
    ),
    Case(
        key="loose",
        unit="eV",
        expected=lambda: 13.6 / 300**2,
        measured=lambda: engine.figures(_LAB).binding_ev,
        tolerance=0.001,
        sources=(_ENERGY,),
        setting=asdict(_LAB),
    ),
    Case(
        key="first",
        unit="Hz",
        expected=lambda: 8872.5e6,
        measured=lambda: engine.figures(_START).frequency_hz,
        tolerance=1e-4,
        sources=(_FIRST,),
        setting=asdict(_START),
    ),
    Case(
        key="delta",
        unit="Hz",
        expected=lambda: 26e6,
        measured=lambda: engine.figures(_DELTA).frequency_hz,
        tolerance=0.03,
        sources=(_NEAR_26,),
        setting=asdict(_DELTA),
    ),
    Case(
        key="tear",
        unit="V/m",
        # The lowered edge −2·√(k·e·F), in volts, meets the electron at −Ry/n².
        expected=lambda: (_RY / 90**2) ** 2 / (4 * _KE),
        measured=lambda: engine.figures(_START).tear_v_m,
        tolerance=1e-6,
        sources=(_WELL, _ENERGY, _THRESHOLD),
        setting=asdict(_START),
        derived=True,
    ),
)
