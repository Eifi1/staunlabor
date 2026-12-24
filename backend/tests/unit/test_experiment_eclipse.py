"""Not an eclipse every month: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: NASA's 224 eclipses of
the century, each at its new moon, of its kind, to 1.2 minutes and 0.0027 earth
radii; 224 of 1237 new moons, 18.1 %; the shadow up to 5.55 earth radii off, in
three months of four more than two; the seasons of 173.31 days, the saros; a
path tilted 1° with an eclipse every month; the umbra 4500 km short of the
ground at the mean distances; the refusals and the checks' words.
"""

from __future__ import annotations

import math
from collections import Counter

import pytest

from staunlabor.domain.checks import eclipse, results
from staunlabor.domain.experiments import eclipse_figures
from staunlabor.domain.experiments import eclipse_seasons as e

pytestmark = pytest.mark.unit

CENTURY = e.century()
ECLIPSES = [p for p in CENTURY if p.kind is not None]

#: "Eclipse Predictions by Fred Espenak (NASA's GSFC)": the Five Millennium Catalog of Solar Eclipses,
#: 2001 to 2100, https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html, read on 2026-12-23: the date and
#: the terrestrial time of greatest eclipse, the kind (P, A, H, T) and gamma.
CATALOGUE = """
2001-06-21 12:04:46 T -0.5701
2001-12-14 20:53:01 A 0.4089
2002-06-10 23:45:22 A 0.1993
2002-12-04 07:32:16 T -0.3020
2003-05-31 04:09:22 A 0.9960
2003-11-23 22:50:22 T -0.9638
2004-04-19 13:35:05 P -1.1335
2004-10-14 03:00:23 P 1.0348
2005-04-08 20:36:51 H -0.3473
2005-10-03 10:32:47 A 0.3306
2006-03-29 10:12:23 T 0.3843
2006-09-22 11:41:16 A -0.4062
2007-03-19 02:32:57 P 1.0728
2007-09-11 12:32:24 P -1.1255
2008-02-07 03:56:10 A -0.9570
2008-08-01 10:22:12 T 0.8307
2009-01-26 07:59:45 A -0.2820
2009-07-22 02:36:25 T 0.0698
2010-01-15 07:07:39 A 0.4002
2010-07-11 19:34:38 T -0.6788
2011-01-04 08:51:42 P 1.0627
2011-06-01 21:17:18 P 1.2130
2011-07-01 08:39:30 P -1.4917
2011-11-25 06:21:24 P -1.0536
2012-05-20 23:53:54 A 0.4828
2012-11-13 22:12:55 T -0.3719
2013-05-10 00:26:20 A -0.2694
2013-11-03 12:47:36 H 0.3272
2014-04-29 06:04:33 A -1.0000
2014-10-23 21:45:39 P 1.0908
2015-03-20 09:46:47 T 0.9454
2015-09-13 06:55:19 P -1.1004
2016-03-09 01:58:19 T 0.2609
2016-09-01 09:08:02 A -0.3330
2017-02-26 14:54:33 A -0.4578
2017-08-21 18:26:40 T 0.4367
2018-02-15 20:52:33 P -1.2116
2018-07-13 03:02:16 P -1.3542
2018-08-11 09:47:28 P 1.1476
2019-01-06 01:42:38 P 1.1417
2019-07-02 19:24:07 T -0.6466
2019-12-26 05:18:53 A 0.4135
2020-06-21 06:41:15 A 0.1209
2020-12-14 16:14:39 T -0.2939
2021-06-10 10:43:07 A 0.9152
2021-12-04 07:34:38 T -0.9526
2022-04-30 20:42:36 P -1.1901
2022-10-25 11:01:20 P 1.0701
2023-04-20 04:17:56 H -0.3952
2023-10-14 18:00:41 A 0.3753
2024-04-08 18:18:29 T 0.3431
2024-10-02 18:46:13 A -0.3509
2025-03-29 10:48:36 P 1.0405
2025-09-21 19:43:04 P -1.0651
2026-02-17 12:13:06 A -0.9743
2026-08-12 17:47:06 T 0.8977
2027-02-06 16:00:48 A -0.2952
2027-08-02 10:07:50 T 0.1421
2028-01-26 15:08:59 A 0.3901
2028-07-22 02:56:40 T -0.6056
2029-01-14 17:13:48 P 1.0553
2029-06-12 04:06:13 P 1.2943
2029-07-11 15:37:19 P -1.4191
2029-12-05 15:03:58 P -1.0609
2030-06-01 06:29:13 A 0.5626
2030-11-25 06:51:37 T -0.3867
2031-05-21 07:16:04 A -0.1970
2031-11-14 21:07:31 H 0.3078
2032-05-09 13:26:42 A -0.9375
2032-11-03 05:34:13 P 1.0643
2033-03-30 18:02:36 T 0.9778
2033-09-23 13:54:31 P -1.1583
2034-03-20 10:18:45 T 0.2894
2034-09-12 16:19:28 A -0.3936
2035-03-09 23:05:54 A -0.4368
2035-09-02 01:56:46 T 0.3727
2036-02-27 04:46:49 P -1.1942
2036-07-23 10:32:06 P -1.4250
2036-08-21 17:25:45 P 1.0825
2037-01-16 09:48:55 P 1.1477
2037-07-13 02:40:36 T -0.7246
2038-01-05 13:47:11 A 0.4169
2038-07-02 13:32:55 A 0.0398
2038-12-26 01:00:10 T -0.2881
2039-06-21 17:12:54 A 0.8312
2039-12-15 16:23:46 T -0.9458
2040-05-11 03:43:02 P -1.2529
2040-11-04 19:09:02 P 1.0993
2041-04-30 11:52:21 T -0.4492
2041-10-25 01:36:22 A 0.4133
2042-04-20 02:17:30 T 0.2956
2042-10-14 02:00:42 A -0.3030
2043-04-09 18:57:49 T 1.0031
2043-10-03 03:01:49 A -1.0102
2044-02-28 20:24:39 A -0.9954
2044-08-23 01:17:02 T 0.9613
2045-02-16 23:56:07 A -0.3125
2045-08-12 17:42:39 T 0.2116
2046-02-05 23:06:26 A 0.3765
2046-08-02 10:21:13 T -0.5350
2047-01-26 01:33:18 P 1.0450
2047-06-23 10:52:31 P 1.3766
2047-07-22 22:36:17 P -1.3477
2047-12-16 23:50:12 P -1.0661
2048-06-11 12:58:53 A 0.6468
2048-12-05 15:35:27 T -0.3973
2049-05-31 13:59:59 A -0.1187
2049-11-25 05:33:48 H 0.2943
2050-05-20 20:42:50 H -0.8688
2050-11-14 13:30:53 P 1.0447
2051-04-11 02:10:39 P 1.0169
2051-10-04 21:02:14 P -1.2094
2052-03-30 18:31:53 T 0.3238
2052-09-22 23:39:10 A -0.4480
2053-03-20 07:08:19 A -0.4089
2053-09-12 09:34:09 T 0.3140
2054-03-09 12:33:40 P -1.1711
2054-08-03 18:04:02 P -1.4941
2054-09-02 01:09:34 P 1.0215
2055-01-27 17:54:05 P 1.1550
2055-07-24 09:57:50 T -0.8012
2056-01-16 22:16:45 A 0.4199
2056-07-12 20:21:59 A -0.0426
2057-01-05 09:47:52 T -0.2837
2057-07-01 23:40:15 A 0.7455
2057-12-26 01:14:35 T -0.9405
2058-05-22 10:39:25 P -1.3194
2058-06-21 00:19:35 P 1.4869
2058-11-16 03:23:07 P 1.1224
2059-05-11 19:22:16 T -0.5080
2059-11-05 09:18:15 A 0.4454
2060-04-30 10:10:00 T 0.2422
2060-10-24 09:24:10 A -0.2625
2061-04-20 02:56:49 T 0.9578
2061-10-13 10:32:10 A -0.9639
2062-03-11 04:26:16 P -1.0238
2062-09-03 08:54:27 P 1.0191
2063-02-28 07:43:30 A -0.3360
2063-08-24 01:22:11 T 0.2771
2064-02-17 07:00:23 A 0.3597
2064-08-12 17:46:06 T -0.4652
2065-02-05 09:52:26 P 1.0336
2065-07-03 17:33:52 P 1.4619
2065-08-02 05:34:17 P -1.2759
2065-12-27 08:39:56 P -1.0688
2066-06-22 19:25:48 A 0.7330
2066-12-17 00:23:40 T -0.4043
2067-06-11 20:42:26 A -0.0387
2067-12-06 14:03:43 H 0.2845
2068-05-31 03:56:39 T -0.7970
2068-11-24 21:32:30 P 1.0299
2069-04-21 10:11:09 P 1.0624
2069-05-20 17:53:18 P -1.4852
2069-10-15 04:19:56 P -1.2524
2070-04-11 02:36:09 T 0.3652
2070-10-04 07:08:57 A -0.4950
2071-03-31 15:01:06 A -0.3739
2071-09-23 17:20:28 T 0.2620
2072-03-19 20:10:31 P -1.1405
2072-09-12 08:59:20 T 0.9655
2073-02-07 01:55:59 P 1.1651
2073-08-03 17:15:23 T -0.8763
2074-01-27 06:44:15 A 0.4251
2074-07-24 03:10:32 A -0.1242
2075-01-16 18:36:04 T -0.2799
2075-07-13 06:05:44 A 0.6583
2076-01-06 10:07:27 T -0.9373
2076-06-01 17:31:22 P -1.3897
2076-07-01 06:50:43 P 1.4005
2076-11-26 11:43:01 P 1.1401
2077-05-22 02:46:05 T -0.5725
2077-11-15 17:07:56 A 0.4705
2078-05-11 17:56:55 T 0.1838
2078-11-04 16:55:44 A -0.2285
2079-05-01 10:50:13 T 0.9081
2079-10-24 18:11:21 A -0.9243
2080-03-21 12:20:15 P -1.0578
2080-09-13 16:38:09 P 1.0723
2081-03-10 15:23:31 A -0.3653
2081-09-03 09:07:31 T 0.3378
2082-02-27 14:47:00 A 0.3361
2082-08-24 01:16:21 T -0.4004
2083-02-16 18:06:36 P 1.0170
2083-07-15 00:14:23 P 1.5465
2083-08-13 12:34:41 P -1.2064
2084-01-07 17:30:24 P -1.0715
2084-07-03 01:50:26 A 0.8208
2084-12-27 09:13:48 T -0.4094
2085-06-22 03:21:16 A 0.0452
2085-12-16 22:37:48 A 0.2786
2086-06-11 11:07:14 T -0.7215
2086-12-06 05:38:55 P 1.0194
2087-05-02 18:04:42 P 1.1139
2087-06-01 01:27:14 P -1.4186
2087-10-26 11:46:57 P -1.2882
2088-04-21 10:31:49 T 0.4135
2088-10-14 14:48:05 A -0.5349
2089-04-10 22:44:42 A -0.3319
2089-10-04 01:15:23 T 0.2167
2090-03-31 03:38:08 P -1.1028
2090-09-23 16:56:36 T 0.9157
2091-02-18 09:54:40 P 1.1779
2091-08-15 00:34:43 T -0.9490
2092-02-07 15:10:20 A 0.4322
2092-08-03 09:59:33 A -0.2044
2093-01-27 03:22:16 T -0.2737
2093-07-23 12:32:04 A 0.5717
2094-01-16 18:59:03 T -0.9333
2094-06-13 00:22:11 P -1.4613
2094-07-12 13:24:35 P 1.3150
2094-12-07 20:05:56 P 1.1547
2095-06-02 10:07:40 T -0.6396
2095-11-27 01:02:57 A 0.4903
2096-05-22 01:37:14 T 0.1196
2096-11-15 00:36:15 A -0.2018
2097-05-11 18:34:31 T 0.8516
2097-11-04 02:01:25 A -0.8926
2098-04-01 20:02:31 P -1.1005
2098-09-25 00:31:16 P 1.1184
2098-10-24 10:36:11 P -1.5407
2099-03-21 22:54:32 A -0.4016
2099-09-14 16:57:53 T 0.3942
2100-03-10 22:28:11 A 0.3077
2100-09-04 08:49:20 T -0.3384
"""
#: ΔT, the terrestrial time less the clocks', in the catalogue's last row (09734, 2100 Sep 04), seconds.
LAST_DELTA_T_S = 204
KIND = {"P": "partial", "A": "annular", "H": "hybrid", "T": "total"}


