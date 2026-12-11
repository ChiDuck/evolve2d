// Pure JS 2D Planetary Diorama renderer (ADR-0001).
// Projects canonical Planetary simulation state onto <canvas>, lets the player steer
// the Species Pioneer (pointer/touch target or WASD/Arrows) to harvest seasonal
// resource clusters (+3–7 each, zero remote click-to-collect), and renders Visual
// Economy Telemetry + live Random-Event actors. Zero Preact imports.

import { SPECIES_DEF } from '../../data/species.js';
import { computeSettlementTier } from '../../systems/planetaryBuildings.js';
import { getWeatherNameKey } from '../../systems/seasons.js';
import { getResourceDisplayNameKey, hasTrait } from '../../systems/traits.js';

export const CLUSTER_REWARD_MIN = 3;
export const CLUSTER_REWARD_MAX = 7;

const MANUAL_CLUSTER_IDS = ['Food', 'Lumber', 'Stone'];
const TELEMETRY_RESOURCE_IDS = ['Food', 'Lumber', 'Stone', 'Furs', 'Copper', 'Iron', 'Cement', 'Coal'];

const SEASON_PALETTES = [
    // 0: Spring
    {
        skyTop: '#1b3142',
        skyBottom: '#4e7988',
        hillFar: '#2c4c48',
        hillNear: '#395e4c',
        groundTop: '#4f7a49',
        groundBottom: '#2d4732',
        foliage: '#8ec07c',
        blossom: '#f4a2b8',
    },
    // 1: Summer
    {
        skyTop: '#16354d',
        skyBottom: '#5a8f9e',
        hillFar: '#2e513e',
        hillNear: '#3b6841',
        groundTop: '#5e8842',
        groundBottom: '#354e27',
        foliage: '#98c355',
        blossom: '#fabd2f',
    },
    // 2: Autumn
    {
        skyTop: '#262436',
        skyBottom: '#7c5548',
        hillFar: '#4c3934',
        hillNear: '#624333',
        groundTop: '#7a5a38',
        groundBottom: '#423023',
        foliage: '#d79921',
        blossom: '#fe8019',
    },
    // 3: Winter
    {
        skyTop: '#171e2b',
        skyBottom: '#44556b',
        hillFar: '#394656',
        hillNear: '#4d5d70',
        groundTop: '#8aa0b2',
        groundBottom: '#4f6273',
        foliage: '#83a598',
        blossom: '#ebdbb2',
    },
];

const GENUS_STYLES = {
    humanoid: { body: '#e5c07b', accent: '#61afef', shape: 'biped' },
    carnivore: { body: '#d65d0e', accent: '#fabd2f', shape: 'quadruped' },
    herbivore: { body: '#b57614', accent: '#b8bb26', shape: 'horned' },
    small: { body: '#8ec07c', accent: '#fe8019', shape: 'small' },
    giant: { body: '#a89984', accent: '#cc241d', shape: 'giant' },
    reptilian: { body: '#689d6a', accent: '#b8bb26', shape: 'reptile' },
    avian: { body: '#83a598', accent: '#fabd2f', shape: 'avian' },
    insectoid: { body: '#d3869b', accent: '#fe8019', shape: 'insect' },
    plant: { body: '#98971a', accent: '#b8bb26', shape: 'plant' },
    fungi: { body: '#b16286', accent: '#ebdbb2', shape: 'fungi' },
};

/**
 * Rolls a canonical manual gather reward in [3, 7].
 */
export function rollClusterReward(rng = Math.random) {
    return (
        CLUSTER_REWARD_MIN +
        Math.floor(rng() * (CLUSTER_REWARD_MAX - CLUSTER_REWARD_MIN + 1))
    );
}

/**
 * Returns active manual-harvestable resource descriptors for the player's Species.
 * Strictly filters out disabled species resources (`Ent` -> zero `Lumber`,
 * `Plant` / `Food.display === false` / `fasting` -> zero `Food`, and never `Furs`/`Copper`/`Iron`).
 */
