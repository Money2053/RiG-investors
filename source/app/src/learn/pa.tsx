import JournalLink from '../academy/components/JournalLink'
import type { ReactNode } from 'react'
import { LessonHeader, Block, Callout, Section, Quiz } from '../academy/components/Learn'
import { PatternCatalog, BAR_PATTERNS, CANDLE_PATTERNS, CHART_PATTERNS } from './pa-patterns'
import { BarReader, ThreeBars, Scanner, StrategyBuilder, Journal, SpotAll } from './pa-widgets'

const T = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="my-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[15px]">
    <thead className="text-gray-500"><tr>{head.map(h => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-gray-200">{r.map((c, j) => <td key={j} className={`py-2 pr-3 align-top ${j === 0 ? 'font-semibold' : ''}`}>{c}</td>)}</tr>)}</tbody>
  </table></div>
)
const Src = () => <p className="mt-8 text-[13px] text-gray-500">Course topics follow Galen Woods, <i>How to Trade with Price Action: Kickstarter Edition</i> (2014). Lessons, charts and exercises are written for RiG Investors in our own words; read the original for the author's full explanations and chart examples.</p>
const half = (a: number, b: number) => BAR_PATTERNS.slice(a, b)

export function PA1() {
  return (<>
    <LessonHeader n="Price Action · Lesson 1" title="What price action trading is" level="Beginner"
      intro={<>Price action trading means reading how price moves, bar by bar, to anticipate where it will go next, and trading on that. It is a branch of technical analysis that puts price itself first.</>}
      objectives={['Define price action trading and how it differs from indicator trading', 'Trace its roots from Dow Theory to candlesticks', 'Name the core concepts: patterns, swings, levels, trend lines']} />
    <Section title="Where it comes from">
      <T head={['Era', 'Idea', 'What it added']} rows={[
        ['Around 1900', 'Dow Theory', 'Price discounts everything: all known information is already in the price, so studying the chart is worthwhile. Trends move in swings.'],
        ['1930s onward', 'Chart patterns', 'Recurring shapes such as head and shoulders and triangles (Schabacker, then Edwards and Magee).'],
        ['Later decades', 'Short-term bar patterns', 'Inside bars, NR7, key reversals: small patterns for timing.'],
        ['1991', 'Candlesticks in the West', 'Steve Nison introduced Japanese candlesticks; they became the most popular chart type for price action.'],
        ['Today', 'Bar-by-bar reading', 'Floor-trader and tape-reading ideas organised into a full method, notably in Al Brooks\' books.']
      ]} />
    </Section>
    <Section title="The core concepts">
      <div className="grid gap-3 sm:grid-cols-2">{[
        ['Price patterns', 'Bar, candlestick and chart patterns. In the right context they become trading setups.'],
        ['Market swings', 'Higher highs and higher lows mean up; lower highs and lower lows mean down.'],
        ['Support and resistance', 'Levels projected from earlier swings, where price is likely to react. Finding good ones is central to the method.'],
        ['Trend lines and channels', 'Lines through swing lows (uptrend) or highs (downtrend); a parallel line makes a channel.']
      ].map(([a, b]) => <Block key={a} label={a}><p>{b}</p></Block>)}</div>
    </Section>
    <Section title="Three ways to practise it">
      <T head={['Approach', 'What is on the chart']} rows={[
        ['Pure price action', 'Nothing but price: patterns, swings and levels'],
        ['Price action with volume', 'Volume should grow in the trend\'s direction and shrink against it (a Dow Theory idea, extended by Wyckoff into volume spread analysis)'],
        ['Price action with indicators', 'Usually a moving average, for trend and as a moving support or resistance (Al Brooks uses a 20-period EMA)']
      ]} />
      <Callout title="The standard recipe">A bullish pattern at support for a long trade, or a bearish pattern at resistance for a short. The rest of this course fills in each part of that sentence.</Callout>
    </Section>
    <Quiz id="q-pa-1" questions={[
      { q: 'Price action trading is…', options: ['Trading only with indicators', 'Reading past and current price movement to anticipate future movement', 'Trading on news only', 'A type of fundamental analysis'], answer: 1, why: 'It is a branch of technical analysis focused on price itself.' },
      { q: 'Which Dow Theory idea justifies studying charts?', options: ['Price discounts everything', 'Dividends matter most', 'Markets never trend', 'Volume is irrelevant'], answer: 0, why: 'If price reflects all known information, the chart is worth studying.' },
      { q: 'Who introduced Japanese candlesticks to the West?', options: ['Charles Dow', 'Steve Nison', 'Al Brooks', 'Thomas Bulkowski'], answer: 1, why: 'In his 1991 book.' },
      { q: 'The standard price action approach to a long trade is…', options: ['Any bullish pattern anywhere', 'A bullish pattern at support', 'A bearish pattern at support', 'Buying every gap'], answer: 1, why: 'Pattern plus location.' },
      { q: 'Which indicator do price action traders use most?', options: ['Stochastic', 'The moving average', 'Parabolic SAR', 'None ever'], answer: 1, why: 'It shows trend and acts as moving support/resistance.' }
    ]} />
    <Src />
  </>)
}

export function PA2() {
  return (<>
    <LessonHeader n="Price Action · Lesson 2" title="Reading one bar" level="Beginner"
      intro={<>Four prices (open, high, low, close) make a bar. Once it closes, it tells you four more things: its range, its body and its two shadows. Learn to read those, and the names of patterns matter much less.</>}
      objectives={['Read range as volatility', 'Read the body as direction and strength', 'Read the shadows as selling and buying pressure']} />
    <T head={['Part', 'Measured as', 'Tells you']} rows={[
      ['Range', 'High − low', 'How far the market travelled: quiet or wild'],
      ['Body', 'Close − open', 'Who won the session and by how much. A full-range body is total control; no body (a doji) is indecision'],
      ['Upper shadow', 'High − the higher of open and close', 'Selling pressure: where price went but could not stay'],
      ['Lower shadow', 'The lower of open and close − low', 'Buying pressure: where sellers pushed but buyers pushed back']
    ]} />
    <BarReader />
    <Quiz id="q-pa-2" questions={[
      { q: 'A long upper shadow shows…', options: ['Buying pressure', 'Selling pressure', 'Low volume', 'A gap'], answer: 1, why: 'Price rose there but sellers pushed it back.' },
      { q: 'A bar closes above its open. It is…', options: ['Bearish', 'Bullish', 'Neutral', 'An inside bar'], answer: 1, why: 'Regardless of what happened in between.' },
      { q: 'What does the range of a bar measure?', options: ['Direction', 'Volatility', 'Volume', 'Trend'], answer: 1, why: 'How far price travelled in that period.' },
      { q: 'A bar with almost no body is…', options: ['A marubozu', 'A doji: indecision', 'Always bullish', 'A gap'], answer: 1, why: 'Open and close nearly equal.' }
    ]} />
    <Src />
  </>)
}

export function PA3() {
  return (<>
    <LessonHeader n="Price Action · Lesson 3" title="Two and three bars: context, tests and expectations" level="Beginner"
      intro={<>A single bar has no context. The bar before it gives you a benchmark; the bar after it tells you whether your expectation was right. Failed expectations are among the most useful signals there are.</>}
      objectives={['Compare a bar with the one before it', 'Read tests of the previous bar\'s high and low', 'Form an expectation and trade its failure']} />
    <Section title="Two bars: context and testing">
      <Block label="Context" tone="blue"><p>Is this bar's range wider or narrower than the last? Are its shadows getting longer? Comparing with the previous bar turns vague words like "wide" into something you can judge.</p></Block>
      <Block label="Testing"><p>Each bar's high and low are small support and resistance levels. Watch what happens when the next bar tests them: rises above the high and is rejected (bearish), breaks the low and keeps going (bearish), breaks the low and then closes higher (bullish).</p></Block>
    </Section>
    <Section title="Three bars: expectations">
      <p className="text-[16px] leading-relaxed">Assume the market has <b>inertia</b>: strength tends to follow strength. Two strong down bars set a bearish expectation. If the third bar continues down, the read is confirmed. If it turns up strongly instead, the bearish expectation has <b>failed</b>, and that failure is a bullish setup. Familiar patterns like the morning star and the pin bar are exactly this.</p>
    </Section>
    <ThreeBars />
    <Callout title="Names come second">Once you read bars this way you can spot setups without memorising dozens of labels. The names are useful mainly for talking to other traders.</Callout>
    <Quiz id="q-pa-3" questions={[
      { q: 'Why look at the previous bar?', options: ['It gives context to judge range, body and shadows', 'It is always opposite', 'Only for volume', 'It isn\'t needed'], answer: 0, why: 'One bar alone has nothing to compare with.' },
      { q: 'A bar breaks the previous low, then closes higher. The test was…', options: ['Bearish', 'Bullish', 'Neutral', 'Invalid'], answer: 1, why: 'The break of the low was rejected.' },
      { q: 'Two strong bearish bars, then a strong bullish third bar. What happened?', options: ['The bearish expectation failed: a bullish setup', 'Confirmation of the fall', 'Nothing', 'A doji'], answer: 0, why: 'A failed expectation points the other way.' },
      { q: 'The "inertia" assumption says…', options: ['Markets always reverse', 'Strength tends to follow strength', 'Bars alternate colours', 'Volume leads price'], answer: 1, why: 'Bullishness should follow bullishness; when it doesn\'t, take note.' }
    ]} />
    <Src />
  </>)
}

export function PA4() {
  return (<>
    <LessonHeader n="Price Action · Lesson 4" title="Reversal bar patterns" level="Intermediate"
      intro={<>Seven short patterns that time the end of a move. All of them share one idea: a thrust in one direction that is clearly rejected.</>}
      objectives={['Recognise the seven reversal bar patterns', 'Know the entry for each', 'Place the logical stop']} />
    <PatternCatalog list={half(0, 7)} title="Reversal bar patterns" />
    <T head={['Pattern', 'Bars', 'Key condition', 'Entry']} rows={[
      ['Reversal bar', '1', 'Breaks the previous low, closes above the previous close', 'Above its high, with the trend'],
      ['Key reversal bar', '1', 'Gaps below the previous low, closes above the previous high', 'Above its high'],
      ['Exhaustion bar', '1', 'Gaps with the trend, closes the other way, gap unfilled', 'Above its high'],
      ['Pin bar', '1', 'A long tail rejected from a level', 'Above its high'],
      ['Two-bar reversal', '2', 'Strong bar, then strong opposite bar', 'Above the pattern high'],
      ['Three-bar reversal', '3', 'Third bar closes beyond bar 2\'s extreme', 'Above bar 3'],
      ['Three-bar pullback', '3+1', 'Three bars against the trend', 'Above the next with-trend bar']
    ]} />
    <Callout title="Trapped traders">The pin bar shows the logic behind most reversals: traders who acted on the break are now wrong and must exit, which adds fuel to the move the other way.</Callout>
    <Quiz id="q-pa-4" questions={[
      { q: 'A bullish key reversal bar…', options: ['Opens below the previous low and closes above the previous high', 'Has a long upper tail', 'Stays inside the previous bar', 'Has the smallest range of 7'], answer: 0, why: 'A violent rejection of a down gap.' },
      { q: 'Why are key reversals mostly found on daily charts and above?', options: ['They need a gap, and gaps are rare intraday', 'Rules forbid them intraday', 'Volume is higher', 'They aren\'t'], answer: 0, why: 'The pattern opens with a gap.' },
      { q: 'Which reversal pattern is the most conservative?', options: ['Pin bar', 'Three-bar reversal', 'Exhaustion bar', 'Reversal bar'], answer: 1, why: 'It waits for a third bar to confirm.' },
      { q: 'In a bull trend, after three bearish bars, the entry is…', options: ['Sell immediately', 'Buy above the next bullish bar', 'Buy at the open', 'Wait for 10 bars'], answer: 1, why: 'The three-bar pullback.' },
      { q: 'Where is the logical stop for a bullish pin bar?', options: ['Above its high', 'Below the tip of its tail', 'At the open', 'No stop'], answer: 1, why: 'Beyond the pattern\'s extreme.' }
    ]} />
    <Src />
  </>)
}

export function PA5() {
  return (<>
    <LessonHeader n="Price Action · Lesson 5" title="Volatility bar patterns" level="Intermediate"
      intro={<>Markets alternate between quiet and active phases. Three patterns mark those changes: the inside bar and NR7 for contraction, the outside bar for expansion.</>}
      objectives={['Recognise inside, outside and NR7 bars', 'Choose between breakout, trend-only and failure trades', 'Combine patterns into hybrids']} />
    <PatternCatalog list={half(7, 10)} title="Volatility bar patterns" />
    <Section title="Hybrids">
      <p className="text-[16px] leading-relaxed">Patterns combine. An <b>ID/NR4</b> is an inside bar that is also the narrowest of the last four bars. A reversal bar can end a three-bar pullback. A two-bar reversal can have an inside bar as its second bar. Combinations stack the evidence, but bar patterns on their own never create an edge: the market context does.</p>
    </Section>
    <Quiz id="q-pa-5" questions={[
      { q: 'An inside bar has…', options: ['A higher high and lower low', 'A lower high and higher low than the bar before', 'The widest range of 7', 'A gap'], answer: 1, why: 'It sits entirely inside the previous bar.' },
      { q: 'What is the NR7 condition?', options: ['Seven bullish bars', 'The last bar has the narrowest range of the last seven', 'Seven-day high', 'RSI below 7'], answer: 1, why: 'A stronger sign of contraction than an inside bar.' },
      { q: 'An outside bar mainly tells you…', options: ['Who won', 'That volatility expanded', 'That volume fell', 'That the trend ended'], answer: 1, why: 'Both sides were active; the winner is often unclear.' },
      { q: 'Which is NOT one of the three inside-bar approaches?', options: ['Bracket both sides', 'Trade only with the trend', 'Trade a failed breakout', 'Buy every inside bar at market'], answer: 3, why: 'The first three are the standard methods.' }
    ]} />
    <Src />
  </>)
}

export function PA6() {
  return (<>
    <LessonHeader n="Price Action · Lesson 6" title="Candlestick patterns, part 1: sentiment and two-candle reversals" level="Intermediate"
      intro={<>Candlesticks add one thing bar charts ignore: the body, the distance from open to close. Comparing bodies is what most candlestick patterns are about.</>}
      objectives={['Place any candle between a doji and a marubozu', 'Recognise harami, engulfing and piercing line / dark cloud cover', 'Know which are strong and which are muted']} />
    <PatternCatalog list={CANDLE_PATTERNS.slice(0, 5)} title="Sentiment and two-candle patterns" />
    <Callout title="Strength scale">The doji (no body) and the marubozu (all body) are the two ends of a scale. Place any candle on it to judge how strong the session was before you look for patterns.</Callout>
    <Quiz id="q-pa-6" questions={[
      { q: 'A harami\'s second body is…', options: ['Larger than the first', 'Entirely inside the first body', 'A gap away', 'Always red'], answer: 1, why: '"Harami" refers to the small candle inside the large one.' },
      { q: 'Which is the stronger reversal: harami or engulfing?', options: ['Harami', 'Engulfing', 'Equal', 'Neither reverses'], answer: 1, why: 'Engulfing shows a full change of control.' },
      { q: 'A piercing line\'s second candle must close…', options: ['Above the first candle\'s midpoint', 'Below the first low', 'Exactly at the first open', 'Anywhere'], answer: 0, why: 'And it opens below the first candle\'s low.' },
      { q: 'With no trend to reverse, a doji suggests…', options: ['A strong buy', 'Standing aside', 'A sell', 'Doubling size'], answer: 1, why: 'Indecision in a sideways market is not a signal.' }
    ]} />
    <Src />
  </>)
}

export function PA7() {
  return (<>
    <LessonHeader n="Price Action · Lesson 7" title="Candlestick patterns, part 2: one- and three-candle patterns" level="Intermediate"
      intro={<>The same shape can mean opposite things depending on where it appears. Location first, then the pattern.</>}
      objectives={['Tell a hammer from a hanging man, and an inverted hammer from a shooting star', 'Read stars, soldiers and crows', 'Use the hikkake to trade trapped traders', 'Match candlestick patterns to bar patterns']} />
    <PatternCatalog list={CANDLE_PATTERNS.slice(5)} title="One- and three-candle patterns" />
    <Section title="Candlesticks and bar patterns are relatives">
      <T head={['Candlestick pattern', 'Bar pattern cousin']} rows={[
        ['Harami', 'Inside bar'], ['Engulfing', 'Outside bar'], ['Hammer / Shooting star', 'Pin bar'], ['Piercing line / Dark cloud cover', 'Two-bar reversal'], ['Morning star / Evening star', 'Three-bar reversal'], ['Three white soldiers / Three black crows', 'Three-bar pullback']
      ]} />
      <Callout title="Test it yourself">Candlestick trading rules vary between authors. Start with one pattern, learn what it is really saying, and judge it on your own observation and testing.</Callout>
    </Section>
    <Quiz id="q-pa-7" questions={[
      { q: 'The same shape after a long rise is called…', options: ['Hammer', 'Hanging man', 'Doji', 'Marubozu'], answer: 1, why: 'A hammer after a fall; a hanging man after a rise.' },
      { q: 'Which needs bearish confirmation before shorting?', options: ['Shooting star', 'Hanging man', 'Three black crows', 'Evening star'], answer: 1, why: 'Wait for the market to fall after it.' },
      { q: 'A morning star\'s middle candle…', options: ['Is a large green candle', 'Is a small body that gaps away from the first body', 'Engulfs the first', 'Has no shadows'], answer: 1, why: 'The "star" shows hesitation.' },
      { q: 'A hikkake is built on…', options: ['A failed breakout of an inside bar', 'Three gaps', 'A doji', 'Volume'], answer: 0, why: 'Inside-bar breakout traders get trapped.' },
      { q: 'Which bar pattern matches the engulfing candlestick?', options: ['Inside bar', 'Outside bar', 'NR7', 'Pin bar'], answer: 1, why: 'Both cover the previous candle.' }
    ]} />
    <Src />
  </>)
}

export function PA8() {
  return (<>
    <LessonHeader n="Price Action · Lesson 8" title="Reversal chart patterns" level="Intermediate"
      intro={<>Five larger patterns that mark the end of a trend. Each starts as an attempt to continue the trend; the reversal is confirmed only when that attempt fails. Most reversal patterns fail, especially in strong trends, so trade them carefully.</>}
      objectives={['Recognise five reversal chart patterns', 'Know the confirmation and measured target for each', 'Remember that a reversal pattern needs a trend to reverse']} />
    <PatternCatalog list={CHART_PATTERNS.slice(0, 5)} title="Reversal chart patterns" />
    <T head={['Pattern', 'Confirmation', 'Target']} rows={[
      ['Head and shoulders', 'Break of the neckline', 'Head-to-neckline distance from the break'],
      ['Double / triple bottom or top', 'Break of the line through the middle swing(s)', 'Pattern height from the break'],
      ['Rounding bottom / top', 'Close beyond the pattern\'s high / low', 'Pattern height from the break'],
      ['Island reversal', 'The second gap', 'Island height from the breakaway point']
    ]} />
    <Quiz id="q-pa-8" questions={[
      { q: 'Should you look for a double bottom in a sideways market?', options: ['Yes', 'No: it needs a downtrend to reverse', 'Only on Fridays', 'Only with RSI'], answer: 1, why: 'A reversal pattern needs a trend.' },
      { q: 'An island reversal has…', options: ['One gap', 'A gap before and a gap after, overlapping in price', 'No gaps', 'Three peaks'], answer: 1, why: 'Exhaustion gap in, breakaway gap out.' },
      { q: 'Where are rounding bottoms most often found?', options: ['1-minute charts', 'Weekly charts', 'Only in forex', 'Never'], answer: 1, why: 'They take a long time to form.' },
      { q: 'How should volume behave on a neckline break?', options: ['Fall', 'Rise', 'Not matter', 'Be zero'], answer: 1, why: 'Rising volume supports the break.' },
      { q: 'Triple bottom: the two middle highs differ. Where can resistance be drawn?', options: ['Only the lower one', 'The higher one, the second one, or between them', 'At the lowest low', 'Nowhere'], answer: 1, why: 'All three are reasonable choices.' }
    ]} />
    <Src />
  </>)
}

export function PA9() {
  return (<>
    <LessonHeader n="Price Action · Lesson 9" title="Continuation chart patterns" level="Intermediate"
      intro={<>When a trend pauses, draw one line above the pullback and one below it. How those two lines relate tells you which continuation pattern you are looking at.</>}
      objectives={['Classify a pullback by its two boundary lines', 'Know each pattern\'s breakout entry and target', 'Understand why textbook examples look better than reality']} />
    <PatternCatalog list={CHART_PATTERNS.slice(5)} title="Continuation chart patterns" />
    <T head={['The two lines…', 'Pattern']} rows={[
      ['Both horizontal', 'Rectangle'], ['Converge, both sloping against the trend', 'Wedge'], ['One flat, one sloping, or both converging symmetrically', 'Triangle'], ['Parallel, sloping against a sharp pole', 'Flag'], ['A rounded base, then a small pullback', 'Cup and handle']
    ]} />
    <Callout title="Chart patterns fail">Most published examples are textbook cases, so targets seem to be hit every time. They aren't. Thomas Bulkowski's <i>Encyclopedia of Chart Patterns</i> gives real success statistics. Traders also draw the same pattern differently (wicks or bodies, which swings). Combine patterns with volume, short-term setups and other levels rather than trading them alone.</Callout>
    <Quiz id="q-pa-9" questions={[
      { q: 'Two horizontal lines around a pullback form a…', options: ['Wedge', 'Rectangle', 'Flag', 'Cup'], answer: 1, why: 'A rectangle continues the earlier trend.' },
      { q: 'A falling wedge in an uptrend is…', options: ['Bearish', 'Bullish', 'Neutral', 'A reversal only'], answer: 1, why: 'The pullback is losing energy.' },
      { q: 'How is the flag target measured?', options: ['Flag height from the breakout', 'Pole height from the flag\'s lowest point (bull flag)', 'Twice the flag', 'From the open'], answer: 1, why: 'The flag is the exception to "height from the breakout".' },
      { q: 'A symmetrical triangle\'s direction depends on…', options: ['Nothing', 'The trend it forms in', 'Volume only', 'The day of week'], answer: 1, why: 'It usually continues the prevailing trend.' },
      { q: 'What should volume do inside a triangle?', options: ['Rise', 'Shrink, then rise on the breakout', 'Stay flat', 'Disappear'], answer: 1, why: 'Contraction, then participation on the break.' }
    ]} />
    <Src />
  </>)
}

export function PA10() {
  return (<>
    <LessonHeader n="Price Action · Lesson 10" title="Building a strategy: bias, setup and exit" level="Advanced"
      intro={<>A pattern is not a strategy. Buying every pin bar you see is a recipe for losses. A strategy must answer three questions: which way is the market biased, what is the setup, and how do you exit?</>}
      objectives={['Read the market bias with five tools', 'Explain why a setup exists: risk control', 'Choose stops and targets: pattern stop, nearest level, measured move']} />
    <Section title="1. Market bias is the edge">
      <p className="text-[16px] leading-relaxed">In a strongly bearish market, even crude bearish signals tend to work and bullish ones tend to fail. The bias matters far more than the exact pattern. The hard part is reading it in real time, not in hindsight.</p>
      <T head={['Bias tool', 'Bullish when…']} rows={[
        ['Higher timeframe', 'The higher-timeframe trend is up'],
        ['Market structure', 'Swings make higher highs and higher lows'],
        ['Trend lines', 'An up-sloping trend line holds; a decisive break warns of a change'],
        ['Support and resistance', 'Support levels keep holding'],
        ['Volume', 'Volume rises on up moves and dries up on pullbacks']
      ]} />
    </Section>
    <Section title="2. Why use a setup at all?">
      <p className="text-[16px] leading-relaxed">You could just buy when you turn bullish and sell when you change your mind, but the loss between entry and realising you were wrong can be huge. A setup gives you a precise entry and a <b>natural stop</b>: the far end of the pattern. The setup's job is <b>risk control</b>.</p>
    </Section>
    <Section title="3. Exits">
      <T head={['Exit', 'How']} rows={[
        ['Pattern stop', 'Beyond the pattern\'s extreme: below a bullish pattern, above a bearish one'],
        ['Nearest support or resistance', 'The highest-probability target; farther levels pay more but are hit less often'],
        ['Measured move', 'When price is in new territory: project the length of the last clear impulse swing (a 100% Fibonacci extension). Smaller percentages give more conservative targets']
      ]} />
    </Section>
    <StrategyBuilder />
    <Quiz id="q-pa-10" questions={[
      { q: 'What gives a price action strategy most of its edge?', options: ['The exact pattern', 'The market bias', 'The chart colours', 'The broker'], answer: 1, why: 'With the bias right, many patterns work.' },
      { q: 'What is the main purpose of a trading setup?', options: ['Prediction', 'Risk control: a precise entry and a natural stop', 'Entertainment', 'Taxes'], answer: 1, why: 'It limits the cost of being wrong.' },
      { q: 'Which target is hit most often?', options: ['The nearest opposing level', 'A level far away', 'A 300% extension', 'None'], answer: 0, why: 'Farther targets are hit less often.' },
      { q: 'A measured move projects…', options: ['The last impulse swing\'s length', 'The average volume', 'The RSI', 'Yesterday\'s range'], answer: 0, why: 'Useful when there are no nearby levels.' }
    ]} />
    <Src />
  </>)
}

export function PA11() {
  return (<>
    <LessonHeader n="Price Action · Lesson 11" title="Support, resistance and channels" level="Intermediate"
      intro={<>Support and resistance are zones where the balance of demand and supply tends to switch. Mark them before every trade. Channels extend the idea to trends.</>}
      objectives={['Find levels in six ways', 'Use levels for direction, filtering, entries and exits', 'Trade a channel four ways']} />
    <Section title="Six ways to find levels">
      <T head={['Source', 'Why it works']} rows={[
        ['Swing highs and lows', 'Earlier turning points; focus on the major ones'],
        ['Congestion areas', 'Traders spent a long time there and hold positions and memories'],
        ['Psychological numbers', 'Round numbers and 52-week highs and lows attract orders and attention'],
        ['Moving averages', 'Moving support and resistance, best in trends'],
        ['Fibonacci retracements', '23.6%, 38.2%, 50%, 61.8% of a major swing'],
        ['Higher timeframe', 'Mark weekly levels and use them on the daily chart, to keep only the important ones']
      ]} />
      <Block label="Flips" tone="green"><p>When price breaks through support, power has shifted to sellers and the old support often becomes resistance, and the reverse. This works whichever method you used to find the level.</p></Block>
    </Section>
    <Section title="Four uses in a strategy">
      <T head={['Use', 'How']} rows={[
        ['Direction', 'Support keeps holding: favour longs. Resistance keeps holding: favour shorts'],
        ['Filter', 'A buy signal right under major resistance: wait for a clear break first'],
        ['Entries', 'Bullish signals at support, bearish signals at resistance'],
        ['Exits', 'Even minor levels make good targets and stop points; for day traders, the previous session\'s high and low']
      ]} />
    </Section>
    <Section title="Four ways to trade a channel">
      <T head={['Way', 'When', 'Note']} rows={[
        ['Trend', 'The channel slopes at a healthy angle', 'Enter on pullbacks to the trend line; the opposite line is the target'],
        ['Reversal', 'Price overshoots the channel line and is rejected', 'Low probability: only against a steep channel that runs against the higher-timeframe trend'],
        ['Range', 'The channel is horizontal', 'Sell near the top, buy near the bottom (Bollinger Bands can act as the channel)'],
        ['Breakout', 'Price leaves the channel with force', 'Look for higher volume and an above-average bar range']
      ]} />
      <Callout title="Avoid overtrading">Channels offer all four trade types at once, which tempts traders to flip between them every few minutes. Draw a larger channel for context and only trade in its direction.</Callout>
    </Section>
    <Quiz id="q-pa-11" questions={[
      { q: 'Why are support and resistance zones, not exact lines?', options: ['Charts are imprecise', 'The supply-demand balance shifts over a range of prices', 'Rules say so', 'They aren\'t'], answer: 1, why: 'Lines are a convenient shorthand for zones.' },
      { q: 'Your strategy says buy, but price is just under major resistance. Best approach?', options: ['Buy anyway at full size', 'Wait for a clear break, then enter on a pullback', 'Sell', 'Ignore levels'], answer: 1, why: 'Levels filter out low-quality trades.' },
      { q: 'A channel reversal trade is best when…', options: ['The channel is shallow and with the higher trend', 'The channel is steep and against the higher-timeframe trend', 'Always', 'Never'], answer: 1, why: 'Steep counter-trend channels are unsustainable.' },
      { q: 'What makes a channel breakout more believable?', options: ['Lower volume', 'Higher volume and a wide breakout bar', 'A doji', 'Friday'], answer: 1, why: 'Participation and range confirm it.' }
    ]} />
    <Src />
  </>)
}

export function PA12() {
  return (<>
    <LessonHeader n="Price Action · Lesson 12" title="Records, real charts and final assessment" level="Advanced"
      intro={<>Discretionary traders improve only if they record their reads before they know the outcome. Then put everything together on real charts.</>}
      objectives={['Keep ex-ante records of your price action reads', 'Test whether your discretion adds value', 'Find patterns on real stocks and pass the final assessment']} />
      <JournalLink />
    <Section title="Recording price action and discretion">
      <Block label="Record the read, not only the trade" tone="blue"><p>Write a running commentary of what price is doing and what you expect, whether or not you trade. Over time these notes become your rules (for example: "after several doji-like bars, stand aside"), and they show how well you really read price in real time.</p></Block>
      <Block label="Mechanical or discretionary?"><p>Label each trade before it ends: did it follow your rules exactly, or did you bend them? After enough trades, compare the two groups. If discretionary trades do worse, your "intuition" is really a discipline problem.</p></Block>
      <Block label="Ex-ante versus ex-post" tone="red"><p>An expectation written before the outcome can be proven wrong. One written afterwards can't: you'll remember the winners and forget what you expected on the losers. Hindsight bias makes every old chart look easy.</p></Block>
    </Section>
    <Journal />
    <Scanner />
    <SpotAll pool={[...BAR_PATTERNS, ...CANDLE_PATTERNS, ...CHART_PATTERNS]} />
    <Quiz id="q-pa-final" title="Final quiz" questions={[
      { q: 'What does a long lower shadow show?', options: ['Selling pressure', 'Buying pressure', 'Low volatility', 'A gap'], answer: 1, why: 'Buyers rejected lower prices.' },
      { q: 'Which is a volatility contraction pattern?', options: ['Outside bar', 'NR7', 'Marubozu', 'Key reversal'], answer: 1, why: 'Narrowest range of seven bars.' },
      { q: 'Hammer and hanging man differ by…', options: ['Shape', 'Location: after a fall versus after a rise', 'Colour', 'Volume'], answer: 1, why: 'Same shape, opposite context.' },
      { q: 'The flag target is…', options: ['Pole height from the flag\'s low', 'Flag height', 'Twice the pole', 'Prior high'], answer: 0, why: 'The flag is measured differently from other patterns.' },
      { q: 'What should a complete strategy define?', options: ['A pattern only', 'Bias, setup and exit', 'Indicators only', 'A broker'], answer: 1, why: 'Patterns are only one part.' },
      { q: 'Why record expectations before the outcome?', options: ['It is faster', 'To avoid hindsight bias', 'For taxes', 'Brokers require it'], answer: 1, why: 'Ex-ante records can prove you wrong.' },
      { q: 'A bullish pin bar appears far from any support, in a downtrend. It is…', options: ['A high-quality long', 'Weak evidence: wrong location and against the bias', 'A sell signal', 'An inside bar'], answer: 1, why: 'Pattern plus location plus bias.' },
      { q: 'Old resistance after a breakout often becomes…', options: ['Support', 'Irrelevant', 'A gap', 'A target below'], answer: 0, why: 'A flip.' }
    ]} />
    <Src />
  </>)
}
