import type { ComponentType } from 'react'
import type { Level } from '../academy/components/Learn'
import { PAGES as RTT_PAGES } from '../academy/Academy'
import { PAGES as TRI_PAGES } from '../triangle/Triangle'
import { COURSES as MARKET } from '../learn/courses'
import META from './meta.json'

/** One lesson page, from any of the three original course apps. */
export interface LessonDef { id: string; title: string; level: Level; quiz?: string; C: ComponentType }
export type ItemKind = 'lesson' | 'quiz'
export interface Item { key: string; kind: ItemKind; lesson: string; title: string; min: number; qn?: number; quiz?: string }
export interface Module { title: string; blurb: string; lessons: string[]; items: Item[]; min: number }
export interface Course {
  id: string; name: string; tagline: string; color: string; level: string; pace: string
  description: string; outcomes: string[]; skills: string[]; prereq: string; note?: string
  modules: Module[]; min: number; credit?: string
}

// ---------- lesson registry ----------
const LESSONS = new Map<string, LessonDef>()
for (const p of RTT_PAGES) LESSONS.set(p.id, { id: p.id, title: p.title, level: p.level, quiz: p.quiz, C: p.C })
for (const p of TRI_PAGES) LESSONS.set(p.id, { id: p.id, title: p.title, level: p.level, quiz: p.quiz, C: p.C })
for (const c of MARKET) for (const l of c.lessons) LESSONS.set(l.id, { id: l.id, title: l.title, level: l.level, quiz: l.quiz, C: l.C })
export const lesson = (id: string) => LESSONS.get(id)

type Meta = { min: number; qn: number; words: number; charts: number; inputs: number; obj: string[]; h1?: string }
const meta = META as Record<string, Meta>
export const objectives = (id: string) => meta[id]?.obj ?? []

const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5)
/** Reading time at 200 words a minute, plus time to work through charts and interactive tools. */
const lessonMin = (m: Meta) => round5(m.words / 200 + Math.min(m.charts, 40) * 0.25 + m.inputs * 0.5)
const quizMin = (qn: number) => round5(qn * 1.5)

function mod(title: string, blurb: string, lessons: string[]): Module {
  const items: Item[] = []
  for (const id of lessons) {
    const l = LESSONS.get(id); const m = meta[id]
    if (!l || !m) throw new Error('unknown lesson ' + id)
    const title = m.h1 || l.title                  // the heading the student sees on the lesson page
    items.push({ key: id, kind: 'lesson', lesson: id, title, min: lessonMin(m) })
    if (l.quiz && m.qn > 0) items.push({ key: id + '/q', kind: 'quiz', lesson: id, quiz: l.quiz, title: /assessment/i.test(title) ? 'Final assessment' : `Quiz: ${title}`, min: quizMin(m.qn), qn: m.qn })
  }
  return { title, blurb, lessons, items, min: items.reduce((a, i) => a + i.min, 0) }
}
function course(c: Omit<Course, 'min'>): Course { return { ...c, min: c.modules.reduce((a, m) => a + m.min, 0) } }

// ---------- the program, in teaching order ----------
export const PROGRAM = {
  name: 'Trading and Investing Program',
  sub: 'Seven courses taken in order: how markets work, investing, the economy, technical analysis, price action, a complete tested trading process and a specialist method.',
  outcomes: [
    'Explain how exchanges, orders, costs and instruments work before you risk money',
    'Build a low-cost, diversified long-term portfolio',
    'Connect interest rates, inflation and the business cycle to price moves',
    'Read trend, structure, support and resistance, patterns and indicators on real charts',
    'Turn a trading idea into objective rules, test it and size every position',
    'Forward test on demo and go live with a written plan and journal'
  ],
  skills: ['Order types', 'Trading costs', 'Portfolio building', 'Macro analysis', 'Technical analysis', 'Price action', 'Backtesting', 'Position sizing', 'Trading psychology', 'Journaling']
}

