import MiniChart from '../components/MiniChart'
import { Concept, LessonHeader, Quiz, Callout } from '../components/Learn'
import IndicatorLab from '../components/IndicatorLab'
import { Fig, Origins, Sessions, Next, Basics } from './kit'
import { EX } from '../components/Exercises'
import { structureAnn } from '../lib/annotate'

const SessionsBar = () => (
  <figure className="m-0 rounded-[20px] bg-gray-50 p-4">
    <div className="relative ml-[90px] h-5 text-[13px] text-gray-500">{['00', '06', '12', '18', '24'].map((h, i) => <span key={h} className="absolute -translate-x-1/2" style={{ left: `${i * 25}%` }}>{h}</span>)}</div>
    {[['Asia', 4.2, 33.3, '#2563eb'], ['London', 37.5, 37.5, '#2563eb'], ['New York', 58.3, 37.5, '#2563eb'], ['Overlap', 58.3, 16.7, '#d97706']].map(([n, l, w, c]) => (
      <div key={n as string} className="mt-2 grid grid-cols-[82px_minmax(0,1fr)] items-center gap-2 text-[15px]"><b>{n}</b><div className="relative h-[22px] rounded-md bg-gray-200"><i className="absolute bottom-0 top-0 rounded-md" style={{ left: `${l}%`, width: `${w}%`, background: c as string }} /></div></div>
    ))}
    <figcaption className="mt-3 text-[15px] text-gray-600"><b className="text-gray-900">Sessions in Stockholm time (winter, approximate).</b> Gold's largest moves usually start in the London–New York overlap, about 14:00–18:00.</figcaption>
  </figure>
)

