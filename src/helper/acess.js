module.exports = {
    // PROTEÇÃO PARA ADMIN (MESTRE)
    eAdmin: function(req, res, next) {
        // isAuthenticated() é uma função do Passport
        if (req.isAuthenticated() && req.user.isAdmin === true) {
            return next();
        }
        req.flash("error_msg", "Acesso restrito ao Mestre das Resoluções.");
        res.redirect("/geral/login");
    },

    // PROTEÇÃO PARA ALUNOS PREMIUM
    ePremium: function(req, res, next) {
        if (req.isAuthenticated()) {
            // Admin também pode ver o conteúdo premium
            if (req.user.isPremium === true || req.user.isAdmin === true || req.user.status === 'aprovado') {
                return next();
            }
            req.flash("error_msg", "Sua conta ainda não foi aprovada pelo Mestre.");
            return res.redirect("/geral/login");
        }
        req.flash("error_msg", "Faça login para acessar este conteúdo.");
        res.redirect("/geral/login");
    }
}