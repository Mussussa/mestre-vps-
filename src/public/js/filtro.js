document.addEventListener('DOMContentLoaded', () => {
    const buttons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.aula-card');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const category = btn.getAttribute('data-filter');

            // Estilo dos botões
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Filtro dos cards
            cards.forEach(card => {
                const materia = card.getAttribute('data-category');
                if (category === 'todos' || materia === category) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
});