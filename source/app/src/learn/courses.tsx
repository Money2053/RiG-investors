import type { ComponentType, ReactNode } from 'react'
import { LessonHeader, Block, Callout, Section, Quiz, type Level } from '../academy/components/Learn'
import { TA1, TA2, TA3, TA4, TA5 } from './ta'
import { PA1, PA2, PA3, PA4, PA5, PA6, PA7, PA8, PA9, PA10, PA11, PA12 } from './pa'
import { OrderBook, CostCalc, LeverageCalc, BondCalc, YieldCurves, FxCalc, CycleWheel, Compound, FeeDrag, Diversify, Valuation, Rebalance } from './widgets'

const T = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="my-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[15px]">
    <thead className="text-gray-500"><tr>{head.map(h => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-gray-200">{r.map((c, j) => <td key={j} className={`py-2 pr-3 align-top ${j === 0 ? 'font-semibold' : ''}`}>{c}</td>)}</tr>)}</tbody>
  </table></div>
)

// ================================================================ Course: How markets work
function MK1() {
  return (<>
    <LessonHeader n="How Markets Work · Lesson 1" title="Exchanges, participants and what a price is" level="Beginner"
      intro={<>A price is simply the last agreed trade between a buyer and a seller. Knowing who trades, where, and why, explains most of what you see on a chart.</>}
      objectives={['Explain what an exchange does', 'Name the main market participants and what drives each one', 'Read bid, ask and last price']} />
    <Section title="Where trading happens">
      <Block label="Exchanges" tone="blue"><p>An exchange (Nasdaq Stockholm, the New York Stock Exchange, Nasdaq in the US, India's NSE) matches buy and sell orders under fixed rules and publishes every trade. Your broker sends your order there, or to another trading venue that must give you a fair price.</p></Block>
      <Block label="Over the counter"><p>Forex and many bonds trade <b>over the counter</b>: between banks and dealers rather than on one central exchange. That is why forex has no single official volume figure.</p></Block>
    </Section>
    <Section title="Who is on the other side">
      <T head={['Participant', 'What they do', 'What moves them']} rows={[
        ['Retail investors', 'Private people trading their own accounts', 'Savings, news, emotion, trends'],
        ['Institutions', 'Pension funds, mutual funds, insurers managing large sums', 'Long-term mandates, benchmarks, flows in and out of funds'],
        ['Market makers', 'Quote a buy and a sell price all day and earn the difference', 'Spread income; they keep risk small'],
        ['High-frequency traders', 'Computer programs trading in milliseconds', 'Tiny price differences between venues'],
        ['Companies and central banks', 'Buybacks, share issues, currency and bond operations', 'Corporate and policy goals, not short-term profit']
      ]} />
    </Section>
    <Section title="Bid, ask and last">
      <p className="text-[16px] leading-relaxed">The <b>bid</b> is the highest price a buyer is offering now; the <b>ask</b> (or offer) is the lowest price a seller will accept. The gap between them is the <b>spread</b>. The <b>last</b> price is the most recent trade, and it is what a chart's candles are built from.</p>
    </Section>
    <Quiz id="q-mk-1" questions={[
      { q: 'What is a price on a chart?', options: ['The company\'s value', 'The most recent agreed trade', 'An average of analysts\' targets', 'The bid'], answer: 1, why: 'Charts are built from traded prices.' },
      { q: 'Why does spot forex have no single official volume?', options: ['It is illegal to publish', 'It trades over the counter, not on one exchange', 'Nobody trades it', 'It only trades on weekends'], answer: 1, why: 'Trading is spread across banks and dealers.' },
      { q: 'Bid 99.95, ask 100.00. What is the spread?', options: ['0.05', '100', '199.95', '0.5'], answer: 0, why: '100.00 − 99.95.' },
      { q: 'Who earns from quoting both a buy and a sell price?', options: ['Retail investors', 'Market makers', 'Central banks', 'Index providers'], answer: 1, why: 'Market makers earn the spread.' }
    ]} />
  </>)
}
function MK2() {
  return (<>
    <LessonHeader n="How Markets Work · Lesson 2" title="The order book and order types" level="Beginner"
      intro={<>Every order either waits in the order book or takes liquidity from it. Choosing the right order type controls the price you pay.</>}
      objectives={['Read an order book', 'Choose between market, limit, stop and stop-limit orders', 'Explain slippage']} />
    <OrderBook />
    <Section title="Order types">
      <T head={['Order', 'What it does', 'Risk']} rows={[
        ['Market', 'Fills immediately at the best prices available', 'Slippage in thin or fast markets'],
        ['Limit', 'Fills only at your price or better', 'May not fill at all'],
        ['Stop (stop-loss)', 'Becomes a market order once a trigger price trades', 'Can fill well past the trigger in a gap'],
        ['Stop-limit', 'Becomes a limit order once triggered', 'May not fill if price jumps past the limit']
      ]} />
      <Callout title="Practical rule">Use limit orders in thinly traded stocks and around the open, when spreads are widest. A stop protects you only as well as the market lets it: over a weekend or a news gap it can fill far from your price.</Callout>
    </Section>
    <Quiz id="q-mk-2" questions={[
      { q: 'You must not pay more than 100.05. Which order?', options: ['Market', 'Limit at 100.05', 'Stop at 100.05', 'None'], answer: 1, why: 'A limit order never fills at a worse price.' },
      { q: 'A stock gaps down through your stop overnight. What happens?', options: ['You are filled exactly at the stop', 'The stop becomes a market order and fills near the open, possibly far below', 'Nothing', 'The order is cancelled'], answer: 1, why: 'Stops do not guarantee the price.' },
      { q: 'What is slippage?', options: ['A broker fee', 'The difference between expected and actual fill price', 'A dividend', 'A tax'], answer: 1, why: 'Larger orders and fast markets cause more slippage.' },
      { q: 'Which order adds liquidity to the book?', options: ['A market order', 'A limit order away from the current price', 'A stop that has triggered', 'None'], answer: 1, why: 'It waits in the book for someone else to trade with it.' }
    ]} />
  </>)
}
function MK3() {
  return (<>
    <LessonHeader n="How Markets Work · Lesson 3" title="Liquidity, spreads and trading costs" level="Beginner"
      intro={<>Costs are certain; profits are not. Small costs repeated many times decide whether active trading can work at all.</>}
      objectives={['Explain liquidity and why it changes during the day', 'List every cost of a trade', 'Calculate your yearly trading cost']} />
    <Section title="Liquidity">
      <p className="text-[16px] leading-relaxed"><b>Liquidity</b> is how easily you can trade without moving the price. Large companies and major currency pairs are very liquid, with tight spreads. Small companies, the first minutes after the open and holidays are less liquid, so spreads widen and orders move the price more.</p>
    </Section>
    <CostCalc />
    <Section title="Costs to count">
      <T head={['Cost', 'When you pay it']} rows={[
        ['Spread', 'Every round trip: you buy at the ask and sell at the bid'],
        ['Commission (courtage)', 'Each buy and each sell'],
        ['Currency exchange fee', 'Buying and selling foreign shares from a SEK account'],
        ['Financing / overnight fee', 'Holding leveraged products such as CFDs or margin positions'],
        ['Fund fees', 'Every year, taken from the fund\'s value'],
        ['Tax', 'Depends on the account: in a Swedish ISK a yearly standard tax on the account value instead of tax on each gain']
      ]} />
    </Section>
    <Quiz id="q-mk-3" questions={[
      { q: 'When are spreads usually widest?', options: ['Mid-session in large stocks', 'Around the open and in thinly traded stocks', 'Always the same', 'Only on Fridays'], answer: 1, why: 'Liquidity is lowest then.' },
      { q: '50 round trips a year at 0.6% each costs about…', options: ['0.6% of one trade', '30% of the trade size', '6%', 'Nothing'], answer: 1, why: '50 × 0.6% = 30% of the trade size.' },
      { q: 'Which cost applies when a SEK account buys a US stock?', options: ['Currency exchange fee', 'Stamp duty', 'No costs', 'Only spread'], answer: 0, why: 'SEK must be exchanged into USD, and back when you sell.' },
      { q: 'How is a Swedish ISK taxed?', options: ['30% on each gain', 'A yearly standard tax based on the account value', 'Never', 'Only on dividends'], answer: 1, why: 'ISK uses a standard yield taxed yearly; check Skatteverket for the current year\'s rate and tax-free amount.' }
    ]} />
  </>)
}
function MK4() {
  return (<>
    <LessonHeader n="How Markets Work · Lesson 4" title="Instruments: what you can trade" level="Intermediate"
      intro={<>Stocks, funds, indices, currencies, commodities, crypto and derivatives behave differently and carry different risks. Know what you own.</>}
      objectives={['Describe the main instrument types', 'Explain how leverage changes risk', 'Recognise products that can lose more than you put in']} />
    <T head={['Instrument', 'What it is', 'Key point']} rows={[
      ['Stock', 'A share of ownership in a company', 'You share in profits and losses; dividends are not guaranteed'],
      ['Fund / ETF', 'A basket of assets in one product; an ETF trades on an exchange', 'Instant diversification; check the yearly fee'],
      ['Index', 'A measured basket (S&P 500, OMXS30, Nifty 50)', 'You cannot buy an index directly, only products that track it'],
      ['Forex', 'One currency priced in another (EURUSD, USDSEK)', 'Moves on interest rates and growth; usually traded with leverage'],
      ['Commodity', 'Gold, oil, metals, grains', 'Often traded through futures or ETFs, which can differ from spot'],
      ['Crypto', 'Digital tokens such as Bitcoin and Ether', 'Trades all week, very volatile, uneven investor protection'],
      ['Futures and options', 'Contracts on the future price of an asset', 'Leverage and expiry dates; options can expire worthless'],
      ['CFDs, mini futures, certificates', 'Leveraged products from a bank or broker', 'Small moves become big gains or losses; check the issuer and costs']
    ]} />
    <LeverageCalc />
    <Quiz id="q-mk-4" questions={[
      { q: 'You use 5× leverage and the price falls 20%. Your own money falls…', options: ['20%', '100%', '4%', '5%'], answer: 1, why: '5 × 20% = 100%.' },
      { q: 'Can you buy the S&P 500 index itself?', options: ['Yes, directly', 'No, only products that track it, such as funds and ETFs', 'Only in the US', 'Only with options'], answer: 1, why: 'An index is a measurement, not a security.' },
      { q: 'What is the main advantage of a broad index fund?', options: ['Guaranteed return', 'Diversification at a low cost', 'Leverage', 'No risk'], answer: 1, why: 'One product spreads risk across many companies.' },
      { q: 'Which can expire worthless?', options: ['A stock', 'An option', 'A broad index fund', 'Cash'], answer: 1, why: 'Options have an expiry date.' }
    ]} />
  </>)
}
function MK5() {
  return (<>
    <LessonHeader n="How Markets Work · Lesson 5" title="Market hours, settlement and corporate actions" level="Beginner"
      intro={<>When markets open, when trades settle, and what dividends and splits do to a chart.</>}
      objectives={['Know the main trading hours in Stockholm time', 'Explain settlement', 'Read dividends and splits on a chart']} />
    <T head={['Market', 'Regular hours (Stockholm time, approx.)']} rows={[
      ['Nasdaq Stockholm', '09:00–17:30'],
      ['US stocks (NYSE, Nasdaq)', '15:30–22:00 (moves an hour for a few weeks a year when daylight-saving dates differ)'],
      ['India (NSE)', 'About 04:45–11:00 in winter (09:15–15:30 India time)'],
      ['Forex', 'Around the clock from Sunday evening to Friday evening'],
      ['Crypto', 'Every day, all day']
    ]} />
    <Section title="Settlement">
      <p className="text-[16px] leading-relaxed">A trade is agreed instantly but <b>settles</b> later, when money and shares actually change hands: one business day after the trade in the US (T+1) and two in most of Europe (T+2), with Europe planning a move to T+1.</p>
    </Section>
    <Section title="Corporate actions">
      <Block label="Dividends"><p>On the <b>ex-dividend date</b> the share price usually drops by about the dividend, because new buyers no longer receive it. That drop is not a loss for holders: they receive the cash.</p></Block>
      <Block label="Splits"><p>In a 2-for-1 split each share becomes two at half the price. The company's value does not change. Charts are adjusted so the history stays comparable; unadjusted data shows a false crash.</p></Block>
    </Section>
    <Quiz id="q-mk-5" questions={[
      { q: 'When do US regular trading hours start in Stockholm time?', options: ['09:00', '15:30', '22:00', '01:00'], answer: 1, why: '09:30 New York time is 15:30 Stockholm time most of the year.' },
      { q: 'A stock pays a 5 SEK dividend. On the ex-date the price typically…', options: ['Rises 5', 'Falls about 5', 'Doesn\'t move', 'Halves'], answer: 1, why: 'The dividend leaves the company\'s value.' },
      { q: 'After a 2-for-1 split, the company is worth…', options: ['Double', 'Half', 'The same', 'Nothing'], answer: 2, why: 'More shares at a lower price: same total value.' },
      { q: 'What does T+1 mean?', options: ['Trading starts 1 hour late', 'Settlement one business day after the trade', 'A 1% fee', 'One trade per day'], answer: 1, why: 'Money and shares change hands a day later.' }
    ]} />
  </>)
}

// ================================================================ Course: Macro and the economy
function MC1() {
  return (<>
    <LessonHeader n="Macro and the Economy · Lesson 1" title="Central banks and interest rates" level="Beginner"
      intro={<>The policy interest rate is the price of money. It changes what bonds pay, what companies are worth, and where currencies go.</>}
      objectives={['Name the central banks that matter for your markets', 'Explain how a rate change spreads through markets', 'Read a central bank decision in terms of expectations']} />
    <T head={['Central bank', 'Currency', 'Policy rate', 'Main goal']} rows={[
      ['Federal Reserve (Fed)', 'USD', 'Federal funds rate', 'Stable prices and maximum employment'],
      ['European Central Bank (ECB)', 'EUR', 'Deposit facility rate', 'Price stability, inflation around 2%'],
      ['Sveriges Riksbank', 'SEK', 'Policy rate (styrräntan)', 'Inflation target of 2% (CPIF)'],
      ['Reserve Bank of India (RBI)', 'INR', 'Repo rate', 'Inflation target of 4% within a band']
    ]} />
    <Section title="How a rate change spreads">
      <div className="grid gap-2 sm:grid-cols-4">{[['1. Policy rate', 'The central bank changes the rate it pays or charges banks.'], ['2. Loans and bonds', 'Mortgage, company and government borrowing costs follow.'], ['3. Valuations', 'Future profits are discounted at a higher or lower rate, so stock values change.'], ['4. Currency', 'Higher rates tend to attract money and support the currency.']].map(([a, b]) => <div key={a} className="rounded-2xl bg-teal-50 p-4"><b>{a}</b><p className="m-0 mt-1 text-[15px] text-gray-700">{b}</p></div>)}</div>
      <Callout title="Expectations matter more than the decision">Markets price expected rate moves in advance. A cut that everyone expected may barely move prices; a smaller-than-expected cut can make stocks fall. Always compare the decision with what was expected.</Callout>
    </Section>
    <Quiz id="q-mc-1" questions={[
      { q: 'Which central bank sets the Swedish policy rate?', options: ['ECB', 'Riksbank', 'Fed', 'IMF'], answer: 1, why: 'Sveriges Riksbank.' },
      { q: 'Rates rise more than expected. Typical first reaction in bonds?', options: ['Prices rise', 'Prices fall', 'No effect', 'Bonds stop trading'], answer: 1, why: 'Existing bonds become less attractive.' },
      { q: 'Why can stocks fall after a rate cut?', options: ['Cuts are always bad', 'The cut was smaller than expected, or signals a weak economy', 'Taxes rise', 'They can\'t'], answer: 1, why: 'Prices react to the surprise.' },
      { q: 'Higher rates in a country tend to…', options: ['Weaken its currency', 'Support its currency', 'Have no effect on currency', 'Close its stock market'], answer: 1, why: 'Higher returns attract capital, all else equal.' }
    ]} />
  </>)
}
function MC2() {
  return (<>
    <LessonHeader n="Macro and the Economy · Lesson 2" title="Inflation, growth and the economic calendar" level="Intermediate"
      intro={<>A few scheduled numbers move whole markets. Learn which ones, when they come, and why the surprise matters more than the number.</>}
      objectives={['Name the key economic releases', 'Explain consensus and surprise', 'Plan around high-impact releases']} />
    <T head={['Release', 'Measures', 'Why markets care']} rows={[
      ['CPI (consumer prices)', 'Inflation for households', 'Drives central bank decisions'],
      ['PCE (US)', 'The Fed\'s preferred inflation gauge', 'Same, closer to Fed thinking'],
      ['Jobs report (US NFP)', 'Jobs added and unemployment, usually the first Friday of the month', 'Strength of the economy, wage pressure'],
      ['PMI surveys', 'Purchasing managers\' view of activity; above 50 = expansion', 'Early, timely signal of turning points'],
      ['GDP', 'Total output of the economy', 'Confirms the trend, but arrives late'],
      ['Central bank decisions', 'Rate and guidance', 'Reprices every asset']
    ]} />
    <Section title="Consensus and surprise">
      <p className="text-[16px] leading-relaxed">Before each release, economists publish a forecast: the <b>consensus</b>. Markets move on the <b>surprise</b>, the gap between the actual number and the consensus. Hot inflation (above consensus) usually lifts bond yields and the currency and weighs on growth stocks; weak data does the reverse, unless it is so weak that it raises recession fears.</p>
    </Section>
    <Quiz id="q-mc-2" questions={[
      { q: 'CPI comes in exactly as expected. Likely reaction?', options: ['A big move', 'Usually small: it was already priced in', 'Markets close', 'Gold doubles'], answer: 1, why: 'No surprise, little news.' },
      { q: 'A PMI of 47 means…', options: ['Expansion', 'Contraction', 'Inflation of 47%', 'Nothing'], answer: 1, why: 'Below 50 signals contraction.' },
      { q: 'Inflation is above consensus. Typical effect on bond yields?', options: ['Fall', 'Rise', 'No effect', 'Go to zero'], answer: 1, why: 'Markets expect tighter policy.' },
      { q: 'Which number arrives late but confirms the trend?', options: ['PMI', 'GDP', 'Weekly jobless claims', 'Consensus'], answer: 1, why: 'GDP is published well after the quarter ends.' }
    ]} />
  </>)
}
function MC3() {
  return (<>
    <LessonHeader n="Macro and the Economy · Lesson 3" title="Bonds and the yield curve" level="Intermediate"
      intro={<>Bond yields are the economy's interest rates for every time horizon. Their shape, the yield curve, is one of the most watched signals in finance.</>}
      objectives={['Explain why bond prices and yields move in opposite directions', 'Read normal, flat and inverted curves', 'Connect yields to stock valuations']} />
    <BondCalc />
    <YieldCurves />
    <Section title="Why stock investors watch yields">
      <p className="text-[16px] leading-relaxed">A company's value is its future profits discounted back to today. Higher yields mean a higher discount rate, which hurts companies whose profits lie far in the future (fast-growing technology companies) more than steady, profitable ones. Rising <b>real</b> yields (after inflation) also tend to weigh on gold, which pays no interest.</p>
    </Section>
    <Quiz id="q-mc-3" questions={[
      { q: 'Market yields rise. Existing bond prices…', options: ['Rise', 'Fall', 'Stay fixed', 'Double'], answer: 1, why: 'Their fixed coupons are now less attractive.' },
      { q: 'Which falls more when yields rise 1 point?', options: ['A 2-year bond', 'A 30-year bond', 'Both the same', 'Neither'], answer: 1, why: 'Longer bonds have more duration.' },
      { q: 'An inverted curve means…', options: ['Long yields above short yields', 'Short yields above long yields', 'All yields are zero', 'Stocks must fall tomorrow'], answer: 1, why: 'It often signals expected rate cuts and slower growth, with long and variable delays.' },
      { q: 'Rising yields tend to hurt which stocks most?', options: ['Those whose profits lie far in the future', 'Utilities only', 'None', 'Banks only'], answer: 0, why: 'Distant profits are discounted more heavily.' }
    ]} />
  </>)
}
function MC4() {
  return (<>
    <LessonHeader n="Macro and the Economy · Lesson 4" title="Currencies and global money" level="Intermediate"
      intro={<>A Swedish investor in US or Indian stocks owns the currency too. Currencies move on interest rate differences, growth and risk appetite.</>}
      objectives={['Calculate a foreign stock\'s return in SEK', 'List what drives exchange rates', 'Explain the dollar\'s role in risk-off periods']} />
    <FxCalc />
    <T head={['Driver', 'Effect on a currency (all else equal)']} rows={[
      ['Higher interest rates than other countries', 'Stronger'],
      ['Faster growth and trade surplus', 'Stronger'],
      ['High inflation', 'Weaker over time'],
      ['Global fear (risk-off)', 'Safe havens such as USD, CHF and JPY often strengthen; smaller currencies such as SEK often weaken'],
      ['Commodity prices', 'Matter for commodity exporters such as Norway (oil) and Australia (metals)']
    ]} />
    <Quiz id="q-mc-4" questions={[
      { q: 'A US stock rises 10% and USD/SEK falls 10%. Your SEK return is about…', options: ['+20%', '−1%', '+10%', '0%'], answer: 1, why: '1.10 × 0.90 − 1 = −1%.' },
      { q: 'In a global sell-off, SEK typically…', options: ['Strengthens', 'Weakens', 'Is fixed', 'Doubles'], answer: 1, why: 'Small currencies tend to weaken when investors seek safety.' },
      { q: 'Which usually strengthens a currency?', options: ['Higher relative interest rates', 'High inflation', 'Falling exports', 'Political turmoil'], answer: 0, why: 'Higher returns attract capital.' },
      { q: 'Which is a classic safe-haven currency?', options: ['CHF', 'SEK', 'TRY', 'ZAR'], answer: 0, why: 'The Swiss franc, along with USD and JPY.' }
    ]} />
  </>)
}
function MC5() {
  return (<>
    <LessonHeader n="Macro and the Economy · Lesson 5" title="The business cycle and sector rotation" level="Advanced"
      intro={<>Economies move through expansion and slowdown. Different sectors have tended to lead at different stages, which helps you read what a market is pricing.</>}
      objectives={['Name the four phases of the cycle', 'Match sectors with phases', 'Know the limits of cycle-based investing']} />
    <CycleWheel />
    <Callout title="Markets look ahead">Stock markets often bottom while the economic news is still bad, and peak while it is still good, because prices reflect expected profits. That is why the cycle is useful for understanding moves, and dangerous as a timing tool.</Callout>
    <Quiz id="q-mc-5" questions={[
      { q: 'Which sectors have often held up best in a slowdown?', options: ['Consumer staples, health care, utilities', 'Small-cap cyclicals', 'Airlines', 'Mining'], answer: 0, why: 'Their demand changes less with the economy.' },
      { q: 'Why do stocks often bottom before the economy?', options: ['They look ahead to expected profits', 'By law', 'Because of dividends', 'They don\'t'], answer: 0, why: 'Prices discount the future.' },
      { q: 'Late cycle is often marked by…', options: ['Rising inflation and rates, tight capacity', 'Falling rates and spare capacity', 'Recession', 'Zero growth'], answer: 0, why: 'The economy runs hot near the peak.' },
      { q: 'How should you use the cycle model?', options: ['As an exact timetable', 'As a rough map of what the market may be pricing', 'To ignore risk', 'To pick one stock'], answer: 1, why: 'Real cycles vary in length and break patterns.' }
    ]} />
  </>)
}

// ================================================================ Course: Investing fundamentals
function IV1() {
  return (<>
    <LessonHeader n="Investing Fundamentals · Lesson 1" title="Compounding and time" level="Beginner"
      intro={<>Compounding means earning returns on earlier returns. Over decades, time and regular saving matter more than finding the perfect investment.</>}
      objectives={['Explain compounding', 'Estimate doubling time with the rule of 72', 'See how starting early changes the result']} />
    <Compound />
    <Block label="The rule of 72" tone="blue"><p>Divide 72 by the yearly return to estimate how many years it takes to double: at 6% about 12 years, at 9% about 8 years. It is an approximation that works well for returns between about 4% and 12%.</p></Block>
    <Quiz id="q-iv-1" questions={[
      { q: 'At about 8% a year, money doubles in roughly…', options: ['4 years', '9 years', '20 years', '30 years'], answer: 1, why: '72 ÷ 8 = 9.' },
      { q: 'What drives compounding most over 30 years?', options: ['The first year\'s return', 'Time in the market and regular saving', 'Picking one great stock', 'Trading often'], answer: 1, why: 'Growth on growth needs time.' },
      { q: 'Does the calculator\'s steady return reflect real markets?', options: ['Yes, exactly', 'No: real returns vary, including losing years', 'Only for bonds', 'Only in ISK'], answer: 1, why: 'It shows the average path, not the bumpy reality.' }
    ]} />
  </>)
}
function IV2() {
  return (<>
    <LessonHeader n="Investing Fundamentals · Lesson 2" title="Fees, costs and taxes" level="Beginner"
      intro={<>A fee looks small in one year and large over thirty. It is one of the few things an investor fully controls.</>}
      objectives={['Measure the long-term cost of fund fees', 'Compare active and index funds on cost', 'Know how the account type affects tax']} />
    <FeeDrag />
    <Section title="Active or index?">
      <p className="text-[16px] leading-relaxed">An <b>index fund</b> buys the whole market at low cost. An <b>active fund</b> tries to beat it and charges more. Long-running studies such as S&P's SPIVA reports find that most active funds trail their index over 10–15 years after fees. Some do beat it; picking them in advance is the hard part.</p>
    </Section>
    <Block label="Account type in Sweden"><p>In an <b>ISK</b> or a <b>kapitalförsäkring</b> you pay a yearly standard tax based on the account value instead of tax on each sale, which suits frequent changes and long holding. In an ordinary <b>aktie- och fondkonto (AF)</b> you pay tax on realised gains and dividends. Rates and any tax-free amount change: check Skatteverket for the current year.</p></Block>
    <Quiz id="q-iv-2" questions={[
      { q: 'Why do fees matter more over long periods?', options: ['They are charged every year and compound', 'They rise each year by law', 'They don\'t', 'Only in bad years'], answer: 0, why: 'Each year\'s fee also removes the growth it would have earned.' },
      { q: 'What do long-term studies find about most active funds after fees?', options: ['They beat the index', 'They trail the index', 'They match exactly', 'They are tax-free'], answer: 1, why: 'Most trail over 10–15 years after fees.' },
      { q: 'In a Swedish ISK you pay tax…', options: ['On each gain', 'As a yearly standard tax on the account value', 'Never', 'Only when you withdraw'], answer: 1, why: 'ISK uses a standard yield.' }
    ]} />
  </>)
}
function IV3() {
  return (<>
    <LessonHeader n="Investing Fundamentals · Lesson 3" title="Risk and diversification" level="Intermediate"
      intro={<>Risk is the chance of a large or permanent loss, and the swings you must live through. Diversification is the one way to reduce risk without lowering expected return.</>}
      objectives={['Tell volatility from permanent loss', 'Show how correlation lowers portfolio risk', 'Spot concentration risk in your own holdings']} />
    <Diversify />
    <Section title="Two kinds of risk">
      <T head={['Risk', 'Example', 'Can diversification remove it?']} rows={[
        ['Company-specific', 'A failed product, fraud, a lost lawsuit', 'Mostly yes, by owning many companies'],
        ['Market-wide', 'Recession, rate shock, war', 'No: it affects nearly everything. Manage it with your mix of stocks, bonds and cash'],
        ['Concentration', 'Most of your money in one sector or country', 'Yes, by spreading across sectors and regions']
      ]} />
    </Section>
    <Quiz id="q-iv-3" questions={[
      { q: 'Two assets with correlation 1 combined have volatility…', options: ['Lower than the average', 'Equal to the weighted average', 'Zero', 'Higher than both'], answer: 1, why: 'No diversification benefit at correlation 1.' },
      { q: 'Which risk can owning 30+ companies mostly remove?', options: ['Market-wide risk', 'Company-specific risk', 'Inflation', 'Currency'], answer: 1, why: 'One company\'s problem matters less.' },
      { q: 'Most of a portfolio is in three defence stocks. The main risk is…', options: ['Concentration', 'Too much diversification', 'Currency only', 'None'], answer: 0, why: 'One sector\'s bad news hits most of the money.' }
    ]} />
  </>)
}
function IV4() {
  return (<>
    <LessonHeader n="Investing Fundamentals · Lesson 4" title="Financial statements and valuation" level="Intermediate"
      intro={<>Three statements describe a company: what it earned, what it owns and owes, and the cash it really produced. A few ratios turn them into a view on price.</>}
      objectives={['Read the three financial statements at a high level', 'Calculate P/E, earnings yield, FCF yield and EV/EBITDA', 'Know why cash flow matters more than profit alone']} />
    <T head={['Statement', 'Shows', 'Look for']} rows={[
      ['Income statement', 'Revenue, costs and profit over a period', 'Revenue growth, stable or rising margins'],
      ['Balance sheet', 'Assets, debt and equity at one date', 'Debt that is manageable relative to earnings'],
      ['Cash flow statement', 'Cash in and out from operations, investment and financing', 'Free cash flow close to or above profit']
    ]} />
    <Valuation />
    <Callout title="Profit is an opinion, cash is a fact">Accounting profit includes estimates. Free cash flow (operating cash flow minus investment) shows the cash a business really generates. A company that reports profits but rarely turns them into cash deserves a closer look.</Callout>
    <Quiz id="q-iv-4" questions={[
      { q: 'P/E of 20 means…', options: ['You pay 20 for each 1 of yearly earnings', '20% return', '20 years to bankruptcy', 'Debt is 20'], answer: 0, why: 'Price ÷ earnings per share.' },
      { q: 'P/E 20 equals an earnings yield of…', options: ['20%', '5%', '2%', '0.2%'], answer: 1, why: '1 ÷ 20 = 5%.' },
      { q: 'Enterprise value is…', options: ['Market value only', 'Market value plus net debt', 'Revenue', 'Book value'], answer: 1, why: 'The price of the whole business including debt.' },
      { q: 'Which statement shows the cash a business really produced?', options: ['Income statement', 'Cash flow statement', 'Annual letter', 'Press release'], answer: 1, why: 'Free cash flow comes from it.' }
    ]} />
  </>)
}
function IV5() {
  return (<>
    <LessonHeader n="Investing Fundamentals · Lesson 5" title="Building a long-term portfolio" level="Intermediate"
      intro={<>A simple plan you can follow for years beats a clever one you abandon in the first crash.</>}
      objectives={['Choose a mix of stocks, bonds and cash that fits your time horizon', 'Rebalance on a schedule', 'Write an investment plan you can keep']} />
    <Section title="A simple structure">
      <T head={['Part', 'Role', 'Typical holdings']} rows={[
        ['Buffer', 'Money you may need within a year or two', 'Savings account'],
        ['Core', 'Long-term growth, most of the money', 'Low-cost global and Swedish index funds'],
        ['Stability', 'Lowers swings, money for rebalancing in crashes', 'Bond or interest funds'],
        ['Satellite', 'Your own ideas, kept small', 'Individual stocks you have researched']
      ]} />
    </Section>
    <Rebalance />
    <Block label="Your one-page plan" tone="green"><p>Write down: goal and time horizon; target mix; monthly saving; the account type; when you rebalance; and what you will do in a 30% fall (for example: keep saving, rebalance, sell nothing). Read it before every big decision.</p></Block>
    <Quiz id="q-iv-5" questions={[
      { q: 'Where should money needed next year be kept?', options: ['In single stocks', 'In a buffer such as a savings account', 'In leveraged products', 'In crypto'], answer: 1, why: 'Short-term money should not depend on markets.' },
      { q: 'Stocks rose and are now 70% against a 60% target. Rebalancing means…', options: ['Buying more stocks', 'Moving some money from stocks to bonds', 'Selling everything', 'Doing nothing ever'], answer: 1, why: 'Bring the mix back to target.' },
      { q: 'What is the main purpose of a written plan?', options: ['To beat the market every year', 'To keep decisions consistent when emotions run high', 'Tax avoidance', 'To trade more'], answer: 1, why: 'Plans protect you from panic and euphoria.' }
    ]} />
  </>)
}

// ================================================================ registry
export interface Lesson { id: string; n: string; title: string; level: Level; quiz: string; C: ComponentType }
export interface Course { id: string; name: string; sub: string; color: string; lessons: Lesson[] }
const L = (id: string, n: string, title: string, level: Level, quiz: string, C: ComponentType): Lesson => ({ id, n, title, level, quiz, C })

export const COURSES: Course[] = [
  { id: 'mk', name: 'How Markets Work', sub: 'Exchanges, order books, costs, instruments and trading hours', color: '#0f766e', lessons: [
    L('mk-1', '1', 'Exchanges, participants and prices', 'Beginner', 'q-mk-1', MK1), L('mk-2', '2', 'The order book and order types', 'Beginner', 'q-mk-2', MK2),
    L('mk-3', '3', 'Liquidity, spreads and costs', 'Beginner', 'q-mk-3', MK3), L('mk-4', '4', 'Instruments and leverage', 'Intermediate', 'q-mk-4', MK4),
    L('mk-5', '5', 'Hours, settlement, corporate actions', 'Beginner', 'q-mk-5', MK5)] },
  { id: 'mc', name: 'Macro and the Economy', sub: 'Central banks, inflation data, bonds, currencies and the business cycle', color: '#1d4ed8', lessons: [
    L('mc-1', '1', 'Central banks and interest rates', 'Beginner', 'q-mc-1', MC1), L('mc-2', '2', 'Inflation, growth and the calendar', 'Intermediate', 'q-mc-2', MC2),
    L('mc-3', '3', 'Bonds and the yield curve', 'Intermediate', 'q-mc-3', MC3), L('mc-4', '4', 'Currencies and global money', 'Intermediate', 'q-mc-4', MC4),
    L('mc-5', '5', 'The business cycle and sectors', 'Advanced', 'q-mc-5', MC5)] },
  { id: 'ta', name: 'Technical Analysis: Top 5 Concepts', sub: 'Trend and structure, support and resistance, chart patterns, candlestick patterns, indicators and volume', color: '#7c3aed', lessons: [
    L('ta-1', '1', 'Trend and market structure', 'Beginner', 'q-ta-1', TA1), L('ta-2', '2', 'Support and resistance', 'Beginner', 'q-ta-2', TA2),
    L('ta-3', '3', 'Chart patterns', 'Intermediate', 'q-ta-3', TA3), L('ta-4', '4', 'Candlestick patterns', 'Beginner', 'q-ta-4', TA4),
    L('ta-5', '5', 'Indicators, volume and the checklist', 'Intermediate', 'q-ta-5', TA5)] },
  { id: 'pa', name: 'Price Action Trading', sub: 'Reading bars, 10 bar patterns, 10 candlestick patterns, 10 chart patterns, strategy, support and resistance, channels and trading records', color: '#be123c', lessons: [
    L('pa-1', '1', 'What price action trading is', 'Beginner', 'q-pa-1', PA1), L('pa-2', '2', 'Reading one bar', 'Beginner', 'q-pa-2', PA2),
    L('pa-3', '3', 'Two and three bars', 'Beginner', 'q-pa-3', PA3), L('pa-4', '4', 'Reversal bar patterns', 'Intermediate', 'q-pa-4', PA4),
    L('pa-5', '5', 'Volatility bar patterns', 'Intermediate', 'q-pa-5', PA5), L('pa-6', '6', 'Candlesticks: sentiment and two-candle', 'Intermediate', 'q-pa-6', PA6),
    L('pa-7', '7', 'Candlesticks: one- and three-candle', 'Intermediate', 'q-pa-7', PA7), L('pa-8', '8', 'Reversal chart patterns', 'Intermediate', 'q-pa-8', PA8),
    L('pa-9', '9', 'Continuation chart patterns', 'Intermediate', 'q-pa-9', PA9), L('pa-10', '10', 'Strategy: bias, setup, exit', 'Advanced', 'q-pa-10', PA10),
    L('pa-11', '11', 'Support, resistance and channels', 'Intermediate', 'q-pa-11', PA11), L('pa-12', '12', 'Records, real charts, final assessment', 'Advanced', 'q-pa-final', PA12)] },
  { id: 'iv', name: 'Investing Fundamentals', sub: 'Compounding, fees, diversification, valuation and building a portfolio', color: '#b45309', lessons: [
    L('iv-1', '1', 'Compounding and time', 'Beginner', 'q-iv-1', IV1), L('iv-2', '2', 'Fees, costs and taxes', 'Beginner', 'q-iv-2', IV2),
    L('iv-3', '3', 'Risk and diversification', 'Intermediate', 'q-iv-3', IV3), L('iv-4', '4', 'Financial statements and valuation', 'Intermediate', 'q-iv-4', IV4),
    L('iv-5', '5', 'Building a long-term portfolio', 'Intermediate', 'q-iv-5', IV5)] }
]
