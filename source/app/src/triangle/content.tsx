import { LessonHeader, Block, Callout, Section, Quiz } from '../academy/components/Learn'
import { ConditionExplorer, StructureBuilder, Checklist, Calculator, WhichCondition, Shot, Gallery, Answer } from './components'

const Steps = ({ items }: { items: React.ReactNode[] }) => (
  <ol className="my-3 grid list-none gap-2 p-0">
    {items.map((x, i) => (
      <li key={i} className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-3 text-[16px] leading-relaxed">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-[14px] font-bold text-white">{i + 1}</span><div>{x}</div>
      </li>
    ))}
  </ol>
)

const Setup = ({ rows }: { rows: [string, React.ReactNode][] }) => (
  <dl className="my-3 grid gap-2 sm:grid-cols-3">
    {rows.map(([k, v]) => <div key={k} className="rounded-2xl bg-gray-50 p-4"><dt className="text-[13px] font-bold uppercase tracking-wide text-gray-500">{k}</dt><dd className="m-0 mt-1 text-[16px] font-semibold">{v}</dd></div>)}
  </dl>
)

// ---------------------------------------------------------------- Module 1
export function M1Intro() {
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.1" title="How triangle theory works" level="Beginner"
        intro={<>Triangle theory trades one repeating price structure, labelled A, B, C, D and E, and three ways the market can leave it. Each way has its own measured projection, its own reversal zone and its own trade.</>}
        objectives={['Name the five points of a triangle and what each one marks', 'Measure supply and demand legs body to body', 'Explain what a projection and a reversal zone are', 'Know the three conditions and which way each one trades']} />
      <Section title="The vocabulary">
        <Block label="Points A to E" tone="blue">
          <p><b>A</b>: the base where a bullish move starts. <b>B</b>: the first major peak. <b>C</b>: where the pullback from B ends. <b>D</b>: the peak of the second bullish move from C. <b>E</b>: an imaginary point on the extension of the A–C line, where price comes back to test it.</p>
        </Block>
        <Block label="Supply and demand legs">
          <p>A <b>demand</b> leg is a run of green candles (A→B, C→D). A <b>supply</b> leg is a run of red candles (B→C, D→E). Each leg is measured <b>body to body</b>: from the body of the first candle to the body of the last. On higher timeframes, 30 minutes and above, the wick may be used instead when the rules allow it.</p>
        </Block>
        <Block label="Projection and reversal zone">
          <p>A <b>projection</b> takes the height of one or more legs and copies it from a point on the chart. The far end of the projected leg is the <b>reversal zone</b>: the area where price is expected to turn and where the trade is taken.</p>
        </Block>
        <Block label="One target rule for every condition" tone="green">
          <p>The take-profit target is always the measured height of the <b>B–C supply</b>, counted from the entry. With the stop just beyond the reversal zone, the planned risk-to-reward is about <b>1 : 3</b>.</p>
        </Block>
      </Section>
      <Section title="The course map">
        <div className="grid gap-3 md:grid-cols-3">
          {[['Module 2', 'Triangle 1', 'The descending triangle in a bullish trend: structure, checklist and the three conditions.'], ['Module 3', 'Triangle 2', 'The mirror structure from the assignments, and Condition 1 on real charts.'], ['Module 4', 'Assignments', 'Your charts, practice cases, the calculator and the final assessment.']].map(([a, b, c]) => (
            <div key={a} className="rounded-2xl border border-gray-200 bg-white p-4"><div className="text-[13px] font-bold uppercase tracking-wide text-gray-500">{a}</div><div className="text-[20px] font-bold">{b}</div><p className="m-0 mt-1 text-[15px] text-gray-600">{c}</p></div>
          ))}
        </div>
      </Section>
      <Callout title="Education only">Every chart and rule in this course is for learning and practice on a demo account. Test the setups yourself, with the testing methods in Course 6, Read, Test, Trade (Module 3), before risking money.</Callout>
      <Quiz id="q-tri-1" questions={[
        { q: 'Which point is imaginary?', options: ['A', 'C', 'D', 'E'], answer: 3, why: 'E is the extension of the A–C line, where price returns to test it.' },
        { q: 'How are legs measured by default?', options: ['Wick to wick', 'Body to body', 'Close to open of the next day', 'By the number of candles'], answer: 1, why: 'Body to body, unless the rules for a higher timeframe allow wicks.' },
        { q: 'What is the take-profit target in every condition?', options: ['The height of A–B', 'The height of the B–C supply', 'Twice the stop', 'Point D'], answer: 1, why: 'All three conditions use the B–C supply height as the target.' },
        { q: 'Which legs are demand legs?', options: ['A→B and C→D', 'B→C and D→E', 'A→C', 'D→E only'], answer: 0, why: 'Green-candle runs A→B and C→D are demand.' },
        { q: 'What is a reversal zone?', options: ['Any support line', 'The far end of a projected leg, where the trade is taken', 'Point B', 'The stop loss'], answer: 1, why: 'The projection lands in the reversal zone, where price is expected to turn.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Module 2
export function M2Structure() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.1" title="Triangle 1: build the structure" level="Beginner"
        intro={<>Triangle 1 is a descending triangle inside a bullish trend: a flat horizontal support line through A, C and E, and a falling upper trendline from B to D.</>}
        objectives={['Draw Triangle 1 in eight steps', 'Check the four validation rules', 'Mark A, B, C and D on a chart yourself']} />
      <Section title="Structure construction procedure">
        <Steps items={[
          <><b>Establish the trend.</b> Confirm the overall market trend is bullish.</>,
          <><b>Mark point A.</b> The starting base of the first bullish move.</>,
          <><b>Mark point B.</b> Follow the move from A to the first major peak (the first bullish impulse).</>,
          <><b>Mark point C.</b> Where the retracement from B is complete.</>,
          <><b>Mark point D.</b> The peak of the second bullish move from C. <i>Requirement:</i> D must be lower than B. <i>Preference:</i> D is ideally formed by two consecutive green candles.</>,
          <><b>Draw the support line.</b> A straight horizontal line joining A and C.</>,
          <><b>Establish point E.</b> Extend the support line beyond C to create the imaginary point E. A, C and E <b>must</b> lie on exactly the same horizontal line.</>,
          <><b>Draw the resistance line.</b> Join B to D. In TradingView, use the triangle drawing tool.</>
        ]} />
        <Gallery>
          <Shot src="t1-c1-example-1.png" caption="Triangle 1 drawn with the TradingView triangle tool: A–C flat, B–D falling, and the Condition 1 reversal zone below." />
          <Shot src="t1-c1-example-4.png" caption="Another Triangle 1: the support line runs from A through C to E, where price comes back to test it." />
        </Gallery>
      </Section>
      <Checklist />
      <StructureBuilder />
      <Quiz id="q-tri-2" questions={[
        { q: 'What must be true of D?', options: ['D is higher than B', 'D is lower than B', 'D equals A', 'D is below C'], answer: 1, why: 'A lower D than B is what makes the upper line descend.' },
        { q: 'Which points must sit on the same horizontal line?', options: ['A, B, C', 'A, C, E', 'B, D, E', 'C, D, E'], answer: 1, why: 'A, C and E form the flat support line.' },
        { q: 'What is the preferred way for D to form?', options: ['One long red candle', 'Two consecutive green candles', 'A gap', 'A doji'], answer: 1, why: 'The notes prefer D to be formed by two consecutive green candles.' },
        { q: 'What trend must the market be in for Triangle 1?', options: ['Bearish', 'Bullish', 'Sideways', 'Any'], answer: 1, why: 'Triangle 1 is a descending triangle within a bullish trend.' },
        { q: 'Which line is drawn from B to D?', options: ['The support line', 'The upper resistance trendline', 'The target line', 'The stop line'], answer: 1, why: 'B–D is the descending resistance line.' }
      ]} />
    </>
  )
}

export function M2C1() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.2" title="Condition 1: buy, fading the breakdown" level="Intermediate"
        intro={<>A bear trap: price breaks below the support line at E, runs into a measured zone below, and reverses up.</>}
        objectives={['Project the B–C supply down from D', 'Recognise the market behaviour that confirms Condition 1', 'Place the entry, stop and target']} />
      <Section title="Projection technique">
        <Steps items={[
          <>Measure the <b>supply zone</b> (red candles) from B to C, body to body. On 30 minutes and above, the wick may be considered.</>,
          <>Project that exact height <b>downward, starting from point D</b>.</>,
          <>The <b>lower boundary</b> of the projected supply is the <b>reversal zone</b>.</>
        ]} />
      </Section>
      <Section title="Market behaviour">
        <Steps items={['The triangle A, B, C, D, E is fully formed.', <>Price breaks <b>below point E</b>.</>, 'Price continues down into the projected reversal zone.', 'Price reverses up from the reversal zone.']} />
        <Block label="Special case" tone="red"><p>If price reverses straight from point E without dipping, it must come back and break <b>below point D</b> for the setup to remain valid.</p></Block>
      </Section>
      <Section title="Trade setup">
        <Setup rows={[['Entry', 'Within the reversal zone'], ['Stop loss', 'Just below the reversal zone'], ['Target and risk-to-reward', 'B–C supply height · 1 : 3']]} />
      </Section>
      <ConditionExplorer start={1} />
      <Section title="Condition 1 on real charts">
        <Gallery>
          <Shot src="t1-c1-trade-rr3.png" caption="A full Condition 1 trade: entry in the reversal zone, stop just below it, target at the B–C height. The closed trade shows a risk-to-reward of 3.05." wide />
          <Shot src="t1-c1-example-2.png" caption="Price breaks below E, drifts into the reversal zone and then rallies to the target." />
          <Shot src="t1-c1-example-5.png" caption="Price drifts down into the T1-C1 zone and turns; the target line marks the B–C height." />
          <Shot src="t1-c1-example-3x.png" caption="A strong breakdown: here the fall reached about three times the B–C supply before it turned. The first zone is not always the end of the move, which is why the stop sits just below it." />
          <Shot src="t1-c1-example-4.png" caption="Price breaks the zone, reverses, and reaches the target before falling further." />
        </Gallery>
      </Section>
      <Quiz id="q-tri-c1" questions={[
        { q: 'In Condition 1, which height is projected, and from which point?', options: ['The A–B demand, up from E', 'The B–C supply, down from D', 'The D–E supply, down from F', 'The C–D demand, up from B'], answer: 1, why: 'Measure the B–C supply body to body and project it downward starting from point D.' },
        { q: 'Where is the Condition 1 reversal zone?', options: ['At point E', 'At the top of the projected demand', 'At the lower boundary of the projected B–C supply', 'At point A'], answer: 2, why: 'The lower boundary of the supply projected down from D is the reversal zone.' },
        { q: 'Price reverses straight up from point E without dipping into the zone. What keeps the Condition 1 setup valid?', options: ['Nothing, buy immediately', 'Price must come back and break below point D', 'Price must break above point B', 'The setup becomes Condition 3'], answer: 1, why: 'The special case: after a reversal straight from E, price must return and break below D for the setup to remain valid.' },
        { q: 'Where do the stop and target go in a Condition 1 buy?', options: ['Stop above point D, target at E', 'Stop just below the reversal zone, target the B–C supply height above the entry', 'Stop at point A, target at point B', 'No stop is needed in the zone'], answer: 1, why: 'Entry inside the reversal zone, stop just below it, target the B–C height, about 1 : 3 risk-to-reward.' }
      ]} />
    </>
  )
}

