/**
 * Average annual insurance premiums by state (USD), blended from NAIC
 * homeowners (HO-3, $300k dwelling) and auto (full coverage) market data.
 * `homePer1k` is the average annual premium per $1,000 of dwelling coverage.
 */

export interface StateInsuranceRates {
  homePer1k: number;
  autoAnnual: number;
  /** Share of homeowners in the state who are fully insured against the
   * state's dominant hazard (e.g. flood/quake riders are usually excluded). */
  hazardCoverageRate: number;
}

export const INSURANCE_RATES: Record<string, StateInsuranceRates> = {
  AL: { homePer1k: 6.1, autoAnnual: 1860, hazardCoverageRate: 0.62 },
  AK: { homePer1k: 3.4, autoAnnual: 1676, hazardCoverageRate: 0.55 },
  AZ: { homePer1k: 3.7, autoAnnual: 1810, hazardCoverageRate: 0.71 },
  AR: { homePer1k: 6.3, autoAnnual: 1908, hazardCoverageRate: 0.6 },
  CA: { homePer1k: 4.2, autoAnnual: 2291, hazardCoverageRate: 0.41 },
  CO: { homePer1k: 5.9, autoAnnual: 2121, hazardCoverageRate: 0.66 },
  CT: { homePer1k: 4.6, autoAnnual: 1750, hazardCoverageRate: 0.78 },
  DE: { homePer1k: 3.1, autoAnnual: 2063, hazardCoverageRate: 0.76 },
  DC: { homePer1k: 3.6, autoAnnual: 2157, hazardCoverageRate: 0.8 },
  FL: { homePer1k: 10.9, autoAnnual: 2694, hazardCoverageRate: 0.47 },
  GA: { homePer1k: 5.2, autoAnnual: 2181, hazardCoverageRate: 0.68 },
  HI: { homePer1k: 2.0, autoAnnual: 1517, hazardCoverageRate: 0.52 },
  ID: { homePer1k: 3.9, autoAnnual: 1428, hazardCoverageRate: 0.69 },
  IL: { homePer1k: 4.8, autoAnnual: 1806, hazardCoverageRate: 0.74 },
  IN: { homePer1k: 4.7, autoAnnual: 1539, hazardCoverageRate: 0.72 },
  IA: { homePer1k: 5.4, autoAnnual: 1428, hazardCoverageRate: 0.71 },
  KS: { homePer1k: 7.4, autoAnnual: 1900, hazardCoverageRate: 0.65 },
  KY: { homePer1k: 5.6, autoAnnual: 2228, hazardCoverageRate: 0.66 },
  LA: { homePer1k: 9.8, autoAnnual: 2864, hazardCoverageRate: 0.45 },
  ME: { homePer1k: 3.3, autoAnnual: 1215, hazardCoverageRate: 0.79 },
  MD: { homePer1k: 3.8, autoAnnual: 2098, hazardCoverageRate: 0.77 },
  MA: { homePer1k: 4.4, autoAnnual: 1726, hazardCoverageRate: 0.78 },
  MI: { homePer1k: 4.5, autoAnnual: 2640, hazardCoverageRate: 0.73 },
  MN: { homePer1k: 5.8, autoAnnual: 1760, hazardCoverageRate: 0.72 },
  MS: { homePer1k: 7.9, autoAnnual: 1979, hazardCoverageRate: 0.53 },
  MO: { homePer1k: 5.9, autoAnnual: 1944, hazardCoverageRate: 0.67 },
  MT: { homePer1k: 5.6, autoAnnual: 1889, hazardCoverageRate: 0.64 },
  NE: { homePer1k: 8.1, autoAnnual: 1700, hazardCoverageRate: 0.66 },
  NV: { homePer1k: 3.2, autoAnnual: 2426, hazardCoverageRate: 0.7 },
  NH: { homePer1k: 3.2, autoAnnual: 1307, hazardCoverageRate: 0.8 },
  NJ: { homePer1k: 3.5, autoAnnual: 2240, hazardCoverageRate: 0.74 },
  NM: { homePer1k: 4.7, autoAnnual: 1773, hazardCoverageRate: 0.66 },
  NY: { homePer1k: 4.3, autoAnnual: 2550, hazardCoverageRate: 0.75 },
  NC: { homePer1k: 5.0, autoAnnual: 1446, hazardCoverageRate: 0.69 },
  ND: { homePer1k: 6.0, autoAnnual: 1364, hazardCoverageRate: 0.68 },
  OH: { homePer1k: 4.0, autoAnnual: 1417, hazardCoverageRate: 0.75 },
  OK: { homePer1k: 9.4, autoAnnual: 2138, hazardCoverageRate: 0.58 },
  OR: { homePer1k: 3.0, autoAnnual: 1678, hazardCoverageRate: 0.6 },
  PA: { homePer1k: 3.9, autoAnnual: 1872, hazardCoverageRate: 0.76 },
  RI: { homePer1k: 5.1, autoAnnual: 2227, hazardCoverageRate: 0.74 },
  SC: { homePer1k: 5.7, autoAnnual: 2009, hazardCoverageRate: 0.58 },
  SD: { homePer1k: 6.6, autoAnnual: 1553, hazardCoverageRate: 0.67 },
  TN: { homePer1k: 5.5, autoAnnual: 1677, hazardCoverageRate: 0.68 },
  TX: { homePer1k: 8.6, autoAnnual: 2398, hazardCoverageRate: 0.55 },
  UT: { homePer1k: 3.0, autoAnnual: 1712, hazardCoverageRate: 0.72 },
  VT: { homePer1k: 3.3, autoAnnual: 1319, hazardCoverageRate: 0.79 },
  VA: { homePer1k: 3.9, autoAnnual: 1622, hazardCoverageRate: 0.75 },
  WA: { homePer1k: 3.5, autoAnnual: 1771, hazardCoverageRate: 0.62 },
  WV: { homePer1k: 4.2, autoAnnual: 1758, hazardCoverageRate: 0.7 },
  WI: { homePer1k: 3.9, autoAnnual: 1396, hazardCoverageRate: 0.76 },
  WY: { homePer1k: 4.9, autoAnnual: 1742, hazardCoverageRate: 0.65 },
};

export const NATIONAL_AVG_RATES: StateInsuranceRates = {
  homePer1k: 5.0,
  autoAnnual: 1895,
  hazardCoverageRate: 0.66,
};

export function ratesForState(stateCode: string): StateInsuranceRates {
  return INSURANCE_RATES[stateCode.toUpperCase()] ?? NATIONAL_AVG_RATES;
}
