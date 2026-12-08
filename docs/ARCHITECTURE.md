# Kiến trúc Evolve 2D (Legacy Prototype)

> [!WARNING]
> **Tài liệu của bản prototype cũ (commit `b1cab5a`).** Thiết kế bên dưới (24×16 tile grid, raids, vòng lặp `requestAnimationFrame` chạy simulation trực tiếp) đã bị thay thế bởi [ADR-0001](./adr/0001-diorama-projection-over-canonical-simulation.md), [ADR-0002](./adr/0002-heartbeat-worker-with-main-thread-simulation.md), [ADR-0003](./adr/0003-preact-for-ui-layer.md) và [ROADMAP.md](./ROADMAP.md). Tài liệu này sẽ được viết lại hoàn toàn khi hoàn thành lát cắt `M1.0`.

## Tổng quan

Game chạy hoàn toàn phía client: một vòng lặp `requestAnimationFrame` cập nhật **mô phỏng kinh tế**, **thế giới 2D trên canvas** và **panel DOM**. Toàn bộ tiến trình nằm trong một object `state` có thể serialize, được lưu vào `localStorage`.

Có hai giai đoạn chơi (`state.phase`):

| Phase | Tên | Canvas | Panel |
|---|---|---|---|
| 1 | Kỷ Nguyên Sinh Học | `world/micro/*`: tế bào bơi, nutrient RNA/DNA | Tab Tiến hóa |
| 2 | Kỷ Nguyên Văn Minh | `world/civ/*`: bản đồ ô 24×16, cư dân, cướp, thời tiết | Tab Công trình, Dân cư & Chế tác, Nghiên cứu |

## Các tầng và quy tắc phụ thuộc

```mermaid
flowchart TD
    main["main.js"] --> loop["core/loop.js"]
    main --> bindings["input/bindings.js"]
    loop --> sim["systems/simulation.js"]
    loop --> world["world/*"]
    loop --> ui["ui/*"]
    bindings --> ui
    bindings --> actions["actions/*"]
    ui --> actions
    actions --> systems["systems/*"]
    actions --> world
    actions --> audio["audio/*"]
    sim --> systems
    systems --> core["core/state.js, core/events.js"]
    systems --> data["data/*"]
    world --> core
    world --> data
    ui -. "on('ui:renderAll'), on('log:added')" .-> events["core/events.js"]
```

1. **`data/`** chỉ chứa định nghĩa tĩnh và không import gì. Predicate như `unlock(s)` / `req(s)` / `requires(s)` nhận state qua tham số.
2. **`config/constants.js`** chứa các con số tinh chỉnh dùng chung.
3. **`core/`**
   - `state.js`: `createFreshState()`, singleton `state` và `replaceState(next)`. **Không bao giờ gán lại `state`**: load, prestige và hard reset đều đi qua `replaceState` để mọi module thấy cùng một object.
   - `session.js`: trạng thái phiên, không lưu (`activeTab`, `buildModeType`, `uiDirty`).
   - `events.js`: pub/sub nhỏ để logic không phải import UI.
   - `save.js`: lưu/tải. `migrateSave()` là chỗ nâng cấp định dạng save.
   - `loop.js`: game loop, nối `tickSimulation` với thế giới qua hooks.
4. **`systems/`**: logic thuần, **không chạm DOM/canvas, không import `world/`, `ui/`, `audio/`**. Đây là phần có unit test. Side effect được truyền vào qua `hooks` và randomness qua `rng`.
5. **`world/`**: thực thể canvas, update và render. `view.js` bind canvas lười (`initView()`) nên import module này không cần DOM.
6. **`actions/`**: lệnh của người chơi. Sửa `state`, gọi world/audio, rồi `emit('ui:renderAll')` thay vì gọi trực tiếp hàm render.
7. **`ui/`**: render DOM bằng template string, gắn `onclick` sau mỗi lần render, và gọi `actions/`. Modal và toast là các module lá (actions được phép import chúng).
8. **`input/`**: chuột, chạm, bàn phím, click bản đồ, chế độ xây; `bindings.js` gắn tất cả listener.

> Hiện còn vài chỗ actions/input chạm DOM trực tiếp (banner đột kích, nuke overlay, banner chế độ xây), giữ nguyên từ bản gốc. Nếu muốn tách sạch, chuyển chúng thành event và để `ui/` lắng nghe.

## Luồng một frame

