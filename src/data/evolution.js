export const EVOLUTION_UPGRADES = [
    {
        id: 'membrane', name: 'Màng Tế Bào (Membrane)', icon: '🫧',
        desc: 'Tăng sức chứa RNA/DNA (+60) và bán kính hút dinh dưỡng trong đại dương.',
        maxLevel: 5,
        cost: (lv) => ({ rna: Math.round(12 * Math.pow(1.65, lv)) }),
        requires: () => true
    },
    {
        id: 'organelles', name: 'Bào Quan (Organelles)', icon: '🦠',
        desc: 'Tạo các bào quan xoay quanh nhân, tự động sinh +1.2 RNA/giây mỗi cấp.',
        maxLevel: 6,
        cost: (lv) => ({ rna: Math.round(18 * Math.pow(1.6, lv)), dna: Math.round(4 * Math.pow(1.5, lv)) }),
        requires: (s) => (s.evo.membrane || 0) >= 1
    },
    {
        id: 'nucleus', name: 'Nhân Tế Bào (Nucleus)', icon: '🟣',
        desc: 'Tự động tổng hợp +0.8 DNA/giây và tăng giới hạn DNA (+80) mỗi cấp.',
        maxLevel: 5,
        cost: (lv) => ({ rna: Math.round(28 * Math.pow(1.6, lv)), dna: Math.round(10 * Math.pow(1.6, lv)) }),
        requires: (s) => (s.evo.organelles || 0) >= 1
    },
    {
        id: 'eukaryotic', name: 'Tế Bào Nhân Thực (Eukaryotic)', icon: '🧬',
        desc: 'Tế bào mọc lông rung bơi nhanh hơn 35%, thu thập RNA/DNA x1.8 lần.',
        maxLevel: 1,
        cost: () => ({ rna: 70, dna: 35 }),
        requires: (s) => (s.evo.nucleus || 0) >= 1
    },
    {
        id: 'mitochondria', name: 'Ty Thể (Mitochondria)', icon: '⚡',
        desc: 'Nhà máy năng lượng nội bào: Tăng +40% sản lượng RNA & DNA mỗi cấp.',
        maxLevel: 4,
        cost: (lv) => ({ rna: Math.round(80 * Math.pow(1.65, lv)), dna: Math.round(45 * Math.pow(1.65, lv)) }),
        requires: (s) => (s.evo.eukaryotic || 0) >= 1
    },
    {
        id: 'sexual_repro', name: 'Sinh Sản Hữu Tính (Sexual Repro)', icon: '🧫',
        desc: 'Sinh ra các tế bào con tự bơi quanh bản đồ thu thập RNA & DNA giúp bạn!',
        maxLevel: 4,
        cost: (lv) => ({ rna: Math.round(110 * Math.pow(1.6, lv)), dna: Math.round(65 * Math.pow(1.6, lv)) }),
        requires: (s) => (s.evo.mitochondria || 0) >= 1
    },
    {
        id: 'multicellular', name: 'Đa Bào (Multicellular)', icon: '🪸',
        desc: 'Liên kết thành sinh vật đa bào phức tạp, mở đường tới trí thông minh.',
        maxLevel: 1,
        cost: () => ({ rna: 220, dna: 140 }),
        requires: (s) => (s.evo.sexual_repro || 0) >= 1
    },
    {
        id: 'sentience', name: 'Đánh Thức Tri Giác (Sentience)', icon: '🧠',
        desc: 'Bước nhảy vọt vĩ đại! Chọn chủng tộc và tiến lên đất liền lập nên Kỷ Nguyên Văn Minh!',
        maxLevel: 1,
        cost: () => ({ rna: 300, dna: 220 }),
        requires: (s) => (s.evo.multicellular || 0) >= 1
    }
];
