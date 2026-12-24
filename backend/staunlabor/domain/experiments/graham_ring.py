"""The white ring in the tube (the page ``whitering``): ammonia is let in at one end of a glass tube full of
air, hydrogen chloride at the other, and where they meet a white ring of ammonium chloride forms.

The textbook reads the ring as a race: the ways are to each other as the molecules' speeds, ``√(M_HCl/M_NH3)
= 1.46``, "Graham's law". J. Shinn's thesis (*Nucleation and growth: modeling the NH3–HCl reaction*, Colorado
State University 2012, https://doi.org/10.25675/3.023010) calls that, after Lenczycki and after E. A. Mason and
B. Kronstadt (J. Chem. Educ. 44, 740, 1967; only its record was read), "an incorrect interpretation" of the
law: the first ring's place changes with the strength of the sources. This module is the simplest model that
shows it.

**The spreading.** Each gas spreads by Fick's law from its end, where its pressure is held. The diffusivities
are the ones M. J. Tang, R. A. Cox and M. Kalberer recommend (Atmos. Chem. Phys. 14, 9233, 2014, table 2):
176 ± 10 and 118 ± 7 Torr cm²/s in air at 296 K, divided here by an atmosphere of 760 Torr.

**The first ring** (:func:`first_ring`). Until then neither gas is taken to feel the other or the far end, so
its pressure is ``p·erfc(x/2√(D·t))``. The ring is taken to show where and when both have come to
:data:`SEEN_TORR`. Then ``x_N/x_H = √(D_N/D_H)·z_N/z_H`` with ``erfc z = p*/p``: with sources of the same
strength the *root* of the diffusivities' ratio, 1.22, not 1.46. The threshold is an assumption of this page:
0.04 Torr is about what the thesis finds for the pressure of the product at which the fog appears (0.0394 and
0.0441 mm Hg on average over two series); here it is asked of the two gases instead.

**The drift** (:func:`drift`). From then on the gases destroy each other where they touch. With a reaction
that leaves nothing over, one number says it all: ``w = p_HCl − p_NH3``, positive on one side of the ring and
negative on the other, with ``∂w/∂t = ∂²(D(w)·w)/∂x²``, ``D`` each side's own. The ring is where ``w`` is
naught. An explicit scheme on :data:`CELLS` steps of the tube, begun with both gases as they stand at the
first ring.

**The last ring** (:func:`last_share`). It comes to rest where as much arrives from either side, ``D_N·p_N/x_N
= D_H·p_H/x_H`` (the thesis' section 4.2).

**The measurements** (:data:`MEASURED`): S. Thompson's seventeen, as the thesis' tables 1 and 2 print them:
the ratio of the pressures and where the fog first appeared. The pressures themselves and the tube's length
are not printed there, so the times cannot be compared. For the chart the stronger source is held at the
page's start (:func:`by_ratio`), an assumption; the place depends on it only weakly.

**What it leaves out.** Convection, which laser pictures of the cloud show plainly (Ramírez-Álvarez et al.,
Sci. Rep. 6, 23402, 2016); the glass, on which gas settles (Einarsrud et al., Phys. Rev. E 57, 6767, 1998,
found the ways in a 1.5 m tube as 2.25 to 1 and blame that); water; the fog's own spreading, its settling, and the
many single rings the wandering front leaves (Liesegang's rings); that a source grows weaker.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Both gases' diffusivities in air at 296 K and their uncertainties, Torr cm²/s (Tang et al. 2014, table 2).
NH3_TORR_CM2_S = 176.0
HCL_TORR_CM2_S = 118.0
NH3_ERROR = 10.0
HCL_ERROR = 7.0
ATMOSPHERE_TORR = 760.0
TEMPERATURE_K = 296.0
#: One Torr in hPa.
TORR_HPA = 1013.25 / 760
#: The molar masses, g/mol, and the gas constant, J/(mol K).
NH3_G_MOL = 17.03
HCL_G_MOL = 36.46
GAS = 8.314462618
#: The pressure both gases must have reached for the ring to be seen, Torr.
SEEN_TORR = 0.04

#: The sliders' ends: the sources, hPa, and the tube, cm.
WEAKEST_HPA = 0.3
STRONGEST_HPA = 700.0
SHORTEST_CM = 20.0
LONGEST_CM = 200.0
#: The page's start: near the 370 and 164 mm Hg the thesis computes with.
START_NH3_HPA = 490.0
START_HCL_HPA = 220.0

#: The drift: the tube's steps, the time step in ``dx²/D_NH3`` and its end in ``L²/D_NH3``; how many pictures
#: are kept up to the first ring and after it.
CELLS = 100
STEP = 0.4
END = 0.6
EARLY = 20
LATE = 80
#: How often the bisection for ``erfc z = share`` halves, and the largest ``z`` it and ``erfc`` go to.
HALVINGS = 60
FAREST = 6.0

#: Thompson's measurements (Shinn 2012, tables 1 and 2): p_NH3/p_HCl, and the place of the first fog as a part
#: of the tube from the hydrogen chloride's end.
MEASURED = (
    (4.3445, 0.41625),
    (0.6280, 0.46667),
    (0.3470, 0.47),
    (0.1683, 0.48542),
    (0.0805, 0.5154),
    (0.0360, 0.53542),
    (0.0174, 0.5725),
    (0.0080, 0.62167),
    (0.0035, 0.67917),
    (0.0017, 0.7075),
    (50.5319, 0.35417),
    (10.5102, 0.37792),
    (5.8061, 0.40417),
    (2.8163, 0.4262),
    (1.3469, 0.45875),
    (0.4191, 0.49917),
    (0.2021, 0.52583),
)


@dataclass(frozen=True)
class Tube:
    #: The gases' pressures at their ends, hPa.
    nh3_hpa: float = START_NH3_HPA
    hcl_hpa: float = START_HCL_HPA
    length_cm: float = 100.0

    def __post_init__(self) -> None:
        for pressure in (self.nh3_hpa, self.hcl_hpa):
            if not (math.isfinite(pressure) and WEAKEST_HPA <= pressure <= STRONGEST_HPA):
                raise ValueError(f"a source has {WEAKEST_HPA:g} to {STRONGEST_HPA:g} hPa")
        if not (math.isfinite(self.length_cm) and SHORTEST_CM <= self.length_cm <= LONGEST_CM):
            raise ValueError(f"the tube is {SHORTEST_CM:g} to {LONGEST_CM:g} cm long")


@dataclass(frozen=True)
class First:
    #: The ring's place as a part of the tube from the ammonia's end, and when it appears.
    share: float
    seconds: float


@dataclass(frozen=True)
class Drift:
    #: The pictures' times, the first ring's at place ``EARLY``, and where ``w`` is naught in each, as a part of
    #: the tube from the ammonia's end (before the first ring only where the gases' thin tails are equal).
    seconds: tuple[float, ...]
    shares: tuple[float, ...]
    #: ``p_HCl − p_NH3`` along the tube, hPa, from the ammonia's end: ``CELLS + 1`` places in every picture.
    profiles: tuple[tuple[float, ...], ...]


@dataclass(frozen=True)
class RingFigures:
    first_share: float
    first_s: float
    last_share: float
    #: The ammonia's way over the hydrogen chloride's, to the first ring.
    ways: float
    #: The molecules' mean speeds, m/s, their ratio, and the diffusivities'.
    nh3_m_s: float
    hcl_m_s: float
    speed_ratio: float
    diffusivity_ratio: float
    #: The way an ammonia molecule flies, zigzag, until the first ring, km.
    flown_km: float


def erfc(z: float) -> float:
    """The complementary error function for ``z ≥ 0``, by the series ``erf z = 2/√π·e^{−z²}·Σ 2ⁿz^{2n+1}/(2n+1)!!``,
    whose terms are all positive. Written out because the browser has none; beyond :data:`FAREST` it is naught
    to sixteen digits, and the series would outgrow a float."""
    if z > FAREST:
        return 0.0
    term = total = z
    n = 0
    while term > 1e-17 * total:
        n += 1
        term *= 2 * z * z / (2 * n + 1)
        total += term
    return 1 - 2 / math.sqrt(math.pi) * math.exp(-z * z) * total


def reach(hpa: float) -> float:
    """``z`` with ``erfc z = p*/p``: how many times ``2√(D·t)`` from its end a gas has come to the threshold."""
    share = SEEN_TORR * TORR_HPA / hpa
    low, high = 0.0, FAREST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if erfc(middle) > share:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def first_ring(tube: Tube) -> First:
    """Where and when both gases have come to the threshold in the same place."""
    nh3 = math.sqrt(NH3_TORR_CM2_S / ATMOSPHERE_TORR) * reach(tube.nh3_hpa)
    hcl = math.sqrt(HCL_TORR_CM2_S / ATMOSPHERE_TORR) * reach(tube.hcl_hpa)
    return First(share=nh3 / (nh3 + hcl), seconds=(tube.length_cm / (2 * (nh3 + hcl))) ** 2)


def last_share(tube: Tube) -> float:
    """Where the ring comes to rest: as much arrives from either side."""
    nh3 = NH3_TORR_CM2_S * tube.nh3_hpa
    return nh3 / (nh3 + HCL_TORR_CM2_S * tube.hcl_hpa)


def mean_speed_m_s(g_mol: float) -> float:
    """``√(8RT/πM)``: the molecules' mean speed."""
    return math.sqrt(8 * GAS * TEMPERATURE_K / (math.pi * g_mol / 1000))


