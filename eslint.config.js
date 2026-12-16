import js from "@eslint/js";
import globals from "globals";
import hooks from "eslint-plugin-react-hooks";
import refresh from "eslint-plugin-react-refresh";
export default [
 {files:["qa/**"],languageOptions:{globals:globals.browser}},
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {globals: globals.browser, parserOptions: {ecmaFeatures: {jsx:true}}},
    plugins: {hooks, refresh},
    rules: {
      "hooks/rules-of-hooks":"error",
      "hooks/exhaustive-deps":"warn",
      "refresh/only-export-components": ["warn",{allowConstantExport:true}],
    },
  },
  { files: ["**/*.cjs","vite.config.js","test/**"], languageOptions: {globals: globals.node} },
];
