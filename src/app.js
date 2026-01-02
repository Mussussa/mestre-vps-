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

app.set('trust proxy', 1);

app.use(
    helmet({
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
    })
);

const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Conectado ao MongoDB Atlas'))
    .catch(err => console.error('❌ Erro ao conectar ao banco:', err));

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

app.use(express.urlencoded({ extended: true, limit: '10mb' })); 
app.use(express.json()); 

app.use(express.static(path.join(__dirname, "public"))); 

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
    layoutsDir: path.join(__dirname, 'views', 'layouts'),
    partialsDir: path.join(__dirname, 'views', 'partials')
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// CONFIGURAÇÃO DE SESSÃO ESTÁVEL
app.use(session({
    secret: process.env.SESSION_SECRET || 'chave_mestra_padrao',
    resave: true,
    saveUninitialized: true,
    store: MongoStore.create({ 
        mongoUrl: process.env.MONGO_URI,
        touchAfter: 24 * 3600 // Atualiza a sessão apenas uma vez a cada 24h (melhora performance)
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

// ... após o passport e session ...

// Configuração do CSRF com suporte a leitura via Query String (necessário para upload)
app.use(csrf({ value: (req) => req.body._csrf || req.query._csrf || req.headers['x-csrf-token'] }));

app.use((req, res, next) => {
    res.locals.msg_sucesso = req.flash('success_msg');
    res.locals.msg_erro = req.flash('error_msg');
    res.locals.error = req.flash('error'); 
    res.locals.user = req.user || null;
    res.locals._csrf = req.csrfToken(); 
    next();
});

// Middleware de erro CSRF atualizado para ser mais amigável
app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        console.log("Falha de CSRF detectada em:", req.path); // Log para você debugar no Render
        req.flash('error_msg', 'A sua sessão de segurança expirou. Por favor, tente enviar o arquivo novamente.');
        return res.redirect(req.get('Referrer') || '/');
    }
    next(err);
});



app.use('/geral', geral);

app.get('/', (req, res) => {
    res.render('home', { 
        title: 'Home | Mestre das Resoluções'
    });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
});