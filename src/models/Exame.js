const mongoose = require('mongoose');

const ExameSchema = new mongoose.Schema({
    titulo: { type: String, required: true }, // Ex: Matemática I - Admissão
    ano: { type: Number, required: true },
    disciplina: { type: String, required: true }, // Português, Matemática, Geografia...
    categoria: { 
        type: String, 
        enum: ['Nacional', 'Admissão'], 
        required: true 
    },
    nivel: { 
        type: String, 
        enum: ['10ª Classe', '12ª Classe', 'Universidade'], 
        required: true 
    },
    instituicao: { type: String, default: 'MINEDH' }, // UEM, UP, UniLurio, etc.
    pdfUrl: { type: String, required: true },
    dataCriacao: { type: Date, default: Date.now }
});

module.exports = mongoose.model('exames', ExameSchema);