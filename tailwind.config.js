/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: '#0D0E10',
        surface: '#191A1F',
        'surface-elevated': '#22242A',
        'border-subtle': '#2A2C34',
        'lime-accent': '#D2FF57',
        'lime-pressed': '#BCEB3F',
        'text-primary': '#FFFFFF',
        'text-secondary': '#8E929B',
        'text-muted': '#636770',
      },
      fontFamily: {
        sans: ['PlusJakartaSans-Regular'],
        jakarta: ['PlusJakartaSans-Regular'],
        'jakarta-medium': ['PlusJakartaSans-Medium'],
        'jakarta-semibold': ['PlusJakartaSans-SemiBold'],
        'jakarta-bold': ['PlusJakartaSans-Bold'],
        'jakarta-extrabold': ['PlusJakartaSans-ExtraBold'],
      },
    },
  },
  plugins: [],
};
