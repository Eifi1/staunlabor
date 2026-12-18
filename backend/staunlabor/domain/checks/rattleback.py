"""The rattleback, checked against Kondo & Nakanishi's numbers for Garcia &
Hubbard's stone: its pitching and rolling frequencies, the torque coefficient
of the pitching, and the times their full simulation took to turn the spin back
in either sense; and the energy at the push (their eq. 72), still there when
the spin turns back (derived: nothing in the model takes energy away).

The plan's references were written from memory. Garcia & Hubbard (1988) were
read only in their abstract; their parameter set is taken as Kondo & Nakanishi
table it, dimensionless, and every figure here is theirs. Bondi (1986) was read
only in its abstract; his α, β and γ come through Kondo & Nakanishi too.
Moffatt & Tokieda (2008) were not read; their prototype is quoted from Yoshida,
Tokieda & Morrison (2017) on the page, not in a case. Walker's note of 1895 was
read; his paper of 1896 was not.

What is measured is the engine as the page runs it: :func:`modes` and
:func:`coefficients` for the frequencies and the coefficient, and the stone
advanced a sixtieth of a second at a time, as at the page's real time, until
the spin turns back. The page's stone is 1 cm from its centre of mass to its
lowest point, so a time unit ``t̃ = √(a/g)`` is 31.9 ms; the sources' figures,
given in ``t̃`` and ``√(g/a)``, are turned into seconds and hertz here by hand.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import rattleback as engine

_URL_KONDO = "https://arxiv.org/abs/1704.06717"
_CITE_KONDO = (
    "Y. Kondo, H. Nakanishi, “Rattleback dynamics and its reversal time of rotation”, Phys. Rev. E 95, 062207 "
    "(2017), arXiv:1704.06717"
)

_TABLE = Source(
    cite=f"{_CITE_KONDO}, Table I",
    url=_URL_KONDO,
    quote="TABLE I. Two sets of parameters used in the simulations: GH used by Garcia and Hubbard [14] and SD for the "
    "present shell-dumbbell model. … GH: γ 12.28; α, β 13.04, 1.522; θ 0.6429; φ 0.0360; −ξ (deg) 1.72",
)
_UNITS = Source(
    cite=f"{_CITE_KONDO}, §III B",
    url=_URL_KONDO,
    quote="Numerical results are presented in the unit system where M, a, and t̃ ≡ 1/ω̃ ≡ √(a/g) as units of mass, "
    "length, and time. The size of the time step for the numerical integration is taken to be 0.002 t̃.",
)
_MODES = Source(
    cite=f"{_CITE_KONDO}, §II B, eqs. (22) and (24)",
    url=_URL_KONDO,
    quote="|ω̃⊥⟩ ≡ Ĵ^{1/2} |ω⊥⟩, Ĥ ≡ Ĵ^{−1/2} (Γ̂ − 1) Ĵ^{−1/2} g/a … ω²_{p,r} = ½ [(H11 + H22) ± √((H11 − H22)² + "
    "4H12²)]",
)
_FREQUENCIES = Source(
    cite=f"{_CITE_KONDO}, §III C 1",
    url=_URL_KONDO,
    quote="Both ωx and ωy oscillate at the pitch frequency ωp ≈ 1.44 ω̃. In the case of Fig. 5(b) where the negative "
    "spin reverses to positive, the situation is similar but the amplitude of ωy reaches its maximum around trs, and "
    "ωx and ωy oscillate at the roll frequency ωr ≈ 0.602 ω̃.",
)
_COEFFICIENT = Source(
    cite=f"{_CITE_KONDO}, §II C 1, eq. (39), and §III B",
    url=_URL_KONDO,
    quote="Kp = −½ sin(2ξ) (1/β − 1/α) (1/φ − 1/θ) ωp²/(ωp² − ωr²) … The parameter set GH gives Kp = 0.553 and "
    "Kr = 0.0967",
)
_WALKER = Source(
    cite="G. T. Walker, “On a curious dynamical property of celts”, Proc. Cambridge Phil. Soc. 8, 305–306 (1895)",
    url="https://archive.org/details/proceedingsofcam8189295camb/page/304/mode/2up",
    quote="He pointed out that the peculiarity was due to the fact that the direction of the line of least curvature "
    "at the point of contact did not exactly coincide with that of either of the axes of dynamical symmetry",
)
_START = Source(
    cite=f"{_CITE_KONDO}, Fig. 5",
    url=_URL_KONDO,
    quote="(a) The case of the initial spin in the unsteady direction. The initial condition is specified by Eqs. "
    "(68)–(70) with ni = 0.1 ω̃ and |ωxy0| = 0.01 ω̃. (b) The case of the initial spin in the steady direction with "
    "ni = −0.1 ω̃ and |ωxy0| = 0.01 ω̃.",
)
_REVERSALS = Source(
    cite=f"{_CITE_KONDO}, §III C 1",
    url=_URL_KONDO,
    quote="Figure 5(a-1) shows that the spin n changes its sign from positive to negative at tru ≈ 112 t̃, and Fig. "
    "5(b-1) shows the spin n changes its sign from negative to positive at trs ≈ 810 t̃.",
)
_ENERGY = Source(
    cite=f"{_CITE_KONDO}, §III B, eq. (72)",
    url=_URL_KONDO,
    quote="γn0²/2 = ½(αωx0² + βωy0² + γωz0²), assuming Ieff = Izz at t = 0. Here the potential energy U(u) is set to "
    "zero where u(0) = (0, 0, −1)t.",
)
_NO_LOSS = Source(
    cite=f"{_CITE_KONDO}, §II A",
    url=_URL_KONDO,
    quote="We ignore dissipation, then all the forces that act on the rattleback are the contact force F exerted by "
    "the plane at C and the gravitational force −Mgu, where u represents the unit vertical vector pointing upward",
)
_EIGENVECTOR = Source(
    cite=f"{_CITE_KONDO}, §III C 1",
    url=_URL_KONDO,
    quote="The positive spin induces the pitching, which is mainly represented by ωx because the eigenvector of the "
    "pitching |ωp⟩ is nearly parallel to the x axis, i.e., ψp ≈ −17°.",
)

#: The page's stone, written out again: 1 cm from the centre of mass to the
#: lowest point. Its shape and inertia are the table's (``engine.Stone()``).
_A_M = 0.01
_PAGE = engine.Stone()
#: √(g/a): the unit of angular speed, 31.3 rad/s on the page's stone.
_OMEGA = math.sqrt(G / _A_M)
#: The spins of Fig. 5, ±0.1·√(g/a), in turns a second; the wobble 0.01·√(g/a).
_SPIN_HZ = 0.1 * _OMEGA / (2 * math.pi)
#: The page's frame at real time.
_FRAME_S = 1 / 60


def _hz(times_omega: float) -> float:
    """A frequency the source gives in units of √(g/a), in hertz on the page's stone."""
    return times_omega * _OMEGA / (2 * math.pi)


