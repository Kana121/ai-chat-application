import React, { useState, useRef, useEffect, useCallback } from 'react';
import useAuth from '../../hooks/useAuth';
import chatService from '../../services/chatService';
import './ChatInterface.css';

const ChatInterface = () => {
  const { getToken } = useAuth();
  const [messages, setMessages] = useState([
    { id: 1, text: 'Hello! I\'m your AI assistant. How can I help you today?', sender: 'ai' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState('');
  const messagesEndRef = useRef(null);

  // Scroll to the bottom of the chat whenever a new message is sent
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = useCallback((e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Add user message
    const userMessage = {
      id: Date.now(),
      text: input,
      sender: 'user',
      timestamp: new Date().toISOString()
    };

    // Create a temporary AI message that will be updated with the stream
    const tempAiMessage = {
      id: Date.now() + 1,
      text: '',
      sender: 'ai',
      isStreaming: true,
      timestamp: new Date().toISOString()
    };

    // Add both messages to the chat
    setMessages(prev => [...prev, userMessage, tempAiMessage]);
    setInput('');
    setIsLoading(true);

    // Use a valid model name
    const modelName = 'google/gemma-7b'; // Default model
    
    // Start streaming the response
    const cleanup = chatService.streamMessage(
        input,
        conversationId,
        modelName, // Pass the sanitized model name
        // onChunk
        (chunk) => {
          setMessages(prev => {
            const updated = [...prev];
            const lastMessage = updated[updated.length - 1];
            if (lastMessage && lastMessage.sender === 'ai' && lastMessage.isStreaming) {
              lastMessage.text = (lastMessage.text || '') + (chunk.content || '');
              lastMessage.timestamp = new Date().toISOString();
            }
            return [...updated];
          });
        },
        // onComplete
        (completeData) => {
          setMessages(prev => {
            const updated = [...prev];
            const lastMessage = updated[updated.length - 1];
            if (lastMessage && lastMessage.sender === 'ai' && lastMessage.isStreaming) {
              lastMessage.isStreaming = false;
              lastMessage.text = completeData.content || lastMessage.text;
              lastMessage.timestamp = new Date().toISOString();
            }
            return [...updated];
          });

          // Update conversation ID if this is a new conversation
          if (completeData.conversationId && !conversationId) {
            setConversationId(completeData.conversationId);
          }

          setIsLoading(false);
        },
        // onError
        (error) => {
          console.error('Stream error:', error);

          setMessages(prev => {
            const updated = [...prev];
            const lastMessage = updated[updated.length - 1];
            if (lastMessage && lastMessage.sender === 'ai' && lastMessage.isStreaming) {
              lastMessage.text = 'Sorry, I encountered an error. Please try again.';
              lastMessage.isError = true;
              lastMessage.isStreaming = false;
              lastMessage.timestamp = new Date().toISOString();
            }
            return [...updated];
          });

          setIsLoading(false);
        }
    );

    // Return cleanup function to close the connection if component unmounts
    return cleanup;
  }, [input, isLoading, conversationId]); // <-- Closing parenthesis added here

  return (
      <div className="chat-container">
        <div className="chat-messages">
          <div className="messages-container">
            {messages.map((message) => (
                <div key={message.id} className={`message ${message.sender} ${message.isError ? 'error' : ''}`}>
                  <div className="message-avatar">
                    {message.sender === 'ai' ? (
                        <div className="avatar ai-avatar">🤖</div>
                    ) : (
                        <div className="avatar user-avatar">👤</div>
                    )}
                  </div>
                  <div className="message-content">
                    <p>
                      {message.text}
                      {message.isStreaming && <span className="typing-indicator">▋</span>}
                    </p>
                    {message.timestamp && (
                        <span className="message-timestamp">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </span>
                    )}
                  </div>
                </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <form onSubmit={handleSend} className="chat-input">
          <input
              type="text"
              className="input-field"
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="send-btn" disabled={!input.trim()}>
            ➤
          </button>
        </form>
      </div>
  );
};

export default ChatInterface;
