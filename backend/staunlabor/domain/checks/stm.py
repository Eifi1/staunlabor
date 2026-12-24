"""Feeling out atoms, checked: how much the current falls for a tenth of a nanometre, against Wikipedia's "order of
magnitude"; the same behind a wall of 4 eV, against the exponent a paper on the microscope's control writes out; the
gap at one nanoampere, from Landauer's formula (derived); the current over an atom against that over a hollow, from a
measured corrugation (derived); that over one more layer of copper, from the crystal's cube edge (derived); and how
many corrections the control needs (derived).

The Nobel press release of 1986, the task's second reference, answered with 403 and was not read. The measured
corrugation was read as an abstract only.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import scanning_tunnel as engine

_URL_STM = "https://en.wikipedia.org/wiki/Scanning_tunneling_microscope"
_CITE_STM = "Wikipedia, “Scanning tunneling microscope”"
_TENFOLD = Source(
    cite=_CITE_STM + ", §Rectangular barrier model",
    url=_URL_STM,
    quote="Tunneling current is exponentially dependent on the separation of the sample and the tip, typically reducing "
    "by an order of magnitude when the separation is increased by 1 Å (0.1 nm).",
)
_WALL = Source(
    cite=_CITE_STM + ", §Rectangular barrier model",
    url=_URL_STM,
    quote="In STM experiments, typical barrier height is of the order of the material's surface work function W, which "
    "for most metals has a value between 4 and 6 eV. … In experiments, bias voltages of a fraction of 1 V are used, so κ "
    "is of the order of 10 to 12 nm⁻¹, while w is a few tenths of a nanometre.",
)
_COPPER_WALL = Source(
    cite="Wikipedia, “Work function”, §Work functions of elements",
    url="https://en.wikipedia.org/wiki/Work_function",
    quote="Ranges for typical surfaces are shown in the table below. … Cu: 4.53 – 5.10",
)
_MEASURED_WALL = Source(
    cite="S. M. Hollen and others, “Modification of electronic surface states by graphene islands on Cu(111)”, "
    "arXiv:1505.05127 (2015), caption of Fig. 2",
    url="https://arxiv.org/abs/1505.05127",
    quote="Apparent tunnel barrier height of 4.4 eV for Cu(111) (blue) and 3.5 eV for gr/Cu (green) is extracted from "
    "the slopes of the linear fit to the curves according to Eqn. 1.",
)
_SIMPLE = Source(
    cite=_CITE_STM + ", §Bardeen's formalism, on Tersoff and Hamann's model",
    url=_URL_STM,
    quote="their model proved valuable for interpreting images of surface features bigger than a nanometre, even though "
    "it predicted atomic-scale corrugations of less than a picometre. These are well below the microscope's detection "
    "limit and below the values actually observed in experiments.",
)
_CONTROL = Source(
    cite="H. Alemansour, S. O. R. Moheimani, “Model-based Control of the Scanning Tunneling Microscope: Enabling New "
    "Modes of Imaging, Spectroscopy, and Lithography”, arXiv:2310.18833 (2023), eq. 10",
    url="https://arxiv.org/abs/2310.18833",
    quote="ln(I) ≈ ln(RL) − 1.025 δ √ϕ. Thus, for a constant L, (10) implies that ln(I) is a linear function of the "
    "tip-sample gap.",
)
_LOOP = Source(
    cite="H. Alemansour, S. O. R. Moheimani, arXiv:2310.18833 (2023), §Constant Current Imaging Mode",
    url="https://arxiv.org/abs/2310.18833",
    quote="The error signal (that is, the difference between the setpoint and ln(I)) is calculated and then is passed "
    "through the controller C(s). The controller generates a command signal to minimize the error and keep the "
    "tip-sample current constant.",
)
_LANDAUER = Source(
    cite="Wikipedia, “Landauer formula”, §Description",
    url="https://en.wikipedia.org/wiki/Landauer_formula",
    quote="G(μ) = G₀ Σₙ Tₙ(μ), where G is the electrical conductance, G₀ = e²/(πħ) ≈ 7.75×10⁻⁵ Ω⁻¹ is the conductance "
    "quantum, Tₙ are the transmission eigenvalues of the channels, and the sum runs over all transport channels in the "
    "conductor.",
)
_SWELL = Source(
    cite="H. S. Kim, Y. C. Zheng, P. J. Bryant, “Atomic resolution imaging of noble metal thin films by scanning "
    "tunneling microscopy”, Applied Physics Communications 10 (1-2), OSTI 6182356, abstract",
    url="https://www.osti.gov/biblio/6182356",
    quote="Cu(111), Ag(111), Au(111), and Au(110) films deposited on the surface of pyrolytic graphite have been imaged "
    "in air using a STM with low bias voltage, operating in the constant current mode. An average corrugation amplitude "
    "of ≈ 0.3 Å was measured for the Cu, Ag, and Au surfaces.",
)
_CELL = Source(
    cite="Wikipedia, “Copper”, infobox",
    url="https://en.wikipedia.org/wiki/Copper",
    quote="Crystal structure: face-centered cubic … Lattice constant: a = 361.50 pm (at 20 °C)",
)
_PITCH = Source(
    cite="Wikipedia, “Close-packing of equal spheres”, §Lattice generation",
    url="https://en.wikipedia.org/wiki/Close-packing_of_equal_spheres",
    quote="pitch_Z = √6 · d/3 ≈ 0.816 496 58 d",
)

#: The electron's mass and charge and Planck's constant, written out again (CODATA 2022).
_M, _E, _H = 9.1093837139e-31, 1.602176634e-19, 6.62607015e-34


def _fall(wall_ev: float) -> float:
    """``2κ`` per nanometre: ``(4π/h)·√(2mφ)``."""
    return 4 * math.pi / _H * math.sqrt(2 * _M * wall_ev * _E) * 1e-9


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "mode": "current",
        "set_na": 1.0,
        "wall_ev": 5.0,
        "gain": 0.5,
        "line": 27,
        "column": 48,
    }
    out.update(values)
    return out


def _corrections() -> float:
    """At a share of 0.3: corrected one by one until a tenth of a nanometre is a hundredth."""
    off, count = 0.1, 0
    while off > 0.01:
        off -= 0.3 * off
        count += 1
    return float(count)


CASES: tuple[Case, ...] = (
    Case(
        key="tenfold",
        unit="",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(engine.Setup()).tenfold,
        # "An order of magnitude" is a round word: 9.89 for a wall of 5 eV.
        tolerance=0.02,
        sources=(_TENFOLD, _WALL),
        setting=_setting(),
    ),
    Case(
        key="wall",
        unit="",
        # e^(1.025·√4) = 7.77.
        expected=lambda: math.exp(1.025 * math.sqrt(4)),
        measured=lambda: engine.figures(engine.Setup(wall_ev=4.0)).tenfold,
        # The source's 1.025 is rounded.
        tolerance=0.002,
        sources=(_CONTROL, _MEASURED_WALL, _COPPER_WALL),
        setting=_setting(wall_ev=4.0),
    ),
    Case(
        key="gap",
        unit="nm",
        # ln(7.748e-5 · 0.5 / 1e-9)/(2κ) = 0.461 nm.
        expected=lambda: math.log(2 * _E**2 / _H * 0.5 / 1e-9) / _fall(5.0),
        measured=lambda: engine.figures(engine.Setup()).set_gap_nm,
        tolerance=1e-9,
        sources=(_LANDAUER, _WALL),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="atom",
        unit="",
        # e^(22.9 · 0.03) = 1.99.
        expected=lambda: math.exp(_fall(5.0) * 0.03),
        measured=lambda: engine.figures(engine.Setup(mode="height")).atom_times,
        tolerance=1e-9,
        sources=(_SWELL, _SIMPLE, _TENFOLD),
        derived=True,
        setting=_setting(mode="height", column=54),
    ),
    Case(
        key="layer",
        unit="",
        # d = 0.3615/√2 = 0.2556 nm, a layer √6·d/3 = 0.2087 nm: e^(22.9 · 0.2087) = 119.
        expected=lambda: math.exp(_fall(5.0) * math.sqrt(6) / 3 * 0.3615 / math.sqrt(2)),
        measured=lambda: engine.figures(engine.Setup(mode="height")).layer_times,
        tolerance=1e-9,
        sources=(_CELL, _PITCH, _TENFOLD),
        derived=True,
        setting=_setting(mode="height", column=88),
    ),
    Case(
        key="settle",
        unit="",
        # 0.7⁶ = 0.118, 0.7⁷ = 0.082: seven.
        expected=_corrections,
        measured=lambda: float(engine.figures(engine.Setup(gain=0.3)).settle or 0),
        tolerance=1e-9,
        sources=(_LOOP,),
        derived=True,
        setting=_setting(gain=0.3),
    ),
)
