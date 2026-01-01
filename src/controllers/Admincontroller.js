const User = require('../models/User');
const Aula = require('../models/Aula');
const Exame = require('../models/Exame'); // Certifique-se de criar este model
const { createClient } = require('@supabase/supabase-js');

// INICIALIZAÇÃO DO SUPABASE
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

module.exports = {
    // 1. Lista todos os alunos e também os exames para o admin ver
    admin: async (req, res) => {
        try {
            const usuarios = await User.find({ isAdmin: false }).sort({ dataCriacao: -1 }).lean();
            const exames = await Exame.find().sort({ dataCriacao: -1 }).lean();
            
            res.render('admin', { 
                title: 'Painel Admin',
                usuarios,
                exames // Agora o admin pode ver a lista de exames no painel
            });
        } catch (err) {
            console.error("Erro no Mongoose:", err);
            res.status(500).send("Erro ao buscar dados.");
        }
    },

    // 2. Aprova ou Bloqueia o aluno
    aprovar: async (req, res) => {
        try {
            const id = req.params.id; 
            const { status } = req.body; 
            const user = await User.findById(id);

            if (!user) {
                req.flash("error_msg", "Aluno não encontrado.");
                return res.redirect('/geral/admin');
            }

            if (status === 'aprovado') {
                user.status = 'aprovado';
                user.isPremium = true;
                req.flash('success_msg', 'Acesso liberado com sucesso!');
            } else {
                user.status = 'bloqueado';
                user.isPremium = false;
                req.flash('error_msg', 'Aluno bloqueado.');
            }

            await user.save();
            res.redirect('/geral/admin'); 
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro interno ao processar.');
            res.redirect('/geral/admin');
        }
    },

    // 3. REMOVE o aluno do banco
    remover: async (req, res) => {
        try {
            const id = req.params.id;
            await User.findByIdAndDelete(id);
            req.flash('success_msg', 'Aluno removido permanentemente.');
            res.redirect('/geral/admin');
        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao remover aluno.');
            res.redirect('/geral/admin');
        }
    },

    nova: (req, res) => {
        res.render('add_aula', { title: 'Cadastrar Nova Aula' });
    },

    // 4. SALVAR AULA COM UPLOAD PARA SUPABASE
    novapost: async (req, res) => {
        try {
            const { titulo, descricao, videoUrl, materia, isGratis } = req.body;
            let finalPdfUrl = '';

            if (req.file) { 
                const file = req.file;
                const fileName = `aulas/${Date.now()}_${file.originalname.replace(/\s/g, '_')}`;

                const { data, error } = await supabase.storage
                    .from('pdfs') 
                    .upload(fileName, file.buffer, {
                        contentType: 'application/pdf',
                        upsert: false
                    });

                if (error) throw new Error('Erro no upload Supabase: ' + error.message);

                const { data: publicUrlData } = supabase.storage
                    .from('pdfs')
                    .getPublicUrl(fileName);
                
                finalPdfUrl = publicUrlData.publicUrl;
            }

            const linkOriginal = videoUrl;
            let embedUrl = linkOriginal;
            
            if (linkOriginal.includes('watch?v=')) {
                const videoId = linkOriginal.split('v=')[1].split('&')[0];
                embedUrl = `https://www.youtube.com/embed/${videoId}`;
            } else if (linkOriginal.includes('youtu.be/')) {
                const videoId = linkOriginal.split('youtu.be/')[1].split('?')[0];
                embedUrl = `https://www.youtube.com/embed/${videoId}`;
            }

            const novaAula = new Aula({
                titulo,
                descricao,
                videoUrl: embedUrl,
                videoLinkOriginal: linkOriginal,
                pdfUrl: finalPdfUrl,
                materia,
                isGratis: isGratis === 'on'
            });

            await novaAula.save();
            req.flash('success_msg', 'Aula e PDF cadastrados com sucesso!');
            res.redirect('/geral/admin');

        } catch (err) {
            console.error(err);
            req.flash('error_msg', 'Erro ao salvar aula: ' + err.message);
            res.redirect('/geral/admin');
        }
    },

    // 5. SALVAR EXAME NACIONAL (Novo método corrigido)
 // 5. SALVAR EXAME (UNIVERSAL: NACIONAL E UNIVERSIDADE)
salvarExame: async (req, res) => {
    try {
        // Validação de arquivo
        if (!req.file) {
            req.flash('error_msg', 'Por favor, selecione um arquivo PDF para o exame.');
            return res.redirect('/geral/admin');
        }

        const { titulo, ano, disciplina, categoria, nivel, instituicao } = req.body;

        const file = req.file;
        // Organizando por pastas dentro do Supabase para não virar bagunça
        const fileName = `biblioteca/${categoria}/${Date.now()}_${file.originalname.replace(/\s/g, '_')}`;

        // 1. Upload para o Supabase
        const { data, error } = await supabase.storage
            .from('exames-pdfs')
            .upload(fileName, file.buffer, { 
                contentType: 'application/pdf',
                cacheControl: '3600',
                upsert: false 
            });

        if (error) throw error;

        // 2. Pegar URL pública
        const { data: urlData } = supabase.storage
            .from('exames-pdfs')
            .getPublicUrl(fileName);

        // 3. Salvar no MongoDB com os novos campos mistos
        const novoExame = new Exame({
            titulo: titulo,
            ano: ano,
            disciplina: disciplina, // Ex: Matemática, Física, Geografia
            categoria: categoria,   // Ex: Nacional ou Admissão
            nivel: nivel,           // Ex: 10ª Classe, 12ª Classe ou Universidade
            instituicao: instituicao || 'MINEDH', // Ex: UEM, UP, ou MINEDH para nacionais
            pdfUrl: urlData.publicUrl
        });

        await novoExame.save();
        req.flash('success_msg', `Exame de ${disciplina} publicado com sucesso!`);
        res.redirect('/geral/admin');

    } catch (err) {
        console.error("Erro ao carregar exame:", err);
        req.flash('error_msg', 'Erro técnico ao carregar exame: ' + err.message);
        res.redirect('/geral/admin');
    }
}
};