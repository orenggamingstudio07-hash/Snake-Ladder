/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens: {
      'xs': '360px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
    },
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', '"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        jungle: {
          forest: '#073D2D',
          emerald: '#159B65',
          bright: '#80D923',
          turquoise: '#12CFC0',
          wood: '#B96A23',
          gold: '#F9C44B',
          cream: '#FFF0C7',
          darkBrown: '#3D210F',
        },
        game: {
          bg: '#073D2D',
          card: '#1E293B',
          accent: '#12CFC0',
          success: '#80D923',
          warning: '#F9C44B',
          danger: '#EF4444',
        }
      },
      boxShadow: {
        'game-button': '0 6px 0 0 rgba(0,0,0,0.35)',
        'game-button-active': '0 2px 0 0 rgba(0,0,0,0.35)',
        'wood-panel': 'inset 0 2px 4px rgba(255,255,255,0.2), inset 0 -4px 6px rgba(0,0,0,0.4), 0 10px 25px rgba(0,0,0,0.5)',
      }
    },
  },
  plugins: [],
}
