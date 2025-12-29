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

// Configurações de Autenticação
require('./config/passport')(passport);

// Rotas
const geral = require("./routes/geral");

const app = express();

// --- AJUSTE 1: Confiança no Proxy (Essencial para Cookies/CSRF no Render) ---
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
                "img-src": ["'self'", "data:", "https://*.supabase.co", "https://i.ytimg.com", "https://s.ytimg.com", "https://flagcdn.com"],
                "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
                "font-src": ["'self'", "https://cdn.jsdelivr.net", "data:"],
            },
        },
        crossOriginEmbedderPolicy: false,
        referrerPolicy: { policy: "no-referrer-when-downgrade" }
    })
);

// --- 2. CONEXÃO AO BANCO DE DATOS ---
const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Conectado ao MongoDB Atlas'))
    .catch(err => console.error('❌ Erro ao conectar ao banco:', err));

// --- 3. SUPABASE (CLIENTE ÚNICO) ---
const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_KEY
);

// --- 4. MIDDLEWARES DE PARSER ---
app.use(express.urlencoded({ extended: true })); 
app.use(express.json()); 
app.use(express.static(path.join(__dirname, "public"))); 

// --- 5. TEMPLATE ENGINE (HANDLEBARS) ---
app.engine('hbs', exphbs.engine({
    defaultLayout: 'main',
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true,
    },
    helpers: {
        ifEquals: function (arg1, arg2, options) {
            return (arg1 == arg2) ? options.fn(this) : options.inverse(this);
        }
    },
    extname: '.hbs',
    // --- AJUSTE 2: Caminhos das Views (Garante que o Render ache as pastas) ---
    layoutsDir: path.join(__dirname, '..', 'views', 'layouts'),
    partialsDir: path.join(__dirname, '..', 'views', 'partials')
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, '..', 'views')); // Sobe um nível se o app.js estiver em /src

// --- 6. SESSÃO E MENSAGENS FLASH ---
app.use(session({
    secret: process.env.SESSION_SECRET || 'chave_mestra_mestre_resolucoes',
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'lax', // Ajuda a manter o CSRF entre páginas
        maxAge: 1000 * 60 * 60 * 24 // 24h
    }
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// --- 7. SEGURANÇA CSRF ---
app.use(csrf());

// --- 8. VARIÁVEIS GLOBAIS (LOCALS) ---
app.use((req, res, next) => {
    res.locals.msg_sucesso = req.flash('success_msg');
    res.locals.msg_erro = req.flash('error_msg');
    res.locals.error = req.flash('error'); 
    res.locals.user = req.user || null;
    res.locals._csrf = req.csrfToken(); 
    next();
});

// --- 9. ROTAS ---
app.use('/geral', geral);

app.get('/', (req, res) => {
    res.render('home', { 
        title: 'Home | Mestre das Resoluções'
    });
});

// --- 10. INICIALIZAÇÃO ---
const PORT = process.env.PORT || 10000; // Porta padrão do Render
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
});