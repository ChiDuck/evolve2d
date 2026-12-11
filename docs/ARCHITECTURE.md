# Kiến trúc Evolve 2D (M1.1 — Planetary Core)

Tài liệu này mô tả kiến trúc chính thức của **Evolve 2D** từ lát cắt **M1.0 (Engine Foundation & Prehistoric)** đến **M1.1 (Planetary Core)**, tuân thủ [ADR-0001](./adr/0001-diorama-projection-over-canonical-simulation.md), [ADR-0002](./adr/0002-heartbeat-worker-with-main-thread-simulation.md), [ADR-0003](./adr/0003-preact-for-ui-layer.md) và [GLOSSARY.md](../GLOSSARY.md).

## Tổng quan

- **Mô phỏng phi không gian 1:1 theo `pmotschmann/Evolve`** (ghim tại commit `3436358dcd03d9f9e071d51ea071e0a78c0322e4`, `v1.4.1`): mọi ID, công thức, `reqs`, **Genus**, **Species**, **Trait**, mùa/thời tiết và sự kiện đều đối chiếu trực tiếp từ nguồn tham chiếu `.ref/evolve/` (gitignored).
- **Heartbeat Web Worker + Main-thread Engine** ([ADR-0002](./adr/0002-heartbeat-worker-with-main-thread-simulation.md)): `src/core/heartbeat.worker.js` phát nhịp chống throttle khi tab ẩn (`fastLoop = 250ms` / `125ms` khi chạy **Accelerated Time**, `midLoop = 1s`, `longLoop = 5s` = 1 ngày), tách rời khỏi `requestAnimationFrame` 60fps của `<canvas>`.
- **Preact UI + 2D Diorama thuần JS** ([ADR-0001](./adr/0001-diorama-projection-over-canonical-simulation.md), [ADR-0003](./adr/0003-preact-for-ui-layer.md)): `src/ui/` dùng Preact + Tailwind CSS v4; `src/world/` là tầng chiếu **Diorama** 2D thuần JS chuyển tiếp tương tác tới lệnh chuẩn gốc mà không áp đặt giới hạn không gian hay bonus ẩn.

## Các tầng và quy tắc phụ thuộc

```mermaid
flowchart TD
    main["src/main.jsx"] --> clock["src/core/clock.js + heartbeat.worker.js"]
    main --> save["src/core/save.js (SCHEMA_VERSION = 2)"]
    main --> ui["src/ui/* (Preact)"]
    clock --> sys["src/systems/* (pure JS)"]
    ui --> actions["src/actions/*"]
    ui --> world["src/world/prehistoric + src/world/planetary"]
    ui --> i18n["src/i18n/* (VI/EN)"]
    world -. "1:1 canonical callbacks" .-> actions
    actions --> sys
    actions --> state["src/core/state.js"]
    actions --> audio["src/audio/audioFx.js"]
    sys --> data["src/data/*"]
```

1. **`src/data/`**: Định nghĩa tĩnh trích xuất 1:1 từ `pmotschmann/Evolve` (`prehistoric.js`, `species.js`, `traits.js`, `resources.js`, `jobs.js`, `recipes.js`, `buildings.js`, `tech.js`, `events.js`). Không import DOM, canvas hay Preact.
2. **`src/systems/`**: Logic mô phỏng thuần (zero DOM/canvas/Preact imports), chạy hoàn toàn trên Node/Vitest:
   - `prehistoric.js`: Thu thập RNA/DNA, tiến hóa bào quan và mở khóa **Genus** → **Sentience**.
   - `seasons.js`: Lịch 4 mùa (`Spring`, `Summer`, `Autumn`, `Winter`), chu kỳ mặt trăng (`0–27`) và chuyển dịch thời tiết/nhiệt độ/gió.
   - `traits.js`: Bộ giải **Trait** cho toàn bộ 30 **Species** (năng suất nghề, chi phí **cost creep**, trần kho chứa, tiêu thụ `Food`, `Morale`, hiển thị tài nguyên theo **Species** như `kindling_kindred` / `sappy` / `flier`).
   - `planetaryEconomy.js`: Kinh tế **Planetary** (tài nguyên thô & chế tác `Plywood`/`Brick`/`Wrought_Iron`, phân công nghề, tăng trưởng dân số, `Morale`, thu thập thủ công `+1` hoặc `+3–7` từ **Diorama**).
   - `planetaryBuildings.js`: Công trình **Planetary** qua 3 kỷ nguyên (`primitive` → `civilized` → `discovery`), công thức **cost creep** và phân cấp **Settlement Tier** (`Camp` → `Hamlet` → `Village` → `Town` → `City`).
   - `research.js`: Cây công nghệ 3 kỷ nguyên và điều kiện mở khóa.
   - `events.js`: Bộ giải sự kiện ngẫu nhiên **Planetary** trên `longLoop` (`activeCue` + nhật ký).
   - `devTools.js`: Preset kiểm thử Dev Mode (`VITE_DEV_MODE=true`).