def test_every_eclipse_of_nasas_century_is_found_and_no_other():
    rows = [line.split() for line in CATALOGUE.strip().splitlines()]
    assert len(rows) == len(ECLIPSES) == 224
    minutes, radii = [], []
    for (date, time, kind, gamma), p in zip(rows, ECLIPSES, strict=True):
        year, month, day = (int(x) for x in date.split("-"))
        h, m, s = (int(x) for x in time.split(":"))
        found = e.calendar(p.jde)
        assert found[:3] == (year, month, day), date
        assert p.kind == KIND[kind], date
        minutes.append(abs(found[3] - h - m / 60 - s / 3600) * 60)
        radii.append(abs(p.gamma - float(gamma)))
    assert max(minutes) < 1.2
    assert max(radii) < 0.0027
    assert Counter(p.kind for p in ECLIPSES) == {"partial": 77, "annular": 72, "total": 68, "hybrid": 7}


def test_two_to_four_eclipses_in_each_of_the_centurys_years():
    years = Counter(e.calendar(p.jde)[0] for p in ECLIPSES)
    assert len(years) == 100
    # NASA's own count: "Number of Years with 2 Eclipses: 82 … 3 Eclipses: 12 … 4 Eclipses: 6".
    assert Counter(years.values()) == {2: 82, 3: 12, 4: 6}


