/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: { extend: { colors: { background: '#FAF7F2', surface: '#FFFFFF', text: '#1F1B16', muted: '#6B655A' } } },
};
