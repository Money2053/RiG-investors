import JournalLink from '../components/JournalLink'
import { useState } from 'react'
import { Concept, LessonHeader, Quiz, Block, Callout } from '../components/Learn'
import { Panel } from '../components/Exercises'
import { Fig, Origins, Sessions, Next, Basics } from './kit'

// ======================================================= Module 3, Lesson 3.3
export function C3Robust() {
  return (
    <>
      <LessonHeader n="Module 3 · Lesson 3.3" title="Robustness: walk-forward, parameter sensitivity and Monte Carlo" level="Advanced"
        intro={<>A good backtest is not enough. A robust strategy keeps working on unseen data, with nearby settings and with its trades in a different order.</>}
        objectives={['Split data into in-sample and out-of-sample periods', 'Run a walk-forward test', 'Check parameter sensitivity with a heatmap', 'Use Monte Carlo to estimate realistic drawdowns']} />

      <Origins title="Scientists, card counters and the Turtles" why="Why it matters: an overfit backtest is the easiest way to fool yourself. Out-of-sample tests, Monte Carlo and kill switches are how you avoid it."
        quotes={[{ q: 'The first principle is that you must not fool yourself — and you are the easiest person to fool.', who: 'Richard Feynman, Caltech commencement address (1974)' }, { q: 'The elements of good trading are: (1) cutting losses, (2) cutting losses, and (3) cutting losses.', who: <>Ed Seykota, in Jack Schwager, <em>Market Wizards</em> (1989)</> }]}>
        <p>The Monte Carlo method comes from Los Alamos in 1946. Mathematician Stanislaw Ulam, recovering from an illness and playing solitaire, wondered whether he could estimate the odds by simulating many games. With John von Neumann he turned this into a method.</p>
        <p>In 1956, Bell Labs engineer John Kelly worked out the bet size that grows capital fastest for a known edge; Ed Thorp later used it at blackjack and in markets. In 1983 Richard Dennis bet William Eckhardt that trading could be taught; their "Turtles" traded fully written rules. Robert Pardo formalised walk-forward testing in 1992.</p>
      </Origins>

      <Concept id="c3-3-oos" level="Advanced" title="In-sample and out-of-sample"
        definition={<p><b>In-sample (IS)</b> data is what you build and tune on. <b>Out-of-sample (OOS)</b> data is held back and used once, at the end. A common split is the first part of the history for building and the last part for testing.</p>}
        why={<p>Overfitting shows up as strong IS results and weak OOS results. A rule of thumb: if OOS expectancy is less than half of IS expectancy, treat the strategy as overfit.</p>}
        chart={<Fig k="oos" />}
        scenario={<p>In-sample expectancy is +0.42R, out-of-sample +0.12R. Half of in-sample would be 0.21R, so the strategy fails the check: simplify the rules and retest, don't tune further.</p>}
        exercise={<p>In the workspace (Lesson 3.4), run the same rules on "First half" and "Second half" and record expectancy for each.</p>}
        mistakes={['Looking at OOS results, then changing the rules and testing again on the same OOS data.', 'Using an OOS period that is too short to contain enough trades.', 'Ignoring a big IS/OOS gap because the OOS is still positive.']} />

      <Concept id="c3-3-wf" level="Advanced" title="Walk-forward testing"
        definition={<p><b>Walk-forward</b> repeats the IS/OOS split through time: tune on a window (for example 2 years), test on the next slice (6 months), move both forward and repeat. The joined test slices are the honest result.</p>}
        why={<p>It shows whether a strategy keeps working as markets change, and how often its best settings need to change.</p>}
        chart={<Fig k="wf" />}
        scenario={<p>A strategy's walk-forward test is positive in seven of ten test slices with similar settings each time. That is more convincing than one great full-period backtest.</p>}
        exercise={<p>Sketch a walk-forward plan for your strategy: window length, test length, and how many runs your data allows.</p>}
        mistakes={['Windows too short to hold enough trades.', 'Changing the plan after seeing results.', 'Reporting only the best runs.']} />

      <Concept id="c3-3-sens" level="Advanced" title="Parameter sensitivity"
        definition={<p>Change each setting a little (for example ±10% and ±20%) and record the result. A <b>robust</b> strategy is profitable across a plateau of nearby settings; a <b>fragile</b> one works only at one exact value.</p>}
        why={<p>Real markets never repeat exactly. If a small change breaks the strategy, its edge was probably noise.</p>}
        chart={<Fig k="heat" />}
        scenario={<p>An SMA-length strategy makes money only at length 21 and loses at 19 and 23. A trader drops it, rather than trading the "perfect" setting.</p>}
        exercise={<p>In the workspace, change swing length from 2 to 6 and the target from 1.5R to 3R. Note which combinations stay positive across all real stocks.</p>}
        mistakes={['Choosing the single best cell.', 'Testing hundreds of combinations and keeping the winner.', 'Ignoring costs while optimising.']} />

      <Concept id="c3-3-mc" level="Advanced" title="Monte Carlo"
        definition={<p>Shuffle the order of your backtest's trades thousands of times and record the maximum drawdown and the longest losing streak of each shuffle. The spread of results shows what the same edge could feel like.</p>}
        why={<p>Your backtest is one path. Plan for the bad end (for example the 95th percentile drawdown), not for the path you happened to get.</p>}
        chart={<><Fig k="equity" /><Fig k="mc" /></>}
        scenario={<p>The backtest's maximum drawdown is 8R, but 95% of shuffles stay within 15R. At 1% risk per trade, a trader prepares for a fall of about 15% and sets the strategy's kill switch beyond it.</p>}
        exercise={<p>Write your strategy's expected worst drawdown in R and in percent of your account at your risk per trade.</p>}
        mistakes={['Planning for the backtest drawdown only.', 'Forgetting that shuffling assumes trades are independent.', 'Skipping this step because the equity curve looks smooth.']} />

      <Quiz id="q-c3-3" questions={[
        { q: 'IS expectancy +0.40R, OOS +0.10R. By the half rule, the strategy…', options: ['Passes', 'Fails: OOS is below 0.20R', 'Is perfect', 'Needs more indicators'], answer: 1, why: 'Half of IS is 0.20R; OOS is lower.' },
        { q: 'Walk-forward testing…', options: ['Uses all data at once', 'Repeats tune-then-test on rolling windows', 'Only works for gold', 'Removes costs'], answer: 1, why: 'It moves the IS and OOS windows through time.' },
        { q: 'A strategy works only with SMA 21, not 19 or 23. That is…', options: ['Robust', 'Fragile, likely overfit', 'Ideal', 'A walk-forward'], answer: 1, why: 'Robust edges survive small parameter changes.' },
        { q: 'Monte Carlo shuffling changes…', options: ['The total profit', 'The order of trades, and so the drawdown path', 'The win rate', 'The data'], answer: 1, why: 'Same trades, different order, different drawdowns.' },
        { q: 'Which drawdown should you plan for?', options: ['The backtest\'s single maximum', 'A bad-case figure such as the 95th percentile of shuffles', 'Zero', 'The best shuffle'], answer: 1, why: 'Plan for realistic bad luck.' }
      ]} />
    </>
  )
}

// ======================================================= Module 3, Lesson 3.5 extra: strategy cards
export function StrategyCard() {
  return (
    <Concept id="c3-5-card" level="Advanced" title="The strategy card"
      definition={<><p>A <b>strategy card</b> is a one-page contract with yourself, written from your test results:</p><ul className="ml-5 list-disc space-y-1"><li>Name, markets and timeframes; exact entry, exit and stop rules.</li><li>Risk per trade and maximum open positions; when not to trade.</li><li>Expected win rate, average win and loss in R, expectancy.</li><li>Expected maximum drawdown (Monte Carlo 95th percentile) and longest losing streak.</li><li><b>Kill switch</b>: the drawdown or losing streak at which you stop and review, for example 1.5 × the expected maximum drawdown.</li></ul></>}
      why={<p>The card tells you when a strategy is broken and when it is only having a normal losing streak. The Turtle Traders' success came from rules written down in advance.</p>}
      scenario={<p>A strategy has lost seven trades in a row. Its card says the longest losing streak in testing was nine. The trader keeps following it, but would stop if the streak reached the kill switch.</p>}
      exercise={<p>Write a card for each strategy that survived your tests, using numbers from the workspace.</p>}
      mistakes={['Writing the card after going live.', 'Leaving out the kill switch.', 'Changing the card\'s numbers to fit recent results.']} />
  )
}

export const C3Sessions = () => (
  <>
    <Sessions intro="Sessions that turn Module 3 into a repeatable testing process." items={[
      { n: '3.1', title: 'Export and clean trade data', time: '45 min', steps: ['In TradingView, open Strategy Tester, then List of Trades.', 'Export to CSV.', 'Load it with pandas and keep entry and exit time, direction, prices and profit.', 'Add columns for risk per trade and result in R.'] },
      { n: '3.2', title: 'Metrics calculator', time: '60 min', steps: ['Write a Python function that returns win rate, average win and loss, expectancy, profit factor, maximum drawdown and longest losing streak from the R column.', 'Run it on every candidate and put the results in one table.', 'Save the script so you can reuse it.'] },
      { n: '3.3', title: 'In-sample vs out-of-sample', time: '60 min', steps: ['Run on the first half and record the metrics.', 'Run on the second half without touching any setting.', 'Mark pass if OOS expectancy is at least half of IS expectancy.'] },
      { n: '3.4', title: 'Parameter heatmap', time: '90 min', steps: ['Pick the two most important settings.', 'Loop over a 5 × 5 grid and record expectancy for each pair.', 'Choose settings from the middle of the profitable area, not the single best cell.'] },
      { n: '3.5', title: 'Costs and Monte Carlo', time: '60 min', steps: ['Subtract spread and commission from every trade, then double them as a stress test.', 'Shuffle the trades 5,000 times and record drawdown and losing streak.', 'Write down the 50th and 95th percentile values.'] },
      { n: '3.6', title: 'Write the strategy card', time: '30 min each', steps: ['Copy the card template.', 'Fill every field with your test numbers.', 'Set the kill switch.'] }
    ]} />
    <Next items={[['Statistical significance', 'T-tests and bootstrapping to judge whether an edge is real.'], ['Strategy portfolios', 'Combining uncorrelated strategies to smooth the equity curve.'], ['Execution and automation', 'Moving tested rules into an MT5 Expert Advisor or TradingView alerts.']]} />
  </>
)

// ======================================================= Module 4
function SizeCalc() {
  const [a, setA] = useState(100000), [r, setR] = useState(1), [e, setE] = useState(250), [s, setS] = useState(240), [m, setM] = useState(2)
  const risk = a * r / 100, dist = Math.abs(e - s), units = dist ? risk / dist : 0
  const n = (v: number, set: (x: number) => void, label: string, step = 'any') => (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}<input type="number" step={step} value={v} onChange={x => set(Number(x.target.value))} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
  )
  return (
    <Panel title="Position size calculator" note="Size every trade from the distance to your stop. Shares here; for other instruments multiply the stop distance by the value of a 1.0 price move per unit.">
      <div className="grid gap-3 sm:grid-cols-5">{n(a, setA, 'Account')}{n(r, setR, 'Risk per trade (%)')}{n(e, setE, 'Entry')}{n(s, setS, 'Stop')}{n(m, setM, 'Target (R)')}</div>
      <div className="mt-4 grid gap-2 sm:grid-cols-4">
        {[['Money at risk', risk.toLocaleString('en-US', { maximumFractionDigits: 0 })], ['Position size', units ? Math.floor(units).toLocaleString('en-US') + ' shares' : '–'], ['Target price', dist ? (e + Math.sign(e - s) * m * dist).toFixed(2) : '–'], ['Profit at target', (risk * m).toLocaleString('en-US', { maximumFractionDigits: 0 })]].map(([l, v]) => <div key={l} className="rounded-2xl bg-white p-3"><div className="text-[13px] text-gray-500">{l}</div><div className="text-[22px] font-bold">{v}</div></div>)}
      </div>
    </Panel>
  )
}

export function C4L1() {
  return (
    <>
      <LessonHeader n="Module 4 · Lesson 4.1" title="Risk per trade and position sizing" level="Intermediate"
        intro={<>Most traders who fail had ideas that were good enough; they risked too much on single trades. Risk control comes before everything else.</>}
        objectives={['Size positions from the stop distance', 'Choose a risk per trade you can survive', 'Understand how losses compound', 'Set daily and weekly loss limits']} />

      <Basics items={[
        ['R', 'the amount you lose if the stop is hit. Results are measured in multiples of R.'],
        ['Position size', 'risk amount ÷ (entry − stop) ÷ value of a 1.0 move per unit.'],
        ['Leverage', 'lets you hold a position larger than your cash. It magnifies losses as much as gains; your risk is set by the stop and size, not by the leverage.'],
        ['Gaps', 'price can jump past your stop, especially over weekends and news, so the real loss can exceed 1R.']
      ]} />

      <Concept id="c4-1-fixed" level="Intermediate" title="Fixed-fraction risk"
        definition={<p>Risk the same small percentage of the account on every trade, often 0.5–2%. Position size = (account × risk %) ÷ stop distance.</p>}
        why={<p>Every trade is then comparable in R, and a losing streak shrinks position sizes automatically as the account falls.</p>}
        scenario={<p>Account 100,000 SEK, risk 1% = 1,000 SEK. Entry 250, stop 240: distance 10, so 100 shares. A 2R target is 270.</p>}
        exercise={<SizeCalc />}
        mistakes={['Sizing by how confident you feel.', 'Raising risk after a few wins.', 'Moving the stop further away to keep the same size.']} />

      <Concept id="c4-1-streaks" level="Intermediate" title="Losing streaks and recovery"
        definition={<p>Losses compound. Ten straight losses at 1% risk cost about 9.6% of the account (1 − 0.99<sup>10</sup>); at 10% risk, about 65%. Recovering a loss of L needs a gain of L ÷ (1 − L): a 50% loss needs a 100% gain.</p>}
        why={<p>Every strategy has long losing streaks eventually. Small risk is what lets you still be trading when the edge shows up.</p>}
        chart={<Fig k="ruin" />}
        scenario={<p>Two traders use the same strategy and both hit ten losses in a row. The one risking 1% is down under 10% and keeps going; the one risking 10% is down 65% and needs nearly 190% to recover.</p>}
        exercise={<p>Calculate your account after 10, 15 and 20 straight losses at your planned risk per trade.</p>}
        mistakes={['Assuming a long losing streak "can\'t happen".', 'Increasing size to win losses back.', 'Ignoring correlation: five positions in similar stocks can lose together.']} />

      <Concept id="c4-1-limits" level="Intermediate" title="Loss limits and position caps"
        definition={<p>A <b>daily loss limit</b> (for example −2R) and a <b>weekly loss limit</b> (for example −5R) stop trading for the rest of the period. A <b>position cap</b> limits how many trades can be open at once.</p>}
        why={<p>Limits stop one bad day turning into a bad month, especially when emotions take over after losses.</p>}
        scenario={<p>After two losing trades before lunch, a trader hits the −2R daily limit and closes the platform. The urge to win it back passes; tomorrow starts clean.</p>}
        exercise={<p>Write your daily limit, weekly limit and maximum open positions on your strategy card.</p>}
        mistakes={['Setting limits and then overriding them.', 'Counting limits in money instead of R, so they change with size.', 'No cap on correlated positions.']} />

      <Quiz id="q-c4-1" questions={[
        { q: 'Account 50,000, risk 0.5%, entry 82.40, stop 79.90. Position size?', options: ['50 shares', '100 shares', '250 shares', '1,000 shares'], answer: 1, why: '250 ÷ 2.50 = 100 shares.' },
        { q: 'Roughly how much do 10 straight losses at 1% risk cost?', options: ['1%', 'About 9.6%', '10% exactly', '25%'], answer: 1, why: '1 − 0.99¹⁰ ≈ 9.6%.' },
        { q: 'After a 50% loss, what gain gets you back to the start?', options: ['50%', '75%', '100%', '150%'], answer: 2, why: '0.5 ÷ (1 − 0.5) = 100%.' },
        { q: 'What sets your risk on a trade?', options: ['Leverage', 'Stop distance and position size', 'Win rate', 'The broker'], answer: 1, why: 'Leverage only changes how much cash the position ties up.' },
        { q: 'Why count loss limits in R?', options: ['It looks professional', 'They stay consistent as position sizes change', 'Brokers need it', 'It increases profit'], answer: 1, why: 'R keeps limits tied to your risk unit.' }
      ]} />
    </>
  )
}

export function C4L2() {
  return (
    <>
      <LessonHeader n="Module 4 · Lesson 4.2" title="Trading psychology" level="Intermediate"
        intro={<>The same instincts that keep people safe in daily life make them lose money in markets. You can't remove them, but you can design rules around them.</>}
        objectives={['Explain loss aversion and the disposition effect', 'Recognise common biases in your own trading', 'Judge trades by process, not outcome']} />

      <Origins title="The psychology of losing" why="Why it matters: much of a trader's edge is lost in behaviour, not in the strategy."
        quotes={[{ q: 'Anything can happen.', who: <>Mark Douglas, first of his "five fundamental truths", <em>Trading in the Zone</em> (2000)</> }, { q: 'Don\'t focus on making money; focus on protecting what you have.', who: 'Paul Tudor Jones (widely attributed)' }]}>
        <p>In 1979 psychologists Daniel Kahneman and Amos Tversky published prospect theory: people feel a loss roughly twice as strongly as a gain of the same size. Kahneman later shared the 2002 Nobel Prize in economics for this line of research (Tversky had died in 1996).</p>
        <p>In 1985 economists Hersh Shefrin and Meir Statman named the <b>disposition effect</b>: investors sell winners too early and hold losers too long. Mark Douglas's <em>Trading in the Zone</em> (2000) taught traders to think in probabilities and judge themselves on process.</p>
      </Origins>

      <Concept id="c4-2-loss" level="Intermediate" title="Loss aversion and the disposition effect"
        definition={<p><b>Loss aversion</b>: losses hurt about twice as much as equal gains feel good. The <b>disposition effect</b> follows from it: we grab small profits to lock in the good feeling and hold losers to avoid admitting the loss.</p>}
        why={<p>Both destroy the payoff that a positive-expectancy strategy needs: winners get cut short and losers get bigger than 1R.</p>}
        chart={<Fig k="pt" />}
        scenario={<p>A trade is at +0.8R and the trader closes it "to be safe" before the 2R target. The next trade hits its stop, but the trader moves the stop lower and loses 1.7R. The rules said +2R and −1R.</p>}
        exercise={<p>From your journal, count how many winners you closed before target and how many losers went beyond −1R.</p>}
        mistakes={['Moving stops away from price.', 'Taking profit early without a rule.', 'Believing awareness alone fixes the bias: rules do.']} />

      <Concept id="c4-2-biases" level="Intermediate" title="Common biases"
        definition={<ul className="ml-5 list-disc space-y-1"><li><b>Recency bias</b>: overweighting the last few trades.</li><li><b>Confirmation bias</b>: seeing only what supports your view.</li><li><b>Overconfidence</b> after a winning streak.</li><li><b>Tilt</b>: frustration after losses that leads to revenge trades.</li></ul>}
        why={<p>Naming the bias in the moment makes it easier to follow your rules instead of your feelings.</p>}
        scenario={<p>After three winners, a trader doubles size "because the strategy is hot". The next two trades lose, wiping out the streak's gains.</p>}
        exercise={<p>Add an "emotion before entry" field to your journal and use it for every trade for two weeks.</p>}
        mistakes={['Trading when tired, angry or rushed.', 'Changing rules after a single big win or loss.', 'Looking for reasons to take a trade your checklist rejected.']} />

      <Concept id="c4-2-process" level="Intermediate" title="Process over outcome"
        definition={<p>A trade can follow every rule and lose, or break every rule and win. Judge each trade by whether you followed the process; judge the strategy by its results over many trades.</p>}
        why={<p>Rewarding lucky rule-breaking teaches you to break rules again.</p>}
        scenario={<p>A trader enters without confirmation and wins 3R. In the journal it is still marked "rules broken" and counted in the cost-of-mistakes total.</p>}
        exercise={<p>Mark each trade this week as "followed" or "broken", independent of the result.</p>}
        mistakes={['Calling a winning rule-break a good trade.', 'Abandoning a strategy after a normal losing streak.', 'Judging yourself on one day\'s P/L.']} />

      <Quiz id="q-c4-2" questions={[
        { q: 'Loss aversion means…', options: ['People like losing', 'Losses feel about twice as strong as equal gains', 'Traders avoid all risk', 'Losses are rare'], answer: 1, why: 'Kahneman and Tversky found losses weigh roughly twice as much.' },
        { q: 'The disposition effect is…', options: ['Selling winners too early and holding losers too long', 'Buying high', 'Diversifying', 'Using stops'], answer: 0, why: 'Named by Shefrin and Statman in 1985.' },
        { q: 'You broke a rule and won 3R. How do you record it?', options: ['Good trade', 'Rules broken, whatever the result', 'Ignore it', 'Raise risk'], answer: 1, why: 'Judge the process, not the outcome.' },
        { q: 'After three winners, doubling size is an example of…', options: ['Discipline', 'Overconfidence', 'Loss aversion', 'Process'], answer: 1, why: 'A short streak says little about the edge.' },
        { q: 'Which counters the disposition effect best?', options: ['Willpower', 'Fixed stops and targets written before entry', 'More indicators', 'Watching the screen more'], answer: 1, why: 'Rules decided in advance remove the in-the-moment choice.' }
      ]} />
    </>
  )
}

export function C4L3() {
  return (
    <>
      <LessonHeader n="Module 4 · Lesson 4.3" title="The trading journal and review routine" level="Intermediate"
        intro={<>The most important number your journal produces is your result when you followed your rules compared with when you broke them.</>}
        objectives={['Log every trade with the fields that matter', 'Run daily, weekly and monthly reviews', 'Measure rule adherence and the cost of mistakes']} />
      <JournalLink />

      <Concept id="c4-3-fields" level="Beginner" title="What to log"
        definition={<div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-[15px]"><thead className="text-gray-500"><tr><th className="border-b py-2 pr-4">Field</th><th className="border-b py-2">Example</th></tr></thead><tbody>{[['Date and time', '2027-03-04 15:42'], ['Strategy', 'Daily trend pullback'], ['Direction', 'Long'], ['Entry, stop, target', '250.00 / 240.00 / 270.00'], ['Risk', '1% of account'], ['Result', '+2.0R'], ['Setup grade', 'A, B or C'], ['Followed rules?', 'Yes / no, and which rule'], ['Emotion before and after', 'Calm, impatient, fearful, greedy'], ['Screenshots', 'Entry and exit, higher timeframe marked'], ['Lesson', 'One sentence']].map(([a, b]) => <tr key={a}><td className="border-b border-gray-100 py-1.5 pr-4 font-semibold">{a}</td><td className="border-b border-gray-100 py-1.5">{b}</td></tr>)}</tbody></table><p className="mt-2 text-[13px] text-gray-500">Example values are illustrations, not real trades.</p></div>}
        why={<p>Memory remembers big wins and painful losses, not the pattern in between. The journal shows the pattern. Chartogram's bottom panel has a journal with these fields and computes the statistics for you.</p>}
        scenario={<p>After a month, a trader's journal shows that B-grade setups lost 4R in total while A-grade setups made 9R. She stops taking B setups.</p>}
        exercise={<p>Log your next ten demo trades in Chartogram's journal, including setup grade and emotion.</p>}
        mistakes={['Logging only losing trades, or only winners.', 'Skipping screenshots.', 'Writing the journal days later from memory.']} />

      <Concept id="c4-3-review" level="Intermediate" title="Review routines and discipline metrics"
        definition={<><ul className="ml-5 list-disc space-y-1"><li><b>Daily, 5 minutes:</b> did I follow my rules?</li><li><b>Weekly, 30 minutes:</b> results by strategy, setup grade and session; rules followed vs broken; one improvement for next week.</li><li><b>Monthly, 1 hour:</b> compare each strategy with its card; keep, adjust one thing, or stop.</li></ul><p className="mt-2"><b>Rule-adherence rate</b> = trades that followed all rules ÷ all trades (aim for 90% or more). <b>Cost of mistakes</b> = total R on rule-broken trades.</p></>}
        why={<p>A review turns the journal into decisions. The cost-of-mistakes number shows exactly what your discipline is worth.</p>}
        chart={<Fig k="journal" />}
        scenario={<p>Twelve trades, +3.1R in total. The ten that followed the rules made +6.4R; the two that broke them lost 3.3R. Next week's rule: "If I lose two trades in a row, I stop for the day."</p>}
        exercise={<p>Run a weekly review on your last week of trades and write one if-then rule for next week.</p>}
        mistakes={['Reviewing only P/L.', 'Changing several things at once after a review.', 'Skipping reviews after good weeks.']} />

      <Quiz id="q-c4-3" questions={[
        { q: 'Rule-adherence rate is…', options: ['Winning trades ÷ all trades', 'Trades that followed all rules ÷ all trades', 'R per trade', 'Trades per week'], answer: 1, why: 'It measures discipline, not profit.' },
        { q: 'Ten rule-followed trades made +6.4R, two broken ones lost 3.3R. The cost of mistakes is…', options: ['+3.1R', '−3.3R', '+6.4R', '0'], answer: 1, why: 'The total R of rule-broken trades.' },
        { q: 'Which field best shows whether a loss was a "good loss"?', options: ['Ticker', 'Followed rules?', 'Time', 'Account size'], answer: 1, why: 'A loss with rules followed is a normal cost of trading.' },
        { q: 'How often should you compare a strategy with its card?', options: ['Never', 'Monthly', 'Every trade', 'Every year'], answer: 1, why: 'Monthly gives enough trades to compare.' },
        { q: 'B-grade setups lost 4R over a month. What do you do?', options: ['Take more of them', 'Stop taking them, or tighten their rules', 'Ignore it', 'Double risk on A setups'], answer: 1, why: 'The journal shows where the losses come from.' }
      ]} />

      <Sessions intro="Sessions that make the journal a habit." items={[
        { n: '4.1', title: 'Set up the journal', time: '30 min', steps: ['Open Chartogram\'s Trading journal tab.', 'Log your last five demo or backtest trades.', 'Check the Performance tab calculates R correctly.'] },
        { n: '4.2', title: 'Screenshot routine', time: '10 min per trade', steps: ['At entry, capture the higher timeframe and the entry timeframe.', 'At exit, capture the whole trade.', 'Name files by date and strategy.'] },
        { n: '4.3', title: 'Weekly review', time: '30 min, Sunday', steps: ['Write total R, win rate and rule adherence.', 'Compare A, B and C setups, and rules followed vs broken.', 'Write one if-then rule for next week.'] },
        { n: '4.4', title: 'Mistake audit', time: '45 min, monthly', steps: ['List every rule-broken trade.', 'Group them by mistake type.', 'Total the R lost per type: the most expensive is next month\'s focus.'] }
      ]} />

      <Next items={[['MAE and MFE', 'How far trades went against and for you, to place stops and targets better.'], ['Automated journaling', 'Importing trades from your broker or MT5 with Python.'], ['Habit design', 'If-then rules and pre-trade checklists that hold under pressure.']]} />
    </>
  )
}

// ======================================================= Module 5
export function C5L1() {
  return (
    <>
      <LessonHeader n="Module 5 · Lesson 5.1" title="Forward testing on a demo account" level="Advanced"
        intro={<>The capstone checks that your strategies behave live the way their strategy cards predict, first on demo, then with small real risk.</>}
        objectives={['Set up a realistic demo account', 'Forward test without changing the rules', 'Compare forward results with the strategy card']} />

      <Origins title="Fortunes made and lost" why="Why it matters: going live is where discipline is tested with real money. Start small enough that a losing streak can't end your trading."
        quotes={[{ q: 'Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.', who: 'Warren Buffett' }, { q: 'It never was my thinking that made the big money for me. It always was my sitting.', who: <>Jesse Livermore, in Edwin Lefèvre, <em>Reminiscences of a Stock Operator</em> (1923)</> }]}>
        <p>Jesse Livermore made fortunes shorting the markets in the 1907 panic and the 1929 crash, and went broke several times, usually after breaking his own rules on leverage and position size. His story is the clearest case for go-live rules: small starting risk, loss limits and a kill switch.</p>
      </Origins>

      <Basics items={[
        ['Demo vs live', 'demo fills are often better than live ones and carry no real emotion, so expect live results to be somewhat worse.'],
        ['Slippage', 'in fast markets your order can fill well away from your price.'],
        ['Broker checks', 'contract size, spread at different hours, overnight fees and stop-out rules.'],
        ['Accounts and tax', 'in Sweden an ISK is taxed on a standard yield rather than on gains, and not every instrument can be held in one (many leveraged products such as CFDs can\'t). Check with your broker before you choose where to trade.']
      ]} />

      <Concept id="c5-1-demo" level="Advanced" title="Running the forward test"
        definition={<p>Trade every surviving strategy on a demo account, exactly by its card, with full journaling, until you have at least 20–30 trades. Then compare win rate, average R, expectancy and drawdown with the card's expected ranges.</p>}
        why={<p>Forward testing catches problems a backtest can't: execution, timing, emotions and rules that are harder to follow than they looked.</p>}
        scenario={<p>After 25 demo trades a strategy's expectancy is +0.2R, inside the card's range of +0.1R to +0.4R. The trader marks it "pass" and prepares to go live at 0.25% risk.</p>}
        exercise={<p>Open a demo account with the broker you'd use live, set its balance to what you'd actually trade, and note the spread of each instrument you plan to trade at three different times of day (for example 09:15, 15:35 and 21:45 Stockholm time).</p>}
        mistakes={['Changing rules during the forward test.', 'Treating 10 trades as conclusive.', 'Using a demo balance much larger than your real account.']} />

      <Quiz id="q-c5-1" questions={[
        { q: 'Why expect live results to be a little worse than demo?', options: ['Brokers cheat', 'Fills, slippage and emotions are less favourable live', 'Demo uses old data', 'They are always identical'], answer: 1, why: 'Real money changes execution and behaviour.' },
        { q: 'During a forward test you should…', options: ['Tweak rules after each loss', 'Follow the card exactly and journal everything', 'Skip losing setups', 'Double size'], answer: 1, why: 'Otherwise you are testing a different strategy.' },
        { q: 'Roughly how many forward-test trades before deciding?', options: ['3', 'At least 20–30', '1', '1,000'], answer: 1, why: 'Fewer trades say very little.' },
        { q: 'Forward results sit inside the card\'s expected range. You…', options: ['Abandon the strategy', 'Go live with small risk', 'Change the rules', 'Stop journaling'], answer: 1, why: 'Consistency with the card earns a small live start.' }
      ]} />
    </>
  )
}

export function C5L2() {
  const [c, setC] = useState<boolean[]>([false, false, false, false, false])
  const items = ['The setup matches a strategy card exactly', 'The higher timeframe agrees with the trade direction', 'No high-impact news within 30 minutes', 'Stop and position size are calculated and risk is within the limit', 'I am calm and not trading to win back a loss']
  return (
    <>
      <LessonHeader n="Module 5 · Lesson 5.2" title="Go-live rules and the pre-trade checklist" level="Advanced"
        intro={<>Going live is a step up in risk, so it gets its own rules, written before the first real trade.</>}
        objectives={['Write go-live rules', 'Use a pre-trade checklist on every trade', 'Know when to scale up and when to stop']} />

      <Concept id="c5-2-rules" level="Advanced" title="Go-live rules"
        definition={<ol className="ml-5 list-decimal space-y-1"><li>Start at 0.25–0.5% risk per trade for the first 50 live trades.</li><li>Increase risk only after 50 trades, and only if live expectancy is inside the card's range.</li><li>Daily loss limit (for example −2R) and weekly limit (for example −5R).</li><li>Use each strategy card's kill switch.</li><li>Keep trading money and rules separate from long-term investments.</li></ol>}
        why={<p>Small early risk means mistakes in the transition to real money are cheap.</p>}
        scenario={<p>After 50 live trades at 0.25% risk, expectancy is inside the card's range and rule adherence is 94%. The trader raises risk to 0.5% and writes the date on the card.</p>}
        exercise={<p>Write your five go-live rules and keep them next to your screen.</p>}
        mistakes={['Going live at full size straight after a backtest.', 'Raising risk after a lucky week.', 'Mixing trading positions into a long-term investment account.']} />

      <Panel title="Pre-trade checklist" note="Tick every item before you place a trade. If any box stays empty, skip the trade.">
        <div className="grid gap-2">{items.map((t, i) => <label key={t} className="flex min-h-[44px] items-center gap-3 rounded-xl bg-white px-3 text-[16px]"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={c[i]} onChange={e => setC(x => x.map((v, j) => (j === i ? e.target.checked : v)))} />{t}</label>)}</div>
        <div className={`mt-3 rounded-2xl p-4 text-[18px] font-bold ${c.every(Boolean) ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-700'}`}>{c.every(Boolean) ? 'All clear: you may place the trade.' : `${c.filter(Boolean).length} of 5 ticked: no trade yet.`}</div>
        <button className="mt-3 min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold" onClick={() => setC(c.map(() => false))}>Reset for the next trade</button>
      </Panel>

      <Fig k="plan" />

      <Quiz id="q-c5-2" questions={[
        { q: 'A sensible starting risk for the first live trades is…', options: ['5% per trade', '0.25–0.5% per trade', '20% per trade', 'All in'], answer: 1, why: 'Keep early mistakes cheap.' },
        { q: 'When may you raise risk?', options: ['After a good week', 'After about 50 live trades with results inside the card\'s range', 'Never', 'After one loss'], answer: 1, why: 'Enough trades and consistency first.' },
        { q: 'One checklist box is unticked. You…', options: ['Trade anyway', 'Skip the trade', 'Trade half size', 'Ask a friend'], answer: 1, why: 'The checklist only works if it can say no.' },
        { q: 'Why keep trading separate from long-term investments?', options: ['Tax always forbids mixing', 'So trading losses and rules don\'t affect long-term holdings and decisions', 'It doesn\'t matter', 'Brokers require it'], answer: 1, why: 'Different goals need different rules and money.' }
      ]} />

      <Callout title="Final exam questions to answer in writing">
        <ol className="ml-5 list-decimal space-y-1"><li>Mark the structure (HH, HL, LH, LL, BOS, CHoCH) on today's daily and weekly chart of a stock you follow.</li><li>Explain in-sample versus out-of-sample, and why you test out-of-sample only once.</li><li>Your strategy has lost seven trades in a row. Use its card to decide whether it is broken or normal.</li><li>Calculate the expectancy of 40% wins, +2.5R average win and −1R average loss. (Answer: +0.40R.)</li><li>Name your most expensive mistake from your journal and the rule that prevents it.</li></ol>
      </Callout>
    </>
  )
}

export function C5Next() {
  return (
    <>
      <LessonHeader n="Module 5 · Lesson 5.4" title="After the course" level="Advanced"
        intro={<>You can now read price, use indicators in context, build and test rules, control risk and review your own trading. Here is where to go next.</>}
        objectives={['Plan your next six months of learning', 'Keep testing as markets change']} />
      <Next items={[['Scaling up safely', 'Raise risk step by step as live results confirm the edge.'], ['A second market', 'Run the full testing process on one new market before trading it.'], ['Automation', 'MT5 Expert Advisors or TradingView alerts, with monitoring and a manual kill switch.'], ['Options and futures basics', 'Other ways to trade with defined risk.'], ['Long-term portfolio skills', 'Asset allocation, rebalancing and fees for your ISK, kept separate from trading.'], ['Repeat the cycle', 'Every 6–12 months, retest your live strategies on the new data.']]} />
      <Block label="Reading list"><ul className="ml-4 list-disc space-y-1"><li><em>Reminiscences of a Stock Operator</em>, Edwin Lefèvre (1923)</li><li><em>The Intelligent Investor</em>, Benjamin Graham (1949)</li><li><em>Japanese Candlestick Charting Techniques</em>, Steve Nison (1991)</li><li><em>New Concepts in Technical Trading Systems</em>, J. Welles Wilder (1978)</li><li><em>Market Wizards</em>, Jack Schwager (1989)</li><li><em>Design, Testing and Optimization of Trading Systems</em>, Robert Pardo (1992)</li><li><em>Trading in the Zone</em>, Mark Douglas (2000)</li><li><em>Thinking, Fast and Slow</em>, Daniel Kahneman (2011)</li></ul><p className="mt-2 text-[14px] text-gray-500">Dates and quotes are from widely published sources; check them against the books before citing them.</p></Block>
    </>
  )
}
