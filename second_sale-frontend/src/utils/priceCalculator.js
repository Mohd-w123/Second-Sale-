import { isSpecialModel } from './specialModels.js';

// ─── EXTENSIBLE ISSUE DEDUCTION PERCENTAGES (MATCHING LIVE CASHIFY GROUND TRUTH) ────
export const ISSUE_DEDUCTIONS = {
  // Cashify Screen Condition Keys
  none: 0,
  scratches: 6,              // > 2 scratches on body (also used as general scratch key)
  cracked: 28,
  faulty: 55,
  not_usable: 85,

  // Cashify Body Condition Keys
  good: 0,
  flawless: 0,
  average: 6,
  below_average: 12,
  broken: 20,

  // ─── Screen broken/scratch sub-defects (Cashify calibrated, warranty-aware) ──────────
  glass_crack: 28,
  back_panel: 12,
  camera_glass_broken: 5,
  // In-warranty deductions (used when device underWarranty === true or warranty not applicable)
  screen_scratches_minor: 5,       // 1-2 scratches (in warranty)
  screen_scratches_major: 10,      // > 2 scratches (in warranty)
  screen_cracked: 25,              // screen cracked / glass broken (in warranty)
  screen_chipped: 15,              // chipped outside display area (in warranty)
  // Out-of-warranty overrides — applied automatically when underWarranty === false
  screen_cracked_ow: 35,           // screen cracked (out of warranty)
  screen_chipped_ow: 25,           // chipped (out of warranty)
  screen_scratches_major_ow: 20,   // > 2 scratches (out of warranty)
  screen_scratches_minor_ow: 8,    // 1-2 scratches (out of warranty)

  // ─── Dead pixels / spots on screen ─────────────────────────────────────────────────
  deadPixels: 30,                  // large / heavy spot on screen
  dead_spots_lines: 30,            // 3 or more minor spots
  screen_spots_minor: 5,           // 1-2 minor spots

  // ─── Visible lines & fading ─────────────────────────────────────────────────────────
  screen_lines: 30,                // visible lines on display
  screen_faded: 16,                // display faded along edges

  // ─── Discoloration ───────────────────────────────────────────────────────────────────
  screen_discoloration_major: 18,
  screen_discoloration_minor: 10,

  // ─── Outer Screen Condition (Fold & Flip devices) ───────────────────────────────────
  outer_screen_damaged: 20,        // outer screen damaged / line / broken or spot
  outer_screen_defect: 20,

  // ─── Hinge Condition (Fold & Flip devices) ──────────────────────────────────────────
  hinge_damaged: 20,               // hinge loose / damaged / not opening flat (180°)
  hinge_loose: 20,
  hinge_issue: 20,
  hinge: 20,

  // ─── Body scratches ──────────────────────────────────────────────────────────────────
  body_scratches_minor: 3,         // 1-2 scratches on body
  body_scratches_dents: 5,         // 1-2 minor dents on body

  // ─── Body dents (separate key from bent_curved to avoid conflict) ────────────────────
  body_dents_major: 6,             // major dents or > 2 dents on body

  // ─── Panel damage ────────────────────────────────────────────────────────────────────
  bent_curved: 25,                 // bent / curved panel
  panel_missing_broken: 25,
  panel_cracked: 25,               // cracked / broken side or back panel
  panel_missing: 25,               // missing side or back panel
  panel_loose_screen: 8,
  loose_screen: 10,                // loose screen (gap between screen and body)

  // Top-level defect category fallbacks (when no sub-defect is selected)
  defect_screen_broken_scratch: 25,
  defect_screen_spots_lines: 25,
  defect_body_scratch_dent: 6,
  defect_panel_missing_broken: 25,


  // Technical Issues (Matching Cashify Benchmark)
  battery_service: 10,
  battery_80_85: 5,
  front_camera: 6,
  back_camera: 12,
  volume_button: 3,
  wifi_issue: 14,
  finger_touch: 14,
  face_unlock: 16,
  face_sensor: 16,
  speaker_faulty: 4,
  power_button: 3,
  charging_port: 6,
  audio_receiver: 4,
  bluetooth: 10,
  vibrator: 2,
  microphone: 3,
  proximity_sensor: 3,
  silent_button: 2,
  cellularNetworkFaulty: 18,
  dead: 88,
  screenFaulty: 55,
  copyScreen: 35,
  eSIM: 6,
  esim_only_global: 6,  // fallback if not set in quiz config
  noBox: 3,
  noCharger: 3,

  // ─── Mobile Age Deductions (Under warranty brackets) ───
  age_below_3_months: 0,
  age_3_to_6_months: 4,
  age_6_to_11_months: 8,

  // ─── WARRANTY & BILL COMBINED DEDUCTIONS (Cashify matrix, NOT from quiz config) ───
  // These keys are resolved ONLY via device-specific overrides or these ISSUE_DEDUCTIONS defaults
  // They must NEVER be picked up from quiz config (manufacturer_warranty question "No" option = 20%)
  noBillWarrantyLost: 12,      // Under warranty, but no GST bill → warranty claim invalid
  outOfWarranty: 20,            // Out of warranty, valid GST bill present (20% standard)
  outOfWarrantyAndNoBill: 22,  // Out of warranty AND no GST bill (most common for old phones)
};

// ─── CASHIFY WARRANTY ELIGIBILITY RULE ─────────────────────────────────────
// ─── CASHIFY WARRANTY ELIGIBILITY RULE ─────────────────────────────────────
/**
 * Cashify Rule: Determines if a device model is eligible for manufacturer warranty (launched within the last 3 years, 2023+).
 * Older legacy models (iPhone 11/12/13, Galaxy S21/S22, older 4G budget phones, etc.) skip the Age & Warranty step completely.
 */
