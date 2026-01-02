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
const MongoStore = require('connect-mongo');

require('./config/passport')(passport);
const geral = require("./routes/geral");

const app = express();

// Segurança: Garantir que o segredo existe
if (!process.env.SESSION_SECRET) {
    console.error("❌ ERRO CRÍTICO: SESSION_SECRET não definido no .env");
    process.exit(1);
}

app.set('trust proxy', 1);

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            "script-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://www.youtube.com"],
            "frame-src": ["'self'", "https://www.youtube.com", "https://youtube.com"],
            "connect-src": ["'self'", "https://*.supabase.co", "https://www.youtube.com"],
            "img-src": ["'self'", "data:", "https://*.supabase.co", "https://i.ytimg.com", "https://s.ytimg.com"],
            "style-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
            "font-src": ["'self'", "https://cdn.jsdelivr.net", "data:"],
        },
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: "no-referrer-when-downgrade" }
}));

const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Conectado ao MongoDB Atlas'))
    .catch(err => console.error('❌ Erro ao conectar ao banco:', err));

app.use(express.urlencoded({ extended: true, limit: '10mb' })); 
app.use(express.json()); 
app.use(express.static(path.join(__dirname, "public"))); 

// Handlebars Config
app.engine('hbs', exphbs.engine({
    defaultLayout: 'main',
    runtimeOptions: { allowProtoPropertiesByDefault: true, allowProtoMethodsByDefault: true },
    helpers: { ifEquals: (arg1, arg2, options) => (arg1 == arg2) ? options.fn(this) : options.inverse(this) },
    extname: '.hbs',
    layoutsDir: path.join(__dirname, 'views', 'layouts'),
    partialsDir: path.join(__dirname, 'views', 'partials')
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// CONFIGURAÇÃO DE SESSÃO (Ajustada conforme sua sugestão 2 e 3)
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false, // Voltamos para false para otimizar I/O
    saveUninitialized: false, // Não cria sessão para quem não está logado
    store: MongoStore.create({ 
        mongoUrl: process.env.MONGO_URI,
        collectionName: 'sessions', // Mantido para consistência
        touchAfter: 24 * 3600 
    }),
    proxy: true,
    cookie: {
        httpOnly: true,
        secure: true, 
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24 
    }
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// CONFIGURAÇÃO CSRF (Ajustada conforme sua sugestão 4 e 5)
app.use(csrf({ 
    value: (req) => {
        // Proteção contra TypeError se o body for undefined
        return (req.body && req.body._csrf) || 
               (req.query && req.query._csrf) || 
               req.headers['x-csrf-token'];
    }
}));

app.use((req, res, next) => {
    res.locals.msg_sucesso = req.flash('success_msg');
    res.locals.msg_erro = req.flash('error_msg');
    res.locals.error = req.flash('error'); 
    res.locals.user = req.user || null;
    res.locals._csrf = req.csrfToken(); 
    next();
});

// ROTAS
app.use('/geral', geral);

app.get('/', (req, res) => {
    res.render('home', { title: 'Home | Mestre das Resoluções' });
});

// MIDDLEWARE DE ERRO GLOBAL (Mover para o FINAL conforme sua sugestão 6)
app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        req.flash('error_msg', 'A sua sessão de segurança expirou. Por favor, tente novamente.');
        return res.redirect(req.get('Referer') || '/'); // Sugestão 7 aplicada
    }
    // Tratamento genérico de outros erros
    console.error(err.stack);
    res.status(500).send('Algo deu errado no servidor!');
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
});