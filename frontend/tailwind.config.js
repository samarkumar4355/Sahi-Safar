/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FFFBF2',
        sunshine: '#FFC93C',
        coral: '#FF6B6B',
        mint: '#2EC4B6',
        skyblue: '#4CC9F0',
        lilac: '#B388FF',
        peach: '#FFB997',
        navy: '#1F2A44',
        card: '#FFFFFF',
      },
      fontFamily: {
        display: ['"Baloo 2"', 'Nunito', 'sans-serif'],
        sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'joyful': '0 12px 32px -4px rgba(255, 201, 60, 0.28)',
        'soft-coral': '0 10px 25px -4px rgba(255, 107, 107, 0.2)',
        'soft-mint': '0 10px 25px -4px rgba(46, 196, 182, 0.2)',
        'soft-lilac': '0 10px 25px -4px rgba(179, 136, 255, 0.25)',
        'card-hover': '0 18px 40px -8px rgba(31, 42, 68, 0.12)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
}
