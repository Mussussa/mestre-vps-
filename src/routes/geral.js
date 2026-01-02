const express = require('express');
const router = express.Router();
const admin = require('../controllers/Admincontroller');
const public = require('../controllers/Public');
const User = require('../models/User'); 
const { eAdmin, ePremium } = require('../helper/acess');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() }); // Guarda o arquivo na memória temporariamente
const adminController = require('../controllers/Admincontroller');


// Rota para o Painel Administrativo
router.get('/admin' , eAdmin, admin.admin)
// Note que aqui você escreveu 'admin/aprovar'
router.post('/aprovar/:id', eAdmin, admin.aprovar);
// Abaixo da rota de aprovar
router.post('/remover/:id', eAdmin, admin.remover);

// Rota POST para aprovar o aluno
router.post('/admin/aprovar/:id',eAdmin, admin.aprovar);
// Rota para mostrar o formulário de cadastro
router.get('/admin/aulas/nova', eAdmin, admin.nova);

router.post('/admin/aulas/nova', eAdmin,upload.single('pdfFile'), admin.novapost);
// Rota para o Admin salvar o exame
router.post('/admin/exames/novo', eAdmin ,upload.single('pdfExame'),admin.salvarExame);
// Rota para eliminar exame (protegida para admin)
router.get('/admin/exames/eliminar/:id',  eAdmin , admin.eliminarExame);

// Rota para processar o registro
router.get('/registrar', public.registrar)
router.post('/registro', public.registro)

// login
router.get('/login', public.login)
router.post('/logintrue', public.logintrue)
router.get('/logar', public.logar)
router.get('/logout', public.logout)


//aulas
// No seu arquivo de rotas
router.get('/aulaspremium', ePremium, public.aulaspremium);
// Rota para assistir uma aula específica
router.get('/aulas/:id', public.accessaula);


//EXAME
router.get('/exames-gratis', public.gratis);
// Rota de Aulas Grátis (Qualquer um acessa, mesmo deslogado)
router.get('/exames-gratis2019bup', public.gratis2024b);
router.get('/biblioteca', public.examelist);

// Rota para Termos
router.get('/termos', (req, res) => {
    res.render('termos', { title: 'Termos de Uso - Mestres da Resolução' });
});

// Rota para Privacidade
router.get('/privacidade', (req, res) => {
    res.render('privacidade', { title: 'Política de Privacidade' });
});
module.exports = router;