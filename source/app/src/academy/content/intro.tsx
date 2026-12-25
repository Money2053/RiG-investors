import { useState, type ReactNode } from 'react'
import { LessonHeader, Quiz, Callout } from '../components/Learn'
import { Fig } from './kit'

export const COURSE_NAME = 'Read, Test, Trade'
export const COURSE_SUB = 'The complete trading process: from reading a chart to a tested, risk-controlled plan'

const STEPS: [string, string, string, string][] = [
  ['1', 'Read', 'Market analysis', 'What is price doing? Trend, structure, levels.'],
  ['2', 'Context', 'Indicators and market context', 'Measure momentum and volatility; know the calendar.'],
  ['3', 'Test', 'Strategy development and testing', 'Turn the reading into rules and prove them on history.'],
  ['4', 'Protect', 'Risk, psychology and journaling', 'Size from the stop, manage yourself, review everything.'],
  ['5', 'Trade', 'Capstone: forward test and go live', 'Demo first, then small real risk with written rules.']
]

const IDEAS: { n: number; title: string; body: ReactNode; who: string; link: string; lesson: string }[] = [
  { n: 1, title: 'Price reflects behaviour', body: <>Every candle is the result of buyers and sellers acting on fear, greed and information. Price movement is the record of that behaviour, so reading price comes first.</>, who: 'Munehisa Homma, 1700s', link: 'ch1-l1', lesson: 'Lesson 1.1' },
  { n: 2, title: 'Trends move in swings', body: <>Markets rarely move in straight lines. An uptrend makes higher highs and higher lows; a downtrend lower highs and lower lows. A trend continues until its structure breaks.</>, who: 'Charles Dow, around 1900', link: 'ch1-l2', lesson: 'Lessons 1.2–1.3' },
  { n: 3, title: 'Indicators summarise, they don\'t predict', body: <>RSI, moving averages and ATR are calculations on price. They help measure momentum and volatility, but they contain nothing that price doesn't. Structure first, indicators second.</>, who: 'J. Welles Wilder, 1978', link: 'ch2-l1', lesson: 'Module 2' },
  { n: 4, title: 'An edge is proven, not felt', body: <>A strategy has an edge only if its rules show positive expectancy over many trades, after costs, on data it was not tuned on. Win rate alone tells you nothing.</>, who: 'Van Tharp and Robert Pardo, 1990s', link: 'ch3-l2', lesson: 'Module 3' },
  { n: 5, title: 'Risk is set by the stop', body: <>Decide where you are wrong, then size the position so that loss is a small, fixed part of the account (1R). Small risk is what keeps you trading through losing streaks.</>, who: 'Ed Seykota and the Market Wizards, 1989', link: 'ch4-l1', lesson: 'Lesson 4.1' },
  { n: 6, title: 'Process beats outcome', body: <>Any single trade is random. Judge yourself on following your rules, keep a journal, and let results be judged over many trades.</>, who: 'Kahneman and Tversky, 1979; Mark Douglas, 2000', link: 'ch4-l2', lesson: 'Lessons 4.2–4.3' }
]

type Topic = 'Analysis' | 'Testing' | 'Risk and psychology' | 'Investing'
const HISTORY: { y: string; era: 0 | 1 | 2; topic: Topic; who: string; what: ReactNode; link: string; lesson: string }[] = [
  { y: '1700s', era: 0, topic: 'Analysis', who: 'Munehisa Homma, Dojima rice exchange, Osaka', what: 'Recorded rice prices and traders\' mood. His work is credited as the root of Japanese candlestick charting.', link: 'ch1-l4', lesson: 'Lesson 1.4: candles' },
  { y: '1899–1902', era: 0, topic: 'Analysis', who: 'Charles Dow, The Wall Street Journal', what: 'Editorials describing trends as series of rising or falling peaks and troughs, confirmed by more than one index. Later organised as Dow Theory by S. A. Nelson, William Hamilton and Robert Rhea.', link: 'ch1-l2', lesson: 'Lesson 1.2: trends' },
  { y: '1923', era: 0, topic: 'Risk and psychology', who: 'Jesse Livermore, in Edwin Lefèvre\'s Reminiscences of a Stock Operator', what: 'A thinly fictionalised account of Livermore\'s trading: follow the main trend, cut losses, sit tight on winners, and respect your own rules.', link: 'ch5-l1', lesson: 'Lesson 5.1: going live' },
  { y: '1930s', era: 0, topic: 'Analysis', who: 'Richard Wyckoff', what: 'Taught that large operators accumulate and distribute inside ranges before a trend, and that supply and demand show in price and volume.', link: 'ch1-l3', lesson: 'Lesson 1.3: structure' },
  { y: '1934 / 1949', era: 0, topic: 'Investing', who: 'Benjamin Graham', what: <><em>Security Analysis</em> (with David Dodd) and <em>The Intelligent Investor</em>: value, margin of safety, and the investor's own behaviour as the main risk.</>, link: 'ch2-l6', lesson: 'Lesson 2.6: company basics' },
  { y: '1946', era: 0, topic: 'Testing', who: 'Stanislaw Ulam and John von Neumann, Los Alamos', what: 'Developed the Monte Carlo method: estimate odds by simulating random outcomes thousands of times.', link: 'ch3-l3', lesson: 'Lesson 3.3: Monte Carlo' },
  { y: '1956', era: 1, topic: 'Risk and psychology', who: 'John L. Kelly Jr., Bell Labs', what: 'The Kelly criterion: the bet size that grows capital fastest for a known edge. Ed Thorp later applied it to blackjack and markets.', link: 'ch4-l1', lesson: 'Lesson 4.1: sizing' },
  { y: '1978', era: 1, topic: 'Analysis', who: 'J. Welles Wilder', what: <><em>New Concepts in Technical Trading Systems</em> introduced RSI, the Average True Range and the Parabolic SAR.</>, link: 'ch2-l2', lesson: 'Lessons 2.2–2.3: RSI and ATR' },
  { y: '1979', era: 1, topic: 'Risk and psychology', who: 'Daniel Kahneman and Amos Tversky', what: 'Prospect theory: losses feel roughly twice as painful as equal gains. This explains moving stops and cutting winners early.', link: 'ch4-l2', lesson: 'Lesson 4.2: psychology' },
  { y: '1983', era: 1, topic: 'Testing', who: 'Richard Dennis and William Eckhardt, the Turtle Traders', what: 'Dennis bet Eckhardt that trading could be taught. They trained novices with fully written rules, and several became successful traders.', link: 'ch3-l5', lesson: 'Lesson 3.5: strategy cards' },
  { y: '1980s', era: 1, topic: 'Analysis', who: 'J. Peter Steidlmayer, Chicago Board of Trade', what: 'Market Profile: shows where the market spent time and built value. The forerunner of today\'s volume profile.', link: 'ch2-l4', lesson: 'Lesson 2.4: volume profile' },
  { y: '1988', era: 1, topic: 'Analysis', who: 'Berkowitz, Logue and Noser', what: 'Formalised VWAP as a benchmark for judging the quality of trade execution.', link: 'ch2-l4', lesson: 'Lesson 2.4: VWAP' },
  { y: '1989', era: 2, topic: 'Risk and psychology', who: 'Jack Schwager, Market Wizards', what: 'Interviews with top traders such as Ed Seykota, Paul Tudor Jones and Bruce Kovner. The repeated lesson: risk control first.', link: 'ch4-l1', lesson: 'Module 4: risk' },
  { y: '1991', era: 2, topic: 'Analysis', who: 'Steve Nison', what: <><em>Japanese Candlestick Charting Techniques</em> introduced candlesticks to Western traders.</>, link: 'ch1-l4', lesson: 'Lesson 1.4: candles' },
  { y: '1992', era: 2, topic: 'Testing', who: 'Robert Pardo', what: 'Formalised walk-forward analysis for testing trading systems.', link: 'ch3-l3', lesson: 'Lesson 3.3: walk-forward' },
  { y: 'Late 1990s', era: 2, topic: 'Testing', who: 'Van K. Tharp', what: <><em>Trade Your Way to Financial Freedom</em> popularised R-multiples and expectancy.</>, link: 'ch3-l2', lesson: 'Lesson 3.2: expectancy' },
  { y: '2000', era: 2, topic: 'Risk and psychology', who: 'Mark Douglas', what: <><em>Trading in the Zone</em>: think in probabilities, and accept that any single trade's result is random.</>, link: 'ch4-l2', lesson: 'Lesson 4.2: psychology' }
]
const ERAS = ['Before 1950', '1950–1988', '1989 onward']
const TOPICS: Topic[] = ['Analysis', 'Testing', 'Risk and psychology', 'Investing']

function Timeline() {
  const [topic, setTopic] = useState<Topic | 'All'>('All')
  const list = HISTORY.filter(h => topic === 'All' || h.topic === topic)
  const chip = (t: Topic | 'All') => (
    <button key={t} onClick={() => setTopic(t)} aria-pressed={topic === t} className={`min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${topic === t ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}>{t}</button>
  )
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">{chip('All')}{TOPICS.map(chip)}</div>
      {ERAS.map((era, e) => {
        const items = list.filter(h => h.era === e)
        if (!items.length) return null
        return (
          <div key={era} className="mb-6">
            <div className="mb-2 text-[13px] font-bold uppercase tracking-wide text-gray-500">{era}</div>
            <ol className="m-0 grid list-none gap-0 border-l-2 border-gray-200 p-0">
              {items.map(h => (
                <li key={h.y + h.who} className="relative grid gap-1 py-3 pl-6 sm:grid-cols-[110px_minmax(0,1fr)] sm:gap-4">
                  <span className="absolute -left-[7px] top-[18px] h-3 w-3 rounded-full border-2 border-white bg-blue-600" />
                  <b className="text-[16px] text-gray-900">{h.y}</b>
                  <div>
                    <div className="text-[16px] font-semibold text-gray-900">{h.who}</div>
                    <p className="m-0 mt-1 text-[15px] leading-relaxed text-gray-700">{h.what}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]"><span className="rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-gray-600">{h.topic}</span><a href={'#' + h.link} className="font-semibold text-blue-700 hover:underline">{h.lesson} →</a></div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )
      })}
    </div>
  )
}

export function Intro() {
  return (
    <>
      <LessonHeader n="Introduction" title={`${COURSE_NAME}: the big ideas`} level="Beginner"
        intro={<>{COURSE_SUB}. Before the five modules, here are the six ideas the whole course is built on, and the people who discovered them.</>}
        objectives={['Name the five stages of the trading process this course follows', 'Explain the six big ideas in one sentence each', 'Place each idea in its history: who found it, when and why', 'Know which module teaches each idea in depth']} />

      <section className="mb-10">
        <h2 className="mb-2 text-[26px] font-bold tracking-tight">The trading process, in five modules</h2>
        <p className="mb-4 max-w-[70ch] text-[16px] text-gray-600">Each module is one stage. Skipping a stage is the most common reason traders fail: reading without testing, or testing without risk control.</p>
        <ol className="m-0 grid list-none gap-3 p-0 md:grid-cols-5">
          {STEPS.map(([n, v, t, d], i) => (
            <li key={n} className="relative rounded-2xl border border-gray-200 bg-white p-4">
              <div className="text-[13px] font-bold uppercase tracking-wide text-blue-700">Module {n}</div>
              <div className="mt-1 text-[22px] font-bold tracking-tight">{v}</div>
              <a href={`#ch${n}-l1`} className="mt-1 block text-[14px] font-semibold text-gray-900 hover:underline">{t}</a>
              <p className="m-0 mt-1 text-[14px] text-gray-600">{d}</p>
              {i < 4 && <span aria-hidden className="absolute -right-[11px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-blue-600 text-[12px] font-bold text-white md:flex">→</span>}
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-10">
        <h2 className="mb-4 text-[26px] font-bold tracking-tight">Six big ideas</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {IDEAS.map(x => (
            <div key={x.n} className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-baseline gap-3"><span className="text-[28px] font-bold text-blue-600">{x.n}</span><h3 className="m-0 text-[19px] font-bold">{x.title}</h3></div>
              <p className="mt-2 text-[15px] leading-relaxed text-gray-800">{x.body}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px]"><span className="text-gray-500">First described by: {x.who}</span><a href={'#' + x.link} className="font-semibold text-blue-700 hover:underline">{x.lesson} →</a></div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div><h3 className="text-[17px] font-bold">Idea 2 on a chart</h3><Fig k="trend" /></div>
          <div><h3 className="text-[17px] font-bold">Idea 4 on a chart</h3><Fig k="be" /></div>
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-2 text-[26px] font-bold tracking-tight">Where the ideas came from</h2>
        <p className="mb-4 max-w-[70ch] text-[16px] text-gray-600">Every rule in this course was learned the hard way by someone first, from Osaka rice merchants to Bell Labs engineers. Knowing where an idea came from helps you understand why it works, and when it doesn't. Filter by topic, and follow a link to the lesson that teaches it. Several lessons also open with their own part of this story.</p>
        <Timeline />
        <Callout title="A note on sources">Dates and quotes are from widely published sources. Check them against the original books before citing them.</Callout>
      </section>

      <Quiz id="q-intro" questions={[
        { q: 'What is the right order of the trading process in this course?', options: ['Trade, test, read', 'Read, add context, test, protect, trade', 'Indicators first, then price', 'Go live, then journal'], answer: 1, why: 'Each stage depends on the one before: you can\'t test what you can\'t read, or trade what you haven\'t tested.' },
        { q: 'Who first described trends as series of rising or falling peaks and troughs?', options: ['Benjamin Graham', 'Charles Dow', 'Daniel Kahneman', 'John Kelly'], answer: 1, why: 'Dow\'s Wall Street Journal editorials around 1900 became Dow Theory.' },
        { q: 'What does an indicator such as RSI add beyond price?', options: ['Future prices', 'Nothing new: it summarises price in a useful way', 'Insider information', 'A guaranteed signal'], answer: 1, why: 'Indicators are calculations on price (and sometimes volume).' },
        { q: 'A strategy has a 75% win rate in a small backtest. Does it have an edge?', options: ['Yes', 'Not proven: it needs positive expectancy over many trades, after costs, on untested data', 'Only on gold', 'Yes, if it feels right'], answer: 1, why: 'Win rate alone says nothing without the size of wins and losses and enough trades.' },
        { q: 'What sets the risk on a trade?', options: ['How confident you feel', 'The stop distance and the position size', 'Leverage', 'The last trade\'s result'], answer: 1, why: 'Decide where you are wrong, then size so that loss is 1R.' }
      ]} />
    </>
  )
}
