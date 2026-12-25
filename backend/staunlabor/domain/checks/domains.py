"""Iron's hidden magnets, checked: how far a chain of domains has turned at a field, against the exact solution of Dhar,
Shukla and Sethna; the nail that finds its old state again, domain by domain (Sethna et al. 1993); the nail without dirt,
which turns over in one jump at the field its corners give way at (derived); the grip, which widens the loop by itself
(derived); and the full magnetisation of iron from Crangle and Goodman's measurement.

The exact solution is for chains without ends, the average over all of them. The case takes 400 short chains, a nail one
domain wide, and counts their middles, ten domains from either end; 20,800 domains leave a scatter of about a hundredth,
which is what its tolerance allows. "Set it up" sets the first of the chains. The rule of the model holds for any grid,
so a chain tests the same program as the nail.

There is no route: the page draws the browser port (``simulate/domains.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import magnetic_domains as engine

_CRACKLING = Source(
    cite="J. P. Sethna, K. A. Dahmen, C. R. Myers, “Crackling noise”, Nature 410 (2001) 242, arXiv:cond-mat/0102091, p. 7",
    url="https://arxiv.org/abs/cond-mat/0102091",
    quote="The net force on our domain is thus Force on domain i = H(t) + ∑j J Sj + hi. The domains in our model all "
    "start pointing down (-1), and flip up as soon as the net force on them becomes positive. This can occur either "
    "because H(t) increases sufficiently (spawning a new avalanche), or because one of their neighbors flipped up, "
    "kicking them over (propagating an existing avalanche).",
)
_BETHE = Source(
    cite="D. Dhar, P. Shukla, J. P. Sethna, “Zero-temperature hysteresis in random-field Ising model on a Bethe "
    "lattice”, J. Phys. A 30 (1997) 5259, arXiv:cond-mat/9611028, eqs. (5), (7) and (8)",
    url="https://arxiv.org/abs/cond-mat/9611028",
    quote="ps(h) = Prob that local field ≥ −h + zJ − 2sJ … For large r ≪ n, Pr tend to a fixed point P⋆ given by the "
    "self-consistent equation P⋆ = Σ(r=0…z−1) C(z−1, r) P⋆^r (1 − P⋆)^(z−1−r) pr(h) … Prob(SO = +1) = Σ(r=0…z) C(z, r) "
    "P⋆^r (1 − P⋆)^(z−r) pr(h)",
)
_RETURN = Source(
    cite="J. P. Sethna, K. Dahmen, S. Kartha, J. A. Krumhansl, B. W. Roberts, J. D. Shore, “Hysteresis and "
    "hierarchies”, Phys. Rev. Lett. 70 (1993) 3347, arXiv:cond-mat/9210018",
    url="https://arxiv.org/abs/cond-mat/9210018",
    quote="If the field H is made to backtrack from HB to HC, when it returns to HB the system returns precisely to the "
    "same state from which it left the outer loop, it remembers the former state.",
)
_PINNED = Source(
    cite="Wikipedia, “Magnetic domain”, §“Magnetized” states",
    url="https://en.wikipedia.org/wiki/Magnetic_domain",
    quote='due to a phenomenon where the domain walls become "pinned" to defects in the crystal lattice they can be '
    "local minimums of the energy, and therefore can be very stable.",
)
_MEASURED = Source(
    cite="J. Crangle, G. M. Goodman, “The magnetization of pure iron and nickel”, Proc. R. Soc. Lond. A 321 (1971) 477, "
    "abstract",
    url="https://doi.org/10.1098/rspa.1971.0044",
    quote="The saturation magnetizations of very pure iron and nickel have been measured absolutely by a force method at "
    "room temperature. The values are 217.6 and 55.1 emu/g (217.6 and 55.1 J T-1 kg-1) respectively.",
)
_DENSITY = Source(
    cite="Wikipedia, “Iron”, infobox",
    url="https://en.wikipedia.org/wiki/Iron",
    quote="Density (at 20° C) 7.874 g/cm3",
)

_PAGE = engine.Nail()
#: The chains: one domain wide, their own fields spread by J, looked at with the coil's field at J.
_CHAIN = replace(_PAGE, rows=1, spread=1.0, seed=0)
_CHAINS = 400
_AT = 1.0
#: Far from the ends: the domains counted.
_MIDDLE = slice(10, 62)
_CLEAN = replace(_PAGE, spread=0.0, grip=1.5)
_STEEL = replace(_PAGE, grip=1.5)


def _exact_turned() -> float:
    """Dhar, Shukla and Sethna's equations for two neighbours, by hand: the share that points along the field."""
    p = [0.5 * math.erfc((-_AT + (2 - 2 * s) * 1.0) / math.sqrt(2)) for s in range(3)]
    # P = (1 − P)·p0 + P·p1, a straight line's fixed point.
    fixed = p[0] / (1 - p[1] + p[0])
    return (1 - fixed) ** 2 * p[0] + 2 * fixed * (1 - fixed) * p[1] + fixed**2 * p[2]


