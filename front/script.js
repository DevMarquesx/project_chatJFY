// script.js - VERSÃO COM CHAT CONTEXTUAL

document.addEventListener('DOMContentLoaded', () => {
    // --- 1. Seleção de Elementos ---
    const chatArea = document.getElementById('chat-messages-area');
    const chatInput = document.getElementById('chat-input');
    const sendButton = document.getElementById('send-button');
    const recommendButton = document.getElementById('recommend-button');

    // --- 2. Estado da Aplicação ---
    let movieList = [];
    let isLoading = false;
    const API_BASE_URL = 'http://localhost:3000';

    // --- 3. Funções de UI ---

    const addMessage = (sender, text, type = '') => {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', sender);
        if (type) messageDiv.classList.add(type);

        const formattedText = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
        messageDiv.innerHTML = formattedText;
        chatArea.appendChild(messageDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    };

    const toggleTypingIndicator = (show) => {
        const existing = document.getElementById('typing-indicator');
        if (show) {
            if (!existing) {
                const indicator = document.createElement('div');
                indicator.id = 'typing-indicator';
                indicator.className = 'message ai typing-indicator';
                indicator.innerHTML = '<span></span><span></span><span></span>';
                chatArea.appendChild(indicator);
                chatArea.scrollTop = chatArea.scrollHeight;
            }
        } else {
            if (existing) existing.remove();
        }
    };

    setTimeout(() => {
        addMessage('ai', 'Olá! Sou o **JustForYou**.<br>Converse comigo sobre filmes ou adicione um à sua lista de recomendações digitando o nome entre aspas (ex: "Matrix"). Quando estiver pronto, clique em **Recomendar!**');
    }, 500);

    // --- 4. Lógica Principal ---

    const handleSendMessage = () => {
        const messageText = chatInput.value.trim();
        if (!messageText || isLoading) return;

        chatInput.value = '';

        const movieMatch = messageText.match(/^["'](.*)["']$/);
        if (movieMatch) {
            const movieName = movieMatch[1];
            if (!movieList.includes(movieName)) {
                movieList.push(movieName);
                addMessage('system', `"${movieName}" foi adicionado à sua lista de recomendações.`);
            } else {
                addMessage('system', `"${movieName}" já está na sua lista.`);
            }
            return;
        }

        addMessage('user', messageText);
        sendToChatAPI(messageText);
    };

    const handleGetRecommendations = async () => {
        if (movieList.length === 0) {
            addMessage('system', 'Sua lista de recomendações está vazia. Adicione filmes usando aspas (ex: "O Poderoso Chefão").');
            return;
        }
        if (isLoading) return;
        
        isLoading = true;
        sendButton.disabled = true;
        recommendButton.disabled = true;
        toggleTypingIndicator(true);

        try {
            const response = await fetch(`${API_BASE_URL}/get-recommendations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ movieList: movieList }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || data.answer);
            addMessage('ai', data.answer);
            movieList = []; // Limpa a lista após o sucesso
        } catch (error) {
            addMessage('ai', `**Opa, algo deu errado:**<br>${error.message}`, 'error');
        } finally {
            isLoading = false;
            sendButton.disabled = false;
            recommendButton.disabled = false;
            toggleTypingIndicator(false);
        }
    };
    
    // 👇 MUDANÇA PRINCIPAL AQUI: ENVIANDO A LISTA DE FILMES JUNTO COM A MENSAGEM 👇
    const sendToChatAPI = async (message) => {
        isLoading = true;
        sendButton.disabled = true;
        recommendButton.disabled = true;
        toggleTypingIndicator(true);
        
        try {
            const response = await fetch(`${API_BASE_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // Agora enviamos a mensagem E o contexto da lista de filmes
                body: JSON.stringify({ message: message, movieList: movieList }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || data.answer);
            addMessage('ai', data.answer);
        } catch (error) {
            addMessage('ai', `**Opa, algo deu errado:**<br>${error.message}`, 'error');
        } finally {
            isLoading = false;
            sendButton.disabled = false;
            recommendButton.disabled = false;
            toggleTypingIndicator(false);
        }
    };

    // --- 5. Event Listeners ---
    sendButton.addEventListener('click', handleSendMessage);
    recommendButton.addEventListener('click', handleGetRecommendations);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSendMessage();
        }
    });
});