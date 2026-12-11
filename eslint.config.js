import js from '@eslint/js';
import globals from 'globals';

const preactJsxPlugin = {
    rules: {
        'jsx-uses-vars': {
            create(context) {
                return {
                    JSXOpeningElement(node) {
                        let target = node.name;
                        while (target && target.type === 'JSXMemberExpression') {
                            target = target.object;
                        }
                        if (target && target.type === 'JSXIdentifier' && /^[A-Z_]/.test(target.name)) {
                            context.sourceCode.markVariableAsUsed(target.name, node);
                        }
                    },
                };
            },
        },
    },
};

export default [
    { ignores: ['dist/**', 'node_modules/**', 'legacy/**', '.ref/**', '.scratch/**', '.worktrees/**'] },
    js.configs.recommended,
    {
        files: ['**/*.{js,jsx}'],
        plugins: {
            'preact-jsx': preactJsxPlugin,
        },
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            parserOptions: {
                ecmaFeatures: { jsx: true },
            },
            globals: { ...globals.browser },
        },
        rules: {
            'preact-jsx/jsx-uses-vars': 'error',
            'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
            'no-empty': ['error', { allowEmptyCatch: true }],
        },
    },
    {
        files: ['**/*.worker.js'],
        languageOptions: { globals: { ...globals.worker } },
    },
    {
        files: ['tests/**/*.{js,jsx}', '*.config.js'],
        languageOptions: { globals: { ...globals.node } },
    },
];
