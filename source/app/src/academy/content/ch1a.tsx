import MiniChart from '../components/MiniChart'
import { Concept, LessonHeader, Quiz, Callout } from '../components/Learn'
import { ConditionExplorer, SwingSpotter, PivotLengthExplorer, StructureExercise, RealStructure, Shapes, EX } from '../components/Exercises'
import { structureAnn } from '../lib/annotate'
import { legs, randomMarket } from '../lib/scenarios'
import * as S from './shapes'
import { Origins } from './kit'
import { UP, DOWN, AMBER, BLUE } from '../components/MiniChart'

const ann = (d: ReturnType<typeof EX.up>, len = 3, o = {}) => structureAnn(d, len, o).ann

// ---------------------------------------------------------------- Lesson 1
export function Lesson1() {
  const trendRangeReversal = legs(100, [[5, 110], [3, 106], [5, 116], [3, 112], [4, 119], [3, 115.5], [3, 119.4], [3, 115.8], [3, 119], [5, 109], [3, 112], [5, 103]], 5, 0.3)
  const momentum = legs(100, [[3, 112], [3, 108], [4, 116], [4, 112.5], [5, 118], [5, 115.5], [6, 119]], 6, 0.2)
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.1" title="Understanding market behaviour" level="Beginner"
        intro={<>Price tells the story. Indicators only help interpret it. Before you can read direction, you need to know why price moves at all: buyers and sellers meeting in an auction.</>}
        objectives={['Explain how buyers and sellers move price', 'Describe supply and demand using only a chart', 'Name the three market states and why each happens', 'Separate direction from momentum', 'Explain why liquidity gathers at obvious price levels']} />

      <Origins title="From rice markets to Dow Theory" why="Why it matters: structure repeats because human behaviour repeats. Charts show the short-run votes; Module 2 adds context, and later modules turn reading into rules."
        quotes={[{ q: 'There is nothing new in Wall Street. There can\'t be because speculation is as old as the hills. Whatever happens in the stock market today has happened before and will happen again.', who: <>Jesse Livermore, in Edwin Lefèvre, <em>Reminiscences of a Stock Operator</em> (1923)</> }]}>
        <p>Reading price is the oldest skill in trading. In the 1700s, Osaka rice merchant Munehisa Homma studied how traders' fear and greed showed in prices, work later credited as the start of candlestick charting; Steve Nison brought candlesticks to Western traders in 1991.</p>
        <p>Around 1900, Charles Dow, co-founder of The Wall Street Journal, described trends as series of rising or falling peaks and troughs, the HH, HL, LH and LL of this module. In the 1930s Richard Wyckoff explained ranges as places where large players build or unload positions before the next move.</p>
      </Origins>

      <Concept id="l1-auction" level="Beginner" title="What drives price movement"
        definition={<p>A market is a continuous auction. Price moves when one side is more urgent than the other: buyers who must buy now lift the price to reach sellers, and sellers who must sell now push it down to reach buyers. Every trade has a buyer and a seller; what moves price is <b>who is more aggressive</b>, not who is more numerous.</p>}
        why={<p>If you think of candles as a record of that auction, a chart becomes readable: a large bullish candle means buyers kept paying higher prices for the whole period; a long wick means one side pushed and the other side overwhelmed it.</p>}
        chart={<MiniChart candles={EX.up()} ann={{}} height={260} title="Each candle is one period of the auction. Buyers were more urgent here." />}
        scenario={<p>A company reports better-than-expected earnings before the open. Buyers who want the stock now find few sellers at yesterday's price, so they bid higher. The stock opens with a gap up and keeps rising until enough holders are willing to sell.</p>}
        exercise={<p>Open any stock in Chartogram on the daily chart. Pick the five largest candles of the last three months and write, for each, whether buyers or sellers were more aggressive and what you think the news or event was.</p>}
        mistakes={['Thinking "more buyers than sellers" moves price. The number of shares bought and sold is always equal; urgency moves price.', 'Reading a single candle without asking which side was in control over the whole period.', 'Assuming news alone moves price. The reaction depends on what was already expected.']} />

      <Concept id="l1-supply-demand" level="Beginner" title="Supply and demand through price"
        definition={<p><b>Demand</b> is buying interest at a price; <b>supply</b> is selling interest. You can't see the orders, but price shows where one side overwhelmed the other: a sharp rally away from an area means demand was far larger than supply there, and a sharp drop means the opposite.</p>}
        why={<p>Areas where price left quickly often matter again. Orders that weren't filled the first time may still be waiting, so price often reacts when it returns.</p>}
        chart={<MiniChart candles={S.supplyDemand().candles} ann={S.supplyDemand().ann} height={260} title="Price based quietly, then left fast: that base is a demand area." />}
        scenario={<p>A stock trades sideways at 101–103 for two days, then jumps to 110 in three sessions. Weeks later it pulls back to 103 and bounces. Traders call 101–103 a demand area: buyers who missed the first move were waiting there.</p>}
        exercise={<p>On a real daily chart, find two places where price left an area with three or more strong candles in a row. Mark each starting area as a box. Check whether price reacted when it came back.</p>}
        mistakes={['Drawing zones everywhere. Only areas that price left with force are meaningful.', 'Expecting a zone to hold forever. Each return uses up some of the waiting orders.', 'Treating a zone as an exact price instead of an area.']} />

      <Concept id="l1-states" level="Beginner" title="Trends, ranges and reversals"
        definition={<p>Markets alternate between three states. A <b>trend</b> is a lasting imbalance, so price keeps moving in one direction. A <b>range</b> is balance, so price moves between a ceiling and a floor. A <b>reversal</b> is the change from one imbalance to the other.</p>}
        why={<p>Your approach depends on the state. In a trend you follow the direction. In a range you either wait or trade the edges. Misreading the state is a common cause of losing trades.</p>}
        chart={<MiniChart candles={trendRangeReversal} ann={{ shade: [{ from: 0, to: 18, color: 'rgba(22,163,74,0.07)', text: 'Trend' }, { from: 19, to: 31, color: 'rgba(107,114,128,0.08)', text: 'Range' }, { from: 32, to: trendRangeReversal.length - 1, color: 'rgba(220,38,38,0.07)', text: 'Reversal' }] }} height={270} title="Trend, then balance, then the other side takes control." />}
        scenario={<p>A stock climbs for two months on strong demand (trend). Buyers become less willing to pay more and sellers take profits, so it chops between the same high and low for weeks (range). Then a disappointing outlook arrives and it breaks below the range floor (reversal).</p>}
        exercise={<p>Take the last 12 months of one stock. Split the chart into periods and label each period trend up, trend down or range. Note how long each one lasted.</p>}
        mistakes={['Forcing a trend reading onto a range.', 'Calling a reversal at the first red candle in an uptrend.', 'Forgetting that ranges are common: a market can spend long periods without a clear trend.']} />

      <Concept id="l1-direction-momentum" level="Beginner" title="Direction versus momentum"
        definition={<p><b>Direction</b> is where structure points: up while price keeps making higher highs and higher lows. <b>Momentum</b> is how fast it gets there: the size of the moves and candles. Direction can stay up while momentum fades.</p>}
        why={<p>Fading momentum is an early warning, not a reversal. Traders who confuse the two sell a healthy trend too early, or ignore a trend that is quietly running out of fuel.</p>}
        chart={<MiniChart candles={momentum} ann={ann(momentum, 3)} height={260} title="Still HH and HL (direction up), but each push is smaller (momentum fading)." />}
        scenario={<p>A stock rises 12%, then 8%, then 5% in three swings, each still making a new high. Direction is still up. A trader watching momentum tightens risk on new longs and waits for structure to confirm before calling a top.</p>}
        exercise={<p>On a trending real chart, measure each swing in the trend direction in percent. Are the swings growing, steady or shrinking? Write one sentence on what that says about momentum.</p>}
        mistakes={['Selling the moment momentum slows while structure is still bullish.', 'Using "it has gone up a lot" as a reason to expect a fall.', 'Ignoring shrinking swings and deepening pullbacks for too long.']} />

      <Concept id="l1-participants" level="Intermediate" title="Participants, price discovery and liquidity"
        definition={<p>Many participants trade the same market: long-term investors, funds rebalancing, market makers providing quotes, short-term traders and algorithms. <b>Price discovery</b> is the process of finding the price where enough of them agree to trade. <b>Liquidity</b> is how much can be traded near the current price without moving it much; it is made of resting orders.</p>}
        why={<p>Resting orders cluster at obvious places: just beyond recent highs and lows (stop losses and breakout orders) and at round numbers. Large participants need that liquidity to fill big orders, so price is often drawn to these places.</p>}
        chart={<MiniChart candles={S.sweep().candles} ann={S.sweep().ann} height={260} title="Stops cluster under the equal lows. Price takes them, then reverses." />}
        scenario={<p>Many traders place stops just below a stock's obvious double bottom at 101. A large buyer who needs many shares lets price dip to 98.6, where those stops turn into sell orders, and buys from them. Price then closes back above 101 and rallies.</p>}
        exercise={<p>Find three equal highs or equal lows on real charts. For each, note what happened the first time price moved beyond them: did it continue, or reverse quickly?</p>}
        mistakes={['Placing your stop exactly at the obvious level everyone sees.', 'Assuming every move through a level is a "stop hunt". Many breakouts are real.', 'Ignoring liquidity: thinly traded stocks move further on small orders.']} />

      <Callout title="Key idea">Price is the result of every participant's decision. Reading it carefully tells you who is in control, without needing any indicator.</Callout>

      <Quiz id="q-l1" questions={[
        { q: 'What actually moves price in an auction market?', options: ['More buyers than sellers', 'One side being more urgent and crossing the spread', 'The number of trades', 'Indicators'], answer: 1, why: 'Every trade has a buyer and a seller. Price moves when one side is willing to pay up (or sell down) to get filled.' },
        { q: 'Price bases at 101–103 and then rallies hard to 110. What does that area most likely represent?', options: ['Supply', 'Demand', 'A random level', 'A trendline'], answer: 1, why: 'A fast move away from a base shows that buying interest overwhelmed selling there: a demand area.' },
        { q: 'A market moving between the same ceiling and floor for weeks is in which state?', options: ['Uptrend', 'Downtrend', 'Range', 'Reversal'], answer: 2, why: 'Balance between buyers and sellers keeps price inside a range.' },
        { q: 'Price is still making higher highs, but each push is smaller. What is true?', options: ['Direction is up, momentum is fading', 'The trend has reversed', 'Direction is down', 'Momentum is increasing'], answer: 0, why: 'Structure (direction) is intact. Smaller swings mean momentum is fading, which is a warning, not a reversal.' },
        { q: 'Why do stop orders tend to gather just beyond obvious highs and lows?', options: ['Brokers require it', 'Many traders use the same obvious levels to define risk', 'Exchanges set them there', 'They are placed randomly'], answer: 1, why: 'Traders protect positions beyond visible swing points, so orders cluster there, creating liquidity.' },
        { q: 'What is liquidity?', options: ['The cash in your account', 'How much can be traded near the current price without moving it much', 'The daily price change', 'A type of indicator'], answer: 1, why: 'Liquidity is the depth of resting orders near the price.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 2
export function Lesson2() {
  const cont = legs(100, [[5, 112], [3, 108], [5, 119], [3, 115], [5, 126]], 12, 0.25)
  const weak = EX.exhaustion()
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.2" title="Identifying market trends" level="Beginner"
        intro={<>Every chart is in one of three conditions: uptrend, downtrend or sideways. You identify them from swing points alone.</>}
        objectives={['Identify an uptrend from higher highs and higher lows', 'Identify a downtrend from lower highs and lower lows', 'Recognise a sideways market and its boundaries', 'Spot signs of continuation and of weakening']} />

      <ConditionExplorer />

      <Concept id="l2-uptrend" level="Beginner" title="Uptrend: higher highs and higher lows"
        definition={<p>An uptrend is a sequence of <b>higher highs (HH)</b> and <b>higher lows (HL)</b>. Each rally beats the previous peak and each pullback stops above the previous trough. Buyers are maintaining control.</p>}
        why={<p>In an uptrend, buying pullbacks has the market's own structure behind it, and the last higher low gives an objective place where the idea is wrong.</p>}
        chart={<MiniChart candles={EX.up()} ann={ann(EX.up(), 3, { path: true })} height={270} title="Uptrend: each low is higher than the last, each high is higher than the last." />}
        scenario={<p>A stock goes 100 → 110, pulls back to 104, rallies to 117, dips to 110, then reaches 124. The lows 104 and 110 are higher lows; 117 and 124 are higher highs. The trend is up while price stays above 110.</p>}
        exercise={<><p>Use the explorer above: choose Uptrend and Real stock, turn labels off, and mark the swings yourself before turning labels back on.</p><RealStructure kind="up" title="Real uptrend" /></>}
        mistakes={['Calling an uptrend from one higher high. You need at least two higher highs and two higher lows.', 'Ignoring that the last higher low is the line in the sand.', 'Labelling every small wiggle as a swing (see Lesson 3 on major versus minor structure).']} />

      <Concept id="l2-downtrend" level="Beginner" title="Downtrend: lower highs and lower lows"
        definition={<p>A downtrend is a sequence of <b>lower highs (LH)</b> and <b>lower lows (LL)</b>. Each bounce fails below the previous peak and each drop breaks the previous trough. Sellers are maintaining control.</p>}
        why={<p>Buying in a downtrend fights the structure. Recognising it early keeps long-only traders out of falling stocks and gives short sellers their direction.</p>}
        chart={<MiniChart candles={EX.down()} ann={ann(EX.down(), 3, { path: true })} height={270} title="Downtrend: each high is lower than the last, each low is lower than the last." />}
        scenario={<p>A stock falls 130 → 120, bounces to 126, drops to 113, bounces to 119, then falls to 106. The bounces fail at lower highs (126, 119). The downtrend holds while price stays below 119.</p>}
        exercise={<RealStructure kind="down" title="Real downtrend" />}
        mistakes={['Buying because a falling stock "looks cheap". Structure says sellers are in control.', 'Treating one strong bounce as the end of the downtrend before a higher high forms.', 'Forgetting the mirror rule: the last lower high is the invalidation.']} />

      <Concept id="l2-sideways" level="Beginner" title="Sideways market: consolidation between boundaries"
        definition={<p>A sideways market (range or consolidation) makes highs near the same <b>resistance</b> and lows near the same <b>support</b>. Neither side dominates.</p>}
        why={<p>Trend rules fail in ranges: breakouts often fail and pullbacks turn into the other boundary. Recognising a range tells you to wait for a confirmed break or to trade the edges with tight rules.</p>}
        chart={<MiniChart candles={EX.range()} ann={{ lines: [{ price: 110, text: 'Resistance', color: DOWN }, { price: 100.5, text: 'Support', color: UP }] }} height={270} title="A range: highs stall near 110, lows hold near 100.5." />}
        scenario={<p>After a strong year, a stock trades between 100 and 110 for three months while investors wait for news. Traders who buy "breakouts" at 110 are repeatedly pulled back into the range.</p>}
        exercise={<RealStructure kind="range" title="Real sideways market" />}
        mistakes={['Seeing HH or LL in a range from tiny pokes beyond the boundary. Use closes, not wicks.', 'Trading the middle of a range, where there is no edge.', 'Assuming a range will break in the direction of the previous trend.']} />

      <Concept id="l2-continuation" level="Intermediate" title="Trend continuation and weakening"
        definition={<p>A trend <b>continues</b> while new highs follow shallow pullbacks. It is <b>weakening</b> when pushes get smaller, pullbacks get deeper and new highs fail to hold.</p>}
        why={<p>Spotting weakness early lets you stop adding to a position and tighten risk before structure breaks.</p>}
        chart={<div className="grid gap-4 md:grid-cols-2"><MiniChart candles={cont} ann={ann(cont, 3)} height={240} title="Continuation: steady pushes, shallow pullbacks" /><MiniChart candles={weak} ann={ann(weak, 3)} height={240} title="Weakening: smaller pushes, deeper pullbacks, then a break" /></div>}
        scenario={<p>A stock's last three rallies were +12%, +7% and +3%, and its last pullback gave back most of the rally. Structure is still technically up, but the trend is tiring.</p>}
        exercise={<p>For one real uptrend, list each rally and each pullback in percent. Mark where pullbacks first became larger than the rallies.</p>}
        mistakes={['Calling a top just because a trend is old.', 'Ignoring deepening pullbacks because the last label still says HH.', 'Treating one large pullback as weakness without comparing it to earlier ones.']} />

      <Quiz id="q-l2" questions={[
        { q: 'Which sequence describes an uptrend?', options: ['LH and LL', 'HH and HL', 'Equal highs and equal lows', 'HH and LL'], answer: 1, why: 'Higher highs and higher lows mean buyers keep control.' },
        { q: 'Price makes 100, 110, 104, 117, 109, 121. Is the uptrend intact?', options: ['Yes: 104 and 109 are higher lows, 117 and 121 higher highs', 'No: 109 is below 110', 'No: there is a lower high', 'It is a range'], answer: 0, why: 'Compare lows with lows (104 then 109) and highs with highs (110, 117, 121).' },
        { q: 'In a downtrend, where is the bearish idea invalidated?', options: ['Above the last lower high', 'Below the last lower low', 'At any green candle', 'At a round number'], answer: 0, why: 'A close above the last lower high breaks the bearish structure.' },
        { q: 'Which is the clearest sign of a sideways market?', options: ['Price far above its old high', 'Highs and lows repeatedly stalling near the same levels', 'One big red candle', 'A gap up'], answer: 1, why: 'A range is defined by repeated tests of the same support and resistance.' },
        { q: 'Rallies are shrinking and pullbacks deepening, but no low has been broken. What is the best reading?', options: ['Strong uptrend', 'Uptrend weakening, not yet reversed', 'Confirmed downtrend', 'Range'], answer: 1, why: 'Structure is still up but momentum is fading. Wait for a break before calling a reversal.' },
        { q: 'Why use closes rather than wicks to judge a range break?', options: ['Wicks are not real prices', 'A close shows where the auction settled; brief pokes often fail', 'Closes are always higher', 'It makes no difference'], answer: 1, why: 'A wick beyond a level that closes back inside shows rejection, not acceptance.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 3
export function Lesson3() {
  const bc = EX.bosChoch(), fc = EX.failedChoch()
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.3" title="Market structure" level="Intermediate"
        intro={<>Market structure turns a chart into a short list of facts: where the swings are, which ones were broken, and what would change the story.</>}
        objectives={['Define and mark swing highs and swing lows', 'Separate major (external) from minor (internal) structure', 'Label HH, HL, LH and LL correctly', 'Identify a Break of Structure and a Change of Character', 'Tell a temporary move from a confirmed structural change']} />

      <Concept id="l3-swings" level="Beginner" title="Swing highs and swing lows"
        definition={<p>A <b>swing high</b> is a candle whose high is above the highs of the candles on both sides of it; a <b>swing low</b> is a candle whose low is below the lows on both sides. In this course a swing needs <b>3 candles on each side</b> unless stated otherwise. That means a swing is only confirmed 3 candles after it forms.</p>}
        why={<p>Swings are the building blocks of every structural reading. A clear, fixed rule makes your reading objective and lets you test it later.</p>}
        chart={<MiniChart candles={EX.up()} ann={ann(EX.up(), 3)} height={260} title="Swing highs above the bar, swing lows below." />}
        scenario={<p>A trader marks a "swing low" the moment a red candle is followed by one green candle. Two days later price drops lower: it was never a confirmed swing. Waiting for 3 candles on each side would have avoided the false read.</p>}
        exercise={<SwingSpotter id="ex-swings" />}
        mistakes={['Marking a swing before it is confirmed.', 'Changing the swing length from chart to chart so the reading fits your opinion.', 'Marking a swing on every candle that wiggles.']} />

      <PivotLengthExplorer />

      <Concept id="l3-major-minor" level="Intermediate" title="Major versus minor structure (external versus internal)"
        definition={<p><b>Major (external) structure</b> is made of the swings that define the trend on your timeframe. <b>Minor (internal) structure</b> is the smaller swings inside one leg of that trend. A pullback in an uptrend can have its own minor lower highs and lower lows while the major structure is still bullish.</p>}
        why={<p>Mixing the two produces false reversals: a minor lower low inside a pullback is not a bearish trend. Judge direction on the major structure, and use minor structure only to time entries.</p>}
        chart={<MiniChart candles={EX.minorMajor()} ann={ann(EX.minorMajor(), 5, { path: true })} height={260} title="Major structure (swing length 5): the trend is still up despite internal pullbacks." />}
        scenario={<p>On the daily chart a stock is making HH and HL. During one pullback, the hourly chart shows a series of LH and LL. That hourly downtrend is minor structure: it ends when the daily higher low holds and price turns back up.</p>}
        exercise={<p>Use the slider above. Write down the swing length at which the chart's trend becomes clear and stays stable. That is your major structure setting for this chart.</p>}
        mistakes={['Calling a trend change from internal structure alone.', 'Using a tiny swing length on a higher timeframe, which turns every pullback into a reversal.', 'Ignoring internal structure completely: it is useful for timing.']} />

      <Concept id="l3-labels" level="Beginner" title="Labelling HH, HL, LH and LL"
        definition={<><p>Compare each swing high only with the <b>previous swing high</b>, and each swing low only with the <b>previous swing low</b>.</p><ul className="ml-5 list-disc"><li><b>HH</b>: swing high above the previous swing high.</li><li><b>LH</b>: swing high below the previous swing high.</li><li><b>HL</b>: swing low above the previous swing low.</li><li><b>LL</b>: swing low below the previous swing low.</li></ul></>}
        why={<p>The labels summarise who is in control in two letters. A sequence of HH/HL is bullish; LH/LL is bearish; a mix is a transition or a range.</p>}
        chart={<MiniChart candles={bc} ann={ann(bc, 3, { breaks: false, path: true })} height={260} title="The labels flip from HH/HL to LH/LL as control changes." />}
        scenario={<p>Swing highs at 110, 116, 121 and then 112: the first three are HH, the fourth is LH. Swing lows at 104, 109 then 105: HL, then LL. Control has passed to sellers.</p>}
        exercise={<p>Take any real chart, mark eight swings, label each one, then compare with the Market structure exercise below.</p>}
        mistakes={['Comparing a high with a low.', 'Comparing with any earlier swing instead of the most recent one of the same type.', 'Labelling unconfirmed swings.']} />

      <Concept id="l3-bos" level="Intermediate" title="Break of Structure (BOS)"
        definition={<p>A <b>Break of Structure</b> is a candle <b>closing</b> beyond the most recent swing point <b>in the direction of the trend</b>: above the last swing high in an uptrend, or below the last swing low in a downtrend. It confirms the trend is continuing.</p>}
        why={<p>A BOS shows that the dominant side still has enough strength to take out the last opposing extreme. Each BOS also creates a new swing that becomes the next reference point.</p>}
        chart={<MiniChart candles={bc} ann={ann(bc, 3)} height={270} title="Dashed lines: BOS (closes beyond the last swing). Solid: CHoCH." />}
        scenario={<p>In an uptrend the last swing high is 116. A daily candle closes at 118. That close is a bullish BOS: buyers have taken out the last high, so the uptrend continues while the new higher low holds.</p>}
        exercise={<p>On a real uptrend, mark every daily close above a previous swing high. Count how many BOS events the trend produced before it ended.</p>}
        mistakes={['Counting a wick through the level as a BOS. This course requires a close.', 'Marking a BOS against the trend. That is a CHoCH.', 'Expecting a big move after every BOS. Some breaks stall.']} />

      <Concept id="l3-choch" level="Intermediate" title="Change of Character (CHoCH)"
        definition={<p>A <b>Change of Character</b> is the <b>first</b> close beyond a swing point <b>against</b> the existing trend: in an uptrend, the first close below the last higher low. It is the earliest structural sign that control may be changing.</p>}
        why={<p>A CHoCH tells you the trend's rule (HL holding) has been broken. It doesn't guarantee a reversal, but it ends the condition that made the old bias valid.</p>}
        chart={<MiniChart candles={bc} ann={ann(bc, 3)} height={270} title="The first close below the last HL is the CHoCH. A lower high and a new low then confirm the downtrend." />}
        scenario={<p>A stock in an uptrend has its last higher low at 109. A daily close at 107 is a CHoCH. A trader holding long positions exits or tightens risk; a trader looking to short waits for a lower high to form first.</p>}
        exercise={<p>On a real chart where a trend ended, find the CHoCH. Then check: did a lower high and a lower low follow (confirmed) or did price return to new highs (failed)?</p>}
        mistakes={['Treating a CHoCH as a guaranteed reversal.', 'Calling CHoCH on internal structure while major structure is intact.', 'Missing that the swing broken must be the last swing against the trend (the last HL in an uptrend).']} />

      <Concept id="l3-temporary" level="Advanced" title="Temporary move or confirmed structural change?"
        definition={<p>A <b>temporary move</b> pokes beyond a level and returns: a wick through support that closes back above it, or a CHoCH that is followed straight away by a new high. A <b>confirmed change</b> has three steps: a CHoCH, then a failed rally that forms a <b>lower high</b>, then a <b>break below the new low</b>, which is a BOS in the new direction.</p>}
        why={<p>Acting on the first sign alone means getting shaken out of good trends. Waiting for the full sequence costs some price but avoids many false reversals.</p>}
        chart={<div className="grid gap-4 md:grid-cols-2"><MiniChart candles={fc} ann={ann(fc, 3)} height={250} title="Failed: CHoCH, then a new high. Temporary." /><MiniChart candles={bc} ann={ann(bc, 3)} height={250} title="Confirmed: CHoCH, lower high, BOS down." /></div>}
        scenario={<p>Gold dips below its last higher low on a weak jobs report, then closes back near its high the next day. Traders who sold the dip are trapped. Two weeks later, a real reversal shows the full sequence: CHoCH, lower high, new low.</p>}
        exercise={<p>Find two real CHoCH events: one that failed and one that confirmed. Write the dates of each step.</p>}
        mistakes={['Reversing your position at the first CHoCH.', 'Waiting so long for confirmation that the move is over. Decide in advance which step you act on.', 'Ignoring the higher timeframe: a lower-timeframe CHoCH against a strong higher-timeframe trend fails more often.']} />

      <StructureExercise id="ex-structure" items={[
        { name: 'Practice chart A', candles: EX.up }, { name: 'Practice chart B', candles: EX.bosChoch }, { name: 'Practice chart C', candles: EX.down },
        { name: 'Practice chart D', candles: EX.failedChoch }, { name: 'Practice chart E', candles: () => randomMarket(77, 90, 'down', 0.014) }
      ]} />

      <Quiz id="q-l3" questions={[
        { q: 'With a 3-candle rule, when is a swing high confirmed?', options: ['When it forms', 'After 1 lower candle', 'After 3 candles with lower highs on its right', 'At the end of the day'], answer: 2, why: 'The swing needs 3 lower highs on each side, so it is confirmed 3 candles later.' },
        { q: 'You compare a new swing low of 105 with the previous swing low of 109. The label is…', options: ['HL', 'LL', 'LH', 'HH'], answer: 1, why: 'Lows are compared with lows: 105 is below 109, a lower low.' },
        { q: 'In an uptrend, a daily close above the last swing high is…', options: ['A CHoCH', 'A BOS', 'A liquidity sweep', 'A range'], answer: 1, why: 'A close beyond the last swing in the trend direction is a Break of Structure.' },
        { q: 'In an uptrend, the first close below the last higher low is…', options: ['A BOS', 'A CHoCH', 'A HH', 'Noise by definition'], answer: 1, why: 'The first break against the trend is a Change of Character.' },
        { q: 'A candle wicks below the last HL but closes above it. In this course that is…', options: ['A CHoCH', 'Not a structural break, because there was no close beyond the level', 'A BOS down', 'A new trend'], answer: 1, why: 'Breaks require a close. A wick through and close back is a rejection, possibly a liquidity sweep.' },
        { q: 'Which sequence confirms a bullish-to-bearish reversal?', options: ['One red candle', 'CHoCH only', 'CHoCH, then a lower high, then a close below the new low', 'A new HH'], answer: 2, why: 'Confirmation needs the new structure: LH and then LL (a BOS down).' },
        { q: 'During a daily uptrend, the hourly chart makes LH and LL. This is best described as…', options: ['A confirmed daily downtrend', 'Minor (internal) structure inside a major uptrend', 'A range', 'A BOS up'], answer: 1, why: 'Lower-timeframe pullbacks are internal structure until the daily HL breaks.' },
        { q: 'Why fix one swing-length rule instead of choosing it per chart?', options: ['It looks tidier', 'It keeps the reading objective and testable', 'It is required by exchanges', 'It makes trends longer'], answer: 1, why: 'Changing the rule to fit an opinion is hindsight. A fixed rule can be tested.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 4
export function Lesson4() {
  const a = S.anatomy(), r = S.rejectionContext(), e = S.engulfing(), ib = S.insideBar(), ic = S.impulseCorrection(), w = S.wicks()
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.4" title="Understanding candlestick behaviour" level="Beginner"
        intro={<>A candle records one period of the auction. On its own it says little. In the right place in the structure it can say a lot.</>}
        objectives={['Read body, wicks, open, high, low and close', 'Recognise rejection, engulfing and inside-bar candles', 'Tell impulsive candles from corrective ones', 'Explain why the same candle means different things in different places']} />

      <Concept id="l4-anatomy" level="Beginner" title="Bullish and bearish candles, bodies and wicks"
        definition={<p>A candle shows four prices: <b>open, high, low, close</b>. The <b>body</b> spans open to close; it is green (bullish) when the close is above the open and red (bearish) when below. The <b>wicks</b> (shadows) show the high and low reached outside the body.</p>}
        why={<p>The body shows who won the period; the wicks show where one side pushed and failed. A big body with small wicks is control; small body with long wicks is a fight.</p>}
        chart={<MiniChart candles={a.candles} ann={a.ann} height={250} />}
        scenario={<p>A stock opens at 102, trades up to 107.5, dips to 100.5, and closes at 106.5. That is a bullish candle with a large body: buyers controlled the day despite an early dip.</p>}
        exercise={<p>Open Chartogram on the daily chart of any stock. For the last five candles, write open, high, low and close from the legend, and say who controlled each day.</p>}
        mistakes={['Reading colour only and ignoring wicks.', 'Comparing candle sizes across very different volatility periods without context.', 'Forgetting that a candle depends on the timeframe: one daily candle contains many hourly ones.']} />

      <Concept id="l4-rejection" level="Intermediate" title="Rejection candles and long wicks"
        definition={<p>A <b>rejection candle</b> has a long wick (roughly twice the body or more) on one side and closes away from it. A long <b>lower</b> wick shows sellers pushed down and buyers overwhelmed them; a long <b>upper</b> wick shows the reverse.</p>}
        why={<p>Rejection at a level that already matters (support in an uptrend, resistance in a downtrend) is evidence that the level is being defended.</p>}
        chart={<MiniChart candles={w.candles} ann={w.ann} height={250} title="Long upper wick at the high: buyers could not hold the new price." />}
        scenario={<p>A stock rallies to a new high at 121.5 intraday but closes at 116.6. The long upper wick shows sellers met the breakout. The next days drift lower.</p>}
        exercise={<p>Find three long-wick candles at swing points on real charts and three in the middle of moves. Compare what happened next in each group.</p>}
        mistakes={['Trading every long wick regardless of location.', 'Ignoring the close: a long wick with a close at the other extreme is the signal, not the wick alone.', 'Expecting a reversal from a wick against a strong trend.']} />

      <Concept id="l4-engulfing" level="Intermediate" title="Engulfing candles"
        definition={<p>A <b>bullish engulfing</b> candle is a bullish candle whose body completely covers the previous bearish candle's body; a <b>bearish engulfing</b> mirrors it. It shows one side fully reversing the previous period's result.</p>}
        why={<p>At a pullback low in an uptrend, a bullish engulfing candle shows buyers retaking control right where the structure says they should.</p>}
        chart={<MiniChart candles={e.candles} ann={e.ann} height={250} title="Bullish engulfing at a pullback in an uptrend." />}
        scenario={<p>After a three-day pullback to near its last higher low, a stock prints a red day (111.6 → 110.6) followed by a green day (110.4 → 113.2). The green body engulfs the red one, and the uptrend resumes.</p>}
        exercise={<p>Use Chartogram to find two bullish engulfing candles on real daily charts: one at a higher low, one in a downtrend. Write what followed each.</p>}
        mistakes={['Counting wicks instead of bodies when checking for engulfing.', 'Taking engulfing candles in the middle of nowhere.', 'Ignoring a much larger opposing structure (for example a daily downtrend).']} />

      <Concept id="l4-inside" level="Intermediate" title="Inside bars"
        definition={<p>An <b>inside bar</b> has its high below and its low above the previous candle (the "mother bar"). It shows a pause: the market agreed on a narrower range.</p>}
        why={<p>Inside bars mark compression. A close beyond the mother bar's range shows which side won the pause; in a trend, a break in the trend direction is a continuation clue.</p>}
        chart={<MiniChart candles={ib.candles} ann={ib.ann} height={250} title="Inside bar in an uptrend, then a close above the mother bar." />}
        scenario={<p>A stock's big up day (109.5–114.5) is followed by a quiet day (111.2–114). The next day closes at 115.7, above the mother bar high: buyers resolved the pause.</p>}
        exercise={<p>Find three inside bars on one real chart. Which side broke the mother bar first each time? Did it agree with the trend?</p>}
        mistakes={['Trading the inside bar itself instead of the break of the mother bar.', 'Ignoring that many inside bars resolve against the trend in ranges.', 'Using wick breaks instead of closes.']} />

      <Concept id="l4-impulse" level="Beginner" title="Strong impulsive candles and weak corrective candles"
        definition={<p><b>Impulsive</b> candles are large, have small wicks, close near their extreme and often follow each other in the same direction. <b>Corrective</b> candles are smaller, overlap each other and mix colours.</p>}
        why={<p>Trends move in impulsive legs and pause in corrective ones. Seeing which phase you are in tells you whether a pullback is likely ending or just starting.</p>}
        chart={<MiniChart candles={ic.candles} ann={ic.ann} height={250} title="Green shading: impulse. Amber: correction." />}
        scenario={<p>A stock jumps 12% in four strong green days, then drifts lower for seven days on small mixed candles. The drift is a correction; the next impulsive leg starts when strong candles return in the trend direction.</p>}
        exercise={<p>On a real trend, shade impulsive legs and corrective legs in different colours. Compare their length in days and in percent.</p>}
        mistakes={['Reading a slow, overlapping drift down in an uptrend as a new downtrend.', 'Buying in the middle of an impulse after it has already run far.', 'Ignoring a corrective leg that turns impulsive against the trend.']} />

      <Concept id="l4-context" level="Advanced" title="Why candles need structure"
        definition={<p>A candle pattern is evidence, not a signal. The <b>same</b> candle at a higher low in an uptrend and in the middle of a downtrend can lead to opposite outcomes. Location in the structure decides its meaning.</p>}
        why={<p>Pattern-only trading ignores who controls the market. Combining structure (where) with candles (what happened there) filters most poor setups.</p>}
        chart={<Shapes items={[{ title: 'Rejection at support in an uptrend', candles: r.good.candles, ann: r.good.ann, note: 'Right place: buyers defend the previous higher low, and the trend continues.' }, { title: 'Same shape inside a downtrend', candles: r.bad.candles, ann: r.bad.ann, note: 'Wrong place: no support, below a lower high. The bounce fails.' }]} />}
        scenario={<p>Two traders see a hammer-shaped candle on the same day in two stocks. One is at the last higher low of a daily uptrend; the other is mid-way down a daily downtrend. Only the first has the structure behind it.</p>}
        exercise={<p>Pick one candle pattern from this lesson. Find five examples on real charts and sort them into "at a structural level" and "not at a level". Compare the outcomes.</p>}
        mistakes={['Memorising pattern names instead of reading the auction.', 'Ignoring the trend because a pattern "looks perfect".', 'Treating any single candle as a complete trading plan.']} />

      <Quiz id="q-l4" questions={[
        { q: 'A candle opens at 50, trades to 54, drops to 49 and closes at 53.5. It is…', options: ['Bearish with a long upper wick', 'Bullish, closing near its high', 'A doji', 'An inside bar'], answer: 1, why: 'Close (53.5) is above open (50) and near the high (54).' },
        { q: 'A long lower wick at support in an uptrend most likely shows…', options: ['Sellers in control', 'Buyers rejecting lower prices', 'Low volume', 'A BOS'], answer: 1, why: 'Price was pushed down and closed back up: lower prices were rejected.' },
        { q: 'What defines a bullish engulfing candle?', options: ['Its wick covers the previous wick', 'Its bullish body covers the previous bearish body', 'It is larger than any candle in the chart', 'It closes at the day high'], answer: 1, why: 'Engulfing compares bodies: the new body completely covers the previous one.' },
        { q: 'An inside bar is…', options: ['A candle with no wicks', 'A candle whose high and low are within the previous candle\'s range', 'A candle inside a range', 'A gap'], answer: 1, why: 'Inside bars sit within the mother bar\'s high-low range.' },
        { q: 'Small, overlapping candles moving against the trend are usually…', options: ['An impulse', 'A correction', 'A BOS', 'A reversal'], answer: 1, why: 'Corrective phases are slow and overlapping.' },
        { q: 'Why can the same candle pattern give opposite results?', options: ['Patterns are random', 'Its location in the market structure differs', 'Different colours', 'Different brokers'], answer: 1, why: 'Structure gives the pattern its meaning: at a defended level or in the middle of nowhere.' },
        { q: 'For an inside bar setup, what usually signals the resolution?', options: ['The inside bar\'s colour', 'A close beyond the mother bar\'s range', 'The next open', 'The wick length'], answer: 1, why: 'The break and close beyond the mother bar shows who won the pause.' }
      ]} />
    </>
  )
}

export { BLUE, AMBER }
