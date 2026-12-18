"""Solar cells in a row, checked: a lit cell's open-circuit voltage in the sun
against the ideal cell's ``n·kT/q·ln(I_L/I_0 + 1)``; its rise when the lamp
comes from 35.4 to 25 cm, twice the light, against the 18 mV the source gives
for a doubling; its fill factor against Green's empirical expressions with the
series and the shunt resistance; the row's short-circuit current with one cell
half covered against the source's construction, the current where the cells'
voltages add to naught; the motor's speed in the sun where the row's current
meets the motor's (derived); and how near the lamp must come for the motor to
start (derived).

The plan's references were written from memory and hold: PVEducation (Honsberg
& Bowden) for the cell, its parameters and the series connection, Shockley &
Queisser (*J. Appl. Phys.* 32, 510, 1961) for the limit. That limit is not the
row's 33.7 % for silicon: Shockley and Queisser found "30% for an energy gap of
1.1 ev" with a 6000 K sun; Wikipedia's article gives 33.16 % at 1.34 eV for
AM1.5 (Rühle 2016, not read), "33.7%" in its introduction, and "about 32%" for
silicon's 1.1 eV, which the page takes. No datasheet of a small cell was read:
the cell is PVEducation's commercial cell per square centimetre, ten of them.

There is no time loop: the page draws the browser port (``simulate/solar.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, the cell's equation solved by halving,
never the engine's Lambert ``W``.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import solar_cell as engine

_PV = "https://www.pveducation.org/pvcdrom/"
_URL_BOTH = _PV + "solar-cell-operation/impact-of-both-series-and-shunt-resistance"
_URL_LIGHT = _PV + "solar-cell-operation/effect-of-light-intensity"
_URL_THEORY = "https://en.wikipedia.org/wiki/Theory_of_solar_cells"
_CITE_PV = "C. Honsberg and S. Bowden, PVEducation"

_CELL = Source(
    cite=f"{_CITE_PV}, “Impact of Both Series and Shunt Resistance” (the equation an image on the page, transcribed)",
    url=_URL_BOTH,
    quote="In the presence of both series and shunt resistances, the IV curve of the solar cell is given by; "
    "I = I_L − I_0 exp[q(V + IR_S)/(nkT)] − (V + IR_S)/R_SH",
)
_CELL_ONE = Source(
    cite="Wikipedia, “Theory of solar cells”, §Equivalent circuit of a solar cell",
    url=_URL_THEORY,
    quote="I_out = I_L − I_0 {exp[(V_out + I_out R_S)/(nV_T)] − 1} − (V_out + I_out R_S)/R_SH. … V_T = kT/q, the "
    "thermal voltage.",
)
_THERMAL = Source(
    cite=f"{_CITE_PV}, “Diode Equation”",
    url=_PV + "pn-junctions/diode-equation",
    quote='At 300K, kT/q = 25.85 mV, the "thermal voltage".',
)
_OPEN = Source(
    cite=f"{_CITE_PV}, “Open-Circuit Voltage”",
    url=_PV + "solar-cell-operation/open-circuit-voltage",
    quote="An equation for Voc is found by setting the net current equal to zero in the solar cell equation to give: "
    "V_OC = (nkT/q) ln(I_L/I_0 + 1)",
)
_CURRENT = Source(
    cite=f"{_CITE_PV}, “Short-Circuit Current”",
    url=_PV + "solar-cell-operation/short-circuit-current",
    quote="Silicon solar cells under an AM1.5 spectrum have a maximum possible current of 46 mA/cm2. Laboratory devices "
    "have measured short-circuit currents of over 42 mA/cm2, and commercial solar cell have short-circuit currents "
    "between about 28 mA/cm2 and 35 mA/cm2.",
)
_SHUNT = Source(
    cite=f"{_CITE_PV}, “Shunt Resistance”",
    url=_PV + "solar-cell-operation/shunt-resistance",
    quote="The area of the solar cell is 1 cm2, the cell series resistance is zero, temperature is 300 K, and I0 is "
    "1 x 10-12 A/cm2. … Typical values for area-normalized shunt resistance are in the MΩcm2 range for laboratory "
    "type solar cells, and 1000 Ωcm2 for commercial solar cells.",
)
_SERIES = Source(
    cite=f"{_CITE_PV}, “Series Resistance”",
    url=_PV + "solar-cell-operation/series-resistance",
    quote="Typical values for area-normalized series resistance are between 0.5 Ωcm2 for laboratory type solar cells "
    "and up to 1.3 Ωcm2 for commercial solar cells.",
)
_DOUBLING = Source(
    cite=f"{_CITE_PV}, “Effect of Light Intensity” (the equation an image on the page, transcribed)",
    url=_URL_LIGHT,
    quote="Therefore, under concentration, Voc increases logarithmically with light intensity, as shown in the "
    "equation below; V'_OC = (nkT/q) ln(X I_SC/I_0) = V_OC + (nkT/q) ln X where X is the concentration of sunlight. "
    "From the equation above, a doubling of the light intensity (X=2) causes a 18 mV rise in VOC.",
)
_LOW_LIGHT = Source(
    cite=f"{_CITE_PV}, “Effect of Light Intensity”, §Low Light Intensity",
    url=_URL_LIGHT,
    quote="At low light levels, the effect of the shunt resistance becomes increasingly important.",
)
_LINEAR = Source(
    cite=f"{_CITE_PV}, “Effect of Light Intensity”, §Concentrators",
    url=_URL_LIGHT,
    quote="The short-circuit current from a solar cell depends linearly on light intensity, such that a device "
    "operating under 10 suns would have 10 times the short-circuit current as the same device under one sun "
    "operation.",
)
_INVERSE_SQUARE = Source(
    cite="Wikipedia, “Inverse-square law”, §Light and other electromagnetic radiation",
    url="https://en.wikipedia.org/wiki/Inverse-square_law",
    quote="For quick approximations, it is enough to remember that doubling the distance reduces illumination to one "
    "quarter; or similarly, to halve the illumination increase the distance by a factor of 1.4 (the square root of "
    "2), and to double illumination, reduce the distance to 0.7 (square root of 1/2).",
)
_SOLID_ANGLE = Source(
    cite="Wikipedia, “Solid angle”, §Cone, spherical cap, hemisphere",
    url="https://en.wikipedia.org/wiki/Solid_angle",
    quote="The solid angle of a cone with its apex at the apex of the solid angle, and with apex angle 2θ, is the area "
    "of a spherical cap on a unit sphere Ω = 2π(1 − cos θ) = 4π sin²(θ/2).",
)
_FILL = Source(
    cite=f"{_CITE_PV}, “Fill Factor” (the formulas images on the page, transcribed)",
    url=_PV + "solar-cell-operation/fill-factor",
    quote="A more commonly used empirical expression for the FF is: FF = (voc − ln(voc + 0.72))/(voc + 1) where voc "
    'is defined as a "normalized Voc": voc = (q/nkT) Voc',
)
_FILL_BOTH = Source(
    cite=f"{_CITE_PV}, “Series Resistance”, “Shunt Resistance” and “Impact of Both Series and Shunt Resistance” "
    "(the formulas images, transcribed; V_OC in the last read as the normalised voc, as the pages' calculators take it)",
    url=_URL_BOTH,
    quote="FF_S = FF_0 (1 − 1.1 r_S) + r_S²/5.4 … which is valid for rs < 0.4 and voc > 10. … r_SH = R_SH/R_CH … "
    "To combine the effect of both series and shunt resistances, the expression for FFsh, derived above, can be "
    "used, with FF0 replaced by FFs. FF_SH = FF_S (1 − ((V_OC + 0.7)/V_OC)(FF_S/r_SH))",
)
_SERIES_STRING = Source(
    cite=f"{_CITE_PV}, “Mismatch for Cells Connected in series”",
    url=_PV + "modules-and-arrays/mismatch-for-cells-connected-in-series",
    quote="For two cells connected in series, the current through the two cells is the same. The total voltage "
    "produced is the sum of the individual cell voltages. Since the current must be the same, a mismatch in current "
    "means that the total current from the configuration is equal to the lowest current. … The current at the point "
    "of intersection represents the short-circuit current of the series combination (ie. V1+V2=0).",
)
_MOTOR = Source(
    cite="Wikipedia, “Brushed DC electric motor”, §Principle of operation",
    url="https://en.wikipedia.org/wiki/Brushed_DC_electric_motor",
    quote="The current through a motor is given by the following equation: I = (V_applied − V_cemf)/R_armature",
)
_BACK_EMF = Source(
    cite="Wikipedia, “Motor constants”, §Motor velocity constant, back EMF constant",
    url="https://en.wikipedia.org/wiki/Motor_constants",
    quote="K_e = K_b = V_peak/ω_no-load = 1/K_v … By Lenz's law, a running motor generates a back-EMF proportional "
    "to the speed.",
)
_TORQUE = Source(
    cite="Wikipedia, “Motor constants”, §Motor torque constant",
    url="https://en.wikipedia.org/wiki/Motor_constants",
    quote="K_T is the torque produced divided by armature current. … The SI units for the torque constant are newton "
    "meters per ampere (N·m/A). Since 1 N·m = 1 J, and 1 A = 1 C/s, then 1 N·m/A = 1 J·s/C = 1 V·s (same units as "
    "back EMF constant).",
)

#: The sources' numbers and the page's assumptions, written out again by hand,
#: not taken from the engine: kT/q, the cell per cm² and its 10 cm², one sun.
_KT_Q = 0.02585
_JSC = 0.035
_J0 = 1e-12
_RS_CM2 = 1.3
_RSH_CM2 = 1000.0
_AREA = 10.0
_SUN = 1000.0
#: The lamp (assumed): 50 W, its beam 36° wide, 30 % of its power usable.
_LAMP = 0.3 * 50.0
_HALF_ANGLE = math.radians(18.0)
#: The motor (assumed): k, its winding, its friction, its load's drag; the row's four cells.
_K = 0.004
_R = 4.0
_FRICTION = 2e-4
_DRAG = 4e-6
_CELLS = 4
#: The lamp's distances the cases set, m.
_NEAR = 0.25
_LAMP_M = 0.3
_START_SET_M = 0.58

_I0 = _J0 * _AREA
_RS = _RS_CM2 / _AREA
_RSH = _RSH_CM2 / _AREA


def _lamp_w_m2(distance_m: float) -> float:
    """``E = η·P/(Ω·d²)``, ``Ω = 2π(1 − cos θ)``."""
    return _LAMP / (2 * math.pi * (1 - math.cos(_HALF_ANGLE)) * distance_m**2)


def _light(irradiance: float) -> float:
    """The light current of a lit cell: 35 mA/cm² · 10 cm² at one sun, in proportion."""
    return _JSC * _AREA * irradiance / _SUN


def _net(light: float, volts: float, current: float) -> float:
    """The source's equation as a residual: ``I_L − I_0·(exp((V + I·R_s)/(kT/q)) − 1) − (V + I·R_s)/R_sh − I``."""
    junction = volts + current * _RS
    return light - _I0 * (math.exp(junction / _KT_Q) - 1) - junction / _RSH - current


