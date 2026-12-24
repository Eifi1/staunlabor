"""Reckoning with switches: two binary numbers of four places set on eight
switches and added by gates that know no number, only whether a wire is on.

**One place** (:data:`BUILDS`). A half adder joins two wires, ``x = a ⊕ b``,
``g = a·b``, so that ``a + b = 2·g + x``; a second one adds the carry that
comes in, ``s = x ⊕ c``, ``t = x·c``, and an OR passes the carry on,
``c' = g + t`` (English Wikipedia, "Adder (electronics)": "A full adder can
also be constructed from two half adders …"). So ``a + b + c = 2·c' + s``: the
place counts how many of its three wires are on, 0 to 3, and writes the count
in binary. C. E. Shannon says the same in his thesis of 1937 (*A Symbolic
Analysis of Relay and Switching Circuits*, MIT, pp. 59–61, "Electric Adder to
the Base Two", read as page images): the sum digit is one if just one of the
three is one or all three are, the carry if two or three are. ``"nand"`` is
the same place from nine NAND gates and nothing else (Wikipedia, ibid. and
"NAND logic").

**The row** (:func:`step`, :func:`run`). The places stand side by side, each
place's carry the next one's third wire: a ripple-carry adder. Every gate takes
one step of time: after a step its output is what its inputs were before it.
From any state the row comes to rest, since no wire leads back; on the way the
lamps show numbers that are no sum of anything. With five gates a place, along
the longest path from a switch to a lamp stand ``2·n + 1`` gates (Wikipedia:
``(2n + 1)·D``, 65 for 32 places), so no change of the switches takes longer;
:func:`longest_way` is a change that does take that long. Nine NAND a place take
more, 12 steps for four places against 9.

**What four lamps can say** (:func:`figures`). Without the last carry the row
counts modulo ``2ⁿ``: ``A + B + c₀ = 2ⁿ·cₙ + S``. Read as two's complement
(Wikipedia, "Two's complement") the highest place counts ``−2ⁿ⁻¹``, 1111 is
−1, and ``−B`` is ``B`` with every switch flipped, plus one: the same row takes
away. The last carry then says nothing; the sum does not fit when the true one
is under ``−2ⁿ⁻¹`` or over ``2ⁿ⁻¹ − 1``.

**How far a carry runs** (:func:`carry_runs`, :func:`mean_longest`). A carry
begins at a place where both digits are 1 and runs on through every place
where just one is. Over all pairs of ``n``-place numbers the longest such run
is on average ``aₙ = Σ pₙ(v)`` places long, with ``pₙ(v) = pₙ₋₁(v) +
(1 − pₙ₋ᵥ(v))/2ᵛ⁺¹`` (nought where ``v > n``) and, from two places on, no more
than ``log₂ n`` (A. W. Burks, H. H. Goldstine,
J. von Neumann, *Preliminary discussion of the logical design of an electronic
computing instrument*, 1946, §5.6; for the 40 places of their machine they give
4.62). Two numbers are drawn with Mulberry32 (written again here, as in the
other exhibits, so a change there unchecks nothing here).

**Leibniz's sums** (*Explication de l'arithmétique binaire*, Mémoires de
l'Académie royale des sciences, 1703, pp. 85–89, read as page images): 6 + 7,
5 + 11 and 14 + 17 in binary, the carries dotted beneath. The page opens with
his first, 110 + 111 = 1101 (:class:`Switches`).

**What it leaves out.** Voltages, and that gates differ in how long they take;
the ways round the ripple (carry look-ahead, carry select) that real
processors use; the clock that waits until the lamps are right; subtraction's
own gates; multiplication; relays' inductance and bounce.
"""

from __future__ import annotations

from dataclasses import dataclass

#: The exhibit's places: four switches a number.
PLACES = 4
#: The widest row the second card shows.
MOST_WIDTH = 64
#: The second card's start: the 40 places Burks, Goldstine and von Neumann planned, and the year of their report.
EXHIBIT_WIDTH = 40
EXHIBIT_SEED = 1946

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

#: Binary digits, the ones first (place 0 counts 1, place 1 counts 2, place 2 counts 4 …).
Bits = tuple[int, ...]
#: Every gate's output, a tuple a place.
State = tuple[Bits, ...]


@dataclass(frozen=True)
class Gate:
    #: "xor", "and", "or" or "nand".
    kind: str
    #: What its two inputs hang on: "a", "b", "c" (the carry that comes in), or an earlier gate's name.
    first: str
    second: str


@dataclass(frozen=True)
class Build:
    #: The gates of one place by their names, each after those it hangs on.
    gates: dict[str, Gate]
    #: The gate that drives the lamp, and the one that carries to the next place.
    sum: str
    carry: str


