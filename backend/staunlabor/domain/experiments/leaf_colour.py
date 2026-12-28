"""Why leaves are green (the page ``greenleaf``): how much of the sun's blue, green and red light a leaf keeps, how much it
throws back and how much it lets through, by how much chlorophyll and carotenoid it holds.

**The leaf** is the PROSPECT model of S. Jacquemoud and F. Baret (*Remote Sensing of Environment* 34, 75, 1990) in its
version D (J.-B. Féret and others, *Remote Sensing of Environment* 193, 204, 2017): ``N`` plates with air between them
(:func:`leaf`). Its description by S. Jacquemoud and S. L. Ustin at photobiology.info was read, the two papers were not.

1. What swallows (:func:`swallowed`): ``K = (k_chl·C_chl + k_car·C_car + k_dry·C_dry)/N`` for one plate. The ``k`` and the
   refractive index are the model's own table, every 5 nm; below 400 nm the first row stands.
2. One plate (:func:`plate`): light that comes from all sides crosses it with ``τ = (1 − K)·e^(−K) + K²·E₁(K)`` left and is
   thrown to and fro between its two faces (Fresnel; :func:`enters`).
3. The pile (:func:`leaf`): Stokes's formula of 1862 for ``N − 1`` plates under the first, ``N`` need not be whole. On the
   first plate the light falls from within 40° of upright, as the model has it.

**The same pigments without a leaf** (:func:`straight`): spread evenly in something clear, the light crosses them once,
straight: ``1 − e^(−K·N)``. That is what a leaf adds: it throws the light about and so sends it through its green again.

**The light** (:func:`photons`) is a glowing body's at 5800 K, counted in photons, since photosynthesis takes light by the photon.
**The colour** is the light thrown back, by :mod:`colour`, the sunlight's own white being white.

**What it leaves out.** Red pigments (anthocyanins) and brown ones; water, which swallows next to nothing here; wax and hairs; that
chlorophyll sits in grains; upper and lower side (the plates are all alike); other leaves above and below; what the plant does
with the light it keeps (the page ``leaf`` has that). Carotenoids hand on some of what they swallow: only the chlorophyll's own share
is counted apart here.
"""

from __future__ import annotations

import colorsys
import math
from dataclasses import dataclass
from functools import cache

from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments.bathtub import e1

#: The standard leaf of the SCOPE model (Vilfan and others 2019, table 1): plates; dry matter, g/cm².
PLATES = 1.4
DRY_G_CM2 = 0.012
#: How far from upright the sunlight falls on the first plate at most, degrees.
FIRST_DEG = 40.0
#: The sunlight's temperature, K, and the steps in which the angles are summed.
SUN_K = 5800.0
ANGLES = 90

#: The SI's exact values: Planck's constant, the speed of light, a mole's count.
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
AVOGADRO = 6.02214076e23

#: A colour with less saturation than this and brighter than that is called pale; any other green or yellow, by the side of
#: the web's yellow (60 degrees) on which its hue lies.
PALE = (0.2, 0.5)
YELLOW_DEG = 60.0

#: What can be set: chlorophyll a and b together, and carotenoids, µg on a cm² of leaf.
CHLOROPHYLL = (0.0, 100.0)
CAROTENOIDS = (0.0, 30.0)

#: The three thirds of the light plants use, nm: blue, green, red.
BLUE_NM = (400, 500)
GREEN_NM = (500, 600)
RED_NM = (600, 700)
#: Where the page looks at one wavelength alone, nm.
MIDDLE_GREEN_NM = 550

