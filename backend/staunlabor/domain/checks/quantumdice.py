"""The dice nobody can know, checked: the 10,000th number of Park and Miller's generator as the C++ standard states it;
NIST's two worked P-values for the first hundred binary digits of π; how many bits it takes until one seed in 4096 stands
alone (derived, counted here over the seeds); what von Neumann's trick keeps of an uneven mirror's bits; and the bets on
the photon's bits, half of which are won (derived).

The three statistical cases are means over many draws, held to three of their standard errors.
"""

from __future__ import annotations

from dataclasses import asdict, replace
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_random as engine

_NIST_URL = "https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-22r1a.pdf"
_NIST = (
    "A. Rukhin et al., “A Statistical Test Suite for Random and Pseudorandom Number Generators for Cryptographic "
    "Applications”, NIST Special Publication 800-22 Revision 1a (2010)"
)
_CPP = Source(
    cite="Working Draft, Programming Languages — C++, [rand.predef]",
    url="https://eel.is/c++draft/rand.predef",
    quote="using minstd_rand0 = linear_congruential_engine<uint_fast32_t, 16'807, 0, 2'147'483'647>; Required "
    "behavior: The 10000th consecutive invocation of a default-constructed object of type minstd_rand0 produces the "
    "value 1043618065.",
)
_LEHMER = Source(
    cite="Wikipedia, “Lehmer random number generator”",
    url="https://en.wikipedia.org/wiki/Lehmer_random_number_generator",
    quote="In 1988, Park and Miller suggested a Lehmer RNG with particular parameters m = 2^31 − 1 = 2,147,483,647 "
    "(a Mersenne prime M31) and a = 7^5 = 16,807 (a primitive root modulo M31), now known as MINSTD.",
)
_FREQUENCY = Source(
    cite=f"{_NIST}, 2.1.4 and 2.1.8",
    url=_NIST_URL,
    quote="Compute P-value = erfc(s_obs/√2), where erfc is the complementary error function […] (input) ε = "
    "11001001000011111101101010100010001000010110100011 00001000110100110001001100011001100010100010111000 (input) "
    "n = 100 (processing) S100 = -16 (processing) sobs = 1.6 (output) P-value = 0.109599",
)
_RUNS = Source(
    cite=f"{_NIST}, 2.3.8",
    url=_NIST_URL,
    quote="(input) ε = 11001001000011111101101010100010001000010110100011 "
    "00001000110100110001001100011001100010100010111000 (input) n = 100 (input) τ = 0.02 (processing) π = 0.42 "
    "(processing) Vn(obs) = 52 (output) P-value = 0.500798",
)
_NEUMANN = Source(
    cite="Wikipedia, “Bernoulli process”, Basic von Neumann extractor",
    url="https://en.wikipedia.org/wiki/Bernoulli_process",
    quote="if the bits are equal, discard; if the bits are not equal, output the first bit. […] On average the "
    "computation discards proportion p² + (1 − p)² of the input pairs (00 and 11)",
)
_SPLITTER = Source(
    cite="T. Jennewein, U. Achleitner, G. Weihs, H. Weinfurter and A. Zeilinger, “A Fast and Compact Quantum Random "
    "Number Generator”, Review of Scientific Instruments 71, 1675 (2000), section II",
    url="https://arxiv.org/abs/quant-ph/9912118",
    quote="For the case of the 50 : 50 beam splitter (BS), each individual photon coming from the light source and "
    "traveling through the beam splitter has, for itself, equal probability to be found in either output of the beam "
    "splitter. […] quantum theory predicts for both cases that the individual “decisions” are truly random and "
    "independent of each other.",
)

_PAGE = engine.Setup()
_PI = replace(_PAGE, source="pi", bits=100)
_SHORT = replace(_PAGE, seed_bits=12, bits=20)
_PHOTON = replace(_PAGE, source="photon", bits=200)
_BENT = replace(_PHOTON, through=0.7)
#: Every sixteenth seed of 4096, and a hundred draws of the photons.
_SEEDS = range(8, 4097, 16)
_DRAWS = range(100)


def _pi_bits() -> tuple[int, ...]:
    return tuple(turn.bit for turn in engine.watch(_PI)[:100])


def _alone_after() -> float:
    """``Σ_{n≥0} 1 − (1 − 2⁻ⁿ)^4095``, in fractions, until what is left is below 10⁻⁹."""
    total = Fraction(0)
    n = 0
    while True:
        term = 1 - (1 - Fraction(1, 2**n)) ** 4095
        total += term
        n += 1
        if term < Fraction(1, 10**9):
            return float(total)


def _alone_measured() -> float:
    """The bits after which the machine has one seed left, over every sixteenth seed."""
    total = 0
    for seed in _SEEDS:
        turns = engine.watch(replace(_SHORT, seed=seed))
        total += 1 + next(i for i, turn in enumerate(turns) if turn.left == 1)
    return total / len(_SEEDS)


def _kept_share() -> float:
    """The share of the pairs von Neumann's trick keeps, over a hundred draws."""
    kept = sum(engine.mirror(replace(_BENT, photon_seed=draw)).kept for draw in _DRAWS)
    return kept / (len(_DRAWS) * engine.MIRROR_BITS / 2)


def _won_share() -> float:
    """The share of bets won on the photon's bits, over a hundred draws; seeds of eight bits, for speed."""
    won = counted = 0
    for draw in _DRAWS:
        setup = replace(_PHOTON, seed_bits=8, seed=1, photon_seed=draw)
        shown = engine.figures(setup, engine.watch(setup))
        won += shown.won
        counted += shown.counted
    return won / counted


CASES: tuple[Case, ...] = (
    Case(
        key="minstd",
        unit="",
        expected=lambda: 1_043_618_065.0,
        measured=lambda: float(engine.number_at(1, 10_000)),
        # Whole numbers: equal or wrong.
        tolerance=1e-12,
        sources=(_CPP, _LEHMER),
        setting={**asdict(_PAGE), "seed": 1, "bits": 20},
    ),
    Case(
        key="frequency",
        unit="",
        expected=lambda: 0.109599,
        measured=lambda: engine.frequency_p(_pi_bits()),
        # Six printed decimals.
        tolerance=5e-6,
        sources=(_FREQUENCY,),
        setting=asdict(_PI),
    ),
    Case(
        key="runs",
        unit="",
        expected=lambda: 0.500798,
        measured=lambda: engine.runs_p(_pi_bits()),
        # Six printed decimals.
        tolerance=1e-6,
        sources=(_RUNS,),
        setting=asdict(_PI),
    ),
    Case(
        key="alone",
        unit="bit",
        expected=_alone_after,
        measured=_alone_measured,
        # The mean of 256 numbers that scatter by 1.9: three standard errors are 0.35 bits, 2.7 %.
        tolerance=0.027,
        sources=(_LEHMER,),
        setting=asdict(_SHORT),
        derived=True,
    ),
    Case(
        key="kept",
        unit="",
        # 1 − 0.7² − 0.3² = 0.42.
        expected=lambda: 1 - 0.7**2 - 0.3**2,
        measured=_kept_share,
        # A hundred thousand pairs: three standard errors are 0.0047, 1.1 %.
        tolerance=0.0111,
        sources=(_NEUMANN,),
        setting=asdict(_BENT),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=_won_share,
        # 16,700 bets: three standard errors are 0.0116, 2.3 %.
        tolerance=0.0233,
        sources=(_SPLITTER,),
        setting=asdict(_PHOTON),
        derived=True,
    ),
)
