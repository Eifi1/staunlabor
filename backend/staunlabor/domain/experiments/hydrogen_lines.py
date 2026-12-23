"""Light gives the element away: the lines of a glowing gas, hydrogen's by a
formula, and the same lines in the light of the sun.

The exhibit is a tube of thin gas with a current through it, looked at through a
prism or a grating. The glow comes apart into a few lines of one colour each, and
nothing between them; every element has lines of its own. Whoever knows the lines
of the elements can read from a light what sends it out, or what it came through.

**Hydrogen's formula** (:func:`vacuum_nm`). Balmer (1885) found that the four
lines measured by Ångström are ``h·m²/(m² − 4)`` with one number ``h``, 364.56 nm;
Rydberg wrote it for every pair of steps, ``1/λ = R·(1/n² − 1/m²)``. Bohr's reading
(1913), which quantum mechanics kept: the atom has only certain energies,
``E_n = −h·c·R_H/n²`` (:func:`level_ev`), and what it loses in a jump from the step
``m`` to the step ``n`` leaves as one flash of light with ``h·c/λ``. ``R_H`` is
CODATA 2022's ``R_∞`` for a nucleus that moves along, ``R_∞/(1 + m_e/m_p)``: it
lengthens every wave by a two-thousandth, 0.36 nm at the red line.

**In air** (:func:`shown_nm`). Light runs a little slower in air, its wave is
shorter by the refractive index of Peck and Reeder (1972), the formula the NIST
Atomic Spectra Database uses, and the database's convention holds here: vacuum
below 200 nm and above 2000 nm, air between. The red line is 656.47 nm in vacuum
and 656.29 nm in air; measured, 656.279 nm.

**The other elements have no such formula**: their lines are the measured ones of
the NIST Atomic Spectra Database (:data:`LAMPS`, read on 2026-12-23): of each
neutral atom's observed lines between 400 and 700 nm those at least 7.5 % as strong
as the strongest there, and of lines nearer than 0.1 nm the strongest. The
database's strengths are "only qualitative" and compare within one element, so here
they set how bright a line is drawn and nothing else (the tube's own colour, added up
from them, would come out pink for neon, which glows red-orange).

**The sun** (:data:`SUN`). Its light is a band of all colours with dark lines in it;
Fraunhofer saw them in 1814, and Kirchhoff and Bunsen in 1859 that several stand
where heated elements shine. The table is English Wikipedia's "Fraunhofer lines"
between 400 and 700 nm without two of its entries: mercury's e line, which the
article names for the lamp beside the iron line of the same letter, and helium's
D3, seen in 1868 as a bright line at the sun's edge. Two lines are made by the oxygen
of our own air on the light's way, not by the sun.

**The comparison** (:func:`figures`). Two lines are at the same place if they are
nearer than the spectroscope's sharpness, ``sharp_nm``; lines nearer to each other
than that run into one. An element is found when each of its lines has one in the
light; the claimed elements fit a lamp when all are found and no line is left over.

**What it leaves out.** The lines' splitting (hydrogen's red one is several lines
0.02 nm apart) and shifts, their widths, molecules' bands (a real hydrogen tube
glows a little between the lines too), the lines weaker than the cut, and why a
line is strong or weak. A dark line missing in the sun is no proof that an element
is missing there: helium's visible lines start from steps 21 eV up and more, where
hardly an atom of the sun's cool outer layer is.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The Rydberg constant for a nucleus at rest, 1/m, and the electron's mass over the
#: proton's (CODATA 2022); ``h·c`` in eV·nm, exact in the SI (CODATA's 1.239 841 984… µm·eV).
R_INFINITY = 10_973_731.568157
ELECTRON_PROTON = 5.446170214889e-4
HC_EV_NM = 1239.841984

#: The window the page draws, what is called visible here, nm.
VIOLET_NM = 400.0
RED_NM = 700.0
#: The database's convention: wavelengths in air between these, else in vacuum, nm.
AIR_FROM_NM = 200.0
AIR_TO_NM = 2000.0

#: The highest step a jump may start from, and the highest it may end on.
TOP_STEP = 20
LOWEST_STEPS = 4
#: The spectroscope's sharpness, nm: from finer than any two lines of one element here
#: to where the sodium pair and helium's yellow line run into one.
FINEST_NM = 0.05
COARSEST_NM = 3.0

#: A line: its wavelength in air, nm, and its strength within its element.
Line = tuple[float, float]

#: The lamps: each neutral atom's strong lines (NIST Atomic Spectra Database, observed
#: wavelengths in air), by the rule in the module's docstring.
LAMPS: dict[str, tuple[Line, ...]] = {
    "hydrogen": ((410.1734, 70_000), (434.0472, 90_000), (486.135, 180_000), (656.279, 500_000)),
    "helium": ((402.61914, 50), (447.14802, 200), (501.56783, 100), (587.5621, 500), (667.8151, 100)),
    "neon": (
        (453.77545, 10_000),
        (470.43949, 15_000),
        (470.88594, 12_000),
        (471.0065, 10_000),
        (471.20633, 15_000),
        (471.5344, 15_000),
        (478.89258, 10_000),
        (482.7338, 10_000),
        (488.4917, 10_000),
        (495.70335, 10_000),
        (534.10938, 10_000),
        (540.05616, 20_000),
        (585.24878, 20_000),
        (588.1895, 10_000),
        (602.99968, 10_000),
        (607.43376, 10_000),
        (614.30627, 10_000),
        (616.35937, 10_000),
        (621.72812, 10_000),
        (626.64952, 10_000),
        (633.44276, 10_000),
        (638.29914, 10_000),
        (640.2248, 20_000),
        (650.65277, 15_000),
        (659.89528, 10_000),
        (692.94672, 100_000),
    ),
    "sodium": ((588.995095, 80_000), (589.592424, 40_000)),
    "mercury": (
        (404.6565, 12_000),
        (407.7837, 1_000),
        (435.8335, 12_000),
        (546.075, 6_000),
        (576.961, 1_000),
        (579.067, 900),
        (690.746, 1_000),
    ),
}
ELEMENTS: tuple[str, ...] = tuple(LAMPS)

#: The sun's dark lines: the wavelength in air, nm, and what makes it.
SUN: tuple[tuple[float, str], ...] = (
    (410.175, "hydrogen"),
    (430.774, "calcium"),
    (430.790, "iron"),
    (434.047, "hydrogen"),
    (438.355, "iron"),
    (466.814, "iron"),
    (486.134, "hydrogen"),
    (495.761, "iron"),
    (516.733, "magnesium"),
    (516.891, "iron"),
    (517.270, "magnesium"),
    (518.362, "magnesium"),
    (527.039, "iron"),
    (588.995, "sodium"),
    (589.592, "sodium"),
    (627.661, "oxygen"),
    (656.281, "hydrogen"),
    (686.719, "oxygen"),
)

#: The riddle lamps: what is mixed in each.
RIDDLES: tuple[tuple[str, ...], ...] = (
    ("hydrogen", "helium"),
    ("neon", "mercury"),
    ("hydrogen", "sodium", "mercury"),
    ("helium", "sodium"),
    ("hydrogen", "neon"),
    ("helium", "neon", "sodium"),
    ("hydrogen", "helium", "mercury"),
    ("neon", "sodium"),
)

LIGHTS = ("hydrogen", "riddle", "sun")
SERIES = ("lyman", "balmer", "paschen", "brackett")


@dataclass(frozen=True)
class Look:
    """What is looked at and how: the light (hydrogen's tube, a riddle lamp, the
    sun), which riddle, the spectroscope's sharpness in nm, and hydrogen's jump
    from the step ``upper`` down to the step ``lower``."""

    light: str = "hydrogen"
    riddle: int = 0
    sharp_nm: float = 0.1
    upper: int = 3
    lower: int = 2

    def __post_init__(self) -> None:
        if self.light not in LIGHTS:
            raise ValueError(f"the light is one of {', '.join(LIGHTS)}")
        if not 0 <= self.riddle < len(RIDDLES):
            raise ValueError(f"there are {len(RIDDLES)} riddle lamps, from 0 on")
        if not (math.isfinite(self.sharp_nm) and FINEST_NM <= self.sharp_nm <= COARSEST_NM):
            raise ValueError(f"the spectroscope tells {FINEST_NM} to {COARSEST_NM} nm apart")
        _jump(self.upper, self.lower)


@dataclass(frozen=True)
class LinesFigures:
    """The page's numbers for a look and the elements claimed to be in the light."""

    #: Lines seen, those that run into one counted once, and how many the claim explains.
    lines: int
    explained: int
    #: Every element of the card: how many of its lines have one in the light.
    there: dict[str, int]
    #: The claimed elements that are found with every line.
    found: tuple[str, ...]
    #: Every claimed element found and no line left over.
    fits: bool
    #: Hydrogen's jump: the step it ends on and the light, eV; its wave, nm.
    lower_ev: float
    photon_ev: float
    vacuum_nm: float
    shown_nm: float
    in_air: bool
    band: str
    series: str
    #: Where the lines of this series crowd together, nm, as shown.
    limit_nm: float


