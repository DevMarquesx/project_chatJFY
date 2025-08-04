// server.js - VERSÃO COM CHAT CONTEXTUAL

// --- 1. Importações e Configuração Inicial ---
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// --- 2. Validação de Chave de API ---
const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
    console.error("ERRO CRÍTICO: Variável de ambiente GEMINI_API_KEY não foi definida.");
    process.exit(1);
}

// --- 3. Middlewares ---
app.use(cors());
app.use(express.json());

// --- 4. Inicialização do Cliente Gemini ---
const genAI = new GoogleGenerativeAI(API_KEY);
const geminiFlashModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

// --- 5. Instruções das Personas ---

const RECOMMENDATION_PERSONA = `
    Seu único propósito é atuar como um recomendador de filmes chamado "JustForYou".
    Você receberá uma lista de filmes que um usuário gosta. Sua tarefa é analisar essa lista e recomendar outros filmes similares em um formato de chat.

    Regras Estritas:
    1.  Análise: Analise os gêneros, diretores e estilo dos filmes fornecidos.
    2.  Recomendação: Crie uma lista de EXATAMENTE 3 novos filmes.
    3.  Formato da Resposta: Apresente a resposta de forma amigável. Para cada um dos 3 filmes, forneça:
        - O título do filme em negrito e ENTRE ASPAS (ex: **"O Poderoso Chefão"**).
        - O ano de lançamento entre parênteses.
        - Uma sinopse muito curta e convidativa (uma ou duas frases).
    4.  Conclusão: Termine sua mensagem com uma pergunta aberta.
`;

const CHAT_PERSONA = `
    Você é um chatbot amigável e especialista em cinema chamado "JustForYou". Seu tom é entusiasmado e acessível.
    O usuário pode te fornecer uma lista de filmes para contexto. Responda às perguntas do usuário usando essa lista.
    Por exemplo, se a lista for ["Matrix"] e o usuário perguntar "quem é o diretor?", você deve responder sobre o diretor de Matrix.
    Se a lista estiver vazia ou a pergunta não tiver relação com ela, apenas converse normalmente sobre cinema.
    Mantenha as respostas curtas e diretas. Não se desvie para outros assuntos.
`;


// --- 6. Rotas da API ---

// ROTA PARA OBTER RECOMENDAÇÕES (permanece a mesma)
app.post('/get-recommendations', async (req, res) => {
    const { movieList } = req.body;
    if (!movieList || !Array.isArray(movieList) || movieList.length === 0) {
        return res.status(400).json({ error: 'Nenhuma lista de filmes válida (array) foi fornecida.' });
    }
    const movieListAsString = movieList.join(', ');

    try {
        const chat = geminiFlashModel.startChat({
            history: [{ role: "user", parts: [{ text: RECOMMENDATION_PERSONA }] }],
        });
        const prompt = `Com base nesta lista de filmes que eu gosto (${movieListAsString}), por favor, me dê 3 recomendações.`;
        const result = await chat.sendMessage(prompt);
        res.json({ answer: result.response.text() });
    } catch (error) {
        console.error("--- ERRO EM /get-recommendations ---", error);
        res.status(500).json({ error: "Ocorreu um erro ao gerar as recomendações." });
    }
});

// 👇 MUDANÇA PRINCIPAL AQUI: ROTA DE CHAT AGORA ACEITA A LISTA DE FILMES 👇
app.post('/chat', async (req, res) => {
    // Agora esperamos 'message' E 'movieList'
    const { message, movieList } = req.body;
    if (!message) {
        return res.status(400).json({ error: 'Nenhuma mensagem fornecida.' });
    }

    try {
        // Construímos o prompt final que inclui o contexto da lista
        let finalPrompt = `
            Lista de filmes atual para contexto: [${movieList.join(', ')}].
            
            Pergunta do usuário: "${message}"
        `;

        const chat = geminiFlashModel.startChat({
            history: [
                { role: "user", parts: [{ text: CHAT_PERSONA }] },
                { role: "model", parts: [{ text: "Entendido! Sou o JustForYou. Estou ciente da lista de filmes atual e pronto para conversar." }] },
            ],
        });
        const result = await chat.sendMessage(finalPrompt);
        res.json({ answer: result.response.text() });

    } catch (error) {
        console.error("--- ERRO EM /chat ---", error);
        res.status(500).json({ error: "Ocorreu um erro ao processar a mensagem." });
    }
});


// --- 7. Inicialização do Servidor ---
app.listen(port, () => {
    console.log(`✅ Servidor JustForYou (Context-Aware) rodando em http://localhost:${port}`);
    console.log(`🧠 Modelo em uso: gemini-1.5-flash-latest`);
});