export function isDeviceWarrantyEligible(device, quizConfig = null) {
  if (!device) return false;

  // 1. Explicit admin/database override (Core Details / Custom Quiz Warranty ON/OFF control)
  if (typeof device.isWarrantyEligible === 'boolean') {
    return device.isWarrantyEligible;
  }

  // 2. Model-specific Custom Quiz override: if admin explicitly disabled/removed manufacturer_warranty
  const activeCustomQuiz = (device.hasCustomQuiz && device.customQuiz?.steps?.length > 0)
    ? device.customQuiz
    : null;
  if (activeCustomQuiz) {
    const allCustomQuestions = activeCustomQuiz.steps.flatMap(s => s.questions || []);
    const customWarrantyQ = allCustomQuestions.find(q => q.id === 'manufacturer_warranty');
    if (customWarrantyQ && customWarrantyQ.enabled === false) {
      return false;
    }
    const hasDetailsStep = activeCustomQuiz.steps.some(s => s.id === 'device_details' || s.id === 'warranty_and_age');
    if (hasDetailsStep && !customWarrantyQ) {
      return false;
    }
  }

  // 3. Global Category Quiz override: if admin disabled manufacturer_warranty globally
  if (quizConfig?.steps?.length > 0) {
    const globalQuestions = quizConfig.steps.flatMap(s => s.questions || []);
    const globalWarrantyQ = globalQuestions.find(q => q.id === 'manufacturer_warranty');
    if (globalWarrantyQ && globalWarrantyQ.enabled === false) {
      return false;
    }
  }

  const currentYear = new Date().getFullYear();
  const minEligibleYear = currentYear - 3; // Within 3 years (e.g. 2023+)

  if (device.releaseYear) {
    return Number(device.releaseYear) >= minEligibleYear;
  }

  const name = (device.modelName || '').toLowerCase();
  const slug = (device.slug || '').toLowerCase();
  const brand = (device.brand || '').toLowerCase();

  const text = `${name} ${slug}`.toLowerCase();
  const clean = text.replace(/[^a-z0-9]/g, '');

  // 2. Check if model name or slug has a recent launch year (>= minEligibleYear, e.g. 2023+)
  const yearMatch = text.match(/20\d{2}/);
  if (yearMatch) {
    const year = parseInt(yearMatch[0], 10);
    return year >= minEligibleYear;
  }

  // 3. Apple iPhones: iPhone 14 and newer (14, 15, 16, 17, 18, 19, 20...), iPhone SE (2022/3rd gen), Apple Duo are within 3-year window
  if (brand.includes('apple') || slug.includes('iphone') || name.includes('iphone')) {
    if (text.includes('duo') || slug.includes('duo')) return true;
    const numMatch = text.match(/iphone\s*(\d+)/i) || slug.match(/iphone-(\d+)/i);
    if (numMatch) {
      const seriesNum = parseInt(numMatch[1], 10);
      if (seriesNum >= 14) return true;
      if (seriesNum < 14) return false;
    }
    const activeIphones = ['iphone 14', 'iphone 15', 'iphone 16', 'iphone 17', 'iphone 18', 'iphone 19', 'iphone se 3', 'iphone se 2022', 'iphone duo', 'apple duo'];
    return activeIphones.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')));
  }

  // 4. Samsung Galaxy:
  // Within 3 years: S23, S24, S25, S26 series, Fold/Flip 5/6/7, A/M/F series from 2023 onwards
  if (brand.includes('samsung') || slug.includes('samsung')) {
    // Explicit exclusion: Older S series (S22, S21, S20, S10, S9, S8) -> NO WARRANTY
    if (/(?:^|[^a-z0-9])s(22|21|20|10|9|8)(?:[^a-z0-9]|$)/i.test(text)) {
      return false;
    }

    // Eligible Galaxy S series within 3 years: S23, S24, S25, S26 (and Plus, Ultra, FE)
    if (/(?:^|[^a-z0-9])s(23|24|25|26)(?:[^a-z0-9]|$)/i.test(text) ||
      clean.includes('s23') || clean.includes('s24') || clean.includes('s25') || clean.includes('s26')) {
      return true;
    }

    // Eligible Galaxy Z series: Fold 5/6/7/8, Flip 5/6/7/8, Fold Special Edition, TriFold
    if (/(?:fold|flip)[^a-z0-9]*(5|6|7|8)\b/i.test(text) ||
      clean.includes('fold5') || clean.includes('flip5') ||
      clean.includes('fold6') || clean.includes('flip6') ||
      clean.includes('fold7') || clean.includes('flip7') ||
      clean.includes('fold8') || clean.includes('flip8') ||
      clean.includes('foldspecial') || clean.includes('trifold')) {
      return true;
    }

    // Eligible Galaxy A series (from 2023+ list):
    // A05, A06, A14, A15, A16, A24, A25, A26, A34, A35, A36, A37, A54, A55, A56, A57
    const eligibleA = ['a05', 'a06', 'a14', 'a15', 'a16', 'a24', 'a25', 'a26', 'a34', 'a35', 'a36', 'a37', 'a54', 'a55', 'a56', 'a57'];
    if (eligibleA.some(code => new RegExp(`(?:^|[^a-z0-9])${code}(?:s)?(?:[^a-z0-9]|$)`, 'i').test(text))) {
      return true;
    }

    // Eligible Galaxy M series (from 2023+ list):
    // M05, M06, M14, M15, M16, M34, M35, M54, M55, M56
    const eligibleM = ['m05', 'm06', 'm14', 'm15', 'm16', 'm34', 'm35', 'm54', 'm55', 'm56'];
    if (eligibleM.some(code => new RegExp(`(?:^|[^a-z0-9])${code}(?:[^a-z0-9]|$)`, 'i').test(text))) {
      return true;
    }

    // Eligible Galaxy F series (from 2023+ list):
    // F05, F06, F14, F15, F16, F34, F54, F55, F56
    const eligibleF = ['f05', 'f06', 'f14', 'f15', 'f16', 'f34', 'f54', 'f55', 'f56'];
    if (eligibleF.some(code => new RegExp(`(?:^|[^a-z0-9])${code}(?:[^a-z0-9]|$)`, 'i').test(text))) {
      return true;
    }

    return false;
  }

  // 5. Motorola (Moto):
  // G series (G85, G84, G64, G54, G45, G35, G34, G24, G14, G04, G04s, G05, G73, G23, G13)
  // Edge series (Edge 40, Edge 50 series, Edge 60)
  // Razr series (Razr 40, Razr 50 series)
  if (brand.includes('motorola') || brand.includes('moto') || slug.includes('motorola') || slug.includes('moto-') || name.startsWith('moto')) {
    const activeMotoG = ['g85', 'g84', 'g73', 'g64', 'g54', 'g53', 'g45', 'g35', 'g34', 'g24', 'g23', 'g14', 'g13', 'g05', 'g04'];
    if (activeMotoG.some(code => new RegExp(`(?:^|[^a-z0-9])${code}(?:s)?(?:[^a-z0-9]|$)`, 'i').test(text) || clean.includes(code))) {
      return true;
    }
    if (/edge[^\d]*(40|50|60)\b/i.test(text) || clean.includes('edge40') || clean.includes('edge50') || clean.includes('edge60')) {
      return true;
    }
    if (/razr[^\d]*(40|50|60)\b/i.test(text) || clean.includes('razr40') || clean.includes('razr50') || clean.includes('razr60')) {
      return true;
    }
    if (clean.includes('thinkphone')) return true;
    return false;
  }

  // 6. OnePlus: ALL series launched within the last 3 years (Jan 2023 onwards)
  if (brand.includes('oneplus') || slug.includes('oneplus') || name.includes('oneplus') || name.includes('one plus')) {
    const activeOnePlusPatterns = [
      'oneplus11', 'oneplus11r',
      'oneplus12', 'oneplus12r',
      'oneplus13', 'oneplus13r', 'oneplus13s',
      'oneplus15', 'oneplus15r',
      'oneplusopen',
      'nord3', 'nord4', 'nord5', 'nord6',
      'nordce3', 'nordce4', 'nordce5', 'nordce6',
      'nordn30', 'oneplusn6', 'nordn6'
    ];
    if (activeOnePlusPatterns.some(pat => clean.includes(pat))) {
      return true;
    }
    return false;
  }

  // 7. Google Pixel: Pixel 7a, Pixel Fold, Pixel 8, Pixel 9, Pixel 10
  if (brand.includes('google') || slug.includes('pixel')) {
    const activePixel = ['pixel 7a', 'pixel fold', 'pixel 8', 'pixel 9', 'pixel 10'];
    return activePixel.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')));
  }

  // 8. Xiaomi / Redmi / Poco (2023+):
  if (brand.includes('xiaomi') || brand.includes('redmi') || brand.includes('poco')) {
    const activeXiaomi = [
      'xiaomi 13', 'xiaomi 14', 'xiaomi 15',
      'note 12', 'note 13', 'note 14',
      'redmi 12', 'redmi 13', 'redmi 14',
      'poco f5', 'poco f6', 'poco f7',
      'poco x5', 'poco x6', 'poco x7',
      'poco m5', 'poco m6', 'poco m7',
      'poco c51', 'poco c55', 'poco c61', 'poco c65'
    ];
    return activeXiaomi.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')) || clean.includes(p.replace(/ /g, '')));
  }

  // 9. Vivo & iQOO (2023+):
  if (brand.includes('vivo') || brand.includes('iqoo') || slug.includes('vivo') || slug.includes('iqoo')) {
    const activeVivo = [
      'x90', 'x100', 'x200',
      'v27', 'v29', 'v30', 'v40', 'v50',
      't2', 't3', 't4',
      'y27', 'y28', 'y36', 'y56', 'y100', 'y200', 'y300',
      'iqoo 11', 'iqoo 12', 'iqoo 13', 'neo 7', 'neo 9', 'neo 10', 'z7', 'z9', 'z10'
    ];
    return activeVivo.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')) || clean.includes(p.replace(/ /g, '')));
  }

  // 10. Oppo (2023+):
  if (brand.includes('oppo') || slug.includes('oppo')) {
    const activeOppo = [
      'find n2', 'find n3', 'find x6', 'find x7', 'find x8',
      'reno 9', 'reno 10', 'reno 11', 'reno 12', 'reno 13',
      'f23', 'f25', 'f27',
      'a38', 'a58', 'a78', 'a79', 'a59', 'a60', 'a80'
    ];
    return activeOppo.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')) || clean.includes(p.replace(/ /g, '')));
  }

  // 11. Realme (2023+):
  if (brand.includes('realme') || slug.includes('realme')) {
    const activeRealme = [
      'realme 11', 'realme 12', 'realme 13', 'realme 14',
      'gt 3', 'gt 5', 'gt 6', 'gt 7', 'gt neo 5',
      'narzo 60', 'narzo 70', 'narzo 80', 'narzo n53', 'narzo n55', 'narzo n61', 'narzo n63', 'narzo n65',
      'c51', 'c53', 'c55', 'c61', 'c63', 'c65', 'c67',
      'p1', 'p2'
    ];
    return activeRealme.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')) || clean.includes(p.replace(/ /g, '')));
  }

  // 12. Nothing / CMF (2023+):
  if (brand.includes('nothing') || slug.includes('nothing') || brand.includes('cmf')) {
    return true; // Nothing brand launched all devices between 2022-2025, all within 3 years
  }

  // 13. Other brands (Infinix, Tecno, Honor, etc.):
  if (brand.includes('infinix') || brand.includes('tecno') || brand.includes('honor')) {
    const activeOthers = [
      'zero 30', 'gt 10', 'gt 20', 'note 30', 'note 40', 'hot 30', 'hot 40', 'hot 50',
      'camon 20', 'camon 30', 'magic 5', 'magic 6', 'honor 90', 'honor 200'
    ];
    return activeOthers.some(p => name.includes(p) || slug.includes(p.replace(/ /g, '-')) || clean.includes(p.replace(/ /g, '')));
  }

  return false;
}

// Helper to determine if phone bundles a power adapter in the retail box
export function bundlesCharger(brand, modelName) {
  if (!modelName) return true;
  const name = modelName.toLowerCase();
  const b = brand?.toLowerCase() || '';
  if (b === 'apple' || name.includes('iphone')) {
    if (name.includes('duo')) return false;
    const numMatch = name.match(/iphone\s*(\d+)/i);
    if (numMatch) {
      const seriesNum = parseInt(numMatch[1], 10);
      if (seriesNum >= 12) return false;
    }
    const noChargerPatterns = ['iphone 12', 'iphone 13', 'iphone 14', 'iphone 15', 'iphone 16', 'iphone 17', 'iphone 18', 'iphone 19', 'iphone se 2022', 'iphone duo', 'apple duo'];
    return !noChargerPatterns.some(p => name.includes(p));
  }
  if (b === 'samsung') {
    const noChargerPatterns = ['s21', 's22', 's23', 's24', 's25', 'fold', 'flip'];
    return !noChargerPatterns.some(p => name.includes(p));
  }
  if (b === 'google') {
    const noChargerPatterns = ['pixel 6', 'pixel 7', 'pixel 8', 'pixel 9'];
    return !noChargerPatterns.some(p => name.includes(p));
  }
  return true;
}

