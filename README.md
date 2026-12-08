# Evolve 2D — Từ Nguyên Sinh Đến Văn Minh

Game idle/tiến hóa 2D: điều khiển tế bào nguyên sinh thu thập RNA/DNA, tiến hóa tới Tri Giác, rồi xây dựng nền văn minh trên bản đồ ô vuông, nghiên cứu tới Hạt Nhân và kích hoạt **M.A.D.** để prestige nhận Plasmids.

Dự án được tách từ một file HTML đơn (`legacy/original.html`) thành các ES module với Vite.

## Chạy dự án

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # unit test (Vitest)
npm run lint      # ESLint
npm run build     # build production vào dist/
npm run preview   # xem bản build
```

Yêu cầu Node ≥ 20.

## Cấu trúc

```
src/
  main.js          # bootstrap
  config/          # hằng số (kích thước map, thời gian ngày, zoom, autosave…)
  data/            # định nghĩa tĩnh: loài, tiến hóa, tài nguyên, công trình, nghiên cứu, nghề, chế tác, thời tiết
  core/            # state, session, event bus, save/load, game loop
  systems/         # logic thuần (không DOM): kinh tế, mô phỏng, log, prestige
  actions/         # hành động người chơi: thu thập, tiến hóa, xây, nghiên cứu, đột kích, M.A.D.
  world/           # canvas: micro ocean (phase 1), bản đồ văn minh (phase 2), hiệu ứng
  input/           # chuột/chạm/bàn phím, click bản đồ, chế độ xây
  audio/           # hiệu ứng âm thanh Tone.js
  ui/              # DOM: HUD, action bar, các tab, modal, toast
  styles/main.css  # Tailwind v4 + theme Gruvbox
tests/             # Vitest
legacy/            # bản gốc một file (để đối chiếu, không dùng khi build)
docs/ARCHITECTURE.md
```

Chi tiết kiến trúc, quy tắc phụ thuộc và hướng dẫn thêm nội dung: xem [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
