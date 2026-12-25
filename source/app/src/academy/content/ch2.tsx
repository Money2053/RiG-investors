import MiniChart, { UP, DOWN, BLUE } from '../components/MiniChart'
import { Concept, LessonHeader, Quiz, Callout, Block, useProgress } from '../components/Learn'
import { SwingSpotter, StructureExercise, PracticeCases, EX } from '../components/Exercises'
import StrategyLab from '../components/StrategyLab'
import RuleBuilder, { ruleFields } from '../components/RuleBuilder'
import { StrategyCard, C3Sessions } from './ch345'
import { Fig } from './kit'
import { structureAnn } from '../lib/annotate'
import { legs, randomMarket } from '../lib/scenarios'

const ann = (d: ReturnType<typeof EX.up>, len = 3, o = {}) => structureAnn(d, len, o).ann

function setupChart() {
  const d = legs(100, [[5, 110], [4, 104], [5, 117], [4, 110.6], [1, 112.4], [5, 123]], 201, 0.25)
  const e = 20, hl = Math.min(...d.slice(16, 20).map(c => c.low)), entry = d[e].open, stop = hl - 0.5, target = entry + 2 * (entry - stop)
  return { d, a: { ...ann(d, 3, { breaks: false }), zones: [{ from: 14, to: 19, top: hl + 1.8, bottom: hl, color: BLUE, text: 'Pullback zone' }], segments: [{ from: e, to: d.length - 1, price: entry, text: 'Entry', color: BLUE, dashed: false }, { from: e, to: d.length - 1, price: stop, text: 'Stop below HL', color: DOWN, dashed: false, below: true }, { from: e, to: d.length - 1, price: target, text: 'Target 2R', color: UP, dashed: false }] } }
}

