import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
    './storage/framework/views/*.php',
    './resources/views/**/*.blade.php',
    './resources/js/**/*.jsx',
  ],

  theme: {
    extend: {
      fontFamily: {
        sans: ['Figtree', ...defaultTheme.fontFamily.sans],
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'spin-fast': 'spin 0.5s linear infinite',
      },
      textShadow: {
        'sm': '1px 1px 2px rgba(0, 0, 0, 0.4)',
        'md': '2px 2px 4px rgba(0, 0, 0, 0.6)',
        'lg': '4px 4px 8px rgba(0, 0, 0, 0.7)',
        'xl': '6px 6px 12px rgba(0, 0, 0, 0.9)',
        'none': 'none',
      },
      screens: {
        'xs': '340px',
        '3xl': '1920px',
        '4xl': '2040px',
      }
    },
  },

  plugins: [
    forms
  ],
};