def test_fewer_than_one_new_moon_in_five_brings_an_eclipse():
    assert len(CENTURY) == 1237
    assert round(100 * len(ECLIPSES) / len(CENTURY), 1) == 18.1
    off = [abs(p.gamma) for p in CENTURY]
    assert round(max(off), 2) == 5.55
    # In three months of four the axis passes more than two earth radii off.
    assert round(sum(x > 2 for x in off) / len(off), 2) == 0.75
    assert e.calendar(CENTURY[0].jde)[:3] == (2001, 1, 24)
    assert e.calendar(CENTURY[-1].jde)[:3] == (2100, 12, 31)


def test_the_tilt_lifts_the_moon_more_than_five_earth_radii():
    assert round(e.OFFSET_RADII, 1) == 5.4
    assert round(e.MOON_KM / e.EARTH_RADIUS_KM, 1) == 60.3
    # What the shadow may be off: the earth's radius, and the penumbra's half of one.
    reach = [e.TOUCH + p.u for p in CENTURY]
    assert (round(min(reach), 2), round(max(reach), 2)) == (1.53, 1.57)


def test_the_first_new_moons_of_2027():
    f = eclipse_figures(e.Setup())
    assert (f.year, f.month, f.day, f.passing.kind) == (2027, 1, 7, None)
    assert round(f.passing.gamma, 2) == -3.19
    assert round(f.gap_km, -2) == 10300
    assert (f.next_moon, round(f.next_d or 0, 1), f.year_count, f.century_count) == (335, 29.8, 2, 224)
    ring = eclipse_figures(e.Setup(335))
    assert (ring.month, ring.day, ring.passing.kind) == (2, 6, "annular")
    total = eclipse_figures(e.Setup(341))
    assert (total.month, total.day, total.passing.kind) == (8, 2, "total")
    # NASA's track of 2 August 2027 is 258 km wide where the sun stands 82° high, nearly overhead.
    assert total.ground_km == pytest.approx(258, rel=0.01)
    # "Solar eclipse of August 2, 2027", its table: the penumbra on the earth from 07:31:21.9 to 12:44:21.3 UTC.
    assert total.hours == pytest.approx(5 + 12 / 60 + 59.4 / 3600, rel=0.005)
    assert round(total.hours or 0, 1) == 5.2


