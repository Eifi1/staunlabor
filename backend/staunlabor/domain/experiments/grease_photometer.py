"""The grease spot between two lamps: Bunsen's photometer, a sheet of paper
with a spot of grease on an optical bench between two lamps.

Seen from one side the spot stands out from the paper: darker where that side
is lit more, brighter where the other is. Slid along the bench, the paper
comes to a place where the spot vanishes, and there both sides are lit
equally: "When the spot is not visible from either side, the illuminance from
the two sides is equal" (English Wikipedia, "Photometer"). The distances then
tell the lamps' intensities, "A : B = a² : b²" (*Encyclopædia Britannica*,
1911, "Photometry").

**The light on the paper** (:func:`illuminance_lx`). A lamp of ``I``
candelas, small against its distance ``r``, lights a sheet facing it with
``E = I/r²`` (English Wikipedia, "Candela"). A disc with open sectors spinning
before the left lamp passes the share ``s`` of the time it is open, and the eye
sees the mean: Talbot's law, "reducing the apparent brightness of the ray in
the ratio t/(t + t′)" (the 1911 *Britannica*), so ``E_L = s·I_L/x²``.

**The paper and the spot** (:func:`sheet`). Paper is a felt of cellulose
fibres and air; light is scattered where it passes between the two, their
refractive indices 1.5 and 1 (Hubbe, Pawlak and Koukoulas, "Paper's appearance:
a review", *BioResources* 3, 627, 2008). A sheet is taken as Kubelka and
Munk's layer (their eqs. 1, 2 in Hubbe et al.): a scattering ``S`` and an
absorption ``K`` per mass, the sheet ``W`` heavy per area; its reflectance and
transmittance on nothing behind are ``R = sinh(bSW)/(a·sinh(bSW) +
b·cosh(bSW))`` and ``T = b/(a·sinh(bSW) + b·cosh(bSW))``, ``a = 1 + K/S``,
``b = √(a² − 1)``; with no absorption Kubelka and Munk's eq. 9, ``R =
SW/(SW + 1)``. The paper: 80 g/m², office paper (English Wikipedia,
"Grammage"); ``S`` = 300 cm²/g and ``K`` = 3 cm²/g, within Hubbe et al.'s range
for bleached hardwood pulp (250–400 and 1–10 cm²/g). Grease, its index near
the fibres' (vegetable oil 1.47, English Wikipedia, "List of refractive
indices"), fills the air between them, and the spot scatters less: it keeps
the share ``g`` of the paper's scattering, a fifth by default (assumed: no
source measured a grease spot), and "fettiges Papier [reflektiert] das Licht
schlecht, [lässt] aber relativ viel Licht durch" (German Wikipedia,
"Fettfleck-Photometer"). The absorption stays the fibres'.

**What the eye sees** (:func:`contrast`). Both are matte, so each looks as
bright as the light it sends to the viewer's side: what it throws back of that
side's lamp and what it lets through of the other's, ``R·E_front + T·E_back``.
The spot's Weber contrast against the paper, ``C = ΔB/B`` (English Wikipedia,
"Weber–Fechner law"), from the left ``C_L = (R_s·ρ + T_s)/(R_p·ρ + T_p) − 1``
with ``ρ = E_L/E_R``, from the right the same with ``1/ρ``. It is naught at
``ρ = (T_s − T_p)/(R_p − R_s)``, which is 1 where the spot absorbs as much as
the paper; at ``ρ = 1`` both sides show the same, whatever the paper, which is
why turning the screen round and taking the mean (the 1911 *Britannica*) or
two mirrors showing both sides at once finds the equal light.

**The eye's threshold** (:func:`band`). The spot is not seen while
``|C|`` is below the eye's Weber fraction ``c``: for brightness "etwa
0,01–0,02 bei mittleren Umgebungshelligkeiten" (German Wikipedia,
"Weber-Fechner-Gesetz"); 1 % by default. The contrast is a ratio of two
straight lines in ``ρ``, so ``C = ±c`` is solved in closed form; the band of
the bench where the spot is seen from neither side is the precision of the
method: read anywhere in it, the lamps' ratio from the distances is off by
``ρ − 1``. The best a trained eye managed on a large target in Blackwell's
laboratory (1946) was 0.272 % (Crumey, *MNRAS* 442, 2600, 2014, after Taylor
1960): a figure on the page only.

**The page's bench** (:class:`Bench`). 1.2 m between the lamps, about the four
feet of the one in Greenslade's collection (Kenyon College, "Early Apparatus");
two light bulbs of 25 W, 200 lm each (English Wikipedia, "Lumen (unit)", the
least an incandescent bulb of 25 W gives), spread evenly over 4π, 15.9 cd; the
paper 40 cm from the left lamp. A candle is "roughly 1 cd" (English Wikipedia,
"Candela"), a Hefner lamp "about 0.920 candelas" (English Wikipedia).

**What it leaves out.** Lamps of a size against their distance, and their
light that differs from one direction to another (the 1911 *Britannica*);
lamps of different colour, which the eye cannot match by brightness alone
(German Wikipedia: "nur zuverlässig, wenn beide Lichtquellen in etwa die
gleiche Farbe haben"); light from the room's walls; the gloss of the paper's
two faces, and faces that differ; the eye's threshold growing in dim light
(over 0.1 at dusk, German Wikipedia); a strong flicker looking brighter than
Talbot's mean (Grünbaum 1898, English Wikipedia, "Talbot-Plateau law");
Kubelka and Munk's model past its comfort, a spot that lets through more than
a fifth of the light (Hubbe et al.).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The lamps, candelas: a candle, a Hefner lamp, and incandescent bulbs of 25,
#: 40 and 60 W, their least light (200, 450 and 800 lm) spread evenly over 4π.
LAMPS: dict[str, float] = {
    "candle": 1.0,
    "hefner": 0.920,
    "bulb25": 200.0 / (4 * math.pi),
    "bulb40": 450.0 / (4 * math.pi),
    "bulb60": 800.0 / (4 * math.pi),
}

#: The paper: its mass per area, kg/m²; its scattering and absorption, m²/kg
#: (300 and 3 cm²/g).
GRAMMAGE_KG_M2 = 0.080
SCATTER_M2_KG = 30.0
ABSORB_M2_KG = 0.3

#: The eye's Weber fraction for brightness, the low end of German Wikipedia's
#: 1 to 2 %. (Its 2 % and the best laboratory eye's 0.272 % are the page's
#: marks only, in ``simulate/photometer.ts``.)
WEBER_LOW = 0.01

#: The bounds the engine accepts.
SHORTEST_M = 0.5
LONGEST_M = 5.0
NEAREST_M = 0.01
LEAST_OPEN = 0.01
LEAST_GREASE = 0.01
LEAST_THRESHOLD = 0.001
MOST_THRESHOLD = 0.2


@dataclass(frozen=True)
class Bench:
    #: The lamps at the bench's two ends, by their name in :data:`LAMPS`.
    left: str = "bulb25"
    right: str = "bulb25"
    #: L: from lamp to lamp, m.
    length_m: float = 1.2
    #: x: the paper's distance from the left lamp, m.
    position_m: float = 0.4
    #: s: the share of the time the spinning disc before the left lamp is open; 1 without a disc.
    open_share: float = 1.0
    #: g: the share of the paper's scattering the grease leaves in the spot.
    grease: float = 0.2
    #: c: the smallest Weber contrast the eye sees.
    threshold: float = WEBER_LOW

    def __post_init__(self) -> None:
        if self.left not in LAMPS or self.right not in LAMPS:
            raise ValueError(f"a lamp is one of {', '.join(LAMPS)}")
        if not (math.isfinite(self.length_m) and SHORTEST_M <= self.length_m <= LONGEST_M):
            raise ValueError(f"the bench is {SHORTEST_M:g} to {LONGEST_M:g} m from lamp to lamp")
        if not (math.isfinite(self.position_m) and NEAREST_M <= self.position_m <= self.length_m - NEAREST_M):
            raise ValueError("the paper stands at least a centimetre from either lamp")
        if not (math.isfinite(self.open_share) and LEAST_OPEN <= self.open_share <= 1):
            raise ValueError(f"the disc is open {LEAST_OPEN:g} to 1 of the time")
        if not (math.isfinite(self.grease) and LEAST_GREASE <= self.grease <= 1):
            raise ValueError(f"the spot keeps {LEAST_GREASE:g} to 1 of the paper's scattering")
        if not (math.isfinite(self.threshold) and LEAST_THRESHOLD <= self.threshold <= MOST_THRESHOLD):
            raise ValueError(f"the eye's threshold is {LEAST_THRESHOLD:g} to {MOST_THRESHOLD:g}")


@dataclass(frozen=True)
class Sheet:
    #: R and T: the shares of the light falling on it a sheet throws back and lets through.
    reflectance: float
    transmittance: float


def sheet(scatter: float, absorb: float) -> Sheet:
    """Kubelka and Munk's layer of scattering power ``SW`` and absorbing power
    ``KW``, lit from one side, nothing behind it."""
    if not (math.isfinite(scatter) and scatter > 0 and math.isfinite(absorb) and absorb >= 0):
        raise ValueError("a sheet scatters more than naught and absorbs naught or more")
    if absorb == 0:
        # Kubelka and Munk's eq. 9: the ideal white layer, all that is not thrown back gets through.
        return Sheet(reflectance=scatter / (scatter + 1), transmittance=1 / (scatter + 1))
    a = 1 + absorb / scatter
    b = math.sqrt(a * a - 1)
    y = b * scatter
    under = a * math.sinh(y) + b * math.cosh(y)
    return Sheet(reflectance=math.sinh(y) / under, transmittance=b / under)


def paper() -> Sheet:
    """The page's paper: 80 g/m², 300 cm²/g of scattering, 3 cm²/g of absorption."""
    return sheet(SCATTER_M2_KG * GRAMMAGE_KG_M2, ABSORB_M2_KG * GRAMMAGE_KG_M2)