export function getSpeciesHarvestTypes(state) {
    const species = state?.race?.species;
    if (!species || species === 'protoplasm') return [];

    const types = [];
    for (const resId of MANUAL_CLUSTER_IDS) {
        const resState = state?.resource?.[resId];
        if (!resState || !resState.display) continue;

        if (resId === 'Food' && hasTrait(state, 'fasting')) continue;
        if (resId === 'Lumber' && hasTrait(state, 'kindling_kindred')) continue;

        if (resId === 'Food') {
            types.push({
                resId: 'Food',
                styleId: 'food',
                labelKey: getResourceDisplayNameKey(state, 'Food'),
                color: '#98c355',
                accent: '#fabd2f',
            });
        } else if (resId === 'Lumber') {
            types.push({
                resId: 'Lumber',
                styleId: 'lumber',
                labelKey: getResourceDisplayNameKey(state, 'Lumber'),
                color: '#b57614',
                accent: '#d79921',
            });
        } else if (resId === 'Stone') {
            const isSappy = hasTrait(state, 'sappy');
            const isFlier = hasTrait(state, 'flier');
            types.push({
                resId: 'Stone',
                styleId: isSappy ? 'amber' : isFlier ? 'clay' : 'stone',
                labelKey: getResourceDisplayNameKey(state, 'Stone'),
                color: isSappy ? '#fabd2f' : isFlier ? '#d65d0e' : '#a89984',
                accent: isSappy ? '#fe8019' : isFlier ? '#ebdbb2' : '#d5c4a1',
            });
        }
    }
    return types;
}

/**
 * Scales cluster spawn rate, max clusters, Pioneer speed, and seasonal weights
 * by Settlement Tier, season, weather, and Morale.
 */
export function computePlanetaryClusterEcology(state) {
    const tier = computeSettlementTier(state);
    const tierT = (tier.tierIndex - 1) / 4; // 0.0 (Camp) -> 1.0 (City)

    const calendar = state?.city?.calendar || {};
    const season = calendar.season ?? 0;
    const weather = calendar.weather ?? 2;
    const morale = state?.city?.morale?.current ?? 100;
    const moraleFactor = Math.max(0.75, Math.min(1.4, morale / 100));

    const precipPenalty = weather === 0 ? 1.15 : 1.0;
    const spawnIntervalSec = Number(
        ((1.75 - tierT * 0.85) * precipPenalty).toFixed(2)
    );
    const lifespanSec = Number((13.0 - tierT * 3.5).toFixed(2));
    const maxClusters = Math.round(6 + tierT * 8); // 6 -> 14
    const pioneerSpeed = Math.round(
        (175 + tierT * 75) * moraleFactor * (weather === 0 ? 0.9 : 1.0)
    );

    const seasonalWeights = { Food: 1.0, Lumber: 1.0, Stone: 1.0 };
    if (season === 0) {
        seasonalWeights.Food = 1.4;
        seasonalWeights.Lumber = 1.1;
    } else if (season === 1) {
        seasonalWeights.Food = 1.3;
        seasonalWeights.Stone = 1.1;
    } else if (season === 2) {
        seasonalWeights.Lumber = 1.4;
        seasonalWeights.Food = 0.95;
    } else if (season === 3) {
        seasonalWeights.Food = 0.6;
        seasonalWeights.Lumber = 1.2;
        seasonalWeights.Stone = 1.4;
    }

    if (weather === 2) {
        seasonalWeights.Food = Number((seasonalWeights.Food * 1.15).toFixed(2));
    }

    return {
        tierIndex: tier.tierIndex,
        tierId: tier.id,
        spawnIntervalSec,
        lifespanSec,
        maxClusters,
        pioneerSpeed,
        seasonalWeights,
    };
}

/**
 * Derives Visual Economy Telemetry flags from canonical state:
 * - `overflowingResources`: capped resources at `MAX`
 * - `isFamine`: Food depleted with negative net diff
 * - `isFestive`: Morale >= 120%
 */
export function computeVisualEconomyTelemetry(state) {
    const resource = state?.resource || {};
    const overflowingResources = [];

    for (const resId of TELEMETRY_RESOURCE_IDS) {
        const entry = resource[resId];
        if (!entry || !entry.display) continue;
        if (entry.max > 0 && entry.amount >= entry.max) {
            overflowingResources.push(resId);
        }
    }

    const food = resource.Food;
    const isFamine = Boolean(
        food && food.display && (food.amount ?? 0) <= 0 && (food.diff ?? 0) < 0
    );
    const morale = state?.city?.morale?.current ?? 100;
    const isFestive = morale >= 120;

    return {
        overflowingResources,
        isFamine,
        isFestive,
    };
}

function resolvePioneerGenus(state) {
    const speciesId = state?.race?.species;
    const sp = SPECIES_DEF[speciesId];
    if (sp?.type && GENUS_STYLES[sp.type]) return sp.type;
    const genus = state?.race?.genus;
    if (genus && GENUS_STYLES[genus]) return genus;
    return 'humanoid';
}

