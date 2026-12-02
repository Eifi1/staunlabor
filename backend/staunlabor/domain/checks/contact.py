"""Cold or warm?, checked: the fingertip's temperature on the aluminium against
the contact temperature of two half-spaces, aluminium's and the plastic's
effusivity against the tables, the ice melted in a minute against the heat a
half-space gives up through a surface held at 0 °C, the plastic's time against
the aluminium's, and how deep the aluminium's heat comes from.

The functions the page calls through its port (``simulate/contact.ts``):
``finger_c``, ``effusivity``, ``melted_m``, ``melt_time_s`` and ``depth_m``.
The expected values are worked out here from the sources' formulas and their
rows of ``k``, ``ρ`` and ``c``, never from the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import contact as engine

_CONTACT = Source(
    cite="Wikipedia, “Thermal effusivity”, §Temperature at a contact surface",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity#Temperature_at_a_contact_surface",
    quote="If two semi-infinite bodies initially at temperatures T1 and T2 are brought in perfect thermal contact, "
    "the temperature at the contact surface Tm will be a weighted mean based on their relative effusivities. … "
    "Tm = T1 + (T2 − T1) e2/(e2 + e1) = (e1T1 + e2T2)/(e1 + e2). This expression is valid for all times for "
    "semi-infinite bodies in perfect thermal contact.",
)
_CONTACT_KRC = Source(
    cite="PyChemEngg documentation, heattransfer.transient.SemiInfinite, calc_contacttemperature (after Çengel "
    "and Ghajar, Heat and Mass Transfer, 6th ed.)",
    url="https://profhsgill.github.io/pychemengg/build/html/_autosummary/pychemengg.heattransfer.transient.SemiInfinite.html",
    quote="Contact temperature is computed using the following formula: T_s = ( √((k ρ c_p)_A) T_{A,i} + "
    "√((k ρ c_p)_B) T_{B,i} ) / ( √((k ρ c_p))_A + √((k ρ c_p)_B) )",
)
_DEFINITION = Source(
    cite="Wikipedia, “Thermal effusivity”, introduction",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity",
    quote="It is an intensive quantity defined as the square root of the product of the material's thermal "
    "conductivity (λ) and its volumetric heat capacity (ρc_p) … e = λ/√α = √(λρc_p).",
)
_TABLE = Source(
    cite="Wikipedia, “Thermal effusivity”, §Thermal effusivity of selected materials and substances",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity#Thermal_effusivity_of_selected_materials_and_substances",
    quote="List of thermal effusivities. Material | Thermal effusivity kJ/(m² K √s) … PVC - polyvinyl chloride | "
    "0.6 … Skin | 1.0 … Aluminum | 23.7",
)
_THERMTEST_ALUMINIUM = Source(
    cite="Thermtest, “Materials Thermal Properties Database”, row “aluminum”",
    url="https://thermtest.com/thermal-resources/materials-database",
    quote="Material | Thermal Conductivity (W/m*K) | Thermal Diffusivity (mm²/s) | Specific Heat Capacity "
    "(J/kg*K) | Volumetric Specific Heat (MJ/m³K) | Thermal Effusivity (Ws^0.5/(m²K)) | Material Density "
    "(kg/m³) … aluminum | 225.94 | 91 | 921 | 2.485 | 23688 | 2698",
)
_THERMTEST_PVC = Source(
    cite="Thermtest, “Materials Thermal Properties Database”, row “polyvinyl chloride rigid”",
    url="https://thermtest.com/thermal-resources/materials-database",
    quote="Material | Thermal Conductivity (W/m*K) | Thermal Diffusivity (mm²/s) | Specific Heat Capacity "
    "(J/kg*K) | Volumetric Specific Heat (MJ/m³K) | Thermal Effusivity (Ws^0.5/(m²K)) | Material Density "
    "(kg/m³) … polyvinyl chloride rigid | 0.251 | 0.18 | 1004 | 1.406 | 594 | 1400",
)
_THERMTEST_ICE = Source(
    cite="Thermtest, “Materials Thermal Properties Database”, row “water (H2O) (solid - ice)”",
    url="https://thermtest.com/thermal-resources/materials-database",
    quote="water (H2O) (solid - ice) | 2.092 | 0.54 | 4217 | 3.867 | 2844 | 917",
)
_FLUX = Source(
    cite="PyChemEngg documentation, heattransfer.transient.SemiInfinite, "
    "calc_heatflux_forconstantsurfacetemperature (after Çengel and Ghajar, Heat and Mass Transfer, 6th ed.)",
    url="https://profhsgill.github.io/pychemengg/build/html/_autosummary/pychemengg.heattransfer.transient.SemiInfinite.html",
    quote="Boundary condition: Surface temperature is specified as T_s = constant q_s(t) = k(T_s - T_i)/√(π α t)",
)
_AVERAGE = Source(
    cite="M. M. Yovanovich, “Transient Conduction in Halfspace: Dirichlet Problem”, University of Waterloo, "
    "ME 353 (Maple worksheet hsdirichlet)",
    url="https://www.mhtlab.uwaterloo.ca/courses_old/me353/maple/trancond/hsdirichlet1.html",
    quote="T:= Ti + (T0-Ti)*erfc(x/(2*sqrt(alpha*t))); … Average surface heat flux. … Alternative relation. "
    "q0ave:= 2/sqrt(Pi)*k*(T0-Ti)/sqrt(alpha*t1);",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”, introduction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)
_FINGER = Source(
    cite="C. J. M. Lasance, “Thermal Effusivity”, Electronics Cooling, November 2007",
    url="https://www.electronics-cooling.com/2007/11/thermal-effusivity/",
    quote="Effusivity (sometimes called the heat penetration coefficient) is the rate at which a material can absorb "
    "heat. It is the property that determines the contact temperature of two bodies that touch each other. For "
    "example, it explains the well-known but often misinterpreted effect that a metal feels cold to the touch and "
    "wool warm, even when both are at room temperature. Our finger is a very poor temperature sensor (that is, of "
    "the temperature of the body it touches, not of the contact temperature), but a sensitive heat flux sensor.",
)
_DEPTH = Source(
    cite="C. J. M. Lasance, “Thermal Effusivity”, Electronics Cooling, November 2007 (the page's product sign in "
    "2√(a·t) is a broken character; written here as ·)",
    url="https://www.electronics-cooling.com/2007/11/thermal-effusivity/",
    quote="While the thermal diffusivity a is only related to time-dependent heat transfer, the contact temperature "
    "is time-invariant as long as the two materials may be considered infinite. When is such the case? This is "
    "‘controlled’ by the thermal penetration depth δ, roughly equal to 2√(a·t), with t the time. It is essentially "
    "the distance from the surface at which the temperature begins to rise at some time t after excitation at the "
    "surface.",
)

#: Thermtest's aluminium and rigid PVC, Lasance's skin (k, ρ, c), typed in from
#: the sources rather than read from the engine.
_AL_KRC = (225.94, 2698.0, 921.0)
_PVC_KRC = (0.251, 1400.0, 1004.0)
_SKIN_KRC = (0.40, 1000.0, 2500.0)
#: Wikipedia's aluminium, 23.7 kJ/(m²·K·√s); Thermtest's rigid PVC, 594 W·√s/(m²·K);
#: Thermtest's aluminium diffusivity, 91 mm²/s.
_AL_TABLE = 23.7e3
_PVC_TABLE = 594.0
_AL_ALPHA = 91e-6
#: Ice: Thermtest's density, Wikipedia's heat of fusion.
_ICE_DENSITY = 917.0
_FUSION_J_KG = 333.55e3

_ROOM_C = 21.0
_HAND_C = 33.0
_MINUTE_S = 60.0
#: A layer both plates melt within the page's ten minutes: a millimetre.
_LAYER_M = 1e-3


def _e(krc: tuple[float, float, float]) -> float:
    k, rho, c = krc
    return math.sqrt(k * rho * c)


def _contact_hand() -> float:
    """Tm = (e₁T₁ + e₂T₂)/(e₁ + e₂), the skin at 33 °C on aluminium at 21 °C."""
    skin, block = _e(_SKIN_KRC), _e(_AL_KRC)
    return (skin * _HAND_C + block * _ROOM_C) / (skin + block)


def _melted_hand() -> float:
    """The average flux over the first minute, times the minute, over the heat a
    cubic metre of ice takes: q̄ = (2/√π)·k·ΔT/√(α·t), with α = k/(ρc)."""
    k, rho, c = _AL_KRC
    alpha = k / (rho * c)
    average = 2 / math.sqrt(math.pi) * k * (_ROOM_C - 0.0) / math.sqrt(alpha * _MINUTE_S)
    return average * _MINUTE_S / (_ICE_DENSITY * _FUSION_J_KG)


def _ratio_hand() -> float:
    """The heat by time t grows as e·√t: the same heat takes (e_Al/e_PVC)² as long."""
    return (_e(_AL_KRC) / _e(_PVC_KRC)) ** 2


def _depth_hand() -> float:
    """δ ≈ 2√(a·t), with Thermtest's 91 mm²/s, after a minute."""
    return 2 * math.sqrt(_AL_ALPHA * _MINUTE_S)


