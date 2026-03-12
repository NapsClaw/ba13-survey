'use client';

import { useState, useEffect, useMemo } from 'react';

interface SurveyResponse {
  id: number;
  answers: {
    nome: string;
    ranking: { position: number; item: string }[];
    eventosAno: string;
    budget: string;
    logistica: string;
    duasNoites: string;
    menosCurtiu: string;
    superou: string;
    submittedAt: string;
  };
  created_at: string;
}

const RANKING_LABELS: Record<string, string> = {
  'festa': '🎉 Festa/DJ',
  'jogos': '🎮 Jogos/Gincanas',
  'cerimonia': '🏆 Cerimônia de premiação',
  'kit': '👕 Kit (camisa, brindes)',
  'local': '🏠 Local/Estrutura',
  'surpresa': '🎁 Atrações surpresa',
};

const BUDGET_LABELS: Record<string, string> = {
  'ate-800': 'Até R$800',
  '800-1200': 'R$800 - R$1.200',
  '1200-1500': 'R$1.200 - R$1.500',
  '1500-mais': 'R$1.500+',
};

const EVENTOS_LABELS: Record<string, string> = {
  'apenas-ba': 'Só o BA',
  'ba-mais-um': 'BA + evento meio do ano',
};

const LOGISTICA_LABELS: Record<string, string> = {
  'busao': '🚌 Busão',
  'carro': '🚗 Carro próprio',
  'tanto-faz': '🤷 Tanto faz',
};

