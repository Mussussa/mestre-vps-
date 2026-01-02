const users = require('../models/User');
const passport = require('passport');
const bcrypt = require('bcryptjs');
const Aula = require('../models/Aula');
module.exports = {
    // 1. Processar o formulário de Registro
registro: async (req, res) => {
    try {
        // Certifique-se de que esta linha está ANTES de qualquer uso de 'email'
        const { nome, email, whatsapp, password } = req.body;

        let erros = [];
        if (!nome || nome.length < 3) erros.push({ texto: "Nome muito curto." });
        if (!email || !email.includes('@')) erros.push({ texto: "E-mail inválido." });
        if (!whatsapp || whatsapp.length < 9) erros.push({ texto: "WhatsApp inválido." });
        if (!password || password.length < 4) erros.push({ texto: "Senha curta." });

        if (erros.length > 0) {
            return res.render('registro', { erros, nome, email, whatsapp });
        }

        console.log("Buscando e-mail:", email); // Agora o email existe!
        
        // Aqui é onde dava o erro: email deve estar definido acima
        const usuarioExiste = await users.findOne({ email: email });
        
        if (usuarioExiste) {
            req.flash('error_msg', 'Este e-mail já está cadastrado.');
            return res.redirect('/geral/registrar');
        }

        const novoUsuario = new users({ nome, email, whatsapp, password });

        const salt = await bcrypt.genSalt(10);
        novoUsuario.password = await bcrypt.hash(password, salt);

        await novoUsuario.save();
        
        req.flash('success_msg', 'Conta solicitada! Aguarde a aprovação do Mestre.');
        res.redirect('/geral/login');

    } catch (err) {
        console.error("Erro completo:", err);
        req.flash('error_msg', 'Erro interno: ' + err.message);
        res.redirect('/geral/registrar');
    }
},

    // 2. Mostrar páginas (GET)
    registrar: async (req, res) => res.render('registro'),
    login: async (req, res) => res.render('login'),

    // 3. Autenticação Passport
    logintrue: (req, res, next) => {
        passport.authenticate("local", {
            successRedirect: "/geral/logar",
            failureRedirect: "/geral/login",
            failureFlash: true // Isso envia mensagens automáticas de erro do Passport
        })(req, res, next);
    },

   logar: (req, res) => {
    const user = req.user;

    // 1. Se for Admin
    if (user.isAdmin === true) {
        req.flash('success_msg', 'Bem-vindo, Mestre!');
        return res.redirect('/geral/admin');
    }

    // 2. Se for Premium OU Status Aprovado
    if (user.isPremium === true || user.status === 'aprovado') {
        req.flash('success_msg', 'Acesso Premium Ativo! Bons estudos.');
        return res.redirect('/geral/aulaspremium');
    }

    // 3. SE FOR NEGADO (Pendente)
    // Criamos a mensagem com o seu contacto
   const mensagemNegado = `
    Sua conta ainda não foi aprovada. <br> 
    Para ativar o seu acesso agora, fale com o Mestre: <br>
    <a href="https://wa.me/258860752285" class="btn btn-success btn-sm mt-2">
        <i class="bi bi-whatsapp"></i> Conversar no WhatsApp (+258 86 075 2285)
    </a>`;

req.flash('error_msg', mensagemNegado);
    
    req.logout((err) => {
        if (err) { console.log(err); }
        res.redirect('/geral/login');
    });
},

    logout: (req, res, next) => {
    // 1. O Passport remove a sessão do servidor
                    req.logout((err) => {
                              if (err) { 
                                 return next(err); 
                                  }
        
     // 2. Mensagem de sucesso para o usuário
                     req.flash('success_msg', 'Você saiu da sua conta. Até logo!');
        
        // 3. Redireciona para a home ou página de login
                  res.redirect('/');
            });
            },


aulaspremium: async (req, res) => {
    // 1. Verificamos se o usuário está logado
    if (!req.isAuthenticated() || !req.user) {
        req.flash('error_msg', 'Faça login para acessar a Área Premium.');
        return res.redirect('/geral/login');
    }

    // 2. Log de depuração (aparece no seu terminal)
    // Use isso para saber EXATAMENTE o que o sistema está lendo
    // console.log("Tentativa de acesso Premium:", {
    //     nome: req.user.nome,
    //     admin: req.user.isAdmin,
    //     premium: req.user.isPremium,
    //     status: req.user.status
    // });

    // 3. Verificação Robusta (Booleano ou Status)
    const eAdmin = req.user.isAdmin === true;
    const ePremium = req.user.isPremium === true;
    const estaAprovado = req.user.status === 'aprovado';

    if (eAdmin || ePremium || estaAprovado) {
        // Se passar, buscamos as aulas premium no banco
        try {
              const aulas = await Aula.find({ isGratis: false }).lean();
            
            return res.render('aula', { 
                title: 'Área de Estudos - Mestre das Resoluções',
                aulas: aulas 
            });
        } catch (err) {
            return res.render('aula', { title: 'Área de Estudos' });
        }
    }

    // 4. Se não for nenhum dos acima, barramos
    req.flash('error_msg', 'Sua conta ainda está em análise. O Mestre aprovará em breve!');
    res.redirect('/');
},
accessaula: async (req, res) => {
    try {
        if (!req.isAuthenticated() || (req.user.status !== 'aprovado' && !req.user.isAdmin)) {
            req.flash('error_msg', 'Acesso negado.');
            return res.redirect('/geral/login');
        }

        const aulaAtual = await Aula.findById(req.params.id).lean();
        
        // Busca outras aulas da mesma matéria para a barra lateral
        const playlist = await Aula.find({ 
            materia: aulaAtual.materia, 
            isGratis: false 
        }).sort({ dataCriacao: 1 }).lean();

        res.render('player', { 
            title: aulaAtual.titulo,
            aula: aulaAtual,
            playlist: playlist // Enviamos a lista para o HBS
        });
    } catch (err) {
        res.redirect('/geral/aulas');
    }
} ,

gratis:  async (req, res) => {
    try {
        // Busca todas as aulas marcadas como GRÁTIS
        // .lean() é essencial para o Handlebars exibir os dados
        const aulasGratis = await Aula.find({ isGratis: true }).sort({ dataCriacao: -1 }).lean();

        res.render('aulas_gratis', { 
            title: 'Aulas grátis do Mestre',
            aulas: aulasGratis // Envia a lista para o HTML
        });
    } catch (err) {
        req.flash('error_msg', 'Houve um erro ao listar as aulas.');
        console.log(err)
        res.redirect('/');
    }
},

gratis2024b: (req, res) => {
    const exameExemplo = {
        titulo: "UEM 2024 - Química",
        videoUrl: "https://youtu.be/va40bMTEMSY?si=DIhvuC1ISBI1PFIJ",
        pdfUrl: "/pdfs/biologia-2019-up.pdf"
    };
    res.render('aulas_gratis', { exame: exameExemplo });
},

examelist: async (req, res) => {
    try {
        // Buscamos todos os exames e usamos .lean() para que o Handlebars consiga ler
        const exames = await Exame.find().sort({ ano: -1, disciplina: 1 }).lean();
        
        res.render('biblioteca', { 
            title: 'Biblioteca de Exames - Mestre das Resoluções',
            exames 
        });
    } catch (err) {
        req.flash('error_msg', 'Erro ao carregar a biblioteca.');
        res.redirect('/');
    }
}



};