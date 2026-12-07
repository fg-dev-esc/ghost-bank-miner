const stage = document.getElementById('specimenStage');
const layers = [
    ['El original.', 'Archivo de entrada en PDF.'],
    ['La referencia.', 'El patrón op [N] ref del documento.'],
    ['El lote.', 'Los archivos renombrados en un ZIP.']
];
const controls = document.querySelectorAll('.specimen-controls button');
controls.forEach((button, index) => {
    button.addEventListener('click', () => {
        stage.dataset.layer = index;
        stage.querySelector('small').textContent = `CAPA 0${index + 1} / 03`;
        stage.querySelector('b').textContent = layers[index][0];
        stage.querySelector('span').textContent = layers[index][1];
        controls.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    });
});
