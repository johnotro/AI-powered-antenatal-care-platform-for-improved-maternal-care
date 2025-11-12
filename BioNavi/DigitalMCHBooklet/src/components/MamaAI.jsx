import { useEffect, useRef, useState } from 'react'
import { Send, Brain, Bot, User } from 'lucide-react'
import OpenAI from 'openai'

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY
const OPENAI_MODEL = 'gpt-4o-mini'

const SYSTEM_PROMPT =
  'You are Mama AI, a friendly and caring maternal health assistant trained on MCH booklet guidelines. Provide short, clear, and supportive answers to mothers’ questions about pregnancy, antenatal care, immunization, and postnatal care.'

export default function MamaAI({ type = 'mother' }) {
  const makeId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`
  const [messages, setMessages] = useState(() => [
    {
      id: makeId(),
      text: `Hello! I'm Mama AI, your virtual health assistant. How can I help you today?`,
      sender: 'bot',
      timestamp: new Date(),
    },
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [setupError, setSetupError] = useState(false)

  const messagesEndRef = useRef(null)
  const openAIClientRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!OPENAI_API_KEY) {
      console.error('❌ Missing OpenAI API key (VITE_OPENAI_API_KEY).')
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          text: "I’m offline right now because the Mama AI key isn’t configured. Please add it to your .env file.",
          sender: 'bot',
          timestamp: new Date(),
        },
      ])
      setSetupError(true)
      return
    }

    openAIClientRef.current = new OpenAI({
      apiKey: OPENAI_API_KEY,
      dangerouslyAllowBrowser: true,
    })

    console.log(`✅ Mama AI is ready using OpenAI model: ${OPENAI_MODEL}`)
    setSetupError(false)
  }, [])

  const stripMarkdown = (text) =>
    text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim()

  const handleSendMessage = async (event) => {
    event.preventDefault()
    const trimmed = inputMessage.trim()

    if (!trimmed || isLoading) return

    const userMessage = {
      id: makeId(),
      text: trimmed,
      sender: 'user',
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)

    if (!openAIClientRef.current || setupError) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          text: "I'm having trouble connecting right now. Please try again shortly.",
          sender: 'bot',
          timestamp: new Date(),
        },
      ])
      setIsLoading(false)
      return
    }

    try {
      console.log(`➡️ Sending prompt to OpenAI model "${OPENAI_MODEL}"`)

      const response = await openAIClientRef.current.responses.create({
        model: OPENAI_MODEL,
        input: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages
            .filter((msg) => msg.sender !== 'system')
            .slice(-8)
            .map((message) => ({
              role: message.sender === 'user' ? 'user' : 'assistant',
              content: message.text,
            })),
          { role: 'user', content: trimmed },
        ],
        max_output_tokens: 500,
      })

      const aiText =
        response.output_text?.trim() ||
        response?.output?.[0]?.content?.[0]?.text?.trim() ||
        ''

      const finalReply = aiText
        ? stripMarkdown(aiText)
        : 'Thanks for your message! Let me grab more details from your care team.'

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          text: finalReply,
          sender: 'bot',
          timestamp: new Date(),
        },
      ])
    } catch (error) {
      console.error('❌ Mama AI failed to respond (OpenAI):', error)
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          text:
            "I'm sorry, I couldn’t reach Mama AI right now. Please try again shortly or follow up with your healthcare provider.",
          sender: 'bot',
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-200px)] bg-gradient-to-br from-teal-50/50 via-pink-50/30 to-teal-50/50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-800 rounded-xl overflow-hidden border border-teal-200/50 dark:border-gray-700">
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] p-4 flex items-center gap-3 shadow-lg">
        <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
          <Brain className="text-white" size={24} />
        </div>
        <div className="flex-1">
          <h2 className="font-heading text-white text-lg sm:text-xl font-semibold">Mama AI Assistant</h2>
          <p className="font-body text-white/90 text-xs sm:text-sm">Your virtual health companion</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white/50 dark:bg-gray-900/50">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {message.sender === 'bot' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3FBBC0] to-[#FF7B9C] flex items-center justify-center flex-shrink-0">
                <Bot className="text-white" size={16} />
              </div>
            )}
            <div
              className={`max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
                message.sender === 'user'
                  ? 'bg-gradient-to-br from-[#FF7B9C] to-[#FF9DB5] text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-teal-100 dark:border-gray-700'
              }`}
            >
              <p
                className={`font-body text-sm sm:text-base leading-relaxed ${
                  message.sender === 'user' ? 'text-white' : ''
                }`}
              >
                {message.text}
              </p>
              <p
                className={`text-xs mt-1 ${
                  message.sender === 'user' ? 'text-white/70' : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            {message.sender === 'user' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF7B9C] to-[#FF9DB5] flex items-center justify-center flex-shrink-0">
                <User className="text-white" size={16} />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3FBBC0] to-[#FF7B9C] flex items-center justify-center flex-shrink-0">
              <Bot className="text-white" size={16} />
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 shadow-sm border border-teal-100 dark:border-gray-700">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-[#3FBBC0] rounded-full animate-bounce"></span>
                <span
                  className="w-2 h-2 bg-[#3FBBC0] rounded-full animate-bounce"
                  style={{ animationDelay: '0.1s' }}
                ></span>
                <span
                  className="w-2 h-2 bg-[#3FBBC0] rounded-full animate-bounce"
                  style={{ animationDelay: '0.2s' }}
                ></span>
              </div>
              <p className="text-xs text-gray-500 mt-2">Mama AI is thinking…</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSendMessage}
        className="p-4 bg-white/80 dark:bg-gray-800/80 border-t border-teal-200/50 dark:border-gray-700"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(event) => setInputMessage(event.target.value)}
            placeholder="Ask me anything about your health..."
            className="flex-1 px-4 py-3 rounded-xl border border-teal-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-400 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0] focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isLoading}
            className="px-6 py-3 bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] text-white rounded-xl font-heading font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center gap-2"
          >
            <Send size={18} />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-body">
          💡 Tip: Ask me about your appointments or reminders! I can help you manage your schedule. For medical emergencies, contact your healthcare provider immediately.
        </p>
      </form>
    </div>
  )
}

