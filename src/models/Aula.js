const mongoose = require('mongoose');

const AulaSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true
    },
    descricao: {
        type: String,
        required: true
    },
    videoUrl: { // Aqui você vai salvar o link 'embed' do YouTube
        type: String,
        required: true
    },
    pdfUrl: { // Nome do arquivo na pasta public/pdfs
        type: String
    },
    videoLinkOriginal: { type: String, required: true }, // Link para o Like (watch?v=)
    materia: {
        type: String,
        enum: ['Quimica', 'Biologia'],
        required: true
    },
    isGratis: { // O segredo está aqui: se for true, aparece na página grátis
        type: Boolean,
        default: false
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('aulas', AulaSchema);