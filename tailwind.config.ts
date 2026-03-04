import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-bebas)', 'sans-serif'],
        mono: ['var(--font-ibm-mono)', 'monospace'],
        sans: ['var(--font-ibm-sans)', 'sans-serif'],
      },
      colors: {
        brand: {
          red: '#ff2d2d',
          'red-dim': '#8b1a1a',
          amber: '#f5a623',
        },
      },
    },
  },
  plugins: [],
}

export default config
