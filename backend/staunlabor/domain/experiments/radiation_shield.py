"""What stops radiation: a plate in the way of alpha, beta and gamma rays, and how many
of each get through.

The exhibit (the page ``shielding``) sends the three kinds side by side at one plate: the
alphas of americium-241 (5.486 MeV), the betas of yttrium-90 (up to 2.28 MeV, the daughter
in every strontium-90 source) and the gammas of caesium-137 (0.662 MeV). The page's
question: what stops them? The first two have an end, the third only a half.

**Thickness as mass.** What counts is the mass a ray has to pass on each square centimetre,
``σ = ρx`` in g/cm².

**Alphas** (:func:`alpha_range_g`) lose their energy bit by bit to the atoms' electrons and
all stop at nearly one depth. The range is NIST's (ASTAR, projected range), read between its
5.0 and 5.5 MeV on logarithmic scales, for air, water, aluminium and lead. Paper is
cellulose, C₆H₁₀O₅, from NIST's ranges in hydrogen, graphite and oxygen, ``1/R = Σ wᵢ/Rᵢ``
(Bragg's additivity, made simple; it lies 2 % under ASTAR's own value for mylar and 4 %
under that for water, tested). Concrete, which ASTAR lacks, takes silicon dioxide's.

**Betas** (:func:`beta_per_g`, :func:`beta_range_g`) come with every energy up to a largest
one and are thrown from side to side, so they thin out from the start: nearly exponentially,
with ``15.2·Z^(4/3)/(A·E^1.485)`` cm²/g. The formula is Thümmel's; no source read writes it
out, but it reproduces all twelve values calculated from it in Table 1 of Ameen et al., J.
Zankoy Sulaimani A 16 (2014), to four digits (tested). At the range of the fastest,
``0.412·E^(1.265 − 0.0954·ln E)`` g/cm² (Katz and Penfold, Rev. Mod. Phys. 24 (1952) 28, for
aluminium), the model ends the few that are left, fewer than one in a hundred. That range is
used for all six materials.

**Gammas** (:func:`gamma_per_g`) lose nothing on the way until one single hit takes them out
of the beam: ``exp(−μx)``, NIST's attenuation coefficients (Hubbell and Seltzer) read between
two energies on logarithmic scales; paper from hydrogen, carbon and oxygen by NIST's mixture
rule. No thickness brings them to naught.

**One by one** (:func:`passed`). Each beta and each gamma draws its depth from a seed
(Mulberry32), so a count scatters round the curve as a counter's does.

**What it leaves out.** The air between source, plate and counter, which on its own ends an
alpha after 4 cm; the 1 % by which alphas differ in range; gammas that a hit only turns aside
and that still reach a wide counter (build-up): this is a narrow beam; the X-rays that betas
make as they are braked, most in heavy metals; the second gamma or beta kinds of the three
sources; the background that a real counter always has.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The three kinds, and the sources' energies in MeV: americium-241's commonest alpha,
#: yttrium-90's largest beta, caesium-137's gamma.
RAYS = ("alpha", "beta", "gamma")
ALPHA_MEV = 5.486
BETA_MEV = 2.2814
GAMMA_MEV = 0.6617

#: The two alpha energies of :data:`MATERIALS`' ranges, MeV.
ALPHA_ROWS_MEV = (5.0, 5.5)
#: The gamma energies of :data:`MATERIALS`' coefficients, MeV.
GAMMA_ROWS_MEV = (0.5, 0.6, 0.8, 1.0, 1.25)

#: Thümmel's two numbers and Katz and Penfold's three.
THUMMEL = (15.2, 1.485)
KATZ_PENFOLD = (0.412, 1.265, 0.0954)
#: The energies for which Katz and Penfold give their equation, MeV.
LEAST_BETA_MEV, MOST_BETA_MEV = 0.01, 2.5


@dataclass(frozen=True)
class Material:
    """What a plate is of: density, g/cm³ (NIST; office paper of 80 g/m² and 0.1 mm); the
    alpha's range, g/cm², at :data:`ALPHA_ROWS_MEV`; ``Σ w·Z^(4/3)/A`` over the elements for
    the betas; the gammas' coefficients, cm²/g, at :data:`GAMMA_ROWS_MEV`."""

    density: float
    alpha_g: tuple[float, float]
    beta_factor: float
    gamma: tuple[float, ...]


