export const physics = {
    spatial: {
        fast: { stiffness: 800, damping: 33.9, mass: 1 },
        default: { stiffness: 380, damping: 31.2, mass: 1 },
        slow: { stiffness: 200, damping: 22.6, mass: 1 },
    },
    effects: {
        fast: { stiffness: 3800, damping: 123.3, mass: 1 },
        default: { stiffness: 1600, damping: 80.0, mass: 1 },
        slow: { stiffness: 800, damping: 56.6, mass: 1 },
    },
};

const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

export function prefersReducedMotion() {
    return Boolean(reducedMotionQuery.matches);
}

export function resolvePreset(preset, isSpatial) {
    if (prefersReducedMotion() && isSpatial) {
        const criticalDamping = 2 * Math.sqrt(preset.stiffness * preset.mass);
        return { stiffness: preset.stiffness, damping: criticalDamping, mass: preset.mass };
    }
    return preset;
}

export function createSpringValue(initialValue, preset, isSpatial, onUpdate) {
    let value = initialValue;
    let target = initialValue;
    let velocity = 0;
    let rafId = 0;
    let lastTime = 0;
    let activePreset = preset;
    let onComplete = null;

    function tick(now) {
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.032);
        const cfg = resolvePreset(activePreset, isSpatial);
        const displacement = value - target;
        const springForce = -cfg.stiffness * displacement;
        const dampingForce = -cfg.damping * velocity;
        const acceleration = (springForce + dampingForce) / cfg.mass;
        velocity += acceleration * dt;
        value += velocity * dt;
        onUpdate(value);

        if (Math.abs(displacement) < 0.002 && Math.abs(velocity) < 0.01) {
            value = target;
            velocity = 0;
            rafId = 0;
            onUpdate(value);
            if (onComplete) {
                const done = onComplete;
                onComplete = null;
                done();
            }
            return;
        }
        rafId = window.requestAnimationFrame(tick);
    }

    return {
        get() {
            return value;
        },
        setImmediate(nextValue) {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            value = nextValue;
            target = nextValue;
            velocity = 0;
            onComplete = null;
            onUpdate(value);
        },
        to(nextTarget, options = {}) {
            if (options.preset) {
                activePreset = options.preset;
            }
            if (typeof options.velocity === 'number') {
                velocity = options.velocity;
            }
            onComplete = options.onComplete || null;
            target = nextTarget;
            if (prefersReducedMotion() && Math.abs(value - target) < 1000 && !isSpatial) {
                this.setImmediate(target);
                if (options.onComplete) {
                    options.onComplete();
                }
                return;
            }
            if (!rafId) {
                lastTime = performance.now();
                rafId = window.requestAnimationFrame(tick);
            }
        },
    };
}