// ---------------------------------------------------------------- 2.1
export function C2L1() {
  const d = EX.up()
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.1" title="Indicators and moving averages" level="Intermediate"
        intro={<>Every indicator is a calculation on price (and sometimes volume). It can summarise what price is doing, but it can't know more than price. Use indicators to measure and confirm what structure already shows.</>}
        objectives={['Explain what an indicator can and cannot add', 'Calculate and read simple and exponential moving averages', 'Use moving averages to describe trend and pullbacks', 'Avoid the most common moving-average mistakes']} />

      <Origins title="From hand-drawn averages to modern indicators" why="Why it matters: every one of these tools is a summary of price. Knowing what each one measures stops you treating it as a signal on its own."
        quotes={[{ q: 'All models are wrong, but some are useful.', who: 'George Box, statistician' }]}>
        <p>Moving averages were used to smooth price data long before computers. In 1978 engineer J. Welles Wilder published <em>New Concepts in Technical Trading Systems</em>, which introduced the RSI, the Average True Range and the Parabolic SAR. Gerald Appel developed MACD in the late 1970s, and John Bollinger introduced his bands in the 1980s.</p>
        <p>Around the same time, Peter Steidlmayer's Market Profile at the Chicago Board of Trade showed where volume traded, and in 1988 Berkowitz, Logue and Noser formalised VWAP as a benchmark for execution quality.</p>
      </Origins>

      <Basics items={[
        ['Lag', 'every indicator built from past prices reacts after price moves. Longer settings lag more and give fewer false signals.'],
        ['Parameters', 'the number in "RSI 14" or "SMA 50" is how many bars it uses. Defaults are conventions, not laws.'],
        ['Overlay vs oscillator', 'overlays (moving averages, Bollinger Bands, VWAP) sit on the price chart; oscillators (RSI, MACD) sit in their own panel.'],
        ['Confirmation, not prediction', 'use indicators to check what structure tells you, not to override it.']
      ]} />

      <Concept id="c2-1-what" level="Intermediate" title="What an indicator can and can't do"
        definition={<p>An <b>indicator</b> transforms price or volume data with a fixed formula. It can make a feature easier to see (trend, momentum, volatility), but it contains no information that isn't already in the price series.</p>}
        why={<p>Traders who stack many indicators often count the same information several times and feel more certain than they should. One structure reading plus one or two indicators that measure different things (trend, momentum, volatility) is usually enough.</p>}
        scenario={<p>A trader has RSI, Stochastic and Williams %R on one chart. All three say "oversold" at the same moment because all three measure where the close sits in its recent range. That is one signal, not three.</p>}
        exercise={<p>Choose two indicators in the lab below and write in one sentence what each one measures. If both measure the same thing, drop one.</p>}
        mistakes={['Adding indicators until one agrees with you.', 'Treating an indicator crossing a line as a reason on its own.', 'Using default settings without knowing what they mean.']} />

      <Concept id="c2-1-ma" level="Intermediate" title="Simple and exponential moving averages"
        definition={<><p>A <b>simple moving average (SMA)</b> is the average close of the last N bars. An <b>exponential moving average (EMA)</b> gives more weight to recent closes, so it turns faster.</p><p>Common lengths: 20 for the short-term trend, 50 for the medium term and 200 for the long-term trend on daily charts. A 50-day average crossing above the 200-day is often called a "golden cross"; the reverse, a "death cross".</p></>}
        why={<p>Moving averages give a simple, objective trend filter: price above a rising 200-day average describes a long-term uptrend. They also show where pullbacks have tended to pause in strong trends.</p>}
        chart={<MiniChart candles={d} ann={{ ...structureAnn(d, 3, { breaks: false }).ann }} height={240} title="Structure first: the swings already say uptrend. A moving average only confirms it." />}
        scenario={<p>A stock trades above its rising 50-day and 200-day averages and makes higher highs and higher lows. A pullback holds near the 50-day average and the last higher low at the same time. Structure and the average agree, which strengthens the reading.</p>}
        exercise={<IndicatorLab initial="ma" allowed={['ma', 'ema']} />}
        mistakes={['Using crossovers as entry signals in ranges, where they whipsaw.', 'Forgetting that a 200-day average needs 200 days of history.', 'Treating an average as an exact support line instead of an area.']} />

      <Quiz id="q-c2-1" questions={[
        { q: 'What extra information does an indicator contain beyond price and volume?', options: ['Future prices', 'None: it is a calculation on price and volume', 'Insider activity', 'Order book data'], answer: 1, why: 'Indicators transform existing data; they add no new information.' },
        { q: 'Compared with an SMA of the same length, an EMA…', options: ['Lags more', 'Reacts faster because it weights recent closes more', 'Ignores recent prices', 'Is always above price'], answer: 1, why: 'EMAs weight recent data more heavily.' },
        { q: 'A 50-day average crossing above the 200-day average is commonly called…', options: ['A death cross', 'A golden cross', 'A BOS', 'A divergence'], answer: 1, why: 'The reverse is called a death cross.' },
        { q: 'RSI, Stochastic and Williams %R all say "oversold". How many independent signals is that?', options: ['Three', 'Essentially one: they measure similar things', 'None', 'Six'], answer: 1, why: 'They all measure the close relative to its recent range.' },
        { q: 'Where do moving-average crossovers perform worst?', options: ['Strong trends', 'Sideways ranges', 'After a BOS', 'On weekly charts'], answer: 1, why: 'In ranges the averages cross back and forth, giving whipsaws.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- 2.2
export function C2L2() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.2" title="Momentum: RSI and MACD" level="Intermediate"
        intro={<>Momentum indicators measure the speed of price changes. Used with structure, they help you judge whether a move is strengthening or fading.</>}
        objectives={['Read RSI levels in trending and ranging markets', 'Understand MACD, its signal line and histogram', 'Spot divergence and know its limits', 'Compare daily and weekly momentum']} />

      <Concept id="c2-2-rsi" level="Intermediate" title="Relative Strength Index (RSI)"
        definition={<p><b>RSI</b> (Wilder, 1978) compares the average size of up-closes with down-closes over N bars (usually 14) and scales the result from 0 to 100. Readings above 70 are conventionally called overbought and below 30 oversold.</p>}
        why={<p>RSI puts momentum on a fixed scale, so you can compare stocks and timeframes. In an uptrend RSI tends to hold above about 40 on pullbacks; in a downtrend it tends to fail below about 60. These are tendencies, not rules.</p>}
        scenario={<p>A stock in a daily uptrend pulls back to its last higher low while daily RSI drops to 38 and weekly RSI stays above 50. That is the "pullback in an uptrend" pattern the Markets page on this site screens for.</p>}
        exercise={<IndicatorLab initial="rsi" allowed={['rsi']} />}
        mistakes={['Selling every reading above 70: in strong trends RSI can stay overbought for weeks.', 'Ignoring which timeframe the RSI belongs to.', 'Treating 30 and 70 as exact triggers.']} />

      <Concept id="c2-2-macd" level="Intermediate" title="MACD"
        definition={<p><b>MACD</b> (Gerald Appel) is the 12-period EMA minus the 26-period EMA. Its <b>signal line</b> is a 9-period EMA of MACD, and the <b>histogram</b> is MACD minus the signal line.</p>}
        why={<p>MACD above zero means the short-term average is above the longer one (upward momentum). A rising histogram means that momentum is increasing.</p>}
        scenario={<p>During a pullback in an uptrend, the MACD histogram shrinks toward zero and then turns up as price forms a higher low: momentum is returning in the trend's direction.</p>}
        exercise={<IndicatorLab initial="macd" allowed={['macd']} />}
        mistakes={['Trading every signal-line cross, which happens often in ranges.', 'Forgetting MACD is built from moving averages, so it lags.', 'Comparing MACD values between stocks: they depend on price level.']} />

      <Concept id="c2-2-div" level="Advanced" title="Divergence"
        definition={<p><b>Bearish divergence</b>: price makes a higher high but the momentum indicator makes a lower high. <b>Bullish divergence</b>: price makes a lower low while momentum makes a higher low. It shows the move is losing speed.</p>}
        why={<p>Divergence is the indicator version of the exhaustion signs from Lesson 1.6. It is a warning, not a reversal signal: strong trends can show several divergences before they turn.</p>}
        chart={<MiniChart candles={EX.exhaustion()} ann={structureAnn(EX.exhaustion(), 3).ann} height={240} title="Smaller pushes to new highs: the kind of move where momentum indicators diverge." />}
        scenario={<p>A stock makes a new high, but RSI peaks lower than at the previous high. A few days later price closes below the last higher low (a CHoCH). The divergence warned; the structure confirmed.</p>}
        exercise={<p>In the RSI lab above, find a higher high in price where RSI made a lower high. Did a CHoCH follow, and how soon?</p>}
        mistakes={['Trading divergence against a strong trend without a structural break.', 'Drawing divergence between unrelated swings.', 'Ignoring that divergence can last a long time.']} />

      <Quiz id="q-c2-2" questions={[
        { q: 'RSI is scaled between…', options: ['−100 and 100', '0 and 100', '0 and 1', 'It has no fixed range'], answer: 1, why: 'RSI always runs from 0 to 100.' },
        { q: 'MACD is…', options: ['The 12-period EMA minus the 26-period EMA', 'The 50-day minus 200-day SMA', 'RSI minus 50', 'Volume times price'], answer: 0, why: 'Standard settings 12, 26 and a 9-period signal line.' },
        { q: 'The MACD histogram shows…', options: ['Volume', 'MACD minus its signal line', 'The 200-day average', 'Price minus VWAP'], answer: 1, why: 'Above zero when MACD is above its signal line.' },
        { q: 'Price makes a higher high, RSI makes a lower high. This is…', options: ['Bullish divergence', 'Bearish divergence', 'A BOS', 'A golden cross'], answer: 1, why: 'Momentum is weakening while price rises.' },
        { q: 'In a strong uptrend, RSI above 70 for weeks means…', options: ['You must sell', 'Momentum is strong; overbought is not a sell signal on its own', 'The data is wrong', 'A range has started'], answer: 1, why: 'Overbought readings can persist in trends.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- 2.3
export function C2L3() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.3" title="Volatility: Bollinger Bands and ATR" level="Intermediate"
        intro={<>Volatility tells you how far price usually moves. It sets realistic stops and targets and warns when a quiet market is about to wake up.</>}
        objectives={['Read Bollinger Bands and the "squeeze"', 'Calculate and use the Average True Range', 'Size stops to volatility, not to round numbers']} />

      <Concept id="c2-3-bb" level="Intermediate" title="Bollinger Bands"
        definition={<p><b>Bollinger Bands</b> (John Bollinger, 1980s) plot a 20-period SMA with bands 2 standard deviations above and below. Roughly, the bands widen when volatility rises and narrow when it falls.</p>}
        why={<p>Very narrow bands (a "squeeze") mark quiet periods that often precede bigger moves, though not their direction. Touching a band is not a signal on its own: in strong trends price can "walk the band".</p>}
        scenario={<p>A stock's bands narrow to their tightest in six months while price ranges sideways. Two weeks later it breaks out of the range with a BOS, and the bands widen sharply.</p>}
        exercise={<IndicatorLab initial="bb" allowed={['bb']} />}
        mistakes={['Selling every touch of the upper band.', 'Expecting a squeeze to say which way the breakout will go.', 'Forgetting 2 standard deviations is a convention, not a probability guarantee.']} />

      <Concept id="c2-3-atr" level="Intermediate" title="Average True Range (ATR)"
        definition={<p>The <b>true range</b> of a bar is the largest of: high minus low, high minus the previous close, and the previous close minus low. <b>ATR</b> (Wilder, 1978) is its average over N bars, usually 14. It is in price units.</p>}
        why={<p>ATR answers "how much does this stock usually move in a day?" A stop closer than about half a day's ATR is often hit by normal noise; the strategy workspace in Module 3 places stops in ATR units for this reason.</p>}
        scenario={<p>Stock A has ATR 2 on a price of 100 (2%); stock B has ATR 8 on a price of 100 (8%). The same 3-point stop is wide on A and almost guaranteed to be hit on B.</p>}
        exercise={<IndicatorLab initial="atr" allowed={['atr']} />}
        mistakes={['Using the same fixed stop distance on every stock.', 'Reading ATR as direction: it only measures size.', 'Forgetting ATR changes: recheck it before each trade.']} />

      <Quiz id="q-c2-3" questions={[
        { q: 'Standard Bollinger Bands use…', options: ['A 20-period SMA ± 2 standard deviations', 'A 50-day EMA ± 1%', 'RSI 70 and 30', 'The day\'s high and low'], answer: 0, why: '20 periods and 2 standard deviations are the usual settings.' },
        { q: 'A Bollinger "squeeze" tells you…', options: ['The breakout direction', 'Volatility is low and may expand, direction unknown', 'To sell', 'Volume is high'], answer: 1, why: 'It flags quiet conditions, not direction.' },
        { q: 'Previous close 100; today high 104, low 99. True range?', options: ['4', '5', '1', '3'], answer: 1, why: 'Largest of 104−99 = 5, 104−100 = 4, 100−99 = 1.' },
        { q: 'ATR is measured in…', options: ['Percent', 'Price units', 'Shares', 'R'], answer: 1, why: 'ATR is an average price range.' },
        { q: 'Why place stops in ATR units?', options: ['It looks professional', 'It keeps stops beyond normal noise for that stock', 'Brokers require it', 'It guarantees a win'], answer: 1, why: 'ATR scales the stop to each stock\'s typical movement.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- 2.4
export function C2L4() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.4" title="Volume, VWAP and volume profile" level="Intermediate"
        intro={<>Volume shows how much conviction was behind a move. VWAP and volume profile show where most of the trading happened.</>}
        objectives={['Use volume to judge breakouts and climaxes', 'Read VWAP as the average price paid', 'Find the point of control in a volume profile']} />

      <Concept id="c2-4-volume" level="Intermediate" title="Volume"
        definition={<p><b>Volume</b> is the number of shares (or contracts) traded in a bar. A <b>volume ratio</b> compares today's volume with its recent average.</p>}
        why={<p>Breakouts on heavy volume are more likely to have real participation behind them; breakouts on light volume fail more often. Extreme volume after a long move can mark a climax.</p>}
        scenario={<p>A stock breaks above a three-month range on 2.5 times its average volume and holds above the old resistance on the retest. The volume shows broad participation in the break.</p>}
        exercise={<p>In Chartogram, turn on Volume and find two breakouts: one on heavy volume and one on light volume. Compare what followed.</p>}
        mistakes={['Comparing volume across stocks without normalising it.', 'Ignoring that volume is naturally higher around earnings and index rebalances.', 'Expecting volume data for spot forex: there is no central exchange, so platforms show tick counts instead.']} />

      <Concept id="c2-4-vwap" level="Intermediate" title="VWAP"
        definition={<p><b>VWAP</b> (volume-weighted average price) is the cumulative sum of typical price × volume divided by cumulative volume, usually reset each session. It is the average price paid by everyone since the anchor point.</p>}
        why={<p>Institutions often benchmark their fills against VWAP, so price frequently reacts around it intraday. Above VWAP, buyers since the open are in profit on average; below it, they are not.</p>}
        scenario={<p>On a trend day, price opens, dips to VWAP in the first hour, holds, and trends higher for the rest of the session. Pullbacks to VWAP are where many intraday traders look for entries in that trend.</p>}
        exercise={<IndicatorLab initial="vwap" allowed={['vwap']} />}
        mistakes={['Using session VWAP on daily charts, where it resets every bar.', 'Treating VWAP as support in a downtrend.', 'Forgetting VWAP needs real volume.']} />

      <Concept id="c2-4-profile" level="Advanced" title="Volume profile and the point of control"
        definition={<p>A <b>volume profile</b> shows how much traded at each price over a period. The price with the most volume is the <b>point of control (POC)</b>; the area containing about 70% of the volume is the <b>value area</b>.</p>}
        why={<p>Prices where a lot traded are where the market "accepted" value; price often returns to them or stalls there. Thin areas with little volume are often crossed quickly.</p>}
        chart={<Fig k="vp" />}
        scenario={<p>A stock breaks below a range and falls quickly through a low-volume area, then stalls at the POC of an older range, where it had traded heavily weeks earlier.</p>}
        exercise={<p>Sketch the volume profile of a recent range in Chartogram by estimating where most candles overlapped. Mark your guess of the POC.</p>}
        mistakes={['Drawing profiles over periods that mix very different regimes.', 'Treating the POC as an exact price.', 'Forgetting that a profile shows where volume happened, not why.']} />

      <Quiz id="q-c2-4" questions={[
        { q: 'A breakout on heavy volume suggests…', options: ['Broad participation behind the move', 'A guaranteed trend', 'Nothing', 'A fake'], answer: 0, why: 'Heavy volume shows conviction, though not certainty.' },
        { q: 'VWAP is…', options: ['The highest price of the day', 'Cumulative (typical price × volume) ÷ cumulative volume', 'A 20-day average', 'RSI weighted by volume'], answer: 1, why: 'It is the volume-weighted average price since its anchor.' },
        { q: 'The point of control is…', options: ['The day\'s close', 'The price with the most traded volume in the profile', 'The highest high', 'A moving average'], answer: 1, why: 'POC marks the price of greatest volume.' },
        { q: 'The value area usually contains about…', options: ['10% of volume', '50% of volume', '70% of volume', '100% of volume'], answer: 2, why: 'By convention, about 70%.' },
        { q: 'Why is session VWAP not useful on a daily chart?', options: ['It is too slow', 'It resets every session, so each daily bar has its own', 'It needs indicators', 'It is illegal'], answer: 1, why: 'Use anchored VWAP for multi-day views.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- 2.5
export function C2L5() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.5" title="Sessions, key levels and what moves gold" level="Intermediate"
        intro={<>Price reacts to time (sessions and scheduled news) and to fundamentals. This lesson covers both, using gold as the example market.</>}
        objectives={['Know the main trading sessions in Stockholm time', 'Use previous day and week highs and lows as reference levels', 'Plan around scheduled economic events', 'Name the main drivers of the gold price']} />

      <Concept id="c2-5-sessions" level="Beginner" title="Trading sessions"
        definition={<p>Global markets trade in overlapping sessions: Asia, London and New York. In Stockholm (winter time) that is roughly Asia 01:00–09:00, London 09:00–18:00 and New York 14:00–23:00 for currency and gold markets. US stocks trade 15:30–22:00 Stockholm time.</p>}
        why={<p>Volume and volatility cluster in the London–New York overlap. Breakouts in thin hours fail more often.</p>}
        chart={<SessionsBar />}
        scenario={<p>Gold drifts in a tight range during Asian hours, breaks the Asian high in early London trading and makes its main move after US data at 14:30.</p>}
        exercise={<p>For one week, note which session started gold's biggest daily move (use your broker's intraday gold chart: Chartogram has daily data only).</p>}
        mistakes={['Forgetting daylight-saving time: the hours move in summer, and Europe and the US switch on different dates, so for a few weeks a year the overlap shifts by an hour.', 'Trading breakouts in thin hours.', 'Assuming every market has the same sessions.']} />

      <Concept id="c2-5-levels" level="Intermediate" title="Previous day and week highs and lows, round numbers"
        definition={<p>Yesterday's high and low, last week's high and low, and round numbers (every 50 dollars on gold) are levels many traders watch, so orders cluster there.</p>}
        why={<p>They give objective reference levels for intraday trading and targets, and they are where liquidity sweeps (Lesson 1.5) often happen.</p>}
        chart={<Fig k="sweep" />}
        scenario={<p>Gold trades just above last week's low, sweeps it by two dollars at the London open and closes back above. Traders who watch that level see a classic sweep.</p>}
        exercise={<p>Add yesterday's and last week's highs and lows to your daily chart routine for two weeks and record how price behaved at each.</p>}
        mistakes={['Drawing so many levels that every price is "at a level".', 'Ignoring which levels are recent and relevant.', 'Placing stops exactly at obvious levels.']} />

      <Concept id="c2-5-calendar" level="Intermediate" title="Scheduled events and the economic calendar"
        definition={<p>Scheduled releases move markets: US inflation (CPI), the US jobs report (NFP, usually the first Friday of the month at 14:30 Stockholm time) and US Federal Reserve rate decisions (FOMC, eight scheduled meetings a year). Company earnings move individual stocks.</p>}
        why={<p>Spreads widen and price can gap through stops around these events. Many traders avoid opening positions just before them.</p>}
        scenario={<p>A trader holds a gold position with a tight stop into the jobs report. Price spikes 30 dollars in a minute, fills the stop with slippage and then reverses.</p>}
        exercise={<p>Each Sunday, list the week's high-impact events and write your rule for each (for example "no new trades 30 minutes before and after NFP").</p>}
        mistakes={['Not checking the calendar.', 'Holding tight stops through major releases.', 'Assuming the first reaction to news is the final one.']} />

      <Concept id="c2-5-gold" level="Intermediate" title="What moves gold"
        definition={<ul className="ml-5 list-disc space-y-1"><li><b>US real interest rates</b> (yields minus inflation): higher real rates usually pressure gold, which pays no interest.</li><li><b>The US dollar</b>: a stronger dollar usually pressures gold, which is priced in dollars.</li><li><b>Central bank buying and geopolitical risk</b> tend to support gold.</li></ul>}
        why={<p>These drivers explain the larger trends that price structure shows on weekly and daily charts.</p>}
        chart={<Fig k="gold" />}
        scenario={<p>Over several months, falling real yields and central-bank buying coincide with a weekly uptrend in gold. Daily pullbacks happen when yields briefly rise after strong US data.</p>}
        exercise={<p>Write a weekly one-line macro note: direction of US real yields, the dollar and any big event. Compare it with gold's weekly structure.</p>}
        mistakes={['Treating these relationships as fixed: they can break for long periods.', 'Trading macro headlines on short timeframes.', 'Ignoring the price structure because the macro story sounds convincing.']} />

      <Quiz id="q-c2-5" questions={[
        { q: 'When is gold usually most active, in Stockholm time?', options: ['02:00–05:00', 'The London–New York overlap, about 14:00–18:00', 'Midnight', 'Weekends'], answer: 1, why: 'Liquidity and volatility peak when both centres are open.' },
        { q: 'NFP is…', options: ['A Fed meeting', 'The US jobs report, usually on the first Friday of the month', 'A gold auction', 'An indicator'], answer: 1, why: 'Non-farm payrolls, released monthly.' },
        { q: 'Higher US real interest rates usually…', options: ['Support gold', 'Pressure gold', 'Have no effect', 'Double gold'], answer: 1, why: 'Gold pays no interest, so holding it costs more when real rates rise.' },
        { q: 'How many scheduled FOMC meetings are there per year?', options: ['4', '8', '12', '52'], answer: 1, why: 'The Federal Reserve schedules eight meetings a year.' },
        { q: 'What is a sensible rule around major releases?', options: ['Double position size', 'Avoid opening trades just before them, or use wider stops', 'Ignore them', 'Only trade during them'], answer: 1, why: 'Spreads and gaps make tight stops unreliable.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- 2.6
export function C2L6() {
  return (
    <>
      <LessonHeader n="Module 2 · Lesson 2.6" title="Company basics for long-term investors" level="Beginner"
        intro={<>For long-term holdings, such as an ISK, the business matters more than the chart. A few numbers tell you a lot.</>}
        objectives={['Describe what a company sells and how it grows', 'Read P/E, net debt / EBITDA and return on equity', 'Write a one-page investment summary']} />

      <Origins title="Investing as business ownership" why="Why it matters: charts show the short-run votes; the business decides the long-run weight."
        quotes={[{ q: 'In the short run, the market is a voting machine but in the long run, it is a weighing machine.', who: 'Benjamin Graham, as recalled by Warren Buffett' }, { q: 'The investor\'s chief problem — and even his worst enemy — is likely to be himself.', who: <>Benjamin Graham, <em>The Intelligent Investor</em></> }]}>
        <p>Benjamin Graham's <em>Security Analysis</em> (1934, with David Dodd) and <em>The Intelligent Investor</em> (1949) taught investors to treat a share as part of a business and to insist on a margin of safety between price and value.</p>
      </Origins>

      <Concept id="c2-6-numbers" level="Beginner" title="Four numbers to check"
        definition={<ul className="ml-5 list-disc space-y-1"><li><b>Revenue and profit growth</b>: is the business growing, and is profit growing with it?</li><li><b>P/E</b> = share price ÷ earnings per share: what you pay for each unit of profit. Compare with the company's history and its peers.</li><li><b>Net debt / EBITDA</b>: years of operating profit needed to repay net debt. Lower is safer.</li><li><b>Return on equity (ROE)</b> = net profit ÷ shareholders' equity: how efficiently the business uses owners' money.</li></ul>}
        why={<p>These four cover growth, price, safety and quality. Together they stop you buying a weak business because its chart looks good.</p>}
        scenario={<p>Two industrial stocks both trade near their highs. One has a P/E of 13, growing profit and low debt; the other a P/E of 40, falling profit and net debt of four times EBITDA. The charts look the same; the businesses don't.</p>}
        exercise={<p>Pick one long-term holding. Write one page: what it sells, three-year revenue growth, P/E against its history, net debt / EBITDA, ROE, why you own it, and one thing that would make you sell.</p>}
        mistakes={['Comparing P/E across very different industries.', 'Ignoring debt in good times.', 'Owning a stock without a written reason.']} />

      <Quiz id="q-c2-6" questions={[
        { q: 'P/E is…', options: ['Profit ÷ equity', 'Share price ÷ earnings per share', 'Price ÷ revenue', 'Debt ÷ EBITDA'], answer: 1, why: 'Price paid per unit of earnings.' },
        { q: 'Net debt / EBITDA of 4 means…', options: ['Debt is 4% of profit', 'About four years of operating profit to repay net debt', 'The company has no debt', 'Revenue grew 4%'], answer: 1, why: 'It compares debt with yearly operating profit.' },
        { q: 'ROE measures…', options: ['Share price growth', 'Profit relative to shareholders\' equity', 'Dividend yield', 'Volatility'], answer: 1, why: 'Return on equity = net profit ÷ equity.' },
        { q: 'Graham\'s "margin of safety" means…', options: ['Using a stop loss', 'Paying clearly less than your estimate of value', 'Holding cash only', 'Diversifying into gold'], answer: 1, why: 'A gap between price and value protects against errors.' },
        { q: 'Two stocks have identical charts. What should decide a long-term holding?', options: ['The prettier chart', 'The business: growth, valuation, debt and returns', 'The ticker', 'Last week\'s move'], answer: 1, why: 'For long horizons, the business drives returns.' }
      ]} />

      <Sessions intro="Sessions to build Module 2 into a routine." items={[
        { n: '2.1', title: 'Structure first, then indicators', time: '45 min', steps: ['Pick a stock in Chartogram and write its weekly and daily structure without indicators.', 'Turn on EMA 20/50/200 and RSI.', 'Write where the indicators agreed with structure and where they didn\'t.'] },
        { n: '2.2', title: 'Volatility-based stops', time: '30 min', steps: ['Note ATR 14 for five stocks.', 'Express a 2% stop in ATR units for each.', 'Mark which stocks would need wider stops.'] },
        { n: '2.3', title: 'Sunday calendar note', time: '15 min, weekly', steps: ['List the week\'s high-impact events.', 'Write a rule for each.', 'Note the direction of real yields and the dollar.'] },
        { n: '2.4', title: 'Company one-pager', time: '45 min', steps: ['Pick one long-term holding.', 'Fill in growth, P/E, net debt / EBITDA and ROE.', 'Write why you own it and what would make you sell.'] }
      ]} />

      <Next items={[['Intermarket analysis', 'How gold, the dollar, bond yields and stock indices move together.'], ['Market regimes', 'Which indicators work in trending, ranging and volatile markets.'], ['Deeper company analysis', 'Cash-flow statements, return on capital and simple valuation models.']]} />
    </>
  )
}

export { Callout }