def test_the_words_about_the_calendar():
    # "A year has 12 or 13" new moons; the total eclipse of the check cases; the clocks a good minute behind.
    assert set(Counter(e.calendar(p.jde)[0] for p in CENTURY).values()) == {12, 13}
    august = eclipse_figures(e.Setup(329))
    assert (august.year, august.month, august.day, august.passing.kind) == (2026, 8, 12, "total")
    assert round(eclipse_figures(e.Setup(341)).ground_km or 0, -1) == 260
    assert round(abs(e.passing(341).gamma), 2) == 0.14
    assert e.passing(341 + e.SAROS_MOONS).kind == "total"
    # NASA's ΔT in the rows of 2026 and 2027, seconds.
    row = next(c for c in eclipse.CASES if c.key == "hour").sources[0].quote
    assert int(row.split()[5]) == 76
    # And in its last row, 4 September 2100, read on 2026-12-24: "a good three minutes".
    assert 3 < LAST_DELTA_T_S / 60 < 3.5


def test_the_total_eclipse_that_crosses_switzerland():
    # 3 September 2081 ("Solar eclipse of September 3, 2081" names Switzerland on its path; the engine has no places).
    f = eclipse_figures(e.Setup(1010))
    assert (f.year, f.month, f.day, f.passing.kind) == (2081, 9, 3, "total")


