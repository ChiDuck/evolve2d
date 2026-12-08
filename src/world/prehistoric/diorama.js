// Pure JS 2D Prehistoric Diorama renderer (ADR-0001).
// Projects canonical simulation state onto <canvas>, lets the player swim the cell
// (pointer/touch or WASD/Arrows) to eat RNA/DNA bubbles, and forwards eating/clicks 1:1
// to canonical Gather RNA / Form DNA commands with zero yield deviation.

export const BUBBLE_REWARD_MIN = 3;
export const BUBBLE_REWARD_MAX = 7;

export function rollBubbleReward(rng = Math.random) {
    return (
        BUBBLE_REWARD_MIN +
        Math.floor(rng() * (BUBBLE_REWARD_MAX - BUBBLE_REWARD_MIN + 1))
    );
}

export function resolveDioramaClickTarget(x, y, nodes, dnaDisplayed) {
    for (const node of nodes) {
        const dx = x - node.x;
        const dy = y - node.y;
        const hitR = node.r + 14;
        if (dx * dx + dy * dy <= hitR * hitR) {
            if (node.kind === 'DNA' && dnaDisplayed) {
                return { action: 'dna', node };
            }
            return { action: 'rna', node };
        }
    }
    return { action: 'rna', node: null };
}

export function computeBubbleEcology(state) {
    const evoTier = state.tech?.evo || 0;
    const mem = state.evolution?.membrane?.count || 0;
    const org = state.evolution?.organelles?.count || 0;
    const nuc = state.evolution?.nucleus?.count || 0;
    const euk = state.evolution?.eukaryotic_cell?.count || 0;
    const mito = state.evolution?.mitochondria?.count || 0;

    const structScore = mem * 0.6 + org * 0.9 + nuc * 1.4 + euk * 1.2 + mito * 1.8;
    const evolutionLevel = Math.min(20, evoTier * 2.1 + structScore * 0.35);
    const t = evolutionLevel / 20; // 0.0 -> 1.0

    const spawnIntervalSec = Number((1.55 - t * 1.13).toFixed(2)); // 1.55s -> 0.42s
    const lifespanSec = Number((14.0 - t * 6.5).toFixed(2)); // 14.0s -> 7.5s
    const maxBubbles = Math.round(10 + t * 14); // 10 -> 24
    const dnaDisplayed = Boolean(state.resource?.DNA?.display);
    const dnaChance = dnaDisplayed ? Number((0.22 + t * 0.16).toFixed(2)) : 0; // 0.22 -> 0.38
    const swimSpeed = Math.round(185 + t * 115); // 185 -> 300 px/s

    return {
        evolutionLevel,
        spawnIntervalSec,
        lifespanSec,
        maxBubbles,
        dnaChance,
        swimSpeed,
    };
}

function getOrganismPalette(state) {
    if (state.race.species !== 'protoplasm') {
        return {
            core: '#fabd2f',
            membrane: '#b8bb26',
            bilayer: 'rgba(250, 189, 47, 0.45)',
            glow: 'rgba(184, 187, 38, 0.28)',
            bgInner: '#24291b',
        };
    }
    if (state.tech.evo_plant) {
        return {
            core: '#b8bb26',
            membrane: '#8ec07c',
            bilayer: 'rgba(184, 187, 38, 0.35)',
            glow: 'rgba(142, 192, 124, 0.28)',
            bgInner: '#182b22',
        };
    }
    if (state.tech.evo_fungi) {
        return {
            core: '#d3869b',
            membrane: '#b16286',
            bilayer: 'rgba(211, 134, 155, 0.38)',
            glow: 'rgba(211, 134, 155, 0.26)',
            bgInner: '#281c28',
        };
    }
    if (state.tech.evo_animal) {
        return {
            core: '#fe8019',
            membrane: '#fabd2f',
            bilayer: 'rgba(254, 128, 25, 0.35)',
            glow: 'rgba(250, 189, 47, 0.25)',
            bgInner: '#2a2219',
        };
    }
    return {
        core: '#8ec07c',
        membrane: '#83a598',
        bilayer: 'rgba(142, 192, 124, 0.32)',
        glow: 'rgba(131, 165, 152, 0.24)',
        bgInner: '#172729',
    };
}

