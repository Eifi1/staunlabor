"""Egg white turns to snow (the page ``eggwhite``): one egg white and its weight in sugar under the whisk, the bubbles that grow so many
that they press on each other, and the drop of yolk whose fat takes the bubbles' skins from the protein.

**The whisk** (:func:`_whisked`). J. E. Spencer (M.Sc. thesis, University of Manitoba, 2006) beat egg white with as much sugar in a kitchen
mixer and gave the share of air after seven times, his table 5: 0.31 after 30 s, 0.65 after 180 s, 0.81 after 1065 s. The curve laid
through them here is ``φ = 0.853·t/(t + 53.5 s)``, both numbers fitted by least squares; it misses no reading by more than 0.01. The
bubbles' mean radius, volume over surface, was 20.2 µm at the end (his table 12); between 60 s and 1065 s the other mean he drew, the
geometric one, fell from some 22 to 13 µm (read off his figure 59), and the same power of the time, ``t^(−0.19)``, is used for ours.

**The skins.** Bubbles of radius ``R`` have ``3/R`` of surface for every volume of air. Protein covers it with 1.5 mg a square metre, as
ovalbumin does (P. A. Wierenga, thesis, Wageningen 2005): some 50 of the white's 3600 mg.

**The yolk.** A drop, 50 mg, is 26.54 % fat; spread as thin as Lord Rayleigh's olive oil, 1.63 nm, it would cover 9 m². The page's own
rule: all of it goes to the skins, and a bubble stays only where protein has its skin, so the air shrinks by the share the fat takes.

**The stiffness** (:func:`stiffness_pa`). Below an air share of 0.64 round bubbles do not touch for good and the foam runs. Above it takes
a stress of ``τ = 0.5·(γ/R)·(φ − 0.64)²`` to make it flow (T. G. Roberts and others, 2020, after Mason and after Princen and Kiss). A
straight-sided lump under its own weight is sheared most at its foot, by half the pressure there (Tresca), so it stands up to
``h = 2τ/(ρ·g)``.

**What it leaves out.** The formula knows only the surface tension. Spencer's egg-white foam bore 95 Pa where it gives 37, because the
linked proteins make the skins themselves stiff. Also left out: how the proteins unfold, the liquid that drains off, bubbles that
grow at others' cost, beating too long, acid, copper, and everything a yolk does besides (whole egg with sugar still foams to 70 % air).
"""

from __future__ import annotations

from dataclasses import dataclass

G0 = 9.80665
#: The bowl: one large egg's white, g (Wikipedia, "Egg white"), its protein, g, as much sugar as white, and the liquid's density, kg/m³
#: (D. Daugelaite, thesis, Manitoba 2011, table 6.1).
WHITE_G = 33.0
PROTEIN_G = 3.6
LIQUID_KG_M3 = 1226.0
#: The curve through Spencer's shares of air: its ceiling and the time at half of it, s.
CEILING = 0.853
HALF_S = 53.5
#: The bubbles' mean radius at the end, µm, that time, s, and the power it falls with.
END_UM = 20.2
END_S = 1065.0
FINER = 0.19
#: Protein on a skin, mg/m².
PROTEIN_MG_M2 = 1.5
#: A drop of yolk, mg, the fat in it, and the fat's film: its thickness, nm, and the oil's density, g/cm³ (Rayleigh).
DROP_MG = 50.0
FAT_SHARE = 0.2654
FILM_NM = 1.63
OIL_G_CM3 = 0.9
#: The share of air at which bubbles jam, the formula's factor, and egg white's surface tension, N/m (Daugelaite's table 6.1).
JAMMED = 0.64
FACTOR = 0.5
TENSION_N_M = 0.050
#: Spencer's tables 7 and 6: the stress foams of egg white and of whole egg, both with sugar, bore before they flowed, Pa, by the seconds
#: of whisking.
MEASURED_S = (0.0, 30.0, 60.0, 120.0, 180.0, 345.0, 705.0, 1065.0)
WHITE_PA = (0.122, 1.059, 1.007, 4.715, 12.222, 56.497, 96.722, 94.738)
WHOLE_PA = (0.0, 0.423, 1.340, 1.861, 3.837, 5.267, 5.759, 6.635)

