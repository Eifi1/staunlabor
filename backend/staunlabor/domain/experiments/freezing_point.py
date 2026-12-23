"""Why salt melts ice (the page ``saltice``): a hundred grams of ice in a glass that
lets no heat in, salt sprinkled on it, and the ice melts while the glass grows colder,
down to −21.1 °C and no further.

**The freezing point** (:func:`freezing_c`). Brine freezes below 0 °C, the stronger
the lower. The page takes it from the measured curve, nineteen rows of the CRC
Handbook's table (*CRC Handbook of Chemistry and Physics*, 86th ed., 8-71 and 8-116,
as English Wikipedia's "Sodium chloride (data page)" prints it), straight lines
between them. Clarke and Glew's evaluation of 2428 measurements (*J. Phys. Chem. Ref.
Data* 14, 489, 1985, table 16 B) lies 0.2 K off it at most. The textbook's straight
line, ``ΔT = i·K_f·b`` with two ions and 1.86 K·kg/mol (:func:`line_c`), is meant for
thin solutions; against the table it is up to 10 % too much and then too little.

**The end of the curve**: 23.3 % salt and −21.1 °C, the *eutectic* point. Below that
temperature there is no brine at rest, only ice beside solid salt.

**The glass** (:func:`figures`). Ice and salt at one temperature ``T₀`` go in, and the
glass is at rest at every moment: brine and ice at the temperature where that brine
freezes. No heat comes from anywhere, so what melts and dissolves is paid for by the
glass getting colder. The heat content, counted from ice, salt and water at 0 °C, stays
what it was, plus the heat ``Q`` let in from the room:

``m_ice·c_ice·T + m_solid·c_salt·T + M·L + S·q(p) + (M + S)·c(p)·T = H₀ + Q``

with ``M`` melted and ``S`` dissolved. Either salt and ice are both left: then the
glass is at −21.1 °C and the balance gives ``M``. Or the salt is all in the brine: then
the brine's strength follows from the temperature, ``M = S·(100 − p)/p``, and the
balance gives the temperature, by halving. The heats: melting, 333.55 J/g at 0 °C
(English Wikipedia, "Enthalpy of fusion"); ice 2.05 J/(g·K) at −10 °C ("Table of
specific heat capacities"); salt 0.853 J/(g·K) (the data page); the brine's own,
``4.2195 − 0.04147·p`` J/(g·K), and the heat dissolving takes, ``q(p)``, from Clarke
and Glew's tables 26 B and 25 B at 0 °C, carried to the glass's lower temperatures.
So counted, melting all the ice of a 23.3 % mixture at −21.1 °C takes 234.4 J/g; the
review of Oró et al. (*Applied Energy* 99, 513, 2012, table 1) lists 233 and 222.

**On the road** (:func:`ice_per_salt`): the ground holds the temperature, and a gram of
salt melts ice until its brine freezes there, ``(100 − p)/p`` grams.

**What it leaves out.** How long it takes: every state is one at rest, and a real glass
gets there only by stirring, the slower the colder. Salt that takes up water: below
0.1 °C the solid salt at rest is not NaCl but NaCl·2H₂O, hydrohalite; the page leaves
the salt that does not dissolve as it was sprinkled. The glass's own warmth. The table
ends where the page ends it: when all the ice is gone.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: The ice in the glass, g.
ICE_G = 100.0
#: Brine that ice is at rest in: salt, % by weight, and the temperature, °C (CRC Handbook).
FREEZING: tuple[tuple[float, float], ...] = (
    (0.0, 0.0),
    (0.5, -0.3),
    (1.0, -0.59),
    (2.0, -1.19),
    (3.0, -1.79),
    (4.0, -2.41),
    (5.0, -3.05),
    (6.0, -3.7),
    (7.0, -4.38),
    (8.0, -5.08),
    (9.0, -5.81),
    (10.0, -6.56),
    (12.0, -8.18),
    (14.0, -9.94),
    (16.0, -11.89),
    (18.0, -14.04),
    (20.0, -16.46),
    (22.0, -19.18),
    (23.3, -21.1),
)
#: Brine that takes no more salt, the same table's next rows: the diagram's other side.
SATURATED: tuple[tuple[float, float], ...] = (
    (23.3, -21.1),
    (23.7, -17.3),
    (24.9, -11.1),
    (26.1, -2.7),
    (26.28, 0.0),
)
EUTECTIC_PERCENT, EUTECTIC_C = FREEZING[-1]
#: A chart for winter services (University of Wisconsin–Green Bay, "Speed of melting
#: chart"): the pavement, °F, and the pounds of ice a pound of salt melts there.
SERVICE_CHART: tuple[tuple[float, float], ...] = (
    (30.0, 46.3),
    (25.0, 14.4),
    (20.0, 8.6),
    (15.0, 6.3),
    (10.0, 4.9),
    (5.0, 4.1),
    (0.0, 3.7),
    (-6.0, 3.2),
)
#: The coldest pavement on which the same page calls salt effective, °F.
SERVICE_LEAST_F = 15.0

#: The textbook's line: two ions, water's constant, K·kg/mol; salt's molar mass, g/mol.
IONS = 2
KF = 1.86
MOLAR_G = 58.44

#: Melting at 0 °C, J/g; ice's and salt's heat capacity, J/(g·K); the brine's, and what
#: every percent of salt takes off it.
MELTING_J_G = 333.55
ICE_J_G_K = 2.05
SALT_J_G_K = 0.853
WATER_J_G_K = 4.2195
WATER_LESS = 0.04147
#: The heat dissolving takes at 0 °C, J per mole of salt, by the strength of the brine, %.
DISSOLVING: tuple[tuple[float, float], ...] = (
    (0.0, 8140.1),
    (1.0, 8070.4),
    (2.0, 7743.4),
    (4.0, 7068.1),
    (6.0, 6418.0),
    (8.0, 5805.3),
    (10.0, 5232.7),
    (12.0, 4701.2),
    (14.0, 4211.1),
    (16.0, 3762.3),
    (18.0, 3354.6),
    (20.0, 2988.1),
    (22.0, 2662.8),
    (24.0, 2379.6),
)

#: The engine's bounds: ice and salt at the start, °C; the salt, g; the heat let in, kJ.
ICE_C = (-25.0, 0.0)
SALT_G = (0.0, 40.0)
HEAT_KJ = (0.0, 45.0)

_HALVINGS = 60


def _between(rows: tuple[tuple[float, float], ...], x: float) -> float:
    """The second number at ``x`` of the first, on straight lines between the rows."""
    for (x0, y0), (x1, y1) in itertools.pairwise(rows):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return rows[-1][1]


def freezing_c(percent: float) -> float:
    """Where brine with ``percent`` of salt begins to freeze, °C."""
    if not (math.isfinite(percent) and 0 <= percent <= EUTECTIC_PERCENT):
        raise ValueError("ice forms in brine with 0 to 23.3 % of salt")
    return _between(FREEZING, percent)


def percent_at(celsius: float) -> float:
    """How strong the brine is that ice is at rest in at ``celsius``: the same table
    read the other way."""
    if not (math.isfinite(celsius) and EUTECTIC_C <= celsius <= 0):
        raise ValueError("ice and brine are at rest from -21.1 to 0 °C")
    return _between(tuple((-t, p) for p, t in FREEZING), -celsius)


def line_c(percent: float) -> float:
    """The textbook's straight line, ``−i·K_f·b``, with ``b`` moles of salt to a
    kilogram of water."""
    if not (math.isfinite(percent) and 0 <= percent < 100):
        raise ValueError("a share of salt is 0 to under 100 %")
    return -IONS * KF * 1000 * percent / (100 - percent) / MOLAR_G


def ice_per_salt(celsius: float) -> float:
    """How many grams of ice a gram of salt melts where the ground holds ``celsius``:
    until its brine freezes there, ``(100 − p)/p``."""
    percent = percent_at(celsius)
    if percent == 0:
        raise ValueError("at 0 °C any amount of ice melts without salt")
    return (100 - percent) / percent


@dataclass(frozen=True)
class Mix:
    """What the visitor sets: how cold ice and salt go in, how much salt, and the heat
    the room has let in since."""

    ice_c: float = 0.0
    salt_g: float = 0.0
    heat_kj: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), words in (
            (self.ice_c, ICE_C, "the ice is -25 to 0 °C cold"),
            (self.salt_g, SALT_G, "the salt is 0 to 40 g"),
            (self.heat_kj, HEAT_KJ, "the heat is 0 to 45 kJ"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(words)


def _content_j(celsius: float, melted_g: float, dissolved_g: float, salt_g: float) -> float:
    """The glass's heat content, J, counted from ice, salt and water at 0 °C."""
    solid = (ICE_G - melted_g) * ICE_J_G_K + (salt_g - dissolved_g) * SALT_J_G_K
    if melted_g == 0:
        return solid * celsius
    percent = 100 * dissolved_g / (melted_g + dissolved_g)
    brine = (melted_g + dissolved_g) * (WATER_J_G_K - WATER_LESS * percent)
    return (solid + brine) * celsius + melted_g * MELTING_J_G + _dissolving_j(dissolved_g, percent)


