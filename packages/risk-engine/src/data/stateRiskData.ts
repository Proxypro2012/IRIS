import type { HazardCode } from '@iris/shared';

/**
 * State-level baseline risk used when FEMA NRI county data is unavailable.
 * `baseScore` approximates the population-weighted mean NRI composite score
 * for the state; `hazardWeights` is the relative contribution of each major
 * hazard to that state's expected annual loss profile (weights sum to ~1).
 */

export interface StateRisk {
  baseScore: number;
  hazardWeights: Partial<Record<HazardCode, number>>;
}

export const STATE_RISK: Record<string, StateRisk> = {
  AL: { baseScore: 52, hazardWeights: { TRND: 0.3, HRCN: 0.25, SWND: 0.15, RFLD: 0.15, LTNG: 0.08, HAIL: 0.07 } },
  AK: { baseScore: 38, hazardWeights: { ERQK: 0.45, TSUN: 0.15, WNTW: 0.15, VLCN: 0.1, AVLN: 0.08, CWAV: 0.07 } },
  AZ: { baseScore: 44, hazardWeights: { WFIR: 0.32, HWAV: 0.25, DRGT: 0.18, RFLD: 0.15, SWND: 0.1 } },
  AR: { baseScore: 49, hazardWeights: { TRND: 0.32, RFLD: 0.2, SWND: 0.18, HAIL: 0.15, ISTM: 0.08, LTNG: 0.07 } },
  CA: { baseScore: 72, hazardWeights: { ERQK: 0.33, WFIR: 0.3, RFLD: 0.12, DRGT: 0.1, LNDS: 0.06, HWAV: 0.05, CFLD: 0.04 } },
  CO: { baseScore: 43, hazardWeights: { HAIL: 0.3, WFIR: 0.25, WNTW: 0.15, RFLD: 0.12, TRND: 0.1, AVLN: 0.08 } },
  CT: { baseScore: 36, hazardWeights: { HRCN: 0.3, WNTW: 0.25, RFLD: 0.2, CFLD: 0.15, SWND: 0.1 } },
  DE: { baseScore: 33, hazardWeights: { CFLD: 0.3, HRCN: 0.28, RFLD: 0.2, WNTW: 0.12, SWND: 0.1 } },
  DC: { baseScore: 34, hazardWeights: { RFLD: 0.35, HWAV: 0.2, WNTW: 0.2, SWND: 0.15, HRCN: 0.1 } },
  FL: { baseScore: 68, hazardWeights: { HRCN: 0.45, CFLD: 0.18, RFLD: 0.12, LTNG: 0.1, TRND: 0.08, HWAV: 0.07 } },
  GA: { baseScore: 50, hazardWeights: { TRND: 0.25, HRCN: 0.22, RFLD: 0.18, SWND: 0.15, LTNG: 0.1, WFIR: 0.1 } },
  HI: { baseScore: 45, hazardWeights: { HRCN: 0.25, TSUN: 0.2, VLCN: 0.2, CFLD: 0.15, RFLD: 0.1, WFIR: 0.1 } },
  ID: { baseScore: 35, hazardWeights: { WFIR: 0.4, RFLD: 0.18, WNTW: 0.15, ERQK: 0.12, DRGT: 0.08, AVLN: 0.07 } },
  IL: { baseScore: 44, hazardWeights: { TRND: 0.28, RFLD: 0.22, SWND: 0.15, HAIL: 0.13, WNTW: 0.12, CWAV: 0.1 } },
  IN: { baseScore: 42, hazardWeights: { TRND: 0.3, RFLD: 0.2, SWND: 0.17, HAIL: 0.13, WNTW: 0.12, LTNG: 0.08 } },
  IA: { baseScore: 41, hazardWeights: { TRND: 0.27, RFLD: 0.22, HAIL: 0.18, SWND: 0.15, WNTW: 0.1, DRGT: 0.08 } },
  KS: { baseScore: 47, hazardWeights: { TRND: 0.35, HAIL: 0.25, SWND: 0.15, RFLD: 0.1, DRGT: 0.08, WNTW: 0.07 } },
  KY: { baseScore: 45, hazardWeights: { TRND: 0.25, RFLD: 0.25, SWND: 0.15, LNDS: 0.13, ISTM: 0.12, HAIL: 0.1 } },
  LA: { baseScore: 63, hazardWeights: { HRCN: 0.4, RFLD: 0.2, CFLD: 0.15, TRND: 0.12, LTNG: 0.07, SWND: 0.06 } },
  ME: { baseScore: 28, hazardWeights: { WNTW: 0.35, RFLD: 0.2, CFLD: 0.15, ISTM: 0.12, SWND: 0.1, CWAV: 0.08 } },
  MD: { baseScore: 38, hazardWeights: { RFLD: 0.25, HRCN: 0.2, CFLD: 0.18, TRND: 0.13, WNTW: 0.12, SWND: 0.12 } },
  MA: { baseScore: 37, hazardWeights: { HRCN: 0.28, WNTW: 0.25, CFLD: 0.2, RFLD: 0.15, SWND: 0.12 } },
  MI: { baseScore: 37, hazardWeights: { WNTW: 0.25, RFLD: 0.2, TRND: 0.18, SWND: 0.15, HAIL: 0.12, CWAV: 0.1 } },
  MN: { baseScore: 38, hazardWeights: { WNTW: 0.25, TRND: 0.2, HAIL: 0.18, RFLD: 0.15, SWND: 0.12, CWAV: 0.1 } },
  MS: { baseScore: 54, hazardWeights: { TRND: 0.3, HRCN: 0.25, RFLD: 0.18, SWND: 0.12, LTNG: 0.08, HAIL: 0.07 } },
  MO: { baseScore: 49, hazardWeights: { TRND: 0.3, RFLD: 0.2, HAIL: 0.16, SWND: 0.14, ERQK: 0.1, ISTM: 0.1 } },
  MT: { baseScore: 34, hazardWeights: { WFIR: 0.35, WNTW: 0.2, RFLD: 0.15, DRGT: 0.12, HAIL: 0.1, ERQK: 0.08 } },
  NE: { baseScore: 41, hazardWeights: { TRND: 0.28, HAIL: 0.25, SWND: 0.15, RFLD: 0.12, DRGT: 0.1, WNTW: 0.1 } },
  NV: { baseScore: 40, hazardWeights: { WFIR: 0.32, ERQK: 0.25, HWAV: 0.15, DRGT: 0.13, RFLD: 0.15 } },
  NH: { baseScore: 28, hazardWeights: { WNTW: 0.35, RFLD: 0.2, ISTM: 0.15, SWND: 0.12, CWAV: 0.1, HRCN: 0.08 } },
  NJ: { baseScore: 42, hazardWeights: { HRCN: 0.27, CFLD: 0.22, RFLD: 0.2, WNTW: 0.13, SWND: 0.1, TRND: 0.08 } },
  NM: { baseScore: 39, hazardWeights: { WFIR: 0.38, DRGT: 0.18, RFLD: 0.15, HAIL: 0.12, SWND: 0.1, HWAV: 0.07 } },
  NY: { baseScore: 43, hazardWeights: { WNTW: 0.22, RFLD: 0.2, HRCN: 0.2, CFLD: 0.15, SWND: 0.12, ISTM: 0.11 } },
  NC: { baseScore: 51, hazardWeights: { HRCN: 0.3, RFLD: 0.2, TRND: 0.15, CFLD: 0.13, WFIR: 0.12, SWND: 0.1 } },
  ND: { baseScore: 32, hazardWeights: { WNTW: 0.28, RFLD: 0.22, CWAV: 0.18, HAIL: 0.12, TRND: 0.1, DRGT: 0.1 } },
  OH: { baseScore: 41, hazardWeights: { TRND: 0.25, RFLD: 0.22, SWND: 0.17, WNTW: 0.14, HAIL: 0.12, ISTM: 0.1 } },
  OK: { baseScore: 53, hazardWeights: { TRND: 0.38, HAIL: 0.22, SWND: 0.13, RFLD: 0.1, WFIR: 0.09, DRGT: 0.08 } },
  OR: { baseScore: 45, hazardWeights: { WFIR: 0.32, ERQK: 0.2, RFLD: 0.15, CFLD: 0.1, LNDS: 0.1, TSUN: 0.08, WNTW: 0.05 } },
  PA: { baseScore: 39, hazardWeights: { RFLD: 0.28, WNTW: 0.2, TRND: 0.15, SWND: 0.14, ISTM: 0.12, LNDS: 0.11 } },
  RI: { baseScore: 33, hazardWeights: { HRCN: 0.32, CFLD: 0.22, WNTW: 0.18, RFLD: 0.16, SWND: 0.12 } },
  SC: { baseScore: 52, hazardWeights: { HRCN: 0.32, ERQK: 0.15, RFLD: 0.18, CFLD: 0.13, TRND: 0.12, LTNG: 0.1 } },
  SD: { baseScore: 34, hazardWeights: { HAIL: 0.25, TRND: 0.22, WNTW: 0.2, SWND: 0.13, RFLD: 0.1, DRGT: 0.1 } },
  TN: { baseScore: 47, hazardWeights: { TRND: 0.28, RFLD: 0.2, SWND: 0.15, ERQK: 0.13, HAIL: 0.12, WFIR: 0.12 } },
  TX: { baseScore: 65, hazardWeights: { HRCN: 0.22, TRND: 0.2, HAIL: 0.16, RFLD: 0.15, DRGT: 0.1, HWAV: 0.09, WFIR: 0.08 } },
  UT: { baseScore: 38, hazardWeights: { ERQK: 0.3, WFIR: 0.25, RFLD: 0.15, DRGT: 0.12, AVLN: 0.1, WNTW: 0.08 } },
  VT: { baseScore: 26, hazardWeights: { WNTW: 0.32, RFLD: 0.25, ISTM: 0.15, SWND: 0.12, CWAV: 0.08, LNDS: 0.08 } },
  VA: { baseScore: 43, hazardWeights: { HRCN: 0.25, RFLD: 0.22, TRND: 0.15, CFLD: 0.13, WNTW: 0.13, SWND: 0.12 } },
  WA: { baseScore: 49, hazardWeights: { ERQK: 0.3, WFIR: 0.2, RFLD: 0.15, LNDS: 0.12, TSUN: 0.08, VLCN: 0.08, WNTW: 0.07 } },
  WV: { baseScore: 35, hazardWeights: { RFLD: 0.35, LNDS: 0.2, WNTW: 0.15, ISTM: 0.12, SWND: 0.1, TRND: 0.08 } },
  WI: { baseScore: 35, hazardWeights: { WNTW: 0.25, TRND: 0.2, RFLD: 0.18, HAIL: 0.15, SWND: 0.12, CWAV: 0.1 } },
  WY: { baseScore: 31, hazardWeights: { WFIR: 0.3, HAIL: 0.2, WNTW: 0.18, SWND: 0.12, RFLD: 0.1, DRGT: 0.1 } },
};

export const NATIONAL_RISK: StateRisk = {
  baseScore: 42,
  hazardWeights: { RFLD: 0.2, TRND: 0.18, SWND: 0.14, HRCN: 0.14, WFIR: 0.12, HAIL: 0.12, WNTW: 0.1 },
};

export function riskForState(stateCode: string): StateRisk {
  return STATE_RISK[stateCode.toUpperCase()] ?? NATIONAL_RISK;
}
