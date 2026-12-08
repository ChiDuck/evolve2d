// Pure JS 2D Prehistoric Diorama renderer (ADR-0001).
// Projects canonical simulation state onto <canvas> and forwards clicks 1:1
// to canonical Gather RNA / Form DNA commands with zero yield deviation.

export function resolveDioramaClickTarget(x, y, nodes, dnaDisplayed) {
    for (const node of nodes) {
        const dx = x - node.x;
        const dy = y - node.y;
        const hitR = node.r + 12;
        if (dx * dx + dy * dy <= hitR * hitR) {
            if (node.kind === 'DNA' && dnaDisplayed) {
                return { action: 'dna', node };
            }
            return { action: 'rna', node };
        }
    }
    return { action: 'rna', node: null };
}

function getOrganismPalette(state) {
    if (state.race.species !== 'protoplasm') {
        return { core: '#fabd2f', membrane: '#b8bb26', glow: 'rgba(184, 187, 38, 0.35)' };
    }
    if (state.tech.evo_plant) {
        return { core: '#b8bb26', membrane: '#8ec07c', glow: 'rgba(142, 192, 124, 0.32)' };
    }
    if (state.tech.evo_fungi) {
        return { core: '#d3869b', membrane: '#b16286', glow: 'rgba(211, 134, 155, 0.32)' };
    }
    if (state.tech.evo_animal) {
        return { core: '#fe8019', membrane: '#fabd2f', glow: 'rgba(250, 189, 47, 0.3)' };
    }
    return { core: '#8ec07c', membrane: '#83a598', glow: 'rgba(131, 165, 152, 0.28)' };
}

