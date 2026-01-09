/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        green: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c1d3ff',
          300: '#a2bdff',
          400: '#8fa8ff',
          500: '#003d7a',
          600: '#003366',
          700: '#002952',
          800: '#001f3f',
          900: '#001a33',
        },
        accent: {
          50: '#fffbf0',
          100: '#fff7e0',
          200: '#ffefc1',
          300: '#ffe7a2',
          400: '#ffdf8f',
          500: '#ffc600',
          600: '#ffb800',
          700: '#ff9900',
          800: '#ff8800',
          900: '#ff6600',
        },
      },
    },
  },
  plugins: [],
}
