// Repeat a complete edition so its first poster returns without a visible cut.
function mountRail(rail) {
    const edition = document.createElement('div');
    edition.className = 'poster-edition';
    for (const footer of rail.querySelectorAll('small')) {
        const strip = document.createElement('span');
        strip.className = 'poster-ticker';
        for (let copy = 0; copy < 2; copy++) {
            const label = document.createElement('span');
            label.textContent = `${footer.textContent} ◆ ${footer.textContent}`;
            strip.append(label);
        }
        footer.replaceChildren(strip);
    }
    edition.append(...rail.children);
    const track = document.createElement('div');
    track.className = 'poster-track';
    track.append(edition);
    rail.append(track);

    const visibility = new IntersectionObserver(entries => {
        for (const entry of entries) {
            entry.target.toggleAttribute('data-visible', entry.isIntersecting);
        }
    }, { root: rail });
    for (const poster of edition.children) visibility.observe(poster);

    function fitTrack() {
        const height = edition.getBoundingClientRect().height;
        if (!height || !rail.clientHeight) return;
        const count = Math.ceil(rail.clientHeight / height) + 1;
        while (track.childElementCount < count) {
            const copy = edition.cloneNode(true);
            track.append(copy);
            for (const poster of copy.children) visibility.observe(poster);
        }
        while (track.childElementCount > count) {
            for (const poster of track.lastElementChild.children) visibility.unobserve(poster);
            track.lastElementChild.remove();
        }
        track.style.setProperty('--edition-offset', `${-height}px`);
    }
    const observer = new ResizeObserver(fitTrack);
    observer.observe(edition);
    observer.observe(rail);
    fitTrack();
}

const wideScreen = matchMedia('(min-width: 1240px)');
const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
let glyphTimer;

// Change one digit at a time, leaving the two scrolling ticker copies in sync.
function shiftDigit() {
    const lines = document.querySelectorAll('.print-poster[data-visible] p');
    if (!lines.length) return;
    const line = lines[Math.floor(Math.random() * lines.length)].firstChild;
    const digits = [...line.data.matchAll(/\d/g)];
    if (!digits.length) return;
    const digit = digits[Math.floor(Math.random() * digits.length)];
    const radix = /^[01 ]+$/.test(line.data) ? 2 : 10;
    const next = (Number(digit[0]) + 1 + Math.floor(Math.random() * (radix - 1))) % radix;
    line.replaceData(digit.index, 1, String(next));
}

function updateGlyphMotion() {
    clearInterval(glyphTimer);
    if (wideScreen.matches && motionAllowed.matches && !document.hidden) {
        glyphTimer = setInterval(shiftDigit, 720);
    }
}
wideScreen.addEventListener('change', updateGlyphMotion);
motionAllowed.addEventListener('change', updateGlyphMotion);
document.addEventListener('visibilitychange', updateGlyphMotion);
updateGlyphMotion();

function mountVisibleRails() {
    if (!wideScreen.matches) return;
    wideScreen.removeEventListener('change', mountVisibleRails);
    document.querySelectorAll('.print-rail').forEach(mountRail);
}
wideScreen.addEventListener('change', mountVisibleRails);
mountVisibleRails();
