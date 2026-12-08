# Lộ trình Tổng thể Evolve 2D (Tuân thủ 100% `pmotschmann/Evolve`)

Tài liệu này khóa chặt lộ trình phát triển dài hạn của **Evolve 2D** đối chiếu trực tiếp với mã nguồn `pmotschmann/Evolve` (`src/actions.js`, `src/races.js`, `src/tech.js`, `src/resources.js`, `src/jobs.js`, `src/civics.js`, `src/industry.js`, `src/arpa.js`, `src/space.js`, `src/portal.js`, `src/edenic.js`, `src/truepath.js`, `src/resets.js`, `src/achieve.js`, `strings/strings.json`).

## Nguyên tắc bất biến

1. **Không tự bịa (Zero Fabrication)**: Toàn bộ ID nội bộ, công thức toán học (cost creep, tốc độ sản xuất, tiêu hao nhiên liệu, công thức Plasmid/Phage/Dark Energy/Harmony..., tỉ lệ chiến đấu), điều kiện mở khóa (`reqs`), chủng tộc, traits và sự kiện đều lấy 1:1 từ `pmotschmann/Evolve`.
2. **Simulation phi không gian + 2D Diorama** (xem [ADR 0001](./adr/0001-diorama-projection-over-canonical-simulation.md)): `<canvas>` 2D hiển thị khung cảnh tương tác theo từng giai đoạn (`Split View` / `Compact Strip` / `Expanded 2D`) và nhận click khai thác thủ công hợp chuẩn, không bao giờ giới hạn số lượng công trình hay tự sinh quái đánh làng.
3. **Vòng lặp Web Worker chuẩn gốc**: Simulation chạy trong Web Worker chống trôi (`fastLoop = 250ms`, `midLoop = 1s`, `longLoop = 5s` = 1 ngày), tách rời khỏi `requestAnimationFrame` 60fps của Canvas; hỗ trợ `Pause` và tích lũy `Offline Time` để chạy `2x Accelerated Time` đúng chuẩn gốc.
4. **Đa ngôn ngữ theo key `strings.json`**: Hỗ trợ chuyển đổi `VI` (Tiếng Việt song ngữ thuật ngữ gốc) ↔ `EN` (tiếng Anh nguyên bản của `pmotschmann/Evolve`).

---

## Bản đồ 6 Milestone theo các bậc Prestige Reset của cốt truyện gốc

| Milestone | Giai đoạn Cốt truyện | Prestige Reset & Tiền tệ mới | Nguồn đối chiếu chính trong `pmotschmann/Evolve` |
|---|---|---|---|
| **M1** | **Prehistoric + Planetary → Đa chu kỳ M.A.D.** | **M.A.D.** (`Plasmids`) + `CRISPR` bậc đầu + `4 Challenge Genes` + `Fanaticism` + `Extinction Achievements` | `actions.js` (`evolution`, `city`), `races.js`, `tech.js` (5 kỷ nguyên đầu), `resources.js`, `jobs.js`, `civics.js`, `industry.js`, `arpa.js`, `seasons.js`, `events.js`, `achieve.js`, `resets.js` |
| **M2** | **Early Space & Deep Space (Hệ Mặt Trời)** | **Bioseed** & **Cataclysm** (`Phage`) + `12 Biomes` + `Planet Traits` + `Weak Mastery (4★)` + `Study / Ziggurat` | `space.js` (`spc_home`..`spc_dwarf`), `actions.js` (`starDock`), `tech.js` (`early_space`, `deep_space`, `solar`) |
| **M3** | **Interstellar + Early Hell Dimension & Đa Vũ Trụ** | **Black Hole** & **Vacuum Collapse** (`Dark Energy`, `Anti-Plasmids`, `Soul Gems`) + **6 Universes** (`Standard`, `Heavy`, `Antimatter`, `Evil`, `Micro`, `Magic`) | `space.js` (`int_alpha`..`int_blackhole`), `portal.js` (`prtl_fortress`, `prtl_badlands`), `tech.js` (`interstellar`), `industry.js` (`alchemy`/`rituals`) |
| **M4** | **Intergalactic (Andromeda) & Sirius** | **Ascension** & **Terraforming** (`Harmony Crystals`) + **Custom Species Lab** + `Governor` nâng cao | `space.js` (`gal_*`, `int_sirius`, `ascendLab`), `governor.js`, `tech.js` (`intergalactic`) |
| **M5** | **Deep Hell / The Spire & Edenic Realm** | **Demonic Infusion** & **Apotheosis** (`Blood Stones`, `Artifacts`, `Corrupt Gems`, `Supercoiled Plasmids`) + `Mech Lab` + `Pillars of Creation` + `Hybrid Species` | `portal.js` (`prtl_wasteland`..`prtl_spire`), `edenic.js` (`eden_asphodel`..`eden_palace`), `arpa.js` (`blood`), `tech.js` (`dimensional`, `existential`) |
| **M6** | **Nhánh cốt truyện song song Truepath (Tau Ceti)** | **AI Apocalypse**, **Matrix**, **Retirement**, **Garden of Eden** (`AI Core`, `Servants`) + `Outer Solar System` + `Ship Yard` + `Syndicate` + `Tau Ceti` + `Synthetic Genus` | `truepath.js` (`spc_titan`..`spc_eris`, `tau_*`), `tech.js` (`tauceti`) |

