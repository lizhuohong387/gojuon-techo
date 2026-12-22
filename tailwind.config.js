/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#FAF8F5',
          card: '#FFFFFF',
          muted: '#F2EFE9',
          border: '#E5DFD5',
        },
        sumi: {
          DEFAULT: '#1F2421',
          muted: '#5A615C',
          darkBg: '#161817',
          darkCard: '#1E2120',
          darkMuted: '#272B29',
          darkBorder: '#323735',
          darkText: '#F0EDE7',
          darkSubtle: '#A4ABA6',
        },
        vermilion: {
          DEFAULT: '#C84B31',
          hover: '#AE3D26',
          soft: '#F9EAE6',
          darkSoft: '#3A211C',
        },
        indigojp: {
          DEFAULT: '#2D4263',
          hover: '#22334D',
          soft: '#EBF0F6',
          dark: '#8BA6CC',
          darkSoft: '#1E2A3B',
        },
      },
      fontFamily: {
        sans: [
          '"Noto Sans TC"',
          '"PingFang HK"',
          '"Microsoft JhengHei"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        'jp-serif': [
          '"Noto Serif JP"',
          '"Hiragino Mincho ProN"',
          '"Yu Mincho"',
          '"MS PMincho"',
          'serif',
        ],
        'jp-sans': [
          '"Noto Sans JP"',
          '"Hiragino Kaku Gothic ProN"',
          '"Yu Gothic"',
          '"Meiryo"',
          'sans-serif',
        ],
      },
      boxShadow: {
        stationery: '0 1px 3px rgba(31, 36, 33, 0.05), 0 4px 12px rgba(31, 36, 33, 0.03)',
        card: '0 2px 8px rgba(31, 36, 33, 0.06)',
      },
    },
  },
  plugins: [],
};
