export const JOBS_DEF = [
    { id: 'farmer',    name: 'Nông dân',      icon: '🌾', desc: '+1.6 Lương thực/s',     unlock: () => true },
    { id: 'lumberjack',name: 'Tiều phu',      icon: '🪓', desc: '+1.1 Gỗ/s',             unlock: () => true },
    { id: 'quarry',    name: 'Thợ mỏ đá',     icon: '🪨', desc: '+0.9 Đá/s',             unlock: () => true },
    { id: 'miner',     name: 'Thợ mỏ kim loại',icon: '⛏️', desc: '+0.55 Đồng & +0.45 Sắt/s', unlock: (s) => (s.buildings.mine || 0) > 0 },
    { id: 'professor', name: 'Giáo sư',       icon: '📘', desc: '+0.95 Tri thức/s',      unlock: (s) => s.tech.writing },
    { id: 'craftsman', name: 'Thợ thủ công',  icon: '🔨', desc: 'Tự chế tác Ván ép & Gạch', unlock: (s) => s.tech.crafting },
    { id: 'soldier',   name: 'Binh lính',     icon: '🛡️', desc: 'Bảo vệ làng trên bản đồ 2D', unlock: (s) => (s.buildings.barracks || 0) > 0 }
];