---

## Chi tiết các giai đoạn sau Milestone 1 (Milestones 2–6)

### Milestone 2 — Vũ trụ Hệ Mặt Trời & Bioseed
- **Mở khóa**: Hoàn thành dự án ARPA `Launch Facility` để vượt qua ngưỡng M.A.D. bước vào `Early Space`.
- **9 Vùng Hệ Mặt Trời (`src/space.js`)**: `Home Planet Orbit` (Satellites, Propellant Depot, GPS, Nav Beacon), `Moon` (Moon Base, Helium-3 Mine, Iridium Mine), `Red Planet` (Spaceport, Living Quarters, Biodome, Exotic Lab, Ziggurat, Space Colonists), `Hell Planet / Mercury` (Geothermal, Swarm Control), `Sun` (Swarm Plant/Satellites), `Gas Giant`, `Gas Giant Moon`, `Asteroid Belt` (Space Station, Elerium/Iridium/Iron Mining Ships), `Dwarf Planet` (Elerium Storage, World Collider).
- **Tài nguyên mới**: `Helium-3`, `Iridium`, `Mythril`, `Neutronium`, `Adamantite`, `Elerium`, `Nano Tube`, `Graphene`, `Stanene`, `Aerogel`.
- **Star Dock & Bioseed**: Đóng `Space Probes` và `Genesis Ship` → phóng tàu định cư chọn hành tinh mới từ danh sách dò tìm (mang **12 Biomes** và **Planet Traits** như `Unstable` cho phép mở kịch bản `Cataclysm`), nhận **Phage**, mở các Chi khóa theo Biome (`Aquatic`, `Fey`, `Heat`, `Polar`, `Sand`) và Challenge Gene thứ 5 (`Weak Mastery` — hoàn thiện chuẩn **4★ Gold**).
- **2D Diorama M2**: Chuyển đổi giữa cảnh Đô thị Hành tinh và Bản đồ Quỹ đạo Hệ Mặt Trời (tàu khai thác bay giữa Trái Đất – Mặt Trăng – Sao Hỏa – Vành đai Tiểu hành tinh – Dyson Swarm quanh Mặt Trời).

### Milestone 3 — Liên Sao (Interstellar), Cổng Địa Ngục (Early Hell) & 6 Vũ Trụ
- **Mở khóa**: Hoàn thành `World Collider` (2000 bước) ở `Dwarf Planet`.
- **6 Hệ sao Liên sao**: `Alpha Centauri` (Starport, Habitat, Mining Droid, Processing, Fusion, Laboratory, Exchange), `Proxima Centauri` (Transfer Station, Cargo Yard, Patrol Cruiser), `Helix Nebula` (Nexus, Gas Harvester, Elerium Prospector), `Neutron Star` (Neutron Miner, Citadel Station, Stellar Forge), `Sirius` (chuẩn bị cho M4), `Black Hole` (Farpoint, Mass Ejector, Stellar Engine).
- **Cổng Không gian / Early Hell (`src/portal.js`)**: Mở cổng vào chiều không gian Địa Ngục với `Fortress` (Turrets, Carport, Hell Surveyor, lính tuần tra Patrols chiến đấu với lũ quỷ theo chỉ số Demon Threat, Siege) và `Badlands` (Predator Drone, Attractors, mỏ `Infernite`, thu thập **`Soul Gems`**).
- **Black Hole Reset & Đa Vũ Trụ**: Nghiên cứu `Exotic Infusion` (10 Soul Gems), dùng `Mass Ejector` tống đủ `0.025` khối lượng Mặt Trời vật chất kỳ dị (`Elerium` + `Infernite`) vào Hố Đen → nhận **`Dark Energy`** và chọn nhảy sang 1 trong **6 Vũ trụ** (`Standard`, `Heavy Gravity`, `Antimatter` với `Anti-Plasmids`, `Evil` với `Authority` & biome `Eden`, `Micro`, `Magic` với `Mana`/`Rituals`/`Alchemy`/chi `Eldritch` và kết cục đặc biệt **`Vacuum Collapse`**).
- **2D Diorama M3**: Bản đồ Liên Sao + Hố Đen hút vật chất và khung cảnh Pháo đài Hell chống đợt công kích của Quỷ.