def _naught(flow: list[float]) -> float:
    """Where ``D·w``, negative at the ammonia's end and positive at the other, passes naught: a straight line
    between two places, so the resting ring is met exactly."""
    for i in range(CELLS):
        if flow[i + 1] > 0:
            return (i + flow[i] / (flow[i] - flow[i + 1])) / CELLS
    return 1.0


def _spread(tube: Tube, seconds: float) -> list[float]:
    """``p_HCl − p_NH3`` along the tube while each gas spreads as if it were alone."""
    w = [0.0] * (CELLS + 1)
    if seconds > 0:
        nh3 = 2 * math.sqrt(NH3_TORR_CM2_S / ATMOSPHERE_TORR * seconds)
        hcl = 2 * math.sqrt(HCL_TORR_CM2_S / ATMOSPHERE_TORR * seconds)
        for i in range(1, CELLS):
            x = tube.length_cm * i / CELLS
            w[i] = tube.hcl_hpa * erfc((tube.length_cm - x) / hcl) - tube.nh3_hpa * erfc(x / nh3)
    w[0], w[CELLS] = -tube.nh3_hpa, tube.hcl_hpa
    return w


def drift(tube: Tube) -> Drift:
    """The gases' pressures and the ring's place from the start until it has all but come to rest: each gas alone
    up to the first ring, from then on destroying each other where they touch."""
    slower = HCL_TORR_CM2_S / NH3_TORR_CM2_S
    unit = tube.length_cm**2 / (NH3_TORR_CM2_S / ATMOSPHERE_TORR)
    step = STEP / CELLS**2
    met = first_ring(tube).seconds
    seconds = [met * k / EARLY for k in range(EARLY + 1)]
    profiles = [_spread(tube, t) for t in seconds]
    w, done = profiles[EARLY], 0
    for k in range(1, LATE + 1):
        stop = round((met / unit * (END * unit / met) ** (k / LATE) - met / unit) / step)
        for _ in range(stop - done):
            flow = [v if v < 0 else slower * v for v in w]
            w = [w[0], *(w[i] + STEP * (flow[i - 1] - 2 * flow[i] + flow[i + 1]) for i in range(1, CELLS)), w[CELLS]]
        done = stop
        seconds.append(met + stop * step * unit)
        profiles.append(w)
    shares = [_naught([v if v < 0 else slower * v for v in p]) for p in profiles]
    # The first ring's own formula, not its reading between two places of the scheme: one ring, one figure.
    shares[EARLY] = first_ring(tube).share
    return Drift(tuple(seconds), tuple(shares), tuple(tuple(p) for p in profiles))


def by_ratio(ratio: float) -> Tube:
    """The chart's sources for ``p_NH3/p_HCl``: the stronger one as at the page's start, the other thinned."""
    if ratio >= START_NH3_HPA / START_HCL_HPA:
        return Tube(START_NH3_HPA, START_NH3_HPA / ratio)
    return Tube(START_HCL_HPA * ratio, START_HCL_HPA)


def figures(tube: Tube) -> RingFigures:
    """The page's numbers for ``tube``."""
    first = first_ring(tube)
    nh3, hcl = mean_speed_m_s(NH3_G_MOL), mean_speed_m_s(HCL_G_MOL)
    return RingFigures(
        first_share=first.share,
        first_s=first.seconds,
        last_share=last_share(tube),
        ways=first.share / (1 - first.share),
        nh3_m_s=nh3,
        hcl_m_s=hcl,
        speed_ratio=nh3 / hcl,
        diffusivity_ratio=NH3_TORR_CM2_S / HCL_TORR_CM2_S,
        flown_km=nh3 * first.seconds / 1000,
    )
