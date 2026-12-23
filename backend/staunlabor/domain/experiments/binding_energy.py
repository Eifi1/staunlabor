"""Why the sun shines (the page ``binding``): nuclei joined or split on a pair of scales, and
the energy that goes where mass goes missing.

The exhibit is a balance no one could build: on one pan a handful of nuclei, on the other
weights that hold them level. Four hydrogen atoms become one helium atom, and the pan rises: the
helium is 0.71 % lighter. The missing mass has left as energy, ``E = Δm·c²``, 26.73 MeV, and
that is where the sun's light comes from. Two iron nuclei joined come out heavier: that
costs energy instead of giving any. A uranium nucleus split in two gets lighter again.

**The masses** (``nuclide_masses.py``) are measured, AME2020's, of neutral atoms: for every
number of nucleons ``A`` the lightest atom there is, the end of every beta decay. So joining and
splitting here goes all the way (:func:`energy_mev`): the sun turns two of its four protons into
neutrons, and with atoms' masses their electrons are counted too, the two positrons'
annihilation included. The way there is not modelled: the sun joins its nuclei in several
steps, never four at once.

**The binding energy** (:func:`bound_mev`), as English Wikipedia's "Nuclear binding energy"
reckons it: ``B = (Z·m_H + N·m_n − M)·c²``, a nucleon's share ``B/A``; the electrons' own
binding, some eV to some hundred keV an atom, is left in. Highest at nickel-62.

**The drop** (:func:`drop_mev`): the semi-empirical mass formula of Weizsäcker, as English
Wikipedia writes it, with its table's "Least-squares fit (1)": volume, surface, repulsion of
the protons, unequal numbers, pairs. That fit goes with ``Z·(Z − 1)``, the formula's own form; the
table's fit (2) and Rohlf's come close to the masses only with ``Z²``, which the table does not say.

**The sun** (:func:`sun_loss_kg_s` and what follows): the International Astronomical Union's
nominal luminosity, 3.828·10²⁶ W, over ``c²``; the hydrogen that takes; and how long a tenth
of the sun lasts at that rate (:func:`sun_life_years`), the estimate of Ohio State's Astronomy
1144, which counts the sun's whole mass as hydrogen.

**What it leaves out.** Whether a reaction happens: that a nucleus could give energy does not say it
does. Nuclei repel each other before they touch, and tin-118, which would give energy split in two,
lasts. The steps, the speed, the neutrinos' part (in the sun some two per cent). Real
fission, which gives unequal pieces and loose neutrons (:func:`fission_mev` reckons one such case).
"""

from __future__ import annotations

from dataclasses import dataclass

from staunlabor.domain.experiments.nuclide_masses import LIGHTEST, SYMBOLS

#: One atomic mass unit's energy, MeV, and the light's speed, m/s (CODATA 2018, as AME2020 takes them).
U_MEV = 931.49410242
LIGHT_M_S = 299_792_458.0
#: A neutron's mass excess, keV (AME2020).
NEUTRON_KEV = 8071.31806
#: The most nucleons in the table, and the fewest and most the visitor's nucleus has.
MOST = len(LIGHTEST)
FEWEST = 4
#: The most pieces a nucleus is made of or falls into.
MOST_PIECES = 4

#: The drop's five terms, MeV: volume, surface, repulsion, unequal numbers, pairs (Wikipedia, "Semi-empirical mass
#: formula", "Least-squares fit (1)").
VOLUME, SURFACE, REPULSION, UNEQUAL, PAIRS = 15.8, 18.3, 0.714, 23.2, 12.0

#: The sun: its nominal luminosity, W, and mass parameter, m³/s² (IAU 2015 Resolution B3); Newton's constant
#: (CODATA 2018), which gives its mass, kg.
SUN_W = 3.828e26
SUN_GM = 1.3271244e20
NEWTON = 6.6743e-11
#: The share of the sun that burns while it shines as now (Ohio State, Astronomy 1144, lecture 14).
SUN_BURNT = 0.1
YEAR_S = 365.25 * 86_400
#: A tonne of coal equivalent, J (7000 kcal a kilogram).
COAL_T_J = 29.3076e9


@dataclass(frozen=True)
class Nuclei:
    #: The nucleons in all, the one big nucleus's.
    nucleons: int = 4
    #: How many small ones it is made of, or falls into, as equal as they come.
    pieces: int = 4
    #: "join": the small ones become the big one; "split": the big one falls apart.
    way: str = "join"

    def __post_init__(self) -> None:
        _whole(self.nucleons, FEWEST, MOST, "a nucleus here has")
        _whole(self.pieces, 2, MOST_PIECES, "the pieces are")
        if self.way not in ("join", "split"):
            raise ValueError("nuclei are joined or split")


def _whole(n: int, low: int, high: int, what: str) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not low <= n <= high:
        raise ValueError(f"{what} {low} to {high}")


def protons(a: int) -> int:
    """The protons of the lightest nuclide with ``a`` nucleons."""
    _whole(a, 1, MOST, "a nucleus here has")
    return LIGHTEST[a - 1][0]


def excess_mev(a: int) -> float:
    """``(M − A·u)·c²``: how much its mass is over ``a`` units, MeV."""
    _whole(a, 1, MOST, "a nucleus here has")
    return LIGHTEST[a - 1][1] / 1000


