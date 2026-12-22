"""How blood loads and unloads oxygen (the page ``oxygen``): the share of
haemoglobin's seats that is taken at the oxygen pressure of the lung and at
that of the tissue, and what is handed over between the two.

**The curve** (:func:`saturation`). ``S = p^n/(p50^n + p^n)``, A. V. Hill's
equation of 1910: ``S`` is the share of the seats taken at the oxygen pressure
``p``, ``p50`` the pressure at which half of them are, ``n`` how strongly the four
seats of a molecule help one another. With 1 each seat is on its own, as in
muscle's myoglobin, which has a single one. Blood: ``p50`` 26.6 mmHg (Wikipedia,
"Oxygen-hemoglobin dissociation curve"), ``n`` 2.7 (Böning and others 2023). The
reference is Severinghaus' fit of 1979 to the standard curve
(:func:`severinghaus`), from which Hill's strays by 3.1 points of a hundred at
most, at 9 mmHg, and by less than 0.7 from 20 mmHg on.

**Acid** (:func:`shifted_p50`). Working tissue is more acid, and acid blood holds
its oxygen less tightly (Bohr's effect): ``ln p50`` falls by 1.2 for each unit of
pH, Severinghaus' fourth equation at 26.6 mmHg. The lung is held at pH 7.4.
``bohr`` is that 1.2, or 0 for a carrier with single seats, whose shift the
module does not model.

**The lung** (:func:`air_mmhg`, :func:`lung_mmhg`). The air's pressure over the
height is West's formula of 1996, made for the high mountains near the equator and in
summer; for the Alps it reads some 2 % too high against the standard
atmosphere. From it the alveolar gas equation takes the water vapour, 47 mmHg,
and the carbon dioxide breathed out against the oxygen, with 0.85 of it for each
oxygen (West and others 1983, on Everest). Breathing ``breathing`` times as much
air as at rest thins the same carbon dioxide out to ``40/breathing`` mmHg. The
blood leaves the lung at the lung's own pressure.

**Handed over** (:func:`figures`). ``1.34 ml`` of oxygen a gram and 150 g of
haemoglobin a litre, times the difference of the two saturations. For a given
pair of pressures the most is handed over at ``p50 = √(p_lung·p_tissue)``, and it
is ``tanh(n/4·ln(p_lung/p_tissue))`` of the seats (derived).

**What it leaves out.** The little oxygen dissolved in the blood; that the blood
reaches a few mmHg less than the lung's air holds; warmth, which shifts the curve
as acid does; the blood's own changes in the mountains (more haemoglobin, less
acid, more 2,3-BPG); how much blood flows, and what the tissue's cells need. The
visitor sets the tissue's pressure; in a body the need for oxygen sets it. Hill's
equation is a fit: it does not say how the seats help one another. No advice for
the ill or for climbers.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Oxygen's share of the air, the vapour in the lung and the carbon dioxide
#: there at rest, mmHg (Wikipedia, "Alveolar gas equation").
OXYGEN_SHARE = 0.21
VAPOUR_MMHG = 47.0
CO2_MMHG = 40.0
#: Carbon dioxide breathed out for each oxygen taken in (West and others 1983).
EXCHANGE = 0.85
#: The lung's blood, and Severinghaus' slope of ln p50 over the pH.
LUNG_PH = 7.4
BOHR = 1.2
#: What a litre of blood holds with every seat taken: 1.34 ml a gram, 150 g.
FULL_ML = 1.34 * 150.0


@dataclass(frozen=True)
class Blood:
    #: Where one breathes.
    height_m: float = 0.0
    #: How many times as much air as at rest.
    breathing: float = 1.0
    #: The oxygen pressure and the pH where the blood gives.
    tissue_mmhg: float = 40.0
    tissue_ph: float = 7.4
    #: The carrier: half full at this pressure, its seats helping one another so much.
    p50_mmhg: float = 26.6
    hill: float = 2.7
    #: How far acid shifts it: 1.2 for haemoglobin, 0 for single seats.
    bohr: float = BOHR

    def __post_init__(self) -> None:
        if not (math.isfinite(self.height_m) and 0 <= self.height_m <= 9_000):
            raise ValueError("the height is 0 to 9000 m")
        if not (math.isfinite(self.breathing) and 1 <= self.breathing <= 8):
            raise ValueError("one breathes 1 to 8 times as much air as at rest")
        if not (math.isfinite(self.tissue_mmhg) and 0.5 <= self.tissue_mmhg <= 150):
            raise ValueError("the tissue's oxygen pressure is 0.5 to 150 mmHg")
        if not (math.isfinite(self.tissue_ph) and 6.8 <= self.tissue_ph <= LUNG_PH):
            raise ValueError(f"the tissue's pH is 6.8 to {LUNG_PH:g}")
        if not (math.isfinite(self.p50_mmhg) and 1 <= self.p50_mmhg <= 100):
            raise ValueError("the carrier is half full at 1 to 100 mmHg")
        if not (math.isfinite(self.hill) and 1 <= self.hill <= 4):
            raise ValueError("Hill's coefficient is 1 to 4")
        if not (math.isfinite(self.bohr) and 0 <= self.bohr <= 3):
            raise ValueError("the shift by acid is 0 to 3 a unit of pH")


def _pressure(p: float) -> None:
    if not (math.isfinite(p) and 0 <= p <= 1_000):
        raise ValueError("an oxygen pressure is 0 to 1000 mmHg")


def saturation(p: float, p50: float, hill: float) -> float:
    """``p^n/(p50^n + p^n)``: the share of the seats taken at the pressure ``p``."""
    _pressure(p)
    if p == 0:
        return 0.0
    return 1 / (1 + (p50 / p) ** hill)


def severinghaus(p: float) -> float:
    """Severinghaus' fit of 1979 to the standard curve of human blood."""
    _pressure(p)
    cubic = p * p * p + 150 * p
    return cubic / (cubic + 23_400)