def _root(falling: Callable[[float], float], lo: float, hi: float) -> float:
    """Halving a falling function's bracket until it cannot shrink."""
    for _ in range(300):
        mid = 0.5 * (lo + hi)
        if mid in (lo, hi):
            break
        lo, hi = (mid, hi) if falling(mid) > 0 else (lo, mid)
    return 0.5 * (lo + hi)


def _volts(light: float, current: float) -> float:
    """A cell's voltage at ``current``: the residual falls with the voltage."""
    return _root(lambda v: _net(light, v, current), -50.0, 1.0)


def _amps(light: float, volts: float) -> float:
    """A cell's current at ``volts``: the residual falls with the current."""
    return _root(lambda i: _net(light, volts, i), 0.0, light + 1.0)


def _ideal_open(irradiance: float) -> float:
    """``V_OC = (kT/q)·ln(I_L/I_0 + 1)``."""
    return _KT_Q * math.log(_light(irradiance) / _I0 + 1)


def _green_fill() -> float:
    """Green's fill factor with both resistances, for a cell in the sun: ``voc``
    normalised, ``FF_0``, ``R_CH = V_OC/I_SC``, ``r_s``, ``FF_s``, then ``FF_sh``
    with ``FF_s`` for ``FF_0``."""
    voc = _ideal_open(_SUN)
    norm = voc / _KT_Q
    ff0 = (norm - math.log(norm + 0.72)) / (norm + 1)
    characteristic = voc / _light(_SUN)
    rs, rsh = _RS / characteristic, _RSH / characteristic
    ffs = ff0 * (1 - 1.1 * rs) + rs**2 / 5.4
    return ffs * (1 - (norm + 0.7) / norm * ffs / rsh)