def _jump(upper: int, lower: int) -> None:
    if not 1 <= lower <= LOWEST_STEPS:
        raise ValueError(f"a jump ends on the steps 1 to {LOWEST_STEPS}")
    if not lower < upper <= TOP_STEP:
        raise ValueError(f"a jump starts above the step it ends on, at most from {TOP_STEP}")


def rydberg_h() -> float:
    """The Rydberg constant of hydrogen, 1/m: the nucleus moves along."""
    return R_INFINITY / (1 + ELECTRON_PROTON)


def level_ev(step: int) -> float:
    """The energy of a step, eV, below the electron let go."""
    if step < 1:
        raise ValueError("the steps count from 1")
    return -HC_EV_NM * 1e-9 * rydberg_h() / step**2


def vacuum_nm(upper: int, lower: int) -> float:
    """The wavelength of the light of a jump, nm, in vacuum."""
    _jump(upper, lower)
    return 1e9 / (rydberg_h() * (1 / lower**2 - 1 / upper**2))


def air_index(nm: float) -> float:
    """The refractive index of standard air at the vacuum wavelength ``nm`` (Peck
    and Reeder 1972), from 185 nm on; past their 1700 nm the formula is carried on,
    as the database does."""
    if not (math.isfinite(nm) and nm >= 185):
        raise ValueError("the formula for air starts at 185 nm")
    s2 = (1e3 / nm) ** 2
    return 1 + 8.06051e-5 + 2.480990e-2 / (132.274 - s2) + 1.74557e-4 / (39.32957 - s2)


