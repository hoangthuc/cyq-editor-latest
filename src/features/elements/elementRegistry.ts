import type { Component } from 'vue'
import ElementDefault from './components/ElementDefault.vue'
import ElementText from './components/ElementText.vue'
import ElementPhoto from './components/ElementPhoto.vue'
import ElementPath from './components/ElementPath.vue'
import ElementGroup from './components/ElementGroup.vue'
import ElementMulti from './components/ElementMulti.vue'

export type ElementPanelName =
  | 'Default'
  | 'ElementText'
  | 'ElementPhoto'
  | 'ElementPath'
  | 'ElementGroup'
  | 'ElementMulti'

export const ELEMENT_COMPONENTS: Record<ElementPanelName, Component> = {
  Default: ElementDefault,
  ElementText,
  ElementPhoto,
  ElementPath,
  ElementGroup,
  ElementMulti,
}

export function resolveElementComponent(name: string | null): Component {
  if (!name) return ElementDefault
  return ELEMENT_COMPONENTS[name as ElementPanelName] ?? ElementDefault
}
