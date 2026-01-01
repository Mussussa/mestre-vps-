const mongoose = require('mongoose');

const ExameSchema = new mongoose.Schema({
    titulo: { 
        type: String, 
        required: true // Ex: Exame de Química 12ª Classe - 1ª Época
    },
    ano: { 
        type: Number, 
        required: true // Ex: 2023
    },
    materia: {
        type: String,
        enum: ['Quimica', 'Biologia'],
        required: true
    },
    pdfUrl: { 
        type: String, 
        required: true // O link que virá do Supabase Storage
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('exames', ExameSchema);