def mass_u(a: int) -> float:
    """The atom's mass, u."""
    return a + excess_mev(a) / U_MEV


def bound_mev(a: int) -> float:
    """``B/A``: a nucleon's binding energy, what it would take to pull the atom apart into
    hydrogen and neutrons, shared out, MeV."""
    z = protons(a)
    return (z * excess_mev(1) + (a - z) * NEUTRON_KEV / 1000 - excess_mev(a)) / a


@dataclass(frozen=True)
class Drop:
    """The drop's shares a nucleon, MeV: what holds, and what each term takes off or adds."""

    volume: float
    surface: float
    repulsion: float
    unequal: float
    pairs: float


def drop(a: int, z: int) -> Drop:
    """``E_B/A``'s five terms: ``a_V``, ``a_S·A^(−1/3)``, ``a_C·Z(Z − 1)·A^(−4/3)``,
    ``a_A·(N − Z)²/A²``, and ``±a_P·A^(−3/2)`` for even or odd numbers of both."""
    _whole(a, 1, 300, "the drop has")
    _whole(z, 0, a, "of its nucleons, protons are")
    pair = 0 if a % 2 else (1 if z % 2 == 0 else -1)
    return Drop(
        volume=VOLUME,
        surface=SURFACE * a ** (-1 / 3),
        repulsion=REPULSION * z * (z - 1) * a ** (-4 / 3),
        unequal=UNEQUAL * (a - 2 * z) ** 2 / a**2,
        pairs=pair * PAIRS * a**-1.5,
    )


def drop_mev(a: int, z: int) -> float:
    """The drop's binding energy a nucleon, MeV."""
    d = drop(a, z)
    return d.volume - d.surface - d.repulsion - d.unequal + d.pairs


def parts(nucleons: int, pieces: int) -> list[int]:
    """The nucleons shared out over the pieces as evenly as whole numbers go, the larger first."""
    _whole(pieces, 2, MOST_PIECES, "the pieces are")
    _whole(nucleons, pieces, MOST, "a nucleus here has")
    size, more = divmod(nucleons, pieces)
    return [size + (k < more) for k in range(pieces)]


def joined_mev(nucleons: int, pieces: int) -> float:
    """``Q``: what comes free when the pieces become one, MeV; below naught, what it costs."""
    return sum(excess_mev(a) for a in parts(nucleons, pieces)) - excess_mev(nucleons)


def halves_from() -> int:
    """The least number of nucleons from which on every nucleus gives energy split in two."""
    a = MOST
    while joined_mev(a - 1, 2) < 0:
        a -= 1
    return a


def fission_mev(heavy: int, big: int, small: int) -> float:
    """``heavy`` split into ``big`` and ``small`` and the neutrons left over, those loose: the
    energy once both pieces have decayed as far as they go, MeV."""
    loose = heavy - big - small
    if loose < 0:
        raise ValueError("the pieces have no more nucleons than the whole")
    return excess_mev(heavy) - excess_mev(big) - excess_mev(small) - loose * NEUTRON_KEV / 1000


@dataclass(frozen=True)
class BindingFigures:
    #: The mass before and after, u.
    before_u: float
    after_u: float
    #: What comes free, MeV; below naught, what it costs. As a share of the mass before.
    energy_mev: float
    share: float
    #: A nucleon's binding energy in the small ones, on average, and in the big one, MeV.
    small_mev: float
    big_mev: float
    #: A gram of the fuel: the coal that gives as much, tonnes (of either sign's size).
    coal_t: float


def figures(n: Nuclei) -> BindingFigures:
    """The page's numbers for ``n``."""
    small = parts(n.nucleons, n.pieces)
    pieces_u, whole_u = sum(mass_u(a) for a in small), mass_u(n.nucleons)
    q = joined_mev(n.nucleons, n.pieces)
    before, after, energy = (pieces_u, whole_u, q) if n.way == "join" else (whole_u, pieces_u, -q)
    share = energy / U_MEV / before
    return BindingFigures(
        before_u=before,
        after_u=after,
        energy_mev=energy,
        share=share,
        small_mev=sum(a * bound_mev(a) for a in small) / n.nucleons,
        big_mev=bound_mev(n.nucleons),
        coal_t=abs(share) * 1e-3 * LIGHT_M_S**2 / COAL_T_J,
    )


def sun_loss_kg_s() -> float:
    """``L/c²``: the mass that leaves the sun as light every second, kg."""
    return SUN_W / LIGHT_M_S**2


def sun_hydrogen_kg_s() -> float:
    """The hydrogen that has to become helium for it every second, kg; the neutrinos' part left out."""
    return sun_loss_kg_s() / figures(Nuclei()).share


def sun_life_years() -> float:
    """``t = f·ε·M·c²/L``: how long a tenth of the sun, taken as hydrogen, lasts at today's rate."""
    return SUN_BURNT * SUN_GM / NEWTON / sun_hydrogen_kg_s() / YEAR_S


__all__ = [
    "SYMBOLS",
    "BindingFigures",
    "Drop",
    "Nuclei",
    "bound_mev",
    "drop",
    "drop_mev",
    "figures",
    "fission_mev",
    "halves_from",
    "joined_mev",
    "mass_u",
    "parts",
    "protons",
    "sun_hydrogen_kg_s",
    "sun_life_years",
    "sun_loss_kg_s",
]
