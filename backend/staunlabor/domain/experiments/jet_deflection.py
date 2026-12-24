"""The jet that bends (the page ``polarwater``): a charged comb beside a falling thread of
liquid, and what of its pull is the molecules' polarity and what the charge in the drops.

Schoolbooks show a water jet bent by a rubbed comb as proof that water is polar.
Ziaei-Moayyed, Goodman and Williams (J. Chem. Educ. 77, 1520, 2000) and before them Brindle
and Tomlinson (J. Chem. Educ. 52, 382, 1975) measured something else: as a drop forms, the
comb draws charge of the opposite sign into it, and it is this charge that is pulled.

**The drop's charge** (:func:`figures`). Water between two plates 2 cm apart at 700 V,
the tip 4 to 5 cm inside, was deflected 16 mm at 20 cm below them. From that
:data:`COUPLING`, the charge a cubic metre takes per volt a metre at the place where the
drops form; in the source the charge grows linearly with the voltage. The comb's field at the
break takes the place of the plates' field: assumed. The source calls its value a lower limit.

**The share** (:func:`share`). The charge must run down the thread while the thread falls, a
wire of resistance ``R = ℓ/(σπa²)`` and capacitance ``C = 2πε₀ℓ/ln(ℓ/a)`` (the leading term
for a thin straight wire). In the steady state the current ``C·U/t`` costs the voltage
``R·C·U/t``, so the share is ``t/(t + RC)``. Derived; Brindle and Tomlinson measured that the
conductivity decides, and gave no formula. The liquid's permittivity does not enter.
That lamp oil falls almost straight is this model's answer for 10 pS/m; others saw benzene and hexane deflected.

**The pull on the dipoles** (:func:`_pull`). A drop in a field that differs from place
to place is pulled by ``2πr³ε₀·(ε − 1)/(ε + 2)·∇E²``, per kilogram whatever its size.

**The fall** (:func:`fall`). From the break on: gravity, the pull on the charge, the pull on
the dipoles, by the leapfrog in steps of 0.2 ms, to the floor. Within the bounds no drop reaches the comb.

**The ions** (:func:`bjerrum_nm`). How far apart two ions must be for the heat to part them:
0.71 nm in water, forty times that in lamp oil. So water keeps ions free, which is how polarity
helps the comb after all.

**What it leaves out.** The comb is a small charged ball; the thread is straight up to its
break and always as long; the air's drag, the drops' push on one another, their field on the
comb, and the charge that liquids bring along by rubbing in the nozzle.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

EPS0 = 8.8541878188e-12
COULOMB = 1 / (4 * math.pi * EPS0)
E_CHARGE = 1.602176634e-19
BOLTZMANN = 1.380649e-23
FARADAY = 96_485.33212
G = 9.81
#: Kelvin: the 20 °C the permittivities hold at.
ROOM_K = 293.15

#: The thread: its radius, its length to the break, metres, and the speed at the nozzle, m/s. Chosen.
THREAD_RADIUS_M = 1e-3
THREAD_M = 0.03
NOZZLE_M_S = 1.0
#: How far below the nozzle the comb and the floor are, metres. Chosen.
COMB_BELOW_M = 0.07
FLOOR_M = 0.3

STEP_S = 2e-4
#: Every so many steps a point of the path is kept: 2 ms.
KEEP = 10

MOST_CHARGE_NC = 20.0
LEAST_DISTANCE_CM = 3.0
MOST_DISTANCE_CM = 15.0
LEAST_LOG_SIGMA = -12.0
MOST_LOG_SIGMA = -1.0

#: Relative permittivity, density, kg/m³, and conductivity, S/m: tap water within the range for
#: drinking water, the purest water, and lamp oil (kerosene) within its range of 1 to 20 pS/m.
LIQUIDS = {
    "tap": (80.1, 1000.0, 1e-2),
    "pure": (80.1, 1000.0, 5.49e-6),
    "kerosene": (2.0, 800.0, 1e-11),
}

#: The plates' experiment: volts, the gap, the way inside the field and below it, the deflection, metres.
PLATE_V = 700.0
PLATE_GAP_M = 0.02
PLATE_INSIDE_M = 0.045
PLATE_BELOW_M = 0.2
PLATE_SHIFT_M = 0.016


def _plate_charge() -> float:
    """The charge per mass, C/kg, of the water between the plates, falling from rest as the source reckons."""
    inside = math.sqrt(2 * PLATE_INSIDE_M / G)
    after = math.sqrt(2 * (PLATE_INSIDE_M + PLATE_BELOW_M) / G) - inside
    return PLATE_SHIFT_M / (inside**2 / 2 + inside * after) / (PLATE_V / PLATE_GAP_M)


#: Charge per volume and field at the break, C/m³ per V/m.
COUPLING = _plate_charge() * LIQUIDS["tap"][1] / (PLATE_V / PLATE_GAP_M)


@dataclass(frozen=True)
class Setup:
    """The liquid, the comb and whether a grounded tube shields the place where the drops form."""

    #: ε: the relative permittivity; ρ: kg/m³.
    eps: float
    density: float
    #: log₁₀ of the conductivity in S/m.
    log_sigma: float
    #: The comb's charge, nC, and how far beside the jet it is held, cm.
    charge_nc: float = -20.0
    distance_cm: float = 4.0
    shielded: bool = False

    def __post_init__(self) -> None:
        bounds = (
            ("a permittivity", self.eps, 1.0, 200.0, ""),
            ("a density", self.density, 700.0, 2000.0, " kg/m³"),
            ("the conductivity's power of ten", self.log_sigma, LEAST_LOG_SIGMA, MOST_LOG_SIGMA, ""),
            ("the comb's charge", self.charge_nc, -MOST_CHARGE_NC, MOST_CHARGE_NC, " nC"),
            ("the comb's distance", self.distance_cm, LEAST_DISTANCE_CM, MOST_DISTANCE_CM, " cm"),
        )
        for name, value, low, high, unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}{unit}")


def liquid(name: str) -> Setup:
    """One of the page's liquids beside the page's comb."""
    if name not in LIQUIDS:
        raise ValueError(f"the liquid is one of {', '.join(LIQUIDS)}")
    eps, density, sigma = LIQUIDS[name]
    return Setup(eps, density, math.log10(sigma))


def share(log_sigma: float) -> float:
    """What part of its full charge the drop gets: ``t/(t + RC)``."""
    falling = (math.sqrt(NOZZLE_M_S**2 + 2 * G * THREAD_M) - NOZZLE_M_S) / G
    slow = 2 * EPS0 * THREAD_M**2 / (THREAD_RADIUS_M**2 * math.log(THREAD_M / THREAD_RADIUS_M) * 10**log_sigma)
    return falling / (falling + slow)


def bjerrum_nm(eps: float) -> float:
    """``e²/(4πε₀ε·kT)``, nanometres."""
    return 1e9 * COULOMB * E_CHARGE**2 / (eps * BOLTZMANN * ROOM_K)


def _field(s: Setup, r: float) -> float:
    """The strength of the comb's field, V/m, ``r`` metres from its middle."""
    return COULOMB * abs(s.charge_nc) * 1e-9 / r**2


