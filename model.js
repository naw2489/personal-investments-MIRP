/**
 * Multi-family investment calculator model.
 * All functions are pure; no side effects.
 */

function parseNum(s) {
  if (s == null || s === '') return NaN;
  if (typeof s === 'number' && !Number.isNaN(s)) return s;
  const t = String(s).replace(/[$,%\s]/g, '').replace(/,/g, '');
  const n = parseFloat(t);
  return Number.isNaN(n) ? NaN : n;
}

/**
 * Monthly payment (PMT) for a loan.
 * @param {number} principal
 * @param {number} annualRate - e.g. 0.0625 for 6.25%
 * @param {number} years
 * @returns {number} monthly payment
 */
function pmt(principal, annualRate, years) {
  if (principal <= 0 || years <= 0) return 0;
  const r = annualRate / 12;
  const n = years * 12;
  if (r === 0) return principal / n;
  return principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * @param {object} p - inputs
 * @param {number} p.purchasePrice
 * @param {number} p.downPaymentPct - 0-100
 * @param {number} p.interestRatePct - e.g. 6.25
 * @param {number} p.loanTermYears
 * @param {number} p.monthlyRent
 * @param {number} p.monthlyOtherIncome
 * @param {number} p.propertyTaxRatePct - e.g. 1.25
 * @param {number} p.insuranceAnnual
 * @param {number} p.maintenancePct - of gross rent
 * @param {number} p.vacancyPct
 * @param {number} p.propertyMgmtPct
 */
function calculate(p) {
  const purchasePrice = parseNum(p.purchasePrice) || 0;
  const downPaymentPct = parseNum(p.downPaymentPct) || 0;
  const interestRatePct = parseNum(p.interestRatePct) || 0;
  const loanTermYears = parseNum(p.loanTermYears) || 30;
  const monthlyRent = parseNum(p.monthlyRent) || 0;
  const monthlyOtherIncome = parseNum(p.monthlyOtherIncome) || 0;
  const propertyTaxRatePct = parseNum(p.propertyTaxRatePct) || 0;
  const insuranceAnnual = parseNum(p.insuranceAnnual) || 0;
  const maintenancePct = parseNum(p.maintenancePct) || 0;
  const vacancyPct = parseNum(p.vacancyPct) || 0;
  const propertyMgmtPct = parseNum(p.propertyMgmtPct) || 0;

  const downPayment = (purchasePrice * downPaymentPct) / 100;
  const loanAmount = purchasePrice - downPayment;
  const annualRate = interestRatePct / 100;
  const monthlyPmt = pmt(loanAmount, annualRate, loanTermYears);
  const annualDebtService = monthlyPmt * 12;

  const grossIncome = (monthlyRent + monthlyOtherIncome) * 12;
  const vacancyLoss = grossIncome * (vacancyPct / 100);
  const effectiveIncome = grossIncome - vacancyLoss;

  const propertyTax = purchasePrice * (propertyTaxRatePct / 100);
  const maintenance = grossIncome * (maintenancePct / 100);
  const propertyMgmt = grossIncome * (propertyMgmtPct / 100);
  const totalOpEx = propertyTax + insuranceAnnual + maintenance + propertyMgmt;

  const noi = effectiveIncome - totalOpEx;
  const cashFlow = noi - annualDebtService;
  const capRate = purchasePrice > 0 ? (noi / purchasePrice) * 100 : 0;
  const cocReturn = downPayment > 0 ? (cashFlow / downPayment) * 100 : 0;
  const dscr = annualDebtService > 0 ? noi / annualDebtService : 0;

  return {
    purchasePrice,
    downPayment,
    loanAmount,
    monthlyPmt,
    annualDebtService,
    loanTermYears,
    annualRate,
    grossIncome,
    vacancyLoss,
    effectiveIncome,
    propertyTax,
    insuranceAnnual,
    maintenance,
    propertyMgmt,
    totalOpEx,
    noi,
    cashFlow,
    capRate,
    cocReturn,
    dscr,
    inputs: {
      interestRatePct,
      monthlyRent,
      monthlyOtherIncome,
      vacancyPct,
      propertyTaxRatePct,
      maintenancePct,
      propertyMgmtPct,
    },
  };
}

/**
 * Remaining loan balance after a number of years (same loan terms as at origination).
 * @param {number} loanAmount - original principal
 * @param {number} annualRate - e.g. 0.0625
 * @param {number} monthlyPmt
 * @param {number} yearsElapsed - years since origination
 * @returns {number} balance remaining
 */
function remainingBalance(loanAmount, annualRate, monthlyPmt, loanTermYears, yearsElapsed) {
  if (loanAmount <= 0 || yearsElapsed <= 0) return loanAmount;
  const r = annualRate / 12;
  const n = Math.floor((loanTermYears || 30) * 12);
  const k = Math.min(Math.floor(yearsElapsed * 12), n);
  if (k >= n) return 0;
  if (r === 0) return loanAmount - monthlyPmt * k;
  return loanAmount * Math.pow(1 + r, k) - monthlyPmt * ((Math.pow(1 + r, k) - 1) / r);
}

/**
 * IRR: solve for rate r where sum(cf[t] / (1+r)^t) = 0. Cash flows at end of periods 0,1,...,n.
 * @param {number[]} cashFlows - [CF0, CF1, ..., CFn]; CF0 typically negative (initial investment)
 * @returns {number|null} IRR as decimal (e.g. 0.12 for 12%), or null if not found
 */
function irr(cashFlows) {
  if (!cashFlows.length || cashFlows[0] >= 0) return null;
  const npv = (r) => {
    let sum = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      if (r <= -1) return NaN;
      sum += cashFlows[t] / Math.pow(1 + r, t);
    }
    return sum;
  };
  const npvDeriv = (r) => {
    let sum = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      if (r <= -1) return NaN;
      sum -= (t * cashFlows[t]) / Math.pow(1 + r, t + 1);
    }
    return sum;
  };
  let r = 0.1;
  for (let i = 0; i < 100; i++) {
    const v = npv(r);
    if (Number.isNaN(v)) return null;
    if (Math.abs(v) < 1e-6) return r;
    const d = npvDeriv(r);
    if (!Number.isFinite(d) || Math.abs(d) < 1e-12) break;
    r = r - v / d;
    if (r <= -0.99 || r > 10) r = 0.1 + i * 0.05;
  }
  return null;
}