export function M2C2() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.3" title="Condition 2: sell, continuation to demand" level="Intermediate"
        intro={<>Price respects the support line (or only briefly breaks it), rallies through the B–D trendline and runs into a larger measured zone above, where the sell is taken.</>}
        objectives={['Combine the A–B and C–D demand legs', 'Project them up from E or from the breakout point', 'Recognise when Condition 2 applies instead of Condition 1']} />
      <Section title="Projection technique">
        <Steps items={[
          <>Measure <b>demand zone A</b>: the green candles from A to B, body to body.</>,
          <>Measure <b>demand zone B</b>: the green candles from C to D, body to body.</>,
          <>Add both heights and project them <b>upward from point E</b>, or from the breakout point if price was below E.</>,
          <>The <b>top</b> of the projected demand is the <b>reversal zone</b>.</>
        ]} />
      </Section>
      <Section title="Market behaviour">
        <Steps items={['The triangle A, B, C, D, E is fully formed.', <>Price may or may not break below E, but it does <b>not</b> reach the Condition 1 reversal zone (the B–C supply projected from D).</>, <>Price rallies from E (or from where it was below E), <b>breaks the B–D trendline</b> and reaches the projected reversal zone.</>]} />
      </Section>
      <Section title="Trade setup">
        <Setup rows={[['Direction', 'SELL'], ['Entry', 'When price reaches the reversal zone and shows reversal signals'], ['Target', 'B–C supply height below the entry']]} />
      </Section>
      <ConditionExplorer start={2} />
      <Gallery><Shot src="t1-c2-example-1.png" caption="Condition 2 marked on a real chart: the T1-C2 zone is projected above the triangle, with the target below it." wide /></Gallery>
      <Quiz id="q-tri-c2" questions={[
        { q: 'Which heights are added for the Condition 2 projection?', options: ['B–C supply and D–E supply', 'A–B demand and C–D demand', 'A–B demand only', 'B–C supply only'], answer: 1, why: 'Condition 2 adds demand zone A (A to B) and demand zone B (C to D).' },
        { q: 'From where is the combined demand projected?', options: ['Down from point D', 'Up from point E, or from the breakout point if price was below E', 'Up from point A', 'Down from point F'], answer: 1, why: 'Project both heights upward from E, or from the breakout point if price had dipped below E.' },
        { q: 'What tells you Condition 2 applies rather than Condition 1?', options: ['Price reaches the Condition 1 reversal zone', 'Price does not reach the Condition 1 zone, rallies and breaks the B–D trendline', 'Price stays inside the triangle', 'Volume falls'], answer: 1, why: 'In Condition 2 price may or may not break E, but it does not reach the Condition 1 zone; it rallies through the B–D trendline into the projected zone.' },
        { q: 'What is the trade in Condition 2?', options: ['Buy at the top of the projected demand', 'Sell when price reaches the reversal zone and shows reversal signals', 'Buy the break of point E', 'Sell at point D'], answer: 1, why: 'Condition 2 is a sell at the top of the projected demand, with the B–C supply height as the target below the entry.' }
      ]} />
    </>
  )
}