def _row_short_ma() -> float:
    """The row with its fourth cell half covered, short-circuited: the current
    where three lit cells' voltages and the half cell's add to naught."""
    lit = _light(_lamp_w_m2(_LAMP_M))
    half = lit / 2
    return 1e3 * _root(lambda i: 3 * _volts(lit, i) + _volts(half, i), 0.0, lit)


def _motor_rpm() -> float:
    """The uncovered row in the sun on the motor, by the voltage: each cell at
    ``V/4`` gives ``I(V/4)``; the motor turning steadily draws ``I = (V − k·ω)/R``
    with ``k·I − τ_f = b·ω``, so ``I = (V + k·τ_f/b)/(R + k²/b)``; the two
    currents meet, halved."""
    lit = _light(_SUN)

    def surplus(volts: float) -> float:
        motor = (volts + _K * _FRICTION / _DRAG) / (_R + _K**2 / _DRAG)
        return _amps(lit, volts / _CELLS) - motor

    volts = _root(surplus, 0.0, 3.0)
    current = (volts + _K * _FRICTION / _DRAG) / (_R + _K**2 / _DRAG)
    return (_K * current - _FRICTION) / _DRAG * 60 / (2 * math.pi)


def _start_cm() -> float:
    """The farthest lamp that starts the motor: standing, it is the resistance
    ``R`` (``I = V/R`` with no counter-EMF); it starts at ``I = τ_f/k``, the
    row at ``V = I·R``, each cell at a quarter; the source's equation gives the
    light current there, the light, and the lamp's distance for it."""
    need = _FRICTION / _K
    junction = need * _R / _CELLS + need * _RS
    light = need + _I0 * (math.exp(junction / _KT_Q) - 1) + junction / _RSH
    irradiance = light / (_JSC * _AREA) * _SUN
    return 100 * math.sqrt(_LAMP / (2 * math.pi * (1 - math.cos(_HALF_ANGLE)) * irradiance))


