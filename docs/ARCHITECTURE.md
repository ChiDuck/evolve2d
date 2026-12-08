# Kiến trúc Evolve 2D (M1.0+)

Tài liệu này mô tả kiến trúc chính thức của **Evolve 2D** từ lát cắt **M1.0 (Engine Foundation & Prehistoric)** trở đi, tuân thủ [ADR-0001](./adr/0001-diorama-projection-over-canonical-simulation.md), [ADR-0002](./adr/0002-heartbeat-worker-with-main-thread-simulation.md), [ADR-0003](./adr/0003-preact-for-ui-layer.md) và [GLOSSARY.md](../GLOSSARY.md).

## Tổng quan

- **Mô phỏng phi không gian 1:1 theo `pmotschmann/Evolve`** (ghim tại commit `3436358dcd03d9f9e071d51ea071e0a78c0322e4`, `v1.4.1`): mọi ID, công thức, `reqs`, **Genus**, **Species** và **Trait** đều đối chiếu trực tiếp từ nguồn tham chiếu `.ref/evolve/` (gitignored).
- **Heartbeat Web Worker + Main-thread Engine** ([ADR-0002](./adr/0002-heartbeat-worker-with-main-thread-simulation.md)): `src/core/heartbeat.worker.js` phát nhịp chống throttle khi tab ẩn (`fastLoop = 250ms` / `125ms` khi chạy **Accelerated Time**, `midLoop = 1s`, `longLoop = 5s` = 1 ngày), tách rời khỏi `requestAnimationFrame` 60fps của `<canvas>`.
- **Preact UI + 2D Diorama thuần JS** ([ADR-0001](./adr/0001-diorama-projection-over-canonical-simulation.md), [ADR-0003](./adr/0003-preact-for-ui-layer.md)): `src/ui/` dùng Preact + Tailwind CSS v4; `src/world/` là tầng chiếu **Diorama** 2D thuần JS chuyển tiếp cú click 1:1 tới lệnh chuẩn gốc mà không áp đặt giới hạn không gian hay bonus ẩn.

## Các tầng và quy tắc phụ thuộc

```mermaid
flowchart TD
    main["src/main.jsx"] --> clock["src/core/clock.js + heartbeat.worker.js"]
    main --> save["src/core/save.js"]
    main --> ui["src/ui/* (Preact)"]
    clock --> sys["src/systems/* (pure JS)"]
    ui --> actions["src/actions/*"]
    ui --> world["src/world/* (2D Diorama)"]
    ui --> i18n["src/i18n/* (VI/EN)"]
    world -. "1:1 canonical callbacks" .-> actions
    actions --> sys
    actions --> state["src/core/state.js"]
    actions --> audio["src/audio/audioFx.js"]
    sys --> data["src/data/*"]
```

1. **`src/data/`**: Định nghĩa tĩnh trích xuất 1:1 từ `pmotschmann/Evolve` (`prehistoric.js`, `species.js`). Không import DOM, canvas hay Preact.
2. **`src/systems/`**: Logic mô phỏng thuần (`prehistoric.js`). Chạy được hoàn toàn trên Node/Vitest không cần trình duyệt.
3. **`src/core/`**:
   - `state.js`: `createFreshState()`, singleton `state`, `replaceState()`, pub/sub `subscribeState()` / `notifyState()`.
   - `clock.js` & `heartbeat.worker.js`: Bộ phát nhịp 80-sample chống trôi, 3 nhịp `fast`/`mid`/`long`, `Pause`, tích lũy thời gian offline (`>= 120s`) và tiêu hao **Accelerated Time** (`2x`, trần `11520` ngày).
   - `save.js`: Lưu `localStorage` (`evolve2d_canonical_v1`, nén UTF-16 qua `lz-string`), Export/Import chuỗi Base64 và `migrateSave()`.
4. **`src/i18n/`**: `en.js` (trích nguyên văn từ `strings/strings.json` theo từng milestone), `vi.js` (bản dịch song ngữ khớp [GLOSSARY.md](../GLOSSARY.md)), và `loc(key, variables, lang)` hỗ trợ `%0`, `%1`...
5. **`src/actions/`**: API lệnh người chơi (`cmdGatherRna`, `cmdFormDna`, `cmdBuyEvolution`, cài đặt ngôn ngữ/layout/âm thanh).
6. **`src/ui/`**: Component Preact (`App.jsx`, `TopBar.jsx`, `ResourceBar.jsx`, `PrehistoricPanel.jsx`, `LogPanel.jsx`, `SaveModal.jsx`, `DioramaCanvas.jsx`) hỗ trợ 3 chế độ bố cục (`Split View`, `Compact Strip`, `Expanded 2D`).
7. **`src/world/`**: Tầng chiếu **Diorama** `<canvas>` 60fps theo từng giai đoạn (`src/world/prehistoric/diorama.js`).

## Kiểm thử (Vitest trên Node)

| Suite | Phạm vi |
|---|---|
| `tests/clock.test.js` | Tỉ lệ `fast`/`mid`/`long` (1:4:20), `MAX_CATCHUP_PERIODS`, `Pause`, tích lũy & tiêu hao **Accelerated Time** |
| `tests/save.test.js` | Round-trip `localStorage`, Export/Import Base64, xử lý payload hỏng |
| `tests/i18n.test.js` | Độ phủ 100% key `VI` trên toàn bộ key `EN` đang hoạt động, đối chiếu placeholder `%0`/`%1` |
| `tests/prehistoric-parity.test.js` | Đối chiếu 1:1 `evolveCosts`, trần RNA/DNA có `mitochondria`, tốc độ `fastLoop`, chuỗi mở khóa và trọn vẹn 10 nhánh **Genus** → **Sentience** |
| `tests/diorama-routing.test.js` | Ánh xạ click 1:1 trên **Diorama** sang `Gather RNA` / `Form DNA` |
| `tests/ui-smoke.test.jsx` | Render SSR Preact ở cả `VI`/`EN`, các chế độ **Diorama** và màn hình bàn giao **Sentience** |