export function M2C3() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.4" title="Condition 3: buy, deep retracement continuation" level="Advanced"
        intro={<>Price breaks above D but turns before the Condition 2 zone. The turning point, F, becomes the start of a combined supply projection, and the buy is taken at its far end.</>}
        objectives={['Identify point F, where price reverses between D and the Condition 2 zone', 'Combine the B–C and D–E supply legs', 'Project them down from F to find the reversal zone']} />
      <Section title="Projection technique">
        <Steps items={[
          <>Price breaks above point D but does not reach the Condition 2 reversal zone: it reverses in the middle. Mark that turning point <b>F</b>.</>,
          <>Measure <b>supply zone A</b>: the red candles from B to C, body to body.</>,
          <>Measure <b>supply zone B</b>: the red candles from D to E, body to body.</>,
          <>Add both heights and place them from the point where price is reversing (F).</>,
          <>The <b>lower boundary</b> of the combined supply is the new <b>reversal zone</b>.</>
        ]} />
      </Section>
      <Section title="Market behaviour">
        <Steps items={['The triangle A, B, C, D, E is fully formed.', <>Price crosses <b>level D</b>, with or without breaking E first.</>, 'Price fails to reach the Condition 2 zone and reverses early.']} />
      </Section>
      <Section title="Trade setup">
        <Setup rows={[['Direction', 'BUY'], ['Entry', 'When price reaches the combined reversal zone and confirms a reversal'], ['Target', 'B–C supply height above the entry']]} />
      </Section>
      <ConditionExplorer start={3} />
      <Quiz id="q-tri-c3" questions={[
        { q: 'What is point F in Condition 3?', options: ['The low of the triangle', 'Where price reverses after breaking above D but before reaching the Condition 2 zone', 'The breakout below E', 'The first touch of the B–D line'], answer: 1, why: 'Price breaks above D, fails to reach the Condition 2 zone and turns in the middle: that turning point is F.' },
        { q: 'Which heights make the Condition 3 projection?', options: ['A–B and C–D demand', 'B–C supply and D–E supply', 'B–C supply only', 'A–B demand and D–E supply'], answer: 1, why: 'Add supply zone A (B to C) and supply zone B (D to E).' },
        { q: 'Where is the Condition 3 reversal zone, and what is the trade?', options: ['Top of the projection from E; sell', 'Lower boundary of the combined supply projected down from F; buy on a confirmed reversal', 'Point D; sell', 'Point B; buy'], answer: 1, why: 'Place the combined supply from F; its lower boundary is the reversal zone, where the buy is taken after a confirmed reversal.' }
      ]} />
    </>
  )
}

