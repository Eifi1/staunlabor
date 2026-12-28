"""The hair-raising ball (the page ``hairraiser``): a rubber belt carries charge into a hollow metal ball, patch after patch, until as much
leaks away as arrives or the air gives way; and the hair on the ball stands on end.

**The belt** (:func:`current_ua`). ``σ`` on each square metre, ``w`` wide, ``v`` fast: ``I = σ·w·v``, whatever the ball's voltage. The charge
is taken off inside the hollow ball, where the ball's own charge makes no field, and runs to the outside (Wikipedia, "Van de Graaff
generator", "Faraday's ice pail experiment"). The air allows the belt ``ε₀·E`` = 26.55 µC/m² on one side (A. C. M. de Queiroz, "Maximum
electric field").

**The ball** (:func:`advance`). A ball far from everything has the capacitance ``C = 4πε₀r`` (Wikipedia, "Capacitance") and the voltage
``U = Q/C``. The leak along belt and column and through the air is taken as one resistance ``R``: ``C·dU/dt = I − U/R``. So ``U`` creeps
towards ``R·I`` with the time constant ``R·C``; each stretch is a closed form. At ``r·E``, with 30 kV/cm for ``E``, the air gives way, and a
spark takes all the charge with it (assumed: all).

**The hair** (:func:`hair_kv`). A conductor's surface is pulled outwards with ``½ε₀E²`` on each square metre (Wikipedia, "Electrostatics").
Hair conducts well enough to take the charge to its tips; with ``n`` hairs on a square metre each is pulled with ``ε₀E²/2n`` (derived).
Standing hair is as if the ball were larger by its length: the whole pull ``½U²·dC/dr = 2πε₀U²`` does not depend on the radius, so the pull
on each hair stays the same as it rises. A hair on the crown stands once that is more than its weight. This is for hair closer together than
it is long; a hair is 70 µm thick (Cottington and others 1977) and has 1.32 g/cm³ (Wu 1982).

**Assumed**: the belt's width and speed, its charge, the leak. The last is set so that the start gives a hundred thousand volts, and a
teaching machine's 5 µA and 150 kV (Case Western Reserve University) ask for 30 GΩ.

**What it leaves out.** The rollers, combs and the rubbing that charge the belt; charge carried down on its other half; that the leak grows
faster than the voltage once points, dust and the hair's own tips let charge into the air; the hole in the ball, the column and the ground,
which bring the spark on earlier; the hair's stiffness, its inertia, and the edge of the head of hair, where the pull is stronger.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The electric constant, F/m (CODATA 2022), and standard gravity, m/s².
EPSILON_0 = 8.8541878188e-12
GRAVITY = 9.80665
#: E: the field at which air gives way, V/m (30 kV/cm).
AIR_V_M = 3e6
#: w: the belt's width, m. Assumed.
WIDTH_M = 0.05
#: A hair's thickness, m, and density, kg/m³.
HAIR_M = 70e-6
HAIR_KG_M3 = 1320.0
#: A piece of belt as long as this, m, is one of the page's spoonfuls.
SPOON_M = 0.01

#: The bounds: the ball's radius, cm; the belt's speed, m/s, and charge, µC/m²; the leak, GΩ; the hairs on a square centimetre; their
#: length, cm.
RADIUS_CM = (10.0, 50.0)
SPEED_M_S = (1.0, 10.0)
CHARGE_UC = (5.0, 26.6)
LEAK_GOHM = (1.0, 300.0)
HAIRS_CM2 = (1.0, 200.0)
HAIR_CM = (5.0, 50.0)


@dataclass(frozen=True)
class Machine:
    radius_cm: float = 15.0
    speed_m_s: float = 5.0
    charge_uc: float = 20.0
    leak_gohm: float = 20.0
    hairs_cm2: float = 5.0
    hair_cm: float = 20.0

    def __post_init__(self) -> None:
        for name, (low, high) in (
            ("radius_cm", RADIUS_CM),
            ("speed_m_s", SPEED_M_S),
            ("charge_uc", CHARGE_UC),
            ("leak_gohm", LEAK_GOHM),
            ("hairs_cm2", HAIRS_CM2),
            ("hair_cm", HAIR_CM),
        ):
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class MachineFigures:
    #: C, and what the belt brings a second.
    capacity_pf: float
    current_ua: float
    #: R·I, where the leak takes all the belt brings; r·E, where the air gives way; the lower of the two.
    leak_kv: float
    spark_kv: float
    full_kv: float
    #: R·C, and how long from the empty ball to the spark; none where the leak forbids it.
    tau_s: float
    spark_s: float | None
    #: By how much one centimetre of belt lifts the ball.
    spoon_kv: float
    #: From here on a hair on the crown stands.
    hair_kv: float
    #: At the voltage asked: the charge, its energy, what the motor gives into it, how hard the ball pushes back on the belt.
    ball_uc: float
    energy_j: float
    power_w: float
    drag_n: float
    #: The pull on a hair over its weight; the pull on a ball covered all over, as a weight in grams.
    lift: float
    coat_g: float


def capacity_f(m: Machine) -> float:
    return 4 * math.pi * EPSILON_0 * m.radius_cm / 100


def current_ua(m: Machine) -> float:
    return m.charge_uc * WIDTH_M * m.speed_m_s


def leak_kv(m: Machine) -> float:
    """``R·I``: GΩ times µA is kV."""
    return m.leak_gohm * current_ua(m)


def spark_kv(m: Machine) -> float:
    return AIR_V_M * m.radius_cm / 100 / 1000


def tau_s(m: Machine) -> float:
    return m.leak_gohm * 1e9 * capacity_f(m)


def hair_kv(m: Machine) -> float:
    """The voltage at which ``ε₀E²/2n`` is a hair's weight, with ``E = U/r``."""
    weight = HAIR_KG_M3 * math.pi * HAIR_M**2 / 4 * m.hair_cm / 100 * GRAVITY
    return m.radius_cm / 100 * math.sqrt(2 * m.hairs_cm2 * 1e4 * weight / EPSILON_0) / 1000


