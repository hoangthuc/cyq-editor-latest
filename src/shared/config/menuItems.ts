import type { MenuItem } from '@/shared/types/editor'

/** Menu trái / bottom nav — dùng chung desktop + mobile. */
export const EDITOR_MENU_ITEMS: MenuItem[] = [
  {
    component: 'ProductEdit',
    labelKey: 'menu.product',
    icon: '/assets/icons/product.svg',
    onlyTypes: ['editProduct'],
  },
  { component: 'Template', labelKey: 'menu.templates', icon: '/assets/icons/template.svg' },
  { component: 'Background', labelKey: 'menu.background', icon: '/assets/icons/background.svg' },
  { component: 'Elements', labelKey: 'menu.elements', icon: '/assets/icons/picture.svg' },
  { component: 'AI', labelKey: 'menu.ai', icon: '/assets/icons/ai.svg' },
  { component: 'Upload', labelKey: 'menu.upload', icon: '/assets/icons/upload.svg' },
]
