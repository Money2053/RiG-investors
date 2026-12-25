/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html',  './edu.html', './journal.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0e14', panel: '#11151d', panel2: '#161b25', line: '#232a36',
        txt: '#d1d4dc', mute: '#7d8596', accent: '#2962ff', up: '#26a69a', down: '#ef5350', warn: '#f5a623'
      },
      fontFamily: { sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
}