MATERIALS: dict[str, Material] = {
    "air": Material(1.205e-3, (4.331e-3, 5.010e-3), 0.969082, (8.712e-2, 8.055e-2, 7.074e-2, 6.358e-2, 5.687e-2)),
    "paper": Material(0.8, (3.824e-3, 4.431e-3), 0.958526, (9.255e-2, 8.557e-2, 7.515e-2, 6.756e-2, 6.042e-2)),
    "water": Material(1.0, (3.733e-3, 4.318e-3), 0.999167, (9.687e-2, 8.956e-2, 7.865e-2, 7.072e-2, 6.323e-2)),
    "aluminium": Material(2.699, (5.748e-3, 6.600e-3), 1.132900, (8.445e-2, 7.802e-2, 6.841e-2, 6.146e-2, 5.496e-2)),
    "concrete": Material(2.3, (5.229e-3, 6.011e-3), 1.085425, (8.915e-2, 8.236e-2, 7.227e-2, 6.495e-2, 5.807e-2)),
    "lead": Material(11.35, (1.575e-2, 1.791e-2), 1.719341, (1.614e-1, 1.248e-1, 8.870e-2, 7.102e-2, 5.876e-2)),
}

#: The bounds of a plate, mm: a tenth of a sheet of paper to a metre.
LEAST_MM, MOST_MM = 0.01, 1000.0
#: The most rays of a kind the page sends, and its first seed: the year of Rutherford's
#: "alpha" and "beta".
MOST_SENT = 20_000
EXHIBIT_SEED = 1899

_MASK = 0xFFFFFFFF
_STEP32 = 0x6D2B79F5


@dataclass(frozen=True)
class Plate:
    """What the visitor puts in the way: a material and its thickness."""

    material: str = "paper"
    thickness_mm: float = 0.1

    def __post_init__(self) -> None:
        if self.material not in MATERIALS:
            raise ValueError("a plate is of air, paper, water, aluminium, concrete or lead")
        if not LEAST_MM <= self.thickness_mm <= MOST_MM:
            raise ValueError(f"a plate is {LEAST_MM:g} to {MOST_MM:g} mm thick")


def _between(x: float, low: tuple[float, float], high: tuple[float, float]) -> float:
    """The value at ``x`` on the straight line through two points of a table, both scales
    logarithmic."""
    share = math.log(x / low[0]) / math.log(high[0] / low[0])
    return low[1] * math.exp(share * math.log(high[1] / low[1]))


def alpha_range_g(material: str) -> float:
    """How far americium's alphas get, g/cm²."""
    low, high = zip(ALPHA_ROWS_MEV, MATERIALS[material].alpha_g, strict=True)
    return _between(ALPHA_MEV, low, high)


def beta_range_g(largest_mev: float = BETA_MEV) -> float:
    """Katz and Penfold's range of the fastest betas, g/cm² of aluminium."""
    if not LEAST_BETA_MEV <= largest_mev <= MOST_BETA_MEV:
        raise ValueError(f"the range is known for betas of {LEAST_BETA_MEV:g} to {MOST_BETA_MEV:g} MeV")
    scale, power, bend = KATZ_PENFOLD
    return scale * largest_mev ** (power - bend * math.log(largest_mev))


def beta_per_g(material: str, largest_mev: float = BETA_MEV) -> float:
    """Thümmel's coefficient, cm²/g: how fast betas thin out."""
    scale, power = THUMMEL
    return scale * MATERIALS[material].beta_factor / largest_mev**power


