const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    nome: {
        type: String,
        required: [true, 'O nome é obrigatório']
    },
    email: {
        type: String,
        required: [true, 'O e-mail é obrigatório'],
        unique: true,
        lowercase: true
    },
    whatsapp: {
        type: String,
        required: [true, 'O número de WhatsApp é necessário para validação']
    },
    password: {
        type: String,
        required: [true, 'A senha é obrigatória']
    },
    // Controle de Acesso
    status: {
        type: String,
        enum: ['pendente', 'aprovado', 'bloqueado'],
        default: 'pendente'
    },
    isAdmin: {
        type: Boolean,
        default: false
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    dataCriacao: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('users', UserSchema);