def _seconds(times_unit: float) -> float:
    """A time the source gives in units of √(a/g), in seconds on the page's stone."""
    return times_unit / _OMEGA


@cache
def _until_back(sense: float) -> engine.State:
    """The page's stone spun at ``sense``·0.1·√(g/a), advanced a frame at a time
    until the spin turns back (at most 2000 time units)."""
    state = engine.spun(_PAGE, sense * 2 * math.pi * _SPIN_HZ)
    while state.back_s is None and state.t_s < _seconds(2000):
        state = engine.advance(_PAGE, state, _FRAME_S)
    return state


def _back_s(sense: float) -> float:
    back = _until_back(sense).back_s
    return math.inf if back is None else back


def _energy_by_hand() -> float:
    """Eq. 72 over ``M·g·a``: ``½(α·ω_x0² + β·ω_y0² + γ·ω_z0²)`` in units of
    ``√(g/a)``, the wobble 0.01 along ψ_p = −17°, the spin 0.1."""
    psi = math.radians(-17.0)
    wx, wy = 0.01 * math.cos(psi), 0.01 * math.sin(psi)
    return 0.5 * (13.04 * wx * wx + 1.522 * wy * wy + 12.28 * 0.1 * 0.1)


def _setting(push: str, sense: float = 1.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's stone, and the push."""
    out: dict[str, float | str] = {"push": push, "height_m": _A_M, "skew_deg": engine.SKEW_DEG}
    if push == "spin":
        out["spin_hz"] = sense * _SPIN_HZ
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="pitch",
        unit="Hz",
        # 1.44 · √(9.80665/0.01)/(2π) = 1.44 · 31.316/6.2832 = 7.177 Hz.
        expected=lambda: _hz(1.44),
        measured=lambda: engine.modes(_PAGE).pitch_rad_s / (2 * math.pi),
        # The source gives 1.44: half a unit in its last place is 0.35 %.
        tolerance=3.5e-3,
        sources=(_FREQUENCIES, _MODES, _TABLE, _UNITS),
        setting=_setting("end"),
    ),
    Case(
        key="roll",
        unit="Hz",
        # 0.602 · 31.316/6.2832 = 3.0004 Hz.
        expected=lambda: _hz(0.602),
        measured=lambda: engine.modes(_PAGE).roll_rad_s / (2 * math.pi),
        # The source gives 0.602: half a unit in its last place is 0.083 %.
        tolerance=8.5e-4,
        sources=(_FREQUENCIES, _MODES, _TABLE, _UNITS),
        setting=_setting("side"),
    ),
    Case(
        key="torque",
        unit="",
        expected=lambda: 0.553,
        measured=lambda: engine.coefficients(_PAGE)[0],
        # The source gives 0.553: half a unit in its last place is 0.09 %.
        tolerance=9.5e-4,
        sources=(_COEFFICIENT, _TABLE, _WALKER),
        setting=_setting("end"),
    ),
    Case(
        key="wrong_way",
        unit="s",
        # 112 · √(0.01/9.80665) = 112 · 0.031933 s = 3.5765 s.
        expected=lambda: _seconds(112.0),
        measured=lambda: _back_s(1.0),
        # "≈ 112": read to the unit, 0.45 %.
        tolerance=4.5e-3,
        sources=(_REVERSALS, _START, _TABLE, _UNITS),
        setting=_setting("spin", 1.0),
    ),
    Case(
        key="right_way",
        unit="s",
        # 810 · 0.031933 s = 25.866 s.
        expected=lambda: _seconds(810.0),
        measured=lambda: _back_s(-1.0),
        # "≈ 810": read to the ten, 0.62 %.
        tolerance=6.2e-3,
        sources=(_REVERSALS, _START, _TABLE, _UNITS),
        setting=_setting("spin", -1.0),
    ),
    Case(
        key="energy",
        unit="",
        # ½ (13.04 · 0.009563² + 1.522 · 0.002924² + 12.28 · 0.1²) = 0.062003.
        expected=_energy_by_hand,
        measured=lambda: engine.energy(_PAGE, _until_back(1.0)),
        # ψ_p rounded to the degree moves the hand's value by up to 5·10⁻⁵ of
        # itself; the steps lose some 10⁻⁸. A stone that lost or gained energy
        # in the steps, or a wrong lift, would miss by far more.
        tolerance=1e-4,
        sources=(_ENERGY, _NO_LOSS, _START, _EIGENVECTOR, _TABLE),
        derived=True,
        setting=_setting("spin", 1.0),
    ),
)