// ─── DYNAMIC MOBILE & TABLET PRICE CALCULATOR ──────────────────────────────
// Evaluates deductions according to exact Cashify market methodology.
// Prevents duplicate deductions, double-warranty penalties, and clamps values safely.
export function calculatePrice({
  brand,
  modelName,
  device = {},
  basePrice = 0,
  deviceAge,
  mobileAge,
  screenBodyDefects = [],
  isWarrantyEligible: userSpecifiedWarrantyEligible,
  ableToMakeCalls,
  doesTabletSwitchOn,
  isCellularNetworkWorking,
  isTouchScreenWorking,
  isScreenOriginal,
  underWarranty,
  hasGSTBill,
  eSIMSupport,
  screenCondition,
  bodyCondition,
  physicalIssues = [],
  technicalIssues = [],
  customDeductions = [],
  hasCharger,
  hasBox,
  answers = {},
  quizConfig = null,
}) {
  const numericBase = Number(basePrice) || 0;
  if (numericBase <= 0) {
    return { basePrice: 0, totalDeductionPct: 0, breakdown: {}, finalPrice: 0 };
  }

  const breakdown = {};
  let totalDeductionPct = 0;
  let warrantyDeductionPct = 0;
  const isSpecial = isSpecialModel(brand, modelName);

  // Cashify-calibrated Apple iPhone benchmarks (Pro & Pro Max vs Standard 2-cam / Single-cam)
  const brandLower = (brand || device?.brand || '').toLowerCase();
  const modelLower = (modelName || device?.modelName || '').toLowerCase();
  const isApplePhone = (brandLower.includes('apple') || modelLower.includes('iphone')) &&
    (device?.category ? device.category === 'mobile' : !modelLower.includes('ipad'));
  const isApplePro = isApplePhone && /\bpro\b/i.test(modelLower);
  const isAppleDuo = isApplePhone && /\bduo\b/i.test(modelLower);

  const APPLE_PRO_SCREEN_BODY = {
    screen_cracked: 35,
    screen_chipped: 25,
    screen_scratches_major: 17,
    screen_scratches_minor: 7,
    deadPixels: 50,
    dead_spots_lines: 35,
    screen_spots_minor: 12,
    screen_lines: 50,
    screen_faded: 29,
    screen_discoloration_major: 32,
    screen_discoloration_minor: 12,
    scratches: 5,
    body_scratches_minor: 3,
    body_dents_major: 5,
    body_scratches_dents: 4,
    panel_cracked: 11,
    panel_missing: 11,
    bent_curved: 11,
    loose_screen: 11,
  };

  const APPLE_NORMAL_SCREEN_BODY = {
    screen_cracked: 30,
    screen_chipped: 25,
    screen_scratches_major: 14,
    screen_scratches_minor: 6,
    deadPixels: 41,
    dead_spots_lines: 30,
    screen_spots_minor: 10,
    screen_lines: 42,
    screen_faded: 25,
    screen_discoloration_major: 27,
    screen_discoloration_minor: 10,
    scratches: 4,
    body_scratches_minor: 2,
    body_dents_major: 5,
    body_scratches_dents: 4,
    panel_cracked: 11,
    panel_missing: 11,
    bent_curved: 11,
    loose_screen: 11,
  };

  const appleBenchmarks = isApplePhone ? (isApplePro ? APPLE_PRO_SCREEN_BODY : APPLE_NORMAL_SCREEN_BODY) : null;

  // Safe percentage extractor: only returns valid 1-100 percentage values
  const sanitizePct = (val) => {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0 && num <= 100) return num;
    return null;
  };

  // Dynamic helper: resolves deduction percentage from device DB overrides, quiz config, then defaults
  const getDeductionPct = (key, category = '') => {
    if (!key) return 0;
    const baseKey = key.replace(/_ow$/, '');
    // 1. Device specific override from Admin Panel (highest priority, only if valid percentage <= 100)
    if (device) {
      if (category === 'screen' && (device.screenDeductions?.[key] !== undefined || device.screenDeductions?.[baseKey] !== undefined)) {
        const val = sanitizePct(device.screenDeductions[key] ?? device.screenDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (category === 'body' && (device.bodyDeductions?.[key] !== undefined || device.bodyDeductions?.[baseKey] !== undefined)) {
        const val = sanitizePct(device.bodyDeductions[key] ?? device.bodyDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (category === 'functional' && (device.functionalDeductions?.[key] !== undefined || device.functionalDeductions?.[baseKey] !== undefined)) {
        const val = sanitizePct(device.functionalDeductions[key] ?? device.functionalDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (device.functionalDeductions?.[key] !== undefined || device.functionalDeductions?.[baseKey] !== undefined) {
        const val = sanitizePct(device.functionalDeductions[key] ?? device.functionalDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (device.screenDeductions?.[key] !== undefined || device.screenDeductions?.[baseKey] !== undefined) {
        const val = sanitizePct(device.screenDeductions[key] ?? device.screenDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (device.bodyDeductions?.[key] !== undefined || device.bodyDeductions?.[baseKey] !== undefined) {
        const val = sanitizePct(device.bodyDeductions[key] ?? device.bodyDeductions[baseKey]);
        if (val !== null) return val;
      }
      if (device.deductions?.[key] !== undefined || device.deductions?.[baseKey] !== undefined) {
        const val = sanitizePct(device.deductions[key] ?? device.deductions[baseKey]);
        if (val !== null) return val;
      }
      if (device[key] !== undefined && typeof device[key] === 'number') {
        const val = sanitizePct(device[key]);
        if (val !== null) return val;
      }
      if (device[baseKey] !== undefined && typeof device[baseKey] === 'number') {
        const val = sanitizePct(device[baseKey]);
        if (val !== null) return val;
      }
    }

    // 2. Category Quiz Configuration override from Admin Quiz Manager
    if (quizConfig?.steps) {
      const keyAliases = {
        dead: ['able_to_make_calls', 'dead', 'does_tablet_switch_on'],
        cellularNetworkFaulty: ['cellular_network_working', 'cellularNetworkFaulty'],
        screenFaulty: ['touch_screen_working', 'screenFaulty', 'faulty'],
        copyScreen: ['screen_original', 'nonOriginalScreen', 'copyScreen'],
        outOfWarranty: ['manufacturer_warranty', 'outOfWarranty'],
        noBill: ['gst_bill', 'noBill'],
        noCharger: ['charger', 'noCharger'],
        noBox: ['box', 'noBox'],
        screen_cracked: ['defect_screen_broken_scratch', 'screen_cracked', 'cracked'],
        deadPixels: ['defect_screen_spots_lines', 'deadPixels'],
        scratches: ['defect_body_scratch_dent', 'scratches'],
        panel_cracked: ['defect_panel_missing_broken', 'panel_cracked'],
      };
      const targets = [key, ...(keyAliases[key] || [])];

      for (const step of quizConfig.steps) {
        for (const q of (step.questions || [])) {
          if (targets.includes(q.id)) {
            const faultOpt = q.options?.find(o => o.isNegative || o.id === 'no' || targets.includes(o.id));
            if (faultOpt && faultOpt.deductionValue !== undefined && faultOpt.deductionType === 'percentage') {
              const val = sanitizePct(faultOpt.deductionValue);
              if (val !== null) return val;
            }
          }
          for (const opt of (q.options || [])) {
            if (targets.includes(opt.id) && opt.deductionValue !== undefined && opt.deductionType === 'percentage') {
              const val = sanitizePct(opt.deductionValue);
              if (val !== null) return val;
            }
          }
        }
      }
    }

    // 3. Market benchmark defaults
    // 3. Apple iPhone Cashify benchmarks (Pro/Pro Max vs Normal 2-camera/single-camera)
    if (appleBenchmarks && appleBenchmarks[baseKey] !== undefined) {
      return appleBenchmarks[baseKey];
    }

    // 4. Market benchmark defaults
    return ISSUE_DEDUCTIONS[key] ?? 0;
  };

  const isEligibleForWarranty = (userSpecifiedWarrantyEligible !== undefined && userSpecifiedWarrantyEligible !== null)
    ? userSpecifiedWarrantyEligible
    : isDeviceWarrantyEligible(device, quizConfig);

  // 1. Dead device check (cannot make calls / does not switch on)
  const isDead = (doesTabletSwitchOn === false) || (ableToMakeCalls === false);
  if (isDead) {
    const deadPct = getDeductionPct('dead') || 88;
    breakdown.dead = deadPct;
    totalDeductionPct = deadPct;
    const finalPrice = Math.max(Math.round(numericBase * (1 - totalDeductionPct / 100) / 10) * 10, 1500);
    return {
      basePrice: numericBase,
      totalDeductionPct,
      breakdown,
      finalPrice,
    };
  }

  // 2. Touch screen faulty (display or digitizer unresponsive)
  if (isTouchScreenWorking === false) {
    const touchPct = getDeductionPct('screenFaulty') || 55;
    totalDeductionPct += touchPct;
    breakdown.screenFaulty = touchPct;
  }

  // 3. Non-original / Copy screen
  if (isScreenOriginal === false) {
    const copyPct = getDeductionPct('copyScreen') || 30;
    totalDeductionPct += copyPct;
    breakdown.copyScreen = copyPct;
  }

  // 4. Cellular network issue
  if (isCellularNetworkWorking === false) {
    const cellPct = getDeductionPct('cellularNetworkFaulty') || 18;
    totalDeductionPct += cellPct;
    breakdown.cellularNetworkFaulty = cellPct;
  }

  // 5. Warranty & GST Invoice Evaluation (Exact Cashify Matrix)
  // Cashify Rule: If Option 1 ("Broken/scratch on device screen") or Option 4 ("Device panel missing/broken")
  // is selected, physical damage voids manufacturer warranty. Cashify does NOT apply out-of-warranty or warranty-lost
  // deductions on top of physical damage (warranty does not count / 0% warranty deduction).
  const hasScreenOrPanelDamage =
    (Array.isArray(screenBodyDefects) && (
      screenBodyDefects.includes('defect_screen_broken_scratch') ||
      screenBodyDefects.includes('defect_panel_missing_broken')
    )) ||
    (Array.isArray(physicalIssues) && physicalIssues.some(k =>
      k === 'defect_screen_broken_scratch' ||
      k === 'defect_panel_missing_broken' ||
      k === 'panel_missing_broken' ||
      k === 'panel_missing' ||
      k === 'panel_cracked' ||
      k === 'screen_cracked' ||
      k === 'screen_cracked_ow' ||
      k === 'screen_chipped' ||
      k === 'screen_chipped_ow' ||
      k === 'glass_crack'
    ));

  if (!isSpecial) {
    const hasWarranty = isEligibleForWarranty && Boolean(underWarranty) && !hasScreenOrPanelDamage;
    const hasBill = Boolean(hasGSTBill);

    // Helper: finds a warranty_period / mobile_age option percentage from a given quiz config (supports 0%)
    const findQuizAgePct = (cfg, optionId) => {
      if (!cfg?.steps || !optionId) return null;
      const ageIdAliases = {
        below_3_months: ['below_3_months', '0 - 3 months', 'below 3 months', 'age_below_3_months'],
        '3_to_6_months': ['3_to_6_months', '3 - 6 months', '3 months - 6 months', 'age_3_to_6_months'],
        '6_to_11_months': ['6_to_11_months', '6 - 11 months', '6 months - 11 months', 'age_6_to_11_months'],
        above_11_months: ['above_11_months', 'above 11 months', 'out of warranty'],
      };
      const matchTargets = [String(optionId).toLowerCase(), ...(ageIdAliases[optionId] || [])];

      for (const step of cfg.steps) {
        for (const q of (step.questions || [])) {
          const isAgeQuestion = q.id === 'warranty_period' || step.id === 'mobile_age' || step.id === 'warranty_and_age';
          if (!isAgeQuestion) continue;
          for (const opt of (q.options || [])) {
            const optId = String(opt.id || '').toLowerCase().trim();
            const optLabel = String(opt.label || '').toLowerCase().trim();
            if (optId === String(optionId).toLowerCase() || matchTargets.includes(optId) || matchTargets.includes(optLabel)) {
              if (opt.deductionValue !== undefined && opt.deductionValue !== '' && opt.deductionType !== 'flat_inr') {
                const v = Number(opt.deductionValue);
                if (Number.isFinite(v) && v >= 0 && v <= 100) return v;
              }
            }
          }
        }
      }
      return null;
    };

    const customQuizSource = (device?.hasCustomQuiz && device?.customQuiz?.steps?.length > 0)
      ? device.customQuiz
      : null;

    // Helper: resolves warranty & warranty-period percentages across Custom Quiz, Device Overrides, Global Quiz, and Defaults
    const getWarrantyPct = (key, fallback, quizOptionId = null) => {
      // 1. Model-specific Custom Quiz override (highest priority when active)
      if (customQuizSource && quizOptionId) {
        const cPct = findQuizAgePct(customQuizSource, quizOptionId);
        if (cPct !== null) return cPct;
      }

      // 2. Device-specific admin override (Deductions & Bonuses / Warranty Panel)
      const devVal = device?.functionalDeductions?.[key] ?? device?.deductions?.[key] ?? device?.[key];
      if (devVal !== undefined && devVal !== '' && devVal !== null) {
        const v = Number(devVal);
        // For outOfWarranty, if untouched schema default (20), allow quizConfig above_11_months override if customized
        if (key === 'outOfWarranty' && v === 20 && !customQuizSource) {
          const gOut = findQuizAgePct(quizConfig, 'above_11_months');
          if (gOut !== null && gOut !== 20) return gOut;
        }
        if (Number.isFinite(v) && v >= 0 && v <= 100) return v;
      }

      // 3. Global Category Quiz Config (AdminQuizConfig) or passed quizConfig
      if (quizOptionId) {
        const qPct = findQuizAgePct(quizConfig, quizOptionId);
        if (qPct !== null) return qPct;
      }

      // 4. Out-of-warranty + No-Bill combined override derived from outOfWarranty if configured
      // 4. Apple iPhone Cashify Warranty Period benchmarks (Duo: 8/11/22, Standard eligible iPhones: 11/14/24)
      if (isApplePhone) {
        const appleWarrantyBenchmarks = isAppleDuo
          ? { age_below_3_months: 0, age_3_to_6_months: 8, age_6_to_11_months: 11, outOfWarranty: 22, outOfWarrantyAndNoBill: 22 }
          : { age_below_3_months: 0, age_3_to_6_months: 11, age_6_to_11_months: 14, outOfWarranty: 24, outOfWarrantyAndNoBill: 24 };
        if (appleWarrantyBenchmarks[key] !== undefined) {
          // Only bypass if user explicitly customized outOfWarranty away from untouched schema default (20)
          const devValCheck = device?.functionalDeductions?.[key];
          if (key === 'outOfWarranty' && devValCheck === 20 && !customQuizSource) {
            return appleWarrantyBenchmarks[key];
          }
          if (devValCheck === undefined || devValCheck === '' || devValCheck === null) {
            return appleWarrantyBenchmarks[key];
          }
        }
      }

      // 5. Out-of-warranty + No-Bill combined override derived from outOfWarranty if configured
      if (key === 'outOfWarrantyAndNoBill') {
        const customOw = customQuizSource ? findQuizAgePct(customQuizSource, 'above_11_months') : null;
        const devOw = device?.functionalDeductions?.outOfWarranty;
        const ow = customOw ?? ((devOw !== undefined && devOw !== '' && devOw !== null) ? Number(devOw) : null);
        if (ow !== null && Number.isFinite(ow) && ow > 0 && ow <= 90 && ow !== 20) {
          const nb = Number(device?.functionalDeductions?.noBill);
          const add = (Number.isFinite(nb) && nb > 0 && nb <= 10) ? nb : 2;
          return Math.min(ow + add, 100);
        }
      }

      // 5. Market benchmark
      // 6. Market benchmark
      const issueVal = ISSUE_DEDUCTIONS[key];
      if (issueVal !== undefined) {
        const v = Number(issueVal);
        if (Number.isFinite(v) && v >= 0 && v <= 100) return v;
      }
      return fallback;
    };

    // Age bracket parsing (supports custom options added in quizConfig)
    const rawAgeId = String(mobileAge || '').trim();
    const ageKey = String(mobileAge || deviceAge || '').toLowerCase();
    const isBelow3m = rawAgeId === 'below_3_months' || ageKey.includes('below_3') || ageKey.includes('below 3') || ageKey.includes('0 - 3') || ageKey.includes('0-3');
    const is3to6m = rawAgeId === '3_to_6_months' || ageKey.includes('3_to_6') || ageKey.includes('3 - 6') || ageKey.includes('3 to 6') || ageKey.includes('3 months - 6 months');
    const is6to11m = rawAgeId === '6_to_11_months' || ageKey.includes('6_to_11') || ageKey.includes('6 - 11') || ageKey.includes('6 to 11') || ageKey.includes('6 months - 11 months');
    const isAbove11m = !isEligibleForWarranty || rawAgeId === 'above_11_months' || ageKey.includes('above_11') || ageKey.includes('above 11') || ageKey.includes('>11');

    if (!isEligibleForWarranty || hasScreenOrPanelDamage) {
      // Out of warranty device or physical damage (Broken screen/panel voids warranty):
      // Age question is skipped, apply out-of-warranty deduction
      const outPct = getWarrantyPct('outOfWarranty', 20, 'above_11_months');
      warrantyDeductionPct = outPct;
      breakdown.outOfWarranty = outPct;
    } else if (hasWarranty && !isAbove11m && hasBill) {
      // Device under manufacturer warranty with valid bill
      if (is3to6m) {
        const agePct = getWarrantyPct('age_3_to_6_months', 4, '3_to_6_months');
        warrantyDeductionPct = agePct;
        if (agePct > 0) breakdown.deviceAge = agePct;
      } else if (is6to11m) {
        const agePct = getWarrantyPct('age_6_to_11_months', 8, '6_to_11_months');
        warrantyDeductionPct = agePct;
        if (agePct > 0) breakdown.deviceAge = agePct;
      } else if (isBelow3m || !rawAgeId) {
        const agePct = getWarrantyPct('age_below_3_months', 0, 'below_3_months');
        warrantyDeductionPct = agePct;
        if (agePct > 0) breakdown.deviceAge = agePct;
      } else {
        // Custom warranty period option added by admin in Custom Quiz / Category Quiz
        const customPct = findQuizAgePct(customQuizSource || quizConfig, rawAgeId)
          ?? findQuizAgePct(quizConfig, rawAgeId)
          ?? 0;
        warrantyDeductionPct = customPct;
        if (customPct > 0) breakdown.deviceAge = customPct;
      }
    } else if (hasWarranty && !isAbove11m && !hasBill) {
      // In warranty window, but without bill → Apple/OEM rejects warranty claim
      const noBillPct = getWarrantyPct('noBillWarrantyLost', 12);
      warrantyDeductionPct = noBillPct;
      breakdown.noBillWarrantyLost = noBillPct;
    } else if ((!hasWarranty || isAbove11m) && hasBill) {
      // Warranty expired, valid bill present
      const expPct = getWarrantyPct('outOfWarranty', 20, 'above_11_months');
      warrantyDeductionPct = expPct;
      breakdown.outOfWarranty = expPct;
    } else {
      // Out of warranty and no bill (most common for older used phones)
      const outPct = getWarrantyPct('outOfWarrantyAndNoBill', 22);
      warrantyDeductionPct = outPct;
      breakdown.outOfWarrantyAndNoBill = outPct;
    }
  }

  // 6. eSIM variant deduction (fully admin-configurable via Quiz & Deductions panel)
  // ‣ single_esim  → 0% (Indian dual-SIM phones: no deduction)
  // ‣ dual_esim    → admin-set % (e.g. 20% if admin configured it)
  // ‣ esim_only_global → 6% default (US locked / no physical SIM slot)
  // Uses getDeductionPct so quiz config values always take precedence over ISSUE_DEDUCTIONS
  if (eSIMSupport && eSIMSupport !== 'single_esim') {
    const esimPct = getDeductionPct(eSIMSupport);
    if (esimPct > 0) {
      totalDeductionPct += esimPct;
      breakdown[eSIMSupport] = esimPct;
    }
  }

  // 7. Aggregate all selected physical & functional issue keys
  const combinedIssues = new Set([
    ...(Array.isArray(physicalIssues) ? physicalIssues : []),
    ...(Array.isArray(technicalIssues) ? technicalIssues : []),
    ...(Array.isArray(customDeductions) ? customDeductions : []),
  ]);

  if (answers && typeof answers === 'object') {
    Object.entries(answers).forEach(([qKey, qVal]) => {
      if (Array.isArray(qVal)) {
        qVal.forEach(item => combinedIssues.add(item));
      } else if (typeof qVal === 'string' && qVal && qVal !== 'none' && qVal !== 'good' && qVal !== 'flawless') {
        if (qKey !== 'screenCondition' && qKey !== 'bodyCondition' && qKey !== 'deviceAge') {
          combinedIssues.add(qVal);
        }
      }
    });
  }

  // Identify if any specific screen or body sub-defect was chosen
  const SCREEN_DEFECT_KEYS = new Set([
    'screen_cracked', 'screen_chipped', 'screen_scratches_minor', 'screen_scratches_major',
    'deadPixels', 'dead_spots_lines', 'screen_spots_minor', 'screen_lines', 'screen_faded',
    'screen_discoloration_major', 'screen_discoloration_minor',
    'defect_screen_broken_scratch', 'defect_screen_spots_lines',
    'outer_screen_damaged', 'outer_screen_defect'
  ]);

  const BODY_DEFECT_KEYS = new Set([
    'body_scratches_minor', 'scratches', 'body_scratches_dents', 'body_dents_major',
    'bent_curved', 'panel_cracked', 'panel_missing', 'panel_loose_screen', 'loose_screen',
    'camera_glass_broken', 'defect_body_scratch_dent', 'defect_panel_missing_broken',
    'hinge_damaged', 'hinge_loose', 'hinge_issue', 'hinge'
  ]);

  let screenDeductionSum = 0;
  let bodyDeductionSum = 0;
  let hasSpecificScreenDefect = false;
  let hasSpecificBodyDefect = false;

  // Screen-defect keys that have DIFFERENT deduction rates based on warranty status.
  // Out-of-warranty: higher deduction (device older, repair cost higher).
  // In-warranty or warranty not applicable: use the base (in-warranty) rate.
  const WARRANTY_SENSITIVE_SCREEN_KEYS = new Set([
    'screen_cracked', 'screen_chipped', 'screen_scratches_major', 'screen_scratches_minor',
  ]);

  for (const id of combinedIssues) {
    if (!id || id === 'none') continue;

    if (SCREEN_DEFECT_KEYS.has(id)) {
      hasSpecificScreenDefect = true;
      // Warranty-sensitive keys: use higher _ow rate when device is confirmed out-of-warranty
      // ONLY when admin has NOT set an explicit override in device.screenDeductions!
      let effectiveKey = id;
      if (!appleBenchmarks && WARRANTY_SENSITIVE_SCREEN_KEYS.has(id) && underWarranty === false) {
        const owKey = `${id}_ow`;
        if (device?.screenDeductions?.[id] === undefined && ISSUE_DEDUCTIONS[owKey] !== undefined) {
          effectiveKey = owKey;
        }
      }
      const pct = getDeductionPct(effectiveKey, 'screen');
      if (pct > 0) {
        screenDeductionSum += pct;
        breakdown[id] = pct; // use original key for display, not _ow key
      }
    } else if (BODY_DEFECT_KEYS.has(id)) {
      hasSpecificBodyDefect = true;
      const pct = getDeductionPct(id, 'body');
      if (pct > 0) {
        bodyDeductionSum += pct;
        breakdown[id] = pct;
      }
    } else {
      // General technical issue (camera, battery, etc.)
      const pct = getDeductionPct(id, 'functional');
      if (pct > 0) {
        totalDeductionPct += pct;
        breakdown[id] = pct;
      }
    }
  }

  // Fallback for older flows where only screenCondition/bodyCondition strings are passed
  if (!hasSpecificScreenDefect && screenCondition && screenCondition !== 'none') {
    const screenPct = getDeductionPct(screenCondition, 'screen');
    if (screenPct > 0) {
      screenDeductionSum += screenPct;
      breakdown[`screen_${screenCondition}`] = screenPct;
    }
  }

  if (!hasSpecificBodyDefect && bodyCondition && bodyCondition !== 'good' && bodyCondition !== 'flawless') {
    const bodyPct = getDeductionPct(bodyCondition, 'body');
    if (bodyPct > 0) {
      bodyDeductionSum += bodyPct;
      breakdown[`body_${bodyCondition}`] = bodyPct;
    }
  }

  // Cap screen defects to max 55% (screen assembly replacement cost)
  const effectiveScreenDeduction = Math.min(screenDeductionSum, 55);
  // Cap body defects to max 25% (housing replacement cost)
  const effectiveBodyDeduction = Math.min(bodyDeductionSum, 25);

  totalDeductionPct += effectiveScreenDeduction + effectiveBodyDeduction;

  // 8. Dynamic Flat INR Deductions from QuizConfig or DB
  let flatDeductionAmt = 0;
  if (quizConfig?.steps) {
    for (const step of quizConfig.steps) {
      for (const q of (step.questions || [])) {
        for (const opt of (q.options || [])) {
          if (combinedIssues.has(opt.id) && opt.deductionType === 'flat_inr' && opt.deductionValue > 0) {
            const flatAmt = Math.round(Number(opt.deductionValue));
            flatDeductionAmt += flatAmt;
            breakdown[`flat_${opt.id}`] = flatAmt;
          }
        }
      }
    }
  }

  // 9. Accessories
  if (hasBox === false) {
    const boxPct = getDeductionPct('noBox') || 3;
    totalDeductionPct += boxPct;
    breakdown.noBox = boxPct;
  }

  // Charger: Only deduct if device bundles charger and user does not have it
  const deviceBundlesCharger = bundlesCharger(brand || device.brand, modelName || device.modelName);
  if (hasCharger === false && deviceBundlesCharger) {
    const chargerPct = getDeductionPct('noCharger') || 3;
    totalDeductionPct += chargerPct;
    breakdown.noCharger = chargerPct;
  }

  // 10. Sequential / Stepwise Valuation (Cashify benchmark - Option A):
  // Step 1: Apply physical, functional, body, screen defects and accessories to the working base price
  const cappedDefectPct = Math.min(totalDeductionPct, 85);
  const priceAfterDefects = numericBase * (1 - (cappedDefectPct / 100));

  // Step 2: Apply warranty / age deduction sequentially to the post-defect remaining price
  const priceAfterWarranty = priceAfterDefects * (1 - (warrantyDeductionPct / 100));

  const floorPrice = Math.round(numericBase * 0.05); // At least 5% floor
  const rawFinal = Math.max(priceAfterWarranty - flatDeductionAmt, floorPrice);

  // Round final quote to nearest ₹10 for clean Indian pricing format
  const finalPrice = Math.round(rawFinal / 10) * 10;
  const effectiveTotalDeductionPct = Math.round(((numericBase - finalPrice) / numericBase) * 100);

  return {
    basePrice: numericBase,
    totalDeductionPct: effectiveTotalDeductionPct,
    breakdown,
    finalPrice,
  };
}


// ─── PROCESSOR VALUATION & GENERATION SCORING (CASHIFY BENCHMARK) ──────────
/**
 * Evaluates processor value by combining CPU family tier (i3/i5/i7/i9/Ryzen/etc.)
 * and generation era (2nd to 14th Gen / Ultra / M-series).
 * Baseline is Intel Core i3 - 10th Gen = 0.
 */
function resolveCpuGenNum(p, defaultGen = 10) {
  const genMatch = p.match(/(\d+)(?:st|nd|rd|th)\s*gen/);
  if (genMatch) {
    const rawGen = parseInt(genMatch[1], 10);
    if (p.includes('ryzen')) {
      // Ryzen 2nd Gen ≈ 8th, 3rd ≈ 10th, 4th/5th ≈ 11th, 6th/7th ≈ 13th, 8th ≈ 14th
      if (rawGen <= 2) return 8;
      if (rawGen === 3) return 10;
      if (rawGen === 4 || rawGen === 5) return 11;
      if (rawGen === 6 || rawGen === 7) return 13;
      return 14;
    }
    return rawGen;
  }

  if (p.includes('series 3') || p.includes('x2 elite')) return 16;
  if (p.includes('series 2') || p.includes('ryzen ai') || p.includes('x elite')) return 15;
  if (p.includes('ultra') || p.includes('series 1') || p.includes('x plus') || /\bsnapdragon\s+x\b/.test(p)) return 14;
  if (p.includes('8cx gen 3') || p.includes('sq 2') || p.includes('threadripper')) return 12;
  if (p.includes('7c+ gen 3')) return 11;
  if (p.includes('7c gen 2') || p.includes('sq 1') || p.includes('xeon')) return 10;
  if (p.includes('apple m4') || p.includes('apple m5') || p.includes('apple a18')) return 14;
  if (p.includes('apple m3')) return 13;
  if (p.includes('apple m2')) return 12;
  if (p.includes('apple m1')) return 11;
  if (
    p.includes('core 2 duo') || p.includes('atom') || p.includes('e-series') ||
    p.includes('e1') || p.includes('e2') || p.includes('c-60') || p.includes('c-70') ||
    p.includes('brazos') || p.includes('quad core')
  ) return 3;
  if (
    p.includes('celeron') || p.includes('pentium') || p.includes('a-series') ||
    /\ba(4|6|8|9|10|15)\b/.test(p) || p.includes('core m') || p.includes('fx')
  ) return 4;

  return defaultGen;
}

function getCpuTierKey(p) {
  // Check Intel Core M / Celeron / Pentium / legacy AMD before Apple M-series so "core m3/m5/m7" never hits Apple M3/M5
  if (
    p.includes('core m') || p.includes('celeron') || p.includes('pentium') ||
    p.includes('athlon') || p.includes('a-series') || p.includes('e-series') ||
    /\ba(4|6|8|9|10|15)\b/.test(p) || /\be[12]\b/.test(p) || p.includes('c-60') ||
    p.includes('c-70') || p.includes('brazos') || p.includes('core 2 duo') ||
    p.includes('atom') || p.includes('quad core') || p.includes('fx')
  ) {
    return 'budget';
  }
  if (
    p.includes('i9') || p.includes('ryzen 9') || p.includes('ryzen ai 9') ||
    p.includes('ultra 9') || p.includes('core 9') || p.includes('threadripper') ||
    p.includes('x2 elite') || p.includes('m1 max') || p.includes('m1 ultra') ||
    p.includes('m2 max') || p.includes('m2 ultra') || p.includes('m3 max') ||
    p.includes('m4 max') || p.includes('m5 max')
  ) {
    return 'flagship';
  }
  if (
    p.includes('i7') || p.includes('ryzen 7') || p.includes('ryzen ai 7') ||
    p.includes('ultra 7') || p.includes('core 7') || p.includes('xeon') ||
    p.includes('x elite') || p.includes('8cx') || p.includes('m1 pro') ||
    p.includes('m2 pro') || p.includes('m3 pro') || p.includes('m4 pro') ||
    p.includes('m5 pro')
  ) {
    return 'performance';
  }
  if (
    p.includes('i5') || p.includes('ryzen 5') || p.includes('ryzen ai 5') ||
    p.includes('ultra 5') || p.includes('core 5') || p.includes('x plus') ||
    /\bsnapdragon\s+x\b/.test(p) || p.includes('sq 2') || p.includes('sq 1') ||
    p.includes('apple m') || p.includes('apple a18') || p.trim() === 'amd ryzen'
  ) {
    return 'mainstream';
  }
  if (
    p.includes('i3') || p.includes('ryzen 3') || p.includes('ultra 3') ||
    p.includes('core 3') || p.includes('7c')
  ) {
    return 'entry';
  }
  return 'entry';
}

export function getProcessorScore(procStr) {
  if (!procStr) return 0;
  const p = procStr.toLowerCase();

  // 1. Tier Valuation (Relative to Core i3 = 0)
  const tier = getCpuTierKey(p);
  const tierVal = tier === 'flagship' ? 6700
    : tier === 'performance' ? 3200
    : tier === 'mainstream' ? 1200
    : tier === 'budget' ? -2000
    : 0;

  // 2. Generation Era Valuation (Relative to 10th Gen = 0)
  let genVal = 0;
  const genNum = resolveCpuGenNum(p, 10);

  // Map generation number to market value relative to 10th Gen (0):
  if (genNum >= 16) genVal = 8200;
  else if (genNum === 15) genVal = 7300;
  else if (genNum === 14) genVal = 6500;
  else if (genNum === 13) genVal = 4500;
  else if (genNum === 12) genVal = 2800;
  else if (genNum === 11) genVal = 1200;
  else if (genNum === 10) genVal = 0;       // 10th Gen baseline
  else if (genNum === 9) genVal = -700;
  else if (genNum === 8) genVal = -1400;
  else if (genNum === 7) genVal = -2100;
  else if (genNum === 6) genVal = -2900;
  else if (genNum === 5) genVal = -3850;     // 5th Gen: -3,850
  else if (genNum === 4) genVal = -4700;
  else if (genNum === 3) genVal = -5500;
  else if (genNum <= 2) genVal = -6200;

  return tierVal + genVal;
}

export function getProcessorValuation(processorStr) {
  if (!processorStr) return { base: 2500, increment: 0 };
  const score = getProcessorScore(processorStr);
  const base = score < 0 ? Math.max(1500, 2500 + score) : 2500;
  const increment = Math.max(0, score);
  return { base, increment };
}

export function getProcessorIncrement(processorStr) {
  return getProcessorValuation(processorStr).increment;
}

function getGenNum(str) {
  if (!str) return 8;
  return resolveCpuGenNum(str.toLowerCase(), 8);
}

function getGenMultiplier(genNum) {
  if (genNum >= 14) return 3.60;
  if (genNum === 13) return 3.20;
  if (genNum === 12) return 2.85;
  if (genNum === 11) return 2.4936; // 11th Gen benchmark vs 8th Gen base
  if (genNum === 10) return 1.45;
  if (genNum === 9) return 1.25;
  if (genNum === 8) return 1.00;  // 8th Gen reference baseline
  if (genNum === 7) return 0.88;
  if (genNum === 6) return 0.75;
  if (genNum === 5) return 0.85;
  return 0.70;
}

export function getCpuBasePrice(procStr) {
  if (!procStr) return 8010;
  const p = procStr.toLowerCase();

  // 1. Generation Era Extraction
  let defaultGen = 5;
  if ((p.includes('i9') || p.includes('ryzen 9')) && !p.match(/(\d+)(?:st|nd|rd|th)\s*gen/)) {
    defaultGen = 8;
  }
  const genNum = resolveCpuGenNum(p, defaultGen);

  // 2. Base value by Generation Era (Calibrated against Core i5 Cashify benchmarks)
  let genBase = 8010;
  if (genNum >= 16) genBase = 41500;
  else if (genNum === 15) genBase = 39000;
  else if (genNum === 14) genBase = 37000;
  else if (genNum === 13) genBase = 34000;
  else if (genNum === 12) genBase = 29000;
  else if (genNum === 11) genBase = 25500; // 11th Gen Core i5 (25500 + 1500 + 2200 = 29200 -> * 0.80 = 23360)
  else if (genNum === 10) genBase = 13300; // 10th Gen Core i5 (13300 + 1500 + 2200 = 17000 -> * 0.88 = 14960)
  else if (genNum === 9) genBase = 11000;
  else if (genNum === 8) genBase = 8010;   // 8th Gen Core i5 (8010 + 1500 + 2200 = 11710 -> * 0.80 = 9370)
  else if (genNum === 7) genBase = 8200;
  else if (genNum === 6) genBase = 5000;
  else if (genNum === 5) genBase = 9840;   // 5th Gen Core i5 (9840 + 1500 + 2200 = 13540 -> * 0.80 = 10830)
  else if (genNum <= 4) genBase = 5000;

  // 3. Family Tier Adjustments (Relative to Core i5 = 0, calibrated against Cashify quotes)
  const tier = getCpuTierKey(p);
  let tierDelta = 0;
  if (tier === 'flagship') {
    tierDelta = genNum >= 10 ? 12000 : 6000;
  } else if (tier === 'performance') {
    tierDelta = genNum >= 10 ? (genNum >= 12 ? 5000 : 7000) : 3000;
  } else if (tier === 'mainstream') {
    tierDelta = 0; // i5 is reference
  } else if (tier === 'entry') {
    tierDelta = -2500;
  } else if (tier === 'budget') {
    tierDelta = -4000;
  }

  return Math.max(genBase + tierDelta, 3000);
}

function getRamIncrement(ramStr) {
  if (!ramStr) return 0;
  const s = ramStr.toLowerCase();
  if (s.includes('mb')) return -1500;
  const num = parseFloat(ramStr) || 0;
  if (num >= 64) return 8000;
  if (num >= 32) return 6000;
  if (num >= 24) return 4800;
  if (num >= 16) return 3200;
  if (num >= 12) return 2400;
  if (num >= 8) return 1500;
  if (num >= 6) return 800;
  if (num >= 4) return 0;
  if (num >= 3) return -500;
  if (num <= 2) return -1000;
  return 0;
}

function getStorageIncrement(storageStr) {
  if (!storageStr) return 0;
  const s = storageStr.toLowerCase();

  let ssdPart = '';
  let hddPart = '';
  if (s.includes('+')) {
    const parts = s.split('+');
    ssdPart = parts.find(p => p.includes('ssd')) || '';
    hddPart = parts.find(p => p.includes('hdd') || !p.includes('ssd')) || '';
  } else if (s.includes('ssd')) {
    ssdPart = s;
  } else if (s.includes('hdd')) {
    hddPart = s;
  }

  let ssdBonus = 0;
  if (ssdPart) {
    const match = ssdPart.match(/(\d+(?:\.\d+)?)\s*(gb|tb)/);
    if (match) {
      let val = parseFloat(match[1]);
      const unit = match[2];
      if (unit === 'tb') val = val * 1024;
      if (val >= 2048) ssdBonus = 8000;
      else if (val >= 1536) ssdBonus = 6500;
      else if (val >= 1024) ssdBonus = 4500;
      else if (val >= 512) ssdBonus = 2200;
      else if (val >= 256) ssdBonus = 1200;
      else if (val >= 128) ssdBonus = 600;
      else ssdBonus = 200;
    }
  }

  let hddDelta = 0;
  if (hddPart) {
    const match = hddPart.match(/(\d+(?:\.\d+)?)\s*(gb|tb)/);
    if (match) {
      let val = parseFloat(match[1]);
      const unit = match[2];
      if (unit === 'tb') val = val * 1024;
      if (val <= 160) hddDelta = -800;
      else if (val <= 320) hddDelta = -400;
      else if (val <= 500) hddDelta = 0;
      else if (val <= 1024) hddDelta = 400;
      else hddDelta = 800;
    }
  }

  if (ssdPart && hddPart) return ssdBonus + hddDelta;
  if (ssdPart) return ssdBonus;
  return hddDelta;
}

function getGpuIncrement(hasGpu, isGpuWorking) {
  if (hasGpu && isGpuWorking) {
    return 5000;
  }
  return 0;
}

function getScreenSizeIncrement(sizeKey) {
  if (sizeKey === '10-11') return 150;
  if (sizeKey === '12-13') return 175;
  if (sizeKey === '14-15') return 210;
  if (sizeKey === 'above15') return 250;
  return 0;
}

function getBrandMultiplier(device) {
  if (!device) return 1.0;

  const brand = (device.brand || '').toLowerCase();
  const m = (device.modelName || '').toLowerCase();

  // Dell
  if (brand === 'dell') {
    if (m.includes('precision') || m.includes('latitude 3000')) {
      return 1.15; // Business
    }
    if (m.includes('gaming') || m.includes('g7') || m.includes('g15') || m.includes('g16') || m.includes('alienware') || m.includes('g5') || m.includes('g3')) {
      return 1.40; // Gaming
    }
    if (m.includes('xps')) {
      return 1.35; // Flagship
    }
    return 1.0; // Budget
  }

  // HP
  if (brand === 'hp') {
    if (m.includes('zbook') || m.includes('specre') || m.includes('spectre')) {
      return 1.15; // Business
    }
    if (m.includes('victus') || m.includes('gaming') || m.includes('omen') || m.includes('power series')) {
      return 1.40; // Gaming
    }
    if (m.includes('envy') || m.includes('probook')) {
      return 1.35; // Flagship
    }
    return 1.0; // Budget
  }

  // Lenovo
  if (brand === 'lenovo') {
    if (m.includes('legion') || m.includes('loq') || m.includes('gaming') || m.includes('edge')) {
      return 1.40; // Gaming
    }
    if (m.includes('yoga') || m.includes('ideapad slim 5i') || m.includes('slim 5i')) {
      return 1.35; // Flagship
    }
    return 1.0; // Budget
  }

  // Asus
  if (brand === 'asus') {
    if (m.includes('proart') || m.includes('zenbook pro') || m.includes('studiobook')) {
      return 1.15; // Business
    }
    if (m.includes('rog') || m.includes('tuf') || m.includes('gaming') || m.includes('zephyrus') || m.includes('strix')) {
      return 1.40; // Gaming
    }
    return 1.0; // Budget
  }

  // Acer
  if (brand === 'acer') {
    if (m.includes('conceptd') || m.includes('swift 3x') || m.includes('travelmate p6') || m.includes('swift 7') || m.includes('swift x') || m.includes('spin 7') || m.includes('aspire 7') || m.includes('travelmate p4')) {
      return 1.15; // Business
    }
    if (m.includes('predator') || m.includes('helios') || m.includes('triton') || m.includes('nitro') || m.includes('21x')) {
      return 1.40; // Gaming
    }
    return 1.0; // Budget
  }

  // Microsoft
  if (brand === 'microsoft') {
    if (m.includes('pro x') || m.includes('pro 7') || m.includes('surface 4') || m.includes('laptop 3') || m.includes('pro 6')) {
      return 1.15; // Business
    }
    return 1.0; // Budget
  }

  // MSI
  if (brand === 'msi') {
    if (m.includes('summit') || m.includes('modern') || m.includes('creator')) {
      return 1.15; // Business
    }
    if (m.includes('raider') || m.includes('series') || m.includes('gl') || m.includes('gp') || m.includes('prestige') || m.includes('stealth') || m.includes('gf') || m.includes('gt') || m.includes('delta') || m.includes('bravo') || m.includes('alpha')) {
      return 1.40; // Gaming
    }
    return 1.0; // Budget
  }

  // Samsung
  if (brand === 'samsung') {
    if (m.includes('ultra') || m.includes('pro') || m.includes('book3') || m.includes('book4') || m.includes('book5') || m.includes('book2') || m.includes('360')) {
      if (m.includes('edge')) {
        return 1.40; // Gaming
      }
      return 1.15; // Business
    }
    return 1.0; // Budget
  }

  // Fallback to database tier
  const tier = (device.tier || '').toLowerCase();
  if (tier === 'gaming' || tier.includes('gaming')) {
    return 1.40;
  }
  if (tier === 'premium' || tier.includes('flagship') || tier.includes('premium')) {
    return 1.35;
  }
  if (tier === 'mid-range' || tier.includes('mid') || tier.includes('business')) {
    return 1.15;
  }

  return 1.0;
}

function getAgeMultiplier(yearBracket) {
  if (yearBracket === 'lessThan1') return 1.0;
  if (yearBracket === 'oneToTwo' || yearBracket === 'oneToThree' || yearBracket === '1to3') return 0.88;
  if (yearBracket === 'twoToThree' || yearBracket === 'moreThan3' || yearBracket === 'above3') return 0.80;
  return 1.0;
}

export function calculateLaptopPrice(device, selections) {
  const {
    ram,
    storage,
    yearBracket,
    functionalIssues = [],
    screenIssues = [],
    bodyIssues = [],
    accessories = [],
    powerStatus,
    screenSize,
    quizConfig,
  } = selections;

  let basePrice = 0;

  const defaultScreenDeductions = {
    screen_flawless: 0,
    screen_scratches_minor: 4,
    screen_scratches_major: 8,
    screen_cracked: 25,
    screenCracked: 25,
    screen_discolour_none: 0,
    screen_discolour_minor: 6,
    screen_discolour_major: 15,
    lineDiscolour: 15,
    screen_spots_none: 0,
    screen_spots_minor: 6,
    screen_spots_major: 15,
    screen_lines_none: 0,
    screen_lines_visible: 15,
    screen_lines_flickering: 18,
    screen_lines_black_dots: 14,
  };

  const defaultFunctionalDeductions = {
    keyboard: 7,
    cdDrive: 5,
    trackpad: 8,
    battery: 8,
    speakers: 4,
    wifi: 6,
    ports: 6,
    webcam: 5,
    charging: 7,
    hardDisk: 10,
    motherboard: 30,
    bluetooth: 5,
  };

  const defaultBodyDeductions = {
    body_scratches_none: 0,
    body_scratches_minor: 3,
    body_scratches_major: 6,
    minorScratch: 3,
    majorScratch: 6,
    dent_top_none: 0,
    dent_top_minor_upto2: 3,
    dent_top_minor_more2: 6,
    dent_top_major: 12,
    minorDentTop: 3,
    majorDentTop: 12,
    dent_base_none: 0,
    dent_base_minor_upto2: 3,
    dent_base_minor_more2: 6,
    dent_base_major: 12,
    minorDentBase: 3,
    majorDentBase: 12,
    hinges_none: 0,
    hinges_loose: 6,
    looseHinges: 6,
    panel_none: 0,
    panel_loose: 6,
    panel_cracked: 12,
    panelCracked: 12,
  };

  const resolveLaptopDeduction = (group, key, defaultVal = 0) => {
    if (!key) return 0;
    if (device?.[group]?.[key] !== undefined) {
      const val = Number(device[group][key]);
      if (Number.isFinite(val) && val >= 0) return val;
    }
    if (device?.deductions?.[key] !== undefined) {
      const val = Number(device.deductions[key]);
      if (Number.isFinite(val) && val >= 0) return val;
    }
    if (quizConfig?.steps) {
      for (const step of quizConfig.steps) {
        for (const q of (step.questions || [])) {
          if (q.id === key) {
            const opt = q.options?.find(o => o.isNegative || o.id === 'no' || o.id === key);
            if (opt?.deductionValue !== undefined && opt.deductionType === 'percentage') {
              const val = Number(opt.deductionValue);
              if (Number.isFinite(val) && val >= 0) return val;
            }
          }
          for (const opt of (q.options || [])) {
            if (opt.id === key && opt.deductionValue !== undefined && opt.deductionType === 'percentage') {
              const val = Number(opt.deductionValue);
              if (Number.isFinite(val) && val >= 0) return val;
            }
          }
        }
      }
    }
    return defaultVal;
  };

  // ── 1. Find base price & apply dynamic configuration deltas (Cashify market standard) ──
  const modelAnchorPrice = Number(
    device?.basePrice ||
    device?.variants?.[0]?.basePrice ||
    0
  );

  const variantList = device?.variants || [];

  // Check for an exact variant match with fully specified hardware (e.g. MacBooks or specific Gaming SKU)
  let exactVariant = variantList.find(v =>
    v.ram && v.storage &&
    v.ram === ram && v.storage === storage &&
    v.processor && selections.processor &&
    v.processor.toLowerCase() === selections.processor.toLowerCase() &&
    v.basePrice > 0
  );

  const brandName = (device?.brand || '').toLowerCase();
  const modelStr = (device?.modelName || device?.name || '').toLowerCase();
  const isMac = brandName.includes('apple') || modelStr.includes('macbook');
  const isGamingSku = (device?.tier || '').toLowerCase().includes('gaming') ||
    modelStr.includes('gaming') || modelStr.includes('legion') ||
    modelStr.includes('rog') || modelStr.includes('tuf') ||
    modelStr.includes('nitro') || modelStr.includes('predator') ||
    modelStr.includes('alienware') || modelStr.includes('g15');

  if (exactVariant && exactVariant.basePrice) {
    basePrice = Number(exactVariant.basePrice);
  } else if (isMac && modelAnchorPrice > 0) {
    // Apple MacBooks (anchored to model year ceiling in DB)
    let specFactor = 1.0;
    const proc = (selections.processor || device?.processorFamily || '').toLowerCase();
    const ramStr = (ram || '').toLowerCase();
    const ramNum = parseFloat(ram || '8') || 8;
    const stor = (storage || '512 GB SSD').toLowerCase();

    if (proc.includes('i3')) specFactor -= 0.50;
    else if (proc.includes('i5')) specFactor -= 0.35;
    else if (proc.includes('i7')) specFactor -= 0.20;
    else if (proc.includes('i9')) specFactor -= 0.10;
    else if (proc.includes('celeron') || proc.includes('pentium') || proc.includes('core 2 duo') || proc.includes('a-series') || proc.includes('fx')) specFactor -= 0.65;
    else if (proc.includes('ryzen 3')) specFactor -= 0.50;
    else if (proc.includes('ryzen 5')) specFactor -= 0.35;
    else if (proc.includes('ryzen 7')) specFactor -= 0.20;
    else if (proc.includes('ryzen 9')) specFactor -= 0.10;
    else if (proc.includes('max')) specFactor += 0.25;
    else if (proc.includes('pro') && !proc.includes('intel')) specFactor += 0.15;

    // RAM adjustment for Mac
    if (ramStr.includes('mb')) specFactor -= 0.40;
    else if (ramNum <= 2) specFactor -= 0.30;
    else if (ramNum === 4) specFactor -= 0.15;
    else if (ramNum >= 32) specFactor += 0.15;
    else if (ramNum >= 16) specFactor += 0.08;

    // Storage adjustment for Mac
    if (stor.includes('hdd')) specFactor -= 0.20;
    else if (stor.includes('32') || stor.includes('64')) specFactor -= 0.10;
    else if (stor.includes('128')) specFactor -= 0.05;
    else if (stor.includes('1 tb') || stor.includes('1tb')) specFactor += 0.08;
    else if (stor.includes('2 tb') || stor.includes('2tb')) specFactor += 0.15;

    specFactor = Math.max(0.20, Math.min(2.0, specFactor));
    basePrice = Math.round(modelAnchorPrice * specFactor);
  } else {
    // Dynamic Laptop Hardware Valuation (Cashify Standard for all Windows/PC models):
    // Computes market value directly from selected Processor Generation + RAM + Storage + GPU
    const selProc = selections.processor || (device?.generation ? `${device?.processorFamily || ''} - ${device?.generation}` : device?.processorFamily) || '';
    const cpuBase = getCpuBasePrice(selProc);
    const ramIncrement = getRamIncrement(ram);
    const storageIncrement = getStorageIncrement(storage);
    const hasWorkingGpu = selections.gpuStatus ? selections.gpuStatus === 'available' : (selections.hasGpu && selections.isGpuWorking);
    const gpuIncrement = hasWorkingGpu ? 4500 : 0;
    const screenSizeIncrement = getScreenSizeIncrement(screenSize);

    let hwBase = cpuBase + ramIncrement + storageIncrement + gpuIncrement + screenSizeIncrement;
    basePrice = Math.round(hwBase);
  }

  // ── 2. Age multiplier (Cashify ground truth: <1yr: 1.0, 1-3yr: 0.88, >3yr: 0.80) ──
  const ageMultiplier = getAgeMultiplier(yearBracket);
  const workingBase = Math.round(basePrice * ageMultiplier);
  const ageAdjustment = workingBase - basePrice;

  let currentPrice = workingBase;

  // ── 3. Power status deduction (if laptop does not power on: 95% deduction) ──
  let powerDeduction = 0;
  if (powerStatus === 'off') {
    const powerPct = resolveLaptopDeduction('functionalDeductions', 'powers_on', 95);
    powerDeduction = Math.round(workingBase * (powerPct / 100));
    currentPrice = Math.max(currentPrice - powerDeduction, 0);
  }

  // ── 4. Functional issues (flat deduction from working base price) ──
  let functionalDeduction = 0;
  const funcIssues = (functionalIssues || []).filter(i => i !== 'noIssues');
  let totalFuncPct = 0;
  for (const issue of funcIssues) {
    const pct = resolveLaptopDeduction('functionalDeductions', issue, defaultFunctionalDeductions[issue] ?? 0);
    totalFuncPct += pct;
  }
  functionalDeduction = Math.round(workingBase * (totalFuncPct / 100));
  currentPrice = Math.max(currentPrice - functionalDeduction, 0);

  // ── 5. Screen issues (flat deduction from working base price) ──
  let screenDeduction = 0;
  const scrIssues = (screenIssues || []).filter(i => i !== 'noIssue');
  let totalScrPct = 0;
  for (const issue of scrIssues) {
    const pct = resolveLaptopDeduction('screenDeductions', issue, defaultScreenDeductions[issue] ?? 0);
    totalScrPct += pct;
  }
  screenDeduction = Math.round(workingBase * (totalScrPct / 100));
  currentPrice = Math.max(currentPrice - screenDeduction, 0);

  // ── 6. Body issues (flat deduction from working base price) ──
  let bodyDeduction = 0;
  let totalBodyPct = 0;
  for (const issue of (bodyIssues || [])) {
    const pct = resolveLaptopDeduction('bodyDeductions', issue, defaultBodyDeductions[issue] ?? 0);
    totalBodyPct += pct;
  }
  bodyDeduction = Math.round(workingBase * (totalBodyPct / 100));
  currentPrice = Math.max(currentPrice - bodyDeduction, 0);

  // ── 7. Accessories (Cashify benchmark: base price includes charger & box; deduct if missing) ──
  const accList = Array.isArray(accessories) ? accessories : [];
  let accessoriesDeduction = 0;
  if (!accList.includes('charger')) {
    // Missing charger: -8% of working base
    accessoriesDeduction += Math.round(workingBase * 0.08);
  }
  if (!accList.includes('box')) {
    // Missing box: -2% of working base
    accessoriesDeduction += Math.round(workingBase * 0.02);
  }
  if (yearBracket === 'lessThan1' && !accList.includes('bill')) {
    // In-warranty window (<1yr) but missing GST bill: -5%
    accessoriesDeduction += Math.round(workingBase * 0.05);
  }
  currentPrice = Math.max(currentPrice - accessoriesDeduction, 0);

  // ── 8. Final price clamping with 5% scrap floor and clean ₹10 rounding (Cashify standard) ──
  const floorPrice = Math.round(basePrice * 0.05);
  const finalPrice = Math.max(Math.round(currentPrice / 10) * 10, floorPrice);

  return {
    basePrice,
    ageAdjustment,
    powerDeduction: -powerDeduction,
    functionalDeduction: -functionalDeduction,
    screenDeduction: -screenDeduction,
    bodyDeduction: -bodyDeduction,
    accessoriesDeduction: -accessoriesDeduction,
    accessoriesBonus: 0,
    finalPrice,
  };
}
