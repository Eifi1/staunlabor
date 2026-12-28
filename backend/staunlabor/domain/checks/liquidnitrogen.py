"""One litre becomes seven hundred, checked: the gas of a litre against Wikipedia's ratio; the vapour film round a petal against what was
measured on an upright wall in liquid nitrogen; the heat that water gives off down to 100 K against IAPWS's enthalpies; and, derived, the
petal's freezing step by step, what a flower boils away by hand, and the oxygen of a room thinned in a thousand small portions.

The sources were read on 2026-12-28. Suryanarayana and Merte's table was read in NASA's scan, whose recognised text has slips; the three
values used stand alike in seven of its first runs or close by.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import liquid_nitrogen as engine

_NITROGEN = Source(
    cite="English Wikipedia, “Liquid nitrogen”",
    url="https://en.wikipedia.org/wiki/Liquid_nitrogen",
    quote="the liquid-to-gas expansion ratio of nitrogen is 1:694 at 20 °C … heat of vaporization of 200 kJ⋅kg−1",
)
_FLUID = Source(
    cite="NIST Chemistry WebBook, “Isobaric Properties for Nitrogen”, 1 atm",
    url="https://webbook.nist.gov/cgi/fluid.cgi?ID=C7727379&Action=Page",
    quote="77.355 K: liquid 806.08 kg/m3, −122.02 kJ/kg; vapor 4.6121 kg/m3, 77.158 kJ/kg … 293.15 K: 1.1648 kg/m3",
)
_WALL = Source(
    cite="N. V. Suryanarayana and H. Merte, “Film Boiling on Vertical Surfaces in Turbulent Regime”, University of Michigan, Technical Report "
    "No. 6 (NASA-CR-110997, 1970), data table, run 2001: liquid nitrogen, T_w − T_sat in °R, q/A in Btu/hr ft², h in Btu/hr ft² °R",
    url="https://ntrs.nasa.gov/citations/19710000590",
    quote="2001 … 314.9 7378.5 23.43 … 314.9 6624.8 21.04 … 314.9 6880.7 21.85",
)
_FILM = Source(
    cite="English Wikipedia, “Leidenfrost effect”, §Heat transfer correlations",
    url="https://en.wikipedia.org/wiki/Leidenfrost_effect#Heat_transfer_correlations",
    quote="For stable film boiling on a horizontal surface, Berenson has modified Bromley's equation to yield, h = 0.425[k_vf³ρ_vf g(ρ_L−ρ_v)"
    "(h_fg+0.4c_pv(T_s−T_sat))/(μ_vf(T_s−T_sat)√(σ/g(ρ_L−ρ_v)))]^(1/4)",
)
_ICE = Source(
    cite="IAPWS R10-06(2009), “Revised Release on the Equation of State 2006 for H2O Ice Ih”, table 6",
    url="https://iapws.org/documents/release/Ice-2009",
    quote="T = 100 K, p = 100 MPa: (∂g/∂p)T 0.106 193 389 260 × 10−2 m3 kg–1; h –0.483 491 635 676 × 106 J kg–1; "
    "cp 0.866 333 195 517 × 103 J kg–1 K–1; α 0.258 495 528 207 × 10−4 K–1",
)
_WATER = Source(
    cite="English Wikipedia, “Properties of water”",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="Water has a very high specific heat capacity of 4184 J/(kg·K) at 20 °C … The specific enthalpy of fusion (more commonly known as "
    "latent heat) of water is 333.55 kJ/kg at 0 °C",
)
_AIR = Source(
    cite="English Wikipedia, “Atmosphere of Earth”",
    url="https://en.wikipedia.org/wiki/Atmosphere_of_Earth",
    quote="dry air contains 78.08% nitrogen, 20.95% oxygen, 0.93% argon, 0.04% carbon dioxide",
)

#: A Btu/(hr·ft²·°R) in W/(m²·K).
_BTU = 5.678263
#: Ice at 100 K under one atmosphere, J/kg: IAPWS's enthalpy at 100 MPa less v·(1 − α·T)·Δp.
_ICE_100_K = -483_491.6 - 1.0619339e-3 * (1 - 2.58496e-5 * 100) * (100e6 - 101_325)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's flower and litre, and what the case changes."""
    out: dict[str, float | str] = {
        "litres": 1.0,
        "flowers": 1,
        "petal_mm": 0.3,
        "stem_mm": 5.0,
        "room_m3": 30.0,
        "seconds": 0.0,
    }
    out.update(values)
    return out


def _figures(**values: float) -> engine.NitrogenFigures:
    s = engine.Setup(**values)  # type: ignore[arg-type]
    return engine.figures(s, engine.course(s))


def _film_w_m2k() -> float:
    """What the film lets through where the petal is 314.9 °R (174.9 K) warmer than the nitrogen, read off the petal's own cooling."""
    run = engine.course(engine.Setup())
    warmer = 314.9 / 1.8
    k = next(i for i, c in enumerate(run.temperature_c) if c + 273.15 - 77.355 < warmer)
    middle = (run.temperature_c[k - 1] + run.temperature_c[k]) / 2 + 273.15 - 77.355
    flow = (run.heat_j_kg[k] - run.heat_j_kg[k - 1]) / (run.petals_s[k] - run.petals_s[k - 1])
    # 0.15 mm of water stand behind each face of the page's petal.
    return flow * 1000 * 0.15e-3 / middle


