"""Why salt melts ice, checked: the coldest the glass gets, against Ullmann's
Encyclopedia; brine of 20 % against Clarke and Glew's evaluation, where the page's
curve is the CRC Handbook's; the textbook's straight line in thin brine, a tenth off;
the ice a gram of salt melts at −21.1 °C, against a chart for winter services; the heat
all the ice takes at −21.1 °C, against the cold stores' review; and how much ice melts
in the closed glass, by hand from the balance of heat (derived).

The task's references were written from memory: the eutectic's −21.1 °C and 23.3 % and
the 1.86 K·kg/mol hold. The review's 233 kJ/kg is what it quotes from I. Martínez's
course pages; the same table has 222 kJ/kg for 22.4 %, from another source. Of the
Illinois physicists' "roughly 1/6 of the ice" for −18 °C the page finds an eighth: a
quote beside the hand calculation, not its expected value.

There is no time loop: the page draws the browser port (``simulate/saltice.ts``), held
to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import freezing_point as engine

_ULLMANN = Source(
    cite="Ullmann's Encyclopedia of Industrial Chemistry, 5th ed., vol. A24 (1991), p. 319, as English Wikipedia, "
    "“Sodium chloride”, §Road salt, gives it",
    url="https://en.wikipedia.org/wiki/Sodium_chloride",
    quote="In the technical terms of physical chemistry, the minimum freezing point of a water-salt mixture is "
    "−21.12 °C (−6.02 °F) for 23.31 wt% of salt.",
)
_CLARKE_GLEW = Source(
    cite="E. C. W. Clarke and D. N. Glew, J. Phys. Chem. Ref. Data 14, 489 (1985), table 16 B",
    url="https://doi.org/10.1063/1.555730",
    quote="FREEZING POINT OF SODIUM CHLORIDE SOLUTION. WEIGHT %, F.P. DEG C: 19.000000, -15.3529; 20.000000, -16.611; "
    "21.000000, -17.9448",
)
_BLAGDEN = Source(
    cite="Wikipedia, “Freezing-point depression”, §For dilute solution",
    url="https://en.wikipedia.org/wiki/Freezing-point_depression",
    quote="If the solution is treated as an ideal solution, the extent of freezing-point depression depends only on the "
    "solute concentration that can be estimated by a simple linear relationship with the cryoscopic constant "
    "(“Blagden's Law”). … i is the van 't Hoff factor (number of ion particles per formula unit of solute, e.g. i = 2 "
    "for NaCl, 3 for BaCl2). … Water, 0, 1.86",
)
_CHART = Source(
    cite="University of Wisconsin–Green Bay, Facilities Planning and Management, Materials, figure 4: Speed of melting chart",
    url="https://www.uwgb.edu/UWGBCMS/media/facilities-planning-management/Materials.pdf",
    quote="Pavement Temperature ºF, One Pound of Salt (NaCl) Melts, Melt Times: 30, 46.3 lbs of ice, 5 min. … 15, 6.3 lbs "
    "of ice, 1 hour … -6, 3.2 lbs of ice",
)
_ORO = Source(
    cite="E. Oró, A. de Gracia, A. Castell, M. M. Farid and L. F. Cabeza, Applied Energy 99, 513 (2012), table 1",
    url="https://doi.org/10.1016/j.apenergy.2012.03.058",
    quote="Composition, Type, Melting temperature (°C), Heat of fusion (kJ/kg): … NaCl (22.4 wt.%) + H2O, Eutectic "
    "water–salt solution, −21.2, 222 … 23.3 wt.% NaCl, Eutectic water–salt solution, −21.2, 233 (5.0) (kJ/mol)",
)
_ILLINOIS = Source(
    cite="Mike W., Ask the Van, Department of Physics, University of Illinois Urbana-Champaign, listing 1580, follow-up 7",
    url="https://van.physics.illinois.edu/ask/listing/1580",
    quote="Melting soaks up heat (“latent heat”) because the liquid has more energy than the solid. That cools the ice "
    "and the salty water to less than 0°C. So yes, it does lower the actual temperature. To get down to around 0° F "
    "(~ -18°C) you have to put in enough salt to melt roughly 1/6 of the ice.",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)
_HEATS = Source(
    cite="E. C. W. Clarke and D. N. Glew, J. Phys. Chem. Ref. Data 14, 489 (1985), tables 25 B and 26 B",
    url="https://doi.org/10.1063/1.555730",
    quote="INTEGRAL HEAT OF SOLUTION OF SODIUM CHLORIDE, HSOLN (J/MOL), 0.000 DEG C: 23.000, 2515.8 … SPECIFIC HEAT OF "
    "SODIUM CHLORIDE SOLUTION, (J/KG.K), 0.000 DEG C: 23.000, 3265.6",
)

#: The sources' numbers, written out again by hand.
_SALT, _WATER = 23.3, 76.7


def _shown(ice_c: float, salt_g: float, heat_kj: float) -> engine.SaltIceFigures:
    return engine.figures(engine.Mix(ice_c, salt_g, heat_kj))


def _setting(ice_c: float, salt_g: float, heat_kj: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ice's temperature, the salt and the heat let in."""
    return {"ice_c": ice_c, "salt_g": salt_g, "heat_kj": heat_kj}