def test_the_seasons_and_the_saros():
    assert round(e.season_d(), 2) == 173.31
    assert round(e.NODE_STEP_DEG - 360, 4) == 30.6705
    assert round(e.SYNODIC_D, 1) == 29.5
    assert round(e.SAROS_MOONS * e.SYNODIC_D, 2) == 6585.32
    assert round(242 * 27.212221, 2) == 6585.36
    # How far a new moon has moved against the node after a saros: 242 rounds less so much.
    assert round(242 * 360 - e.SAROS_MOONS * e.NODE_STEP_DEG, 2) == 0.48
    first, second = e.passing(341), e.passing(341 + e.SAROS_MOONS)
    assert e.calendar(second.jde)[:3] == (2045, 8, 12)
    assert (round(first.gamma, 2), round(second.gamma, 2)) == (0.14, 0.21)
    # The third of a day over: the earth has turned a third further, 7.6 hours here.
    assert round((second.jde - first.jde) % 1 * 24, 1) == 7.6
    same = [p for p in ECLIPSES if p.moon + 223 <= e.LAST_MOON]
    assert sum(e.passing(p.moon + 223).kind is not None for p in same) / len(same) > 0.97


def test_a_flatter_path_brings_more_eclipses():
    count = {tilt: sum(p.kind is not None for p in e.century(tilt)) for tilt in (0.0, 1.0, 2.0, 6.0)}
    assert count == {0.0: 1237, 1.0: 1237, 2.0: 693, 6.0: 208}
    flat = eclipse_figures(e.Setup(341, 0.0))
    assert (flat.passing.gamma, flat.year_count, flat.passing.slope) == (0.0, 13, 0.0)