def _break_m(s: Setup) -> float:
    """From the comb's middle to the place where the drops form, metres."""
    return math.hypot(s.distance_cm / 100, COMB_BELOW_M - THREAD_M)


def _charge(s: Setup) -> float:
    """The size of the drops' charge per mass, C/kg."""
    return 0.0 if s.shielded else share(s.log_sigma) * COUPLING * _field(s, _break_m(s)) / s.density


def _pull(s: Setup, r: float) -> float:
    """The pull on the dipoles, m/s² towards the comb: ``(3/2)ε₀K·|∇E²|/ρ`` with ``|∇E²| = 4E²/r``."""
    return 6 * EPS0 * (s.eps - 1) / (s.eps + 2) * _field(s, r) ** 2 / (r * s.density)


def fall(s: Setup) -> tuple[tuple[float, float], ...]:
    """A drop's way from the break to the floor: x towards the comb and y down, cm, every
    2 ms and at the floor."""
    charge, side = _charge(s), s.distance_cm / 100

    def push(x: float, y: float) -> tuple[float, float]:
        dx, dy = side - x, COMB_BELOW_M - y
        r = math.hypot(dx, dy)
        a = (charge * _field(s, r) + _pull(s, r)) / r
        return a * dx, a * dy + G

    x, y, vx, vy = 0.0, THREAD_M, 0.0, math.sqrt(NOZZLE_M_S**2 + 2 * G * THREAD_M)
    ax, ay = push(x, y)
    path, step = [(0.0, 100 * THREAD_M)], 0
    while True:
        vx, vy = vx + ax * STEP_S / 2, vy + ay * STEP_S / 2
        new_x, new_y = x + vx * STEP_S, y + vy * STEP_S
        if new_y >= FLOOR_M:
            # The last step only as far as the floor.
            path.append((100 * (x + (FLOOR_M - y) / (new_y - y) * (new_x - x)), 100 * FLOOR_M))
            return tuple(path)
        x, y = new_x, new_y
        ax, ay = push(x, y)
        vx, vy = vx + ax * STEP_S / 2, vy + ay * STEP_S / 2
        step += 1
        if step % KEEP == 0:
            path.append((100 * x, 100 * y))


@dataclass(frozen=True)
class JetFigures:
    #: The share of the full charge, and the charge per mass, microcoulombs a kilogram.
    share: float
    charge_uc_kg: float
    #: How many moles of single charges a litre that takes.
    ions_mol_l: float
    #: The field where the drops form, kV/m: none inside the grounded tube.
    field_kv_m: float
    #: Where the comb is nearest the straight jet: the two pulls, m/s², and their ratio.
    charge_pull: float
    dipole_pull: float
    ratio: float | None
    #: How far to the side the drops end, cm, and would by their dipoles alone.
    shift_cm: float
    dipole_shift_cm: float
    bjerrum_nm: float


def figures(s: Setup) -> JetFigures:
    """The page's numbers for one liquid and one comb."""
    charge, near = _charge(s), s.distance_cm / 100
    by_charge, by_dipoles = charge * _field(s, near), _pull(s, near)
    alone = Setup(s.eps, s.density, s.log_sigma, s.charge_nc, s.distance_cm, shielded=True)
    return JetFigures(
        share=0.0 if s.shielded else share(s.log_sigma),
        charge_uc_kg=1e6 * charge,
        ions_mol_l=charge * s.density / FARADAY / 1000,
        field_kv_m=0.0 if s.shielded else _field(s, _break_m(s)) / 1000,
        charge_pull=by_charge,
        dipole_pull=by_dipoles,
        ratio=by_charge / by_dipoles if by_dipoles > 0 else None,
        shift_cm=fall(s)[-1][0],
        dipole_shift_cm=fall(alone)[-1][0],
        bjerrum_nm=bjerrum_nm(s.eps),
    )