```mermaid
sequenceDiagram
    participant RAF as requestAnimationFrame
    participant L as core/loop
    participant S as systems/simulation
    participant W as world/update + renderer
    participant U as ui/hud + tabs
    RAF->>L: gameLoop(t)
    L->>S: tickSimulation(dt, hooks)
    S-->>L: hooks.onWeatherChange / onPopulationGrow / onRaid
    L->>W: updateWorld(dt), renderCanvas()
    alt mỗi UI_REFRESH_SEC hoặc session.uiDirty
        L->>U: renderTopAndResources(), renderActiveTab()
    end
    alt mỗi AUTOSAVE_SEC
        L->>L: saveGame(false)
    end
```

## Định dạng save

- Key: `evolve_2d_save_v1` (giữ nguyên từ bản gốc nên save cũ vẫn dùng được).
- Payload: `{ state, tiles }`, trong đó `tiles` là mảng 2D bản đồ phase 2 (hoặc `null` ở phase 1).
- Khi tải: `Object.assign(createFreshState(), saved.state)` nên **field mới thêm vào `createFreshState` sẽ tự có giá trị mặc định** với save cũ (chỉ ở cấp gốc; object lồng như `res`, `evo`, `jobs` bị ghi đè cả khối).
- Khi đổi cấu trúc save (đổi tên field, thêm key lồng): thêm field `version` vào payload và viết bước nâng cấp trong `migrateSave()` (`core/save.js`), kèm test trong `tests/save.test.js`.

## Thêm nội dung

### Công trình mới
1. Thêm entry vào `data/buildings.js`: `id, name, icon, color, desc, baseCost, scale, unlock(s)` và tùy chọn `maxCount`.
2. Thêm hiệu ứng vào `recalculateEconomy()` (`systems/economy.js`), ví dụ `(b.my_building || 0) * …`.
3. (Tùy chọn) Vẽ riêng trong `world/civ/drawBuilding.js`. Nếu không, công trình được vẽ mặc định.
4. (Tùy chọn) Gán nơi làm việc cho nghề trong `pickWorkplaceForJob()` (`world/civ/updateCiv.js`).
5. Thêm test kinh tế trong `tests/economy.test.js`.

### Nghiên cứu mới
Thêm vào `data/research.js` (`id, name, icon, desc, cost, req(s)`), rồi dùng `state.tech.<id>` trong economy hoặc trong các `unlock` của công trình/nghề.

### Tài nguyên mới
1. `data/resources.js`: thêm meta (tên, icon, màu, phase, `crafted`).
2. `core/state.js`: thêm giá trị khởi tạo trong `res` (test `data.test.js` sẽ báo nếu thiếu).
3. `systems/economy.js`: đặt `state.caps.<id>` và `state.rates.<id>`.

### Nghề / loài / tiến hóa / công thức chế tác
- Nghề: `data/jobs.js`, cộng thêm key trong `jobs` của `createFreshState` (2 chỗ: `core/state.js` và `actions/species.js` → `transitionToCivilization`).
- Loài: `data/species.js`. `bonus` dùng các key được `getSpeciesMod(key)` đọc (`food`, `lumber`, `stone`, `copper`, `iron`, `knowledge`, `money`, `combat`, `moraleFlat`).
- Tiến hóa: `data/evolution.js` (`cost(lv)`, `maxLevel`, `requires(s)`), hiệu ứng ở nhánh phase 1 của `recalculateEconomy()`.
- Chế tác: `data/recipes.js`.

## Kiểm thử

| Test | Phạm vi |
|---|---|
| `tests/economy.test.js` | caps/rates phase 1 & 2, morale, điện, chi phí |
| `tests/simulation.test.js` | lịch, thời tiết, tích lũy tài nguyên, dân số, đột kích (hook + rng giả) |
| `tests/prestige.test.js` | công thức Plasmids |
| `tests/save.test.js` | round-trip, đọc payload định dạng gốc, payload hỏng |
| `tests/data.test.js` | toàn vẹn dữ liệu tĩnh |
| `tests/legacy-coverage.test.js` | mọi hàm của bản gốc đều tồn tại đúng một lần trong `src/` |

Test chạy trên Node (không cần DOM) vì `systems/` và `core/state.js` không phụ thuộc trình duyệt.

## Phụ thuộc

- **Vite**: dev server và bundler.
- **Tailwind CSS v4** (`@tailwindcss/vite`): tự quét class trong `index.html` và `src/**/*.js`. **Không ghép tên class động** (kiểu `` `bg-[${color}]` ``); khi màu động thì dùng `style=""`.
- **Tone.js**: âm thanh tổng hợp, được khởi tạo khi có tương tác đầu tiên của người dùng.