def _dissolving_j(dissolved_g: float, percent: float) -> float:
    return dissolved_g / MOLAR_G * _between(DISSOLVING, percent)


@dataclass(frozen=True)
class _Rest:
    """The glass at rest: its temperature, the ice melted and the salt dissolved, g."""

    stage: str
    celsius: float
    melted_g: float
    dissolved_g: float


def _all_melted(salt_g: float) -> _Rest:
    """The moment the last of the ice is gone."""
    dissolved = min(salt_g, ICE_G * EUTECTIC_PERCENT / (100 - EUTECTIC_PERCENT))
    percent = min(EUTECTIC_PERCENT, 100 * dissolved / (ICE_G + dissolved))
    return _Rest("gone", freezing_c(percent), ICE_G, dissolved)


def _without_salt(content: float) -> _Rest:
    """Ice alone: it warms to 0 °C and melts there."""
    if content < 0:
        return _Rest("ice", content / (ICE_G * ICE_J_G_K), 0.0, 0.0)
    return _Rest("ice", 0.0, content / MELTING_J_G, 0.0)


def _climbing(content: float, salt_g: float, top_c: float) -> _Rest:
    """All the salt in the brine, ice left: the temperature whose brine holds the heat,
    by halving, since the content grows with it."""

    def melted_at(celsius: float) -> float:
        percent = percent_at(celsius)
        return salt_g * (100 - percent) / percent

    low, high = EUTECTIC_C, top_c
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if _content_j(middle, melted_at(middle), salt_g, salt_g) < content:
            low = middle
        else:
            high = middle
    return _Rest("climbing", low, melted_at(low), salt_g)