def spot(grease: float) -> Sheet:
    """The grease spot: the paper with the share ``grease`` of its scattering left."""
    if not (math.isfinite(grease) and LEAST_GREASE <= grease <= 1):
        raise ValueError(f"the spot keeps {LEAST_GREASE:g} to 1 of the paper's scattering")
    return sheet(grease * SCATTER_M2_KG * GRAMMAGE_KG_M2, ABSORB_M2_KG * GRAMMAGE_KG_M2)


def illuminance_lx(intensity_cd: float, distance_m: float) -> float:
    """``E = I/r²``: a small lamp's light on a sheet facing it."""
    if not (math.isfinite(intensity_cd) and intensity_cd >= 0 and math.isfinite(distance_m) and distance_m > 0):
        raise ValueError("a lamp shines naught candelas or more from more than naught metres")
    return intensity_cd / distance_m**2


def ratio(bench: Bench) -> float:
    """``ρ = E_L/E_R``: how many times the light from the left the paper gets."""
    left = bench.open_share * illuminance_lx(LAMPS[bench.left], bench.position_m)
    return left / illuminance_lx(LAMPS[bench.right], bench.length_m - bench.position_m)


def contrast(front: float, back: float, plain: Sheet, greased: Sheet) -> float:
    """``C = (R_s·E_front + T_s·E_back)/(R_p·E_front + T_p·E_back) − 1``: the
    spot's Weber contrast against the paper, seen from the side lit by ``front``."""
    seen = plain.reflectance * front + plain.transmittance * back
    if not seen > 0:
        raise ValueError("the paper is lit from one side at least")
    return (greased.reflectance * front + greased.transmittance * back) / seen - 1


