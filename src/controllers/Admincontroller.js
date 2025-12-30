const User = require('../models/User');
const Aula = require('../models/Aula');
const { createClient } = require('@supabase/supabase-js');

// INICIALIZAÇÃO DO SUPABASE DENTRO DO CONTROLLER
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);
module.exports = {
    // 1. Lista todos os alunos (menos admins)
    admin: async (req, res) => {
        try {
            const usuarios = await User.find({ isAdmin: false }).sort({ dataCriacao: -1 }).lean();
            res.render('admin', { 
                title: 'Painel Admin',
                usuarios 
            });
        } catch (err) {
            console.error("Erro no Mongoose:", err);
            res.status(500).send("Erro ao buscar usuários.");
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

    // 4. SALVAR AULA (Com lógica de Link de Like Automática)
    // 4. SALVAR AULA COM UPLOAD PARA SUPABASE
    novapost: async (req, res) => {
        try {
            const { titulo, descricao, videoUrl, materia, isGratis } = req.body;
            let finalPdfUrl = '';

            // --- LÓGICA DE UPLOAD PARA SUPABASE ---
            if (req.file) { // Se um arquivo foi enviado
                const file = req.file;
                const fileName = `${Date.now()}_${file.originalname.replace(/\s/g, '_')}`;

                const { data, error } = await supabase.storage
                    .from('pdfs') // Nome do Bucket que você criou no Supabase
                    .upload(fileName, file.buffer, {
                        contentType: 'application/pdf',
                        upsert: false
                    });

                if (error) throw new Error('Erro no upload Supabase: ' + error.message);

                // Gerar Link Público
                const { data: publicUrlData } = supabase.storage
                    .from('pdfs')
                    .getPublicUrl(fileName);
                
                finalPdfUrl = publicUrlData.publicUrl;
            }

            // --- LÓGICA DO YOUTUBE (Embed) ---
            const linkOriginal = videoUrl;
            let embedUrl = linkOriginal;
            
            if (linkOriginal.includes('watch?v=')) {
                const videoId = linkOriginal.split('v=')[1].split('&')[0];
                embedUrl = `https://www.youtube.com/embed/${videoId}`;
            } else if (linkOriginal.includes('youtu.be/')) {
                const videoId = linkOriginal.split('youtu.be/')[1].split('?')[0];
                embedUrl = `https://www.youtube.com/embed/${videoId}`;
            }

            // SALVAR NO MONGODB
            const novaAula = new Aula({
                titulo,
                descricao,
                videoUrl: embedUrl,
                videoLinkOriginal: linkOriginal,
                pdfUrl: finalPdfUrl, // Link direto do Supabase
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
    }
};