/**
 * Hold period and exit: project NOI and value at end of hold; compute IRR over hold period.
 * @param {object} base - result of calculate() for year 0
 * @param {number} holdYears
 * @param {number} appreciationPct - annual home price appreciation %
 * @param {number} rentGrowthPct - annual rent growth %
 * @param {number} exitCapRatePct - exit cap rate % (sale value = exit NOI / exit cap)
 */
function calculateExit(base, holdYears, appreciationPct, rentGrowthPct, exitCapRatePct) {
  const years = Math.max(1, Math.floor(holdYears) || 1);
  const appr = (parseNum(appreciationPct) || 0) / 100;
  const rentGr = (parseNum(rentGrowthPct) || 0) / 100;
  const exitCap = (parseNum(exitCapRatePct) || 0) / 100;

  const exitValueByAppreciation = base.purchasePrice * Math.pow(1 + appr, years);
  const exitNoi = base.noi * Math.pow(1 + rentGr, years);
  const exitValueByCap = exitCap > 0 ? exitNoi / exitCap : exitValueByAppreciation;
  const exitValue = exitCap > 0 ? exitValueByCap : exitValueByAppreciation;

  const annualRate = base.annualRate != null ? base.annualRate : (parseNum(base.inputs && base.inputs.interestRatePct) || 0) / 100;
  const loanBal = remainingBalance(base.loanAmount, annualRate, base.monthlyPmt, base.loanTermYears, years);
  const exitProceeds = exitValue - loanBal;

  const cashFlows = [-base.downPayment];
  for (let t = 1; t <= years; t++) {
    const noiT = base.noi * Math.pow(1 + rentGr, t);
    const cfT = noiT - base.annualDebtService;
    if (t < years) cashFlows.push(cfT);
    else cashFlows.push(cfT + exitProceeds);
  }
  const irrDecimal = irr(cashFlows);
  const irrPct = irrDecimal != null ? irrDecimal * 100 : null;

  const totalEquity = exitValue - base.loanAmount;
  const initialEquity = base.downPayment;
  const totalReturnPct = initialEquity > 0 ? ((totalEquity - initialEquity) / initialEquity) * 100 : 0;
  const annualizedReturn = initialEquity > 0 && years >= 1
    ? (Math.pow(totalEquity / initialEquity, 1 / years) - 1) * 100
    : 0;

  return {
    holdYears: years,
    exitValue,
    exitNoi,
    exitValueByAppreciation,
    exitValueByCap: exitCap > 0 ? exitValueByCap : null,
    loanBalanceAtExit: loanBal,
    exitProceeds,
    totalEquity,
    initialEquity,
    totalReturnPct,
    annualizedReturn,
    irrPct,
    cashFlows,
  };
}

/**
 * Run sensitivity: vary one input and return array of results.
 * @param {object} baseInputs - same shape as calculate()
 * @param {string} variable - key in baseInputs to vary (e.g. 'interestRatePct')
 * @param {number[]} values - values to try
 * @returns {{ variable, values, results: ReturnType<calculate>[] }}
 */
function sensitivity(baseInputs, variable, values) {
  const results = values.map((v) => {
    const inputs = { ...baseInputs, [variable]: v };
    return calculate(inputs);
  });
  return { variable, values, results };
}
