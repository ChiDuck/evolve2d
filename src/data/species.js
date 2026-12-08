export const SPECIES_LIST = {
    human: {
        id: 'human', name: 'Con Người (Human)', icon: '🧑', color: '#83a598',
        desc: 'Đa tài & thích nghi tốt: +15% Tri thức & +15% Tiền thuế ($).',
        bonus: { knowledge: 1.15, money: 1.15 }
    },
    elf: {
        id: 'elf', name: 'Tinh Linh (Elf)', icon: '🧝', color: '#b8bb26',
        desc: 'Thân thiện rừng xanh: +30% Gỗ & +15% Lương thực.',
        bonus: { lumber: 1.30, food: 1.15 }
    },
    cath: {
        id: 'cath', name: 'Người Mèo (Cath)', icon: '🐱', color: '#fe8019',
        desc: 'Nhanh nhẹn & thiện chiến: +25% Sức mạnh quân sự & +15% Tinh thần.',
        bonus: { combat: 1.25, moraleFlat: 15 }
    },
    dwarf: {
        id: 'dwarf', name: 'Người Lùn (Dwarf)', icon: '⛏️', color: '#fabd2f',
        desc: 'Bậc thầy hầm mỏ: +30% Đá, Đồng & Sắt.',
        bonus: { stone: 1.30, copper: 1.30, iron: 1.30 }
    }
};