def _heat_to_100_k() -> float:
    """The heat, kJ/kg, that water of 20 °C gives off down to 100 K, straight between the course's steps."""
    run = engine.course(engine.Setup())
    k = next(i for i, c in enumerate(run.temperature_c) if c < -173.15)
    share = (run.temperature_c[k - 1] + 173.15) / (run.temperature_c[k - 1] - run.temperature_c[k])
    return (run.heat_j_kg[k - 1] + share * (run.heat_j_kg[k] - run.heat_j_kg[k - 1])) / 1000


def _petal_by_steps() -> float:
    """When the page's petal, 0.3 mm thick, is ice right through: a fifth of a millisecond at a time, the vapour from rows 50 K apart."""
    rows = {
        100: (3.4831, 1071.8, 6.9588e-6, 0.0093820),
        150: (2.2893, 1048.6, 1.0080e-5, 0.014005),
        200: (1.7107, 1043.5, 1.2911e-5, 0.01828),
    }
    wave = math.sqrt(0.0088796 / (9.81 * 801.5))

    def flow(kelvin: float) -> float:
        warmer = kelvin - 77.355
        film = 77.355 + warmer / 2
        low = 150 if film > 150 else 100
        f = (film - low) / 50
        density, capacity, viscosity, conductivity = (
            a + f * (b - a) for a, b in zip(rows[low], rows[low + 50], strict=True)
        )
        heat = 199_180 + 0.4 * capacity * warmer
        inside = conductivity**3 * density * 9.81 * (806.08 - density) * heat / (viscosity * warmer * wave)
        return 0.425 * inside**0.25 * warmer

    dt, seconds, kelvin, given = 2e-4, 0.0, 293.15, 0.0
    while given < 4184 * 20 + 333_550:
        kelvin = max(273.15, 293.15 - given / 4184)
        given += flow(kelvin) * dt / (1000 * 0.15e-3)
        seconds += dt
    return seconds


def _flower_ml() -> float:
    """8 g of petals and 10 cm of a stem 5 mm thick, as water: to 0 °C, to ice of 100 K, and on to 77.4 K at 0.79 kJ/(kg·K); 200 kJ a
    kilogram of nitrogen, 0.806 kg a litre."""
    grams = 8 + math.pi / 4 * 0.5**2 * 10
    heat = 4.184 * 20 - _ICE_100_K / 1000 + 0.79 * 22.6
    return grams * heat / 200 / 0.80608


def _thinned() -> float:
    """694 L blown into 10 m³ in a thousand portions, each driving out as much of the mixture."""
    oxygen = 20.95
    for _ in range(1000):
        oxygen *= 1 - 0.000694 / 10
    return oxygen


CASES: tuple[Case, ...] = (
    Case(
        key="ratio",
        unit="L",
        expected=lambda: 694.0,
        # 806.08/1.1648 = 692.0.
        measured=lambda: _figures().room_gas_l,
        # The two densities are NIST's; Wikipedia's ratio comes from others, 0.3 % away.
        tolerance=0.005,
        sources=(_NITROGEN, _FLUID),
        setting=_setting(),
    ),
    Case(
        key="film",
        unit="W/(m²·K)",
        # The mean of the three heights, 22.11 Btu/(hr·ft²·°R) = 125.5 W/(m²·K).
        expected=lambda: (23.43 + 21.04 + 21.85) / 3 * _BTU,
        measured=_film_w_m2k,
        # The three heights lie up to 6 % from their mean, and the formula is for a level sheet, the measurement on an upright one.
        tolerance=0.1,
        sources=(_WALL, _FILM),
        setting=_setting(seconds=2.9),
    ),
    Case(
        key="ice",
        unit="kJ/kg",
        # 4.184 · 20 + 589.4 = 673.1 kJ/kg.
        expected=lambda: 4.184 * 20 - _ICE_100_K / 1000,
        measured=_heat_to_100_k,
        # Ice's heat capacity as a straight line between two values.
        tolerance=0.005,
        sources=(_ICE, _WATER),
        derived=True,
        setting=_setting(seconds=6.8),
    ),
    Case(
        key="petal",
        unit="s",
        expected=_petal_by_steps,
        measured=lambda: _figures().petals_through_s,
        # The vapour's rows 50 K apart instead of 25, and short straight steps.
        tolerance=0.01,
        sources=(_FILM, _FLUID, _WATER),
        derived=True,
        setting=_setting(seconds=2.5),
    ),
    Case(
        key="flower",
        unit="mL",
        expected=_flower_ml,
        measured=lambda: _figures(seconds=90.0).boiled_ml,
        # Wikipedia's 200 kJ/kg is rounded; NIST's enthalpies give 199.2.
        tolerance=0.01,
        sources=(_NITROGEN, _WATER, _ICE, _FLUID),
        derived=True,
        setting=_setting(seconds=90.0),
    ),
    Case(
        key="oxygen",
        unit="%",
        expected=_thinned,
        measured=lambda: _figures(room_m3=10.0).oxygen_pct,
        # As at "ratio": 694 L against 692.
        tolerance=1e-3,
        sources=(_NITROGEN, _AIR),
        derived=True,
        setting=_setting(room_m3=10.0),
    ),
)
