export const RESEARCH_DEF = [
    {
        id: 'agriculture', name: 'Nông Nghiệp (Agriculture)', icon: '🌱',
        desc: 'Tăng +30% sản lượng Lương thực từ Nông trại và Nông dân.',
        cost: { knowledge: 35 }, req: () => true
    },
    {
        id: 'writing', name: 'Chữ Viết (Writing)', icon: '✍️',
        desc: 'Mở khóa Thư Viện / Đại Học và nghề Giáo sư (tạo Tri thức).',
        cost: { knowledge: 45, lumber: 30 }, req: () => true
    },
    {
        id: 'crafting', name: 'Thủ Công Nghiệp (Crafting)', icon: '🔨',
        desc: 'Mở khóa chế tác Ván ép, Gạch nung, Sắt rèn và nghề Thợ thủ công.',
        cost: { knowledge: 65, lumber: 40, stone: 40 }, req: (s) => s.tech.writing
    },
    {
        id: 'mining', name: 'Khai Khoáng (Mining)', icon: '⛏️',
        desc: 'Mở khóa Hầm Mỏ khai thác Đồng & Sắt.',
        cost: { knowledge: 90, stone: 70 }, req: (s) => s.tech.crafting
    },
    {
        id: 'currency', name: 'Tiền Tệ & Thuế (Currency)', icon: '🪙',
        desc: 'Mở hệ thống Thuế suất để thu Tiền ($) từ dân cư.',
        cost: { knowledge: 110, copper: 25 }, req: (s) => s.tech.mining
    },
    {
        id: 'masonry', name: 'Xây Dựng Gạch Đá (Masonry)', icon: '🧱',
        desc: 'Mở khóa Nhà Gạch (Cottage) tăng mạnh dân số.',
        cost: { knowledge: 140, brick: 6 }, req: (s) => s.tech.crafting
    },
    {
        id: 'theatre', name: 'Nghệ Thuật Sân Khấu (Theatre)', icon: '🎭',
        desc: 'Mở khóa Nhà Hát giúp tăng cao Tinh thần dân cư.',
        cost: { knowledge: 160, money: 150 }, req: (s) => s.tech.currency
    },
    {
        id: 'military', name: 'Quân Sự (Military)', icon: '⚔️',
        desc: 'Mở khóa Doanh Trại & Binh lính chống lại các đợt cướp bóc!',
        cost: { knowledge: 170, iron: 30, money: 140 }, req: (s) => s.tech.mining
    },
    {
        id: 'smelting', name: 'Luyện Kim (Smelting)', icon: '🔥',
        desc: 'Mở khóa Lò Luyện Kim sản xuất Thép & Xi măng.',
        cost: { knowledge: 240, copper: 50, iron: 50 }, req: (s) => s.tech.mining
    },
    {
        id: 'electricity', name: 'Điện Năng (Electricity)', icon: '⚡',
        desc: 'Bước vào Kỷ Nguyên Công Nghiệp! Mở khóa Nhà Máy Điện.',
        cost: { knowledge: 380, steel: 35, copper: 90, money: 450 }, req: (s) => s.tech.smelting
    },
    {
        id: 'nuclear', name: 'Phân Hạch Hạt Nhân (Nuclear)', icon: '☢️',
        desc: 'Mở khóa Mỏ Uranium & nghiên cứu năng lượng nguyên tử.',
        cost: { knowledge: 560, steel: 70, cement: 60, money: 800 }, req: (s) => s.tech.electricity
    },
    {
        id: 'rocketry', name: 'Tên Lửa Đẩy (Rocketry)', icon: '🚀',
        desc: 'Mở khóa Hầm Tên Lửa (Missile Silo).',
        cost: { knowledge: 750, steel: 110, uranium: 15, money: 1100 }, req: (s) => s.tech.nuclear
    },
    {
        id: 'mad', name: 'Hủy Diệt Đảm Bảo (M.A.D.)', icon: '💥',
        desc: 'Mở nút kích hoạt Prestige M.A.D.: Tái sinh thành Nguyên sinh chất với Plasmids vĩnh viễn!',
        cost: { knowledge: 950, uranium: 40, steel: 120 }, req: (s) => s.tech.rocketry
    }
];