function drawOrganicBlob(ctx, cx, cy, radius, elapsed, wobbleAmp, impulse, phaseOffset = 0) {
    const steps = 36;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const harmonic =
            Math.sin(theta * 3 + elapsed * 2.2 + phaseOffset) * wobbleAmp +
            Math.cos(theta * 5 - elapsed * 1.4 + phaseOffset) * (wobbleAmp * 0.5) +
            Math.sin(theta * 2 + elapsed * 5) * impulse * 3.5;
        const r = radius + harmonic + impulse * 2.8;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
}

function drawBubble(ctx, bubble, elapsed) {
    const fadeIn = Math.min(1, bubble.age / 0.35);
    const fadeOut = bubble.life < 2.2 ? Math.max(0.15, bubble.life / 2.2) : 1;
    const alpha = fadeIn * fadeOut;
    const scale = 0.65 + 0.35 * fadeIn - (bubble.life < 1.5 ? (1 - bubble.life / 1.5) * 0.25 : 0);
    const r = bubble.r * scale * (1 + Math.sin(elapsed * 2.8 + bubble.phase) * 0.06);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(bubble.x, bubble.y);

    // Soft halo
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.45);
    if (bubble.kind === 'DNA') {
        grad.addColorStop(0, 'rgba(211, 134, 155, 0.42)');
        grad.addColorStop(1, 'rgba(211, 134, 155, 0)');
    } else {
        grad.addColorStop(0, 'rgba(142, 192, 124, 0.4)');
        grad.addColorStop(1, 'rgba(142, 192, 124, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Bubble shell
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bubble.kind === 'DNA' ? 'rgba(42, 24, 38, 0.82)' : 'rgba(20, 38, 32, 0.82)';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = bubble.kind === 'DNA' ? '#d3869b' : '#8ec07c';
    ctx.stroke();

    // Inner strand / helix glyph
    ctx.lineWidth = 1.3;
    if (bubble.kind === 'DNA') {
        for (let strand = -1; strand <= 1; strand += 2) {
            ctx.beginPath();
            for (let t = -r * 0.52; t <= r * 0.52; t += 2) {
                const wave = Math.sin(t * 0.6 + elapsed * 3.2) * (r * 0.26) * strand;
                if (t === -r * 0.52) ctx.moveTo(t, wave);
                else ctx.lineTo(t, wave);
            }
            ctx.strokeStyle = strand === -1 ? '#d3869b' : '#fabd2f';
            ctx.stroke();
        }
    } else {
        ctx.beginPath();
        for (let t = -r * 0.52; t <= r * 0.52; t += 2) {
            const wave = Math.sin(t * 0.65 + elapsed * 3.2) * (r * 0.26);
            if (t === -r * 0.52) ctx.moveTo(t, wave);
            else ctx.lineTo(t, wave);
        }
        ctx.strokeStyle = '#b8bb26';
        ctx.stroke();
    }

    ctx.restore();
}

export function createPrehistoricDiorama(canvas, { getState, onGatherRna, onFormDna }) {
    const ctx = canvas.getContext('2d');
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let width = 600;
    let height = 360;
    let cellImpulse = 0;
    let nextBubbleId = 1;
    let spawnTimer = 0;

    // Movable player cell state
    const cell = {
        x: 300,
        y: 180,
        vx: 0,
        vy: 0,
        angle: 0,
        initialized: false,
    };

    // Steering inputs (pointer follow + WASD / Arrow keys)
    const pointer = { x: -999, y: -999, active: false };
    const keys = { up: false, down: false, left: false, right: false };

    const plankton = Array.from({ length: 26 }, (_, i) => ({
        x: (i * 137) % 1000,
        y: (i * 89) % 600,
        r: 1 + (i % 3) * 0.7,
        speed: 4 + (i % 5) * 2.2,
        alpha: 0.12 + (i % 4) * 0.05,
    }));

    const bubbles = [];
    const particles = [];
    const ripples = [];
    const sparks = [];

    function getCellRadius(state) {
        const memCount = state.evolution?.membrane?.count || 0;
        const compact = height < 150;
        const base = compact ? 15 : Math.max(18, Math.min(25, Math.min(width, height) * 0.062));
        const maxR = compact ? 24 : 38;
        return Math.min(maxR, base + memCount * 0.9);
    }

    function spawnBubble(state) {
        const eco = computeBubbleEcology(state);
        if (bubbles.length >= eco.maxBubbles) return;

        const kind = Math.random() < eco.dnaChance ? 'DNA' : 'RNA';
        const pad = 28;
        let x = pad + Math.random() * Math.max(20, width - pad * 2);
        let y = pad + Math.random() * Math.max(20, height - pad * 2);

        // Avoid spawning right on top of the cell
        for (let attempt = 0; attempt < 5; attempt++) {
            const dx = x - cell.x;
            const dy = y - cell.y;
            if (dx * dx + dy * dy > 70 * 70) break;
            x = pad + Math.random() * Math.max(20, width - pad * 2);
            y = pad + Math.random() * Math.max(20, height - pad * 2);
        }

        const speed = 10 + Math.random() * 14;
        const dir = Math.random() * Math.PI * 2;
        const variance = 0.85 + Math.random() * 0.3;
        const maxLife = eco.lifespanSec * variance;
        const reward = rollBubbleReward();
        const sizeBonus = (reward - BUBBLE_REWARD_MIN) * 0.8;

        bubbles.push({
            id: nextBubbleId++,
            kind,
            reward,
            x,
            y,
            vx: Math.cos(dir) * speed,
            vy: Math.sin(dir) * speed,
            r: (kind === 'DNA' ? 11 : 9.5) + sizeBonus,
            phase: Math.random() * Math.PI * 2,
            age: 0,
            life: maxLife,
            maxLife,
            bounceCooldown: 0,
        });
    }

    function spawnFeedback(x, y, label, color) {
        particles.push({ x, y, vy: -30, alpha: 1, label, color });
        ripples.push({ x, y, r: 5, maxR: 34, alpha: 0.85, color });
        for (let i = 0; i < 4; i++) {
            sparks.push({
                x: x + (Math.random() - 0.5) * 8,
                y: y + (Math.random() - 0.5) * 8,
                tx: cell.x,
                ty: cell.y,
                t: 0,
                speed: 3.0 + Math.random() * 1.2,
                color,
            });
        }
        cellImpulse = Math.min(1.2, cellImpulse + 0.65);
    }

    function consumeBubble(index, bubble) {
        const reward = bubble.reward || BUBBLE_REWARD_MIN;
        if (bubble.kind === 'DNA') {
            const formed = onFormDna(reward);
            if (formed > 0) {
                spawnFeedback(bubble.x, bubble.y, `+${formed} DNA`, '#d3869b');
                bubbles.splice(index, 1);
                return true;
            }
            if (bubble.bounceCooldown <= 0) {
                particles.push({ x: bubble.x, y: bubble.y - 10, vy: -20, alpha: 0.85, label: '2 RNA', color: '#a89984' });
                bubble.bounceCooldown = 1.1;
            }
            return false;
        }

        const gained = onGatherRna(reward);
        if (gained > 0) {
            spawnFeedback(bubble.x, bubble.y, `+${gained} RNA`, '#8ec07c');
            bubbles.splice(index, 1);
            return true;
        }
        if (bubble.bounceCooldown <= 0) {
            particles.push({ x: bubble.x, y: bubble.y - 10, vy: -20, alpha: 0.85, label: 'MAX', color: '#fabd2f' });
            bubble.bounceCooldown = 1.1;
        }
        return false;
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(120, Math.floor(rect.width));
        height = Math.max(80, Math.floor(rect.height));
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (!cell.initialized) {
            cell.x = width / 2;
            cell.y = height / 2;
            cell.initialized = true;
            const s = getState();
            for (let i = 0; i < 6; i++) spawnBubble(s);
        } else {
            cell.x = Math.max(24, Math.min(width - 24, cell.x));
            cell.y = Math.max(24, Math.min(height - 24, cell.y));
        }
    }

    function handlePointerMove(e) {
        const rect = canvas.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
    }

    function handlePointerLeave() {
        pointer.active = false;
        pointer.x = -999;
        pointer.y = -999;
    }

    function handlePointerDown(e) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;

        // Clicking only sets swim destination with a subtle water ripple (no direct bubble click-collect)
        ripples.push({ x, y, r: 4, maxR: 22, alpha: 0.55, color: '#83a598' });
    }

    function handleKeyChange(isDown) {
        return (e) => {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') keys.up = isDown;
            if (k === 's' || e.key === 'ArrowDown') keys.down = isDown;
            if (k === 'a' || e.key === 'ArrowLeft') keys.left = isDown;
            if (k === 'd' || e.key === 'ArrowRight') keys.right = isDown;
        };
    }

    const onKeyDown = handleKeyChange(true);
    const onKeyUp = handleKeyChange(false);

    function update(dt) {
        const state = getState();
        const eco = computeBubbleEcology(state);
        const bodyR = getCellRadius(state);
        elapsed += dt;
        cellImpulse = Math.max(0, cellImpulse - dt * 3.2);

        // Swim steering: keyboard takes priority, otherwise glide smoothly toward pointer
        let ax = 0;
        let ay = 0;
        const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

        if (kx !== 0 || ky !== 0) {
            const len = Math.hypot(kx, ky) || 1;
            ax = (kx / len) * eco.swimSpeed;
            ay = (ky / len) * eco.swimSpeed;
        } else if (pointer.active) {
            const dx = pointer.x - cell.x;
            const dy = pointer.y - cell.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 6) {
                const factor = Math.min(1, dist / 65);
                ax = (dx / dist) * eco.swimSpeed * factor;
                ay = (dy / dist) * eco.swimSpeed * factor;
            }
        }

        // Smooth fluid inertia
        const blend = Math.min(1, dt * 7.5);
        cell.vx += (ax - cell.vx) * blend;
        cell.vy += (ay - cell.vy) * blend;
        cell.x += cell.vx * dt;
        cell.y += cell.vy * dt;

        const pad = bodyR + 8;
        cell.x = Math.max(pad, Math.min(width - pad, cell.x));
        cell.y = Math.max(pad, Math.min(height - pad, cell.y));

        const speedNow = Math.hypot(cell.vx, cell.vy);
        if (speedNow > 12) {
            cell.angle = Math.atan2(cell.vy, cell.vx);
        }

        // Ambient plankton
        for (const sp of plankton) {
            sp.y -= sp.speed * dt;
            sp.x += Math.sin(elapsed * 0.7 + sp.r) * 4 * dt;
            if (sp.y < -10) {
                sp.y = height + 10;
                sp.x = (sp.x + 173) % width;
            }
        }

        // Evolution-scaled bubble spawning
        if (state.race.species === 'protoplasm') {
            spawnTimer += dt;
            if (spawnTimer >= eco.spawnIntervalSec) {
                spawnTimer -= eco.spawnIntervalSec;
                spawnBubble(state);
            }
        }

        // Update bubbles, expire by lifespan, and check eating collisions
        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.age += dt;
            b.life -= dt;
            if (b.bounceCooldown > 0) b.bounceCooldown -= dt;

            if (b.life <= 0) {
                bubbles.splice(i, 1);
                continue;
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;
            if (b.x < 20 || b.x > width - 20) b.vx *= -1;
            if (b.y < 20 || b.y > height - 20) b.vy *= -1;
            b.x = Math.max(20, Math.min(width - 20, b.x));
            b.y = Math.max(20, Math.min(height - 20, b.y));

            // Collision with movable cell -> eat!
            if (state.race.species === 'protoplasm') {
                const dx = b.x - cell.x;
                const dy = b.y - cell.y;
                const eatDist = bodyR + b.r + 3;
                if (dx * dx + dy * dy <= eatDist * eatDist) {
                    const eaten = consumeBubble(i, b);
                    if (!eaten) {
                        // Gentle nudge away when cap is full or RNA < 2
                        const d = Math.hypot(dx, dy) || 1;
                        b.vx = (dx / d) * 32;
                        b.vy = (dy / d) * 32;
                    }
                }
            }
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += dt * 76;
            rp.alpha -= dt * 1.9;
            if (rp.alpha <= 0) ripples.splice(i, 1);
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.tx = cell.x;
            sp.ty = cell.y;
            sp.t += dt * sp.speed;
            if (sp.t >= 1) sparks.splice(i, 1);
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
        const cx = cell.x;
        const cy = cell.y;
        const bodyR = getCellRadius(state);

        // Primordial ocean backdrop
        const bg = ctx.createRadialGradient(width / 2, height / 2, 16, width / 2, height / 2, Math.max(width, height) * 0.78);
        bg.addColorStop(0, palette.bgInner);
        bg.addColorStop(0.6, '#13181a');
        bg.addColorStop(1, '#0b0e0f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Soft caustic light rays
        ctx.save();
        for (let i = 0; i < 3; i++) {
            const rayX = width * (0.2 + i * 0.3) + Math.sin(elapsed * 0.35 + i) * 30;
            const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 70, height);
            rayGrad.addColorStop(0, 'rgba(142, 192, 124, 0.045)');
            rayGrad.addColorStop(1, 'rgba(142, 192, 124, 0)');
            ctx.fillStyle = rayGrad;
            ctx.beginPath();
            ctx.moveTo(rayX - 35, 0);
            ctx.lineTo(rayX + 35, 0);
            ctx.lineTo(rayX + 110, height);
            ctx.lineTo(rayX + 10, height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // Ambient plankton
        for (const sp of plankton) {
            ctx.beginPath();
            ctx.arc(sp.x % width, sp.y % height, sp.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(235, 219, 178, ${sp.alpha})`;
            ctx.fill();
        }

        // Draw RNA & DNA bubbles (clean visual without labels or lifespan rings)
        for (const b of bubbles) {
            drawBubble(ctx, b, elapsed);
        }

        // Organism anatomy
        const memCount = state.evolution.membrane?.count || 0;
        const orgCount = state.evolution.organelles?.count || 0;
        const nucCount = state.evolution.nucleus?.count || 0;
        const eukCount = state.evolution.eukaryotic_cell?.count || 0;
        const mitoCount = state.evolution.mitochondria?.count || 0;
        const isMulticellular = (state.tech.evo || 0) >= 4;

        // Animated swimming flagellum tail behind the cell
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(cell.angle + Math.PI);
        ctx.beginPath();
        const tailLen = bodyR * 1.15;
        const speedBoost = Math.min(2.2, 1 + Math.hypot(cell.vx, cell.vy) / 140);
        for (let t = 0; t <= 12; t++) {
            const frac = t / 12;
            const tx = bodyR * 0.78 + frac * tailLen;
            const ty = Math.sin(elapsed * 8 * speedBoost - frac * 5.2) * (3.5 + frac * 4);
            if (t === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = palette.bilayer;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();

        // Multicellular satellite cells
        if (isMulticellular) {
            const satCount = Math.min(5, 2 + (state.tech.evo - 3));
            for (let i = 0; i < satCount; i++) {
                const ang = elapsed * 0.45 + (i * Math.PI * 2) / satCount;
                const sx = cx + Math.cos(ang) * (bodyR * 1.38);
                const sy = cy + Math.sin(ang) * (bodyR * 1.2);
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(sx, sy);
                ctx.strokeStyle = palette.bilayer;
                ctx.lineWidth = 2;
                ctx.stroke();

                drawOrganicBlob(ctx, sx, sy, bodyR * 0.34, elapsed, 1.2, cellImpulse * 0.4, i);
                ctx.fillStyle = palette.glow;
                ctx.fill();
                ctx.lineWidth = 1.2;
                ctx.strokeStyle = palette.membrane;
                ctx.stroke();
            }
        }

        // Soft bioluminescent halo around cell
        const cellHalo = ctx.createRadialGradient(cx, cy, bodyR * 0.2, cx, cy, bodyR * 1.9);
        cellHalo.addColorStop(0, palette.glow);
        cellHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cellHalo;
        ctx.beginPath();
        ctx.arc(cx, cy, bodyR * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Outer lipid bilayer ring
        if (memCount > 0) {
            drawOrganicBlob(ctx, cx, cy, bodyR + 3.5, elapsed, 1.8, cellImpulse, 0.4);
            ctx.strokeStyle = palette.bilayer;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Compact breathing cell body
        drawOrganicBlob(ctx, cx, cy, bodyR, elapsed, 2.0, cellImpulse);
        ctx.fillStyle = palette.glow;
        ctx.fill();
        ctx.lineWidth = Math.min(4.5, 1.8 + memCount * 0.3);
        ctx.strokeStyle = palette.membrane;
        ctx.stroke();

        // Eukaryotic nuclear envelope
        if (eukCount > 0) {
            drawOrganicBlob(ctx, cx, cy, bodyR * 0.65, elapsed * 0.8, 1.0, cellImpulse * 0.25, 1.5);
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = 'rgba(211, 134, 155, 0.75)';
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Orbiting Organelles
        const drawOrg = Math.min(10, orgCount);
        for (let i = 0; i < drawOrg; i++) {
            const ang = elapsed * 1.1 + (i * Math.PI * 2) / drawOrg;
            const ox = cx + Math.cos(ang) * (bodyR * 0.52);
            const oy = cy + Math.sin(ang) * (bodyR * 0.52);
            ctx.beginPath();
            ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = '#8ec07c';
            ctx.fill();
        }

        // Mitochondria capsules
        const drawMito = Math.min(6, mitoCount);
        for (let i = 0; i < drawMito; i++) {
            const ang = -elapsed * 0.8 + (i * Math.PI * 2) / drawMito;
            const mx = cx + Math.cos(ang) * (bodyR * 0.78);
            const my = cy + Math.sin(ang) * (bodyR * 0.78);
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#fe8019';
            ctx.fill();
            ctx.restore();
        }

        // Nucleus core
        const coreR = Math.max(5.5, bodyR * (0.26 + Math.min(0.14, nucCount * 0.025)));
        const coreGrad = ctx.createRadialGradient(
            cx - coreR * 0.25,
            cy - coreR * 0.25,
            0.8,
            cx,
            cy,
            coreR
        );
        coreGrad.addColorStop(0, '#fbf1c7');
        coreGrad.addColorStop(0.5, nucCount > 0 ? '#d3869b' : palette.core);
        coreGrad.addColorStop(1, nucCount > 0 ? '#8f3f71' : '#427b58');
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fillStyle = coreGrad;
        ctx.fill();

        // Ripples
        for (const rp of ripples) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, rp.alpha);
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.strokeStyle = rp.color;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
        }

        // Absorption sparks
        for (const sp of sparks) {
            const ease = sp.t * sp.t;
            const sx = sp.x + (sp.tx - sp.x) * ease;
            const sy = sp.y + (sp.ty - sp.y) * ease;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - sp.t);
            ctx.beginPath();
            ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = sp.color;
            ctx.fill();
            ctx.restore();
        }

        // Floating feedback labels
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color;
            ctx.font = '700 11px JetBrains Mono, monospace';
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

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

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
            canvas.removeEventListener('pointermove', handlePointerMove);
            canvas.removeEventListener('pointerleave', handlePointerLeave);
            canvas.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        },
    };
}