def _checked(kv: float) -> None:
    if not (math.isfinite(kv) and kv >= 0):
        raise ValueError("the ball's voltage is naught or more")


def time_to_s(m: Machine, kv: float) -> float | None:
    """How long the empty ball takes to ``kv``; none where the leak keeps it below."""
    _checked(kv)
    end = leak_kv(m)
    return -tau_s(m) * math.log(1 - kv / end) if kv < end else None


def advance(m: Machine, kv: float, dt_s: float) -> tuple[float, int]:
    """The voltage ``dt_s`` after ``kv``, and how many sparks fell in between; a ball at the air's limit sparks at once."""
    _checked(kv)
    if not (math.isfinite(dt_s) and dt_s >= 0):
        raise ValueError("the time is naught or more")
    end, top, tau = leak_kv(m), spark_kv(m), tau_s(m)
    left, sparks, now = dt_s, 0, kv
    if now >= top:
        now, sparks = 0.0, 1
    period = time_to_s(m, top)
    if period is not None:
        first = period - (time_to_s(m, now) or 0.0)
        if left >= first:
            more = math.floor((left - first) / period)
            sparks += 1 + more
            left -= first + more * period
            now = 0.0
    return end + (now - end) * math.exp(-left / tau), sparks


def figures(m: Machine, kv: float) -> MachineFigures:
    """The machine's figures, those of the ball at ``kv``."""
    _checked(kv)
    farad, current, volts = capacity_f(m), current_ua(m), kv * 1000
    leak, spark, hair = leak_kv(m), spark_kv(m), hair_kv(m)
    return MachineFigures(
        capacity_pf=farad * 1e12,
        current_ua=current,
        leak_kv=leak,
        spark_kv=spark,
        full_kv=min(leak, spark),
        tau_s=tau_s(m),
        spark_s=time_to_s(m, spark),
        spoon_kv=m.charge_uc * 1e-6 * WIDTH_M * SPOON_M / farad / 1000,
        hair_kv=hair,
        ball_uc=farad * volts * 1e6,
        energy_j=farad * volts**2 / 2,
        power_w=current * 1e-6 * volts,
        drag_n=current * 1e-6 * volts / m.speed_m_s,
        lift=(kv / hair) ** 2,
        coat_g=2 * math.pi * EPSILON_0 * volts**2 / GRAVITY * 1000,
    )
