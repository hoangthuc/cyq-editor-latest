# CYQ2023 Editor (rebuild)

Rebuild của `longrun-editor` theo stack hiện đại, giữ layout và behavior tương đương bản cũ.

## Stack

- Vue 3 (Composition API) + `<script setup lang="ts">`
- Vite
- TypeScript
- TailwindCSS v4 (`@tailwindcss/vite`)
- Pinia
- vue-i18n 10 (JSON locales, lazy-load theo ngôn ngữ)
- Fabric.js 7.4
- Axios / API client typed

## Scripts

```bash
npm install      # cài dependencies
npm run dev      # chạy dev server (Vite)
npm run build    # i18n:check + typecheck (vue-tsc) + build production
npm run preview  # xem thử bản build
npm run typecheck

# i18n
npm run i18n:check              # so key giữa các locale (chạy tự động trong build)
npm run i18n:export             # refresh locale JSON từ API /language/list (tùy chọn)
npm run i18n:add-locale -- fr   # scaffold locale mới từ en.json
```

## Cấu trúc thư mục

```
src/
  app/                # entry, App.vue, providers
  core/
    api/              # environment, credentials, httpClient(+apiRequest), endpoints, services (typed)
    fabric/           # fabricTypes (custom props) + fabricAdapter (import Fabric 7 duy nhất)
    canvas/           # createCanvas, events, zoomPan, keyboard, serialization, objectId, canvasObjects
  features/           # template/ background/ picture/ photo/ text/ qr/ (panel theo module)
  shared/
    components/       # layout + MediaGridPanel + NotMigratedPanel
    composables/      # useAppBootstrap, useHeaderActions, useProductSaver, ...
    config/           # menuItems.ts (labelKey i18n)
    i18n/             # vue-i18n setup + locales/*.json
    stores/           # Pinia: panels, session, editor, selection, template, product, pages, layers
    types/            # editor types
  assets/styles/      # tailwind theme + base layout
scripts/
  export-languages.mjs   # export locale từ API
  i18n-check.mjs         # validate key đồng bộ
  i18n-add-locale.mjs    # tạo file locale mới
  i18n-key-map.mjs       # origin → structured key (dùng khi export)
public/assets/        # icons, images, logo (copy reference từ source cũ)
```

## Đa ngôn ngữ (i18n)

Editor dùng **vue-i18n + JSON trong source** — không gọi API `/language/list` lúc runtime.

### Kiến trúc

- Nguồn duy nhất: `src/shared/i18n/locales/{en,zh,vi,ja,ko}.json`
- Setup: [`src/shared/i18n/index.ts`](src/shared/i18n/index.ts) — `setupI18n()`, `loadLocale()`, `setLocale()`, `SUPPORTED_LOCALES`
- Component: `const { t } = useI18n()` với key có cấu trúc, ví dụ `t('editor.saveTemplate')`
- Chuỗi động từ API (category/tag name): `translateContent(text)` → lookup `content.*`, không có key thì trả nguyên text

### Quy ước namespace

| Namespace | Ví dụ | Dùng cho |
|-----------|-------|----------|
| `editor.*` | `editor.saveTemplate`, `editor.layer.empty` | UI shell, toolbar, dialog |
| `menu.*` | `menu.background`, `menu.templates` | Sidebar, bottom nav |
| `tool.*` | `tool.photo.filter.invert` | Tool panels |
| `dialog.*` | `dialog.confirmUpdateProduct` | Confirm/message dài |
| `content.*` | `content.patterns` | Chuỗi động từ backend |

Config menu dùng `labelKey` thay chuỗi tiếng Anh — xem [`src/shared/config/menuItems.ts`](src/shared/config/menuItems.ts).

Locale được **lazy-load** khi đổi ngôn ngữ (Vite code-split từng file JSON). Ngôn ngữ mặc định: `zh` (lưu trong `localStorage.lang`).

### Thêm / sửa bản dịch

1. Sửa **`en.json`** trước (source of truth)
2. Cập nhật cùng key path trong `zh.json`, `vi.json`, `ja.json`, `ko.json`
3. Trong code: `t('namespace.key')` — không hardcode English string
4. Chạy `npm run i18n:check`

### Thêm ngôn ngữ mới

1. `npm run i18n:add-locale -- fr`
2. Dịch `src/shared/i18n/locales/fr.json`
3. Thêm `{ code: 'fr', name: 'Français' }` vào `SUPPORTED_LOCALES` trong `src/shared/i18n/index.ts`
4. `npm run i18n:check`

### Refresh từ API (tùy chọn)

Nếu backend vẫn quản lý bản dịch cũ và cần đồng bộ lại:

```bash
API_URL=https://your-api npm run i18n:export
```

Script map origin string → structured key qua `scripts/i18n-key-map.mjs`, rồi ghi 5 file locale.

## Tiến độ theo phase

- [x] Phase 0 — Phân tích source cũ.
- [x] Phase 1 — Skeleton + layout (Header 66px / sidebar 110px / component sidebar 361px /
      canvas top 120px left 110px / tool panel 260px / floating Layer + Pages).
- [x] Phase 2 — Fabric 7 adapter + canvas basic (select/move/scale/rotate/zoom/pan) +
      serializer/deserializer + load template JSON cơ bản.
- [x] Phase 3 — Pinia stores (session/editor/selection/template/product/pages/layers) +
      typed API client/services + basic features (template/background/picture/photo/text/QR).
