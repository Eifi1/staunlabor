"""When does the spark jump? Paschen's law: the voltage at which the gas in a
gap breaks down, over the gap and the pressure, and why it falls as the air is
pumped out and then climbs again.

The exhibit is a glass tube with two metal discs facing each other, a pump and
a high-voltage supply. At normal pressure a gap of a centimetre takes tens of
thousands of volts before a spark cracks across; pumped down to a millibar, a
few hundred volts light the whole gap with a soft glow; pumped further, the
voltage it takes climbs steeply, and in a near vacuum the gap does not break
down at all.

**The avalanche** (:func:`ionizations`). A free electron, pushed by the field
``E = V/d`` from the cathode, gains energy between collisions with the gas;
where it gains enough, the collision ionizes a molecule, and the new electron
does the same. Townsend's first coefficient counts the ionizations an electron
makes a metre, ``α = A·p·e^(−B·p/E)``, with ``A`` and ``B`` constants of the gas
fitted to measurements (English Wikipedia, "Paschen's law"); across the gap an
electron makes ``α·d`` of them. ``A·p·d`` is the number of free paths in the
gap, ``e^(−B·p·d/V)`` the share of them long enough to ionize.

**The law** (:func:`breakdown_v`). Each electron leaving the cathode makes
``e^(α·d) − 1`` ions, and each ion that strikes the cathode frees ``γ``
electrons from it (the secondary emission). The discharge keeps itself going
once the ions replace the electron they came from, ``α·d = ln(1 + 1/γ)``; so the
breakdown voltage is ``V_b = B·p·d/(ln(A·p·d) − ln(ln(1 + 1/γ)))``, a function of
the product ``p·d`` alone (English Wikipedia, from Lieberman and Lichtenberg,
*Principles of Plasma Discharges*, 2005; first derived by Townsend, 1915).
That the product is what matters is Paschen's finding (*Annalen der Physik*
273, 69, 1889, p. 90): "Für dasselbe Medium ist das Product P.δ aus Druck und
Funkenstrecke die für das Entladungspotential massgebende Grösse."

**The least voltage and the wall** (:func:`least_pd`, :func:`wall_pd`). The
curve has a minimum where ``ln(A·p·d) − ln(ln(1 + 1/γ)) = 1``:
``(p·d)_min = e·ln(1 + 1/γ)/A``, ``V_min = B·(p·d)_min`` (English Wikipedia,
"Paschen's law" and "Electrical breakdown"). Right of it each free path is too
short to gain the energy, and the voltage rises slowly, nearly as ``p·d``; left
of it the gap holds too few free paths, and it rises steeply, to no voltage at
all where ``A·p·d = ln(1 + 1/γ)``: even if every free path ionized, an electron
would make too few ions (derived: the formula's denominator is naught there).

**The gases** (:data:`GASES`). ``A``, ``B`` and the range of ``E/p`` they were
fitted over, from German Wikipedia's "Paschen-Gesetz" (after Lehr and Ron,
*Foundations of Pulsed Power Technology*, 2017): air 10.95 per Pa·m and
273.8 V/(Pa·m), fitted from 75 to 600 V/(Pa·m); nitrogen, argon, helium,
hydrogen and carbon dioxide likewise. Each gas's measured least voltage and the
``p·d`` it lies at, in torr·cm, as Lux's handbook gives them from Naidu (air
327 V at 0.567 torr·cm, as English Wikipedia's "327 V ... at a distance of
7.5 μm" at one atmosphere): the formula's minimum is the fitted constants'
reach, not a measurement.

**The cathode** (:class:`Tube` ``gamma``). ``γ = 10⁻²`` for air as Lux's
handbook takes it from Bazelyan; Helling and colleagues (arXiv:1301.7586,
after Raizer) give 10⁻⁹ for organic cathodes to 10⁻² for nickel and copper.

**Paschen's own air** (:data:`PASCHEN_1889`, :func:`paschen_1889`). His table
of the potential over ``P·δ`` (p. 91): ``P`` in centimetres of mercury, taken
as 10 torr each, ``δ`` in centimetres, between balls of 1 cm radius at 20 °C,
``V`` in electrostatic units of 299.792458 V (Wikipedia, "Statvolt"); from 0.2 to
45 cm·cmHg, the right branch only: his range never reached the minimum.

**Where the gap conducts** (:func:`window_pd`). For a supply of ``V`` the gap
breaks down where ``α·d ≥ ln(1 + 1/γ)``; ``α·d`` peaks at ``p·d = V/B``, so its
two edges lie either side of it, found by halving.

**The pump** (:func:`pumped_pa`). A pump of constant speed ``S`` on the tube's
volume ``V``: ``dp/dt = −p·S/V``, ``p = p₀·e^(−t·S/V)``, until the pump's own
limit, 0.1 Pa ("as low as 10⁻⁶ bar (0.1 Pa)", Wikipedia, "Rotary vane pump").
``V/S`` = 1 s is the page's choice, quickened.

**What it leaves out.** The constants' own limits: outside its range of
``E/p`` the formula is extrapolated (at normal pressure and a centimetre ``E/p``
is 35 V/(Pa·m), and the formula's 35.6 kV lies above the 3 MV/m measured);
field emission and the long path round the electrodes a real tube offers left
of the wall; streamers in long gaps; electronegative gases' attachment; how
``γ`` depends on the field and the cathode's surface; the gas's temperature;
the current after breakdown, which makes a glow or an arc.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The standard atmosphere and the torr, exactly 1/760 of it, Pa (Wikipedia, "Torr").
ATM_PA = 101_325.0
TORR_PA = ATM_PA / 760
#: Paschen's unit of potential, the statvolt, in volts (Wikipedia, "Statvolt").
STATVOLT_V = 299.792458
#: Air's breakdown field at normal pressure as a round figure, V/m: "about
#: 3 MV/m or 3 kV/mm" (Wikipedia, "Electrical breakdown"), which Kelvin's
#: thunderstorm (``kelvin.py``) takes for every gap.
AIR_FIELD_V_M = 3.0e6


@dataclass(frozen=True)
class Gas:
    #: A: free paths of an electron a metre at a pascal, 1/(Pa·m).
    a_per_pa_m: float
    #: B: V/(Pa·m).
    b_v_per_pa_m: float
    #: The range of E/p the two were fitted over, V/(Pa·m).
    fit_low_v_per_pa_m: float
    fit_high_v_per_pa_m: float
    #: The measured least sparking voltage, V, and the p·d it lies at, torr·cm.
    least_v: float
    least_torr_cm: float


#: The gases, German Wikipedia's table (after Lehr and Ron) and Naidu's least voltages (Lux).
GASES = {
    "air": Gas(10.95, 273.8, 75.0, 600.0, 327.0, 0.567),
    "nitrogen": Gas(9.00, 256.5, 75.0, 450.0, 251.0, 0.67),
    "argon": Gas(10.20, 176.3, 75.0, 450.0, 137.0, 0.9),
    "helium": Gas(2.25, 25.5, 15.0, 100.0, 156.0, 4.0),
    "hydrogen": Gas(3.83, 104.1, 15.0, 450.0, 273.0, 1.15),
    "co2": Gas(15.00, 349.5, 375.0, 750.0, 420.0, 0.51),
}

#: Paschen's air (1889, p. 91): P·δ in cm of mercury times cm, V in statvolts.
PASCHEN_1889 = (
    (0.2, 2.23),
    (0.4, 2.79),
    (0.6, 3.32),
    (0.8, 3.82),
    (1.0, 4.42),
    (1.2, 4.96),
    (1.5, 5.66),
    (2.0, 6.73),
    (2.5, 7.81),
    (3.0, 8.84),
    (3.5, 9.81),
    (4.0, 10.72),
    (4.5, 11.68),
    (5.0, 12.48),
    (5.5, 13.31),
    (6.0, 14.17),
    (6.5, 14.89),
    (7.0, 15.79),
    (7.5, 16.65),
    (8.0, 17.44),
    (9.0, 19.01),
    (10.0, 20.54),
    (12.0, 23.50),
    (15.0, 27.89),
    (20.0, 34.64),
    (25.0, 41.54),
    (30.0, 48.16),
    (35.0, 54.36),
    (42.0, 62.49),
    (45.0, 66.16),
)

#: The pump: the tube's volume over the pump's speed, s (the page's), and its limit, Pa.
PUMP_S = 1.0
ULTIMATE_PA = 0.1

#: The engine's bounds: the gap, the pressure, the cathode's yield, the supply.
GAP_M = (1e-5, 1.0)
PRESSURE_PA = (0.01, 1e6)
GAMMA = (1e-6, 1.0)
SUPPLY_V = (1.0, 1e7)
#: Halvings that find a window's edge, in the logarithm of p·d: far past a double's digits.
HALVINGS = 64


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


@dataclass(frozen=True)
class Tube:
    #: The gas, a key of GASES.
    gas: str = "air"
    #: d: between the two discs.
    gap_m: float = 0.01
    #: p: the gas in the tube; at the start the air outside.
    pressure_pa: float = ATM_PA
    #: γ: electrons an ion frees from the cathode.
    gamma: float = 0.01
    #: The supply's voltage across the gap.
    supply_v: float = 1000.0

    def __post_init__(self) -> None:
        _gas(self.gas)
        if not _within(self.gap_m, GAP_M):
            raise ValueError("the gap is 10 µm to 1 m")
        if not _within(self.pressure_pa, PRESSURE_PA):
            raise ValueError("the gas is at 0.01 Pa to 10 bar")
        _gamma(self.gamma)
        _supply(self.supply_v)


def _gas(name: str) -> Gas:
    if name not in GASES:
        raise ValueError(f"the gas is one of {', '.join(GASES)}")
    return GASES[name]


def _gamma(gamma: float) -> None:
    if not _within(gamma, GAMMA):
        raise ValueError("an ion frees 10⁻⁶ to 1 electron from the cathode")


def _supply(v: float) -> None:
    if not _within(v, SUPPLY_V):
        raise ValueError("the supply gives 1 V to 10 MV")


def _pd(pd: float) -> None:
    if not (math.isfinite(pd) and pd > 0):
        raise ValueError("p·d is a positive product")


def needed(gamma: float) -> float:
    """``ln(1 + 1/γ)``: the ionizations an electron must make across the gap
    for its ions to free one electron from the cathode."""
    _gamma(gamma)
    return math.log(1 + 1 / gamma)


def free_paths(gas: str, pd: float) -> float:
    """``A·p·d``: an electron's free paths across the gap."""
    _pd(pd)
    return _gas(gas).a_per_pa_m * pd