// ---------------------------------------------------------------- Part 1
export function Part1() {
  const s = setupChart()
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.1" title="From market observations to objective rules" level="Advanced"
        intro={<>Modules 1 and 2 taught you to read direction and context. A strategy turns that reading into rules precise enough to test. This is an educational platform: the goal is to build and test your own hypotheses, not to follow signals.</>}
        objectives={['Turn a discretionary observation into a rule anyone can check', 'Document market condition, entry, stop, target and invalidation', 'Explain the reasoning behind every condition', 'Understand why an example strategy is a hypothesis, not a promise']} />

      <Concept id="c2-objective" level="Advanced" title="Objective rules"
        definition={<p>A rule is <b>objective</b> when two people applying it to the same chart would mark the same trades. "Price looks strong" is not a rule; "the last two confirmed 3-bar swings are a higher high and a higher low" is.</p>}
        why={<p>Only objective rules can be backtested, and only tested rules can be trusted. Vague rules let hindsight sneak into every decision.</p>}
        scenario={<p>A trader says she buys "good pullbacks in uptrends". Written as rules, it becomes: daily structure bullish; pullback reaches within 1 ATR of the last higher low; a daily close above the previous day's high; entry next open.</p>}
        exercise={<p>Rewrite these as objective rules: "a strong uptrend", "a decent pullback", "a nice bullish candle". Use only things you can measure on the chart.</p>}
        mistakes={['Using words like strong, decent or clear without defining them.', 'Adding exceptions after seeing the chart.', 'Defining entry precisely but leaving the exit vague.']} />

      <Concept id="c2-framework" level="Advanced" title="The trend-following framework"
        definition={<><p>A complete set of rules covers five things:</p><ol className="ml-5 list-decimal"><li><b>Market condition</b>: an established bullish structure with higher highs and higher lows.</li><li><b>Setup</b>: a pullback towards a previous support area (here, the last higher low).</li><li><b>Entry</b>: after a predefined bullish price-action confirmation, for example a close above the previous candle's high.</li><li><b>Stop loss</b>: below the relevant swing low.</li><li><b>Take profit</b>: a fixed reward-to-risk ratio, such as 2R. <b>Invalidation</b>: a close below the higher low before entry cancels the setup.</li></ol></>}
        why={<p>Each condition has a job: the market condition puts the trend behind you, the setup improves the price, the confirmation shows buyers returning, the stop marks where the idea is wrong, and the target defines the payoff.</p>}
        chart={<MiniChart candles={s.d} ann={s.a} height={300} title="The framework on a chart: uptrend, pullback to the HL zone, confirmation, stop below the HL, 2R target." />}
        scenario={<p>On a stock in a daily uptrend, the last higher low is 110.6. Price dips to 111.2, then a daily candle closes above the previous high at 112.4. Entry is the next open; the stop goes just below the higher low; the target is 2R above entry.</p>}
        exercise={<p>Fill in the rule builder below, starting from the example and changing at least two conditions to match your own view. Write the reasoning for each change.</p>}
        mistakes={['Presenting a framework as a guaranteed profitable strategy.', 'Skipping the invalidation rule.', 'Choosing the target after seeing where price went.']} />

      <RuleBuilder />

      <Callout title="Important">This example is a framework for developing and testing hypotheses. It is not presented as a profitable strategy. Only testing, on enough data and with realistic costs, can tell you whether a version of it has an edge.</Callout>
      <Quiz id="q-c3-1" questions={[
        { q: 'When is a trading rule objective?', options: ['When it feels right to an experienced trader', 'When two people applying it to the same chart would mark the same trades', 'When it uses an indicator', 'When it has been profitable before'], answer: 1, why: 'Objective means anyone applying the rule gets the same result, which is what makes it testable.' },
        { q: 'Which of these is an objective rule?', options: ['Price looks strong', 'A decent pullback', 'The last two confirmed 3-bar swings are a higher high and a higher low', 'A nice bullish candle'], answer: 2, why: 'It uses only things you can measure on the chart.' },
        { q: 'Which five parts does a complete set of rules cover?', options: ['Market condition, setup, entry, stop (invalidation) and target', 'Indicator, colour, timeframe, broker and news', 'Entry and target only', 'Win rate, profit, drawdown, fees and tax'], answer: 0, why: 'Each part has a job: the trend behind you, a better price, confirmation, where the idea is wrong, and the payoff.' },
        { q: 'How should you treat the example trend-following framework?', options: ['As a proven profitable strategy', 'As a hypothesis to test on enough data with realistic costs', 'As a signal service', 'As a rule you must not change'], answer: 1, why: 'Only testing can show whether a version of it has an edge.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Part 2
export function Part2() {
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.2" title="Backtesting fundamentals" level="Advanced"
        intro={<>Backtesting asks one question: if I had followed these exact rules in the past, with realistic costs, what would have happened?</>}
        objectives={['Explain backtesting and forward testing', 'Define entry, exit, stop and target rules for a test', 'Calculate win rate, profit factor, expectancy and drawdown', 'Account for costs and slippage', 'Know how many trades you need']} />

      <Concept id="c2-bt" level="Advanced" title="Backtesting and forward testing"
        definition={<p><b>Backtesting</b> applies fixed rules to historical data and records every trade. <b>Forward testing</b> (paper trading) applies the same rules to new data as it arrives, without changing them. A backtest suggests; a forward test checks the suggestion on data you couldn't have seen.</p>}
        why={<p>A backtest is fast but easy to fool with hindsight. A forward test is slow but honest. You need both before risking real money.</p>}
        scenario={<p>A trader backtests a rule on 2018–2022 data and finds a small edge. He then runs it on a demo account for three months without changing anything. If the forward results are within the backtest's range, he goes live with small size.</p>}
        exercise={<p>In the workspace (Lesson 3.4), run the same rules on "First half" and then "Second half". Treat the second half as your forward test.</p>}
        mistakes={['Tweaking rules during the forward test.', 'Using data in the backtest that wasn\'t available at the time (look-ahead bias).', 'Skipping forward testing because the backtest looked good.']} />

      <Concept id="c2-rules" level="Advanced" title="Entry, exit, stop and target rules"
        definition={<p>A testable strategy defines exactly: when a signal occurs (on a bar's close), how the order fills (for example, at the next bar's open), where the stop and target are, what happens if both are touched in one bar, and when a trade ends for other reasons (time limit, opposite signal).</p>}
        why={<p>Small details change results a lot. Entering on the signal bar's close versus the next open, or assuming the target was hit first in an ambiguous bar, can turn a losing system into a winning one on paper.</p>}
        scenario={<p>A daily bar hits both the stop and the target. Without intraday data you don't know which came first. A conservative test assumes the stop, which is what the workspace in Lesson 3.4 does.</p>}
        exercise={<p>Write down your fill assumptions (signal time, fill price, stop-versus-target order) and add them to your rules in Lesson 3.1.</p>}
        mistakes={['Filling at the signal bar\'s close when the signal is only known after the close.', 'Assuming the best case in ambiguous bars.', 'Not defining a time exit, so losing trades are held for ever.']} />

      <Callout title="Risk per trade">Every test needs a fixed risk per trade, measured in R (the amount lost if the stop is hit). Position sizing, losing streaks and loss limits are covered in Module 4, Lesson 4.1.</Callout>

      <Concept id="c2-metrics" level="Advanced" title="Win rate, profit factor, expectancy and drawdown"
        definition={<ul className="ml-5 list-disc space-y-1"><li><b>Win rate</b> = winning trades ÷ all trades.</li><li><b>Profit factor</b> = gross profit ÷ gross loss. Above 1 means profitable before you think about anything else.</li><li><b>Expectancy</b> = average result per trade, in R: win rate × average win − loss rate × average loss.</li><li><b>Maximum drawdown</b> = the largest fall from an equity peak to a later low, in %.</li></ul>}
        chart={<Fig k="be" />}
        why={<p>No single number is enough. A 70% win rate can lose money if losses are large; a 35% win rate can make money if wins are large. Drawdown tells you whether you could live with the strategy.</p>}
        scenario={<p>Strategy A: 70% wins, average win +0.5R, average loss −1.5R: expectancy 0.70 × 0.5 − 0.30 × 1.5 = −0.10R. Strategy B: 35% wins, +3R, −1R: 0.35 × 3 − 0.65 × 1 = +0.40R. B is better despite losing more often.</p>}
        exercise={<p>Compute expectancy for 45% wins, +1.8R average win, −1R average loss. (Answer: 0.45 × 1.8 − 0.55 × 1 = +0.26R.)</p>}
        mistakes={['Judging a strategy by win rate alone.', 'Ignoring drawdown until it happens live.', 'Calculating profit factor before costs.']} />

      <Concept id="c2-sample" level="Advanced" title="Number of trades, costs and slippage"
        definition={<p><b>Sample size</b>: a result from 20 trades can easily be luck; aim for 100 or more across different periods and instruments. <b>Costs</b>: commission and spread are paid on every entry and exit. <b>Slippage</b>: the difference between the expected price and the actual fill, which is worse in fast markets and thin stocks.</p>}
        why={<p>Many backtested edges disappear once realistic costs are included, especially for strategies that trade often with small targets.</p>}
        scenario={<p>A strategy averages +0.15R per trade before costs. Costs and slippage of 0.1% per side on a stop 2% away cost about 0.1R per trade, leaving only +0.05R.</p>}
        exercise={<p>In Lesson 3.4, run a test with costs at 0 and again at 0.1% per side. How much did expectancy fall?</p>}
        mistakes={['Testing with zero costs.', 'Drawing conclusions from one stock and a few trades.', 'Assuming fills at exact stop prices when markets gap.']} />

      <Concept id="c2-bias" level="Advanced" title="Look-ahead, overfitting and survivorship bias"
        definition={<ul className="ml-5 list-disc space-y-1"><li><b>Look-ahead bias</b>: using information that wasn't available yet, such as a swing point before it was confirmed.</li><li><b>Overfitting</b>: tuning rules until they match past noise. It shows up as great in-sample and poor out-of-sample results.</li><li><b>Survivorship bias</b>: testing only on today's winners. The real stocks in this course are today's popular stocks, so they are not a random sample.</li></ul>}
        why={<p>These three biases are the main reasons backtests look better than live trading.</p>}
        scenario={<p>A trader tries 200 parameter combinations on one stock and picks the best. Out of sample it loses money: the "edge" was the best fit to random noise.</p>}
        exercise={<p>Find the best settings for one stock on the first half, then run them unchanged on the second half. Then run them on all real stocks. Write down what changed.</p>}
        mistakes={['Picking the best result from many tries and calling it the strategy.', 'Testing only on stocks that went up.', 'Using swing points before their confirmation bars have closed.']} />

      <Quiz id="q-c2-bt" questions={[
        { q: 'What is the main difference between backtesting and forward testing?', options: ['Backtesting uses real money', 'Forward testing applies fixed rules to new data that couldn\'t have influenced the rules', 'There is none', 'Forward testing uses indicators'], answer: 1, why: 'A forward test checks rules on unseen data.' },
        { q: 'Account 100,000, risk 1%, entry 50, stop 48. Position size?', options: ['200 shares', '500 shares', '1,000 shares', '2,000 shares'], answer: 1, why: 'Risk 1,000 ÷ distance 2 = 500 shares.' },
        { q: 'Win rate 40%, average win +2.5R, average loss −1R. Expectancy?', options: ['−0.10R', '+0.40R', '+1.00R', '+2.50R'], answer: 1, why: '0.40 × 2.5 − 0.60 × 1 = 1.0 − 0.6 = +0.40R.' },
        { q: 'Profit factor is…', options: ['Win rate × reward', 'Gross profit ÷ gross loss', 'Net profit ÷ trades', 'Maximum drawdown ÷ return'], answer: 1, why: 'Profit factor compares the total of wins with the total of losses.' },
        { q: 'A daily bar touches both your stop and your target. A conservative backtest assumes…', options: ['The target was hit', 'The stop was hit', 'Neither', 'A random outcome'], answer: 1, why: 'Without intraday data, assume the worse case.' },
        { q: 'Which is look-ahead bias?', options: ['Using a swing low before the bars that confirm it have closed', 'Using daily data', 'Including costs', 'Testing on many stocks'], answer: 0, why: 'The swing was not known yet at the time of the signal.' },
        { q: 'A strategy was tuned to great results on 2018–2022 but loses on 2023–2026. The likely cause is…', options: ['Bad luck only', 'Overfitting', 'Too many trades', 'Costs were too low'], answer: 1, why: 'Strong in-sample and weak out-of-sample results are the classic sign of overfitting.' },
        { q: 'Roughly how much of an account do 10 straight losses at 1% risk per trade cost?', options: ['1%', 'About 9.6%', '10% exactly', '50%'], answer: 1, why: '1 − 0.99^10 ≈ 9.6%, because each loss is 1% of a smaller balance.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Part 3
export function Part3() {
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.4" title="Strategy testing workspace" level="Advanced"
        intro={<>Turn the framework into rules, run them on real daily history, and review every trade. Use it alongside Lesson 3.3's robustness checks. Real stocks have about 14 months of daily data, so test across many stocks to get enough trades.</>}
        objectives={['Define rules and run a historical simulation', 'Review individual trades on the chart', 'Read the statistics and equity curve', 'Compare in-sample and out-of-sample results']} />
      <StrategyLab />
      <Block label="How to use the results">
        <p>Start with the default rules (the trend-following framework from Lesson 3.1). Run them on one stock, then on all real stocks. Change one rule at a time and record what happened. Then run your final rules on the first half and the second half separately. If the second half is much worse, assume the rules are overfitted.</p>
      </Block>
    </>
  )
}

// ---------------------------------------------------------------- Part 4
export function Part4() {
  const prog = useProgress()
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.5" title="Strategy evaluation and strategy cards" level="Advanced"
        intro={<>A backtest is evidence, not proof. Evaluating it critically matters more than the headline number.</>}
        objectives={['Judge whether a result is meaningful', 'Use out-of-sample and cross-instrument tests', 'Read drawdown and losing streaks', 'Decide whether to forward test, change or drop a strategy']} />

      <Concept id="c2-eval" level="Advanced" title="Questions to ask of every result"
        definition={<ol className="ml-5 list-decimal space-y-1"><li>Are there at least 100 trades, across several instruments and periods?</li><li>Is expectancy still positive after costs and slippage?</li><li>Does the second half of the data look like the first half?</li><li>Does it work on most stocks, or only a few?</li><li>Could you live with the maximum drawdown and the longest losing streak?</li><li>Does every rule have a reason, or was it added because it improved the numbers?</li></ol>}
        why={<p>Each question targets a common way backtests mislead: small samples, missing costs, overfitting, cherry-picked instruments and unbearable drawdowns.</p>}
        scenario={<p>Suppose a test shows +45% on one stock from 9 trades, but across all real stocks the same rules give 240 trades at +0.05R each, positive on just over half the stocks. The honest conclusion: no clear edge yet, keep testing.</p>}
        exercise={<p>Answer the six questions for your best test in Lesson 3.4 and save the answers in your rules' reasoning field.</p>}
        mistakes={['Sharing the best single-stock result as "the" result.', 'Ignoring a deep drawdown because the final number is positive.', 'Stopping after the first good-looking test.']} />

      <Concept id="c2-decide" level="Advanced" title="Forward test, change, or drop"
        definition={<p>If the evidence holds up (enough trades, positive after costs, similar out-of-sample, works broadly), <b>forward test</b> it unchanged. If one rule clearly does harm and you can explain why, <b>change</b> it and retest on fresh data. If results depend on a few trades or one stock, <b>drop</b> it.</p>}
        why={<p>Deciding in advance what result would make you drop a strategy protects you from endless tweaking.</p>}
        scenario={<p>After testing, a trader writes: "Forward test for 3 months at 0.25% risk; stop if the drawdown exceeds 1.5 times the backtest's maximum drawdown."</p>}
        exercise={<p>Write your decision and its trigger in one sentence.</p>}
        mistakes={['Changing several rules at once.', 'Retesting on the same data you used to choose the change.', 'Going live at full risk straight after a backtest.']} />

      <StrategyCard />

      {prog.tests.length > 0 && (
        <Block label="Your recent tests (saved in this browser)">
          <ul className="ml-4 list-disc text-[15px]">{prog.tests.slice().reverse().slice(0, 10).map((t, i) => <li key={i}><span className="text-gray-500">{t.at}</span> · {t.summary}</li>)}</ul>
        </Block>
      )}

      <Quiz id="q-c3-5" questions={[
        { q: 'A test shows +45% on one stock from 9 trades, but 240 trades across all stocks give +0.05R each. The honest conclusion?', options: ['A strong edge: trade it', 'No clear edge yet: keep testing', 'Trade only that one stock', 'The rules are wrong'], answer: 1, why: 'Nine trades on one stock prove nothing; the broad result is close to zero after costs.' },
        { q: 'Which question protects you from overfitting?', options: ['Is the equity curve smooth?', 'Does the second half of the data look like the first half?', 'Is the win rate above 50%?', 'Did it make money last month?'], answer: 1, why: 'A strategy tuned to one period often fails on the next; out-of-sample checks catch that.' },
        { q: 'When should you change a rule and retest?', options: ['Whenever a trade loses', 'When one rule clearly does harm and you can explain why, then retest on fresh data', 'After every backtest', 'Never'], answer: 1, why: 'Change one explained rule at a time and test it on data you did not use to choose the change.' },
        { q: 'What should you decide before forward testing?', options: ['Which result would make you drop the strategy', 'How much to raise risk after a win', 'Which broker to use', 'Nothing: decide later'], answer: 0, why: 'A written drop trigger, such as a drawdown limit, stops endless tweaking.' }
      ]} />
      <C3Sessions />
    </>
  )
}

// ---------------------------------------------------------------- Part 5: assessment
export function Assessment() {
  const prog = useProgress()
  let rulesFilled = 0
  try { const r = JSON.parse(prog.notes.rules || '{}'); rulesFilled = Object.values(r).filter((x: any) => String(x).trim().length > 5).length } catch { /* none */ }
  const bigTest = prog.tests.some(t => { const m = t.summary.match(/: (\d+) trades/); return m ? +m[1] >= 30 : false })
  const items = [
    { label: 'Last quiz of each module passed (80% or more): Lessons 1.8, 2.6, 3.3, 4.3 and 5.2', ok: ['q-l8', 'q-c2-6', 'q-c3-3', 'q-c4-3', 'q-c5-2'].every(k => (prog.quiz[k] ?? 0) >= 80) },
    { label: 'Final knowledge quiz (80% or more)', ok: (prog.quiz['q-final'] ?? 0) >= 80 },
    { label: 'Chart interpretation exercise (2 of 3 or better)', ok: (prog.quiz['ex-final-structure'] ?? 0) >= 66 },
    { label: 'Swing identification (70% or more)', ok: (prog.quiz['ex-final-swings'] ?? 0) >= 70 },
    { label: `Strategy-building assignment: all ${ruleFields} rule fields documented`, ok: rulesFilled >= ruleFields },
    { label: 'Backtesting assignment: a test with at least 30 trades', ok: bigTest }
  ]
  return (
    <>
      <LessonHeader n="Module 5 · Lesson 5.3" title="Final assessment" level="Advanced"
        intro={<>Show that you can read price action independently and build and test a basic rule-based strategy.</>}
        objectives={['Pass the knowledge quiz', 'Interpret charts and identify structure without help', 'Document a complete rule-based strategy', 'Run and evaluate a backtest']} />

      <div className="mb-8 rounded-3xl bg-gray-50 p-5">
        <div className="mb-2 text-[13px] font-bold uppercase tracking-wide text-gray-500">Your progress</div>
        <ul className="grid gap-2">{items.map(i => <li key={i.label} className="flex items-center gap-3 text-[16px]"><span className={`grid h-7 w-7 place-items-center rounded-full text-[14px] font-bold ${i.ok ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'}`}>{i.ok ? '✓' : ''}</span>{i.label}</li>)}</ul>
        <p className="mt-3 text-[15px] text-gray-600">{items.every(i => i.ok) ? 'Course complete. You can analyse price action independently and build and test a rule-based strategy.' : `${items.filter(i => i.ok).length} of ${items.length} complete.`}</p>
      </div>

      <Quiz id="q-final" title="Final knowledge quiz (all modules)" questions={[
        { q: 'Which pair defines a downtrend?', options: ['HH and HL', 'LH and LL', 'HH and LL', 'Equal highs and lows'], answer: 1, why: 'Lower highs and lower lows.' },
        { q: 'In an uptrend, the first close below the last higher low is…', options: ['BOS', 'CHoCH', 'A sweep', 'A retest'], answer: 1, why: 'The first break against the trend is a Change of Character.' },
        { q: 'What completes a confirmed bearish reversal?', options: ['CHoCH alone', 'CHoCH, a lower high, then a close below the new low', 'A long upper wick', 'A gap down'], answer: 1, why: 'The new structure (LH then LL) must form.' },
        { q: 'A bullish engulfing candle in the middle of a daily downtrend, far from support, is…', options: ['A strong buy signal', 'Weak evidence, because the location doesn\'t support it', 'A BOS', 'A sweep'], answer: 1, why: 'Location in the structure gives a candle its meaning.' },
        { q: 'Resistance that is broken and then holds on a retest has…', options: ['Failed', 'Become support (role reversal)', 'Become a range', 'No meaning'], answer: 1, why: 'Old resistance acting as support is role reversal.' },
        { q: 'Weekly up, daily making LH and LL. The bias is…', options: ['Bullish', 'Bearish', 'Neutral until the daily structure resolves'], answer: 2, why: 'The two most important timeframes conflict.' },
        { q: 'Expectancy for 30% wins, +3R average win, −1R average loss?', options: ['−0.10R', '+0.20R', '+0.90R', '+0.30R'], answer: 1, why: '0.3 × 3 − 0.7 × 1 = 0.9 − 0.7 = +0.20R.' },
        { q: 'Which result is most convincing?', options: ['+80% from 8 trades on one stock', '+0.2R per trade over 300 trades on 50 stocks, similar in both halves of the data', '90% win rate on 10 trades', 'The best of 200 parameter settings'], answer: 1, why: 'Large sample, broad and stable across periods.' },
        { q: 'Why is the 69-stock list in this course subject to survivorship bias?', options: ['It has too many stocks', 'The stocks were chosen today, partly because they did well', 'It uses daily data', 'It includes India'], answer: 1, why: 'A list picked today leaves out companies that fell away.' },
        { q: 'What should you write before acting on any bias?', options: ['A price target only', 'The price that would invalidate it', 'Your feelings', 'Nothing'], answer: 1, why: 'Invalidation turns an opinion into a testable plan.' },
        { q: 'Previous close 50; today high 52, low 47. What is the true range?', options: ['2', '3', '5', '4'], answer: 2, why: 'The largest of 52 − 47 = 5, 52 − 50 = 2 and 50 − 47 = 3.' },
        { q: 'Account 80,000, risk 1%, entry 40, stop 38. Position size?', options: ['200 shares', '400 shares', '800 shares', '2,000 shares'], answer: 1, why: '800 ÷ 2 = 400 shares.' },
        { q: 'You won a trade that broke your rules. In the journal it is…', options: ['A good trade', 'A rule-broken trade, counted in the cost of mistakes', 'Not recorded', 'A reason to raise risk'], answer: 1, why: 'Judge the process, not the outcome.' }
      ]} />

      <StructureExercise id="ex-final-structure" items={[{ name: 'Assessment chart 1', candles: () => randomMarket(911, 100, 'up', 0.014) }, { name: 'Assessment chart 2', candles: () => randomMarket(912, 100, 'down', 0.014) }, { name: 'Assessment chart 3', candles: EX.bosChoch }]} />
      <SwingSpotter id="ex-final-swings" />
      <PracticeCases id="final-cases" />

      <Block label="Strategy-building and backtesting assignments">
        <ol className="ml-5 list-decimal space-y-1">
          <li>Complete every field in the rule builder (Lesson 3.1), including the reasoning.</li>
          <li>Run your rules in the workspace (Lesson 3.4) on at least one test with 30 or more trades, then on all real stocks and on both halves of the data.</li>
          <li>Answer the six evaluation questions (Lesson 3.5) and decide: forward test, change, or drop.</li>
        </ol>
      </Block>
    </>
  )
}

export { UP, DOWN }
