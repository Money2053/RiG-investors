import { useMemo, useState } from 'react'
import MiniChart, { UP, DOWN, BLUE } from '../components/MiniChart'
import { Concept, LessonHeader, Quiz, Callout } from '../components/Learn'
import { MTFViewer, PracticeCases, DirectionChecklist, StructureExercise, Panel, EX } from '../components/Exercises'
import { structureAnn } from '../lib/annotate'
import { legs, randomMarket } from '../lib/scenarios'
import { useReal, toCandles, fmtDate } from '../lib/real'
import { analyse } from '../../lib/structure'
import * as S from './shapes'
import { Sessions, Next } from './kit'

const ann = (d: ReturnType<typeof EX.up>, len = 3, o = {}) => structureAnn(d, len, o).ann

/** Support and resistance on a real chart: levels from repeated swing prices. */
function RealLevels() {
  const real = useReal(); const [k, setK] = useState(0)
  const picks = ['AAPL', 'SAAB-B.ST', 'MSFT', 'ICICIBANK.NS', 'COST', 'ALFA.ST']
  const data = useMemo(() => {
    if (!real) return null
    const st = real.stocks.find(s => s.s === picks[k % picks.length]) ?? real.stocks[0]
    const d = toCandles(st).slice(-150); const s = analyse(d, 3)
    return { st, d, s }
  }, [real, k])
  if (!data) return null
  const { st, d, s } = data
  return (
    <Panel title="Support and resistance on a real chart" note="Levels below are where at least two swing highs or lows formed within half an average day's range of each other. They are zones, not exact prices.">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold text-gray-700">
        <span>{st.n} ({st.s}), daily, {fmtDate(d[0].time)} to {fmtDate(d[d.length - 1].time)}</span>
        <button className="min-h-[40px] rounded-full border border-gray-300 px-4 text-[14px]" onClick={() => setK(k + 1)}>Another stock</button>
      </div>
      <MiniChart candles={d} ann={{ ...structureAnn(d, 3, { breaks: false }).ann, lines: s.levels.map(l => ({ price: l.price, text: `${l.touches} touches`, color: l.price > d[d.length - 1].close ? DOWN : UP })) }} height={330} />
      <p className="mt-2 text-[15px] text-gray-700">Red levels are above the last close (potential resistance); green levels are below (potential support).</p>
    </Panel>
  )
}