def _at_rest(content: float, salt_g: float) -> _Rest:
    """Where the glass with this heat content comes to rest, ice still in it."""
    if salt_g == 0:
        return _without_salt(content)
    solid = ICE_G * ICE_J_G_K + salt_g * SALT_J_G_K
    if content <= solid * EUTECTIC_C:
        return _Rest("frozen", content / solid, 0.0, 0.0)
    # At −21.1 °C the brine is always the same, so every gram melted takes the same heat.
    share = EUTECTIC_PERCENT / (100 - EUTECTIC_PERCENT)
    most = min(ICE_G, salt_g / share)
    dry = _content_j(EUTECTIC_C, 0.0, 0.0, salt_g)
    wet = _content_j(EUTECTIC_C, most, most * share, salt_g)
    melted = most * (content - dry) / (wet - dry)
    if melted <= most:
        return _Rest("plateau", EUTECTIC_C, melted, melted * share)
    return _climbing(content, salt_g, _all_melted(salt_g).celsius)


@dataclass(frozen=True)
class SaltIceFigures:
    """The page's numbers for a glass at rest."""

    #: ``ice`` without salt, ``frozen`` too cold for brine, ``plateau`` ice and salt left,
    #: ``climbing`` the salt all dissolved, ``gone`` no ice left.
    stage: str
    celsius: float
    melted_g: float
    dissolved_g: float
    #: The brine's strength, %; none where there is no brine.
    percent: float | None
    #: How much ice each gram of the dissolved salt has melted; none without any.
    melted_per_salt: float | None
    #: What melting and dissolving have taken, kJ, counted at 0 °C.
    melting_kj: float
    dissolving_kj: float
    #: The heat let in, and how much it takes until the ice is gone, kJ.
    heat_kj: float
    heat_end_kj: float


def figures(mix: Mix) -> SaltIceFigures:
    """The glass at rest: the heat let in counts until the ice is gone."""
    start = _content_j(mix.ice_c, 0.0, 0.0, mix.salt_g)
    end = _all_melted(mix.salt_g)
    end_kj = (_content_j(end.celsius, end.melted_g, end.dissolved_g, mix.salt_g) - start) / 1000
    if mix.heat_kj >= end_kj:
        rest, heat = end, end_kj
    else:
        rest, heat = _at_rest(start + 1000 * mix.heat_kj, mix.salt_g), mix.heat_kj
    brine = rest.melted_g + rest.dissolved_g
    percent = 100 * rest.dissolved_g / brine if brine > 0 else None
    return SaltIceFigures(
        stage=rest.stage,
        celsius=rest.celsius,
        melted_g=rest.melted_g,
        dissolved_g=rest.dissolved_g,
        percent=percent,
        melted_per_salt=rest.melted_g / rest.dissolved_g if rest.dissolved_g > 0 else None,
        melting_kj=rest.melted_g * MELTING_J_G / 1000,
        dissolving_kj=0.0 if percent is None else _dissolving_j(rest.dissolved_g, percent) / 1000,
        heat_kj=heat,
        heat_end_kj=end_kj,
    )
