"""Sent, not copied (the page ``teleportation``): the state of one atom goes over to
another that waits elsewhere, by an entangled pair, a measurement and a phone call
of two bits.

**The state.** An atom with two states, a qubit, is drawn as an arrow on a sphere:
``|ψ⟩ = α|0⟩ + β|1⟩`` with ``α = cos(θ/2)`` and ``β = e^{iφ} sin(θ/2)``, the arrow
tilted by ``θ`` from the upright and turned by ``φ`` about it (:func:`arrow`).

**The protocol** (Bennett, Brassard, Crépeau, Jozsa, Peres and Wootters 1993; read in
Wikipedia, "Quantum teleportation", §Protocol and §Formal presentation). Atoms 2 and 3
are a pair in the state ``|Φ⁺⟩ = (|00⟩ + |11⟩)/√2``, one here, one there. Here atoms 1
and 2 are measured together against the four Bell states. Written out in those, the three
atoms' state is

``½[Φ⁺(α|0⟩ + β|1⟩) + Φ⁻(α|0⟩ − β|1⟩) + Ψ⁺(α|1⟩ + β|0⟩) + Ψ⁻(α|1⟩ − β|0⟩)]``,

so each result has the chance 1/4 and leaves atom 3 in the state sent or half a turn
from it, about one of the sphere's three axes. The two bits say which half turn
(:data:`TURNS`). :func:`_projected` works atom 3's state out from the three atoms' and
puts none of this in: equal chances, arrows that cancel without the call, and the
arrow sent after it are results.

**A pair that is not perfect** is mixed with noise, a Werner state: with the weight
``purity`` the entangled pair, else two atoms that know nothing of each other. The same
mixture is the four Bell states with the weights ``(1 + 3V)/4`` and three times
``(1 − V)/4``, and so it is computed. The state then arrives with the fidelity
``(1 + V)/2`` (Barrett 2001, arXiv quant-ph/0103105, have 3/4 at ``V = 1/2``).

**The fidelity** is the chance that atom 3, asked along the arrow sent, answers as atom 1
would have: ``(1 + s·r)/2`` for the arrows ``s`` sent and ``r`` there. It is what the page
counts, atom by atom, drawn from a seed (Mulberry32, two draws an atom).

**Without entanglement** atom 1 can only be measured and the answer phoned
(:func:`measured_fidelity`): along the upright, that is right with ``cos²(θ/2)`` for one
answer and ``sin²(θ/2)`` for the other, together ``(1 + cos²θ)/2``, 1 at the poles, 1/2
at the equator and 2/3 on average over the sphere (:data:`CLASSICAL`), which is the most
any such way gives (Massar and Popescu 1995, as Wikipedia has it).

**What it leaves out:** how a pair is made, stored and brought there, and photons lost on
the way; errors of the measurement and of the turn, all of them put into ``purity``; that
mirrors and beam splitters alone tell
only three classes of the four results apart (Wikipedia, "Bell state"); everything
of a real atom but the two states. It moves one qubit, not an atom.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Vector = tuple[float, float, float]

#: What the two bits say, in the order of :data:`TURNS`: Φ⁺, Φ⁻, Ψ⁺, Ψ⁻.
BITS = ("00", "01", "10", "11")
#: The turn each asks for, as signs on the arrow's x, y and z: none, then half a turn about z, x and y.
TURNS: tuple[Vector, ...] = ((1.0, 1.0, 1.0), (-1.0, -1.0, 1.0), (1.0, -1.0, -1.0), (-1.0, 1.0, -1.0))
#: The most that measuring and phoning gives on average over all directions.
CLASSICAL = 2 / 3
#: Light in empty space, m/s, exact.
LIGHT_M_S = 299_792_458.0
#: The sliders' ends, and the most atoms the page sends.
MOST_TILT_DEG = 180.0
MOST_TURN_DEG = 360.0
NEAREST_KM = 10.0
FARTHEST_KM = 1400.0
MOST_ATOMS = 10_000
#: The page's first seed: the year of the proposal.
EXHIBIT_SEED = 1993
#: Fidelities measured: beryllium ions (Barrett et al. 2004), calcium ions (Riebe et al. 2004), photons sent up to a
#: satellite (Ren et al. 2017).
LABS = {"calcium": 0.75, "beryllium": 0.78, "satellite": 0.80}

#: The four Bell states' amplitudes, first atom down, second across: Φ⁺, Φ⁻, Ψ⁺, Ψ⁻.
_R = math.sqrt(0.5)
_BELL = (
    ((_R, 0.0), (0.0, _R)),
    ((_R, 0.0), (0.0, -_R)),
    ((0.0, _R), (_R, 0.0)),
    ((0.0, _R), (-_R, 0.0)),
)

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_DRAWS = 2


@dataclass(frozen=True)
class Sending:
    """What is sent and over what: atom 1's arrow, the pair, the way, the call."""

    #: The arrow's tilt from the upright, and its turn about it, degrees.
    tilt_deg: float = 60.0
    turn_deg: float = 40.0
    #: The entangled pair's weight, the rest noise.
    purity: float = 1.0
    #: From here to there, km.
    distance_km: float = 143.0
    #: ``call`` or ``silent``.
    phone: str = "call"


