/**
 * Origin string → structured vue-i18n key path.
 * Used by export-languages.mjs to build nested locale JSON.
 */
export const ORIGIN_TO_KEY = {
  // editor shell
  Theme: 'editor.theme',
  Language: 'editor.language',
  'Light toolbar': 'editor.lightToolbar',
  'Dark unified': 'editor.darkUnified',
  Light: 'editor.light',
  Dark: 'editor.dark',
  'Dev tools': 'editor.devTools',
  'Toggle dev tools menu': 'editor.toggleDevToolsMenu',
  More: 'editor.more',
  'Editor navigation': 'editor.navigation',
  'No layers on canvas': 'editor.layer.empty',
  'Creating preview': 'editor.creatingPreview',
  'Canvas is empty, nothing to export.': 'editor.canvasEmpty',
  'This feature will be migrated in a later phase.': 'editor.notMigratedNote',
  Panel: 'editor.panel',
  'Your design has been saved in Saved designs': 'editor.savedDesignNotice',
  'Download PNG': 'editor.downloadPng',
  'Download SVG': 'editor.downloadSvg',
  Show: 'editor.show',
  Hide: 'editor.hide',
  Move: 'editor.move',
  PNG: 'editor.png',
  '3D': 'editor.threeD',
  'Distort requires fonts from server (/font/css). If loading fails, normal text will be shown.':
    'editor.distortFontNotice',

  // menu
  Product: 'menu.product',
  Template: 'menu.template',
  Templates: 'menu.templates',
  Background: 'menu.background',
  Elements: 'menu.elements',
  AI: 'menu.ai',
  Upload: 'menu.upload',
  Pictures: 'menu.pictures',
  Photos: 'menu.photos',
  Texts: 'menu.texts',
  QR: 'menu.qr',

  // tool titles
  'Edit Text': 'tool.text.editTitle',
  Filter: 'tool.filter',

  // elements
  Selected: 'editor.selected',
  'Set background': 'editor.setBackground',
  '...more': 'editor.moreEllipsis',
  'Sample text': 'editor.sampleText',
  Colormatrix: 'tool.photo.filter.colormatrix',

  // photo filters
  Invert: 'tool.photo.filter.invert',
  Grayscale: 'tool.photo.filter.grayscale',
  Sepia: 'tool.photo.filter.sepia',
  'Black white': 'tool.photo.filter.blackWhite',
  Brownie: 'tool.photo.filter.brownie',
  Vintage: 'tool.photo.filter.vintage',
  Kodachrome: 'tool.photo.filter.kodachrome',
  Technicolor: 'tool.photo.filter.technicolor',
  Polaroid: 'tool.photo.filter.polaroid',
  None: 'tool.photo.filter.none',
  Brightness: 'tool.photo.filter.brightness',
  Contrast: 'tool.photo.filter.contrast',
  Saturation: 'tool.photo.filter.saturation',
  Hue: 'tool.photo.filter.hue',
  Noise: 'tool.photo.filter.noise',
  Pixelate: 'tool.photo.filter.pixelate',
  Blur: 'tool.text.effect.blur',

  // text path presets
  Flag: 'tool.text.path.flag',
  Custom: 'tool.text.path.custom',
  Arch: 'tool.text.path.arch',
  Circle: 'tool.text.path.circle',
  Angle: 'tool.text.path.angle',
  Rise: 'tool.text.path.rise',
  Wave: 'tool.text.path.wave',
  'Arrow Down': 'tool.text.path.arrowDown',
  Diamond: 'tool.text.path.diamond',
  'Arrow Up': 'tool.text.path.arrowUp',

  // text edit / shadow fields
  Size: 'tool.text.field.size',
  Weight: 'tool.text.field.weight',
  'Line Height': 'tool.text.field.lineHeight',
  deltaY: 'tool.text.field.deltaY',
  'Position X': 'tool.text.field.positionX',
  'Position Y': 'tool.text.field.positionY',

  // common UI
  Add: 'editor.add',
  'Add a text box': 'editor.addTextBox',
  Align: 'editor.align',
  All: 'editor.all',
  ALL: 'editor.allCaps',
  'Background color': 'editor.backgroundColor',
  Backward: 'editor.backward',
  Cancel: 'editor.cancel',
  Clear: 'editor.clear',
  Clone: 'editor.clone',
  Close: 'editor.close',
  Color: 'editor.color',
  'Color Shadow': 'tool.text.effect.colorShadow',
  'Color Stroke': 'tool.text.effect.colorStroke',
  Content: 'editor.content',
  Copy: 'editor.copy',
  Corner: 'editor.corner',
  'Create Product': 'editor.createProduct',
  'Create Template': 'editor.createTemplate',
  Crop: 'tool.photo.crop',
  Curve: 'tool.text.curve',
  Curved: 'tool.text.curved',
  Cutout: 'tool.text.effect.cutout',
  Dash: 'editor.dash',
  Delete: 'editor.delete',
  Depth: 'tool.text.effect.depth',
  Distance: 'tool.text.effect.distance',
  Done: 'editor.done',
  'Double click to edit': 'editor.doubleClickToEdit',
  Drop: 'tool.text.effect.drop',
  Edit: 'editor.edit',
  Effect: 'editor.effect',
  'Enter content': 'editor.enterContent',
  Error: 'editor.error',
  Fading: 'tool.text.effect.fading',
  File: 'editor.file',
  'Fill your phone to save': 'editor.fillPhoneToSave',
  Filters: 'editor.filters',
  Flip: 'editor.flip',
  Font: 'editor.font',
  'Font Size': 'editor.fontSize',
  Forward: 'editor.forward',
  Gap: 'editor.gap',
  'Gradient color': 'editor.gradientColor',
  Group: 'editor.group',
  History: 'editor.history',
  Horizontal: 'tool.text.effect.horizontal',
  Image: 'editor.image',
  'Image (PNG)': 'editor.imagePng',
  Import: 'editor.import',
  Information: 'editor.information',
  Inline: 'tool.text.effect.inline',
  Insert: 'editor.insert',
  JSON: 'editor.json',
  Layer: 'editor.layer.title',
  Left: 'editor.left',
  Line: 'tool.text.effect.line',
  'Line Color': 'tool.text.effect.lineColor',
  'Line Weight': 'tool.text.effect.lineWeight',
  Loading: 'editor.loading',
  Lock: 'editor.lock',
  'No data available': 'editor.noData',
  'Node Type': 'editor.nodeType',
  Nudge: 'editor.nudge',
  OK: 'editor.ok',
  Opacity: 'editor.opacity',
  Others: 'editor.others',
  Pages: 'editor.pages',
  Paste: 'editor.paste',
  Path: 'editor.path',
  Pattern: 'tool.text.effect.pattern',
  Patterns: 'editor.patterns',
  Photo: 'editor.photo',
  Position: 'editor.position',
  Preview: 'editor.preview',
  Radius: 'editor.radius',
  Rect: 'editor.rect',
  Redo: 'editor.redo',
  Replace: 'tool.photo.replace',
  Reset: 'editor.reset',
  'Save done': 'editor.saveDone',
  "Save error, you can't save this template. Please try again later": 'editor.saveTemplateError',
  'Save failed': 'editor.saveFailed',
  'Save Product': 'editor.saveProduct',
  'Save success!': 'editor.saveSuccess',
  'Save Template': 'editor.saveTemplate',
  Saving: 'editor.saving',
  Scale: 'editor.scale',
  search: 'editor.search',
  'Segment Type': 'editor.segmentType',
  Shadow: 'editor.shadow',
  Smooth: 'editor.smooth',
  'Solid color': 'editor.solidColor',
  Spacing: 'editor.spacing',
  Square: 'editor.square',
  'Store invalid': 'editor.storeInvalid',
  Straight: 'editor.straight',
  Stroke: 'editor.stroke',
  'Stroke Width': 'tool.text.effect.strokeWidth',
  Style: 'editor.style',
  Success: 'editor.success',
  Symmetric: 'editor.symmetric',
  Text: 'editor.text',
  '3D Stroke': 'tool.text.effect.threeDStroke',
  'Text 3D': 'tool.text.effect.text3d',
  'Text Align': 'editor.textAlign',
  'Text images': 'editor.textImages',
  Top: 'editor.top',
  Transformation: 'editor.transformation',
  Transparent: 'editor.transparent',
  Undo: 'editor.undo',
  Ungroup: 'editor.ungroup',
  Unlock: 'editor.unlock',
  Update: 'editor.update',
  'Update the product?': 'dialog.updateProductTitle',
  'Upload from devices': 'editor.uploadFromDevices',
  'Uploaded files': 'editor.uploadedFiles',
  View: 'editor.view',
  'View All': 'editor.viewAll',
  Warning: 'editor.warning',
  Width: 'editor.width',
  'Zoom in': 'editor.zoomIn',
  'Zoom out': 'editor.zoomOut',
  "This function will effect your current activated product. Your design can't be recovered.\n\nAre you sure?":
    'dialog.confirmUpdateProduct',
}

/** Shape circle (dev toolbar) — distinct from text path Circle */
export const SHAPE_CIRCLE_KEY = 'editor.shape.circle'

export const SUPPORTED_LOCALES = ['en', 'zh', 'vi', 'ja', 'ko']

export function slugifyContent(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

export function setNested(obj, path, value) {
  const parts = path.split('.')
  let cur = obj
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] ??= {}
    cur = cur[parts[i]]
  }
  cur[parts[parts.length - 1]] = value
}

export function flattenKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) keys.push(...flattenKeys(v, path))
    else keys.push(path)
  }
  return keys
}
