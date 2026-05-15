export type Category =
  | "depreciation"
  | "deductions"
  | "credits"
  | "entity-types"
  | "international"
  | "retirement"
  | "income"
  | "penalties";

export interface TaxRule {
  id: string;
  title: string;
  category: Category;
  publication: string;
  code: string; // IRC section
  summary: string;
  detail: string;
  keyPoints: string[];
  studyQuestion: string;
  studyAnswer: string;
  difficulty: "basic" | "intermediate" | "advanced";
  tags: string[];
}

export const CATEGORIES: Record<Category, { label: string; color: string }> = {
  depreciation: { label: "Depreciation", color: "blue" },
  deductions: { label: "Deductions", color: "green" },
  credits: { label: "Credits", color: "purple" },
  "entity-types": { label: "Entity Types", color: "orange" },
  international: { label: "International", color: "red" },
  retirement: { label: "Retirement", color: "teal" },
  income: { label: "Income", color: "yellow" },
  penalties: { label: "Penalties", color: "rose" },
};

export const TAX_RULES: TaxRule[] = [
  {
    id: "macrs-general",
    title: "MACRS General Depreciation System",
    category: "depreciation",
    publication: "IRS Pub 946",
    code: "IRC §168",
    summary:
      "The Modified Accelerated Cost Recovery System (MACRS) is the primary depreciation method for U.S. tax purposes, assigning assets to recovery period classes.",
    detail:
      "MACRS applies to most tangible depreciable property placed in service after 1986. Under MACRS, property is assigned to a recovery period class (3, 5, 7, 10, 15, 20, 27.5, or 39 years). The general depreciation system (GDS) uses declining balance methods switching to straight-line, while the alternative depreciation system (ADS) uses straight-line over longer periods. Half-year convention applies in the first and last year unless the mid-quarter convention is triggered when more than 40% of depreciable property is placed in service in Q4.",
    keyPoints: [
      "5-year property: computers, automobiles, light trucks",
      "7-year property: office furniture, most equipment",
      "27.5-year: residential rental property",
      "39-year: nonresidential real property",
      "200% DB method for 3, 5, 7, 10-year classes",
      "150% DB method for 15, 20-year classes",
    ],
    studyQuestion:
      "Under MACRS, what recovery period applies to residential rental property, and which depreciation method is used?",
    studyAnswer:
      "Residential rental property is assigned a 27.5-year recovery period under the General Depreciation System (GDS). Straight-line depreciation is required—the declining balance methods are not available for real property.",
    difficulty: "intermediate",
    tags: ["MACRS", "GDS", "ADS", "depreciation", "real property"],
  },
  {
    id: "bonus-depreciation",
    title: "Bonus Depreciation (§179 vs §168(k))",
    category: "depreciation",
    publication: "IRS Pub 946",
    code: "IRC §168(k)",
    summary:
      "Bonus depreciation allows immediate expensing of a percentage of qualified property cost in the year placed in service, separate from the §179 election.",
    detail:
      "The Tax Cuts and Jobs Act (TCJA) of 2017 increased bonus depreciation to 100% for qualified property placed in service after 9/27/2017 and before 1/1/2023. The percentage phases down: 80% for 2023, 60% for 2024, 40% for 2025, 20% for 2026. Unlike §179, bonus depreciation can create a loss. Used property qualifies if never previously used by the taxpayer. §179 expensing is capped at $1,220,000 for 2024 (phases out dollar-for-dollar above $3,050,000) and is limited to taxable income from active business.",
    keyPoints: [
      "2024 bonus rate: 60% of qualified property cost",
      "§179 limit 2024: $1,220,000 (phaseout at $3,050,000)",
      "Bonus depreciation can generate a loss; §179 cannot",
      "Listed property subject to additional limits",
      "Both apply in the year property is placed in service",
    ],
    studyQuestion:
      "A calendar-year C corporation places $500,000 of 5-year MACRS equipment in service in 2024. What is the maximum first-year deduction available under bonus depreciation?",
    studyAnswer:
      "The corporation may deduct 60% × $500,000 = $300,000 as bonus depreciation in 2024. The remaining $200,000 basis is depreciated under MACRS using the regular half-year convention schedule. (Alternatively, §179 could cover up to $1,220,000 if taxable income allows, but bonus depreciation applies without an income limitation.)",
    difficulty: "intermediate",
    tags: ["bonus depreciation", "§179", "TCJA", "expensing"],
  },
  {
    id: "qbi-deduction",
    title: "Qualified Business Income (QBI) Deduction",
    category: "deductions",
    publication: "IRS Pub 535",
    code: "IRC §199A",
    summary:
      "Non-corporate taxpayers may deduct up to 20% of qualified business income from pass-through entities, subject to W-2 wage and capital limitations at higher income levels.",
    detail:
      "The §199A deduction equals 20% of QBI from each qualified trade or business, subject to limitations. For 2024, the threshold is $383,900 (MFJ) / $191,950 (others). Below the threshold, no W-2/capital limitation applies. Above the threshold, the deduction is limited to the greater of: (a) 50% of W-2 wages paid, or (b) 25% of W-2 wages + 2.5% of unadjusted basis of qualified depreciable property. Specified service trades or businesses (SSTBs) are phased out entirely above the threshold. The overall deduction is capped at 20% of (taxable income minus net capital gain).",
    keyPoints: [
      "20% deduction on QBI from pass-throughs",
      "2024 thresholds: $191,950 single / $383,900 MFJ",
      "W-2 wage limitation applies above threshold",
      "SSTBs (law, consulting, finance) fully phased out above threshold",
      "Overall cap: 20% of (taxable income – net capital gain)",
      "Does not reduce self-employment income",
    ],
    studyQuestion:
      "Why are specified service trades or businesses (SSTBs) treated differently under §199A at higher income levels?",
    studyAnswer:
      "Congress deliberately excluded SSTBs—which include fields like law, accounting, consulting, financial services, and health—from the QBI deduction above the income thresholds. The policy rationale was to limit the deduction to businesses that generate W-2 employment and capital investment. SSTBs are viewed as primarily dependent on the reputation or skill of principals rather than capital, so the deduction phases out completely between the threshold and $100,000 above it (MFJ), with no deduction allowed above that range.",
    difficulty: "advanced",
    tags: ["QBI", "§199A", "pass-through", "SSTB", "W-2 wages"],
  },
  {
    id: "home-office",
    title: "Home Office Deduction",
    category: "deductions",
    publication: "IRS Pub 587",
    code: "IRC §280A",
    summary:
      "Employees may no longer deduct home office expenses post-TCJA. Self-employed individuals may deduct if the space is used regularly and exclusively for business.",
    detail:
      "Under §280A, a home office deduction is allowed if the space is used regularly and exclusively as the taxpayer's principal place of business, or for meeting clients/customers in the normal course of business. The regular method allocates actual home expenses (mortgage interest, rent, utilities, depreciation) by business-use percentage. The simplified method allows $5 per square foot up to 300 sq ft ($1,500 max). The deduction is limited to gross income from the business. TCJA suspended the employee home office deduction through 2025 (miscellaneous itemized deduction subject to 2% AGI floor is suspended).",
    keyPoints: [
      "Regular and exclusive use required",
      "Employees cannot deduct home office 2018–2025",
      "Simplified: $5/sq ft, max 300 sq ft = $1,500",
      "Regular method: actual expenses × business %",
      "Deduction limited to business gross income",
      "Does not reduce self-employment tax",
    ],
    studyQuestion:
      "Can a W-2 employee who works from home full-time deduct home office expenses on their 2024 federal return?",
    studyAnswer:
      "No. The Tax Cuts and Jobs Act suspended unreimbursed employee business expenses (including home office) as miscellaneous itemized deductions through 2025. An employee working from home full-time cannot deduct home office expenses on their federal return for 2024 regardless of whether the arrangement is required by their employer. Self-employed individuals are not affected and may still deduct home office expenses under §280A.",
    difficulty: "basic",
    tags: ["home office", "§280A", "TCJA", "self-employed", "employees"],
  },
  {
    id: "r-and-d-credit",
    title: "Research & Development Tax Credit",
    category: "credits",
    publication: "IRS Form 6765",
    code: "IRC §41",
    summary:
      "The R&D credit is a dollar-for-dollar federal tax credit for qualified research expenses, structured as either a regular credit or an alternative simplified credit (ASC).",
    detail:
      "§41 provides two calculation methods. The regular credit equals 20% of current-year QREs exceeding a base amount (average QREs for 1984–1988 × fixed-base percentage). The ASC equals 14% of QREs exceeding 50% of the average QREs for the prior 3 years. Qualified research must meet a 4-part test: (1) technological uncertainty, (2) process of experimentation, (3) technological in nature, (4) qualified purpose. Qualified Research Expenses (QREs) include wages, supplies, and 65% of contract research. The credit is part of the general business credit limited to tax liability above the tentative minimum tax. The Protecting Americans from Tax Hikes (PATH) Act made the R&D credit permanent and allows small businesses to offset payroll taxes up to $500,000/year.",
    keyPoints: [
      "Regular credit: 20% of QREs above base",
      "ASC: 14% of QREs above 50% of 3-yr average",
      "QREs: wages + supplies + 65% of contract research",
      "4-part test required for qualified research",
      "Start-ups can offset up to $500K in payroll tax",
      "Must capitalize R&D expenses under TCJA (amortize over 5 yrs domestic)",
    ],
    studyQuestion:
      "A startup with no prior R&D history has $1,000,000 in qualified research expenses in 2024. Calculate the R&D credit using the Alternative Simplified Credit (ASC) method.",
    studyAnswer:
      "When a taxpayer has no QREs in any of the 3 preceding tax years, the ASC rate drops from 14% to 6% of current-year QREs. Credit = 6% × $1,000,000 = $60,000. If the startup has fewer than 5 years of gross receipts and meets the definition of a qualified small business, it may elect to apply up to $500,000 of the credit against its employer share of FICA payroll taxes rather than income tax.",
    difficulty: "advanced",
    tags: ["R&D credit", "§41", "ASC", "QRE", "payroll tax offset"],
  },
  {
    id: "s-corp-basics",
    title: "S Corporation Taxation",
    category: "entity-types",
    publication: "IRS Pub 589",
    code: "IRC §1361–§1379",
    summary:
      "S corporations are pass-through entities that avoid double taxation. Income, losses, deductions, and credits flow through to shareholders based on stock ownership percentage.",
    detail:
      "An S corporation election (Form 2553) requires unanimous shareholder consent. Eligibility: domestic corporation, ≤100 shareholders, one class of stock, eligible shareholders only (U.S. citizens/residents, estates, certain trusts—no partnerships or corporations). Shareholders report their pro-rata share of income/loss on Schedule K-1. S corp income is not subject to self-employment tax, but shareholder-employees must receive reasonable compensation (W-2 wages) subject to payroll taxes. Distributions in excess of basis are taxed as capital gain. Built-in gains tax applies to C-to-S conversions on assets appreciated prior to S election (5-year recognition period).",
    keyPoints: [
      "≤100 shareholders, one class of stock",
      "No partnerships, corporations, or nonresident aliens as shareholders",
      "Income passes through without entity-level tax",
      "Shareholder-employee must take reasonable W-2 salary",
      "Distributions reduce stock basis; excess = capital gain",
      "Built-in gains tax on C-to-S conversion (5-year period)",
    ],
    studyQuestion:
      "Why must a shareholder-employee of an S corporation take a reasonable W-2 salary before taking distributions?",
    studyAnswer:
      "The IRS requires reasonable compensation because S corporation distributions are not subject to self-employment (FICA/SECA) taxes, while W-2 wages are. Without a salary requirement, shareholder-employees could receive all compensation as distributions and avoid payroll taxes entirely. The IRS actively audits S corporations where shareholder-employees take little or no salary, and will recharacterize distributions as wages, imposing back payroll taxes, interest, and penalties. 'Reasonable' is determined by what the business would pay an unrelated party for similar services.",
    difficulty: "intermediate",
    tags: ["S corporation", "pass-through", "reasonable compensation", "K-1"],
  },
  {
    id: "fbar-fatca",
    title: "Foreign Account Reporting: FBAR & FATCA",
    category: "international",
    publication: "FinCEN 114 / Form 8938",
    code: "31 USC §5314 / IRC §6038D",
    summary:
      "U.S. persons with foreign financial accounts must file FinCEN 114 (FBAR) and/or IRS Form 8938 (FATCA) based on account balance thresholds.",
    detail:
      "FBAR (FinCEN 114): Required when aggregate value of foreign financial accounts exceeds $10,000 at any time during the calendar year. Filed electronically with FinCEN by April 15, automatic extension to October 15. Penalties: $10,000+ per non-willful violation; willful violations up to $100,000 or 50% of account value per year. FATCA (Form 8938): Higher thresholds—single/MFS: $50,000 year-end or $75,000 anytime; MFJ abroad: $400,000/$600,000. Attached to tax return. The two requirements are separate and both may apply to the same accounts. Foreign account holders must also report interest/dividends as income on Form 1040.",
    keyPoints: [
      "FBAR threshold: $10,000 aggregate at any point in year",
      "FATCA threshold: $50,000 (single) to $400,000 (MFJ abroad)",
      "FBAR filed with FinCEN; FATCA with IRS (attached to return)",
      "Willful FBAR non-filing: up to 50% of account balance per year",
      "FBAR deadline: April 15 (auto-extended to Oct 15)",
      "Both requirements can apply to the same accounts simultaneously",
    ],
    studyQuestion:
      "A U.S. citizen living in Chicago has a Canadian bank account that peaked at $12,000 in March but was $8,000 on December 31. Must she file an FBAR?",
    studyAnswer:
      "Yes. The FBAR threshold is triggered when the aggregate value of foreign financial accounts exceeds $10,000 at any time during the calendar year—not just on December 31. Because the account reached $12,000 in March, the reporting requirement is met. She must file FinCEN 114 electronically by April 15 (automatically extended to October 15). The year-end balance does not determine the filing obligation.",
    difficulty: "intermediate",
    tags: ["FBAR", "FATCA", "foreign accounts", "international", "FinCEN"],
  },
  {
    id: "401k-limits",
    title: "401(k) Contribution Limits & Rules",
    category: "retirement",
    publication: "IRS Pub 560",
    code: "IRC §401(k)",
    summary:
      "Employees may contribute pre-tax (traditional) or after-tax (Roth) dollars to 401(k) plans up to annual IRS limits, with catch-up contributions available at age 50+.",
    detail:
      "For 2024: elective deferral limit is $23,000 ($30,500 with catch-up for age 50+). Total additions limit under §415(c) is $69,000 ($76,500 with catch-up), which includes employer contributions. SECURE 2.0 (2025): introduces a 'super catch-up' of $11,250 for ages 60–63. Highly compensated employees (HCEs) earning ≥$155,000 (2024) face ADP/ACP nondiscrimination testing. Safe harbor 401(k) plans avoid ADP testing with mandatory employer contributions. Roth 401(k) contributions have no income limit unlike Roth IRA. Required Minimum Distributions (RMDs) begin at age 73 (SECURE 2.0).",
    keyPoints: [
      "2024 deferral: $23,000 / $30,500 (50+ catch-up)",
      "§415 total limit: $69,000 (employer + employee)",
      "2025: super catch-up $11,250 for ages 60–63",
      "HCE threshold 2024: $155,000",
      "RMD age: 73 (SECURE 2.0)",
      "Roth 401(k) has no income limits",
    ],
    studyQuestion:
      "Under SECURE 2.0, what new catch-up contribution opportunity was created for participants ages 60–63?",
    studyAnswer:
      "SECURE 2.0 Act created an enhanced 'super catch-up' contribution for 401(k) participants aged 60, 61, 62, or 63. Starting in 2025, these participants may contribute the greater of $10,000 or 150% of the regular catch-up limit (indexed for inflation). This replaces the standard $7,500 catch-up that applies to all participants aged 50+. Note: participants who turn 64 during the year revert to the regular catch-up limit. This provision allows peak-earning workers nearing retirement to significantly accelerate tax-advantaged savings.",
    difficulty: "intermediate",
    tags: ["401(k)", "SECURE 2.0", "catch-up", "RMD", "HCE", "retirement"],
  },
  {
    id: "capital-gains-rates",
    title: "Capital Gains Tax Rates",
    category: "income",
    publication: "IRS Pub 550",
    code: "IRC §1(h)",
    summary:
      "Long-term capital gains (assets held >1 year) are taxed at preferential rates of 0%, 15%, or 20% depending on taxable income, plus a potential 3.8% NIIT.",
    detail:
      "For 2024: 0% rate applies up to $47,025 (single) / $94,050 (MFJ). 15% rate applies up to $518,900 (single) / $583,750 (MFJ). 20% rate above those thresholds. Short-term gains are taxed as ordinary income. The Net Investment Income Tax (NIIT) adds 3.8% to investment income for taxpayers with MAGI above $200,000 (single) / $250,000 (MFJ). Maximum effective rate on LTCGs is thus 23.8%. Collectibles (art, coins) taxed at max 28%. §1250 unrecaptured depreciation taxed at max 25%. Qualified small business stock (§1202) can be fully excluded if held 5+ years.",
    keyPoints: [
      "0%: up to $47,025 (single) / $94,050 (MFJ) in 2024",
      "15%: up to $518,900 (single) / $583,750 (MFJ)",
      "20% above threshold",
      "NIIT: 3.8% on net investment income above $200K/$250K",
      "Max effective LTCG rate: 23.8%",
      "§1250 depreciation recapture: max 25%",
    ],
    studyQuestion:
      "A married couple files jointly with $100,000 of long-term capital gains and $120,000 of ordinary income in 2024. What capital gains tax rate(s) apply?",
    studyAnswer:
      "With $120,000 ordinary income (after deductions), total taxable income would be $220,000. The 0% bracket for MFJ extends to $94,050. Since $94,050 of that space is occupied by ordinary income (assuming it fills the bracket from the bottom), and the LTCG is stacked on top, some portion may fall in the 0% bracket. More precisely: the LTCG is taxed starting where ordinary income ends. $94,050 – $120,000 = negative, so no 0% space remains. All $100,000 of LTCG is taxed at 15% (total taxable income $220,000 is below the $583,750 MFJ threshold for the 20% rate). NIIT does not apply (MAGI $220,000 < $250,000 MFJ threshold).",
    difficulty: "intermediate",
    tags: ["capital gains", "NIIT", "LTCG", "§1202", "rates"],
  },
  {
    id: "accuracy-penalties",
    title: "Accuracy-Related Penalties",
    category: "penalties",
    publication: "IRS Pub 17",
    code: "IRC §6662",
    summary:
      "§6662 imposes a 20% penalty on the portion of a tax underpayment attributable to negligence, substantial understatement, or other listed inaccuracies.",
    detail:
      "The §6662 accuracy-related penalty is 20% of the underpayment (40% for gross valuation misstatements). It applies to underpayments from: (1) negligence or disregard of rules, (2) substantial understatement of income tax (greater of 10% of correct tax or $5,000), (3) substantial valuation misstatement (150%+ of correct value), (4) transfer pricing misstatements, (5) tax shelter items. The penalty is avoided with reasonable cause and good faith reliance on a tax professional. The §6663 civil fraud penalty is 75% of the underpayment. Penalties cannot stack—only the highest single penalty applies to any one underpayment.",
    keyPoints: [
      "20% penalty on negligence or substantial understatement",
      "Substantial understatement: >10% of correct tax or >$5,000",
      "40% penalty for gross valuation misstatements",
      "75% civil fraud penalty under §6663",
      "Reasonable cause / good faith is a complete defense",
      "Penalties don't stack—highest applicable rate governs",
    ],
    studyQuestion:
      "A CPA prepares a return taking an aggressive position on a deduction without disclosure. The IRS disallows the deduction and assesses a $10,000 underpayment. What penalties may apply and what defense is available?",
    studyAnswer:
      "The IRS may assert a §6662 accuracy-related penalty of 20% × $10,000 = $2,000 for substantial understatement or negligence. If the position lacks substantial authority and was not adequately disclosed on Form 8275, the penalty applies unless the taxpayer had reasonable cause and acted in good faith. The CPA's advice can constitute reasonable cause if it was based on a thorough review of facts and law, the CPA was competent in the area, and the taxpayer provided complete information. If fraud is involved, the §6663 penalty would be 75% ($7,500) and overrides §6662.",
    difficulty: "advanced",
    tags: ["penalties", "§6662", "accuracy", "reasonable cause", "fraud"],
  },
];

export const DIFFICULTY_LABELS = {
  basic: "Basic",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