@dataclass(frozen=True)
class Outcome:
    """One of the four results: its chance, and atom 3's arrow before and after the turn it asks for."""

    chance: float
    before: Vector
    after: Vector


@dataclass(frozen=True)
class TeleportationFigures:
    """What the page reads off a sending before an atom goes."""

    outcomes: tuple[Outcome, Outcome, Outcome, Outcome]
    #: Atom 3's arrow for one who has heard nothing: the four before the turn, by their chances.
    unheard: Vector
    #: The fidelity with the call and without it, and the one this sending has.
    called: float
    silent: float
    fidelity: float
    #: The least time the call takes, ms.
    call_ms: float


@dataclass(frozen=True)
class Attempt:
    """One atom: which of the four results came, and whether atom 3 answered as atom 1 would have."""

    result: int
    same: bool


@dataclass(frozen=True)
class Tally:
    """Many atoms: how often each result came, and how many answered the same."""

    results: tuple[int, int, int, int]
    same: int


def _checked(sending: Sending) -> None:
    if not 0 <= sending.tilt_deg <= MOST_TILT_DEG:
        raise ValueError(f"the arrow is tilted by 0 to {MOST_TILT_DEG:.0f} degrees")
    if not 0 <= sending.turn_deg <= MOST_TURN_DEG:
        raise ValueError(f"the arrow is turned by 0 to {MOST_TURN_DEG:.0f} degrees")
    if not 0 <= sending.purity <= 1:
        raise ValueError("a pair's purity is a share, 0 to 1")
    if not NEAREST_KM <= sending.distance_km <= FARTHEST_KM:
        raise ValueError(f"the way is {NEAREST_KM:.0f} to {FARTHEST_KM:.0f} km")
    if sending.phone not in ("call", "silent"):
        raise ValueError("the phone is one of call, silent")