#: PROSPECT-D's table, every 5 nm from 400 to 780: the leaf's refractive index; how strongly chlorophyll and
#: carotenoids swallow, cm²/µg; and dry matter, cm²/g.
FROM_NM = 400
TABLE: tuple[tuple[float, float, float, float], ...] = (
    (1.5115, 0.06488, 0.1673, 109.7),  # 400
    (1.5115, 0.07133, 0.1676, 82.31),  # 405
    (1.5081, 0.07149, 0.1659, 63.0),  # 410
    (1.5055, 0.07113, 0.1662, 47.23),  # 415
    (1.5032, 0.06982, 0.1672, 35.67),  # 420
    (1.5016, 0.07053, 0.1685, 26.79),  # 425
    (1.5002, 0.07245, 0.1676, 20.24),  # 430
    (1.499, 0.07454, 0.168, 14.81),  # 435
    (1.498, 0.07379, 0.1696, 10.96),  # 440
    (1.4966, 0.06757, 0.1698, 8.508),  # 445
    (1.4955, 0.05877, 0.1674, 6.66),  # 450
    (1.4945, 0.04957, 0.1598, 5.573),  # 455
    (1.4937, 0.04387, 0.1517, 4.575),  # 460
    (1.4929, 0.0413, 0.1435, 3.945),  # 465
    (1.4923, 0.03973, 0.137, 3.462),  # 470
    (1.4916, 0.03852, 0.1344, 3.051),  # 475
    (1.491, 0.03678, 0.1333, 2.803),  # 480
    (1.4903, 0.03391, 0.1292, 2.679),  # 485
    (1.4896, 0.02966, 0.1207, 2.573),  # 490
    (1.4889, 0.02452, 0.1101, 2.486),  # 495
    (1.488, 0.01905, 0.099, 2.417),  # 500
    (1.4871, 0.01398, 0.08754, 2.365),  # 505
    (1.4861, 0.009701, 0.07595, 2.328),  # 510
    (1.4849, 0.006387, 0.06443, 2.307),  # 515
    (1.4836, 0.004334, 0.05321, 2.3),  # 520
    (1.4822, 0.003612, 0.0425, 2.3),  # 525
    (1.4807, 0.004069, 0.03252, 2.3),  # 530
    (1.4791, 0.005273, 0.02348, 2.3),  # 535
    (1.4774, 0.006786, 0.0156, 2.3),  # 540
    (1.4757, 0.008208, 0.009101, 2.3),  # 545
    (1.4739, 0.009309, 0.004189, 2.3),  # 550
    (1.4721, 0.01021, 0.001083, 2.3),  # 555
    (1.4701, 0.01105, 0.0, 2.3),  # 560
    (1.4681, 0.01207, 0.0, 2.3),  # 565
    (1.4662, 0.0136, 0.0, 2.3),  # 570
    (1.4643, 0.01536, 0.0, 2.3),  # 575
    (1.4624, 0.01695, 0.0, 2.3),  # 580
    (1.4605, 0.01832, 0.0, 2.3),  # 585
    (1.4588, 0.01942, 0.0, 2.3),  # 590
    (1.4573, 0.0202, 0.0, 2.3),  # 595
    (1.4559, 0.02085, 0.0, 2.3),  # 600
    (1.4545, 0.02176, 0.0, 2.3),  # 605
    (1.4533, 0.02318, 0.0, 2.3),  # 610
    (1.4521, 0.02492, 0.0, 2.3),  # 615
    (1.451, 0.02653, 0.0, 2.3),  # 620
    (1.45, 0.02752, 0.0, 2.3),  # 625
    (1.4492, 0.02798, 0.0, 2.3),  # 630
    (1.4485, 0.02885, 0.0, 2.3),  # 635
    (1.448, 0.03125, 0.0, 2.3),  # 640
    (1.4476, 0.0351, 0.0, 2.3),  # 645
    (1.4473, 0.03901, 0.0, 2.3),  # 650
    (1.4471, 0.04211, 0.0, 2.3),  # 655
    (1.4468, 0.04749, 0.0, 2.3),  # 660
    (1.4467, 0.05676, 0.0, 2.3),  # 665
    (1.4464, 0.06611, 0.0, 2.3),  # 670
    (1.4462, 0.07099, 0.0, 2.3),  # 675
    (1.4458, 0.06892, 0.0, 2.3),  # 680
    (1.4455, 0.05275, 0.0, 2.3),  # 685
    (1.4451, 0.03367, 0.0, 2.3),  # 690
    (1.4448, 0.02014, 0.0, 2.3),  # 695
    (1.4444, 0.01224, 0.0, 2.3),  # 700
    (1.4439, 0.007915, 0.0, 2.3),  # 705
    (1.4433, 0.005421, 0.0, 2.3),  # 710
    (1.4425, 0.003792, 0.0, 2.3),  # 715
    (1.4417, 0.002643, 0.0, 2.3),  # 720
    (1.4407, 0.001821, 0.0, 2.3),  # 725
    (1.4398, 0.001239, 0.0, 2.3),  # 730
    (1.4389, 0.0008361, 0.0, 2.3),  # 735
    (1.438, 0.0005676, 0.0, 2.3),  # 740
    (1.4372, 0.0003981, 0.0, 2.3),  # 745
    (1.4366, 0.0002984, 0.0, 2.3),  # 750
    (1.4358, 0.0002232, 0.0, 2.3),  # 755
    (1.4352, 0.0001531, 0.0, 2.3),  # 760
    (1.4347, 9.184e-05, 0.0, 2.3),  # 765
    (1.4343, 4.337e-05, 0.0, 2.3),  # 770
    (1.4341, 1.148e-05, 0.0, 2.3),  # 775
    (1.434, 0.0, 0.0, 2.3),  # 780
)


