// The desktop app's AppImage and Flatpak bundle, from X-App's preset.

import { electron_builder_config } from '@x-tech-laboratories/x-app/config/electron_builder'

export default electron_builder_config({
  id: 'x-budget',
  name: 'X-Budget',
  app_id: 'com.xtechlaboratories.xbudget',
  comment: 'Budgets, monthly transactions and reports',
  categories: ['Office', 'Finance']
})