def shifted_p50(b: Blood) -> float:
    """The carrier's p50 in the tissue: larger, the more acid it is there."""
    return b.p50_mmhg * math.exp(b.bohr * (LUNG_PH - b.tissue_ph))


def air_mmhg(height_m: float) -> float:
    """The air's pressure at a height, West's formula of 1996."""
    km = height_m / 1_000
    return math.exp(6.63268 - 0.1112 * km - 0.00149 * km * km)


def lung_mmhg(height_m: float, breathing: float) -> float:
    """The oxygen pressure in the lung: the alveolar gas equation. Naught where
    breathing so little would leave none."""
    breathed_in = OXYGEN_SHARE * (air_mmhg(height_m) - VAPOUR_MMHG)
    taken = CO2_MMHG / breathing * (OXYGEN_SHARE + (1 - OXYGEN_SHARE) / EXCHANGE)
    return max(0.0, breathed_in - taken)


def pressure_for(share: float, p50: float, hill: float) -> float:
    """The pressure at which ``share`` of the seats is taken: Hill's equation turned round."""
    return p50 * (share / (1 - share)) ** (1 / hill)


@dataclass(frozen=True)
class OxygenFigures:
    air_mmhg: float
    #: The oxygen pressure in the lung, and where the blood gives: never above the lung's.
    lung_mmhg: float
    tissue_mmhg: float
    #: The share of the seats taken after the lung and after the tissue.
    loaded: float
    left: float
    #: Handed over: ml of oxygen a litre of blood, and as a share of the load (None without one).
    given_ml: float
    given_share: float | None
    #: What the same carrier would hand over with each seat on its own.
    lone_ml: float
    #: How low the tissue's pressure must fall for as much as blood hands over
    #: at rest at sea level; None where the load is less than that.
    rest_at_mmhg: float | None


def _given_ml(b: Blood, lung: float, tissue: float) -> float:
    return FULL_ML * (saturation(lung, b.p50_mmhg, b.hill) - saturation(tissue, shifted_p50(b), b.hill))


#: What a litre of blood hands over at rest at sea level: the page's start.
REST_ML = _given_ml(Blood(), lung_mmhg(0.0, 1.0), 40.0)


def figures(b: Blood) -> OxygenFigures:
    """The page's numbers for ``b``."""
    lung = lung_mmhg(b.height_m, b.breathing)
    tissue = min(b.tissue_mmhg, lung)
    loaded = saturation(lung, b.p50_mmhg, b.hill)
    given = _given_ml(b, lung, tissue)
    kept = loaded - REST_ML / FULL_ML
    return OxygenFigures(
        air_mmhg=air_mmhg(b.height_m),
        lung_mmhg=lung,
        tissue_mmhg=tissue,
        loaded=loaded,
        left=saturation(tissue, shifted_p50(b), b.hill),
        given_ml=given,
        given_share=given / (FULL_ML * loaded) if loaded > 0 else None,
        lone_ml=_given_ml(replace(b, hill=1.0, bohr=0.0), lung, tissue),
        rest_at_mmhg=pressure_for(kept, shifted_p50(b), b.hill) if kept > 0 else None,
    )