def ionizations(gas: str, pd: float, v: float) -> float:
    """``α·d = A·p·d·e^(−B·p·d/V)``: the ionizations an electron makes across
    the gap at ``v`` volts, its free paths times the share long enough."""
    _supply(v)
    return free_paths(gas, pd) * math.exp(-_gas(gas).b_v_per_pa_m * pd / v)


def breakdown_v(gas: str, gamma: float, pd: float) -> float | None:
    """``V_b = B·p·d/(ln(A·p·d) − ln(ln(1 + 1/γ)))``: Paschen's law; None left
    of the wall, where no voltage makes the gap break down."""
    g = _gas(gas)
    below = math.log(free_paths(gas, pd)) - math.log(needed(gamma))
    return g.b_v_per_pa_m * pd / below if below > 0 else None


def least_pd(gas: str, gamma: float) -> float:
    """``(p·d)_min = e·ln(1 + 1/γ)/A``: where the gap breaks down most easily."""
    return math.e * needed(gamma) / _gas(gas).a_per_pa_m


def least_v(gas: str, gamma: float) -> float:
    """``V_min = B·(p·d)_min``: the least voltage that makes the gap break down."""
    return _gas(gas).b_v_per_pa_m * least_pd(gas, gamma)


def wall_pd(gas: str, gamma: float) -> float:
    """``ln(1 + 1/γ)/A``: below this p·d the gap has too few free paths for any
    voltage (derived: the law's denominator is naught)."""
    return needed(gamma) / _gas(gas).a_per_pa_m


