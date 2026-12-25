"""The ion engine, checked: a xenon ion's speed at 1100 V, against the specific impulse Goebel and Katz write for any
propellant; the push of NASA's NSTAR at 2325 W, against their throttle table; the push of another engine, the 25-cm XIPS at
1.2 kV and 3 A, to which nothing here was fitted; Dawn's first 270 days under thrust, against the 1.81 km/s it gained; the
chemical engine's end speed, by the rocket equation; and the day on which the ion ship is as fast (derived).

NSTAR's push is a check of the beam's formula, not of the fitted ``ε``: that is what makes the current 1.76 A. Its specific
impulse is what ``η`` was fitted to and is therefore no case.

There is no time loop: the page draws the browser port (``simulate/iondrive.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ion_thruster as engine

_BOOK = "D. M. Goebel, I. Katz, “Fundamentals of Electric Propulsion: Ion and Hall Thrusters”, JPL (2008)"
_URL_BOOK = "https://descanso.jpl.nasa.gov/SciTechBook/series1/Goebel__cmprsd_opt.pdf"
_URL_FLIGHT = "https://descanso.jpl.nasa.gov/SciTechBook/series1/Goebel_09_Chap9_Flight.pdf"
_URL_DAWN = "https://en.wikipedia.org/wiki/Dawn_(spacecraft)"

_ION = Source(
    cite=f"{_BOOK}, §2.3, eq. (2.3-6)",
    url=_URL_BOOK,
    quote="By conservation of energy, the ion exhaust velocity is given by v_i = √(2qV_b/M), where V_b is the net voltage "
    "through which the ion was accelerated, q is the charge, and M is the ion mass.",
)
_IMPULSE = Source(
    cite=f"{_BOOK}, §2.4, eq. (2.4-9)",
    url=_URL_BOOK,
    quote="the Isp for an arbitrary propellant is Isp = 1.417 × 10³ γ η_m √(V_b/M_a), where V_b is the beam voltage in "
    "volts and M_a is the ion mass in atomic mass units [1 AMU = 1.6605 × 10⁻²⁷ kg]. For xenon, the atomic mass "
    "M_a = 131.29",
)
_THRUST = Source(
    cite=f"{_BOOK}, §2.3, eq. (2.3-17)",
    url=_URL_BOOK,
    quote="The total thrust for xenon can be simply written as T = 1.65 γ I_b √V_b [mN]. For example, assuming an ion "
    "thruster with a 10-deg half-angle beam divergence and a 10% doubles-to-singles ratio results in γ = 0.958. For a "
    "thruster producing 2 A of xenon ions at 1500 V, the thrust produced is 122.4 mN.",
)
_TABLE = Source(
    cite=f"{_BOOK}, ch. 9, Table 9-2, “NSTAR throttle table”, level 15",
    url=_URL_FLIGHT,
    quote="NSTAR Throttle Level 15; PPU Input Power 2567 W; Engine Input Power 2325 W; Calculated Thrust 92.7 mN; "
    "Specific Impulse 3127 s; Total Efficiency 61.8 %",
)
_BEAM = Source(
    cite=f"{_BOOK}, §8.5, p. 421",
    url=_URL_BOOK,
    quote="the total radiated power in the NSTAR thruster plume at the full power point (I_beam 1.76 A, V_beam = 1100 V) is",
)
_XIPS = Source(
    cite=f"{_BOOK}, ch. 9, §9.2",
    url=_URL_FLIGHT,
    quote="This mode utilizes about 4.5 kW of bus power to generate a 1.2-kV, 3-A ion beam, which produces 165-mN thrust "
    "at a specific impulse of about 3500 seconds.",
)
_LEG = Source(
    cite="Wikipedia, “Dawn (spacecraft)”, §Transit to Vesta",
    url=_URL_DAWN,
    quote="During this first interplanetary cruise phase, Dawn spent 270 days, or 85% of this phase, using its thrusters. "
    "It expended less than 72 kilograms of xenon propellant for a total change in velocity of 1.81 km/s.",
)
_LAUNCH = Source(
    cite="C. E. Garner, M. D. Rayman, “In-Flight Operation of the Dawn Ion Propulsion System Through Completion of the "
    "Final Orbit Around Dwarf Planet Ceres” (2018), abstract",
    url="https://ntrs.nasa.gov/citations/20210008613",
    quote="a Delta-II 7925H- 9.5 (Delta-II Heavy) rocket that placed the 1218-kg spacecraft onto an Earth-escape trajectory",
)
_ROCKET = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation",
    quote="Δv = v_e ln(m₀/m_f) = I_sp g₀ ln(m₀/m_f)",
)
_R4D = Source(
    cite="Wikipedia, “R-4D”, infobox",
    url="https://en.wikipedia.org/wiki/R-4D",
    quote="Thrust, vacuum 110 lbf (490 N) … Specific impulse, vacuum 312 s (3.06 km/s)",
)

#: The page's start: NSTAR at its highest level on Dawn, and Dawn's masses, written out again by hand.
_PAGE = engine.Craft()
_FULL = 1218.0
_EMPTY = 1218.0 - 425.0
_G0 = 9.80665
_DAY = 86_400.0
#: XIPS's beam, and the power that gives the model 3 A at 1200 V.
_XIPS_V = 1200.0
_XIPS_A = 3.0
_XIPS_W = _XIPS_A * (_XIPS_V + 221.0)
_XIPS_CRAFT = engine.Craft(voltage_v=_XIPS_V, power_w=_XIPS_W)


def _level_by_hand() -> float:
    """The day the ion ship has the chemical one's speed. That speed divided by the ion engine's exhaust speed says which
    share of the ship must have been burnt; at so many kilograms a day that is a time."""
    ion = math.sqrt(2 * 1.602176634e-19 * 1100 / (131.29 * 1.66053906660e-27))
    amperes = 2325 / (1100 + 221)
    # Kilograms a day: the beam's ions, and the fifth of the xenon that leaves without having been one.
    kg_a_day = amperes / 1.602176634e-19 * 131.29 * 1.66053906660e-27 / 0.796 * _DAY
    wanted = 312 * _G0 * math.log(_FULL / _EMPTY)
    return _FULL * (1 - math.exp(-wanted / (0.958 * 0.796 * ion))) / kg_a_day


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Dawn at full power, at the start of the race, and what the case changes."""
    out: dict[str, float | str] = {
        "voltage_v": 1100.0,
        "power_w": 2325.0,
        "ship_kg": _EMPTY,
        "xenon_kg": 425.0,
        "days": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="ion",
        unit="km/s",
        # 1417 · √(1100/131.29) · 9.807 = 40,224 m/s, with nothing lost.
        expected=lambda: 1417 * math.sqrt(1100 / 131.29) * 9.807 / 1000,
        measured=lambda: engine.figures(_PAGE).ion_m_s / 1000,
        # The book rounds its 1416.5 to 1417, 0.04 %.
        tolerance=1e-3,
        sources=(_ION, _IMPULSE),
        setting=_setting(),
    ),
    Case(
        key="nstar",
        unit="mN",
        expected=lambda: 92.7,
        measured=lambda: engine.figures(_PAGE).thrust_n * 1000,
        # The book's beam is its worked example's, not NSTAR's own: 92.25 mN, 0.5 % under the table.
        tolerance=0.01,
        sources=(_TABLE, _BEAM, _THRUST),
        setting=_setting(),
    ),
    Case(
        key="xips",
        unit="mN",
        expected=lambda: 165.0,
        measured=lambda: engine.figures(_XIPS_CRAFT).thrust_n * 1000,
        # Another engine: 164.2 mN, 0.5 % under.
        tolerance=0.01,
        sources=(_XIPS, _THRUST),
        setting=_setting(voltage_v=_XIPS_V, power_w=_XIPS_W),
    ),
    Case(
        key="leg",
        unit="km/s",
        expected=lambda: 1.81,
        measured=lambda: engine.moment(_PAGE, engine.ion_engine(_PAGE), 270 * _DAY).speed_m_s / 1000,
        # 1.820 km/s, 0.5 % over; the source gives whole days and two decimals.
        tolerance=0.02,
        sources=(_LEG, _LAUNCH, _TABLE),
        setting=_setting(days=270.0),
    ),
    Case(
        key="chemical",
        unit="km/s",
        # 312 s · 9.80665 m/s² · ln(1218/793) = 1.313 km/s.
        expected=lambda: 312 * _G0 * math.log(_FULL / _EMPTY) / 1000,
        measured=lambda: engine.figures(_PAGE).chemical_end_m_s / 1000,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_ROCKET, _R4D, _LAUNCH),
        setting=_setting(days=1.0),
    ),
    Case(
        key="level",
        unit="d",
        # 1218 kg · (1 − e^(−1313/30,662)) = 51.0 kg of xenon at 0.260 kg a day: 196.4 days.
        expected=_level_by_hand,
        measured=lambda: engine.figures(_PAGE).level_s / _DAY,
        # The same laws in another order.
        tolerance=1e-9,
        sources=(_ROCKET, _ION, _TABLE, _R4D),
        derived=True,
        setting=_setting(days=196.4),
    ),
)