def shown_nm(nm: float) -> tuple[float, bool]:
    """A vacuum wavelength as the database gives it, and whether that is in air."""
    if AIR_FROM_NM < nm < AIR_TO_NM:
        return nm / air_index(nm), True
    return nm, False


def photon_ev(nm: float, in_air: bool) -> float:
    """The energy of light of the wavelength ``nm``, eV: ``h·c/λ``. For a wavelength in
    air the index is taken at that wavelength: the energy is off by less than a
    hundred-millionth."""
    return HC_EV_NM / (nm * air_index(nm) if in_air else nm)


def limit_nm(lower: int) -> float:
    """Where the series that ends on ``lower`` closes, nm in vacuum: ``n²/R``."""
    _jump(TOP_STEP, lower)
    return 1e9 * lower**2 / rydberg_h()


def band(nm: float) -> str:
    """What the eye makes of a wavelength, by the page's window."""
    return "ultraviolet" if nm < VIOLET_NM else "infrared" if nm > RED_NM else "visible"


def light_lines(look: Look) -> tuple[Line, ...]:
    """The lines of the light looked at, from violet to red, each with its strength
    as a share of its element's strongest; the sun's are all 1, the table has none."""
    if look.light == "sun":
        return tuple((nm, 1.0) for nm, _ in SUN)
    mixed = RIDDLES[look.riddle] if look.light == "riddle" else ("hydrogen",)
    return tuple(sorted(line for element in mixed for line in relative(element)))


def relative(element: str) -> tuple[Line, ...]:
    """An element's lines, each with its strength as a share of the strongest."""
    if element not in LAMPS:
        raise ValueError(f"the card has {', '.join(ELEMENTS)}")
    top = max(strength for _, strength in LAMPS[element])
    return tuple((nm, strength / top) for nm, strength in LAMPS[element])


def _near(nm: float, others: Sequence[Line], sharp_nm: float) -> bool:
    return any(abs(nm - other) < sharp_nm for other, _ in others)


def groups(lines: Sequence[Line], sharp_nm: float) -> list[list[Line]]:
    """The lines as the spectroscope shows them: each group runs into one."""
    out: list[list[Line]] = []
    for line in lines:
        if out and line[0] - out[-1][-1][0] < sharp_nm:
            out[-1].append(line)
        else:
            out.append([line])
    return out


def figures(look: Look, claims: Sequence[str]) -> LinesFigures:
    """The page's figures: the comparison with the claimed elements, and the jump."""
    light = light_lines(look)
    card = {element: relative(element) for element in ELEMENTS}
    unknown = [c for c in claims if c not in card]
    if unknown:
        raise ValueError(f"the card has {', '.join(ELEMENTS)}")
    there = {e: sum(_near(nm, light, look.sharp_nm) for nm, _ in lines) for e, lines in card.items()}
    found = tuple(e for e in ELEMENTS if e in claims and there[e] == len(card[e]))
    claimed = [line for e in ELEMENTS if e in claims for line in card[e]]
    seen = groups(light, look.sharp_nm)
    explained = sum(all(_near(nm, claimed, look.sharp_nm) for nm, _ in group) for group in seen)
    wave = vacuum_nm(look.upper, look.lower)
    shown, in_air = shown_nm(wave)
    return LinesFigures(
        lines=len(seen),
        explained=explained,
        there=there,
        found=found,
        fits=explained == len(seen) and len(found) == len(set(claims)),
        lower_ev=level_ev(look.lower),
        photon_ev=photon_ev(wave, in_air=False),
        vacuum_nm=wave,
        shown_nm=shown,
        in_air=in_air,
        band=band(shown),
        series=SERIES[look.lower - 1],
        limit_nm=shown_nm(limit_nm(look.lower))[0],
    )