def measured_least_pd(gas: str) -> float:
    """The measured least voltage's p·d, Pa·m."""
    return _gas(gas).least_torr_cm * TORR_PA / 100


def fitted(gas: str, e_over_p: float) -> bool:
    """Whether ``E/p`` lies in the range the gas's A and B were fitted over."""
    g = _gas(gas)
    return g.fit_low_v_per_pa_m <= e_over_p <= g.fit_high_v_per_pa_m


def _edge(gas: str, v: float, k: float, short: float, enough: float) -> float:
    """Halves the span between a p·d where ``α·d`` falls short of ``k`` and one
    where it does not, in the logarithm of p·d, :data:`HALVINGS` times."""
    lo, hi = math.log(short), math.log(enough)
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if ionizations(gas, math.exp(mid), v) < k:
            lo = mid
        else:
            hi = mid
    return math.exp((lo + hi) / 2)


def window_pd(gas: str, gamma: float, v: float) -> tuple[float, float] | None:
    """The p·d from which to which ``v`` volts make the gap break down; None
    below the least voltage. ``α·d`` peaks at ``p·d = V/B``: the low edge lies
    between the wall and the peak, the high one past it, doubled until short."""
    k = needed(gamma)
    peak = v / _gas(gas).b_v_per_pa_m
    if ionizations(gas, peak, v) < k:
        return None
    far = 2 * peak
    while ionizations(gas, far, v) >= k:
        far *= 2
    return _edge(gas, v, k, wall_pd(gas, gamma), peak), _edge(gas, v, k, far, peak)


