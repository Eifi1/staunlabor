"""Up or down, never between, checked: how far apart the two lines of 1922 stood; the speeds of
the atoms in the beam; the same question asked twice, and asked once more after a sideways one;
the share that a magnet turned by 60° still finds with its arrow; and how many little arrows
would have landed in the middle (derived).

Gerlach and Stern's paper was read in Martin Bauer's translation, their apparatus' data in
Friedrich and Herschbach's account; the Feynman Lectures stand behind a bot check and were not
read. The expected values are worked by hand from the sources' numbers and formulas, never taken
from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stern_gerlach as engine

_ACCOUNT = "B. Friedrich, D. Herschbach, “Stern and Gerlach: How a Bad Cigar Helped Reorient Atomic Physics”"
_URL_ACCOUNT = "https://physicstoday.aip.org/features/stern-and-gerlach-how-a-bad-cigar-helped-reorient-atomic-physics"
_URL_WIKI = "https://en.wikipedia.org/wiki/Stern%E2%80%93Gerlach_experiment"

_PLATE = Source(
    cite="W. Gerlach, O. Stern, “Der experimentelle Nachweis der Richtungsquantelung im Magnetfeld”, Z. Phys. 9 "
    "(1922), p. 349, translated by M. Bauer (arXiv:2301.11343)",
    url="https://arxiv.org/abs/2301.11343",
    quote="The dimensions of the original were measured in a microscope: Length 1.1 mm, width a 0.11 mm, width b "
    "0.20 mm. … The atomic beam splits into two discrete beams in a magnetic field. We found no evidence for "
    "non-deflected atoms.",
)
_APPARATUS = Source(
    cite=f"{_ACCOUNT}, Physics Today 56(12) (2003), p. 53",
    url=_URL_ACCOUNT,
    quote="a beam of silver atoms (produced by effusion of metallic vapor from an oven heated to 1000°C) was "
    "collimated by two narrow slits (0.03 mm wide) and traversed a deflecting magnet 3.5 cm long with field strength "
    "about 0.1 tesla and gradient 10 tesla/cm. The splitting of the silver beam achieved was only 0.2 mm.",
)
_BEAM = Source(
    cite="F. Mostafaeipour et al., “Simulation of atom trajectories in the original Stern–Gerlach experiment” "
    "(arXiv:2408.14530), §Discussion",
    url="https://arxiv.org/abs/2408.14530",
    quote="By using the modified Maxwell's velocity distribution for atomic beams (where atoms with higher velocities "
    "have a higher probability of entering the atomic beam) for a given temperature, the root-mean-squared velocity, "
    "v_rms = √(4k_bT/m), is found … The original SGE reports a temperature of 1323 K",
)
_TWICE = Source(
    cite="Wikipedia, “Stern–Gerlach experiment”, §Sequential experiments, Experiment 1",
    url=_URL_WIKI,
    quote="when a second, identical, S-G apparatus is placed at the exit of the first apparatus, only z+ is seen in "
    "the output of the second apparatus.",
)
_RESET = Source(
    cite="Wikipedia, “Stern–Gerlach experiment”, §Sequential experiments, Experiment 3",
    url=_URL_WIKI,
    quote="The output of the third apparatus which measures the deflection on the z axis again shows an output of z- "
    "as well as z+. … the x measurement “makes a clean slate” of the z+ output.",
)
_RIGHT_ANGLE = Source(
    cite="T. E. Phipps, O. Stern 1932, translated in H. Schmidt-Böcking et al., “The Stern-Gerlach Experiment "
    "Revisited”, Eur. Phys. J. H 41 (2016), p. 327 (arXiv:1609.09311)",
    url="https://arxiv.org/abs/1609.09311",
    quote="The result was that part of the atoms align parallel, part anti-parallel, e.g. in the case of a right angle "
    "between the two field directions, one half parallel, the other half anti-parallel.",
)
_BLOCH = Source(
    cite="Wikipedia, “Bloch sphere”",
    url="https://en.wikipedia.org/wiki/Bloch_sphere",
    quote="With z = cos θ, the probability of finding the state |0⟩ in a measurement in the standard basis depends "
    "linearly on the height: |⟨0|ψ⟩|² = cos²(θ/2) = (1+z)/2.",
)
_CLASSICAL = Source(
    cite=f"{_ACCOUNT}, Physics Today 56(12) (2003), p. 53",
    url=_URL_ACCOUNT,
    quote="Classical mechanics, in contrast, predicted that the atomic magnets would precess in the field but remain "
    "randomly oriented, so the deflections would only broaden (but not split) the beam.",
)

#: The sources' numbers, written out again: μ_B, k, silver's mass, 1000 °C.
_MU = 9.2740100783e-24
_K = 1.380649e-23
_SILVER = 107.8682 * 1.66053906660e-27
#: 1323 K on the oven's scale.
_OVEN_C = 1323 - 273.15
_ATOMS = 20_000


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one magnet upright, 1922's oven and gradient, and what
    the case changes."""
    out: dict[str, float | str] = {
        "magnets": 1,
        "first_deg": 0.0,
        "second_deg": 90.0,
        "third_deg": 0.0,
        "kind": "atoms",
        "gradient_t_cm": 10.0,
        "oven_c": 1000.0,
    }
    out.update(values)
    return out