def position_for(bench: Bench, light_ratio: float) -> float:
    """Where on ``bench`` the light from the left is ``light_ratio`` times the light
    from the right: ``x = L/(1 + √(ρ·I_R/(s·I_L)))``."""
    if not (math.isfinite(light_ratio) and light_ratio > 0):
        raise ValueError("a ratio of light is more than naught")
    k = math.sqrt(light_ratio * LAMPS[bench.right] / (bench.open_share * LAMPS[bench.left]))
    return bench.length_m / (1 + k)


def null_ratio(plain: Sheet, greased: Sheet) -> float | None:
    """``ρ₀ = (T_s − T_p)/(R_p − R_s)``: the ratio of light at which the spot
    vanishes seen from the left (from the right at ``1/ρ₀``); ``None`` where the
    spot is the paper and never shows."""
    gain = greased.transmittance - plain.transmittance
    loss = plain.reflectance - greased.reflectance
    if gain <= 0 or loss <= 0:
        return None
    return gain / loss


def band(plain: Sheet, greased: Sheet, threshold: float) -> tuple[float, float]:
    """The ratios of light ``(ρ_lo, ρ_hi)`` between which the spot shows a
    contrast under ``threshold`` from both sides: 0 and ∞ where no light from
    that side makes it show. From the left ``C = +c`` and ``C = −c`` solved as
    straight lines, ``ρ = (T_s − (1 ± c)·T_p)/((1 ± c)·R_p − R_s)``; from the
    right the same turned round."""
    if not (math.isfinite(threshold) and threshold > 0):
        raise ValueError("a threshold is more than naught")

    def where(share: float) -> float | None:
        top = greased.transmittance - share * plain.transmittance
        bottom = share * plain.reflectance - greased.reflectance
        return top / bottom if top > 0 and bottom > 0 else None

    # From the left the contrast falls as ρ grows: +c below, −c above.
    bright, dark = where(1 + threshold), where(1 - threshold)
    left_lo, left_hi = bright or 0.0, dark if dark is not None else math.inf
    # From the right, C_R(ρ) = C_L(1/ρ).
    right_lo = 1 / left_hi if math.isfinite(left_hi) else 0.0
    right_hi = 1 / left_lo if left_lo > 0 else math.inf
    return max(left_lo, right_lo), min(left_hi, right_hi)


