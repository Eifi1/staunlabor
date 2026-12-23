"""Light that makes light: atoms between two mirrors, pumped harder and harder, and
the point from which each flash calls up more flashes than the mirrors lose.

The exhibit (the page ``laser``) is a box of 120 atoms between a full mirror and one
that lets part of the light out. A pump lifts atoms into an excited state. An excited
atom gives its energy back as a flash of its own, in any direction, or it is called:
a photon passes, and the atom adds a second one of the same colour and direction. Only
light along the axis comes back from the mirrors and passes the atoms again.

**The rate equations** (:func:`photons`, :func:`excited`). M. Saldutti, Y. Yu and
J. Mørk, "The threshold of semiconductor nanolasers" (arXiv 2305.15888, eq. 5), write
them for the number of excited emitters and of photons in the lasing mode, with a pump
that finds fewer atoms the more are up. Here the lower level is taken as empty, so
nothing is absorbed: the "four-level laser" of Wikipedia's "Population inversion", most
practical lasers. In lifetimes ``τ`` of an excited atom::

    dN/dt = p·(M − N) − N − b·N·n
    dn/dt = b·N·n + b·N − k·n

``p`` is how often a resting atom is lifted a lifetime, ``b`` the share of the atoms'
own flashes that goes along the axis, ``k`` how much of the light the mirror loses a
lifetime. That the same ``b`` stands in both terms is Einstein's relation, as the paper
puts it: the spontaneous rate into the mode "coincides with the stimulated emission rate
with one photon in the mode". So of the light in the beam ``n/(n + 1)`` was called
(:func:`called_share`).

**The steady state** follows from both set to naught, a quadratic in ``n`` with one
positive root: derived here, and held in the tests against the equations stepped
through time. **The threshold** (:func:`threshold_atoms`): the gain on the way there and
back makes up for the mirror, ``R·exp(2·q·N) = 1`` (Wikipedia, "Lasing threshold", with
no loss inside), ``q`` the chance that a photon passing an excited atom calls it. Above
it the excited atoms stay almost where they were, and what the pump adds goes into the
beam. Where the mirror asks for more atoms than there are, no pump makes a laser.

**The box of dice** (:func:`step`). The same rules, atom by atom: 24 columns of 5
atoms, a photon moves one column a step and passes the five of its column. In each step
a resting atom is lifted with the chance ``p·dt``, an excited one flashes with ``dt``,
and each photon calls each excited atom of its column with the chance ``q``. At the
right mirror a photon stays with the chance ``R``. Mulberry32 draws (decay's, written
again here so a change there unchecks nothing here), so a browser repeats a run bit for
bit. Well above the threshold the equations are its average to a few hundredths; near it
the box, whose photons fly in bunches, mostly gives less, by a fifth in some of our runs.

**A lamp and a real laser** (:func:`lamp_photons`, :func:`tube_photons`): in a light in
heat balance a mode holds ``1/(e^{hc/λkT} − 1)`` photons (Wikipedia, "Einstein
coefficients"); between a helium-neon laser's mirrors are ``P·t/(hc/λ)`` with the time
``t = 2L/(c·ln(1/R))`` a photon stays.

**What is assumed**: the box's numbers. A hundredth for ``q``, three round trips for a
lifetime, 120 atoms: chosen so that one sees it happen. In real lasers the atoms are
far more, the share ``b`` far smaller (10⁻⁵ to 10⁻⁸, Nyman and Walker, arXiv
1706.09645) and the threshold far sharper.

**What it leaves out**: loss inside the box, light absorbed again, more than one mode,
the wave and its phase, the beam's own spreading, the spikes many solid-state lasers
make when switched on (RP Photonics, "Relaxation oscillations").
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

__all__ = [
    "ATOMS",
    "BOLTZMANN_J_K",
    "CALL",
    "COLUMNS",
    "EXHIBIT_SEED",
    "LAMP_K",
    "LEAST_MIRROR",
    "LIFE_STEPS",
    "LIGHT_M_S",
    "MIRRORS",
    "MOST_MIRROR",
    "MOST_PUMP",
    "PLANCK_J_S",
    "RED_NM",
    "ROWS",
    "SHARE",
    "STRONG",
    "TRIPS",
    "TRIP_STEPS",
    "TUBE_M",
    "TUBE_MIRROR",
    "TUBE_MW",
    "USUAL_SHARE",
    "WEAK",
    "Average",
    "Box",
    "Laser",
    "LaserFigures",
    "average",
    "called_share",
    "dark",
    "excited",
    "figures",
    "lamp_photons",
    "loss",
    "photons",
    "photons_over",
    "step",
    "threshold_atoms",
    "threshold_pump",
    "tube_photons",
]

#: The box: columns along the axis, atoms in each, and all of them.
COLUMNS = 24
ROWS = 5
ATOMS = COLUMNS * ROWS
#: q: the chance that a photon passing an excited atom calls it (assumed).
CALL = 0.01
#: An excited atom's lifetime in round trips of the light (assumed).
TRIPS = 3
#: Steps of a round trip, one column each, and of a lifetime.
TRIP_STEPS = 2 * COLUMNS
LIFE_STEPS = TRIP_STEPS * TRIPS
#: b = 2·q·TRIPS: the share of the atoms' own flashes that goes along the axis.
SHARE = 2 * CALL * TRIPS

#: The page's right-hand mirrors: glass with no coating, half and four fifths thrown back.
MIRRORS = {"glass": 0.04, "half": 0.5, "good": 0.8}
#: The page's weak and strong pump, lifts of a resting atom a lifetime.
WEAK = 0.1
STRONG = 1.0
#: The page's first run.
EXHIBIT_SEED = 1960
MOST_PUMP = 3.0
LEAST_MIRROR, MOST_MIRROR = 0.01, 0.95

#: An ordinary laser's share b, the middle of the source's 10⁻⁵ to 10⁻⁸.
USUAL_SHARE = 1e-7

PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
BOLTZMANN_J_K = 1.380649e-23
#: The helium-neon laser's red, nm in air, and one of its tubes: 30 cm, a mirror of 99 %, 1 mW.
RED_NM = 632.8
TUBE_M = 0.3
TUBE_MIRROR = 0.99
TUBE_MW = 1.0
#: A lamp's filament, K (chosen).
LAMP_K = 2800.0

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Laser:
    #: p: how often a resting atom is lifted in one lifetime.
    pump: float = WEAK
    #: R: the share of the light the right-hand mirror throws back.
    mirror: float = MIRRORS["half"]

    def __post_init__(self) -> None:
        if not (math.isfinite(self.pump) and 0 <= self.pump <= MOST_PUMP):
            raise ValueError(f"the pump lifts an atom naught to {MOST_PUMP:g} times a lifetime")
        if not (math.isfinite(self.mirror) and LEAST_MIRROR <= self.mirror <= MOST_MIRROR):
            raise ValueError(f"the mirror throws back {LEAST_MIRROR:g} to {MOST_MIRROR:g} of the light")


def loss(laser: Laser) -> float:
    """``k = TRIPS·ln(1/R)``: how fast the mirror loses the light, a lifetime."""
    return -TRIPS * math.log(laser.mirror)


def threshold_atoms(laser: Laser) -> float:
    """``N* = ln(1/R)/(2q)``: the excited atoms whose gain there and back makes up for
    the mirror; more than :data:`ATOMS` where no pump is enough."""
    return -math.log(laser.mirror) / (2 * CALL)


def threshold_pump(laser: Laser) -> float | None:
    """``p* = N*/(M − N*)``: the pump that keeps ``N*`` atoms excited against their own
    flashes alone; ``None`` where there are not so many atoms."""
    needed = threshold_atoms(laser)
    return needed / (ATOMS - needed) if needed < ATOMS else None


def photons(laser: Laser) -> float:
    """``n``: the photons between the mirrors in the steady state, the positive root of
    ``k·b·n² + (k·(p + 1) − b·p·M)·n − b·p·M = 0``."""
    k, lifted = loss(laser), SHARE * laser.pump * ATOMS
    a, half = k * SHARE, (k * (laser.pump + 1) - lifted) / 2
    root = math.sqrt(half * half + a * lifted)
    # Of the two ways to write the root the one that subtracts nothing alike.
    return lifted / (half + root) if half > 0 else (root - half) / a


def excited(laser: Laser) -> float:
    """``N = p·M/(1 + p + b·n)``: the excited atoms in the steady state."""
    return laser.pump * ATOMS / (1 + laser.pump + SHARE * photons(laser))


def called_share(count: float) -> float:
    """``n/(n + 1)``: of the light in a mode that holds ``n`` photons, the share that was called."""
    if not (math.isfinite(count) and count >= 0):
        raise ValueError("a number of photons is naught or more")
    return count / (count + 1)


def photons_over(times: float, share: float) -> float:
    """The photons in the mode ``times`` above the threshold, for a laser that never runs
    out of atoms: ``n = (r − 1 + √((r − 1)² + 4·b·r))/(2b)``."""
    if not (math.isfinite(times) and times >= 0):
        raise ValueError("a pump is naught or more")
    if not 0 < share <= 1:
        raise ValueError("a share lies between 0 and 1")
    over = times - 1
    root = math.sqrt(over * over + 4 * share * times)
    return 2 * times / (root - over) if over < 0 else (over + root) / (2 * share)


def lamp_photons(kelvin: float, nm: float) -> float:
    """``1/(e^{hc/λkT} − 1)``: the photons in one mode of a light in heat balance."""
    if not (math.isfinite(kelvin) and kelvin > 0 and math.isfinite(nm) and nm > 0):
        raise ValueError("a lamp has a temperature and a wavelength")
    return 1 / math.expm1(PLANCK_J_S * LIGHT_M_S / (nm * 1e-9 * BOLTZMANN_J_K * kelvin))


def tube_photons(mw: float, length_m: float, mirror: float, nm: float) -> float:
    """``n = P·t/(hc/λ)`` with ``t = 2L/(c·ln(1/R))``: the photons between a real laser's
    mirrors, where one mirror loses all that is lost."""
    if not (mw > 0 and length_m > 0 and 0 < mirror < 1 and nm > 0):
        raise ValueError("a laser has a power, a length, a mirror and a wavelength")
    stays_s = 2 * length_m / (LIGHT_M_S * -math.log(mirror))
    return mw * 1e-3 * stays_s * nm * 1e-9 / (PLANCK_J_S * LIGHT_M_S)


@dataclass(frozen=True)
class LaserFigures:
    #: N* and p*: what the mirror asks for; p* is None where 120 atoms are not enough.
    threshold_atoms: float
    threshold_pump: float | None
    #: Whether the pump is past the threshold.
    lasing: bool
    #: N and n in the steady state.
    excited: float
    photons: float
    #: Of the beam's light, the share that was called.
    called_share: float
    #: Photons a lifetime: out through the mirror, and flashes to all sides.
    beam: float
    sideways: float


def figures(laser: Laser) -> LaserFigures:
    """The page's numbers for ``laser``, by the rate equations."""
    n, up, at = photons(laser), excited(laser), threshold_pump(laser)
    return LaserFigures(
        threshold_atoms=threshold_atoms(laser),
        threshold_pump=at,
        lasing=at is not None and laser.pump >= at,
        excited=up,
        photons=n,
        called_share=called_share(n),
        beam=loss(laser) * n,
        sideways=(1 - SHARE) * up,
    )