def _chains_turned() -> float:
    up = count = 0
    for seed in range(_CHAINS):
        nail = replace(_CHAIN, seed=seed)
        start = (-1,) * nail.cols
        regions, _ = engine.drive(nail, engine.own_fields(nail), start, -engine.FAR, _AT)
        up += sum(s > 0 for s in regions[_MIDDLE])
        count += len(regions[_MIDDLE])
    return up / count


def _found_again() -> float:
    """The share of domains that point as before, after the field went from 1 back to −0.5 and to 1 again."""
    own = engine.own_fields(_PAGE)
    before, _ = engine.drive(_PAGE, own, (-1,) * len(own), -engine.FAR, 1.0)
    back, _ = engine.drive(_PAGE, own, before, 1.0, -0.5)
    again, _ = engine.drive(_PAGE, own, back, -0.5, 1.0)
    return sum(a == b for a, b in zip(before, again, strict=True)) / len(own)


def _full_t() -> float:
    own = engine.own_fields(_PAGE)
    # As on the page: from the nail that was heated and cooled without a field.
    cooled = engine.heated(_PAGE, own, 0.0, 1)
    regions, _ = engine.drive(_PAGE, own, cooled, 0.0, engine.FAR)
    return engine.magnetisation(regions) * engine.FULL_T


CASES = (
    Case(
        key="chain",
        unit="",
        expected=_exact_turned,
        measured=_chains_turned,
        tolerance=0.02,
        sources=(_BETHE, _CRACKLING),
        setting={**asdict(_CHAIN), "field": _AT},
    ),
    Case(
        key="again",
        unit="",
        expected=lambda: 1.0,
        measured=_found_again,
        tolerance=1e-12,
        sources=(_RETURN,),
        setting={**asdict(_PAGE), "field": 1.0},
    ),
    Case(
        key="corner",
        unit="",
        # A corner has two neighbours against it: 2·J + K.
        expected=lambda: 2 * 1.0 + 1.5,
        measured=lambda: engine.loop(_CLEAN).coercivity,
        tolerance=1e-9,
        sources=(_CRACKLING,),
        setting={**asdict(_CLEAN), "field": 3.5},
        derived=True,
    ),
    Case(
        key="grip",
        unit="",
        expected=lambda: 1.5,
        measured=lambda: engine.loop(_STEEL).coercivity - engine.loop(_PAGE).coercivity,
        tolerance=1e-9,
        sources=(_CRACKLING, _PINNED),
        setting={**asdict(_STEEL), "field": 0.0},
        derived=True,
    ),
    Case(
        key="full",
        unit="T",
        # μ₀·σ·ρ, with μ₀ = 4π·10⁻⁷ T·m/A.
        expected=lambda: 4 * math.pi * 1e-7 * 217.6 * 7874,
        measured=_full_t,
        tolerance=1e-9,
        sources=(_MEASURED, _DENSITY),
        setting={**asdict(_PAGE), "field": 6.0},
    ),
)