def _setting(
    source: str, distance_m: float = _LAMP_M, covered: str = "none", cover: float = 1.0
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the light, the lamp's distance, the
    cells covered ("none", or their numbers joined by "+"), how much of each, no
    bypass diodes."""
    return {"source": source, "distance_m": distance_m, "covered": covered, "cover": cover, "bypass": "off"}


def _figures(source: str, distance_m: float = _LAMP_M, covers: tuple[float, ...] = (0.0,) * 4) -> engine.SolarFigures:
    return engine.figures(source, distance_m, covers, False)


CASES: tuple[Case, ...] = (
    Case(
        key="open_circuit",
        unit="V",
        # 0.02585 V · ln(0.35 A / 10⁻¹¹ A + 1) = 0.62760 V; the page 0.62713 V.
        expected=lambda: _ideal_open(_SUN),
        measured=lambda: _figures("sun").cell_open_v,
        # The shunt takes 6.3 mA of the 350: the page's cell 0.47 mV lower.
        tolerance=1e-3,
        sources=(_OPEN, _THERMAL, _CURRENT, _SHUNT),
        setting=_setting("sun"),
    ),
    Case(
        key="doubling",
        unit="mV",
        # 25.85 mV · ln 2 = 17.92 mV; the page, from 35.36 to 25 cm, 18.49 mV.
        expected=lambda: 1e3 * _KT_Q * math.log(2),
        measured=lambda: (
            1e3 * (_figures("lamp", _NEAR).cell_open_v - _figures("lamp", _NEAR * math.sqrt(2)).cell_open_v)
        ),
        # The shunt again, more at the weaker light: 3.2 % more.
        tolerance=0.05,
        sources=(_DOUBLING, _LOW_LIGHT, _LINEAR, _INVERSE_SQUARE, _SOLID_ANGLE),
        setting=_setting("lamp", _NEAR),
    ),
    Case(
        key="fill_factor",
        unit="",
        # voc = 24.279, FF₀ = 0.8331, r_s = 0.0725, FF_s = 0.7676, r_sh = 55.77: 0.7568; the page 0.7573.
        expected=_green_fill,
        measured=lambda: _figures("sun").fill_factor,
        # Green's expressions are fits: 0.07 % apart.
        tolerance=0.01,
        sources=(_FILL, _FILL_BOTH, _OPEN, _CURRENT),
        setting=_setting("sun"),
    ),
    Case(
        key="weakest",
        unit="mA",
        # Three lit cells (189.7 mA of light) and one half covered (94.8 mA): 111.86 mA short-circuited.
        expected=_row_short_ma,
        measured=lambda: 1e3 * _figures("lamp", covers=(0.0, 0.0, 0.0, 0.5)).row_short_a,
        # Two solutions of the same equation: halving against Lambert's W.
        tolerance=1e-9,
        sources=(_SERIES_STRING, _CELL, _CELL_ONE, _SERIES, _SHUNT),
        setting=_setting("lamp", covered="4", cover=0.5),
    ),
    Case(
        key="motor_point",
        unit="rpm",
        # The row at 2.156 V gives 294.5 mA; the motor turns at 2334.4 rpm.
        expected=_motor_rpm,
        measured=lambda: _figures("sun").point.speed_rpm,
        tolerance=1e-9,
        sources=(_MOTOR, _BACK_EMF, _TORQUE, _CELL_ONE, _SERIES_STRING),
        derived=True,
        setting=_setting("sun"),
    ),
    Case(
        key="start",
        unit="cm",
        # 50 mA through the standing 4 Ω: 0.2 V, 50.6 mA of light a cell, 144.5 W/m², the lamp at 58.1 cm.
        expected=_start_cm,
        measured=lambda: 100 * _figures("lamp", _START_SET_M).start_distance_m,
        tolerance=1e-12,
        sources=(_MOTOR, _TORQUE, _CELL_ONE, _LINEAR, _INVERSE_SQUARE, _SOLID_ANGLE),
        derived=True,
        setting=_setting("lamp", _START_SET_M),
    ),
)
