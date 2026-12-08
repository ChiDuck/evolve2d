export const BUILDINGS_DEF = [
    {
        id: 'basic_housing', name: 'Nhà Tranh (Cabin)', icon: '🏠', color: '#d79921',
        desc: '+2 Dân số tối đa. Mái ấm khởi đầu cho bộ lạc.',
        baseCost: { lumber: 20, stone: 10 }, scale: 1.28,
        unlock: () => true
    },
    {
        id: 'farm', name: 'Nông Trại (Farm)', icon: '🌾', color: '#b8bb26',
        desc: '+2.5 Lương thực/s tự động & tăng sản lượng Nông dân.',
        baseCost: { lumber: 25, stone: 10 }, scale: 1.25,
        unlock: () => true
    },
    {
        id: 'lumber_yard', name: 'Xưởng Gỗ (Lumber Yard)', icon: '🪓', color: '#d65d0e',
        desc: '+1.8 Gỗ/s & tăng hiệu suất Tiều phu (+15%).',
        baseCost: { lumber: 20, stone: 15 }, scale: 1.26,
        unlock: () => true
    },
    {
        id: 'rock_quarry', name: 'Mỏ Đá (Rock Quarry)', icon: '⛏️', color: '#a89984',
        desc: '+1.5 Đá/s & tăng hiệu suất Thợ mỏ đá (+15%).',
        baseCost: { lumber: 30, stone: 15 }, scale: 1.26,
        unlock: () => true
    },
    {
        id: 'shed', name: 'Nhà Kho (Shed)', icon: '📦', color: '#8ec07c',
        desc: 'Tăng sức chứa Lương thực, Gỗ, Đá, Đồng, Sắt thêm +250.',
        baseCost: { lumber: 35, stone: 25 }, scale: 1.32,
        unlock: () => true
    },
    {
        id: 'university', name: 'Thư Viện / Đại Học', icon: '🏛️', color: '#83a598',
        desc: '+180 giới hạn Tri thức & +1.2 Tri thức/s.',
        baseCost: { lumber: 45, stone: 45, plywood: 3 }, scale: 1.32,
        unlock: (s) => s.tech.writing
    },
    {
        id: 'mine', name: 'Hầm Mỏ (Mine)', icon: '⛰️', color: '#fe8019',
        desc: 'Khai thác +1.2 Đồng/s và +1.0 Sắt/s. Mở nghề Thợ mỏ.',
        baseCost: { lumber: 60, stone: 55, plywood: 4 }, scale: 1.30,
        unlock: (s) => s.tech.mining
    },
    {
        id: 'cottage', name: 'Nhà Gạch (Cottage)', icon: '🏡', color: '#fb4934',
        desc: '+4 Dân số tối đa & +2% Tinh thần mỗi căn.',
        baseCost: { lumber: 50, brick: 8, money: 120 }, scale: 1.30,
        unlock: (s) => s.tech.masonry
    },
    {
        id: 'amphitheatre', name: 'Nhà Hát (Amphitheatre)', icon: '🎭', color: '#d3869b',
        desc: '+10% Tinh thần dân cư (tăng năng suất toàn thành phố!).',
        baseCost: { stone: 80, brick: 10, money: 200 }, scale: 1.38,
        unlock: (s) => s.tech.theatre
    },
    {
        id: 'smelter', name: 'Lò Luyện Kim (Smelter)', icon: '🔥', color: '#fe8019',
        desc: 'Luyện Sắt +0.8 Thép/s và sản xuất +1.0 Xi măng/s.',
        baseCost: { stone: 100, iron: 45, brick: 12 }, scale: 1.35,
        unlock: (s) => s.tech.smelting
    },
    {
        id: 'barracks', name: 'Doanh Trại (Barracks)', icon: '🛡️', color: '#cc241d',
        desc: 'Tăng +3 giới hạn Binh lính bảo vệ làng & tuần tra trên bản đồ.',
        baseCost: { lumber: 70, stone: 60, wrought: 6 }, scale: 1.34,
        unlock: (s) => s.tech.military
    },
    {
        id: 'power_plant', name: 'Nhà Máy Điện (Power Plant)', icon: '⚡', color: '#fabd2f',
        desc: 'Cung cấp +6 MW điện năng, tăng mạnh sản lượng công nghiệp & khai thác Uranium.',
        baseCost: { cement: 50, steel: 40, copper: 80, money: 500 }, scale: 1.38,
        unlock: (s) => s.tech.electricity
    },
    {
        id: 'uranium_mine', name: 'Mỏ Uranium', icon: '☢️', color: '#b8bb26',
        desc: 'Tiêu thụ 2 MW điện. Khai thác +0.45 Uranium/s phục vụ năng lượng hạt nhân.',
        baseCost: { steel: 60, cement: 60, money: 700 }, scale: 1.40,
        powerUse: 2,
        unlock: (s) => s.tech.nuclear
    },
    {
        id: 'missile_silo', name: 'Hầm Tên Lửa (Missile Silo)', icon: '🚀', color: '#fb4934',
        desc: 'Tiêu thụ 3 MW điện. Cần 2 Hầm Tên Lửa & Công nghệ M.A.D. để kích hoạt Prestige!',
        baseCost: { steel: 110, cement: 100, uranium: 25, money: 1200 }, scale: 1.55,
        powerUse: 3, maxCount: 3,
        unlock: (s) => s.tech.rocketry
    }
];