- [x] Phase 4 — Layer management (reorder/lock/hide/rename/delete) + canvas ops
      (copy/paste/clone/group/ungroup/align/forward-backward/nudge) + undo/redo +
      snap guidelines + page switching (editProduct) + product load cơ bản.
- [x] Phase 5 — Export PNG (preview + download) / SVG / print-file (inFile PNG +
      printFile SVG theo product-area), giữ custom props khi clone export.
- [x] Phase 6 — Advanced text effects (xem chi tiết bên dưới).
- [x] Phase 7 — i18n: vue-i18n + JSON locales, bỏ phụ thuộc API `/language/list` lúc runtime.

## Phase 6 — Text effects

Prototype Fabric Text được mở rộng TẬP TRUNG tại `core/fabric/extensions/` (port từ
`textEffectExtension.js` cũ) — gọi 1 lần qua `installTextEffects()` trong `createCanvas`.

- `core/fabric/extensions/textEffects.ts`: patch `_render` (lineShadow/3d/3dstroke),
  `willDrawShadow`, `_getCacheCanvasDimensions`, `_renderChar` + `_updatePatternIfNeeded`.
- `core/fabric/extensions/patternFill.ts`: generator hoạ tiết (horizontal/cutted/inline/fading)
  + `buildTextPattern`.
- `features/text/textEffects/textEffects.ts`: tầng app — `setTextEffect`, `refreshStroke`,
  `setEffectField`, `setPattern`, `setPatternField`, `clearPattern` + gắn event refresh.
- `features/text/tools/ToolTextEffect.vue`: panel Effect (mở từ nút **Effect** trên ElementPanel
  khi chọn 1 text, render trong ToolPanel phải). Tương đương `ToolTextEffect.vue` cũ.

Thứ tự ưu tiên (promtText.md) — trạng thái:

1. Basic text — ✅ (Phase 3)
2. Color / stroke / shadow — ✅
3. dropShadow — ✅ (Fabric `Shadow` + angle/depth/blur/color)
4. lineShadow — ✅ (render prototype)
5. 3D — ✅
6. 3D stroke — ✅
7. Pattern fill — ✅ (horizontal/cutted/inline/fading, config serialize qua custom props)
8. Transformation / path text — ✅ (Phase 6.1, xem dưới)
9. Distort effect — ✅ (Phase 6.1, xem dưới)

Custom props của effect (`textEffect`, `textDepth`, `textAngle`, `fillShadow`, `fillStyle`,
`fillBackgroundLine`, `fillBackgroundColor`, `lineWeight`, `lineDistance`) đã có trong
`CUSTOM_FABRIC_PROPS` → serialize/deserialize và load template cũ không mất hiệu ứng.

## Phase 6.1 — Transformation / path text + Distort (phase phụ)

Port nốt 2 mục còn fallback ở Phase 6, dùng `fontkit` + `warpjs` (port `pathutils.js` +
phần distort của `textEffectExtension.js`). Nút **Transform** trên ElementPanel (khi chọn 1 text)
mở panel `ToolTextTransformation.vue`.

- `core/fabric/extensions/pathUtils.ts`: `splitToSubpaths`.
- `core/fabric/extensions/distortFont.ts`: nạp font qua `${apiUrl}/font/css` + fontkit
  (`ensureFontMapLoaded` / `findFontUrl` / `getDistortFont`, có cache).
- `core/fabric/extensions/distortRender.ts`: patch `_renderChars` / `_renderChar` / `initDimensions`
  để warp glyph giữa 2 subpath bằng warpjs.
- `core/fabric/extensions/distortLoader.ts`: **nạp lazy** (dynamic import) fontkit/warpjs ⇒
  tách chunk riêng ~383KB, main bundle không phình. Gọi khi bật distort hoặc khi
  deserialize template có `distortEffect`.
- `features/text/textPath/textPath.ts`: `setTextPath` (preset Arc Up / Arc Down / Circle / Angle
  dùng text-on-path NATIVE của Fabric 7), `setDistortPath` (path 2 subpath + bật `distortEffect`),
  `removeTextPath`.

Trạng thái:
- ✅ Transformation: Arc Up / Arc Down / Circle / Angle hoạt động (uốn chữ theo path) + Remove.
- ✅ Distort: pipeline đầy đủ; warp chữ giữa 2 đường cong khi tải được font từ `/font/css`.
  Nếu offline/thiếu font → tự fallback render chữ thường, **không crash** (đã verify).

> ⚠️ Khác biệt có chủ đích so với bản cũ: editor kéo từng **control-point** (paper.js) để chỉnh
> đường cong tự do CHƯA port — thay bằng preset path. Thuộc tính `path` vẫn serialize đầy đủ nên
> template cũ không vỡ. Không nhúng font mặc định 12MB như bản cũ (nạp font runtime từ backend).

## Cấu hình môi trường

Dùng biến `VITE_*` trong `.env` (tương đương source cũ). Logic detect hostname
(local/dev/qc/live) trong `core/api/environment.ts`.

Biến hữu ích:

| Biến | Mục đích |
|------|----------|
| `VITE_API_URL` | Base URL API backend |
| `API_URL` / `VITE_API_URL` | Dùng cho `npm run i18n:export` (refresh locale từ API) |

> Layout dùng để rebuild được tham chiếu từ `longrun-editor` (`App.vue`, `assets/css/*`,
> `layout/*`). Icons/logo/images được copy vào `public/assets`.
