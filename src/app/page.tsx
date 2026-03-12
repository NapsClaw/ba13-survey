'use client'

import { useState, useCallback } from 'react'

const RANKING_OPTIONS = [
  { id: 'festa', label: 'Festa/DJ', emoji: '🎉' },
  { id: 'jogos', label: 'Jogos/Gincanas', emoji: '🎮' },
  { id: 'cerimonia', label: 'Cerimônia de premiação', emoji: '🏆' },
  { id: 'kit', label: 'Kit (camisa, brindes)', emoji: '👕' },
  { id: 'local', label: 'Local/Estrutura', emoji: '🏠' },
  { id: 'surpresa', label: 'Atrações surpresa', emoji: '🎁' },
]

export default function SurveyPage() {
  const [step, setStep] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [error, setError] = useState('')
  
  // Form state
  const [ranking, setRanking] = useState(RANKING_OPTIONS.map(o => o.id))
  const [eventosAno, setEventosAno] = useState('')
  const [budget, setBudget] = useState('')
  const [logistica, setLogistica] = useState('')
  const [duasNoites, setDuasNoites] = useState('')
  const [menosCurtiu, setMenosCurtiu] = useState('')
  const [superou, setSuperou] = useState('')
  const [nome, setNome] = useState('')
  
  // Drag and drop for ranking
  const [draggedItem, setDraggedItem] = useState<number | null>(null)
  
  const handleDragStart = (index: number) => {
    setDraggedItem(index)
  }
  
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedItem === null || draggedItem === index) return
    
    const newRanking = [...ranking]
    const item = newRanking[draggedItem]
    newRanking.splice(draggedItem, 1)
    newRanking.splice(index, 0, item)
    setRanking(newRanking)
    setDraggedItem(index)
  }
  
  const handleDragEnd = () => {
    setDraggedItem(null)
  }
  
  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= ranking.length) return
    const newRanking = [...ranking]
    const item = newRanking[from]
    newRanking.splice(from, 1)
    newRanking.splice(to, 0, item)
    setRanking(newRanking)
  }
  
  const handleSubmit = async () => {
    setIsSubmitting(true)
    setError('')
    
    const data = {
      nome,
      ranking: ranking.map((id, i) => ({ position: i + 1, item: id })),
      eventosAno,
      budget,
      logistica,
      duasNoites,
      menosCurtiu,
      superou,
      submittedAt: new Date().toISOString(),
    }
    
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      
      if (!res.ok) throw new Error('Erro ao enviar')
      
      setIsSubmitted(true)
    } catch (err) {
      setError('Erro ao enviar. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const canProceed = useCallback(() => {
    switch (step) {
      case 0: return nome.trim().length > 0
      case 1: return true // ranking always has values
      case 2: return eventosAno !== ''
      case 3: return budget !== ''
      case 4: return logistica !== ''
      case 5: return duasNoites !== ''
      case 6: return true // optional
      case 7: return true // optional
      default: return false
    }
  }, [step, nome, eventosAno, budget, logistica, duasNoites])
  
  const totalSteps = 8
  const progress = ((step + 1) / totalSteps) * 100
  
  if (isSubmitted) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-8xl mb-6">🏆</div>
          <h1 className="text-5xl font-bold text-gold mb-4">VALEU, CRIA!</h1>
          <p className="text-xl text-neutral-300 mb-8">
            Sua resposta foi registrada. Agora é só aguardar o BA13 mais épico de todos os tempos!
          </p>
          <div className="inline-block px-6 py-3 bg-gold/20 border border-gold/50 rounded-lg">
            <span className="text-gold font-semibold">BA13 - Em breve</span>
          </div>
        </div>
      </main>
    )
  }
  
  return (
    <main className="min-h-screen py-8 px-4">
      {/* Header */}
      <header className="text-center mb-8">
        <div className="inline-block mb-4">
          <h1 className="text-6xl md:text-8xl font-bold tracking-wider">
            <span className="shimmer">BA13</span>
          </h1>
          <p className="text-gold text-lg tracking-[0.3em] uppercase">Bocas Awards</p>
        </div>
        <p className="text-neutral-400 text-sm max-w-md mx-auto">
          Ajude a gente a construir o melhor BA de todos os tempos! Responda essa pesquisa rapidão.
        </p>
      </header>
      
      {/* Progress bar */}
      <div className="max-w-2xl mx-auto mb-8">
        <div className="flex justify-between text-xs text-neutral-500 mb-2">
          <span>Pergunta {step + 1} de {totalSteps}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-dark-lighter rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-gold-dark to-gold transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      
      {/* Form container */}
      <div className="max-w-2xl mx-auto">
        <div className="bg-dark-card border border-neutral-800 rounded-2xl p-6 md:p-8 gold-glow">
          
          {/* Step 0: Nome */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  Primeiro, quem é você? 👋
                </h2>
                <p className="text-neutral-400">Só pra gente saber quem tá respondendo (não precisa ser formal)</p>
              </div>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome ou apelido..."
                className="w-full px-4 py-4 bg-dark border border-neutral-700 rounded-xl text-white text-lg placeholder:text-neutral-600 focus:border-gold focus:outline-none transition-colors"
                autoFocus
              />
            </div>
          )}
          
          {/* Step 1: Ranking */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  O que você mais VALORIZA? 🎯
                </h2>
                <p className="text-neutral-400">Arraste para ordenar do mais importante (1) ao menos importante (6)</p>
              </div>
              <div className="space-y-3">
                {ranking.map((itemId, index) => {
                  const option = RANKING_OPTIONS.find(o => o.id === itemId)!
                  return (
                    <div
                      key={itemId}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                      className={`ranking-item ${draggedItem === index ? 'dragging' : ''}`}
                    >
                      <span className="w-8 h-8 flex items-center justify-center bg-gold/20 text-gold font-bold rounded-lg text-sm">
                        {index + 1}º
                      </span>
                      <span className="text-2xl">{option.emoji}</span>
                      <span className="flex-1 font-medium">{option.label}</span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => moveItem(index, index - 1)}
                          disabled={index === 0}
                          className="p-2 text-neutral-500 hover:text-gold disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => moveItem(index, index + 1)}
                          disabled={index === ranking.length - 1}
                          className="p-2 text-neutral-500 hover:text-gold disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          
          {/* Step 2: Eventos por ano */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  Quantos eventos por ano? 📅
                </h2>
                <p className="text-neutral-400">Escolha sua preferência</p>
              </div>
              <div className="space-y-3">
                {[
                  { value: 'apenas-ba', label: 'Só o BA no final do ano', desc: 'Evento único, mais concentrado' },
                  { value: 'ba-mais-um', label: 'BA + 1 evento no meio do ano', desc: 'Com família/mulheres' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                      eventosAno === opt.value 
                        ? 'bg-gold/10 border-gold' 
                        : 'bg-dark border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="eventos"
                      value={opt.value}
                      checked={eventosAno === opt.value}
                      onChange={(e) => setEventosAno(e.target.value)}
                      className="mt-1"
                    />
                    <div>
                      <div className="font-semibold">{opt.label}</div>
                      <div className="text-sm text-neutral-500">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Step 3: Budget */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  Budget pro BA13? 💰
                </h2>
                <p className="text-neutral-400">Quanto você está disposto a investir</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'ate-800', label: 'Até R$800' },
                  { value: '800-1200', label: 'R$800 - R$1.200' },
                  { value: '1200-1500', label: 'R$1.200 - R$1.500' },
                  { value: '1500-mais', label: 'R$1.500+' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-center p-4 rounded-xl border cursor-pointer transition-all text-center ${
                      budget === opt.value 
                        ? 'bg-gold/10 border-gold text-gold' 
                        : 'bg-dark border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="budget"
                      value={opt.value}
                      checked={budget === opt.value}
                      onChange={(e) => setBudget(e.target.value)}
                      className="sr-only"
                    />
                    <span className="font-semibold">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Step 4: Logística */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  E o transporte? 🚌
                </h2>
                <p className="text-neutral-400">Como você prefere chegar no evento</p>
              </div>
              <div className="space-y-3">
                {[
                  { value: 'busao', label: 'Prefiro ir de busão com a galera', emoji: '🚌' },
                  { value: 'carro', label: 'Prefiro ir de carro próprio', emoji: '🚗' },
                  { value: 'tanto-faz', label: 'Tanto faz', emoji: '🤷' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                      logistica === opt.value 
                        ? 'bg-gold/10 border-gold' 
                        : 'bg-dark border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="logistica"
                      value={opt.value}
                      checked={logistica === opt.value}
                      onChange={(e) => setLogistica(e.target.value)}
                      className="sr-only"
                    />
                    <span className="text-2xl">{opt.emoji}</span>
                    <span className="font-semibold">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Step 5: Duas noites */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  Duas noites? 🌙
                </h2>
                <p className="text-neutral-400">Sexta (welcome) + Sábado (evento principal)</p>
              </div>
              <div className="space-y-3">
                {[
                  { value: 'duas', label: 'Iria nas duas noites', emoji: '🔥' },
                  { value: 'sabado', label: 'Iria só no sábado', emoji: '1️⃣' },
                  { value: 'depende', label: 'Depende do preço', emoji: '💭' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                      duasNoites === opt.value 
                        ? 'bg-gold/10 border-gold' 
                        : 'bg-dark border-neutral-700 hover:border-neutral-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="duasNoites"
                      value={opt.value}
                      checked={duasNoites === opt.value}
                      onChange={(e) => setDuasNoites(e.target.value)}
                      className="sr-only"
                    />
                    <span className="text-2xl">{opt.emoji}</span>
                    <span className="font-semibold">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          
          {/* Step 6: O que menos curtiu */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  O que você MENOS curtiu? 👎
                </h2>
                <p className="text-neutral-400">Nas últimas edições, o que poderia ter sido melhor?</p>
              </div>
              <textarea
                value={menosCurtiu}
                onChange={(e) => setMenosCurtiu(e.target.value)}
                placeholder="Pode desabafar aqui... (opcional)"
                rows={4}
                className="w-full px-4 py-4 bg-dark border border-neutral-700 rounded-xl text-white placeholder:text-neutral-600 focus:border-gold focus:outline-none transition-colors resize-none"
              />
            </div>
          )}
          
          {/* Step 7: O que superaria */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gold mb-2">
                  O que te faria falar... 🤯
                </h2>
                <p className="text-neutral-400 text-xl italic">"Caralho, esse BA superou!"</p>
              </div>
              <textarea
                value={superou}
                onChange={(e) => setSuperou(e.target.value)}
                placeholder="Solta a ideia aqui... (opcional)"
                rows={4}
                className="w-full px-4 py-4 bg-dark border border-neutral-700 rounded-xl text-white placeholder:text-neutral-600 focus:border-gold focus:outline-none transition-colors resize-none"
              />
            </div>
          )}
          
          {/* Error message */}
          {error && (
            <div className="mt-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}
          
          {/* Navigation buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t border-neutral-800">
            <button
              onClick={() => setStep(s => s - 1)}
              disabled={step === 0}
              className="px-6 py-3 text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ← Voltar
            </button>
            
            {step < totalSteps - 1 ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={!canProceed()}
                className="px-8 py-3 bg-gold text-dark font-bold rounded-xl hover:bg-gold-light disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Próxima →
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-8 py-3 bg-gold text-dark font-bold rounded-xl hover:bg-gold-light disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Enviando...
                  </>
                ) : (
                  <>
                    Enviar 🚀
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="text-center mt-12 text-neutral-600 text-sm">
        <p>BA13 - Bocas Awards © 2026</p>
      </footer>
    </main>
  )
}