### Milestone 4 — Liên Thiên Hà (Andromeda), Ascension & Custom Species
- **Mở khóa**: Ổn định Hố Đen (`Stabilize Blackhole`) thay vì kích nổ, mở cổng Wormhole sang thiên hà **Andromeda**.
- **Andromeda (`src/space.js`)**: `Gateway` & `Stargate`, ngoại giao/chiến tranh với nền văn minh `Gorddon`, `Alien 1`, `Alien 2`; cơ chế **Piracy** đòi hỏi đóng hạm đội hộ tống (`Scout`, `Corvette`, `Frigate`, `Cruiser`, `Dreadnought`); tài nguyên `Bolognium`, `Vitreloy`, `Orichalcum`, `Nanoweave`.
- **Ascension & Custom Species**: Xây `Thermal Collectors` và `Ascension Machine` tại hệ `Sirius` → kích hoạt **Ascension** nhận **`Harmony Crystals`**, mở khóa **Custom Species Lab** (tự thiết kế loài mới từ điểm Gene) và kịch bản `Orbital Decay` → **Terraforming**.

### Milestone 5 — Tầng Sâu Hell / The Spire (Demonic Infusion) & Cõi Eden (Apotheosis)
- **8 Vùng Hell đầy đủ (`src/portal.js`)**: Mở tiếp `Wasteland`, `The Pit`, `Ancient Ruins` / `Vault` (khảo cổ lấy `Codex` & **`Artifacts`**), `Gate`, `Lake`, và **`The Spire`** (lắp ráp robot trong **`Mech Lab`** theo địa hình/khắc chế để leo tháp diệt Boss từng tầng lấy **`Blood Stones`** nâng cấp `ARPA → Blood Infusion`), kích hoạt **`Pillars of Creation`** cho 58 loài → **Demonic Infusion** (mở nhóm loài lai **`Hybrid`** như `Dwarf`, `Wyvern`, `Nephilim`...).
- **Edenic Realm (`src/edenic.js`)**: Sau Demonic Infusion tiến vào cõi thiên giới (`Asphodel Meadows`, `Elysium Fields`, `Isle of the Blessed`, `Palace` → Tomb of the Gods), khai thác `Asphodel Powder`, `Elysanite` → đạt **Apotheosis** nhận **`Supercoiled Plasmids`**.

### Milestone 6 — Nhánh Cốt Truyện Độc Lập Truepath (Tau Ceti)
- Kích hoạt chế độ **Truepath** ở màn hình Tiến hóa: đối đầu tập đoàn vũ trụ **`Syndicate`**, mở **`Ship Yard`** tự đóng tàu chiến mô-đun, mở rộng **Outer Solar System** (`Saturn`, `Titan`, `Enceladus`, `Uranus`, `Neptune`, `Triton`, `Kuiper Belt`, `Eris`), quản lý độ trôi nhận thức của **`AI Core`** dẫn tới các kết cục **AI Apocalypse** (mở `Servants` & chi `Synthetic`: `Nano`/`Synth`), **Matrix**, **Retirement**, hoặc vượt sang hệ sao **`Tau Ceti`** (`tau_star`, `tau_home`, `tau_red`, `tau_gas`, `tau_roid`) tới kết cục **Garden of Eden**.