function pickWeightedHarvestType(types, weights, rng = Math.random) {
    if (!types.length) return null;
    let total = 0;
    const weighted = types.map((t) => {
        const w = Math.max(0.1, weights[t.resId] ?? 1);
        total += w;
        return { type: t, acc: total };
    });
    const roll = rng() * total;
    for (const item of weighted) {
        if (roll <= item.acc) return item.type;
    }
    return types[0];
}

/**
 * Creates the interactive 2D Planetary Diorama engine on `<canvas>`.
 */
export function createPlanetaryDiorama(
    canvas,
    { getState, onGatherResource, onInspectEvent }
) {
    const ctx = canvas.getContext('2d');
    let width = 640;
    let height = 360;
    let dpr = 1;
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let spawnTimer = 0;
    let nextClusterId = 1;
    let eventInspectCooldown = 0;

    const pioneer = {
        x: 240,
        y: 250,
        vx: 0,
        vy: 0,
        r: 13,
        facing: 1,
        walkPhase: 0,
        initialized: false,
    };

    const keys = { up: false, down: false, left: false, right: false };
    let pointerTarget = null;

    const clusters = [];
    const weatherParticles = [];
    const floatingLabels = [];
    const ripples = [];

    function getGroundBounds() {
        const horizonY = Math.round(height * 0.56);
        const minY = horizonY + 14;
        const maxY = Math.max(minY + 20, height - 18);
        return { horizonY, minY, maxY };
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        width = Math.max(260, Math.floor(rect.width || 640));
        height = Math.max(110, Math.floor(rect.height || 360));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const { minY, maxY } = getGroundBounds();
        if (!pioneer.initialized) {
            pioneer.x = width * 0.36;
            pioneer.y = (minY + maxY) * 0.55;
            pioneer.initialized = true;
        } else {
            pioneer.x = Math.max(24, Math.min(width - 24, pioneer.x));
            pioneer.y = Math.max(minY, Math.min(maxY, pioneer.y));
        }
    }

    function getEventActorPosition(cue) {
        const { horizonY, maxY } = getGroundBounds();
        const groundMidY = (horizonY + maxY) * 0.52;
        if (cue?.visualType === 'meteor') {
            return { x: width * 0.76, y: horizonY - 26, r: 22 };
        }
        return { x: width * 0.74, y: groundMidY, r: 22 };
    }

    function toCanvasCoords(e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    }

    function handlePointerDown(e) {
        const pos = toCanvasCoords(e);
        const state = getState();
        const cue = state?.events?.activeCue;

        // Live Random-Event Actor click/tap inspection
        if (cue && onInspectEvent) {
            const actorPos = getEventActorPosition(cue);
            const dx = pos.x - actorPos.x;
            const dy = pos.y - actorPos.y;
            if (dx * dx + dy * dy <= (actorPos.r + 12) * (actorPos.r + 12)) {
                onInspectEvent(cue);
                ripples.push({
                    x: actorPos.x,
                    y: actorPos.y,
                    r: 8,
                    maxR: 34,
                    alpha: 0.9,
                    color: '#fabd2f',
                });
                return;
            }
        }

        // Pointer/touch sets Pioneer steering target (NO remote click-to-collect)
        const { minY, maxY } = getGroundBounds();
        pointerTarget = {
            x: Math.max(20, Math.min(width - 20, pos.x)),
            y: Math.max(minY, Math.min(maxY, pos.y)),
        };
        ripples.push({
            x: pointerTarget.x,
            y: pointerTarget.y,
            r: 4,
            maxR: 20,
            alpha: 0.65,
            color: '#ebdbb2',
        });
    }

    function handlePointerMove(e) {
        if (e.buttons === 1) {
            const pos = toCanvasCoords(e);
            const { minY, maxY } = getGroundBounds();
            pointerTarget = {
                x: Math.max(20, Math.min(width - 20, pos.x)),
                y: Math.max(minY, Math.min(maxY, pos.y)),
            };
        }
    }

    function setKey(code, down) {
        if (code === 'KeyW' || code === 'ArrowUp') keys.up = down;
        else if (code === 'KeyS' || code === 'ArrowDown') keys.down = down;
        else if (code === 'KeyA' || code === 'ArrowLeft') keys.left = down;
        else if (code === 'KeyD' || code === 'ArrowRight') keys.right = down;
    }

    function onKeyDown(e) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        setKey(e.code, true);
        if (keys.up || keys.down || keys.left || keys.right) {
            pointerTarget = null;
        }
    }

    function onKeyUp(e) {
        setKey(e.code, false);
    }

    function spawnCluster(state, eco) {
        if (clusters.length >= eco.maxClusters) return;
        const types = getSpeciesHarvestTypes(state);
        if (!types.length) return;

        const chosen = pickWeightedHarvestType(types, eco.seasonalWeights);
        if (!chosen) return;

        const { minY, maxY } = getGroundBounds();
        const padX = 34;
        const x = padX + Math.random() * Math.max(40, width - padX * 2);
        const y = minY + Math.random() * Math.max(16, maxY - minY - 6);

        clusters.push({
            id: nextClusterId++,
            resId: chosen.resId,
            styleId: chosen.styleId,
            color: chosen.color,
            accent: chosen.accent,
            x,
            y,
            r: 11,
            age: 0,
            lifespan: eco.lifespanSec,
            phase: Math.random() * Math.PI * 2,
        });
    }

    function updateWeatherParticles(dt, weatherKey) {
        const isRain = weatherKey === 'rain' || weatherKey === 'thunderstorm';
        const isSnow = weatherKey === 'snow' || weatherKey === 'snowstorm';
        const isWindy =
            weatherKey === 'thunderstorm' ||
            weatherKey === 'snowstorm' ||
            weatherKey === 'cloudy_windy' ||
            weatherKey === 'sunny_windy';

        const desiredCount = isRain ? 48 : isSnow ? 36 : isWindy ? 16 : 0;
        while (weatherParticles.length < desiredCount) {
            weatherParticles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                speed: isRain ? 260 + Math.random() * 110 : isSnow ? 35 + Math.random() * 35 : 140 + Math.random() * 80,
                size: isSnow ? 1.5 + Math.random() * 2.2 : 1.2,
                kind: isRain ? 'rain' : isSnow ? 'snow' : 'wind',
            });
        }
        if (weatherParticles.length > desiredCount) {
            weatherParticles.length = desiredCount;
        }

        for (const wp of weatherParticles) {
            if (wp.kind === 'rain') {
                wp.x -= (isWindy ? 65 : 22) * dt;
                wp.y += wp.speed * dt;
            } else if (wp.kind === 'snow') {
                wp.x += (Math.sin(elapsed * 2 + wp.y * 0.04) * 24 - (isWindy ? 55 : 0)) * dt;
                wp.y += wp.speed * dt;
            } else {
                wp.x += wp.speed * dt;
                wp.y += Math.sin(elapsed * 3 + wp.x * 0.02) * 14 * dt;
            }

            if (wp.y > height) {
                wp.y = -8;
                wp.x = Math.random() * width;
            }
            if (wp.x < -20) wp.x = width + 10;
            if (wp.x > width + 20) wp.x = -10;
        }
    }

    function update(dt) {
        elapsed += dt;
        if (eventInspectCooldown > 0) {
            eventInspectCooldown = Math.max(0, eventInspectCooldown - dt);
        }

        const state = getState();
        const eco = computePlanetaryClusterEcology(state);
        const weatherKey = getWeatherNameKey(state?.city?.calendar);

        updateWeatherParticles(dt, weatherKey);

        // Spawn seasonal clusters
        spawnTimer += dt;
        if (spawnTimer >= eco.spawnIntervalSec) {
            spawnTimer = 0;
            spawnCluster(state, eco);
        }

        // Remove clusters whose resource became disallowed for species
        const allowedSet = new Set(getSpeciesHarvestTypes(state).map((t) => t.resId));

        // Pioneer movement (WASD/Arrows or pointerTarget)
        let dirX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        let dirY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

        if (dirX !== 0 || dirY !== 0) {
            const len = Math.hypot(dirX, dirY);
            pioneer.vx = (dirX / len) * eco.pioneerSpeed;
            pioneer.vy = (dirY / len) * eco.pioneerSpeed;
        } else if (pointerTarget) {
            const dx = pointerTarget.x - pioneer.x;
            const dy = pointerTarget.y - pioneer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 6) {
                pointerTarget = null;
                pioneer.vx *= 0.6;
                pioneer.vy *= 0.6;
            } else {
                pioneer.vx = (dx / dist) * eco.pioneerSpeed;
                pioneer.vy = (dy / dist) * eco.pioneerSpeed;
            }
        } else {
            pioneer.vx *= Math.pow(0.05, dt);
            pioneer.vy *= Math.pow(0.05, dt);
        }

        pioneer.x += pioneer.vx * dt;
        pioneer.y += pioneer.vy * dt;

        const speed = Math.hypot(pioneer.vx, pioneer.vy);
        if (speed > 12) {
            pioneer.walkPhase += dt * (speed * 0.09);
            if (Math.abs(pioneer.vx) > 6) {
                pioneer.facing = pioneer.vx >= 0 ? 1 : -1;
            }
        }

        const { minY, maxY } = getGroundBounds();
        pioneer.x = Math.max(20, Math.min(width - 20, pioneer.x));
        pioneer.y = Math.max(minY, Math.min(maxY, pioneer.y));

        // Harvest clusters ONLY on Pioneer collision
        for (let i = clusters.length - 1; i >= 0; i--) {
            const cl = clusters[i];
            cl.age += dt;
            if (cl.age >= cl.lifespan || !allowedSet.has(cl.resId)) {
                clusters.splice(i, 1);
                continue;
            }

            const dx = cl.x - pioneer.x;
            const dy = cl.y - pioneer.y;
            const hitDist = pioneer.r + cl.r + 6;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
                const reward = rollClusterReward();
                const gained = onGatherResource ? onGatherResource(cl.resId, reward) : reward;
                const shown = gained > 0 ? gained : reward;
                floatingLabels.push({
                    x: cl.x,
                    y: cl.y - 8,
                    vy: -28,
                    alpha: 1,
                    label: `+${shown} ${cl.resId}`,
                    color: cl.color,
                });
                ripples.push({
                    x: cl.x,
                    y: cl.y,
                    r: 5,
                    maxR: 26,
                    alpha: 0.85,
                    color: cl.accent,
                });
                clusters.splice(i, 1);
            }
        }

        // Steering onto active Random-Event actor also inspects it
        const cue = state?.events?.activeCue;
        if (cue && onInspectEvent && eventInspectCooldown <= 0) {
            const actorPos = getEventActorPosition(cue);
            const dx = actorPos.x - pioneer.x;
            const dy = actorPos.y - pioneer.y;
            const hitDist = pioneer.r + actorPos.r + 4;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
                eventInspectCooldown = 2.0;
                onInspectEvent(cue);
            }
        }

        for (let i = floatingLabels.length - 1; i >= 0; i--) {
            const fl = floatingLabels[i];
            fl.y += fl.vy * dt;
            fl.alpha -= dt * 0.9;
            if (fl.alpha <= 0) floatingLabels.splice(i, 1);
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 8);
            rp.alpha -= dt * 1.9;
            if (rp.alpha <= 0) ripples.splice(i, 1);
        }
    }

    function drawSkyAndMoon(state, palette, weatherKey) {
        const { horizonY } = getGroundBounds();
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, palette.skyTop);
        skyGrad.addColorStop(1, palette.skyBottom);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY + 4);

        // Overcast tint
        if (weatherKey === 'rain' || weatherKey === 'thunderstorm' || weatherKey === 'snow' || weatherKey === 'snowstorm') {
            ctx.fillStyle = 'rgba(20, 26, 34, 0.34)';
            ctx.fillRect(0, 0, width, horizonY + 4);
        }

        // Moon phase (0..27)
        const moon = state?.city?.calendar?.moon ?? 0;
        const mx = width * 0.85;
        const my = Math.max(24, horizonY * 0.28);
        const mr = 12;
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(235, 219, 178, 0.85)';
        ctx.fill();
        if (moon !== 14) {
            const offset = ((moon / 28) - 0.5) * mr * 2.1;
            ctx.beginPath();
            ctx.arc(mx + offset, my - 1, mr * 0.92, 0, Math.PI * 2);
            ctx.fillStyle = palette.skyTop;
            ctx.fill();
        }
        ctx.restore();

        // Sun glow on sunny days
        if (weatherKey === 'sunny' || weatherKey === 'sunny_windy') {
            const sx = width * 0.16;
            const sy = Math.max(26, horizonY * 0.3);
            const sunGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
            sunGrad.addColorStop(0, 'rgba(250, 189, 47, 0.95)');
            sunGrad.addColorStop(1, 'rgba(250, 189, 47, 0)');
            ctx.fillStyle = sunGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, 34, 0, Math.PI * 2);
            ctx.fill();
        }

        // Parallax hills
        ctx.fillStyle = palette.hillFar;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let x = 0; x <= width; x += 24) {
            const y = horizonY - 18 - Math.sin(x * 0.012 + 0.6) * 14 - Math.cos(x * 0.025) * 6;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = palette.hillNear;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let x = 0; x <= width; x += 24) {
            const y = horizonY - 8 - Math.sin(x * 0.018 + 2.1) * 9;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();
    }

    function drawSettlementSkyline(state, eco, palette, telemetry) {
        const { horizonY } = getGroundBounds();
        const tier = eco.tierIndex; // 1..5
        const baseX = width * 0.08;
        const city = state?.city || {};

        // Tier 1: Camp (tents & campfire)
        ctx.fillStyle = '#a89984';
        ctx.beginPath();
        ctx.moveTo(baseX, horizonY);
        ctx.lineTo(baseX + 14, horizonY - 18);
        ctx.lineTo(baseX + 28, horizonY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fe8019';
        ctx.beginPath();
        ctx.arc(baseX + 38, horizonY - 3, 4 + Math.sin(elapsed * 8) * 1, 0, Math.PI * 2);
        ctx.fill();

        // Tier 2+: Hamlet (timber huts)
        if (tier >= 2) {
            ctx.fillStyle = '#7c5538';
            ctx.fillRect(baseX + 52, horizonY - 20, 26, 20);
            ctx.fillStyle = '#9d5c33';
            ctx.beginPath();
            ctx.moveTo(baseX + 49, horizonY - 20);
            ctx.lineTo(baseX + 65, horizonY - 32);
            ctx.lineTo(baseX + 81, horizonY - 20);
            ctx.closePath();
            ctx.fill();
        }

        // Tier 3+: Village (watchtower & cottages)
        if (tier >= 3) {
            ctx.fillStyle = '#665c54';
            ctx.fillRect(baseX + 88, horizonY - 34, 16, 34);
            ctx.fillStyle = '#b57614';
            ctx.fillRect(baseX + 86, horizonY - 38, 20, 5);
        }

        // Tier 4+: Town (stone hall + bell tower)
        if (tier >= 4) {
            ctx.fillStyle = '#7c6f64';
            ctx.fillRect(baseX + 114, horizonY - 46, 30, 46);
            ctx.fillStyle = '#fabd2f';
            ctx.fillRect(baseX + 125, horizonY - 38, 6, 8);
        }

        // Tier 5: City (tall towers & spire)
        if (tier >= 5) {
            ctx.fillStyle = '#504945';
            ctx.fillRect(baseX + 152, horizonY - 58, 24, 58);
            ctx.fillStyle = '#83a598';
            ctx.fillRect(baseX + 158, horizonY - 48, 4, 6);
            ctx.fillRect(baseX + 166, horizonY - 48, 4, 6);
            ctx.fillStyle = '#d79921';
            ctx.beginPath();
            ctx.moveTo(baseX + 152, horizonY - 58);
            ctx.lineTo(baseX + 164, horizonY - 72);
            ctx.lineTo(baseX + 176, horizonY - 58);
            ctx.closePath();
            ctx.fill();
        }

        // Built structures silhouettes
        let structX = width * 0.44;
        if ((city.farm?.count ?? 0) > 0 || (city.lodge?.count ?? 0) > 0) {
            ctx.fillStyle = telemetry.isFamine ? '#7c6f64' : palette.foliage;
            ctx.fillRect(structX, horizonY + 4, 42, 10);
            ctx.strokeStyle = telemetry.isFamine ? '#504945' : '#fabd2f';
            ctx.lineWidth = 1.2;
            for (let gx = structX + 4; gx < structX + 40; gx += 7) {
                ctx.beginPath();
                ctx.moveTo(gx, horizonY + 12);
                ctx.lineTo(gx + (telemetry.isFamine ? 3 : 0), horizonY + 4);
                ctx.stroke();
            }
            structX += 50;
        }
        if ((city.lumber_yard?.count ?? 0) > 0 || (city.sawmill?.count ?? 0) > 0) {
            ctx.fillStyle = '#8f5b28';
            ctx.fillRect(structX, horizonY - 12, 22, 12);
            ctx.fillStyle = '#d79921';
            ctx.beginPath();
            ctx.arc(structX + 26, horizonY - 5, 5, 0, Math.PI * 2);
            ctx.fill();
            structX += 38;
        }
        if ((city.rock_quarry?.count ?? 0) > 0 || (city.mine?.count ?? 0) > 0) {
            ctx.fillStyle = '#928374';
            ctx.beginPath();
            ctx.moveTo(structX, horizonY);
            ctx.lineTo(structX + 14, horizonY - 18);
            ctx.lineTo(structX + 28, horizonY);
            ctx.closePath();
            ctx.fill();
            structX += 36;
        }
        if ((city.foundry?.count ?? 0) > 0) {
            ctx.fillStyle = '#3c3836';
            ctx.fillRect(structX, horizonY - 24, 18, 24);
            ctx.fillRect(structX + 10, horizonY - 38, 6, 14);
            // Smoke puff
            ctx.fillStyle = 'rgba(213, 196, 161, 0.35)';
            ctx.beginPath();
            ctx.arc(structX + 13 + Math.sin(elapsed * 2) * 4, horizonY - 44 - (elapsed * 10) % 10, 4, 0, Math.PI * 2);
            ctx.fill();
            structX += 28;
        }
        if ((city.amphitheatre?.count ?? 0) > 0) {
            ctx.fillStyle = '#d5c4a1';
            ctx.fillRect(structX, horizonY - 14, 24, 14);
            structX += 30;
        }
        if ((city.wardenclyffe?.count ?? 0) > 0) {
            ctx.strokeStyle = '#83a598';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(structX + 6, horizonY);
            ctx.lineTo(structX + 6, horizonY - 34);
            ctx.stroke();
            ctx.fillStyle = '#8ec07c';
            ctx.beginPath();
            ctx.arc(structX + 6, horizonY - 36, 4 + Math.sin(elapsed * 10) * 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Visual Economy Telemetry: Overflowing MAX crates
        if (telemetry.overflowingResources.length > 0) {
            const crateX = baseX + 4;
            const crateY = horizonY + 4;
            ctx.fillStyle = '#d79921';
            ctx.fillRect(crateX, crateY, 12, 10);
            ctx.fillRect(crateX + 14, crateY + 2, 11, 8);
            ctx.fillStyle = '#fb4934';
            ctx.font = '700 8px JetBrains Mono, monospace';
            ctx.fillText('MAX', crateX + 13, crateY - 2);
        }

        // Visual Economy Telemetry: High Morale festive lanterns
        if (telemetry.isFestive) {
            ctx.strokeStyle = 'rgba(251, 241, 199, 0.45)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(baseX, horizonY - 26);
            ctx.quadraticCurveTo(baseX + 80, horizonY - 16, baseX + 160, horizonY - 28);
            ctx.stroke();
            const lanternColors = ['#fb4934', '#fabd2f', '#8ec07c', '#83a598'];
            for (let i = 0; i < 5; i++) {
                const lx = baseX + 20 + i * 32;
                const ly = horizonY - 21 + Math.sin(elapsed * 2 + i) * 1.5;
                ctx.fillStyle = lanternColors[i % lanternColors.length];
                ctx.beginPath();
                ctx.arc(lx, ly, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function drawClusters() {
        for (const cl of clusters) {
            const lifeRatio = 1 - cl.age / cl.lifespan;
            const alpha = lifeRatio < 0.2 ? lifeRatio / 0.2 : 1;
            const bob = Math.sin(elapsed * 3.2 + cl.phase) * 2;
            const cy = cl.y + bob;

            ctx.save();
            ctx.globalAlpha = Math.max(0.15, alpha);

            // Soft ground shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
            ctx.beginPath();
            ctx.ellipse(cl.x, cl.y + 8, cl.r * 0.85, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();

            if (cl.styleId === 'food') {
                ctx.fillStyle = cl.color;
                ctx.beginPath();
                ctx.arc(cl.x, cy, cl.r * 0.75, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = cl.accent;
                ctx.beginPath();
                ctx.arc(cl.x - 3, cy - 2, 3, 0, Math.PI * 2);
                ctx.arc(cl.x + 4, cy + 1, 2.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (cl.styleId === 'lumber') {
                ctx.fillStyle = cl.color;
                ctx.fillRect(cl.x - 9, cy - 4, 18, 5);
                ctx.fillRect(cl.x - 7, cy - 9, 14, 5);
                ctx.fillStyle = cl.accent;
                ctx.beginPath();
                ctx.arc(cl.x + 9, cy - 1.5, 2.5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Stone / Amber / Clay polygon
                ctx.fillStyle = cl.color;
                ctx.beginPath();
                ctx.moveTo(cl.x - 9, cy + 5);
                ctx.lineTo(cl.x - 5, cy - 8);
                ctx.lineTo(cl.x + 4, cy - 9);
                ctx.lineTo(cl.x + 9, cy + 4);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = cl.accent;
                ctx.beginPath();
                ctx.arc(cl.x + 1, cy - 3, 2.8, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    function drawEventActor(cue) {
        if (!cue) return;
        const pos = getEventActorPosition(cue);
        const pulse = 1 + Math.sin(elapsed * 5) * 0.12;

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.scale(pulse, pulse);

        // Beacon ring
        ctx.strokeStyle = 'rgba(250, 189, 47, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.stroke();

        // VisualType icon
        ctx.fillStyle =
            cue.visualType === 'fire'
                ? '#fb4934'
                : cue.visualType === 'meteor'
                    ? '#fe8019'
                    : cue.visualType === 'festival'
                        ? '#b8bb26'
                        : '#fabd2f';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1d2021';
        ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 0.5);
        ctx.restore();
    }

    function drawPioneer(state) {
        const genus = resolvePioneerGenus(state);
        const style = GENUS_STYLES[genus] || GENUS_STYLES.humanoid;
        const bob = Math.sin(pioneer.walkPhase) * 1.8;

        ctx.save();
        ctx.translate(pioneer.x, pioneer.y + bob);
        ctx.scale(pioneer.facing, 1);

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 11 - bob, 10, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Genus-specific silhouette
        const scale = style.shape === 'giant' ? 1.25 : style.shape === 'small' ? 0.82 : 1.0;
        ctx.scale(scale, scale);

        // Body
        ctx.fillStyle = style.body;
        if (style.shape === 'quadruped' || style.shape === 'reptile') {
            ctx.beginPath();
            ctx.ellipse(0, 2, 11, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(9, -3, 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (style.shape === 'fungi') {
            ctx.fillRect(-4, -2, 8, 11);
            ctx.fillStyle = style.accent;
            ctx.beginPath();
            ctx.arc(0, -3, 10, Math.PI, 0);
            ctx.fill();
        } else if (style.shape === 'plant') {
            ctx.fillRect(-3, -4, 6, 13);
            ctx.fillStyle = style.accent;
            ctx.beginPath();
            ctx.arc(0, -7, 8, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.roundRect(-6, -4, 12, 13, 4);
            ctx.fill();
            // Head
            ctx.beginPath();
            ctx.arc(0, -9, 5.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Accent crest / wing / horn / antenna
        ctx.fillStyle = style.accent;
        if (style.shape === 'avian') {
            ctx.beginPath();
            ctx.moveTo(-4, -1);
            ctx.lineTo(-12, -7);
            ctx.lineTo(-5, 4);
            ctx.closePath();
            ctx.fill();
        } else if (style.shape === 'horned') {
            ctx.beginPath();
            ctx.moveTo(2, -13);
            ctx.lineTo(6, -18);
            ctx.lineTo(4, -11);
            ctx.closePath();
            ctx.fill();
        } else if (style.shape === 'insect') {
            ctx.strokeStyle = style.accent;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(2, -13);
            ctx.lineTo(6, -18);
            ctx.stroke();
        } else {
            ctx.fillRect(-5, 0, 10, 3);
        }

        // Eye
        ctx.fillStyle = '#1d2021';
        ctx.beginPath();
        ctx.arc(2.5, -9, 1.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function render() {
        const state = getState();
        const season = state?.city?.calendar?.season ?? 0;
        const palette = SEASON_PALETTES[season] || SEASON_PALETTES[0];
        const weatherKey = getWeatherNameKey(state?.city?.calendar);
        const eco = computePlanetaryClusterEcology(state);
        const telemetry = computeVisualEconomyTelemetry(state);
        const { horizonY } = getGroundBounds();

        ctx.clearRect(0, 0, width, height);

        drawSkyAndMoon(state, palette, weatherKey);

        // Ground
        const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
        groundGrad.addColorStop(0, telemetry.isFamine ? '#6b5a3e' : palette.groundTop);
        groundGrad.addColorStop(1, telemetry.isFamine ? '#3b3022' : palette.groundBottom);
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, horizonY, width, height - horizonY);

        drawSettlementSkyline(state, eco, palette, telemetry);
        drawClusters();
        drawEventActor(state?.events?.activeCue);
        drawPioneer(state);

        // Weather particles
        for (const wp of weatherParticles) {
            if (wp.kind === 'rain') {
                ctx.strokeStyle = 'rgba(131, 165, 152, 0.55)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(wp.x, wp.y);
                ctx.lineTo(wp.x - 3, wp.y + 9);
                ctx.stroke();
            } else if (wp.kind === 'snow') {
                ctx.fillStyle = 'rgba(235, 219, 178, 0.8)';
                ctx.beginPath();
                ctx.arc(wp.x, wp.y, wp.size, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.strokeStyle = 'rgba(235, 219, 178, 0.25)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(wp.x, wp.y);
                ctx.lineTo(wp.x + 16, wp.y);
                ctx.stroke();
            }
        }

        // Ripples & floating labels
        for (const rp of ripples) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, rp.alpha);
            ctx.strokeStyle = rp.color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (const fl of floatingLabels) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, fl.alpha);
            ctx.fillStyle = fl.color;
            ctx.font = '700 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(fl.label, fl.x, fl.y);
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
    canvas.addEventListener('pointermove', handlePointerMove);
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
            canvas.removeEventListener('pointerdown', handlePointerDown);
            canvas.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        },
    };
}