@dataclass(frozen=True)
class PhotometerFigures:
    #: The lamps, cd; the light on the paper from each side (the left's after the disc), lx; ρ.
    left_cd: float
    right_cd: float
    left_lx: float
    right_lx: float
    ratio: float
    #: The paper's and the spot's shares thrown back and let through.
    paper_r: float
    paper_t: float
    spot_r: float
    spot_t: float
    #: The spot's contrast from the left and from the right, and whether it is seen.
    contrast_left: float
    contrast_right: float
    seen_left: bool
    seen_right: bool
    #: Where the light is equal, and where the spot vanishes from the left and
    #: from the right (``None`` for a spot that never shows), m from the left lamp.
    balance_m: float
    null_left_m: float | None
    null_right_m: float | None
    #: The stretch where it is seen from neither side, m; and the error of the
    #: lamps' ratio read at its ends (``None`` where it runs to a lamp).
    band_from_m: float
    band_to_m: float
    error_low: float | None
    error_high: float | None
    #: The right lamp in left lamps, from the distances read now and truly; the error.
    found_ratio: float
    true_ratio: float
    found_error: float


def figures(bench: Bench) -> PhotometerFigures:
    """The page's numbers for ``bench``."""
    plain, greased = paper(), spot(bench.grease)
    rho = ratio(bench)
    left_lx = bench.open_share * illuminance_lx(LAMPS[bench.left], bench.position_m)
    right_lx = illuminance_lx(LAMPS[bench.right], bench.length_m - bench.position_m)
    paper_r, paper_t = plain.reflectance, plain.transmittance
    contrast_left, contrast_right = contrast(rho, 1.0, plain, greased), contrast(1.0, rho, plain, greased)
    seen_left, seen_right = abs(contrast_left) >= bench.threshold, abs(contrast_right) >= bench.threshold
    zero = null_ratio(plain, greased)
    lo, hi = band(plain, greased, bench.threshold)
    # The stretch runs from the paper nearer the left lamp (more light from the left, ρ_hi) to the right.
    error_low = lo - 1 if lo > 0 else None
    error_high = hi - 1 if math.isfinite(hi) else None
    gap = bench.length_m - bench.position_m
    found_ratio = bench.open_share * (gap / bench.position_m) ** 2
    true_ratio = LAMPS[bench.right] / LAMPS[bench.left]
    # Read here, the distances are off by ρ: found/true = s·I_L·(L − x)²/(I_R·x²).
    found_error = found_ratio / true_ratio - 1
    return PhotometerFigures(
        left_cd=LAMPS[bench.left],
        right_cd=LAMPS[bench.right],
        left_lx=left_lx,
        right_lx=right_lx,
        ratio=rho,
        paper_r=paper_r,
        paper_t=paper_t,
        spot_r=greased.reflectance,
        spot_t=greased.transmittance,
        contrast_left=contrast_left,
        contrast_right=contrast_right,
        seen_left=seen_left,
        seen_right=seen_right,
        balance_m=position_for(bench, 1.0),
        null_left_m=position_for(bench, zero) if zero is not None else None,
        null_right_m=position_for(bench, 1 / zero) if zero is not None else None,
        band_from_m=position_for(bench, hi) if error_high is not None else 0.0,
        band_to_m=position_for(bench, lo) if error_low is not None else bench.length_m,
        error_low=error_low,
        error_high=error_high,
        found_ratio=found_ratio,
        true_ratio=true_ratio,
        found_error=found_error,
    )