3. **`src/core/`**:
   - `state.js`: `SCHEMA_VERSION = 2`, `createFreshState()`, `initPlanetaryState()`, singleton `state`, `replaceState()`, pub/sub `subscribeState()` / `notifyState()`.
   - `clock.js` & `heartbeat.worker.js`: Bộ phát nhịp 80-sample chống trôi, 3 nhịp `fast`/`mid`/`long`, `Pause`, tích lũy thời gian offline (`>= 120s`) và tiêu hao **Accelerated Time** (`2x`, trần `11520` ngày).
   - `save.js`: Lưu `localStorage` (`evolve2d_canonical_v1`, nén UTF-16 qua `lz-string`), Export/Import Base64 và `migrateSave()` (`v1 → v2`).
4. **`src/i18n/`**: `en.js` (trích nguyên văn từ `strings/strings.json` theo từng milestone), `vi.js` (bản dịch song ngữ khớp [GLOSSARY.md](../GLOSSARY.md)), và `loc(key, variables, lang)` hỗ trợ `%0`, `%1`...
5. **`src/actions/`**: API lệnh người chơi (`prehistoric.js`, `planetary.js`, `devTools.js`) điều phối trạng thái và hiệu ứng âm thanh.
6. **`src/ui/`**: Component Preact (`App.jsx`, `TopBar.jsx`, `ResourceBar.jsx`, `PrehistoricPanel.jsx`, giao diện quản lý **Planetary** 4 tab `City` / `Jobs & Craft` / `Research` / `Log`, `SaveModal.jsx`, `DevModePanel.jsx`, `DioramaCanvas.jsx`) hỗ trợ 3 chế độ bố cục (`Split View`, `Compact Strip`, `Expanded 2D`) và hoán đổi liền mạch giữa **Diorama** **Prehistoric** và **Planetary**.
7. **`src/world/`**: Tầng chiếu **Diorama** `<canvas>` 60fps theo từng giai đoạn:
   - `src/world/prehistoric/diorama.js`: Sinh vật đơn bào bơi ăn bong bóng RNA/DNA (`+3–7`).
   - `src/world/planetary/diorama.js`: Đường chân trời định cư theo **Settlement Tier** (`Camp` → `City`) và công trình đã xây, bầu trời/thời tiết/pha trăng 4 mùa, **Pioneer** mang tạo hình theo **Genus** do người chơi điều hướng (nhấn/chạm hoặc `WASD`/Mũi tên) để thu hoạch cụm tài nguyên theo mùa (`+3–7`, lọc nghiêm ngặt theo **Species**, không click thu hoạch từ xa), Visual Economy Telemetry (thùng `MAX`, đồng ruộng héo khi đói, đèn lồng lễ hội khi `Morale >= 120`) và tác nhân sự kiện ngẫu nhiên tương tác được.

## Kiểm thử (Vitest trên Node)

| Suite | Phạm vi |
|---|---|
| `tests/clock.test.js` | Tỉ lệ `fast`/`mid`/`long` (1:4:20), `MAX_CATCHUP_PERIODS`, `Pause`, tích lũy & tiêu hao **Accelerated Time** |
| `tests/save.test.js` | Round-trip `localStorage`, Export/Import Base64, xử lý payload hỏng, di trú `v1 → v2` |
| `tests/i18n.test.js` | Độ phủ 100% key `VI` trên toàn bộ key `EN` đang hoạt động, đối chiếu placeholder `%0`/`%1` |
| `tests/prehistoric-parity.test.js` | Đối chiếu 1:1 `evolveCosts`, trần RNA/DNA có `mitochondria`, tốc độ `fastLoop`, chuỗi mở khóa và trọn vẹn 10 nhánh **Genus** → **Sentience** |
| `tests/diorama-routing.test.js` | Ánh xạ click 1:1 trên **Diorama** **Prehistoric** sang `Gather RNA` / `Form DNA` |
| `tests/ui-smoke.test.jsx` | Render SSR Preact ở cả `VI`/`EN`, các chế độ **Diorama** và màn hình bàn giao **Sentience** |
| `tests/seasons-traits.test.js` | Lịch 4 mùa, chuyển dịch thời tiết/mặt trăng và bộ giải **Trait** cho 30 **Species** |
| `tests/planetary-economy.test.js` | Tài nguyên thô/chế tác, phân công nghề, tiêu thụ `Food`, tăng trưởng dân số, `Morale` và thu thập thủ công |
| `tests/planetary-progression.test.js` | Công thức **cost creep**, **Settlement Tier** (`Camp` → `City`) và cây công nghệ 3 kỷ nguyên |
| `tests/events.test.js` | Kích hoạt và vòng đời `activeCue` của sự kiện ngẫu nhiên **Planetary** |
| `tests/dev-mode.test.jsx` | Tách biệt Dev Mode (`VITE_DEV_MODE`) và preset QA |
| `tests/planetary-diorama.test.js` | `getSpeciesHarvestTypes` (`Ent` không có `Lumber`, `Plant` không có `Food`, `sappy` thành `Amber`), `computePlanetaryClusterEcology`, `rollClusterReward` (`[3, 7]`), Visual Economy Telemetry và render `DioramaCanvas` chế độ **Planetary** |