def _beam_rms() -> float:
    flights = engine.burst(engine.Setup(oven_c=_OVEN_C), _ATOMS, engine.EXHIBIT_SEED)
    return math.sqrt(sum(f.speed_m_s**2 for f in flights) / len(flights))


def _at_last(second_deg: float, up: bool) -> float:
    """Of the atoms that reach the last of three magnets, upright as the first, the share that
    leaves it with (or against) its arrow, counted."""
    flights = engine.burst(engine.Setup(magnets=3, second_deg=second_deg), _ATOMS, engine.EXHIBIT_SEED)
    reached = [f.up for f in flights if f.magnet == 3]
    return sum(answer is up for answer in reached) / len(reached)


def _arrows_by_hand() -> float:
    """The mean of ``e^(−a·c)`` over ten thousand slants ``c`` between 0 and 1."""
    a = _MU * 1000 * 0.035**2 / (4 * _K * 1273.15) / 0.06e-3
    return sum(math.exp(-a * (i + 0.5) / 10_000) for i in range(10_000)) / 10_000


CASES: tuple[Case, ...] = (
    Case(
        key="split",
        unit="mm",
        expected=lambda: 0.20,
        measured=lambda: engine.figures(engine.Setup()).split_mm,
        # One gradient everywhere, one speed for the beam: with the root-mean-square speed it is 0.16 mm.
        tolerance=0.25,
        sources=(_PLATE, _APPARATUS),
        setting=_setting(),
    ),
    Case(
        key="speed",
        unit="m/s",
        # √(4 · 1.380649e-23 · 1323/1.79119e-25) = 638.7 m/s.
        expected=lambda: math.sqrt(4 * _K * 1323 / _SILVER),
        measured=_beam_rms,
        # Twenty thousand atoms drawn: their mean scatters by a quarter of a per cent.
        tolerance=0.01,
        sources=(_BEAM,),
        setting=_setting(oven_c=_OVEN_C),
    ),
    Case(
        key="again",
        unit="",
        # Asked the same once more: all of them.
        expected=lambda: 1.0,
        measured=lambda: _at_last(0.0, up=True),
        tolerance=1e-12,
        sources=(_TWICE,),
        setting=_setting(magnets=3, second_deg=0.0),
    ),
    Case(
        key="sideways",
        unit="",
        # Asked sideways in between: one half comes out against the arrow.
        expected=lambda: 0.5,
        measured=lambda: _at_last(90.0, up=False),
        # Some five thousand atoms reach the last magnet: 1.4 % is one standard deviation.
        tolerance=0.05,
        sources=(_RESET, _RIGHT_ANGLE),
        setting=_setting(magnets=3),
    ),
    Case(
        key="angle",
        unit="",
        # (1 + cos 60°)/2 = 0.75.
        expected=lambda: 0.75,
        measured=lambda: engine.figures(engine.Setup(magnets=2, second_deg=60.0)).shares[1],
        tolerance=1e-12,
        sources=(_BLOCH,),
        setting=_setting(magnets=2, second_deg=60.0),
    ),
    Case(
        key="arrows",
        unit="",
        # a = 0.16158/0.06 = 2.693: (1 − e^(−a))/a = 0.3462.
        expected=_arrows_by_hand,
        measured=lambda: engine.figures(engine.Setup(kind="arrows")).arrows_middle,
        tolerance=1e-6,
        sources=(_CLASSICAL,),
        setting=_setting(kind="arrows"),
        derived=True,
    ),
)