def _ratio_measured() -> float:
    table = engine.Table()
    return engine.melt_time_s(engine.PLASTIC, table, _LAYER_M) / engine.melt_time_s(engine.ALUMINIUM, table, _LAYER_M)


CASES: tuple[Case, ...] = (
    Case(
        key="contact",
        unit="°C",
        expected=_contact_hand,
        measured=lambda: engine.finger_c(engine.ALUMINIUM, engine.Table(room_c=_ROOM_C, hand_c=_HAND_C)),
        tolerance=1e-12,
        sources=(_CONTACT, _CONTACT_KRC, _FINGER, _THERMTEST_ALUMINIUM, _TABLE),
        setting={"material": "aluminium", "hand_c": _HAND_C, "room_c": _ROOM_C},
    ),
    Case(
        key="aluminium",
        unit="W·s½/(m²·K)",
        expected=lambda: _AL_TABLE,
        measured=lambda: engine.effusivity(engine.ALUMINIUM),
        # Wikipedia gives three digits, 23.7: half a unit in the last is 0.2 %.
        tolerance=2e-3,
        sources=(_DEFINITION, _TABLE, _THERMTEST_ALUMINIUM),
        setting={"material": "aluminium"},
    ),
    Case(
        key="plastic",
        unit="W·s½/(m²·K)",
        expected=lambda: _PVC_TABLE,
        measured=lambda: engine.effusivity(engine.PLASTIC),
        # The database gives whole units: half of one in 594.
        tolerance=1e-3,
        sources=(_DEFINITION, _THERMTEST_PVC, _TABLE),
        setting={"material": "plastic"},
    ),
    Case(
        key="melted",
        unit="m",
        expected=_melted_hand,
        measured=lambda: engine.melted_m(engine.ALUMINIUM, engine.Table(room_c=_ROOM_C), _MINUTE_S),
        tolerance=1e-12,
        sources=(_AVERAGE, _FLUX, _FUSION, _THERMTEST_ICE, _THERMTEST_ALUMINIUM),
        derived=True,
        setting={"left": "aluminium", "right": "plastic", "time_s": _MINUTE_S, "room_c": _ROOM_C},
    ),
    Case(
        key="ratio",
        unit="",
        expected=_ratio_hand,
        measured=_ratio_measured,
        # Two squares of square roots, divided: a few last bits.
        tolerance=1e-12,
        sources=(_FLUX, _AVERAGE, _THERMTEST_ALUMINIUM, _THERMTEST_PVC),
        derived=True,
        setting={"left": "aluminium", "right": "plastic"},
    ),
    Case(
        key="depth",
        unit="m",
        expected=_depth_hand,
        measured=lambda: engine.depth_m(engine.ALUMINIUM, _MINUTE_S),
        # Thermtest gives the diffusivity to two digits, 91: half a unit is
        # 0.55 % of it and 0.27 % of its square root.
        tolerance=3e-3,
        sources=(_DEPTH, _THERMTEST_ALUMINIUM),
        setting={"left": "aluminium", "time_s": _MINUTE_S},
    ),
)
