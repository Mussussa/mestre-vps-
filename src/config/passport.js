const LocalStrategy = require('passport-local').Strategy;
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Importando o Model corretamente
require('../models/User');
const Usuario = mongoose.model('users');

module.exports = function(passport) {
    passport.use(new LocalStrategy({ 
        usernameField: 'email', 
        passwordField: 'password' 
    }, async (email, password, done) => {
        
        try {
            // 1. Buscar usuário pelo email
            const user = await Usuario.findOne({ email: email });
            
            if (!user) {
                // O terceiro parâmetro alimenta o {{error}} do seu partial
                return done(null, false, { message: "Esta conta não existe no sistema." });
            }

            // 2. Verificar password (com suporte a Bcrypt ou Texto Simples)
            // Se você já usa Bcrypt (Recomendado):
            const eValida = await bcrypt.compare(password, user.password);
            
            // Caso você ainda use Texto Simples (para testes rápidos):
            // const eValida = (password === user.password);

            if (eValida) {
                return done(null, user); 
            } else {
                return done(null, false, { message: "Senha incorreta. Tente novamente." });
            }

        } catch (err) {
            return done(err);
        }
    }));

    // Serialização (Salva o ID na sessão)
    passport.serializeUser((user, done) => {
        done(null, user.id);
    });

    // Desserialização (Recupera o usuário completo pelo ID)
    passport.deserializeUser(async (id, done) => {
        try {
            const user = await Usuario.findById(id);
            done(null, user);
        } catch (err) {
            done(err, null);
        }
    });
};