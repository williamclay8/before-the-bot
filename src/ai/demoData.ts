export const LANDFILL_PROMPT =
  'Should a landfill replace an aging compactor now or repair it for two more years?'

export const STARTUP_PROMPT =
  'What is the strongest reason this startup idea could fail?'

export const FOUNDER_PROMPT =
  'Should a first-time founder launch now or keep building for another month?'

export const LANDFILL_ANSWER = `Do not replace on calendar age alone. Run a 24-month total-cost-of-ownership comparison against a defined repair-and-hold path.

Price the keep-path honestly: rising repair invoices, unplanned downtime (lost tons, overtime, a rented backup), fuel burn versus a newer engine and hydraulics package, and any drop in compaction density that shows up as extra cover, extra passes, or shorter cell life. Overlay hours, recent failure modes, and whether density still meets the fill plan.

Price replacement as a capital decision, not a catalog purchase: financing or budget-year timing, residual or resale of the current unit, commissioning risk, and operator ramp. The operational cost of a hard failure — a cell that cannot take waste for a shift — often dwarfs the monthly note.

Replace now if the next 24 months of repair + downtime + excess fuel and density loss exceed the incremental cost of a financed newer machine, or if a single-point failure would halt the site with no backup. Otherwise repair, instrument hours and density weekly, and set a hard replacement trigger (for example: two unplanned multi-hour stops in 90 days, density below spec for two consecutive weeks, or a major component at end of life). The right answer is a rule, not a vibe.`

export const STARTUP_ANSWER = `The strongest reason a startup idea fails is not “competition.” It is discovering, too late, that no specific buyer will pay enough, soon enough, for the job you think you are doing.

Most ideas die as a distribution problem wearing a product costume: the founder can describe a market but cannot name the first ten customers, the budget line they spend from, or the weekly habit that would make them switch. Runway then becomes a countdown on an untested sentence.

A close second is a false-positive from friends, advisors, or a waitlist that never converts. If the idea cannot survive a paid pilot, a pre-order, or a recurring calendar hold from a stranger with a real problem, more building usually hides the same hole.

Treat failure as a falsifiable claim: who pays, why now, and what evidence in the next 30 days would prove the demand is imaginary. If you cannot state that test, the idea is not early — it is undefined.`

export const FOUNDER_LAUNCH_ANSWER = `Launch now if you have a falsifiable offer in front of a real buyer this week. Keep building if the next month is the first time you will put a sharp hypothesis in front of strangers.

“More product” is usually anxiety with a roadmap. A first-time founder should not wait for completeness. They should wait only for a sentence a customer can say yes or no to: who it is for, what painful job it does, what they pay, and what happens on day one.

Launch now when: you can name five target users, you can deliver a crude but real outcome, and delay would mostly polish. Keep building for a month when: the core mechanism still does not work, you cannot describe the user without a demographic blur, or you have never watched someone attempt the job.

The month is only justified as an experiment with a kill criterion — not as another lap around the same mockups. If you cannot write the kill criterion, you are not building. You are postponing judgment.`

export type DemoPackage = {
  match: (prompt: string) => boolean
  answer: string
  nextQuestion: string
  concepts: string[]
}

export const DEMO_PACKAGES: DemoPackage[] = [
  {
    match: (p) => /landfill|compactor|compaction|repair it for two/i.test(p),
    answer: LANDFILL_ANSWER,
    nextQuestion:
      'What are current hours, 12-month repair spend, fuel burn trend, and compaction density versus spec?',
    concepts: [
      'downtime',
      'fuel',
      'financing',
      'repair',
      'hours',
      'density',
      'compaction',
      'maintenance',
      'resale',
      'tco',
      'trigger',
      'replacement',
      'budget',
      'failure',
      'backup',
      'instrument',
    ],
  },
  {
    match: (p) => /startup idea could fail|strongest reason.*fail/i.test(p),
    answer: STARTUP_ANSWER,
    nextQuestion:
      'Who is the first paying customer, what budget do they spend from, and what 30-day test would prove demand is imaginary?',
    concepts: [
      'customer',
      'pay',
      'distribution',
      'runway',
      'demand',
      'pilot',
      'switch',
      'falsifiable',
      'waitlist',
      'buyer',
    ],
  },
  {
    match: (p) => /first-time founder|launch now or keep building/i.test(p),
    answer: FOUNDER_LAUNCH_ANSWER,
    nextQuestion:
      'What is the one-sentence offer a stranger can accept this week, and what kill criterion ends the extra month?',
    concepts: [
      'launch',
      'hypothesis',
      'customer',
      'offer',
      'kill',
      'experiment',
      'buyer',
      'delay',
      'mockup',
      'mechanism',
    ],
  },
]