export function createPrehistoricDiorama(canvas, { getState, onGatherRna, onFormDna }) {
    const ctx = canvas.getContext('2d');
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let width = 600;
    let height = 360;

    const nodes = Array.from({ length: 14 }, (_, i) => ({
        id: i,
        kind: i % 4 === 0 ? 'DNA' : 'RNA',
        x: 60 + ((i * 97) % 480),
        y: 40 + ((i * 61) % 280),
        vx: ((i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 4)),
        vy: ((i % 3 === 0 ? 1 : -1) * (8 + (i % 4) * 3)),
        r: i % 4 === 0 ? 11 : 9,
        phase: i * 0.7,
    }));

    const particles = [];

    function spawnFeedback(x, y, label, color) {
        particles.push({ x, y, vy: -28, alpha: 1, label, color });
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(120, Math.floor(rect.width));
        height = Math.max(80, Math.floor(rect.height));
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function handlePointerDown(e) {
        const state = getState();
        if (state.race.species !== 'protoplasm') return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const target = resolveDioramaClickTarget(x, y, nodes, Boolean(state.resource.DNA.display));
        if (target.action === 'dna') {
            const ok = onFormDna();
            if (ok) {
                spawnFeedback(x, y, '+1 DNA', '#d3869b');
            } else {
                // Fallback visual ripple if RNA < 2
                spawnFeedback(x, y, 'Need 2 RNA', '#a89984');
            }
        } else {
            const ok = onGatherRna();
            if (ok) {
                spawnFeedback(x, y, '+1 RNA', '#8ec07c');
            }
        }
    }

    function update(dt) {
        elapsed += dt;
        for (const n of nodes) {
            n.x += n.vx * dt;
            n.y += n.vy * dt;
            if (n.x < 20 || n.x > width - 20) n.vx *= -1;
            if (n.y < 20 || n.y > height - 20) n.vy *= -1;
            n.x = Math.max(20, Math.min(width - 20, n.x));
            n.y = Math.max(20, Math.min(height - 20, n.y));
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.y += p.vy * dt;
            p.alpha -= dt * 1.15;
            if (p.alpha <= 0) particles.splice(i, 1);
        }
    }

    function render() {
        const state = getState();
        const palette = getOrganismPalette(state);
        const cx = width / 2;
        const cy = height / 2;

        // Primordial ocean backdrop
        const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.75);
        bg.addColorStop(0, '#1e2a28');
        bg.addColorStop(0.6, '#14191a');
        bg.addColorStop(1, '#0d1011');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Floating clickable RNA & DNA molecules
        const showDna = Boolean(state.resource.DNA.display);
        for (const n of nodes) {
            if (n.kind === 'DNA' && !showDna) continue;
            const pulse = 1 + Math.sin(elapsed * 2.5 + n.phase) * 0.12;
            const r = n.r * pulse;
            ctx.beginPath();
            ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
            ctx.fillStyle = n.kind === 'DNA' ? 'rgba(211, 134, 155, 0.25)' : 'rgba(142, 192, 124, 0.22)';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = n.kind === 'DNA' ? '#d3869b' : '#8ec07c';
            ctx.stroke();

            ctx.fillStyle = '#fbf1c7';
            ctx.font = '700 8px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.kind, n.x, n.y);
        }

        // Organism projection
        const memCount = state.evolution.membrane?.count || 0;
        const orgCount = state.evolution.organelles?.count || 0;
        const nucCount = state.evolution.nucleus?.count || 0;
        const eukCount = state.evolution.eukaryotic_cell?.count || 0;
        const mitoCount = state.evolution.mitochondria?.count || 0;
        const isMulticellular = (state.tech.evo || 0) >= 4;

        const baseRadius = Math.min(width, height) * (height < 140 ? 0.28 : 0.2);
        const bodyR = Math.min(baseRadius + memCount * 1.4, Math.min(width, height) * 0.38);

        // Multicellular satellite cells
        if (isMulticellular) {
            const satCount = Math.min(6, 2 + (state.tech.evo - 3));
            for (let i = 0; i < satCount; i++) {
                const ang = elapsed * 0.4 + (i * Math.PI * 2) / satCount;
                const sx = cx + Math.cos(ang) * (bodyR * 1.28);
                const sy = cy + Math.sin(ang) * (bodyR * 1.08);
                ctx.beginPath();
                ctx.arc(sx, sy, bodyR * 0.32, 0, Math.PI * 2);
                ctx.fillStyle = palette.glow;
                ctx.fill();
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = palette.membrane;
                ctx.stroke();
            }
        }

        // Outer cell glow & membrane
        ctx.save();
        ctx.beginPath();
        const wobble = Math.sin(elapsed * 1.8) * 2.5;
        ctx.arc(cx, cy, bodyR + wobble, 0, Math.PI * 2);
        ctx.fillStyle = palette.glow;
        ctx.fill();
        ctx.lineWidth = Math.min(8, 2 + memCount * 0.6);
        ctx.strokeStyle = palette.membrane;
        ctx.stroke();

        // Eukaryotic inner ring
        if (eukCount > 0) {
            ctx.beginPath();
            ctx.arc(cx, cy, bodyR * 0.72, 0, Math.PI * 2);
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#d3869b';
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Organelles
        const drawOrg = Math.min(12, orgCount);
        for (let i = 0; i < drawOrg; i++) {
            const ang = elapsed * 0.85 + (i * Math.PI * 2) / drawOrg;
            const ox = cx + Math.cos(ang) * (bodyR * 0.56);
            const oy = cy + Math.sin(ang) * (bodyR * 0.56);
            ctx.beginPath();
            ctx.arc(ox, oy, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#8ec07c';
            ctx.fill();
        }

        // Mitochondria capsules
        const drawMito = Math.min(8, mitoCount);
        for (let i = 0; i < drawMito; i++) {
            const ang = -elapsed * 0.65 + (i * Math.PI * 2) / drawMito;
            const mx = cx + Math.cos(ang) * (bodyR * 0.82);
            const my = cy + Math.sin(ang) * (bodyR * 0.82);
            ctx.beginPath();
            ctx.ellipse(mx, my, 6, 3, ang, 0, Math.PI * 2);
            ctx.fillStyle = '#fe8019';
            ctx.fill();
        }

        // Nucleus core
        const coreR = Math.max(8, bodyR * (0.22 + Math.min(0.2, nucCount * 0.03)));
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fillStyle = nucCount > 0 ? '#d3869b' : palette.core;
        ctx.fill();
        ctx.restore();

        // Visual click feedback particles
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color;
            ctx.font = '700 12px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(p.label, p.x, p.y);
            ctx.restore();
        }
    }

    function frame(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        update(dt);
        render();
        rafId = requestAnimationFrame(frame);
    }

    canvas.addEventListener('pointerdown', handlePointerDown);

    return {
        start() {
            resize();
            lastTs = 0;
            rafId = requestAnimationFrame(frame);
        },
        resize,
        destroy() {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = null;
            canvas.removeEventListener('pointerdown', handlePointerDown);
        },
    };
}