@dataclass(frozen=True)
class Box:
    """The box after a step, and what happened in it."""

    #: The generator's state.
    state: int
    #: Atom by atom, column after column: excited or not.
    up: tuple[bool, ...]
    #: Each photon's place on the round trip, 0 to TRIP_STEPS − 1 (to the right, then
    #: back), and the row it is drawn in.
    light: tuple[tuple[int, int], ...]
    #: This step's flashes to the side: the atom, and where to, 0 to 1 of a turn.
    flashes: tuple[tuple[int, float], ...] = ()
    #: This step's called photons, and those atoms sent along the axis on their own.
    called: int = 0
    own: int = 0
    #: The photons that left through the right-hand mirror, each by its row.
    out: tuple[int, ...] = ()


def dark(seed: int) -> Box:
    """The box before the pump runs: every atom at rest, no light."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    return Box(state=seed, up=(False,) * ATOMS, light=())


def _mulberry(seed: int) -> tuple[Callable[[], float], Callable[[], int]]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``, and its state now."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw, lambda: state


def _pumped(
    up: list[bool], laser: Laser, draw: Callable[[], float]
) -> tuple[list[tuple[int, int]], list[tuple[int, float]]]:
    """Every atom's turn: a resting one may be lifted, an excited one may flash, along
    the axis or to the side."""
    along: list[tuple[int, int]] = []
    flashes: list[tuple[int, float]] = []
    for atom, high in enumerate(up):
        chance = draw()
        if not high:
            up[atom] = chance < laser.pump / LIFE_STEPS
        elif chance < 1 / LIFE_STEPS:
            up[atom] = False
            column, row = divmod(atom, ROWS)
            way = draw()
            if way >= SHARE:
                flashes.append((atom, (way - SHARE) / (1 - SHARE)))
            else:
                along.append((column if way < SHARE / 2 else TRIP_STEPS - 1 - column, row))
    return along, flashes


def _calls(up: list[bool], light: list[tuple[int, int]], draw: Callable[[], float]) -> list[tuple[int, int]]:
    """Every photon passes the atoms of its column; each excited one it calls falls and
    sends a second photon the same way."""
    twins: list[tuple[int, int]] = []
    for place, _ in light:
        column = place if place < COLUMNS else TRIP_STEPS - 1 - place
        for row in range(ROWS):
            atom = column * ROWS + row
            if up[atom] and draw() < CALL:
                up[atom] = False
                twins.append((place, row))
    return twins


def step(box: Box, laser: Laser) -> Box:
    """One step of the box: the atoms' turn, the calls, then every photon a column on;
    at the right-hand mirror it stays with the chance ``R``."""
    draw, state = _mulberry(box.state)
    up = list(box.up)
    along, flashes = _pumped(up, laser, draw)
    light = [*box.light, *along]
    twins = _calls(up, light, draw)
    kept: list[tuple[int, int]] = []
    out: list[int] = []
    for place, row in (*light, *twins):
        on = (place + 1) % TRIP_STEPS
        if on == COLUMNS and draw() >= laser.mirror:
            out.append(row)
        else:
            kept.append((on, row))
    return Box(
        state=state(),
        up=tuple(up),
        light=tuple(kept),
        flashes=tuple(flashes),
        called=len(twins),
        own=len(along),
        out=tuple(out),
    )


@dataclass(frozen=True)
class Average:
    """What a run of the box gave on average."""

    photons: float
    excited: float
    #: Photons out through the mirror a lifetime.
    beam: float
    #: Of all photons that joined the beam, the share that was called.
    called_share: float


def average(laser: Laser, seed: int, lifetimes: int, settle: int = 8) -> Average:
    """The box run from the dark: ``settle`` lifetimes let go by, the next ``lifetimes`` counted."""
    if not (1 <= lifetimes <= 1000 and 0 <= settle <= 100):
        raise ValueError("a run counts 1 to 1000 lifetimes")
    box = dark(seed)
    for _ in range(settle * LIFE_STEPS):
        box = step(box, laser)
    inside = up = out = called = own = 0
    steps = lifetimes * LIFE_STEPS
    for _ in range(steps):
        box = step(box, laser)
        inside += len(box.light)
        up += sum(box.up)
        out += len(box.out)
        called += box.called
        own += box.own
    return Average(
        photons=inside / steps,
        excited=up / steps,
        beam=out / lifetimes,
        called_share=called / max(1, called + own),
    )