@dataclass(frozen=True)
class Setup:
    #: Chlorophyll a and b together, µg/cm².
    chlorophyll: float = 40.0
    #: Carotenoids, µg/cm².
    carotenoids: float = 10.0

    def __post_init__(self) -> None:
        if not CHLOROPHYLL[0] <= self.chlorophyll <= CHLOROPHYLL[1]:
            raise ValueError(f"a leaf holds {CHLOROPHYLL[0]:g} to {CHLOROPHYLL[1]:g} µg/cm² of chlorophyll")
        if not CAROTENOIDS[0] <= self.carotenoids <= CAROTENOIDS[1]:
            raise ValueError(f"a leaf holds {CAROTENOIDS[0]:g} to {CAROTENOIDS[1]:g} µg/cm² of carotenoids")


def row(nm: int) -> tuple[float, float, float, float]:
    """The table's row at ``nm``, a multiple of 5; below 400 nm the first."""
    return TABLE[max(0, (nm - FROM_NM) // 5)]


@cache
def enters(index: float, most_deg: float) -> float:
    """The share of the light that passes from air into the leaf's matter (Fresnel, both polarisations), falling evenly
    from all directions up to ``most_deg`` from upright: the mean over ``sin 2θ dθ``, by midpoints."""
    total = weight = 0.0
    for i in range(ANGLES):
        angle = math.radians(most_deg) * (i + 0.5) / ANGLES
        inside = math.sqrt(1 - (math.sin(angle) / index) ** 2)
        across = ((math.cos(angle) - index * inside) / (math.cos(angle) + index * inside)) ** 2
        along = ((index * math.cos(angle) - inside) / (index * math.cos(angle) + inside)) ** 2
        share = math.sin(2 * angle)
        total += share * (1 - (across + along) / 2)
        weight += share
    return total / weight


def swallowed(setup: Setup, nm: int) -> tuple[float, float]:
    """``K·N``, how strongly the whole leaf's matter swallows: all of it, and the chlorophyll's part."""
    _, chlorophyll, carotenoids, dry = row(nm)
    green = chlorophyll * setup.chlorophyll
    return green + carotenoids * setup.carotenoids + dry * DRY_G_CM2, green


def plate(k: float, index: float, most_deg: float) -> tuple[float, float]:
    """One plate: the shares it throws back and lets through of light that falls on it from up to ``most_deg`` from upright."""
    tau = (1 - k) * math.exp(-k) + k**2 * e1(k)
    into = enters(index, most_deg)
    # Out again, for light from all sides within: t₂₁ = t₁₂(90°)/n².
    out = enters(index, 90.0) / index**2
    kept_in = 1 - out
    through = into * tau * out / (1 - (kept_in * tau) ** 2)
    return 1 - into + kept_in * tau * through, through


def leaf(setup: Setup, nm: int) -> tuple[float, float]:
    """The shares of the light of ``nm`` that the leaf throws back and lets through: the first plate, and under it
    ``N − 1`` more by Stokes's formula."""
    index = row(nm)[0]
    k = swallowed(setup, nm)[0] / PLATES
    r, t = plate(k, index, 90.0)
    first_r, first_t = plate(k, index, FIRST_DEG)
    root = math.sqrt((1 + r + t) * (1 + r - t) * (1 - r + t) * (1 - r - t))
    a = (1 + r**2 - t**2 + root) / (2 * r)
    b = ((1 - r**2 + t**2 + root) / (2 * t)) ** (PLATES - 1)
    under = (a * b) ** 2 - 1
    rest_r, rest_t = a * (b**2 - 1) / under, b * (a**2 - 1) / under
    between = 1 - rest_r * r
    return first_r + first_t * rest_r * t / between, first_t * rest_t / between


def straight(setup: Setup, nm: int) -> float:
    """``1 − e^(−K·N)``: what the same matter, spread evenly in something clear, keeps of light that crosses it once."""
    return -math.expm1(-swallowed(setup, nm)[0])


def photons(nm: int) -> float:
    """The sunlight's photons at ``nm``, as a share of those at 560 nm: its power times the wavelength."""
    return colour.planck(nm, SUN_K) * nm / 560


def photons_per_joule() -> float:
    """How many µmol of photons a joule of this sunlight between 400 and 700 nm brings: the check against the usual number."""
    steps = range(BLUE_NM[0], RED_NM[1] + 1, 5)
    ends = (BLUE_NM[0], RED_NM[1])
    weight = {nm: 0.5 if nm in ends else 1.0 for nm in steps}
    joules = sum(weight[nm] * colour.planck(nm, SUN_K) for nm in steps)
    counted = sum(weight[nm] * colour.planck(nm, SUN_K) * nm * 1e-9 / (PLANCK_J_S * LIGHT_M_S) for nm in steps)
    return counted / joules / AVOGADRO * 1e6


@dataclass(frozen=True)
class Band:
    """What becomes of a band's photons, as shares of those that fall on the leaf."""

    back: float
    through: float
    kept: float
    #: Of 100 photons, in whole ones that add up to 100: thrown back, let through, kept.
    of_100: tuple[int, int, int]
    #: Of those kept, what the chlorophyll itself swallows.
    chlorophyll: float
    #: What the same matter would keep of light that crosses it once, straight.
    straight: float
    #: The band's share of the sunlight's photons from 400 to 700 nm, and of those the leaf throws back.
    of_sun: float
    of_back: float


def counted(shares: tuple[float, float, float]) -> tuple[int, int, int]:
    """100 photons dealt out by ``shares``: each its whole ones, and those left over to the largest remainders."""
    whole = [math.floor(100 * share) for share in shares]
    # A leaf swallows a part and throws back a part, so at most two are left over.
    order = sorted(range(3), key=lambda k: whole[k] - 100 * shares[k])
    for k in order[: 100 - sum(whole)]:
        whole[k] += 1
    return whole[0], whole[1], whole[2]


def _total(band: tuple[int, int], value: dict[int, float]) -> float:
    """The band's sum of ``value`` over its photons, half weight at either end."""
    first, last = band
    return sum(photons(nm) * value[nm] * (0.5 if nm in band else 1.0) for nm in range(first, last + 1, 5))


def bands(setup: Setup) -> tuple[Band, Band, Band]:
    """Blue, green and red."""
    steps = range(BLUE_NM[0], RED_NM[1] + 1, 5)
    split = {nm: leaf(setup, nm) for nm in steps}
    kept = {nm: 1 - sum(split[nm]) for nm in steps}
    parts = {nm: swallowed(setup, nm) for nm in steps}
    all_nm = (BLUE_NM[0], RED_NM[1])
    one = dict.fromkeys(steps, 1.0)
    back = {nm: split[nm][0] for nm in steps}

    def of(band: tuple[int, int]) -> Band:
        fallen = _total(band, one)
        thrown = _total(band, back)
        through = _total(band, {nm: split[nm][1] for nm in steps}) / fallen
        stays = _total(band, kept) / fallen
        return Band(
            back=thrown / fallen,
            through=through,
            kept=stays,
            of_100=counted((thrown / fallen, through, stays)),
            chlorophyll=_total(band, {nm: kept[nm] * parts[nm][1] / parts[nm][0] for nm in steps}) / fallen,
            straight=_total(band, {nm: straight(setup, nm) for nm in steps}) / fallen,
            of_sun=fallen / _total(all_nm, one),
            of_back=thrown / _total(all_nm, back),
        )

    return of(BLUE_NM), of(GREEN_NM), of(RED_NM)


@dataclass(frozen=True)
class GreenleafFigures:
    blue: Band
    green: Band
    red: Band
    #: The share kept at 550 nm alone, by the leaf and by the same matter crossed once.
    middle_kept: float
    middle_straight: float
    #: The leaf on the screen from its lit side, red, green, blue from 0 to 1.
    colour: tuple[float, float, float]
    #: Its name: ``green``, ``yellow`` or ``pale``.
    name: str


def colour_name(rgb: tuple[float, float, float]) -> str:
    """``pale``, ``green`` or ``yellow``, by saturation, brightness and hue."""
    hue, saturation, value = colorsys.rgb_to_hsv(*rgb)
    if saturation < PALE[0] and value > PALE[1]:
        return "pale"
    return "green" if hue * 360 > YELLOW_DEG else "yellow"


def figures(setup: Setup) -> GreenleafFigures:
    """The page's numbers for ``setup``."""
    blue, green, red = bands(setup)
    thrown = [leaf(setup, nm)[0] for nm in colour.WAVELENGTHS_NM]
    seen = colour.on_screen(colour.seen(colour.lamp(SUN_K), thrown))
    return GreenleafFigures(
        blue=blue,
        green=green,
        red=red,
        middle_kept=1 - sum(leaf(setup, MIDDLE_GREEN_NM)),
        middle_straight=straight(setup, MIDDLE_GREEN_NM),
        colour=seen,
        name=colour_name(seen),
    )