def _melted_by_hand() -> float:
    """The balance at −21.1 °C, 5 g of salt: what a gram of melted ice takes with its
    share of salt, less what that gram of brine gives by cooling, against the ice's and
    the salt's own cooling."""
    share = _SALT / _WATER
    # Table 25 B between 23 and 24 %, at 23.3 %: 2515.8 − 0.3·(2515.8 − 2379.6).
    dissolving = share * 2474.9 / 58.44
    brine = (1 + share) * (3.2656 - 0.3 * 0.0415)
    solid = 2.05 + share * 0.853
    return (100 * 2.05 + 5 * 0.853) * 21.1 / (333.55 + dissolving - (brine - solid) * 21.1)


def _heat_per_gram() -> float:
    f = _shown(engine.EUTECTIC_C, 31.0, 45.0)
    return 1000 * f.heat_end_kj / (f.melted_g + f.dissolved_g)


CASES: tuple[Case, ...] = (
    Case(
        key="coldest",
        unit="°C",
        expected=lambda: -21.12,
        measured=lambda: _shown(0.0, 30.0, 0.0).celsius,
        # The two tables' roundings: 0.02 K of 21.
        tolerance=0.002,
        sources=(_ULLMANN,),
        setting=_setting(0.0, 30.0, 0.0),
    ),
    Case(
        key="twenty",
        unit="°C",
        # 25 g of salt and 100 g of ice, all melted: 20 %.
        expected=lambda: -16.611,
        measured=lambda: _shown(0.0, 25.0, 45.0).celsius,
        # The CRC Handbook's −16.46 °C is 0.9 % off.
        tolerance=0.015,
        sources=(_CLARKE_GLEW,),
        setting=_setting(0.0, 25.0, 45.0),
    ),
    Case(
        key="line",
        unit="°C",
        # 1 g in 100 g of water: b = 0.1711 mol/kg, ΔT = 2·1.86·0.1711 = 0.637 K.
        expected=lambda: -2 * 1.86 * (1.0 / 58.44) / 0.1,
        measured=lambda: _shown(0.0, 1.0, 45.0).celsius,
        # The straight line is 9 % too much here and up to 10 % elsewhere.
        tolerance=0.11,
        sources=(_BLAGDEN,),
        setting=_setting(0.0, 1.0, 45.0),
    ),
    Case(
        key="gram",
        unit="g",
        expected=lambda: 3.2,
        measured=lambda: _shown(0.0, 30.0, 0.0).melted_per_salt or 0.0,
        # The chart's 3.2 for −6 °F and the curve's 3.29 for −21.1 °C.
        tolerance=0.04,
        sources=(_CHART,),
        setting=_setting(0.0, 30.0, 0.0),
    ),
    Case(
        key="store",
        unit="J/g",
        expected=lambda: 233.0,
        measured=_heat_per_gram,
        # 0.6 % off; the review's other value, 222, is 5 % lower.
        tolerance=0.02,
        sources=(_ORO,),
        setting=_setting(engine.EUTECTIC_C, 31.0, 45.0),
    ),
    Case(
        key="closed",
        unit="g",
        expected=_melted_by_hand,
        measured=lambda: _shown(0.0, 5.0, 0.0).melted_g,
        # The hand reads the brine's tables at 23 %, the engine on its lines between 22 and 24.
        tolerance=5e-4,
        sources=(_FUSION, _HEATS, _ILLINOIS),
        derived=True,
        setting=_setting(0.0, 5.0, 0.0),
    ),
)
