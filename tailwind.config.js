/** @type {import('tailwindcss').Config} */
// Game palette and fonts.
export default {
  content: ['./components/**/*.{vue,ts}', './composables/**/*.ts', './app.vue', './game/**/*.ts'],
  theme: {
    extend: {
      fontFamily: {
        game: ['"Baloo 2"', '"Noto Sans Thai"', 'system-ui', 'sans-serif'],
        thai: ['"Noto Sans Thai"', '"Baloo 2"', 'system-ui', 'sans-serif']
      },
      colors: {
        gray: {
          0: '#FFFFFF', 50: '#FCFCFC', 100: '#F1F3F4', 200: '#E0E4E6', 300: '#C8CFD2', 400: '#A8B4B8',
          500: '#829399', 600: '#5B696F', 700: '#30383B', 800: '#22282A', 900: '#1A1E1F', 950: '#171B1C'
        },
        primary: {
          50: '#FBFDFF', 100: '#F1F6FF', 200: '#DFECFF', 300: '#C7DCFF', 400: '#A7C9FF', 500: '#81B1FF',
          600: '#5395FF', 700: '#1F75FF', 800: '#003C9B', 900: '#001E4D', 950: '#001433'
        },
        blueLight: {
          50: '#FAFDFF', 100: '#EAF7FF', 200: '#CFEEFF', 300: '#A9E0FE', 400: '#79CFFE', 500: '#3EBAFD',
          600: '#029EF2', 700: '#026AA2', 800: '#014164', 900: '#01293F', 950: '#012132'
        },
        orange: {
          50: '#fffdfc', 100: '#fef8f1', 200: '#fef0e0', 300: '#fde5c8', 400: '#fcd6a8', 500: '#fac482',
          600: '#f9af55', 700: '#f79722', 800: '#945405', 900: '#4a2a03', 950: '#311c02'
        },
        yellow: { 300: '#FFF2CF', 500: '#FEE193', 600: '#FED76C', 700: '#FDCA3F', 800: '#A77B02' },
        green: { 100: '#E6F6EB', 200: '#CCECE0', 300: '#99D9C0', 400: '#66C6A0', 500: '#33B380', 700: '#1F7A55' },
        error: { 300: '#FDA29B', 400: '#F97066', 500: '#F04438', 600: '#D92D20' },
        portal: { a: '#A855F7', b: '#EC4899', c: '#14B8A6' }
      },
      keyframes: {
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-5px)' },
          '40%': { transform: 'translateX(5px)' },
          '60%': { transform: 'translateX(-3px)' },
          '80%': { transform: 'translateX(3px)' }
        },
        pop: {
          '0%': { transform: 'scale(.6)', opacity: '0' },
          '70%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)' }
        },
        flash: { '0%,100%': { opacity: '0' }, '30%': { opacity: '1' } },
        glow: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        hintPulse: { '0%,100%': { transform: 'scale(1)', opacity: '.9' }, '50%': { transform: 'scale(1.12)', opacity: '.5' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } }
      },
      animation: {
        shake: 'shake .35s ease-in-out',
        pop: 'pop .35s ease-out both',
        flash: 'flash .5s ease-out',
        glow: 'glow 1.6s ease-in-out infinite',
        hint: 'hintPulse 1s ease-in-out infinite',
        floaty: 'floaty 2.4s ease-in-out infinite',
        'spin-slow': 'spin 4s linear infinite'
      }
    }
  },
  plugins: []
}