def pumped_pa(start_pa: float, t_s: float) -> float:
    """``p = p₀·e^(−t·S/V)``, held at the pump's limit: the tube ``t_s``
    seconds after the pump started at ``start_pa`` (a start already below the
    limit stays)."""
    if not _within(start_pa, PRESSURE_PA):
        raise ValueError("the gas is at 0.01 Pa to 10 bar")
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the pump runs naught or more seconds")
    return max(min(start_pa, ULTIMATE_PA), start_pa * math.exp(-t_s / PUMP_S))


def paschen_1889() -> tuple[tuple[float, float], ...]:
    """Paschen's air as p·d in Pa·m and V in volts: a centimetre of mercury as
    10 torr (they differ by less than a part in seven million)."""
    return tuple((product * 10 * TORR_PA / 100, v * STATVOLT_V) for product, v in PASCHEN_1889)


@dataclass(frozen=True)
class SparkFigures:
    #: p·d now, Pa·m.
    pd_pa_m: float
    #: V_b now; the field and E/p at it; whether E/p lies in the constants' range. None left of the wall.
    breakdown_v: float | None
    field_v_m: float | None
    e_over_p: float | None
    fitted: bool
    #: Whether the supply makes the gap break down.
    lit: bool
    #: The round rule's voltage, 3 MV/m over the gap, as Kelvin's thunderstorm takes it at normal pressure.
    rule_v: float
    #: The least voltage, and the pressure in this gap at which it lies.
    least_v: float
    least_pa: float
    #: The measured least voltage and its pressure in this gap.
    measured_least_v: float
    measured_least_pa: float
    #: Below this pressure no voltage makes this gap break down.
    wall_pa: float
    #: The pressures between which the supply makes it break down; None below the least voltage.
    low_pa: float | None
    high_pa: float | None
    #: A·p·d, an electron's free path 1/(A·p), and the volts it gains over one at breakdown.
    free_paths: float
    free_path_m: float
    volts_per_path: float | None
    #: α·d at the supply, and ln(1 + 1/γ), what it takes.
    ionizations: float
    needed: float


def figures(t: Tube) -> SparkFigures:
    """The page's numbers for the tube ``t``."""
    d, p = t.gap_m, t.pressure_pa
    pd = p * d
    vb = breakdown_v(t.gas, t.gamma, pd)
    window = window_pd(t.gas, t.gamma, t.supply_v)
    paths = free_paths(t.gas, pd)
    return SparkFigures(
        pd_pa_m=pd,
        breakdown_v=vb,
        field_v_m=None if vb is None else vb / d,
        e_over_p=None if vb is None else vb / pd,
        fitted=vb is not None and fitted(t.gas, vb / pd),
        lit=vb is not None and t.supply_v >= vb,
        rule_v=AIR_FIELD_V_M * d,
        least_v=least_v(t.gas, t.gamma),
        least_pa=least_pd(t.gas, t.gamma) / d,
        measured_least_v=_gas(t.gas).least_v,
        measured_least_pa=measured_least_pd(t.gas) / d,
        wall_pa=wall_pd(t.gas, t.gamma) / d,
        low_pa=None if window is None else window[0] / d,
        high_pa=None if window is None else window[1] / d,
        free_paths=paths,
        free_path_m=1 / (_gas(t.gas).a_per_pa_m * p),
        volts_per_path=None if vb is None else vb / paths,
        ionizations=ionizations(t.gas, pd, t.supply_v),
        needed=needed(t.gamma),
    )
