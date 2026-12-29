(() => {
    'use strict';

    const track = document.querySelector('.vac-track');
    if (track) {
        const controls = document.querySelector('.vac-controls');
        const dots = Array.from(controls.querySelectorAll('[data-slide]'));
        const index = () => Math.round(track.scrollLeft / track.clientWidth);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const move = next => track.scrollTo({
            left: track.clientWidth * ((next + dots.length) % dots.length),
            behavior: reducedMotion.matches ? 'instant' : 'smooth'
        });
        controls.hidden = false;
        controls.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button) return;
            move(button.dataset.step ? index() + Number(button.dataset.step) : Number(button.dataset.slide));
        });
        track.addEventListener('keydown', event => {
            if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            move(index() + (event.key === 'ArrowRight' ? 1 : -1));
        });
        track.addEventListener('scroll', () => {
            dots.forEach((dot, n) => dot.setAttribute('aria-pressed', String(n === index())));
        }, {passive: true});
    }

    document.querySelectorAll('.vac-slot').forEach(slot => {
        const field = slot.querySelector('select');
        const toggle = () => slot.querySelectorAll('input[type=time]').forEach(input => {
            input.disabled = !field.value;
        });
        toggle();
        field.addEventListener('change', toggle);
    });

    const copy = document.querySelector('[data-copy]');
    if (copy && navigator.clipboard) {
        copy.hidden = false;
        copy.addEventListener('click', async () => {
            const status = copy.querySelector('span');
            try {
                await navigator.clipboard.writeText(copy.dataset.copy);
                status.textContent = 'Tautan tersalin';
            } catch {
                status.textContent = 'Salin dari bilah alamat peramban';
            }
        });
    }

    const search = document.querySelector('[data-faq-search]');
    if (search) {
        const topics = document.querySelector('.vac-topics');
        const buttons = topics.querySelectorAll('[data-topic]');
        const questions = document.querySelectorAll('.vac-question');
        search.hidden = topics.hidden = false;
        let topic = 'Semua';
        function filter() {
            let result = 0;
            buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
            questions.forEach(item => {
                const matches = item.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
                item.hidden = !matches || (topic !== 'Semua' && item.dataset.section !== topic);
                if (!item.hidden) result++;
            });
            document.querySelector('[data-empty]').hidden = result !== 0;
        }
        buttons.forEach(button => button.addEventListener('click', () => {
            topic = button.dataset.topic;
            filter();
        }));
        search.addEventListener('input', filter);
        if (location.hash === '#dokumen') {
            topic = 'Dokumen';
            filter();
            document.querySelector('.vac-question[data-section="Dokumen"]').open = true;
        }
    }
})();