def test_the_umbra_ends_short_of_the_ground_at_the_mean_distances():
    def umbra_km(moon_km: float) -> float:
        return e.MOON_RADIUS_KM * (e.AU_KM - moon_km) / (e.SUN_RADIUS_KM - e.MOON_RADIUS_KM)

    mean = e.UMBRA_KM
    assert mean == umbra_km(e.MOON_KM)
    to_ground = e.MOON_KM - e.EARTH_RADIUS_KM
    assert round(mean, -2) == 373_500
    assert round(to_ground, -2) == 378_000
    # The side view: the umbra's tip lies before the earth, not at its middle.
    assert (e.MOON_KM - mean) / e.EARTH_RADIUS_KM == pytest.approx(1.71, abs=0.005)
    assert round(to_ground - mean, -2) == 4500
    assert umbra_km(e.MOON_NEAR_KM) > e.MOON_NEAR_KM - e.EARTH_RADIUS_KM
    assert umbra_km(e.MOON_FAR_KM) < e.MOON_FAR_KM - e.EARTH_RADIUS_KM
    assert round(e.MOON_NEAR_KM - e.EARTH_RADIUS_KM, -3) == 357_000
    assert round(e.MOON_FAR_KM - e.EARTH_RADIUS_KM, -3) == 399_000


def test_the_way_past_the_earth_agrees_with_the_moons_motion():
    # The moon's mean way round against the sun, in earth radii an hour, along its tilted path.
    n = 2 * math.pi * e.MOON_KM / e.EARTH_RADIUS_KM / (e.SYNODIC_D * 24)
    speeds = [p.speed for p in CENTURY]
    assert min(speeds) < n < max(speeds)
    assert (round(min(speeds), 2), round(max(speeds), 2)) == (0.51, 0.59)
    # Near a node the way climbs or falls by the tilt, a little steeper since the sun moves too: 5.6°.
    assert round(math.degrees(max(abs(p.slope) for p in CENTURY)), 1) == 5.6


def test_the_bars_count_every_new_moon_once():
    bars = e.bars()
    assert sum(n for n, _ in bars) == 1237
    assert sum(hit for _, hit in bars) == 224
    assert all(hit == 0 for (_, hit), i in zip(bars, range(28), strict=True) if not 10 <= i < 18)
    # The two heaps lie well off: the fullest bars start at four earth radii and more.
    fullest = sorted(range(28), key=lambda i: -bars[i][0])[:2]
    assert sorted((i - e.SIDE_BINS) * e.BIN for i in fullest) == [-5.0, 4.5]


def test_the_edges_of_the_kinds():
    assert e.kind_of(1.6, 0.02) is None
    assert e.kind_of(1.2, 0.02) == "partial"
    assert e.kind_of(1.0, 0.02) == "annular"
    assert e.kind_of(0.0, 0.004) == "hybrid"
    assert e.kind_of(0.99, 0.004) == "annular"
    assert e.hours_on_earth(e.passing(334)) is None
    assert e.ground_km(e.passing(359)) is None


@pytest.mark.parametrize("bad", [(12, 5.0), (1250, 5.0), (334, -0.1), (334, 6.1), (334, math.nan)])
def test_refuses_what_it_cannot_reckon(bad):
    with pytest.raises(ValueError, match=r"new moons run|path is tilted"):
        e.Setup(*bad)


def test_the_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("eclipse")}
    assert list(found) == ["century", "hour", "distance", "season", "saros", "flat"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["hour"].expected, 3) == 10.131
    assert round(found["hour"].measured, 3) == 10.138
    assert round(found["distance"].measured, 4) == 0.8989
    assert round(found["season"].measured, 4) == 173.31
    assert round(found["saros"].expected, 4) == 6585.3158
    assert round(found["saros"].measured, 4) == 6585.3160
    assert round(found["flat"].expected, 1) == 1236.8
