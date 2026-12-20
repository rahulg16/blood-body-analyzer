/**
 * src/domain/markers/markerExplanations.ts
 *
 * Plain-English explanations for each marker, used in:
 *   - Tooltips (short) on marker cards
 *   - Cards (long) with "what high/low may mean"
 *
 * Wording is deliberately non-diagnostic: "may be associated with",
 * "often linked to", "consider discussing with a clinician". No
 * diagnosis, no medication advice.
 *
 * Pure function: no DOM, no worker, no IndexedDB dependencies.
 */

export type MarkerExplanation = {
  /** One-line tooltip text. */
  short: string;
  /** Longer card-body explanation. */
  long: string;
  /** Plain-English: what a value above range may suggest. */
  whatHighMayMean: string;
  /** Plain-English: what a value below range may suggest. */
  whatLowMayMean: string;
};

/**
 * Plain-English explanations per canonical marker id.
 *
 * Keys match canonical marker ids used in markerDictionary / markerStandards.
 */
const MARKER_EXPLANATIONS: Record<string, MarkerExplanation> = {
  // ---------------- Blood / immune ----------------
  hemoglobin: {
    short: 'Hemoglobin carries oxygen in red blood cells.',
    long:
      'Hemoglobin (Hb) is the iron-rich protein inside red blood cells that picks up oxygen in the lungs and delivers it to tissues throughout the body.',
    whatHighMayMean:
      'A higher-than-range hemoglobin may be associated with dehydration, smoking, living at high altitude, or other conditions. A clinician can help interpret it.',
    whatLowMayMean:
      'A lower-than-range hemoglobin may be associated with anemia, recent blood loss, or nutritional shortfalls (for example iron, folate, or vitamin B12). Consider discussing with a clinician.',
  },
  rbc: {
    short: 'Red blood cell count.',
    long:
      'RBC counts the number of red blood cells in a volume of blood. These cells carry oxygen via hemoglobin.',
    whatHighMayMean:
      'A high RBC count may be associated with dehydration, high altitude, smoking, or other conditions.',
    whatLowMayMean:
      'A low RBC count may be associated with anemia, blood loss, or reduced red cell production.',
  },
  hematocrit: {
    short: 'Fraction of blood volume that is red blood cells.',
    long:
      'Hematocrit (HCT or PCV) is the percentage of your blood made up of red blood cells. It moves with hemoglobin and RBC count.',
    whatHighMayMean:
      'A high hematocrit may be associated with dehydration, high altitude, or other conditions.',
    whatLowMayMean:
      'A low hematocrit may be associated with anemia, overhydration, or blood loss.',
  },
  wbc: {
    short: 'White blood cell count — part of immune defence.',
    long:
      'WBC counts white blood cells, which help your body fight infection and inflammation. A single value does not point to one organ or illness.',
    whatHighMayMean:
      'A high WBC count may be associated with infection, inflammation, stress, or certain medicines. It is systemic, not a single-organ diagnosis.',
    whatLowMayMean:
      'A low WBC count may be associated with some infections, medicines, or bone-marrow conditions. Consider clinician follow-up.',
  },
  platelets: {
    short: 'Platelets help blood clot.',
    long:
      'Platelets are small cell fragments that help blood clot after an injury. Too few can increase bleeding risk; too many can relate to clotting tendency.',
    whatHighMayMean:
      'A high platelet count may be associated with inflammation, recent bleeding, iron deficiency, or other conditions.',
    whatLowMayMean:
      'A low platelet count may be associated with increased bleeding tendency, some medicines, or immune conditions. Discuss with a clinician.',
  },
  mcv: {
    short: 'Average size of a red blood cell.',
    long:
      'MCV (mean corpuscular volume) measures the average volume of a red blood cell. It helps classify types of anemia when interpreted with other markers.',
    whatHighMayMean:
      'A high MCV may be associated with larger-than-typical red cells, for example related to vitamin B12 or folate shortfalls, alcohol use, or medicines.',
    whatLowMayMean:
      'A low MCV may be associated with smaller-than-typical red cells, for example related to iron shortfall or certain inherited conditions.',
  },
  mch: {
    short: 'Average hemoglobin per red blood cell.',
    long:
      'MCH (mean corpuscular hemoglobin) is the average amount of hemoglobin inside a single red blood cell.',
    whatHighMayMean:
      'A high MCH may be associated with larger red cells or certain anemias.',
    whatLowMayMean:
      'A low MCH may be associated with lower hemoglobin content per cell, often seen with iron shortfall.',
  },
  mchc: {
    short: 'Concentration of hemoglobin in red blood cells.',
    long:
      'MCHC (mean corpuscular hemoglobin concentration) is the average concentration of hemoglobin in a given volume of red blood cells.',
    whatHighMayMean:
      'A high MCHC is less common and may relate to specific red-cell conditions; discuss with a clinician.',
    whatLowMayMean:
      'A low MCHC may be associated with lower hemoglobin concentration in red cells, often with iron-related anemias.',
  },

  // ---------------- Metabolic ----------------
  fasting_glucose: {
    short: 'Blood sugar after fasting.',
    long:
      'Fasting glucose measures blood sugar after not eating for several hours. It is one indicator of how the body manages glucose.',
    whatHighMayMean:
      'A higher-than-range fasting glucose may be associated with reduced insulin sensitivity, recent food intake before the test, stress, or other factors.',
    whatLowMayMean:
      'A lower-than-range fasting glucose may be associated with fasting, some medicines, or other conditions. Symptoms matter — discuss with a clinician.',
  },
  hbA1c: {
    short: 'Average blood sugar over ~2–3 months.',
    long:
      'HbA1c reflects average blood glucose over roughly the previous 2 to 3 months by measuring sugar-coated hemoglobin.',
    whatHighMayMean:
      'A higher-than-range HbA1c may be associated with higher average blood glucose over time. It is one piece of a broader assessment — not a diagnosis by itself.',
    whatLowMayMean:
      'A lower-than-range HbA1c may be associated with lower average glucose, some blood conditions, or certain medicines. Discuss with a clinician.',
  },
  random_glucose: {
    short: 'Blood sugar at the time of testing (non-fasting).',
    long:
      'Random glucose is a blood sugar reading taken without fasting. It varies with meals, activity, and stress, so a single value is only a snapshot.',
    whatHighMayMean:
      'A high random glucose may be associated with recent food intake, stress, or reduced glucose tolerance. Fasting or HbA1c tests add context.',
    whatLowMayMean:
      'A low random glucose may be associated with fasting, some medicines, or other conditions. Discuss symptoms with a clinician.',
  },

  // ---------------- Heart / cardiovascular ----------------
  total_cholesterol: {
    short: 'Total cholesterol in blood.',
    long:
      'Total cholesterol is the sum of cholesterol carried by different lipoproteins in the blood. It is one factor in cardiovascular risk assessment.',
    whatHighMayMean:
      'A high total cholesterol may be associated with increased cardiovascular risk over time, especially with other risk factors. Diet, activity, and clinician guidance can help.',
    whatLowMayMean:
      'A low total cholesterol is usually not concerning on its own; very low values can be seen with some illnesses or medicines.',
  },
  ldl: {
    short: 'LDL cholesterol ("low-density lipoprotein").',
    long:
      'LDL carries cholesterol to tissues. Higher levels over time are associated with plaque buildup in arteries, which clinicians consider alongside other risk factors.',
    whatHighMayMean:
      'A higher-than-range LDL may be associated with increased cardiovascular risk. Saturated fat intake, activity, weight, and genetics all play a role.',
    whatLowMayMean:
      'A low LDL is generally favourable and is often a treatment target when risk is elevated.',
  },
  hdl: {
    short: 'HDL cholesterol ("high-density lipoprotein").',
    long:
      'HDL carries cholesterol away from arteries back to the liver. Higher HDL is generally associated with lower cardiovascular risk.',
    whatHighMayMean:
      'A higher-than-range HDL is generally considered favourable. Very high values are uncommon and sometimes genetics-related.',
    whatLowMayMean:
      'A lower-than-range HDL may be associated with higher cardiovascular risk, especially with other risk factors. Activity, weight, and not smoking may help.',
  },
  triglycerides: {
    short: 'Triglycerides — fat in the blood.',
    long:
      'Triglycerides are a type of fat circulating in the blood, mainly from food and the liver. Levels rise after eating, so fasting samples are preferred.',
    whatHighMayMean:
      'High triglycerides may be associated with cardiovascular risk, especially with low HDL or high blood sugar. Alcohol, sugar, and refined carbs can raise them.',
    whatLowMayMean:
      'Low triglycerides are generally not a concern on their own.',
  },
  vldl: {
    short: 'VLDL cholesterol.',
    long:
      'VLDL carries triglycerides in the blood. It is usually estimated rather than measured directly.',
    whatHighMayMean:
      'A high VLDL may be associated with higher triglyceride levels and cardiovascular risk.',
    whatLowMayMean:
      'A low VLDL is generally not a concern on its own.',
  },
  cholesterol_ratio: {
    short: 'Total cholesterol to HDL ratio.',
    long:
      'The cholesterol ratio compares total cholesterol to HDL cholesterol. A lower ratio is generally more favourable.',
    whatHighMayMean:
      'A high ratio (above about 5) may be associated with higher cardiovascular risk.',
    whatLowMayMean:
      'A lower ratio is generally favourable.',
  },

  // ---------------- Liver ----------------
  alt: {
    short: 'ALT (alanine aminotransferase) — a liver enzyme.',
    long:
      'ALT is an enzyme found mainly in the liver. When liver cells are stressed or injured, ALT can leak into the bloodstream.',
    whatHighMayMean:
      'A high ALT may be associated with liver stress or injury, for example from alcohol, medicines, fatty liver, or viral factors. A single value is not a diagnosis.',
    whatLowMayMean:
      'A low ALT is usually not a concern.',
  },
  ast: {
    short: 'AST (aspartate aminotransferase) — an enzyme in liver and other tissues.',
    long:
      'AST is found in the liver, heart, muscles, and other tissues. Like ALT, it can rise when cells are stressed.',
    whatHighMayMean:
      'A high AST may be associated with liver or muscle stress, exercise, medicines, or alcohol. Pattern with ALT helps clinicians interpret it.',
    whatLowMayMean:
      'A low AST is usually not a concern.',
  },
  alp: {
    short: 'ALP (alkaline phosphatase) — an enzyme in liver and bone.',
    long:
      'ALP is an enzyme found in liver and bone. It can rise with liver or bone conditions.',
    whatHighMayMean:
      'A high ALP may be associated with liver or bone conditions, some medicines, or growth (in younger people).',
    whatLowMayMean:
      'A low ALP is usually not a concern on its own.',
  },
  bilirubin: {
    short: 'Bilirubin — a breakdown product of red blood cells.',
    long:
      'Bilirubin is produced when red blood cells break down and is processed by the liver. High levels can cause yellowing of the skin or eyes (jaundice).',
    whatHighMayMean:
      'A high bilirubin may be associated with liver stress, bile flow issues, or increased red-cell breakdown. Discuss with a clinician.',
    whatLowMayMean:
      'A low bilirubin is usually not a concern.',
  },
  ggt: {
    short: 'GGT (gamma-glutamyl transferase) — a liver enzyme.',
    long:
      'GGT is an enzyme found mainly in the liver and bile ducts. It often rises alongside other liver markers.',
    whatHighMayMean:
      'A high GGT may be associated with liver or bile-duct stress, alcohol use, or some medicines.',
    whatLowMayMean:
      'A low GGT is usually not a concern.',
  },
  albumin: {
    short: 'Albumin — a blood protein made by the liver.',
    long:
      'Albumin is the most abundant blood protein. It helps keep fluid in vessels and carries hormones, vitamins, and medicines.',
    whatHighMayMean:
      'A high albumin is most often related to dehydration.',
    whatLowMayMean:
      'A low albumin may be associated with liver or kidney conditions, inflammation, or poor nutrition. Discuss with a clinician.',
  },
  total_protein: {
    short: 'Total protein in blood.',
    long:
      'Total protein measures albumin and globulins together. It reflects nutrition, hydration, and immune status.',
    whatHighMayMean:
      'A high total protein may be associated with dehydration or chronic inflammation.',
    whatLowMayMean:
      'A low total protein may be associated with liver or kidney conditions, poor nutrition, or inflammation.',
  },

  // ---------------- Kidneys ----------------
  creatinine: {
    short: 'Creatinine — a muscle-waste product cleared by kidneys.',
    long:
      'Creatinine is produced by muscles at a steady rate and removed by the kidneys. Blood creatinine helps estimate how well kidneys are filtering.',
    whatHighMayMean:
      'A high creatinine may be associated with reduced kidney function, dehydration, high muscle mass, or some medicines.',
    whatLowMayMean:
      'A low creatinine may be associated with low muscle mass or pregnancy and is usually not a concern on its own.',
  },
  bun: {
    short: 'BUN (blood urea nitrogen) — a kidney-related waste product.',
    long:
      'BUN measures nitrogen from urea, a waste product cleared by the kidneys. It is affected by hydration and protein intake.',
    whatHighMayMean:
      'A high BUN may be associated with reduced kidney function, dehydration, or high protein intake.',
    whatLowMayMean:
      'A low BUN may be associated with low protein intake, overhydration, or liver conditions.',
  },
  uric_acid: {
    short: 'Uric acid — a breakdown product of purines.',
    long:
      'Uric acid forms when the body breaks down purines (found in some foods and body tissues). The kidneys clear most of it.',
    whatHighMayMean:
      'A high uric acid may be associated with gout risk or kidney stones in some people. Diet, hydration, and weight can influence it.',
    whatLowMayMean:
      'A low uric acid is usually not a concern.',
  },
  egfr: {
    short: 'eGFR — estimated kidney filtration rate.',
    long:
      'eGFR estimates how well the kidneys filter blood, calculated from creatinine plus age, sex, and other factors.',
    whatHighMayMean:
      'A high eGFR is generally favourable and often reflects younger age or higher muscle mass.',
    whatLowMayMean:
      'A low eGFR (below 60) may be associated with reduced kidney function. Repeat testing and clinician review are important, since a single value can vary.',
  },
  sodium: {
    short: 'Sodium — an electrolyte that regulates fluid balance.',
    long:
      'Sodium is the main electrolyte outside cells and helps regulate fluid balance, nerve signals, and muscle function.',
    whatHighMayMean:
      'A high sodium may be associated with dehydration or salt intake.',
    whatLowMayMean:
      'A low sodium may be associated with overhydration, some medicines, or hormone conditions. Symptoms matter — discuss with a clinician.',
  },
  potassium: {
    short: 'Potassium — an electrolyte for nerves and muscles.',
    long:
      'Potassium is the main electrolyte inside cells and is critical for heart rhythm and muscle function.',
    whatHighMayMean:
      'A high potassium may be associated with kidney function, some medicines, or diet. Very high values need prompt clinician review.',
    whatLowMayMean:
      'A low potassium may be associated with some medicines, fluid losses, or diet. Discuss with a clinician.',
  },
  chloride: {
    short: 'Chloride — an electrolyte that works with sodium.',
    long:
      'Chloride helps maintain fluid balance and acid-base balance in the body, usually moving with sodium.',
    whatHighMayMean:
      'A high chloride may be associated with dehydration or kidney handling of electrolytes.',
    whatLowMayMean:
      'A low chloride may be associated with fluid losses or hormone conditions.',
  },

  // ---------------- Thyroid ----------------
  tsh: {
    short: 'TSH (thyroid-stimulating hormone).',
    long:
      'TSH is made by the pituitary gland and tells the thyroid how much hormone to produce. It is the most common screening marker for thyroid function.',
    whatHighMayMean:
      'A high TSH may be associated with an underactive thyroid (hypothyroidism), but symptoms and other thyroid tests matter for interpretation.',
    whatLowMayMean:
      'A low TSH may be associated with an overactive thyroid (hyperthyroidism), some medicines, or pregnancy. Discuss with a clinician.',
  },
  t3: {
    short: 'T3 (triiodothyronine) — active thyroid hormone.',
    long:
      'T3 is the more active form of thyroid hormone, helping regulate metabolism, heart rate, and temperature.',
    whatHighMayMean:
      'A high T3 may be associated with an overactive thyroid. Interpretation needs TSH and T4 together.',
    whatLowMayMean:
      'A low T3 may be associated with an underactive thyroid or non-thyroid illness.',
  },
  t4: {
    short: 'T4 (thyroxine) — thyroid hormone.',
    long:
      'T4 is the main hormone made by the thyroid and is converted to T3 in the body.',
    whatHighMayMean:
      'A high T4 may be associated with an overactive thyroid.',
    whatLowMayMean:
      'A low T4 may be associated with an underactive thyroid.',
  },

  // ---------------- Vitamins / minerals ----------------
  vitamin_d: {
    short: 'Vitamin D (25-hydroxyvitamin D).',
    long:
      'Vitamin D helps the body absorb calcium and supports bone, muscle, and immune health. It comes from sun exposure, food, and supplements.',
    whatHighMayMean:
      'A high vitamin D is uncommon and usually related to high-dose supplements. Very high values need clinician review.',
    whatLowMayMean:
      'A low vitamin D is common and may be associated with limited sun exposure, diet, or absorption. Discuss supplementation with a clinician.',
  },
  vitamin_b12: {
    short: 'Vitamin B12 — supports nerves and blood cells.',
    long:
      'Vitamin B12 helps make red blood cells and keep nerves healthy. It comes mainly from animal foods.',
    whatHighMayMean:
      'A high B12 is usually not a concern on its own and can relate to supplements or some conditions.',
    whatLowMayMean:
      'A low B12 may be associated with fatigue, nerve symptoms, or certain anemias. Diet or supplements may help — discuss with a clinician.',
  },
  ferritin: {
    short: 'Ferritin — iron storage protein.',
    long:
      'Ferritin reflects the body’s stored iron. Low ferritin usually appears before anemia develops.',
    whatHighMayMean:
      'A high ferritin may be associated with iron overload, inflammation, liver conditions, or some genetic conditions.',
    whatLowMayMean:
      'A low ferritin may be associated with low iron stores and can precede anemia. Diet or supplements may help — discuss with a clinician.',
  },
  calcium: {
    short: 'Calcium — mineral for bones and nerves.',
    long:
      'Calcium builds and maintains bones and supports nerve signals, muscle contraction, and blood clotting. Blood calcium is tightly regulated.',
    whatHighMayMean:
      'A high calcium may be associated with overactive parathyroid glands, some medicines, or other conditions. Discuss with a clinician.',
    whatLowMayMean:
      'A low calcium may be associated with vitamin D shortfall, kidney conditions, or hormone conditions. Discuss with a clinician.',
  },
};

/**
 * Look up the plain-English explanation for a marker.
 *
 * @param markerId - Canonical marker id (e.g. 'hemoglobin', 'hdl').
 * @returns MarkerExplanation or undefined when none is bundled.
 */
export function getMarkerExplanation(
  markerId: string,
): MarkerExplanation | undefined {
  return MARKER_EXPLANATIONS[markerId];
}

/** List all marker ids that have a bundled explanation. */
export function getExplanationMarkerIds(): string[] {
  return Object.keys(MARKER_EXPLANATIONS);
}