#: One place, from five gates of three kinds, or from nine NAND gates.
BUILDS: dict[str, Build] = {
    "five": Build(
        {
            "x": Gate("xor", "a", "b"),
            "g": Gate("and", "a", "b"),
            "s": Gate("xor", "x", "c"),
            "t": Gate("and", "x", "c"),
            "o": Gate("or", "g", "t"),
        },
        "s",
        "o",
    ),
    "nand": Build(
        {
            "n1": Gate("nand", "a", "b"),
            "n2": Gate("nand", "a", "n1"),
            "n3": Gate("nand", "n1", "b"),
            "n4": Gate("nand", "n2", "n3"),
            "n5": Gate("nand", "n4", "c"),
            "n6": Gate("nand", "n4", "n5"),
            "n7": Gate("nand", "n5", "c"),
            "n8": Gate("nand", "n6", "n7"),
            "n9": Gate("nand", "n1", "n5"),
        },
        "n8",
        "n9",
    ),
}


def _whole(value: int, least: int, most: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not least <= value <= most:
        raise ValueError(f"{what}: a whole number from {least} to {most}")


def _build(build: str) -> Build:
    if build not in BUILDS:
        raise ValueError("a place is built of five gates or of nand")
    return BUILDS[build]


@dataclass(frozen=True)
class Switches:
    """The eight switches as two numbers, and the ninth: a carry into the ones."""

    a: int = 6
    b: int = 7
    #: c₀: one more, 1 or 0.
    one: int = 0

    def __post_init__(self) -> None:
        _whole(self.a, 0, 2**PLACES - 1, "the first number")
        _whole(self.b, 0, 2**PLACES - 1, "the second number")
        _whole(self.one, 0, 1, "the ninth switch")


def digits(value: int, width: int) -> Bits:
    """``value`` in binary, ``width`` places, the ones first."""
    _whole(width, 1, MOST_WIDTH, "the places")
    _whole(value, 0, 2**width - 1, "the number")
    return tuple((value >> j) & 1 for j in range(width))


def number(bits: Bits) -> int:
    """``Σ bⱼ·2ʲ``."""
    return sum(bit << j for j, bit in enumerate(bits))


def signed(bits: Bits) -> int:
    """The same digits as two's complement: the highest place counts ``−2ⁿ⁻¹``."""
    return number(bits) - (bits[-1] << len(bits))


def gate(kind: str, u: int, v: int) -> int:
    """One gate: 1 where it lets current through."""
    if kind == "xor":
        return u ^ v
    if kind == "and":
        return u & v
    if kind == "or":
        return u | v
    if kind == "nand":
        return 1 - (u & v)
    raise ValueError(f"no gate is called {kind}")


def _place(build: Build, wires: dict[str, int]) -> Bits:
    """The place's gates as the wires ``a``, ``b``, ``c`` and its own gates' outputs drive them."""
    return tuple(gate(g.kind, wires[g.first], wires[g.second]) for g in build.gates.values())


def _pair(a: Bits, b: Bits, one: int) -> None:
    if len(a) != len(b) or not 1 <= len(a) <= MOST_WIDTH or {*a, *b, one} - {0, 1}:
        raise ValueError(f"two numbers of the same 1 to {MOST_WIDTH} places, each digit 0 or 1")


def settled(build: str, a: Bits, b: Bits, one: int) -> State:
    """Every gate at rest with these switches: place after place, the carry handed on."""
    made = _build(build)
    _pair(a, b, one)
    out, carry = [], one
    for u, v in zip(a, b, strict=True):
        wires = {"a": u, "b": v, "c": carry}
        for name, g in made.gates.items():
            wires[name] = gate(g.kind, wires[g.first], wires[g.second])
        out.append(tuple(wires[name] for name in made.gates))
        carry = wires[made.carry]
    return tuple(out)


def step(build: str, state: State, a: Bits, b: Bits, one: int) -> State:
    """One step of time: every gate at once takes what its inputs were."""
    made = _build(build)
    _pair(a, b, one)
    carries = (one, *carries_of(build, state)[:-1])
    return tuple(
        _place(made, {"a": u, "b": v, "c": c, **dict(zip(made.gates, gates, strict=True))})
        for u, v, c, gates in zip(a, b, carries, state, strict=True)
    )


def run(build: str, state: State, a: Bits, b: Bits, one: int) -> tuple[State, ...]:
    """The states after each step, until nothing changes any more; none if the row is at rest."""
    out, now = [], state
    while (then := step(build, now, a, b, one)) != now:
        out.append(then)
        now = then
    return tuple(out)


def _wire(build: str, state: State, which: str) -> Bits:
    index = list(_build(build).gates).index(which)
    return tuple(place[index] for place in state)


def sums_of(build: str, state: State) -> Bits:
    """What the lamps under the places show."""
    return _wire(build, state, _build(build).sum)


def carries_of(build: str, state: State) -> Bits:
    """``c₁ … cₙ``: the carry each place hands on, the last one the lamp of its own."""
    return _wire(build, state, _build(build).carry)


@dataclass(frozen=True)
class Figures:
    #: A + B + c₀, and what the four lamps show, without the last carry and with it.
    total: int
    shown: int
    with_carry: int
    carries: Bits
    #: The same switches and lamps read as two's complement: A, B, their sum, what the lamps show.
    signed_a: int
    signed_b: int
    signed_total: int
    signed_shown: int


def figures(switches: Switches) -> Figures:
    """The page's row at rest, read both ways."""
    a, b = digits(switches.a, PLACES), digits(switches.b, PLACES)
    state = settled("five", a, b, switches.one)
    lamps, carries = sums_of("five", state), carries_of("five", state)
    return Figures(
        total=switches.a + switches.b + switches.one,
        shown=number(lamps),
        with_carry=number((*lamps, carries[-1])),
        carries=carries,
        signed_a=signed(a),
        signed_b=signed(b),
        signed_total=signed(a) + signed(b) + switches.one,
        signed_shown=signed(lamps),
    )


def way(build: str, before: Switches, after: Switches) -> tuple[int, ...]:
    """From rest with ``before`` to rest with ``after``: what the five lamps
    show after every step; as many steps as entries."""
    start = settled(build, digits(before.a, PLACES), digits(before.b, PLACES), before.one)
    states = run(build, start, digits(after.a, PLACES), digits(after.b, PLACES), after.one)
    return tuple(number((*sums_of(build, s), carries_of(build, s)[-1])) for s in states)


# ── wider rows ───────────────────────────────────────────────────────────────


def worst_steps(width: int) -> int:
    """``2·n + 1``: the gates on the longest path of a row of five-gate places."""
    _whole(width, 1, MOST_WIDTH, "the places")
    return 2 * width + 1


def longest_way(width: int) -> int:
    """The steps after the slowest change there is: all of A on but its ones,
    the ninth switch on, and now the ones flipped on, so a carry runs from the
    first switch to the last lamp."""
    ones, none = (1,) * width, (0,) * width
    start = settled("five", (0, *ones[1:]), none, 1)
    return len(run("five", start, ones, none, 1))


def draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


@dataclass(frozen=True)
class Run:
    #: The place where a carry begins (both digits 1) and how many places it goes on through, that one counted.
    start: int
    length: int


def carry_runs(a: Bits, b: Bits) -> tuple[Run, ...]:
    """Every carry sequence of the sum, the lowest first."""
    _pair(a, b, 0)
    out: list[Run] = []
    going = False
    for j, (u, v) in enumerate(zip(a, b, strict=True)):
        if u & v:
            out.append(Run(j, 1))
            going = True
        elif u ^ v and going:
            out[-1] = Run(out[-1].start, out[-1].length + 1)
        else:
            going = False
    return tuple(out)


def _at_least(width: int, v: int) -> float:
    """``pₙ(v)``: the chance that some carry goes ``v`` places or more."""
    p = [0.0] * (width + 1)
    for n in range(v, width + 1):
        p[n] = p[n - 1] + (1 - p[n - v]) / 2 ** (v + 1)
    return p[width]


def mean_longest(width: int) -> float:
    """``aₙ``: the longest carry sequence, averaged over all pairs of numbers."""
    _whole(width, 1, MOST_WIDTH, "the places")
    return sum(_at_least(width, v) for v in range(1, width + 1))


@dataclass(frozen=True)
class Wide:
    #: Two numbers drawn, the ones first, the lamps under them and the carries' runs.
    a: Bits
    b: Bits
    lamps: Bits
    last_carry: int
    runs: tuple[Run, ...]
    #: The longest of them, the average over all pairs, and the width itself, the worst.
    longest: int
    mean: float
    #: 2ⁿ − 1 in decimal digits (more than a browser's number holds), the gates of the row, its slowest change.
    largest: str
    gates: int
    steps: int


def wide(width: int, seed: int) -> Wide:
    """The second card: a row of ``width`` places and two numbers drawn from ``seed``."""
    _whole(width, 1, MOST_WIDTH, "the places")
    _whole(seed, 0, _MASK, "a seed")
    a = tuple(int(draw(seed, 2 * j) < 0.5) for j in range(width))
    b = tuple(int(draw(seed, 2 * j + 1) < 0.5) for j in range(width))
    state = settled("five", a, b, 0)
    runs = carry_runs(a, b)
    return Wide(
        a=a,
        b=b,
        lamps=sums_of("five", state),
        last_carry=carries_of("five", state)[-1],
        runs=runs,
        longest=max((r.length for r in runs), default=0),
        mean=mean_longest(width),
        largest=str(2**width - 1),
        gates=len(BUILDS["five"].gates) * width,
        steps=worst_steps(width),
    )
