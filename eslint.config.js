// Configuration ESLint : règles NASA/JPL « Power of 10 » adaptées (voir CLAUDE.md) pour le JS et les composants Vue.
import globals from "globals";
import pluginVue from "eslint-plugin-vue";

export default [
    { ignores: ["node_modules/", ".nuxt/", ".output/", ".vercel/", "test-results/", "doc-prive/", "doc-public/", "archive/"] },
    ...pluginVue.configs["flat/essential"],
    {
        files: ["**/*.js", "**/*.vue"],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: "module",
            globals: {
                ...globals.node, ...globals.browser,
                // Fonctions auto-importées par Nuxt dans server/ (disponibles sans import).
                defineEventHandler: "readonly", setResponseStatus: "readonly", createError: "readonly", getQuery: "readonly", readBody: "readonly", getRequestHeader: "readonly", getCookie: "readonly", setCookie: "readonly", deleteCookie: "readonly", getRequestIP: "readonly", getRouterParam: "readonly"
            }
        },
        rules: {
            "no-var": "error", "prefer-const": "error", "no-eval": "error", "no-new-func": "error", "no-implied-eval": "error",
            "no-empty": ["error", { allowEmptyCatch: false }],
            "complexity": ["error", 15], "max-depth": ["error", 4], "max-lines-per-function": ["error", { max: 60, skipComments: true }],
            "max-lines": ["error", { max: 1000, skipComments: true }], "no-unused-vars": "error", "no-undef": "error"
        }
    },
    {
        // Nuxt impose les noms de fichiers de routage (index.vue, [id].vue) : la règle « nom en plusieurs mots » ne s'applique pas aux pages.
        files: ["app/pages/**/*.vue", "app/app.vue"],
        rules: { "vue/multi-word-component-names": "off" }
    },
    {
        // $fetch : fonction globale de Nuxt (requêtes vers notre API), disponible sans import dans app/.
        files: ["app/**/*.vue", "app/**/*.js"],
        languageOptions: { globals: { $fetch: "readonly" } }
    }
];
