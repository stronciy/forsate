/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'body': ['var(--font-inter)', 'Inter', 'sans-serif'],
        'headline': ['var(--font-poppins)', 'Poppins', 'sans-serif'],
        'arabic': ['var(--font-rubik)', 'Rubik', 'sans-serif'],
        'arabic-headline': ['var(--font-rubik)', 'Rubik', 'sans-serif'],
        'inter': ['var(--font-inter)', 'Inter', 'sans-serif'],
        'poppins': ['var(--font-poppins)', 'Poppins', 'sans-serif'],
        'rubik': ['var(--font-rubik)', 'Rubik', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/line-clamp'),
  ],
};