export const COURSES: Course[] = [
  course({
    id: 'mk', name: 'How Markets Work', tagline: 'Exchanges, order books, costs, instruments and trading hours', color: '#0f766e', level: 'Beginner', pace: '1 week at about 1–2 hours a week',
    description: 'Start here if you are new. See how an exchange matches buyers and sellers, what really happens when you press buy, what each trade costs you, which instruments you can trade and when markets are open. Every lesson has a simulator or calculator and a short quiz.',
    outcomes: ['Explain how exchanges, brokers and market makers form a price', 'Read an order book and choose between market, limit and stop orders', 'Work out the full cost of a trade: commission, spread and slippage', 'Compare shares, ETFs, futures, CFDs and options, and what leverage does to risk'],
    skills: ['Order types', 'Order book', 'Liquidity', 'Trading costs', 'Leverage', 'Market hours'],
    prereq: 'None. This is the first course of the program.',
    modules: [
      mod('Exchanges and orders', 'Who trades, how a price forms, and the orders you will use every day.', ['mk-1', 'mk-2']),
      mod('Costs, instruments and timing', 'Spreads and costs, instruments and leverage, trading hours, settlement and corporate actions.', ['mk-3', 'mk-4', 'mk-5'])
    ]
  }),
  course({
    id: 'iv', name: 'Investing Fundamentals', tagline: 'Compounding, fees, diversification, valuation and building a portfolio', color: '#b45309', level: 'Beginner', pace: '1 week at about 1–2 hours a week',
    description: 'The long-term side of the market. Why time and low costs matter more than stock picking, how to spread risk, how to read a company\'s numbers, and how to build and rebalance a portfolio for money you will not touch for years.',
    outcomes: ['Show with numbers how compounding and time grow money', 'Measure how fees and taxes reduce long-term returns', 'Use diversification and asset allocation to control risk', 'Read basic financial statements and valuation ratios such as P/E'],
    skills: ['Compounding', 'Fees and tax', 'Diversification', 'Valuation', 'Asset allocation', 'Rebalancing'],
    prereq: 'Course 1, How Markets Work.',
    modules: [
      mod('Growth and costs', 'Compounding over time, and what fees, costs and taxes take from it.', ['iv-1', 'iv-2']),
      mod('Risk and valuation', 'Diversification, financial statements and valuing a company.', ['iv-3', 'iv-4']),
      mod('Your portfolio', 'Putting it together: allocation, contributions and rebalancing.', ['iv-5'])
    ]
  }),
  course({
    id: 'mc', name: 'Macro and the Economy', tagline: 'Central banks, inflation data, bonds, currencies and the business cycle', color: '#1d4ed8', level: 'Intermediate', pace: '1 week at about 1–2 hours a week',
    description: 'What moves whole markets. How central bank rates feed through to stocks, bonds and currencies, which data releases matter, how to read bond yields and the yield curve, and how the business cycle rotates leadership between sectors.',
    outcomes: ['Explain how central bank rates move stocks, bonds and currencies', 'Read inflation, jobs and growth data on the economic calendar', 'Interpret bond prices, yields and the yield curve', 'Link the business cycle to sector performance'],
    skills: ['Interest rates', 'Inflation data', 'Bonds and yields', 'Yield curve', 'Currencies', 'Business cycle'],
    prereq: 'Courses 1 and 2.',
    modules: [
      mod('Rates and data', 'Central banks, interest rates, inflation and the economic calendar.', ['mc-1', 'mc-2']),
      mod('Bonds and currencies', 'Bond prices and yields, the yield curve, and how currencies move.', ['mc-3', 'mc-4']),
      mod('The business cycle', 'The phases of the cycle and which sectors tend to lead in each.', ['mc-5'])
    ]
  }),
  course({
    id: 'ta', name: 'Technical Analysis: Top 5 Concepts', tagline: 'Trend and structure, support and resistance, chart and candlestick patterns, indicators and volume', color: '#7c3aed', level: 'Beginner', pace: '1 week at about 1–2 hours a week',
    description: 'The five ideas almost every chart reader uses, taught on real stock charts: trend and market structure, support and resistance, chart patterns, candlestick patterns, and indicators with volume. It ends with a checklist you will keep using for the rest of the program.',
    outcomes: ['Identify trend and market structure from swing highs and lows', 'Draw the support and resistance zones that matter', 'Recognise the main chart and candlestick patterns', 'Use indicators and volume to confirm what price shows'],
    skills: ['Trend analysis', 'Market structure', 'Support and resistance', 'Chart patterns', 'Candlesticks', 'Indicators'],
    prereq: 'Course 1, How Markets Work.',
    modules: [
      mod('Trend and levels', 'Swing highs and lows, trend structure, and support and resistance.', ['ta-1', 'ta-2']),
      mod('Patterns', 'Chart patterns and candlestick patterns, with real examples.', ['ta-3', 'ta-4']),
      mod('Indicators and the checklist', 'Moving averages, RSI and volume as confirmation, and a chart-reading checklist.', ['ta-5'])
    ]
  }),
  course({
    id: 'pa', name: 'Price Action Trading', tagline: 'Reading bars, 30 bar, candlestick and chart patterns, strategy, channels and trading records', color: '#be123c', level: 'Intermediate', pace: '2 weeks at about 2 hours a week, including pattern practice',
    description: 'Trade from price alone. Read single bars and small groups of bars, learn 10 bar patterns, 10 candlestick patterns and 10 chart patterns, then build a strategy with a market bias, a setup and an exit, and keep records that show whether it works. A pattern scanner finds live examples on real stocks.',
    outcomes: ['Read a single bar and groups of two or three bars', 'Recognise 10 bar patterns, 10 candlestick patterns and 10 chart patterns', 'Build a price action strategy with a bias, a setup and an exit', 'Keep trading records and review real charts'],
    skills: ['Bar reading', 'Bar patterns', 'Candlestick patterns', 'Chart patterns', 'Channels', 'Trade records'],
    prereq: 'Course 4, Technical Analysis.',
    credit: 'Based on How to Trade Price Action by Galen Woods (2014), written in our own words with credit to the book.',
    modules: [
      mod('Reading bars', 'What price action trading is, then reading one bar and groups of two and three bars.', ['pa-1', 'pa-2', 'pa-3']),
      mod('Bar patterns', 'Reversal and volatility bar patterns.', ['pa-4', 'pa-5']),
      mod('Candlestick patterns', 'Sentiment, and one-, two- and three-candle patterns.', ['pa-6', 'pa-7']),
      mod('Chart patterns', 'Reversal and continuation chart patterns.', ['pa-8', 'pa-9']),
      mod('Strategy and context', 'Bias, setup and exit, then support, resistance and channels.', ['pa-10', 'pa-11']),
      mod('Records and final assessment', 'Trading records, real charts and the course assessment.', ['pa-12'])
    ]
  }),
  course({
    id: 'rtt', name: 'Read, Test, Trade', tagline: 'The complete trading process: read the chart, test the rules, control the risk, go live', color: '#2563eb', level: 'Intermediate to Advanced', pace: '12 weeks at about 4 hours a week, including daily chart practice',
    description: 'The core course of the program. Start with the big ideas and their history, then read direction from price, add indicators and market context, turn observations into rules and backtest them on real stocks, control risk and psychology with a journal, and finish with a demo forward test and a go-live checklist.',
    outcomes: ['Read market direction from price structure across timeframes', 'Combine indicators with sessions, key levels and the economic calendar', 'Turn ideas into objective rules and backtest them on real stocks', 'Size positions, survive losing streaks and keep a trading journal', 'Forward test on demo and go live with a checklist'],
    skills: ['Market structure', 'Multi-timeframe analysis', 'Indicators', 'Backtesting', 'Robustness testing', 'Position sizing', 'Trading psychology', 'Journaling'],
    prereq: 'Courses 4 and 5. Courses 1 to 3 recommended.',
    note: 'Weekly rhythm: lessons and reading 1 hour, a 15-minute chart routine 5 days a week, 2 hours of exercises and a 30-minute weekly review. Course rules: pick one market or a short watchlist and at most three strategies; no live trading before Module 5, demo or paper only; write everything down; repeat any lesson whose quiz you score under 80%.',
    modules: [
      mod('Market analysis: read direction from price', 'Weeks 1–3. The big ideas, then market behaviour, trends, structure, candles, support and resistance, impulse and correction, timeframes and a direction checklist.', ['intro', 'ch1-l1', 'ch1-l2', 'ch1-l3', 'ch1-l4', 'ch1-l5', 'ch1-l6', 'ch1-l7', 'ch1-l8']),
      mod('Indicators and market context', 'Week 4. Moving averages, RSI, MACD, Bollinger Bands, ATR, volume, VWAP, sessions, gold and company basics.', ['ch2-l1', 'ch2-l2', 'ch2-l3', 'ch2-l4', 'ch2-l5', 'ch2-l6']),
      mod('Strategy development and testing', 'Weeks 5–7. Objective rules, backtesting, robustness checks, the testing workspace on real stocks, evaluation and strategy cards.', ['ch3-l1', 'ch3-l2', 'ch3-l3', 'ch3-l4', 'ch3-l5']),
      mod('Risk, psychology and journaling', 'Weeks 8–9. Position sizing, losing streaks and loss limits, biases, the trading journal and review routines.', ['ch4-l1', 'ch4-l2', 'ch4-l3']),
      mod('Capstone: forward test and go live', 'Weeks 10–12. Demo forward testing, go-live rules, the pre-trade checklist, the final assessment and what to learn next.', ['ch5-l1', 'ch5-l2', 'ch5-l3', 'ch5-l4'])
    ]
  }),
  course({
    id: 'tri', name: 'Triangle Theory', tagline: 'The A-B-C-D-E triangle: structure, three conditions and measured reversal zones', color: '#6d28d9', level: 'Advanced', pace: '2 weeks at about 2 hours a week, plus chart assignments',
    description: 'A specialist method course built from the class notes and assignment charts. Mark the A-B-C-D-E structure, validate it with a checklist, then learn the three ways the market leaves Triangle 1: a buy from the breakdown, a sell at projected demand and a buy from a deep retracement. Triangle 2, chart assignments and a final assessment follow.',
    outcomes: ['Mark points A to E and validate a triangle with the checklist', 'Calculate reversal zones, targets and stops for Conditions 1, 2 and 3', 'Apply the mirror structure of Triangle 2', 'Complete chart assignments and the final assessment'],
    skills: ['Triangle structure', 'Supply and demand', 'Projections', 'Reversal zones', 'Risk-reward planning'],
    prereq: 'Course 6, Read, Test, Trade (at least Modules 1 to 4).',
    note: 'Triangle 2 is taught by the instructor in class. Module 3 covers what is written so far.',
    modules: [
      mod('Foundations', 'Points A to E, supply and demand legs, projections and reversal zones.', ['t1-1']),
      mod('Triangle 1: the descending triangle', 'Build the structure, validate it, and trade Conditions 1, 2 and 3.', ['t2-1', 't2-2', 't2-3', 't2-4', 't2-5']),
      mod('Triangle 2: the mirror structure', 'The D-C-B-A shape and Condition 1 on real charts.', ['t3-1']),
      mod('Assignments and assessment', 'Your charts, written answers, practice cases and the final quiz.', ['t4-1', 't4-2'])
    ]
  })
]

export const courseOf = (lessonId: string) => COURSES.find(c => c.modules.some(m => m.lessons.includes(lessonId)))
export const itemsOf = (c: Course) => c.modules.flatMap(m => m.items)
export const fmtMin = (min: number) => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ' ' + (min % 60) + ' min' : ''}`
export const fmtHours = (min: number) => { const h = Math.round(min / 30) / 2; return h <= 1 ? 'About 1 hour' : `About ${h} hours` }