export function M2Summary() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.5" title="Triangle 1: all three conditions compared" level="Intermediate"
        intro={<>The same triangle, three possible outcomes from point E. Only one happens in real time, so you plan for all three and wait to see which one the market chooses.</>}
        objectives={['Compare the three conditions side by side', 'Calculate every zone from your own chart', 'Identify the condition from what price did after E']} />
      <Section title="Trading summary">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[15px]">
            <thead className="text-gray-500"><tr><th className="py-2 pr-3">Condition</th><th className="py-2 pr-3">Projection basis</th><th className="py-2 pr-3">Entry direction</th><th className="py-2">Final target (all conditions)</th></tr></thead>
            <tbody>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold text-blue-700">Condition 1</td><td className="py-2 pr-3">Supply B–C projected down from D</td><td className="py-2 pr-3 font-semibold">BUY</td><td className="py-2">Supply zone from B to C</td></tr>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold text-orange-600">Condition 2</td><td className="py-2 pr-3">Demand A–B + C–D projected up from E</td><td className="py-2 pr-3 font-semibold">SELL</td><td className="py-2">Supply zone from B to C</td></tr>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold text-violet-700">Condition 3</td><td className="py-2 pr-3">Combined supply B–C + D–E projected down from F</td><td className="py-2 pr-3 font-semibold">BUY</td><td className="py-2">Supply zone from B to C</td></tr>
            </tbody>
          </table>
        </div>
        <Gallery><Shot src="t1-three-conditions.png" caption="All three outcomes from point E on one chart: blue = Condition 1, coral = Condition 2, purple = Condition 3. In every condition the target is the B–C supply distance." wide /></Gallery>
      </Section>
      <ConditionExplorer />
      <Calculator />
      <WhichCondition />
      <Quiz id="q-tri-3" questions={[
        { q: 'Price breaks below E and falls into the B–C supply projected from D, then turns up. Which condition?', options: ['Condition 1, buy', 'Condition 2, sell', 'Condition 3, buy', 'No trade'], answer: 0, why: 'That is the bear trap of Condition 1.' },
        { q: 'A = 41, B = 73, C = 41, D = 60. Where is the Condition 1 zone boundary?', options: ['28', '19', '41', '92'], answer: 0, why: 'D − (B − C) = 60 − 32 = 28.' },
        { q: 'Same triangle, E = 41. Where is the top of the Condition 2 zone?', options: ['73', '92', '60', '105'], answer: 1, why: 'E + (B − A) + (D − C) = 41 + 32 + 19 = 92.' },
        { q: 'Price crossed D and turned at F = 70. Where is the Condition 3 zone?', options: ['38', '19', '28', '51'], answer: 1, why: 'F − [(B − C) + (D − E)] = 70 − (32 + 19) = 19.' },
        { q: 'Which condition is a SELL?', options: ['Condition 1', 'Condition 2', 'Condition 3', 'All of them'], answer: 1, why: 'Condition 2 sells at the top of the projected demand.' },
        { q: 'Price reverses straight from E without dipping. What keeps Condition 1 valid?', options: ['Nothing: the setup is over', 'Price must come back and break below D', 'Price must break above B', 'A second touch of A'], answer: 1, why: 'The special case: price must return and break below D.' },
        { q: 'What decides between Condition 2 and Condition 3 after price breaks above D?', options: ['Volume', 'Whether price reaches the Condition 2 zone or reverses earlier at F', 'The time of day', 'Whether D had two green candles'], answer: 1, why: 'Reaching the zone is Condition 2; turning early at F sets up Condition 3.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Module 3
export function M3T2() {
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.1" title="Triangle 2: the mirror structure" level="Intermediate"
        intro={<>Triangle 2 uses the same five-point idea on the mirror-image shape. In the assignment charts its points are labelled D, C, B, A from left to right.</>}
        objectives={['Recognise the Triangle 2 shape and its labels', 'Read Condition 1 (T2-C1) on the assignment charts', 'Tell Triangle 1 and Triangle 2 apart']} />
      <Section title="What the assignment charts show">
        <Block label="Shape" tone="blue">
          <p>Reading left to right: <b>D</b> is a peak, <b>C</b> the low after it, <b>B</b> a higher peak, and <b>A</b> the return to the same flat level as C. The upper trendline joins D and B and rises; the flat line joins C and A and is extended to the left. Compared with Triangle 1 the order is reversed in time, so the upper line slopes up instead of down.</p>
        </Block>
        <Block label="Condition 1 (T2-C1)" tone="green">
          <p>In every T2-C1 example the <b>supply leg from D to C</b> is measured and projected downward to a reversal zone below the flat line. Price breaks below the line, reaches the zone, and the target is marked above it: a <b>buy</b>, like Triangle 1 Condition 1.</p>
        </Block>
        <Callout title="Instructor-led">The written rules for Triangle 2 (the exact projection point for Condition 1, and Conditions 2 and 3) are covered in class. Use these charts with your instructor's notes, and write the rules in your own words in the assignment below.</Callout>
      </Section>
      <Section title="Triangle 2, Condition 1 on real charts">
        <Gallery>
          <Shot src="t2-c1-example-2.png" caption="T2-C1: D, C, B, A from left to right. Price breaks below the C–A line into the T2-C1 zone and rallies to the target." wide />
          <Shot src="t2-c1-example-1.png" caption="T2-C1 on a longer chart: the D–C supply is measured and projected down to the zone, where price turns." />
          <Shot src="t2-c1-example-3.png" caption="T2-C1: the reversal zone sits below the flat line; the target is marked on the rally." />
        </Gallery>
      </Section>
      <Section title="Triangle 1 or Triangle 2?">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[15px]">
            <thead className="text-gray-500"><tr><th className="py-2 pr-3"></th><th className="py-2 pr-3">Triangle 1</th><th className="py-2">Triangle 2</th></tr></thead>
            <tbody>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold">Order left to right</td><td className="py-2 pr-3">A, B, C, D (E imaginary, right)</td><td className="py-2">D, C, B, A</td></tr>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold">Upper line</td><td className="py-2 pr-3">B to D, falling</td><td className="py-2">D to B, rising</td></tr>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold">Flat line</td><td className="py-2 pr-3">A–C, extended right to E</td><td className="py-2">C–A, extended left</td></tr>
              <tr className="border-t border-gray-200"><td className="py-2 pr-3 font-semibold">Condition 1</td><td className="py-2 pr-3">B–C supply from D, buy</td><td className="py-2">D–C supply projected down, buy</td></tr>
            </tbody>
          </table>
        </div>
      </Section>
      <Quiz id="q-tri-4" questions={[
        { q: 'In the Triangle 2 charts, how are the points ordered from left to right?', options: ['A, B, C, D', 'D, C, B, A', 'A, C, B, D', 'B, D, A, C'], answer: 1, why: 'Triangle 2 is labelled D, C, B, A from left to right.' },
        { q: 'Which way does the Triangle 2 upper line slope?', options: ['Down', 'Up', 'Flat', 'It has none'], answer: 1, why: 'It joins the lower peak D to the higher peak B, so it rises.' },
        { q: 'Which leg is measured for T2-C1?', options: ['A–B demand', 'D–C supply', 'C–B demand', 'B–A supply'], answer: 1, why: 'The assignment charts mark the D–C supply for T2-C1.' },
        { q: 'Which way does T2-C1 trade?', options: ['Buy from the zone below the flat line', 'Sell at the upper line', 'No trade', 'Sell below A'], answer: 0, why: 'Like Triangle 1 Condition 1, it buys the reversal below the line.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Module 4
export function M4Assignments() {
  return (
    <>
      <LessonHeader n="Module 4 · Lesson 4.1" title="Assignments: Triangle 1 and Triangle 2" level="Intermediate"
        intro={<>Work through each chart: name the triangle, check the structure, decide the condition and mark the zone. Your answers are saved in this browser.</>}
        objectives={['Apply the checklist to real charts', 'Choose and justify the condition', 'Mark the reversal zone, stop and target']} />
      <Section title="Assignment 1: the T1-C1 overview">
        <Gallery><Shot src="t1-c1-example-2.png" caption="Find A, B, C, D and E, measure the B–C supply and check that the reversal zone sits at D minus that height." wide /></Gallery>
        <Answer id="a1" prompt="Your answer: points, B–C height and the zone price" />
      </Section>
      <Section title="Assignment 2: is the trade 1 : 3?">
        <Gallery><Shot src="t1-c1-trade-rr3.png" caption="Check the entry, stop and target on this closed trade." wide /></Gallery>
        <Answer id="a2" prompt="Where is the stop relative to the zone, and is the target the B–C height?" />
      </Section>
      <Section title="Assignment 3: what condition applies here?">
        <Gallery><Shot src="t2-assignment-which-condition.png" caption="From the assignment sheet: what condition applies here?" wide /></Gallery>
        <Answer id="a3" prompt="Which triangle is this, which condition applies, and why?" />
      </Section>
      <Section title="Assignment 4: live example, gold, 29 July 2026">
        <Gallery><Shot src="t1-live-gold-2026-07-29.png" caption="Two Triangle 1 structures on a 5-minute gold chart on 29 July 2026, each with its reversal zone and trade box." wide /></Gallery>
        <Answer id="a4" prompt="For each triangle: which condition played out, where was the entry, and did it reach its target?" />
      </Section>
      <Section title="Assignment 5: Triangle 2 rules in your own words">
        <Answer id="a5" prompt="Write the construction steps and Condition 1 rule for Triangle 2, as taught in class" />
      </Section>
    </>
  )
}

export function M4Final() {
  return (
    <>
      <LessonHeader n="Module 4 · Lesson 4.2" title="Final assessment" level="Advanced"
        intro={<>Pass the practice cases and the final quiz at 80% or more, and complete the assignments, before you use triangle theory on a demo account.</>}
        objectives={['Identify the condition on new charts', 'Calculate any zone without help', 'Explain the rules behind each trade']} />
      <WhichCondition />
      <Quiz id="q-tri-final" title="Final quiz" questions={[
        { q: 'What is the first step in building Triangle 1?', options: ['Mark D', 'Confirm the overall trend is bullish', 'Draw the B–D line', 'Find the reversal zone'], answer: 1, why: 'Structure starts with a bullish trend.' },
        { q: 'A = 100, B = 120, C = 100, D = 112. Condition 1 zone boundary?', options: ['92', '80', '100', '88'], answer: 0, why: '112 − (120 − 100) = 92.' },
        { q: 'Same triangle, E = 100. Condition 2 zone top?', options: ['132', '120', '140', '112'], answer: 0, why: '100 + 20 + 12 = 132.' },
        { q: 'Same triangle, price turns at F = 118. Condition 3 zone boundary?', options: ['86', '98', '78', '92'], answer: 0, why: 'D − E = 12; 118 − (20 + 12) = 86.' },
        { q: 'What is the Condition 2 target if the entry is 132?', options: ['112', '100', '120', '152'], answer: 0, why: 'Sell target = entry − B–C height = 132 − 20 = 112.' },
        { q: 'When may wicks be used instead of bodies?', options: ['Always', 'Never', 'On higher timeframes, 30 minutes and above, when the rules allow', 'Only on Condition 3'], answer: 2, why: 'Body to body is the default; wicks may be considered on 30-minute and higher charts.' },
        { q: 'The checklist fails because D is above B. What do you do?', options: ['Trade Condition 1 anyway', 'It is not a valid Triangle 1: no trade on this structure', 'Swap B and D', 'Use Condition 3'], answer: 1, why: 'D lower than B is a requirement.' },
        { q: 'Where does the Condition 1 stop go?', options: ['Above D', 'Just below the reversal zone', 'At E', 'At B'], answer: 1, why: 'The notes place it just below the reversal zone.' }
      ]} />
    </>
  )
}
