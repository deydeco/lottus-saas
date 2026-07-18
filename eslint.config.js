import js from "@eslint/js";
import globals from "globals";
import pluginReact from "eslint-plugin-react";

export default [
  // 1. PRIMERO: Definir qué carpetas ignorar globalmente
  {
    ignores: [
      "vendor/**",    // Esto evita que entre a las carpetas de Laravel Breeze
      "node_modules/**",
      "dist/**",
      "public/**"
    ]
  },

  // 2. SEGUNDO: Tu configuración para componentes y páginas
  {
    files: [
      "resources/js/Components/**/*.{js,jsx}", // Ruta común en Laravel
      "resources/js/Pages/**/*.{js,jsx}",
      "components/**/*.{js,jsx}",
      "pages/**/*.{js,jsx}"
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node // Añade esto si usas procesos de Node
      },
      parserOptions: {
        ecmaFeatures: { jsx: true }
      }
    },
    plugins: {
      react: pluginReact
    },
    rules: {
      ...js.configs.recommended.rules,
      ...pluginReact.configs.flat.recommended.rules,
    }
  }
];