// ---------------------------------------------------------------- Lesson 5
export function Lesson5() {
  const rr = S.roleReversal(), fb = S.falseBreakout(), sw = S.sweep(), tl = S.trendline(), sd = S.supplyDemand()
  const levels = legs(105, [[4, 110], [4, 101], [4, 109.8], [4, 101.3], [4, 110.1], [4, 100.8], [3, 106]], 141, 0.3)
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.5" title="Support and resistance" level="Intermediate"
        intro={<>Support and resistance are where the auction has turned before. They tell you where to expect a reaction, not where price must stop.</>}
        objectives={['Find support and resistance from previous swing highs and lows', 'Draw zones instead of lines', 'Recognise role reversal', 'Tell real breakouts from false ones', 'Use retests, supply and demand areas and liquidity sweeps']} />

      <Concept id="l5-levels" level="Beginner" title="Identifying important levels and horizontal zones"
        definition={<p><b>Support</b> is an area below price where buying has stopped declines before; <b>resistance</b> is an area above price where selling has stopped rallies. The most important ones come from <b>previous swing highs and lows</b>, especially those touched several times or that started a big move. Draw them as <b>zones</b> covering the wicks and bodies of the touches.</p>}
        why={<p>Levels tell you where the other side is likely to show up. They help you set targets, place stops beyond them, and avoid buying right under resistance.</p>}
        chart={<MiniChart candles={levels} ann={{ zones: [{ from: 0, top: 110.6, bottom: 109.4, color: DOWN, text: 'Resistance zone' }, { from: 0, top: 101.6, bottom: 100.3, color: UP, text: 'Support zone' }] }} height={260} title="Three touches each side: zones, not single lines." />}
        scenario={<p>A stock has turned lower at 109.4–110.6 three times in two months. A trader who wants to buy waits for a close above that zone or a pullback to support, rather than buying at 109.</p>}
        exercise={<RealLevels />}
        mistakes={['Drawing a line at an exact price and calling every miss a "break".', 'Drawing too many levels: keep the ones that caused clear turns.', 'Forgetting that old levels lose importance over time.']} />

      <Concept id="l5-role" level="Intermediate" title="Role reversal: resistance becomes support"
        definition={<p>When price closes decisively through resistance, that zone often acts as <b>support</b> on the way back down; broken support often becomes <b>resistance</b>. This is called role reversal (or polarity).</p>}
        why={<p>Traders who sold at resistance and were proven wrong may buy back at break-even; traders who missed the breakout buy the retest. Both create demand at the old ceiling.</p>}
        chart={<MiniChart candles={rr.candles} ann={rr.ann} height={260} title="110 capped two rallies, then held as support after the breakout." />}
        scenario={<p>A stock fails at 110 twice, then breaks out to 115. It pulls back to 110.4, holds, and rallies to 120. Traders who bought the retest had a nearby, logical stop below 110.</p>}
        exercise={<p>Find a real breakout above a clear resistance and check whether price retested it. Did the old resistance hold as support?</p>}
        mistakes={['Expecting every broken level to be retested; strong breakouts often don\'t look back.', 'Buying a retest that closes back inside the old range: that is a failed breakout.', 'Placing the stop exactly at the level instead of beyond the zone.']} />

      <Concept id="l5-breakouts" level="Intermediate" title="Breakouts and false breakouts"
        definition={<p>A <b>breakout</b> is a close beyond a support or resistance zone that is followed by acceptance: more closes outside. A <b>false breakout</b> pokes beyond the zone, then closes back inside, often quickly.</p>}
        why={<p>False breakouts trap traders who bought the break; their stop losses then fuel a move the other way, often to the opposite side of the range.</p>}
        chart={<MiniChart candles={fb.candles} ann={fb.ann} height={260} title="The break above the range high is rejected; price returns to the range low." />}
        scenario={<p>A stock that has ranged between 101 and 110 for weeks breaks to 112.4 intraday, closes at 110.8, then falls back to 107 the next day and to 101.5 within a week.</p>}
        exercise={<p>List five real breakouts. For each, record whether price had two closes outside the zone within three bars. Which ones failed?</p>}
        mistakes={['Buying the first tick above resistance.', 'Ignoring where the breakout started: breakouts from a long, tight range tend to be more meaningful than breaks after a long extended run.', 'Holding a failed breakout hoping it will recover.']} />

      <Concept id="l5-retest" level="Intermediate" title="Retests and rejection"
        definition={<p>A <b>retest</b> is price returning to a broken level. A retest that shows <b>rejection</b> (long wick away from the level, or a strong close back in the breakout direction) confirms the level has switched roles.</p>}
        why={<p>A retest with rejection gives a defined place for a stop and a better price than the original break.</p>}
        chart={<MiniChart candles={rr.candles} ann={{ ...rr.ann, zones: [{ from: 16, to: 23, top: 110.9, bottom: 109.3, color: BLUE, text: 'Retest area' }] }} height={250} />}
        scenario={<p>After the breakout above 110, a pullback dips to 110.4 and closes at 112. The close back up is the rejection; the stop goes below 109.3, the bottom of the zone.</p>}
        exercise={<p>On a real chart, find a retest. Note the candle that showed rejection and where a stop beyond the zone would have been.</p>}
        mistakes={['Entering during the retest before any rejection shows.', 'Treating a deep move back inside the old range as a retest.', 'Ignoring the trend: retests against the higher-timeframe direction fail more often.']} />

      <Concept id="l5-sd-liquidity" level="Advanced" title="Supply and demand areas and liquidity sweeps"
        definition={<p>A <b>demand area</b> is the base price left before a strong rally; a <b>supply area</b> is the base before a strong drop. A <b>liquidity sweep</b> is a quick move beyond obvious highs or lows (where stops cluster) that closes back inside.</p>}
        why={<p>Demand and supply areas show where unfilled orders may remain. Sweeps show where weak hands were forced out; a sweep into a demand area in an uptrend is a classic place where buyers step in.</p>}
        chart={<div className="grid gap-4 md:grid-cols-2"><MiniChart candles={sd.candles} ann={sd.ann} height={240} title="Demand: the base before the impulse" /><MiniChart candles={sw.candles} ann={sw.ann} height={240} title="Sweep of equal lows, then reversal" /></div>}
        scenario={<p>A stock's equal lows at 101 attract stops. One session drops to 98.6, triggering them, but closes at 102.6. Over the next week the stock rallies to 110.</p>}
        exercise={<p>Find a real sweep in Chartogram (turn on "Liquidity sweeps"). Check whether the sweep happened at a demand or supply area, and what followed.</p>}
        mistakes={['Calling every break of a low a sweep before the close confirms it.', 'Assuming a sweep must reverse. Sometimes it is the start of a real breakdown.', 'Drawing supply and demand zones that are too wide to be useful.']} />

      <Concept id="l5-dynamic" level="Intermediate" title="Dynamic zones: trendlines and channels"
        definition={<p>In a trend, support and resistance move. A <b>trendline</b> joins at least two higher lows (uptrend) or lower highs (downtrend) and is extended forward; a parallel line through the opposite swings forms a <b>channel</b>.</p>}
        why={<p>Trendlines show the trend's slope and give a moving reference for pullbacks. A decisive close through a trendline is a warning, but the structural rules (HL, LH) still decide direction.</p>}
        chart={<MiniChart candles={tl.candles} ann={tl.ann} height={250} title="A trendline through the higher lows, extended to the right." />}
        scenario={<p>A stock's higher lows at 104, 108 and 112 line up. Pullbacks keep finding buyers near that line, until one day price closes well below it, a first sign the trend is slowing.</p>}
        exercise={<p>Use the trendline tool in Chartogram on a real uptrend. Connect two higher lows and check whether the third touched the line.</p>}
        mistakes={['Drawing a trendline through only one point.', 'Adjusting the line every time price breaks it.', 'Treating a trendline break as a reversal without a structural break.']} />

      <Quiz id="q-l5" questions={[
        { q: 'Where do the most important support levels usually come from?', options: ['Round numbers only', 'Previous swing lows that caused clear turns', 'Random lines', 'Moving averages'], answer: 1, why: 'Previous swing lows mark where buyers actually stepped in.' },
        { q: 'Why draw support as a zone, not a line?', options: ['Zones look better', 'Orders sit across a range of prices and touches are never exact', 'Charts require it', 'Zones are always wider than 5%'], answer: 1, why: 'Real reactions happen across an area. A zone avoids false "breaks" by a few cents.' },
        { q: 'Price breaks above resistance at 110, rallies, then returns to 110 and holds. This is…', options: ['A false breakout', 'Role reversal with a successful retest', 'A CHoCH', 'A range'], answer: 1, why: 'Old resistance acting as support on the retest is role reversal.' },
        { q: 'A candle trades above resistance but closes back below it, and the next candle falls further. This is most likely…', options: ['A confirmed breakout', 'A false breakout', 'A BOS', 'An inside bar'], answer: 1, why: 'No acceptance above the level: the break failed.' },
        { q: 'A demand area is…', options: ['Any green candle', 'The base price left just before a strong rally', 'A level above price', 'The day\'s high'], answer: 1, why: 'The base before a strong rally shows where demand overwhelmed supply.' },
        { q: 'A quick drop below obvious equal lows that closes back above them is called…', options: ['A liquidity sweep', 'A BOS down', 'A trend', 'Role reversal'], answer: 0, why: 'The move took the stops below the lows and was rejected: a sweep.' },
        { q: 'How many points do you need for a valid trendline?', options: ['One', 'At least two swing points, ideally confirmed by a third touch', 'Ten', 'None'], answer: 1, why: 'Two points define the line; a third touch shows other traders respect it.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 6
export function Lesson6() {
  const ic = S.impulseCorrection(), sp = S.strongWeakPullback()
  const exh = EX.exhaustion(), pb = EX.pullback(), bc = EX.bosChoch()
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.6" title="Impulse and correction" level="Intermediate"
        intro={<>Trends move like breathing: an impulse in the trend direction, a correction against it, then the next impulse. The key skill is telling a normal correction from the start of a reversal.</>}
        objectives={['Identify impulsive and corrective price movement', 'Judge strong versus weak pullbacks', 'Recognise trend continuation and exhaustion', 'Separate a normal pullback from a genuine change of direction']} />

      <Concept id="l6-impulse" level="Beginner" title="Impulsive price movement"
        definition={<p>An <b>impulse</b> is a fast, directional leg: large candles in one direction, little overlap between them, small wicks against the move, and usually a break of a recent swing point.</p>}
        why={<p>Impulses show which side is in control. In a healthy trend the impulses point in the trend direction and are larger than the corrections.</p>}
        chart={<MiniChart candles={ic.candles} ann={ic.ann} height={250} />}
        scenario={<p>A stock rallies from 100 to 112 in four sessions with large green candles and closes near the high each day. That leg is an impulse; it also takes out the previous swing high.</p>}
        exercise={<p>Mark the three largest impulses on a real chart in the last year. In which direction did most of them point, and did that match the structure?</p>}
        mistakes={['Chasing an impulse late, far from any structure.', 'Calling a single large candle an impulse without follow-through.', 'Ignoring impulses against the trend: they are early warnings.']} />

      <Concept id="l6-correction" level="Beginner" title="Corrective price movement"
        definition={<p>A <b>correction</b> moves against the trend slowly: smaller candles, lots of overlap, mixed colours, and it usually takes more bars than the impulse before it. It often retraces a fraction of the previous impulse, frequently somewhere between a third and two-thirds, though there is no fixed rule.</p>}
        why={<p>Corrections are where trend traders look for entries, because price is cheaper relative to the trend and the structure gives a nearby invalidation.</p>}
        chart={<MiniChart candles={pb} ann={ann(pb, 3)} height={250} title="Slow, overlapping pullbacks between strong legs." />}
        scenario={<p>After the rally to 112, the stock drifts down for seven sessions to 106.5 on small, overlapping candles. It retraces about half the impulse and holds above the previous higher low.</p>}
        exercise={<p>For three real pullbacks, calculate how much of the previous impulse they retraced (in %). Note how long each correction lasted compared with its impulse.</p>}
        mistakes={['Treating fixed retracement levels as guarantees.', 'Selling a slow correction as if it were a new downtrend.', 'Entering before the correction shows any sign of ending.']} />

      <Concept id="l6-strong-weak" level="Intermediate" title="Strong versus weak pullbacks"
        definition={<p>A <b>shallow pullback</b> (small retrace, short time) in an uptrend shows strong buyers who won't wait for lower prices. A <b>deep pullback</b> (most of the impulse retraced, long time) shows weaker demand. Note that "weak pullback" can mean a pullback that is weak in force, which signals a <b>strong</b> trend.</p>}
        why={<p>The depth and speed of pullbacks are among the clearest price-only measures of trend strength.</p>}
        chart={<div className="grid gap-4 md:grid-cols-2"><MiniChart candles={sp.strong} ann={ann(sp.strong, 2)} height={240} title="Shallow pullbacks: strong trend" /><MiniChart candles={sp.weak} ann={ann(sp.weak, 2)} height={240} title="Deep pullbacks: weak trend, close to failing" /></div>}
        scenario={<p>Stock A pulls back 2% after each 10% rally; stock B gives back 8% after each 9% rally. Both make higher highs, but A has much stronger demand.</p>}
        exercise={<p>Compare two real uptrends from the Scanner in Chartogram. For each, average the size of the last three pullbacks relative to the last three rallies.</p>}
        mistakes={['Treating all uptrends as equally strong.', 'Buying deep pullbacks in weak trends without extra confirmation.', 'Missing that pullbacks are getting deeper over time.']} />

      <Concept id="l6-exhaustion" level="Advanced" title="Signs of trend exhaustion"
        definition={<><p>Exhaustion is a trend losing force before it breaks. Common price-only signs:</p><ul className="ml-5 list-disc"><li>Impulses getting smaller while corrections get larger.</li><li>A new high that fails to hold (long upper wick, quick close back below).</li><li>A sweep of the prior high followed by a CHoCH.</li><li>The first impulse against the trend that is larger than recent impulses with it.</li></ul></>}
        why={<p>Exhaustion signs tell you to stop adding, tighten risk, and watch for structural confirmation. They are warnings, not reversal signals.</p>}
        chart={<MiniChart candles={exh} ann={ann(exh, 3)} height={260} title="Smaller pushes, deeper pullbacks, a failed high, then the break." />}
        scenario={<p>After a long run, a stock makes a new high by only 1% and closes back below the old high the same day. The next decline is the largest in months and closes below the last higher low.</p>}
        exercise={<p>Find a real trend that ended. List which exhaustion signs appeared and in what order before the CHoCH.</p>}
        mistakes={['Shorting the first exhaustion sign in a strong trend.', 'Ignoring a cluster of signs because the trend "has always recovered".', 'Treating exhaustion as proof of reversal without a structural break.']} />

      <Concept id="l6-reversal" level="Advanced" title="Normal pullback or genuine change of direction?"
        definition={<><p>Use the structure, in this order:</p><ol className="ml-5 list-decimal"><li><b>Pullback:</b> price is moving against the trend but the last HL (uptrend) holds on a closing basis.</li><li><b>Warning:</b> the pullback is impulsive (large, fast candles) or deeper than any before.</li><li><b>Change of character:</b> a close below the last HL.</li><li><b>Confirmed change:</b> a lower high forms and price closes below the new low.</li></ol></>}
        why={<p>This sequence keeps you in good trends through normal pullbacks and gets you out, in stages, when the structure actually changes.</p>}
        chart={<div className="grid gap-4 md:grid-cols-2"><MiniChart candles={pb} ann={ann(pb, 3)} height={240} title="Pullbacks hold above each HL: trend intact" /><MiniChart candles={bc} ann={ann(bc, 3)} height={240} title="HL broken, LH formed, new low: direction changed" /></div>}
        scenario={<p>Two stocks drop 6% in a week. In the first, the drop stops above the last higher low on small candles and resumes up. In the second, it closes below the last higher low, bounces to a lower high and then falls to a new low. Only the second is a change of direction.</p>}
        exercise={<StructureExercise id="ex-l6" items={[{ name: 'Pullback or reversal? Chart 1', candles: EX.pullback }, { name: 'Pullback or reversal? Chart 2', candles: EX.exhaustion }, { name: 'Pullback or reversal? Chart 3', candles: () => randomMarket(303, 100, 'up', 0.013) }]} />}
        mistakes={['Deciding on a single candle.', 'Moving your invalidation level lower as price falls.', 'Waiting for so much confirmation that you exit at the bottom of the next move.']} />

      <Quiz id="q-l6" questions={[
        { q: 'Which best describes an impulsive leg?', options: ['Small overlapping candles', 'Large candles in one direction with little overlap', 'A doji', 'Sideways movement'], answer: 1, why: 'Impulses are fast and directional with little overlap.' },
        { q: 'Corrections in a healthy trend tend to be…', options: ['Faster and larger than impulses', 'Slower, smaller and more overlapping than impulses', 'Always exactly 50%', 'Absent'], answer: 1, why: 'In a healthy trend the counter-trend legs are weaker than the trend legs.' },
        { q: 'Shallow, brief pullbacks in an uptrend suggest…', options: ['Weak demand', 'Strong demand', 'A range', 'A reversal'], answer: 1, why: 'Buyers are not waiting for lower prices.' },
        { q: 'Which is an exhaustion sign?', options: ['Larger impulses with the trend', 'A new high that fails to hold, followed by a large impulse against the trend', 'A shallow pullback', 'A BOS in the trend direction'], answer: 1, why: 'Failed highs and strong counter-trend moves show the trend losing force.' },
        { q: 'In an uptrend, price drops 5% but closes above the last HL, then resumes. This was…', options: ['A reversal', 'A normal pullback', 'A CHoCH', 'A BOS down'], answer: 1, why: 'The structural rule (HL holds) was never broken.' },
        { q: 'What completes a confirmed change from up to down?', options: ['A red candle', 'CHoCH, a lower high, then a close below the new low', 'Price touching support', 'A long upper wick'], answer: 1, why: 'The new structure must form: LH then LL.' },
        { q: 'A correction that suddenly turns into large, fast candles against the trend is…', options: ['Irrelevant', 'A warning that the trend may be failing', 'A BOS up', 'A guaranteed reversal'], answer: 1, why: 'Impulsive counter-trend movement is an early warning, not proof.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 7
export function Lesson7() {
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.7" title="Multi-timeframe analysis" level="Intermediate"
        intro={<>The same market tells different stories on different timeframes. A top-down approach puts them in order of importance.</>}
        objectives={['Assign a role to each timeframe from weekly to 15-minute', 'Explain why higher-timeframe structure carries more weight', 'Combine timeframes into one directional bias', 'Handle conflicts between timeframes']} />

      <MTFViewer />

      <Concept id="l7-roles" level="Intermediate" title="The top-down roles"
        definition={<><ul className="ml-5 list-disc"><li><b>Weekly:</b> overall market direction.</li><li><b>Daily:</b> primary trend and major structure.</li><li><b>4-hour:</b> intermediate structure: where the current swing is.</li><li><b>1-hour:</b> trading opportunities: pullbacks and setups.</li><li><b>15-minute:</b> entry refinement: the exact trigger and a tighter stop.</li></ul></>}
        why={<p>Starting at the top tells you which direction to look for; going down tells you when. Starting at the bottom makes every small swing look important.</p>}
        scenario={<p>A trader sees gold rising on the weekly and daily charts. The 4-hour chart is pulling back to a previous higher low. On the 1-hour chart, the pullback slows; on the 15-minute chart a CHoCH up appears near the 4-hour level. That is a pullback ending inside the bigger trend.</p>}
        exercise={<p>Pick one stock in Chartogram. Write one line for each of weekly and daily: trend, last swing high, last swing low. (Real stocks in Chartogram have daily and weekly data; practise the intraday steps on the simulated markets.)</p>}
        mistakes={['Starting analysis on the 15-minute chart.', 'Using too many timeframes: three to five is plenty.', 'Changing the higher-timeframe reading to match a lower-timeframe setup you like.']} />

      <Concept id="l7-weight" level="Intermediate" title="Why higher timeframes carry more weight"
        definition={<p>A weekly swing contains days of trading by many participants, including large investors who act on longer horizons. A 15-minute swing can be made by a single large order. So higher-timeframe structure is more significant and changes less often.</p>}
        why={<p>Trades with the higher timeframe have the larger flow behind them. Trades against it need everything to go right quickly.</p>}
        scenario={<p>A 15-minute downtrend inside a strong daily uptrend usually ends at the next daily support area, often within a day or two. Traders who shorted it for a big move are caught when the daily buyers return.</p>}
        exercise={<p>In the viewer above, note which timeframes disagree with the weekly. Describe each disagreement as either "pullback inside the trend" or "possible change".</p>}
        mistakes={['Treating all timeframes as equal votes.', 'Ignoring a weekly level just because the hourly chart looks strong.', 'Forgetting that higher timeframes also give larger stop distances.']} />

      <Concept id="l7-align" level="Advanced" title="Building one bias and handling conflict"
        definition={<p><b>Alignment</b>: weekly and daily agree, and the lower timeframes turn back in the same direction after a pullback: the clearest condition. <b>Conflict</b>: the higher timeframes disagree with each other, for example weekly up and daily down. Then the market is in a larger pullback or transition, and the honest bias is <b>neutral</b> until the daily structure resolves.</p>}
        why={<p>Writing the rule down stops you from cherry-picking the timeframe that agrees with the trade you want.</p>}
        scenario={<p>Weekly up, daily making a lower high and lower low: the daily is in a correction against the weekly. A disciplined trader waits for a daily CHoCH up before looking for longs, and does not short against the weekly trend either.</p>}
        exercise={<p>Write your own alignment rule in one sentence (for example "I only take longs when weekly and daily are both bullish and the 1-hour shows a CHoCH up"). You'll turn it into a strategy rule in Module 3.</p>}
        mistakes={['Calling a bias when the two highest timeframes disagree.', 'Looking at more timeframes until one agrees with you.', 'Forgetting to recheck the higher timeframe after it closes a new bar.']} />

      <Quiz id="q-l7" questions={[
        { q: 'In this course\'s top-down approach, which timeframe gives the overall direction?', options: ['15-minute', '1-hour', 'Weekly', '4-hour'], answer: 2, why: 'Weekly sets the overall direction; daily the primary trend.' },
        { q: 'Which timeframe is used to refine the entry?', options: ['Weekly', 'Daily', '15-minute', '4-hour'], answer: 2, why: 'The lowest timeframe is for timing, not direction.' },
        { q: 'Why does higher-timeframe structure carry more weight?', options: ['It has more candles', 'Each swing reflects more participants and capital and changes less often', 'It is always bullish', 'Brokers prefer it'], answer: 1, why: 'Higher-timeframe swings represent much larger flows than intraday swings.' },
        { q: 'Daily is up; the 1-hour chart is making LH and LL. The best reading is…', options: ['A confirmed daily downtrend', 'A pullback inside the daily uptrend until the daily HL breaks', 'A range', 'A buy signal immediately'], answer: 1, why: 'Lower-timeframe structure against the higher trend is usually a pullback.' },
        { q: 'Weekly up, daily down. What is the honest bias?', options: ['Strongly bullish', 'Strongly bearish', 'Neutral until the daily structure resolves', 'Whatever the 15-minute says'], answer: 2, why: 'The two most important timeframes conflict.' },
        { q: 'What is the main danger of starting analysis on the lowest timeframe?', options: ['It is slower', 'Every small swing looks important and you lose the bigger direction', 'Data is missing', 'Spreads are higher'], answer: 1, why: 'Without the higher-timeframe context, noise looks like signal.' }
      ]} />
    </>
  )
}

// ---------------------------------------------------------------- Lesson 8
export function Lesson8() {
  return (
    <>
      <LessonHeader n="Module 1 · Lesson 1.8" title="Practical market direction assessment" level="Advanced"
        intro={<>Everything in this module comes together in one repeatable checklist. It ends in one of three answers: bullish bias, bearish bias, or neutral.</>}
        objectives={['Apply the eight-question checklist to any chart', 'State a bias with an invalidation level', 'Practise on real historical charts before seeing the outcome', 'Accept "neutral" as a valid conclusion']} />

      <Callout title="The checklist">
        <ol className="ml-5 list-decimal space-y-1">
          <li>Is the market trending or ranging?</li><li>Are we making HH/HL or LH/LL?</li><li>Where are the major swing highs and lows?</li><li>Has a BOS or CHoCH occurred?</li>
          <li>Is price approaching support or resistance?</li><li>Is the current movement impulsive or corrective?</li><li>What is the higher-timeframe direction?</li><li>What price action would invalidate the current directional bias?</li>
        </ol>
      </Callout>

      <DirectionChecklist />

      <Concept id="l8-invalidation" level="Advanced" title="Bias always comes with invalidation"
        definition={<p>A bias is incomplete until you write the price that proves it wrong. For a bullish bias, that is usually a close below the last higher low; for a bearish bias, a close above the last lower high.</p>}
        why={<p>Invalidation turns an opinion into a plan. It is also where a stop loss naturally belongs in Module 3.</p>}
        scenario={<p>"Bullish on Saab B while it holds above the last higher low on the daily chart." If a daily candle closes below that level, the bias changes to neutral, with no arguing.</p>}
        exercise={<p>For three stocks in the Chartogram scanner, write one line each: bias, invalidation level, and which timeframe it comes from.</p>}
        mistakes={['Moving the invalidation once price gets close.', 'Using a level from a lower timeframe for a higher-timeframe bias.', 'Being "a bit bullish": decide, or call it neutral.']} />

      <Concept id="l8-neutral" level="Advanced" title="Neutral is a valid answer"
        definition={<p>When the checklist gives conflicting answers (range, mixed swings, timeframes disagreeing), the right assessment is <b>neutral / no clear direction</b>.</p>}
        why={<p>Most losing trades come from forcing a view on unclear charts. Recording "neutral" and waiting is a skill.</p>}
        scenario={<p>A stock has made a higher high but also a lower low in the last month, and its weekly trend is flat. A trader writes "neutral, waiting for a close outside 95–108" and moves on to another chart.</p>}
        exercise={<p>In the practice cases below, deliberately answer neutral when you're not sure, and check whether the structure-based reading agreed.</p>}
        mistakes={['Treating neutral as failure.', 'Looking at more and more charts until one supports a trade.', 'Forgetting to revisit a neutral chart once a level breaks.']} />

      <PracticeCases />

      <Quiz id="q-l8" questions={[
        { q: 'The checklist answers: trending, HH/HL, BOS up, near support, corrective pullback, weekly up. The bias is…', options: ['Bullish', 'Bearish', 'Neutral'], answer: 0, why: 'All structural answers agree with the higher timeframe.' },
        { q: 'HH/HL on the daily, but weekly is making LH/LL. The bias is…', options: ['Strongly bullish', 'Neutral / no clear direction', 'Strongly bearish'], answer: 1, why: 'The two highest timeframes conflict.' },
        { q: 'For a bullish bias, invalidation is usually…', options: ['A close below the last higher low', 'Any red candle', 'The day\'s low', 'A round number'], answer: 0, why: 'The last HL is the structural line for an uptrend.' },
        { q: 'Price is in the middle of a well-defined range. The checklist gives…', options: ['Bullish', 'Bearish', 'Neutral'], answer: 2, why: 'A range has no directional dominance.' },
        { q: 'Why record the invalidation level before acting?', options: ['It is required by law', 'It turns an opinion into a testable plan and prevents moving the goalposts', 'It improves win rate automatically', 'Brokers ask for it'], answer: 1, why: 'Deciding in advance removes emotional decisions later.' },
        { q: 'After you called a bullish bias, price fell 8% without breaking the last HL. Your bias was…', options: ['Proven wrong', 'Still valid by its own rule', 'Must be reversed', 'Irrelevant'], answer: 1, why: 'The invalidation was not reached. Judge the plan by its rule, not by discomfort.' }
      ]} />

      <Sessions intro="Sessions that turn Module 1 into a daily routine. Do them on real charts in Chartogram." items={[
        { n: '1.1', title: 'Mark structure by hand', time: '60 min', steps: ['Open a stock in Chartogram on the daily chart with all indicators off.', 'Mark every swing high and low of the last 12 months.', 'Label each HH, HL, LH or LL and mark every BOS and CHoCH.', 'Turn on Swing labels and BOS/CHoCH in Market structure and compare.'] },
        { n: '1.2', title: 'Hidden-future drill', time: '45 min', steps: ['Use the practice cases in Lesson 1.8, or Bar Replay in TradingView.', 'Before revealing, write the trend and the level you expect price to reach next.', 'Score yourself over 10 rounds.'] },
        { n: '1.3', title: 'Top-down routine', time: '15 min daily', steps: ['Weekly: trend and last swing.', 'Daily: trend, last swing high and low.', 'Levels: nearest support and resistance.', 'Write your bias and invalidation level in one line.'] },
        { n: '1.4', title: 'Level reaction study', time: '60 min', steps: ['Mark previous swing highs and lows on a daily chart.', 'For each touch, record bounce, break and hold, or sweep and reverse.', 'Count each outcome.'] }
      ]} />

      <Next items={[['Wyckoff method', 'Accumulation and distribution phases, and how ranges resolve.'], ['Order flow', 'How large orders and liquidity shape price at key levels.'], ['Module 2', 'Indicators and market context: measure what structure shows.']]} />
    </>
  )
}