def _whole(value: int, low: int, high: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{what} is a whole number from {low} to {high}")


def arrow(tilt_deg: float, turn_deg: float) -> Vector:
    """The state's arrow on the sphere, of length 1."""
    tilt, turn = tilt_deg * math.pi / 180, turn_deg * math.pi / 180
    return (math.sin(tilt) * math.cos(turn), math.sin(tilt) * math.sin(turn), math.cos(tilt))


def _projected(tilt_deg: float, turn_deg: float, result: int, pair: int) -> tuple[float, Vector]:
    """Atoms 1 and 2 found in the Bell state ``result`` when 2 and 3 were in ``pair``: the
    chance of it, and atom 3's arrow times that chance."""
    tilt, turn = tilt_deg * math.pi / 180, turn_deg * math.pi / 180
    beta = math.sin(tilt / 2)
    real = (math.cos(tilt / 2), beta * math.cos(turn))
    imaginary = (0.0, beta * math.sin(turn))
    re = [0.0, 0.0]
    im = [0.0, 0.0]
    for third in (0, 1):
        for first in (0, 1):
            for second in (0, 1):
                weight = _BELL[result][first][second] * _BELL[pair][second][third]
                re[third] += weight * real[first]
                im[third] += weight * imaginary[first]
    up = re[0] * re[0] + im[0] * im[0]
    down = re[1] * re[1] + im[1] * im[1]
    along_x = 2 * (re[0] * re[1] + im[0] * im[1])
    along_y = 2 * (re[0] * im[1] - im[0] * re[1])
    return up + down, (along_x, along_y, up - down)


def _outcome(sending: Sending, result: int) -> Outcome:
    others = (1 - sending.purity) / 4
    chance = 0.0
    sums = [0.0, 0.0, 0.0]
    for pair in range(4):
        weight = sending.purity + others if pair == 0 else others
        share, vector = _projected(sending.tilt_deg, sending.turn_deg, result, pair)
        chance += weight * share
        for axis in range(3):
            sums[axis] += weight * vector[axis]
    before = (sums[0] / chance, sums[1] / chance, sums[2] / chance)
    signs = TURNS[result]
    after = (signs[0] * before[0], signs[1] * before[1], signs[2] * before[2])
    return Outcome(chance=chance, before=before, after=after)


def _match(sent: Vector, there: Vector) -> float:
    return (1 + sent[0] * there[0] + sent[1] * there[1] + sent[2] * there[2]) / 2


def figures(sending: Sending) -> TeleportationFigures:
    """The page's figures for a sending."""
    _checked(sending)
    sent = arrow(sending.tilt_deg, sending.turn_deg)
    four = (_outcome(sending, 0), _outcome(sending, 1), _outcome(sending, 2), _outcome(sending, 3))
    called = sum(o.chance * _match(sent, o.after) for o in four)
    silent = sum(o.chance * _match(sent, o.before) for o in four)
    return TeleportationFigures(
        outcomes=four,
        unheard=(
            sum(o.chance * o.before[0] for o in four),
            sum(o.chance * o.before[1] for o in four),
            sum(o.chance * o.before[2] for o in four),
        ),
        called=called,
        silent=silent,
        fidelity=called if sending.phone == "call" else silent,
        call_ms=sending.distance_km * 1000 / LIGHT_M_S * 1000,
    )


def measured_fidelity(tilt_deg: float) -> float:
    """The fidelity if atom 1 is only measured along the upright and the answer phoned: on
    average over the two answers, for an arrow tilted by ``tilt_deg``."""
    return (1 + math.cos(tilt_deg * math.pi / 180) ** 2) / 2


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _sent(chances: list[tuple[float, float]], seed: int, index: int) -> Attempt:
    """Atom ``index``: the result, then the answer; ``chances`` holds each result's own and its match's."""
    left = _draw(seed, _DRAWS * index)
    result = 0
    while result < 3 and left >= chances[result][0]:
        left -= chances[result][0]
        result += 1
    return Attempt(result=result, same=_draw(seed, _DRAWS * index + 1) < chances[result][1])


def _chances(sending: Sending) -> list[tuple[float, float]]:
    sent = arrow(sending.tilt_deg, sending.turn_deg)
    called = sending.phone == "call"
    # A match certain but for rounding is certain: else one atom in many millions of millions fails.
    return [
        (o.chance, round(_match(sent, o.after if called else o.before), 12))
        for o in (_outcome(sending, result) for result in range(4))
    ]


def attempt(sending: Sending, seed: int, index: int) -> Attempt:
    """Atom ``index`` (from 0) of the sending drawn from ``seed``."""
    _checked(sending)
    _whole(seed, 0, _MASK, "a seed")
    _whole(index, 0, MOST_ATOMS - 1, "an atom")
    return _sent(_chances(sending), seed, index)


def tally(sending: Sending, seed: int, atoms: int) -> Tally:
    """The first ``atoms`` atoms of the sending drawn from ``seed``, counted."""
    _checked(sending)
    _whole(seed, 0, _MASK, "a seed")
    _whole(atoms, 0, MOST_ATOMS, "the atoms")
    chances = _chances(sending)
    results = [0, 0, 0, 0]
    same = 0
    for index in range(atoms):
        one = _sent(chances, seed, index)
        results[one.result] += 1
        same += one.same
    return Tally(results=(results[0], results[1], results[2], results[3]), same=same)
