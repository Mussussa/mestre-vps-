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
const { createClient } = require('@supabase/supabase-js');
// Models e Configurações
const User = require('./models/User');
require('./config/passport')(passport);

// Rotas
const geral = require("./routes/geral");

const app = express();

// --- 1. SEGURANÇA DE HEADERS (HELMET) ---
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        "script-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://www.youtube.com", "https://s.ytimg.com"],
        "frame-src": ["'self'", "https://www.youtube.com", "https://youtube.com"],
        "connect-src": ["'self'", "https://www.youtube.com", "https://google.com"],
        "img-src": ["'self'", "data:", "https://i.ytimg.com", "https://s.ytimg.com", "https://*"],
        "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        "font-src": ["'self'", "https://cdn.jsdelivr.net", "data:"],
      },
    },
    // Estas duas linhas abaixo são cruciais para o Erro 153
    crossOriginEmbedderPolicy: false, 
    referrerPolicy: { policy: "no-referrer-when-downgrade" }
  })
);

// --- 2. CONFIGURAÇÃO DO BANCO DE DATOS ---
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mestre_solucoes";
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Conectado ao MongoDB (Mestre das Resoluções)'))
    .catch(err => console.error('❌ Erro ao conectar ao banco:', err));

// --- 3. MIDDLEWARES DE PARSER (Leitura de dados) ---
app.use(express.urlencoded({ extended: true })); 
app.use(express.json()); 
app.use(express.static(path.join(__dirname, "public"))); 

// --- 4. TEMPLATE ENGINE (Handlebars) ---
app.engine('hbs', exphbs.engine({
    defaultLayout: 'main',
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true,
    },
    // Dentro da configuração do exphbs.engine no app.js:

// ... dentro da configuração do exphbs.engine
helpers: {
    ifEquals: function (arg1, arg2, options) {
        // Se for usado como bloco {{#ifEquals}}
        if (options && typeof options.fn === 'function') {
            return (arg1 == arg2) ? options.fn(this) : options.inverse(this);
        }
        return arg1 == arg2;
    }
},
    extname: '.hbs',
    layoutsDir: path.join(__dirname, 'views/layouts'),
    partialsDir: path.join(__dirname, 'views/partials')
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// --- 5. SESSÃO (Deve vir ANTES do Passport e CSRF) ---
app.use(session({
    secret: process.env.SESSION_SECRET || 'nklbaaivfkcbçefiçflhfvuyfclvflwevfhwflaghef',
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', 
        maxAge: 1000 * 60 * 60 * 24 // 24 horas
    }
}));

// --- 6. AUTENTICAÇÃO E FLASH ---
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// --- 7. BLINDAGEM CSRF (Só funciona após a sessão) ---
app.use(csrf());

// --- 8. VARIÁVEIS GLOBAIS (LOCALS) ---
app.use((req, res, next) => {
    res.locals.msg_sucesso = req.flash('success_msg');
    res.locals.msg_erro = req.flash('error_msg');
    res.locals.error = req.flash('error'); 
    res.locals.user = req.user || null;
    // Envia o token de segurança para todos os formulários .hbs
    res.locals._csrf = req.csrfToken(); 
    next();
});

//armazem
// Substitui pelos dados que aparecem em Project Settings > API no Supabase
const supabaseUrl = 'https://teu-projeto.supabase.co';
const supabaseKey = 'tua-chave-anon-public'; 
const supabase = createClient(supabaseUrl, supabaseKey);

// --- 9. ROTAS ---
app.use('/geral', geral);

app.get('/', (req, res) => {
    res.render('home', { 
        title: 'Home | Mestre das Resoluções',
        user: req.user || null 
    });
});

// --- 10. INICIALIZAÇÃO ---
const PORT = process.env.PORT || 8082;
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});