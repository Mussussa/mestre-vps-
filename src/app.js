const express = require('express');
const exphbs = require('express-handlebars');
const path = require("path");
const mongoose = require('mongoose');
require('dotenv').config();
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const helmet = require("helmet");
const csrf = require('csurf');
const cookieParser = require('cookie-parser'); // ADICIONADO: Essencial para CSRF estável
const { createClient } = require('@supabase/supabase-js');

// Configurações de Autenticação
require('./config/passport')(passport);

// Rotas
const geral = require("./routes/geral");

const app = express();

// --- 0. CONFIGURAÇÃO DE PROXY (CRÍTICO PARA RENDER/HEROKU) ---
app.set('trust proxy', 1); 

// --- 1. SEGURANÇA (HELMET) ---
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                "script-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://www.youtube.com"],
                "frame-src": ["'self'", "https://www.youtube.com", "https://youtube.com"],
                "connect-src": ["'self'", "https://*.supabase.co", "https://www.youtube.com"],
                "img-src": ["'self'", "data:", "https://*.supabase.co", "https://i.ytimg.com", "https://s.ytimg.com", "https://flagcdn.com"], // Adicionado flagcdn
                "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
                "font-src": ["'self'", "https://cdn.jsdelivr.net", "https://fonts.gstatic.com", "data:"],
            },
        },
        crossOriginEmbedderPolicy: false,
    })
);

// --- 2. BANCO DE DATOS ---
const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Conectado ao MongoDB Atlas'))
    .catch(err => console.error('❌ Erro ao conectar ao banco:', err));

// --- 3. MIDDLEWARES DE PARSER (Antes do CSRF) ---
app.use(express.urlencoded({ extended: true })); 
app.use(express.json()); 
app.use(cookieParser()); // ADICIONADO: Ajuda o CSRF a persistir o token
app.use(express.static(path.join(__dirname, "public"))); 

// --- 4. SESSÃO (Configuração de Produção) ---
app.use(session({
    secret: process.env.SESSION_SECRET || 'chave_mestra_mestre_resolucoes',
    resave: false,
    saveUninitialized: false,
    name: 'mestre.sid', // Nome personalizado para o cookie
    cookie: {
        httpOnly: true,
        secure: true, // Render usa HTTPS, deve ser true
        sameSite: 'lax', // Necessário para CSRF funcionar entre redirecionamentos
        maxAge: 1000 * 60 * 60 * 24 
    }
}));

// --- 5. PASSPORT E FLASH ---
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// --- 6. SEGURANÇA CSRF (A ordem aqui é vital) ---
app.use(csrf()); 

// --- 7. VARIÁVEIS GLOBAIS ---
app.use((req, res, next) => {
    res.locals.msg_sucesso = req.flash('success_msg');
    res.locals.msg_erro = req.flash('error_msg');
    res.locals.error = req.flash('error'); 
    res.locals.user = req.user || null;
    res.locals._csrf = req.csrfToken(); 
    next();
});

// --- 8. TEMPLATE ENGINE ---
app.engine('hbs', exphbs.engine({
    defaultLayout: 'main',
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true,
    },
    helpers: {
        ifEquals: (arg1, arg2, options) => (arg1 == arg2) ? options.fn(this) : options.inverse(this)
    },
    extname: '.hbs'
}));
app.set('view engine', 'hbs');

// --- 9. ROTAS ---
app.use('/geral', geral);
app.get('/', (req, res) => {
    res.render('home', { title: 'Home | Mestre das Resoluções' });
});

// Tratamento de erro CSRF (Para não mostrar a tela de erro técnica ao usuário)
app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        req.flash('error_msg', 'Sessão expirada ou formulário inválido. Tente novamente.');
        return res.redirect('back');
    }
    next(err);
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta ${PORT}`));