def gamma_per_g(material: str, energy_mev: float = GAMMA_MEV) -> float:
    """NIST's attenuation coefficient, cm²/g."""
    if not GAMMA_ROWS_MEV[0] <= energy_mev <= GAMMA_ROWS_MEV[-1]:
        raise ValueError(f"a gamma has {GAMMA_ROWS_MEV[0]:g} to {GAMMA_ROWS_MEV[-1]:g} MeV")
    rows = list(zip(GAMMA_ROWS_MEV, MATERIALS[material].gamma, strict=True))
    i = next(i for i in range(1, len(rows)) if energy_mev <= rows[i][0])
    return _between(energy_mev, rows[i - 1], rows[i])


def _law(ray: str, material: str) -> tuple[float, float]:
    """A kind's coefficient, cm²/g, and its range, g/cm²: alphas do not thin out, gammas have
    no range."""
    if ray not in RAYS:
        raise ValueError("a ray is an alpha, a beta or a gamma")
    if ray == "alpha":
        return 0.0, alpha_range_g(material)
    if ray == "beta":
        return beta_per_g(material), beta_range_g()
    return gamma_per_g(material), math.inf


def mass_g(p: Plate) -> float:
    """``σ = ρx``: the plate's mass on each square centimetre, g/cm²."""
    return MATERIALS[p.material].density * p.thickness_mm / 10


def share(ray: str, p: Plate) -> float:
    """The share of a kind that gets through, on average."""
    per_g, most = _law(ray, p.material)
    mass = mass_g(p)
    return math.exp(-per_g * mass) if mass < most else 0.0


def half_mm(ray: str, material: str) -> float | None:
    """The thickness that lets half through; alphas have none, they stop together."""
    per_g = _law(ray, material)[0]
    return math.log(2) / per_g / MATERIALS[material].density * 10 if per_g else None


def _draw(seed: int, k: int) -> float:
    """Mulberry32's draw number ``k`` from ``seed``, in ``[0, 1)``."""
    state = (seed + (k + 1) * _STEP32) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def depth_mm(ray: str, material: str, seed: int, k: int) -> float:
    """How deep the ``k``-th ray of a kind would get in a plate without end, mm: an alpha its
    range, a beta and a gamma a depth drawn, a beta its range at most."""
    per_g, most = _law(ray, material)
    if not per_g:
        return most / MATERIALS[material].density * 10
    u = _draw(seed, len(RAYS) * k + RAYS.index(ray))
    return min(-math.log1p(-u) / per_g, most) / MATERIALS[material].density * 10


def _through(ray: str, p: Plate, sent: int, seed: int) -> Iterator[bool]:
    return (depth_mm(ray, p.material, seed, k) > p.thickness_mm for k in range(sent))


def passed(ray: str, p: Plate, sent: int, seed: int) -> int:
    """How many of the first ``sent`` rays of a kind get through the plate."""
    if isinstance(sent, bool) or not isinstance(sent, int) or not 0 <= sent <= MOST_SENT:
        raise ValueError(f"0 to {MOST_SENT} rays of a kind are sent")
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return sum(_through(ray, p, sent, seed))


@dataclass(frozen=True)
class ShieldingFigures:
    """What the page says of a plate."""

    #: The plate's mass on each square centimetre, g/cm².
    mass_g_cm2: float
    #: The shares that get through.
    alpha_share: float
    beta_share: float
    gamma_share: float
    #: What ends the alphas and the betas in this material, mm.
    alpha_end_mm: float
    beta_end_mm: float
    #: What lets half of the betas and half of the gammas through, mm.
    beta_half_mm: float
    gamma_half_mm: float
    #: How many times the plate halves the gammas.
    halvings: float


def figures(p: Plate) -> ShieldingFigures:
    """What the page says of a plate."""
    m = p.material
    density = MATERIALS[m].density
    half = math.log(2) / gamma_per_g(m) / density * 10
    return ShieldingFigures(
        mass_g_cm2=mass_g(p),
        alpha_share=share("alpha", p),
        beta_share=share("beta", p),
        gamma_share=share("gamma", p),
        alpha_end_mm=alpha_range_g(m) / density * 10,
        beta_end_mm=beta_range_g() / density * 10,
        beta_half_mm=math.log(2) / beta_per_g(m) / density * 10,
        gamma_half_mm=half,
        halvings=p.thickness_mm / half,
    )
