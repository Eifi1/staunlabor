"""Who can give blood to whom, checked: the child with 0 of parents who both hide an O (derived); the children of AB and 0; the share of AB that the
other groups let one expect, against the recruits of the Swiss army; whose red cells suit A and whose plasma suits B, as shares of the same recruits;
and the child with 0 when only the groups of the parents are known (derived).

Crow's article on Bernstein (Genetics 133, 1993) could not be opened; Bernstein's three forms are quoted from Wikipedia.
"""

from __future__ import annotations

from typing import Any

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import abo_groups as engine

_ABO = "https://en.wikipedia.org/wiki/ABO_blood_group_system"
_TYPE = "https://en.wikipedia.org/wiki/Blood_type"
_SWISS = "https://www.blutspende.ch/en/facts-about-blood/blood-groups"
_HIDDEN = Source(
    cite="English Wikipedia, “ABO blood group system”, section “Genetics”",
    url=_ABO,
    quote="A couple with type A and type B can also have a type O child if they are both heterozygous (IBi and IAi).",
)
_ONE = Source(
    cite="Swiss Transfusion SRC, “Blood groups”, section “Blood group inheritance” (read on 2026-12-28)",
    url=_SWISS,
    quote="Each parent passes only one allele of their alleles on to their child.",
)
_TABLE = Source(
    cite="Swiss Transfusion SRC, “Blood groups”, table “Rules of inheritance and possible blood groups of children” (read on 2026-12-28)",
    url=_SWISS,
    quote="O AB A or B",
)
_ARMY = Source(
    cite="“Blood Group Distribution in Switzerland – a Historical Comparison”, Transfusion Medicine and Hemotherapy 44, 210 (2017), table 1: "
    "group, number and % in 1940–1945, number and % in 2004–2015",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC5597946/",
    quote="A 130,201 47.2 55,514 45.2 […] B 23,263 8.4 12,068 9.8 […] AB 8,327 3.0 5,038 4.1 […] O 113,873 41.3 50,305 40.9",
)
_RULE = Source(
    cite="English Wikipedia, “Hardy–Weinberg principle”, section “Generalization for more than two alleles”",
    url="https://en.wikipedia.org/wiki/Hardy%E2%80%93Weinberg_principle",
    quote="the three-allele case is the trinomial expansion of (p + q + r)2",
)
_CELLS = Source(
    cite="English Wikipedia, “Blood type”, section “Red blood cell compatibility”",
    url=_TYPE,
    quote="a group A individual can receive blood only from individuals of groups A or O (with A being preferable)",
)
_PLASMA = Source(
    cite="English Wikipedia, “Blood type”, section “Plasma compatibility”",
    url=_TYPE,
    quote="In addition to donating to the same blood group, plasma from type AB can be given to A, B, and O; plasma from types A, B, and AB can be "
    "given to O.",
)

#: The shares of the forms A, B and O that the page starts with.
_P, _Q, _R = 0.288, 0.073, 0.639


def _setting(**change: Any) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "mother": "AO",
        "father": "BO",
        "receiver": "O",
        "product": "cells",
        "a_pct": 28.8,
        "b_pct": 7.3,
    }
    return page | change


def _figures(**change: Any) -> engine.BloodtypeFigures:
    return engine.figures(engine.Setup(**change))


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="%",
        # Half the mother's children get her O, half the father's get his.
        expected=lambda: 100 * 0.5 * 0.5,
        measured=lambda: _figures().chances_pct["O"],
        tolerance=1e-6,
        sources=(_HIDDEN, _ONE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="neither",
        unit="%",
        # Every child has A or B, none has a parent's group.
        expected=lambda: 100.0,
        measured=lambda: (
            _figures(mother="OO", father="AB").chances_pct["A"] + _figures(mother="OO", father="AB").chances_pct["B"]
        ),
        tolerance=1e-6,
        sources=(_TABLE,),
        setting=_setting(mother="OO", father="AB"),
    ),
    Case(
        key="ab",
        unit="%",
        expected=lambda: 4.1,
        measured=lambda: _figures().shares_pct["AB"],
        # The rule gives 4.20: real couples do not mix quite evenly, and the shares of A and B are rounded.
        tolerance=0.04,
        sources=(_ARMY, _RULE),
        setting=_setting(),
    ),
    Case(
        key="cells",
        unit="%",
        # The recruits with A and with 0.
        expected=lambda: 45.2 + 40.9,
        measured=lambda: _figures(receiver="A").donors_pct,
        tolerance=0.01,
        sources=(_CELLS, _ARMY),
        setting=_setting(receiver="A"),
    ),
    Case(
        key="plasma",
        unit="%",
        # The recruits with B and with AB.
        expected=lambda: 9.8 + 4.1,
        measured=lambda: _figures(receiver="B", product="plasma").donors_pct,
        # The rule gives 14.07, as for AB.
        tolerance=0.03,
        sources=(_PLASMA, _ARMY),
        setting=_setting(receiver="B", product="plasma"),
    ),
    Case(
        key="unknown",
        unit="%",
        expected=lambda: 100 * _R / (_P + 2 * _R) * _R / (_Q + 2 * _R),
        measured=lambda: _figures().unknown_pct,
        tolerance=1e-6,
        sources=(_RULE, _HIDDEN),
        derived=True,
        setting=_setting(),
    ),
)
