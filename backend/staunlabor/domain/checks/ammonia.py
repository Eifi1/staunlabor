"""Bread from the air, checked: the ammonia at equilibrium at 200 atm and 500 °C,
against Fritz Haber's own table of 1920; at 450 °C at 100 and at 1000 atm, against
Larson and Dodge's and Larson's measurements; at one atmosphere, against the
standard tables of today (NIST-JANAF), and the heat set free against the same; and what a plant's catalyst makes in a third
of a second, against a book of 1928.

The task's references were written from memory. Larson and Dodge's papers of 1923 and
1924 are behind a paywall and were not read: their table is quoted from two textbooks
that reprint it. Neither has the 47 % the task gives for 300 atm and 400 °C. Gillespie
and Beattie's equation is read as Månsson and Andresen print it, and so are Nielsen's
constants for the speed.

The page draws the browser port (``simulate/ammonia.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import haber_equilibrium as engine

_HABER = Source(
    cite="F. Haber, “The synthesis of ammonia from its elements”, Nobel Lecture, June 2, 1920, p. 336 (table)",
    url="https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf",
    quote="t (°C) … Percentage of NH₃ at equilibrium at 1 atm, at 30 atm, at 100 atm, at 200 atm … 500 … 0.129, 3.62, "
    "10.4, 17.6",
)
_WORKING = Source(
    cite="F. Haber, “The synthesis of ammonia from its elements”, Nobel Lecture, June 2, 1920, p. 338",
    url="https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf",
    quote="Present-day industrial working pressures in the vicinity of 200 atmospheres, a working temperature of about "
    "500-600°C, circulation under constant high pressure, and the method of heat exchange from exhaust to inlet gas are "
    "all main features of laboratory work which have been retained.",
)
_LARSON = Source(
    cite="S. Glasstone, “Physical Chemistry” (2nd edition, 1948), p. 840, table 135: A. T. Larson and R. L. Dodge, "
    "1923–24",
    url="https://archive.org/details/in.ernet.dli.2015.509510",
    quote="Total Pressure in atm. 10, 50, 100, 300, 600, 1000 … Percentage of Ammonia at Equilibrium … 723° K.: 2.04, "
    "9.17, 16.36, 35.5, 53.6, 69.4",
)
_HILDITCH = Source(
    cite="T. P. Hilditch, “Catalytic Processes in Applied Chemistry” (1929), p. 101",
    url="https://archive.org/details/CatalyticProcessesInAppliedChemistry",
    quote="More recent determinations of the ammonia equilibrium were made by Larson and Dodge in 1923 and 1924, covering "
    "a range of pressures from 10-1,000 atmospheres and a wide range of temperatures. The Haber and Nernst figures for "
    "the lower range of pressures were satisfactorily confirmed.",
)
_EQUATION = Source(
    cite="B. Månsson, B. Andresen, “Optimal Temperature Profile for an Ammonia Reactor”, Ind. Eng. Chem. Process Des. "
    "Dev. 25 (1986) 59–65, eqs 8 and 9",
    url="https://www.fys.ku.dk/~andresen/BAhome/ownpapers/ammonia.pdf",
    quote="we use the following expression (Gillespie and Beattie, 1930) for the equilibrium constant Ka: "
    "log (Ka/Ka*) = [0.1191849 T⁻¹ + 25122730 T⁻⁴ + 38.76816 T⁻² Σ xᵢAᵢ^½ + 64.49429 T⁻² (Σ xᵢAᵢ^½)²]P, "
    "log Ka* = −2.691122 log T − 5.519265 × 10⁻⁵T + 2.6899 + 1.848863 × 10⁻⁷T² + 2001.6 T⁻¹",
)
_JANAF = Source(
    cite="NIST-JANAF Thermochemical Tables, Ammonia (NH₃), H₃N₁(g)",
    url="https://janaf.nist.gov/tables/H-083.html",
    quote="T(K) … log Kf … 600 … -1.382 / 700 … -2.029 / 800 … -2.524",
)
_JANAF_HEAT = Source(
    cite="NIST-JANAF Thermochemical Tables, Ammonia (NH₃), H₃N₁(g)",
    url="https://janaf.nist.gov/tables/H-083.html",
    quote="T(K) … delta-f H … 298.15 … -45.898 / 600 … -51.374 / 700 … -52.618",
)
_ERNST = Source(
    cite="F. A. Ernst, “Fixation of Atmospheric Nitrogen” (1928), p. 58",
    url="https://archive.org/details/fixationofatmosp00erns",
    quote="It is interesting to note that for 300 atmospheres operation, with a 10,000 space velocity, this catalyst gave "
    "about 25 per cent of ammonia in the exit gases. At the same pressure but at 100,000 space velocity, 10 per cent of "
    "ammonia was obtained.",
)
_RATE = Source(
    cite="B. Månsson, B. Andresen, “Optimal Temperature Profile for an Ammonia Reactor”, Ind. Eng. Chem. Process Des. "
    "Dev. 25 (1986) 59–65, eq 5 and table II",
    url="https://www.fys.ku.dk/~andresen/BAhome/ownpapers/ammonia.pdf",
    quote="fairly well described by the Temkin-Pyzhev rate equation (Temkin and Pyzhev, 1939), r = k₁p_N(p_H³/p_Z²)^α − "
    "k₂(p_Z²/p_H³)^(1−α) … They also found the best value of α to be 0.75. … set 1: Kb0 5.89 × 10¹², Eb 72.189, Kc0 3.07 "
    "× 10⁻², Ec −81.028",
)

#: 700 K, where the tables have a row, in °C; and the bar's share of an atmosphere.
_TABLE_C = 700 - 273.15
_ATM_BAR = 1.01325


def _by_hand(k_per_bar: float, bar: float) -> float:
    """The share ``z`` an ideal gas reaches: with nitrogen a quarter and hydrogen three
    quarters of the rest, ``z/(1 − z)² = K·P·√(27/256) = q``, a quadratic in ``z``."""
    q = k_per_bar * bar * math.sqrt(27) / 16
    return (2 * q + 1 - math.sqrt(4 * q + 1)) / (2 * q)


def _most(celsius: float, atm: float) -> float:
    """What the page shows as the most there can be, per cent."""
    return 100 * engine.figures(engine.Plant(celsius, atm)).most_share


def _setting(celsius: float, atm: float, contact_s: float = 0.2) -> dict[str, float | str]:
    return {"celsius": celsius, "atm": atm, "contact_s": contact_s}


CASES: tuple[Case, ...] = (
    Case(
        key="haber",
        unit="%",
        expected=lambda: 17.6,
        measured=lambda: _most(500.0, 200.0),
        # Haber reckoned as if the gases were ideal: 7 % less at 200 atm.
        tolerance=0.08,
        sources=(_HABER, _WORKING),
        setting=_setting(500.0, 200.0),
    ),
    Case(
        key="hundred",
        unit="%",
        expected=lambda: 16.36,
        measured=lambda: _most(450.0, 100.0),
        # All twenty values kept lie within 1.9 %.
        tolerance=0.02,
        sources=(_LARSON, _HILDITCH, _EQUATION),
        setting=_setting(450.0, 100.0),
    ),
    Case(
        key="thousand",
        unit="%",
        expected=lambda: 69.4,
        measured=lambda: _most(450.0, 1000.0),
        tolerance=0.02,
        sources=(_LARSON, _EQUATION),
        setting=_setting(450.0, 1000.0),
    ),
    Case(
        key="tables",
        unit="%",
        # log Kf = −2.029 per bar at 700 K: 0.306 % of ammonia at 1 atm.
        expected=lambda: 100 * _by_hand(10**-2.029, _ATM_BAR),
        measured=lambda: _most(_TABLE_C, 1.0),
        # The equation of 1930 lies 7 % under the tables of today.
        tolerance=0.08,
        sources=(_JANAF, _EQUATION),
        setting=_setting(_TABLE_C, 1.0),
    ),
    Case(
        key="heat",
        unit="kJ",
        expected=lambda: 52.618,
        measured=lambda: engine.heat_kj(_TABLE_C),
        # The slope of the equation of 1930, 1 % under the tables of today.
        tolerance=0.02,
        sources=(_JANAF_HEAT, _EQUATION),
        setting=_setting(_TABLE_C, 1.0),
    ),
    Case(
        key="flow",
        unit="%",
        expected=lambda: 25.0,
        # 10,000 litres of gas an hour over a litre of catalyst: 0.36 s.
        measured=lambda: 100 * engine.figures(engine.Plant(475.0, 300.0, 3600 / 10_000)).share,
        # "About 25": to the nearest five.
        tolerance=0.1,
        sources=(_ERNST, _RATE),
        setting=_setting(475.0, 300.0, 0.36),
    ),
)