#: The sliders' ends: seconds of whisking, drops of yolk.
WHISK_S = (0.0, 1065.0)
YOLK_DROPS = (0.0, 4.0)


@dataclass(frozen=True)
class Bowl:
    """How long the whisk has run, s, and how many drops of yolk fell in."""

    whisk_s: float = 1065.0
    yolk_drops: float = 0.0


@dataclass(frozen=True)
class Figures:
    """The foam: its share of air, volume, mL, and density, g/mL; the bubbles' mean radius, µm; the skin whisked, m², what the yolk's fat
    could cover, m², and the share of the skins that is; the protein in the skins that stay, mg, and
    the share of the white's protein that is; the stress it bears, Pa; how high a lump
    of it stands, cm; and what Spencer measured after so long, without yolk and with whole egg, Pa, straight lines between his readings."""

    air_share: float
    volume_ml: float
    density_g_ml: float
    radius_um: float
    skin_m2: float
    fat_m2: float
    lost: float
    protein_mg: float
    spent: float
    stiff_pa: float
    lump_cm: float
    white_pa: float
    whole_pa: float


def _check(bowl: Bowl) -> None:
    for name, (low, high) in (("whisk_s", WHISK_S), ("yolk_drops", YOLK_DROPS)):
        # Written so that not-a-number is refused too.
        if not low <= getattr(bowl, name) <= high:
            raise ValueError(f"{name} must be {low:g} to {high:g}")


def _whisked(seconds: float) -> tuple[float, float]:
    """The share of air and the bubbles' mean radius, µm, after so long under the whisk; without air no bubble, radius naught."""
    if seconds == 0:
        return 0.0, 0.0
    return CEILING * seconds / (seconds + HALF_S), END_UM * (seconds / END_S) ** -FINER


def stiffness_pa(air_share: float, radius_um: float, tension_n_m: float = TENSION_N_M) -> float:
    """The stress a foam bears before it flows; none while its bubbles have room."""
    if air_share <= JAMMED:
        return 0.0
    return FACTOR * tension_n_m / (radius_um * 1e-6) * (air_share - JAMMED) ** 2


def _between(seconds: float, readings: tuple[float, ...]) -> float:
    """The readings at a time between two of them, along a straight line."""
    k = next(i for i in range(1, len(MEASURED_S)) if seconds <= MEASURED_S[i])
    along = (seconds - MEASURED_S[k - 1]) / (MEASURED_S[k] - MEASURED_S[k - 1])
    return readings[k - 1] + along * (readings[k] - readings[k - 1])


def figures(bowl: Bowl) -> Figures:
    """Everything the page shows of one bowl."""
    _check(bowl)
    share, radius = _whisked(bowl.whisk_s)
    grams = 2 * WHITE_G
    liquid = grams / (LIQUID_KG_M3 / 1000)
    air = liquid * share / (1 - share)
    # A millilitre of air in bubbles of a micrometre's radius has 3 m² of skin.
    skin = 3 * air / radius if radius else 0.0
    # A gram a cubic centimetre, a nanometre thick, is a milligram a square metre.
    fat = bowl.yolk_drops * DROP_MG * FAT_SHARE / (FILM_NM * OIL_G_CM3)
    lost = min(1.0, fat / skin) if skin else 0.0
    volume = liquid + air * (1 - lost)
    held = 1 - liquid / volume
    density = grams / volume
    stiff = stiffness_pa(held, radius)
    protein = PROTEIN_MG_M2 * skin * (1 - lost)
    return Figures(
        air_share=held,
        volume_ml=volume,
        density_g_ml=density,
        radius_um=radius,
        skin_m2=skin,
        fat_m2=fat,
        lost=lost,
        protein_mg=protein,
        spent=protein / (1000 * PROTEIN_G),
        stiff_pa=stiff,
        lump_cm=100 * 2 * stiff / (1000 * density * G0),
        white_pa=_between(bowl.whisk_s, WHITE_PA),
        whole_pa=_between(bowl.whisk_s, WHOLE_PA),
    )
