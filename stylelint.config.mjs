export default {
  extends: ['stylelint-config-standard'],

  // Разрешаем названия классов по БЭМ.
  rules: { 'selector-class-pattern': '^[a-z][a-z0-9-]*(__[a-z][a-z0-9-]*)?$' },

  // Пропускаем зависимости и служебные папки.
  ignoreFiles: [
    '**/node_modules/**',
    '**/dist/**',
    '**/coverage/**',
    '**/.runtime/**',
    '**/.cache/**',
  ],
}