const NOITES_LABELS: Record<string, string> = {
  'duas': '🔥 Duas noites',
  'sabado': '1️⃣ Só sábado',
  'depende': '💭 Depende do preço',
};

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<'dashboard' | 'individual' | 'kanban'>('dashboard');
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponse | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const authenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/responses', {
        headers: { 'x-admin-password': password }
      });
      
      if (res.ok) {
        const data = await res.json();
        setResponses(data.responses || []);
        setIsAuthenticated(true);
        localStorage.setItem('adminPassword', password);
      } else {
        setError('Senha incorreta');
      }
    } catch (err) {
      setError('Erro ao conectar');
    }
    setLoading(false);
  };

  const fetchResponses = async () => {
    const savedPassword = localStorage.getItem('adminPassword') || password;
    try {
      const res = await fetch('/api/responses', {
        headers: { 'x-admin-password': savedPassword }
      });
      if (res.ok) {
        const data = await res.json();
        setResponses(data.responses || []);
      }
    } catch (err) {
      console.error('Error fetching:', err);
    }
  };

  const deleteResponse = async (id: number) => {
    if (!confirm('Tem certeza que deseja deletar esta resposta?')) return;
    
    const savedPassword = localStorage.getItem('adminPassword') || password;
    try {
      const res = await fetch('/api/responses', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': savedPassword
        },
        body: JSON.stringify({ id })
      });
      
      if (res.ok) {
        setResponses(responses.filter(r => r.id !== id));
        if (selectedResponse?.id === id) setSelectedResponse(null);
      }
    } catch (err) {
      console.error('Error deleting:', err);
    }
  };

  useEffect(() => {
    const savedPassword = localStorage.getItem('adminPassword');
    if (savedPassword) {
      setPassword(savedPassword);
      fetch('/api/responses', {
        headers: { 'x-admin-password': savedPassword }
      }).then(res => {
        if (res.ok) {
          res.json().then(data => {
            setResponses(data.responses || []);
            setIsAuthenticated(true);
          });
        }
      });
    }
  }, []);

  // Dashboard calculations
  const stats = useMemo(() => {
    if (responses.length === 0) return null;

    // Ranking aggregation
    const rankingScores: Record<string, number[]> = {};
    Object.keys(RANKING_LABELS).forEach(k => rankingScores[k] = []);
    
    responses.forEach(r => {
      r.answers.ranking?.forEach(rank => {
        if (rankingScores[rank.item]) {
          rankingScores[rank.item].push(rank.position);
        }
      });
    });

    const rankingAvg = Object.entries(rankingScores)
      .map(([item, positions]) => ({
        item,
        label: RANKING_LABELS[item],
        avg: positions.length > 0 ? positions.reduce((a, b) => a + b, 0) / positions.length : 0,
        count: positions.length
      }))
      .sort((a, b) => a.avg - b.avg);

    // Count distributions
    const countByField = (field: keyof SurveyResponse['answers']) => {
      const counts: Record<string, number> = {};
      responses.forEach(r => {
        const value = r.answers[field] as string;
        if (value) counts[value] = (counts[value] || 0) + 1;
      });
      return counts;
    };

    return {
      total: responses.length,
      rankingAvg,
      budget: countByField('budget'),
      eventosAno: countByField('eventosAno'),
      logistica: countByField('logistica'),
      duasNoites: countByField('duasNoites'),
      comments: {
        menosCurtiu: responses.filter(r => r.answers.menosCurtiu?.trim()).map(r => ({ nome: r.answers.nome, text: r.answers.menosCurtiu })),
        superou: responses.filter(r => r.answers.superou?.trim()).map(r => ({ nome: r.answers.nome, text: r.answers.superou })),
      }
    };
  }, [responses]);

  const filteredResponses = useMemo(() => {
    if (!searchTerm) return responses;
    const term = searchTerm.toLowerCase();
    return responses.filter(r => 
      r.answers.nome?.toLowerCase().includes(term) ||
      r.answers.menosCurtiu?.toLowerCase().includes(term) ||
      r.answers.superou?.toLowerCase().includes(term)
    );
  }, [responses, searchTerm]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-gray-800 p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-700">
          <div className="text-center mb-6">
            <div className="text-6xl mb-4">🏆</div>
            <h1 className="text-3xl font-bold text-yellow-500">BA13 Admin</h1>
            <p className="text-gray-400 mt-2">Acesso restrito</p>
          </div>
          <form onSubmit={authenticate}>
            <div className="mb-4">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500"
                placeholder="Digite a senha"
              />
            </div>
            {error && <p className="text-red-400 mb-4 text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-500 text-gray-900 py-4 rounded-xl font-bold hover:bg-yellow-400 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Verificando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const BarChart = ({ data, labels, color = 'yellow' }: { data: Record<string, number>; labels: Record<string, string>; color?: string }) => {
    const max = Math.max(...Object.values(data), 1);
    const colors: Record<string, string> = {
      yellow: 'bg-yellow-500',
      blue: 'bg-blue-500',
      green: 'bg-green-500',
      purple: 'bg-purple-500',
    };
    return (
      <div className="space-y-2">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="flex items-center gap-3">
            <div className="w-32 text-sm text-gray-400 truncate">{labels[key] || key}</div>
            <div className="flex-1 h-8 bg-gray-700 rounded-lg overflow-hidden">
              <div 
                className={`h-full ${colors[color]} transition-all`}
                style={{ width: `${(value / max) * 100}%` }}
              />
            </div>
            <div className="w-12 text-right font-bold text-white">{value}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-4xl">🏆</span>
              <div>
                <h1 className="text-2xl font-bold text-yellow-500">BA13 Admin</h1>
                <p className="text-sm text-gray-400">{responses.length} respostas</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView('dashboard')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${view === 'dashboard' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                📊 Dashboard
              </button>
              <button
                onClick={() => setView('individual')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${view === 'individual' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                📋 Respostas
              </button>
              <button
                onClick={() => setView('kanban')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${view === 'kanban' ? 'bg-yellow-500 text-gray-900' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                📌 Kanban
              </button>
              <button
                onClick={fetchResponses}
                className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
                title="Atualizar"
              >
                🔄
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('adminPassword');
                  setIsAuthenticated(false);
                  setPassword('');
                }}
                className="p-2 bg-gray-700 hover:bg-red-600 rounded-lg"
                title="Sair"
              >
                🚪
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {view === 'dashboard' && stats && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <div className="text-4xl mb-2">📝</div>
                <div className="text-3xl font-bold text-yellow-500">{stats.total}</div>
                <div className="text-gray-400">Respostas</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <div className="text-4xl mb-2">💬</div>
                <div className="text-3xl font-bold text-blue-500">{stats.comments.menosCurtiu.length}</div>
                <div className="text-gray-400">Críticas</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <div className="text-4xl mb-2">💡</div>
                <div className="text-3xl font-bold text-green-500">{stats.comments.superou.length}</div>
                <div className="text-gray-400">Sugestões</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <div className="text-4xl mb-2">🔥</div>
                <div className="text-3xl font-bold text-purple-500">
                  {stats.duasNoites['duas'] || 0}
                </div>
                <div className="text-gray-400">Querem 2 noites</div>
              </div>
            </div>

            {/* Ranking */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                🎯 Ranking de Prioridades <span className="text-sm font-normal text-gray-400">(menor = mais importante)</span>
              </h2>
              <div className="space-y-3">
                {stats.rankingAvg.map((item, idx) => (
                  <div key={item.item} className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${idx === 0 ? 'bg-yellow-500 text-gray-900' : idx === 1 ? 'bg-gray-400 text-gray-900' : idx === 2 ? 'bg-orange-600' : 'bg-gray-700'}`}>
                      {idx + 1}º
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">{item.label}</div>
                      <div className="text-sm text-gray-400">Média: {item.avg.toFixed(2)} ({item.count} votos)</div>
                    </div>
                    <div className="w-48 h-4 bg-gray-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-yellow-500"
                        style={{ width: `${((7 - item.avg) / 6) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">💰 Budget</h2>
                <BarChart data={stats.budget} labels={BUDGET_LABELS} color="green" />
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">📅 Eventos por Ano</h2>
                <BarChart data={stats.eventosAno} labels={EVENTOS_LABELS} color="blue" />
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">🚌 Transporte</h2>
                <BarChart data={stats.logistica} labels={LOGISTICA_LABELS} color="purple" />
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">🌙 Duas Noites</h2>
                <BarChart data={stats.duasNoites} labels={NOITES_LABELS} color="yellow" />
              </div>
            </div>

            {/* Comments */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">👎 O que Menos Curtiram</h2>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {stats.comments.menosCurtiu.length === 0 ? (
                    <p className="text-gray-500 italic">Nenhum comentário ainda</p>
                  ) : stats.comments.menosCurtiu.map((c, i) => (
                    <div key={i} className="bg-gray-700/50 rounded-lg p-3">
                      <div className="text-sm text-yellow-500 mb-1">{c.nome}</div>
                      <div className="text-gray-300">{c.text}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold mb-4">🤯 O que Faria Superar</h2>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {stats.comments.superou.length === 0 ? (
                    <p className="text-gray-500 italic">Nenhuma sugestão ainda</p>
                  ) : stats.comments.superou.map((c, i) => (
                    <div key={i} className="bg-gray-700/50 rounded-lg p-3">
                      <div className="text-sm text-yellow-500 mb-1">{c.nome}</div>
                      <div className="text-gray-300">{c.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'individual' && (
          <div className="flex gap-6">
            {/* List */}
            <div className="w-80 flex-shrink-0">
              <div className="mb-4">
                <input
                  type="text"
                  placeholder="Buscar por nome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500"
                />
              </div>
              <div className="space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto">
                {filteredResponses.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">Nenhuma resposta encontrada</p>
                ) : filteredResponses.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedResponse(r)}
                    className={`w-full text-left p-4 rounded-lg border transition-colors ${selectedResponse?.id === r.id ? 'bg-yellow-500/20 border-yellow-500' : 'bg-gray-800 border-gray-700 hover:border-gray-600'}`}
                  >
                    <div className="font-medium">{r.answers.nome || 'Sem nome'}</div>
                    <div className="text-sm text-gray-400">
                      {new Date(r.created_at).toLocaleDateString('pt-BR')} às {new Date(r.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Detail */}
            <div className="flex-1">
              {selectedResponse ? (
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-yellow-500">{selectedResponse.answers.nome}</h2>
                      <p className="text-gray-400">
                        Respondido em {new Date(selectedResponse.created_at).toLocaleDateString('pt-BR')} às {new Date(selectedResponse.created_at).toLocaleTimeString('pt-BR')}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteResponse(selectedResponse.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium"
                    >
                      🗑️ Deletar
                    </button>
                  </div>

                  <div className="space-y-6">
                    {/* Ranking */}
                    <div>
                      <h3 className="text-lg font-medium mb-3">🎯 Ranking de Prioridades</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedResponse.answers.ranking?.map((r) => (
                          <div key={r.item} className="flex items-center gap-2 bg-gray-700/50 rounded-lg p-2">
                            <span className="w-6 h-6 bg-yellow-500 text-gray-900 rounded-full flex items-center justify-center text-sm font-bold">{r.position}</span>
                            <span>{RANKING_LABELS[r.item]}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Other answers */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-gray-400 text-sm">Eventos por ano</div>
                        <div className="font-medium">{EVENTOS_LABELS[selectedResponse.answers.eventosAno] || '-'}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Budget</div>
                        <div className="font-medium">{BUDGET_LABELS[selectedResponse.answers.budget] || '-'}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Transporte</div>
                        <div className="font-medium">{LOGISTICA_LABELS[selectedResponse.answers.logistica] || '-'}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">Duas noites</div>
                        <div className="font-medium">{NOITES_LABELS[selectedResponse.answers.duasNoites] || '-'}</div>
                      </div>
                    </div>

                    {/* Comments */}
                    {selectedResponse.answers.menosCurtiu && (
                      <div>
                        <div className="text-gray-400 text-sm mb-1">👎 O que menos curtiu</div>
                        <div className="bg-gray-700/50 rounded-lg p-3">{selectedResponse.answers.menosCurtiu}</div>
                      </div>
                    )}
                    {selectedResponse.answers.superou && (
                      <div>
                        <div className="text-gray-400 text-sm mb-1">🤯 O que faria superar</div>
                        <div className="bg-gray-700/50 rounded-lg p-3">{selectedResponse.answers.superou}</div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
                  <div className="text-6xl mb-4">👈</div>
                  <p className="text-gray-400">Selecione uma resposta para ver os detalhes</p>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'kanban' && (
          <div className="space-y-6">
            <div className="flex gap-4 overflow-x-auto pb-4">
              {/* Budget Kanban */}
              {Object.entries(BUDGET_LABELS).map(([key, label]) => {
                const columnResponses = responses.filter(r => r.answers.budget === key);
                return (
                  <div key={key} className="flex-shrink-0 w-72 bg-gray-800 rounded-xl border border-gray-700">
                    <div className="p-4 border-b border-gray-700">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-yellow-500">{label}</h3>
                        <span className="bg-yellow-500/20 text-yellow-500 px-2 py-1 rounded-full text-sm font-bold">
                          {columnResponses.length}
                        </span>
                      </div>
                    </div>
                    <div className="p-2 space-y-2 max-h-[60vh] overflow-y-auto">
                      {columnResponses.length === 0 ? (
                        <p className="text-gray-500 text-center py-4 text-sm">Nenhuma resposta</p>
                      ) : columnResponses.map(r => (
                        <div 
                          key={r.id} 
                          className="bg-gray-700/50 rounded-lg p-3 hover:bg-gray-700 transition-colors cursor-pointer"
                          onClick={() => { setSelectedResponse(r); setView('individual'); }}
                        >
                          <div className="font-medium text-white mb-2">{r.answers.nome || 'Sem nome'}</div>
                          <div className="flex flex-wrap gap-1 mb-2">
                            <span className="text-xs bg-gray-600 px-2 py-0.5 rounded">
                              {LOGISTICA_LABELS[r.answers.logistica]?.split(' ')[0] || '?'}
                            </span>
                            <span className="text-xs bg-gray-600 px-2 py-0.5 rounded">
                              {NOITES_LABELS[r.answers.duasNoites]?.split(' ')[0] || '?'}
                            </span>
                          </div>
                          {r.answers.ranking && r.answers.ranking.length > 0 && (
                            <div className="text-xs text-gray-400">
                              Top 1: {RANKING_LABELS[r.answers.ranking.find(x => x.position === 1)?.item || ''] || '-'}
                            </div>
                          )}
                          <div className="text-xs text-gray-500 mt-2">
                            {new Date(r.created_at).toLocaleDateString('pt-BR')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Kanban by Noites */}
            <h2 className="text-xl font-bold text-yellow-500 mt-8">🌙 Por Preferência de Noites</h2>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {Object.entries(NOITES_LABELS).map(([key, label]) => {
                const columnResponses = responses.filter(r => r.answers.duasNoites === key);
                return (
                  <div key={key} className="flex-shrink-0 w-72 bg-gray-800 rounded-xl border border-gray-700">
                    <div className="p-4 border-b border-gray-700">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-purple-400">{label}</h3>
                        <span className="bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full text-sm font-bold">
                          {columnResponses.length}
                        </span>
                      </div>
                    </div>
                    <div className="p-2 space-y-2 max-h-[40vh] overflow-y-auto">
                      {columnResponses.length === 0 ? (
                        <p className="text-gray-500 text-center py-4 text-sm">Nenhuma resposta</p>
                      ) : columnResponses.map(r => (
                        <div 
                          key={r.id} 
                          className="bg-gray-700/50 rounded-lg p-3 hover:bg-gray-700 transition-colors cursor-pointer"
                          onClick={() => { setSelectedResponse(r); setView('individual'); }}
                        >
                          <div className="font-medium text-white">{r.answers.nome || 'Sem nome'}</div>
                          <div className="text-xs text-gray-400 mt-1">{BUDGET_LABELS[r.answers.budget] || '-'}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'dashboard' && !stats && (
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-xl text-gray-400">Nenhuma resposta ainda</p>
            <p className="text-gray-500 mt-2">Compartilhe o link da pesquisa para começar a coletar dados</p>
          </div>
        )}
      </main>
    </div>
  );
}
