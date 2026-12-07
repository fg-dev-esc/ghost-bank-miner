const field = document.getElementById('waveField');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

async function mountField() {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.171.0/build/three.module.min.js');
    const renderer = new THREE.WebGLRenderer({ alpha: true, powerPreference: 'low-power' });
    field.appendChild(renderer.domElement);

    // A single point grid; the GPU displaces it without rewriting buffers.
    const geometry = new THREE.PlaneGeometry(2.3, 2, 100, 42);
    geometry.setIndex(null);
    const uniforms = {
        time: { value: 0 },
        drift: { value: 0 },
        pixelRatio: { value: 1 }
    };
    const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
            uniform float time, drift, pixelRatio;
            varying float intensity;
            void main() {
                float depth = position.y * .5 + .5;
                float wave = sin(position.x * 4. + depth * 3. + time + drift);
                float y = .56 - depth * depth * 1.8 + wave * (.035 + depth * .18);
                gl_Position = vec4(position.x * (1. + depth) + drift * .04, y, 0., 1.);
                gl_PointSize = pixelRatio * (.9 + depth);
                intensity = .07 + depth * .25;
            }`,
        fragmentShader: `
            varying float intensity;
            void main() { gl_FragColor = vec4(.957, .804, .863, intensity); }`
    });
    const scene = new THREE.Scene();
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    const camera = new THREE.Camera();
    let frame = 0;
    let last = 0;
    let target = 0;
    let interval;
    function resize() {
        const mobile = field.clientWidth < 768;
        const ratio = Math.min(devicePixelRatio, mobile ? 1 : 1.5);
        renderer.setPixelRatio(ratio);
        renderer.setSize(field.clientWidth, field.clientHeight, false);
        uniforms.pixelRatio.value = ratio;
        interval = 1000 / (mobile ? 24 : 30);
    }
    function draw(now) {
        frame = requestAnimationFrame(draw);
        const elapsed = now - last;
        if (elapsed < interval) return;
        last = now - elapsed % interval;
        uniforms.time.value += Math.min(elapsed, 100) * .00035;
        uniforms.drift.value += (target - uniforms.drift.value) * .05;
        renderer.render(scene, camera);
    }
    function sync() {
        cancelAnimationFrame(frame);
        renderer.domElement.style.display = motion.matches ? 'none' : '';
        if (!motion.matches && !document.hidden) {
            last = performance.now();
            frame = requestAnimationFrame(draw);
        }
    }
    window.addEventListener('pointermove', event => {
        target = event.clientX / innerWidth - .5;
    }, { passive: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    resize();
    sync();
}

function startWhenEnabled() {
    if (motion.matches) return;
    motion.removeEventListener('change', startWhenEnabled);
    // The CSS field remains available if WebGL or the module CDN is unavailable.
    mountField().catch(error => console.debug('Fondo estático activo:', error));
}
motion.addEventListener('change', startWhenEnabled);
startWhenEnabled();
