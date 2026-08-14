import { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PaperAirplaneIcon, ArrowPathIcon, PlusCircleIcon } from '@heroicons/react/24/solid';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import Markdown from 'react-markdown';

const ChatPage = () => {
  const { sessionId: sessionIdFromUrl } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [sessionId, setSessionId] = useState(sessionIdFromUrl);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    setSessionId(sessionIdFromUrl);
    setMessages([]);
    if (sessionIdFromUrl) {
      // In a real app, you might fetch past messages for this session
      // For now, we just clear the chat for the new session.
    }
  }, [sessionIdFromUrl]);

  const handleNewChat = () => {
    navigate('/chat');
    setSessionId(null);
    setMessages([]);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const payload = { question: input };
      if (sessionId) {
        payload.session_id = sessionId;
      }

      const { data } = await api.post('/api/v1/chat', payload);

      if (!sessionId) {
        setSessionId(data.session_id);
        navigate(`/chat/${data.session_id}`, { replace: true });
      }

      const aiMessage = {
        role: 'ai',
        content: data.reply,
        modelUsed: data.model_used,
        fallback: data.fallback,
      };
      setMessages(prev => [...prev, aiMessage]);

    } catch (error) {
      const errorMessage = error.response?.data?.detail || 'Failed to get a response from the AI.';
      toast.error(errorMessage);
      const errorMsg = { role: 'ai', content: `Error: ${errorMessage}`, isError: true };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-white dark:bg-gray-800 rounded-lg shadow-inner">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-lg lg:max-w-xl px-4 py-2 rounded-lg shadow ${
              msg.role === 'user'
                ? 'bg-blue-500 text-white'
                : msg.isError
                ? 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
            }`}>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <Markdown>{msg.content}</Markdown>
              </div>
              {msg.role === 'ai' && !msg.isError && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Model: {msg.modelUsed} {msg.fallback && '(fallback)'}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 dark:bg-gray-700 px-4 py-2 rounded-lg shadow flex items-center space-x-2">
              <ArrowPathIcon className="h-5 w-5 animate-spin" />
              <span>Jarvish is thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg mt-4">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="p-2 text-gray-500 hover:text-blue-500 dark:text-gray-400 dark:hover:text-blue-400"
            title="New Chat"
          >
            <PlusCircleIcon className="h-6 w-6" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${user?.full_name ? user.full_name : 'me'} anything...`}
            className="flex-grow p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none dark:bg-gray-700 dark:border-gray-600"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-2 bg-blue-500 text-white rounded-lg disabled:bg-blue-300 disabled:cursor-not-allowed hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {isLoading ? <ArrowPathIcon className="h-6 w-6 animate-spin" /> : <PaperAirplaneIcon className="h-6 w-6" />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;