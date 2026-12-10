'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Calendar, MessageCirclePlus, Search, Send } from 'lucide-react';
import { useNextCutStore } from '@/components/NextCutStoreProvider';

interface MessagesViewProps {
  onOpenDetails: () => void;
  onOpenReservation: () => void;
}

const QUICK_REPLIES_USER = [
  'Estou a caminho da barbearia!',
  'Chego em 10 minutinhos.',
  'Pode manter o degradê navalhado.',
  'Confirmado! Obrigado.',
];

const QUICK_REPLIES_SHOP = [
  'Tudo certo! Sua cadeira está reservada.',
  'Pode vir tranquilo, já estamos te aguardando.',
  'Obrigado pela avaliação e preferência!',
];

export default function MessagesView({
  onOpenDetails,
  onOpenReservation,
}: MessagesViewProps) {
  const {
    db,
    activeThreadId,
    setActiveThreadId,
    startBarberThread,
    sendChatMessage,
    markThreadRead,
  } = useNextCutStore();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threadSearch, setThreadSearch] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [senderMode, setSenderMode] = useState<'user' | 'shop'>('user');

  const visibleThreads = db.chatThreads.filter((th) => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      th.participantName.toLowerCase().includes(q) ||
      th.shopName.toLowerCase().includes(q) ||
      th.roleLabel.toLowerCase().includes(q)
    );
  });

  const activeThread =
    (activeThreadId
      ? db.chatThreads.find((t) => t.id === activeThreadId)
      : undefined) ??
    (selectedThreadId
      ? db.chatThreads.find((t) => t.id === selectedThreadId)
      : undefined) ??
    db.chatThreads[0];

  const handleSelectThread = async (threadId: string) => {
    setSelectedThreadId(threadId);
    setActiveThreadId(threadId);
    await markThreadRead(threadId);
  };

  const handleStartBarberChat = async (barberId: string) => {
    const id = await startBarberThread(barberId);
    if (id) {
      setSelectedThreadId(id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !chatDraft.trim()) return;
    const text = chatDraft.trim();
    setChatDraft('');
    await sendChatMessage(activeThread.id, text, senderMode);
  };

  const handleQuickReply = async (text: string) => {
    if (!activeThread) return;
    await sendChatMessage(activeThread.id, text, senderMode);
  };

  const quickReplies =
    senderMode === 'user' ? QUICK_REPLIES_USER : QUICK_REPLIES_SHOP;

  return (
    <section
      aria-label="Central de Mensagens"
      className="px-4 sm:px-5 lg:px-0 pt-5 pb-24 lg:pb-10"
    >
      <div className="rounded-[24px] bg-white border border-[#E5E7EB] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left: Conversation Threads List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col bg-[#F8FAFC]">
          <div className="p-4 border-b border-[#E5E7EB] bg-white space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-lg font-bold text-[#141E6B]">
                Mensagens
              </h1>
              <button
                type="button"
                onClick={onOpenReservation}
                className="text-xs font-semibold text-[#1E5AF2] hover:underline cursor-pointer"
              >
                Ver Reserva
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={threadSearch}
                onChange={(e) => setThreadSearch(e.target.value)}
                placeholder="Buscar barbeiro ou unidade..."
                aria-label="Buscar conversas"
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#1E5AF2]"
              />
            </div>

            {db.barbers.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  Iniciar conversa com barbeiro
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {db.barbers.slice(0, 6).map((barber) => (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => void handleStartBarberChat(barber.id)}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#EEF4FF] hover:bg-[#DBEAFE] text-[11px] font-semibold text-[#1E5AF2] cursor-pointer"
                    >
                      <MessageCirclePlus className="w-3 h-3" />
                      <span>{barber.shortName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="divide-y divide-[#E5E7EB] overflow-y-auto flex-1">
            {visibleThreads.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-bold text-[#111827]">
                  Nenhuma conversa ativa ainda
                </p>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  {db.barbers.length === 0
                    ? 'Cadastre barbeiros no Painel SaaS para liberar o chat direto com a equipe.'
                    : 'Escolha um barbeiro acima ou abra um perfil em Reservas para conversar.'}
                </p>
              </div>
            ) : (
              visibleThreads.map((th) => {
                const selected = th.id === activeThread?.id;
                const lastMsg = th.messages[th.messages.length - 1];
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => void handleSelectThread(th.id)}
                    className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      selected ? 'bg-[#EEF4FF]' : 'bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-[#E5E7EB] bg-white">
                      <Image
                        src={th.avatarSrc}
                        alt={th.participantName}
                        width={44}
                        height={44}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#111827] truncate">
                          {th.participantName}
                        </span>
                        {th.unreadCount > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1E5AF2] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {th.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-[#1E5AF2] truncate">
                        {th.shopName}
                      </p>
                      {lastMsg && (
                        <p className="text-xs text-[#64748B] truncate mt-0.5">
                          {lastMsg.text}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Active Chat Conversation */}
        {activeThread ? (
          <div className="lg:col-span-8 flex flex-col bg-white">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-[#E5E7EB]">
                  <Image
                    src={activeThread.avatarSrc}
                    alt={activeThread.participantName}
                    width={40}
                    height={40}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-[#111827] truncate">
                    {activeThread.participantName}
                  </h2>
                  <p className="text-xs text-[#64748B] truncate">
                    {activeThread.roleLabel} ·{' '}
                    {activeThread.online
                      ? 'Disponível agora'
                      : 'Atendimento agendado'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenDetails}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#141E6B] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Novo Horário
              </button>
            </div>

            {activeThread.bookingContextLabel && (
              <div className="px-5 py-2.5 bg-[#F8FAFC] border-b border-[#E5E7EB] flex items-center gap-2 text-xs text-[#475569]">
                <Calendar className="w-3.5 h-3.5 text-[#1E5AF2] shrink-0" />
                <span className="truncate">
                  Contexto: {activeThread.bookingContextLabel}
                </span>
              </div>
            )}

            <div className="flex-1 p-5 space-y-3 bg-[#F9FAFB] overflow-y-auto min-h-[260px]">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="mb-0.5 text-[10px] font-semibold text-[#94A3B8]">
                    {msg.sender === 'user' ? 'Cliente' : activeThread.participantName}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                      msg.sender === 'user'
                        ? 'bg-[#1E5AF2] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#111827]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="mt-1 text-[11px] text-[#9CA3AF] tabular-nums">
                    {msg.timeLabel}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick Replies & Sender Switcher */}
            <div className="px-4 py-2.5 border-t border-[#F1F5F9] space-y-2 bg-white">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#64748B]">
                  Enviar como:
                </span>
                <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 border border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setSenderMode('user')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      senderMode === 'user'
                        ? 'bg-[#1E5AF2] text-white'
                        : 'text-[#475569]'
                    }`}
                  >
                    Cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => setSenderMode('shop')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      senderMode === 'shop'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#475569]'
                    }`}
                  >
                    Barbearia
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => void handleQuickReply(qr)}
                    className="h-8 px-3 rounded-lg bg-[#EEF4FF] hover:bg-[#DBEAFE] text-[#1E5AF2] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2"
            >
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={
                  senderMode === 'user'
                    ? `Mensagem para ${activeThread.participantName}...`
                    : `Responder como ${activeThread.participantName}...`
                }
                aria-label="Escreva uma mensagem"
                className="flex-1 h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-sm text-[#111827] outline-none focus:border-[#1E5AF2]"
              />
              <button
                type="submit"
                aria-label="Enviar mensagem"
                className="w-11 h-11 rounded-xl bg-[#1E5AF2] text-white flex items-center justify-center hover:bg-[#194ED6] cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-8 flex flex-col items-center justify-center p-8 text-center bg-white space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center">
              <MessageCirclePlus className="w-7 h-7" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Central de Conversas Zerada
              </h2>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {db.barbers.length === 0
                  ? 'Cadastre barbeiros no Painel SaaS primeiro ou agende um corte para habilitar conversas em tempo real entre cliente e barbearia.'
                  : 'Clique em qualquer barbeiro na barra lateral para abrir uma conversa bidirecional com histórico e respostas rápidas.'}
              </p>
            </div>
            {db.barbers.length > 0 ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {db.barbers.map((barber) => (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => void handleStartBarberChat(barber.id)}
                    className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold hover:bg-[#194ED6] cursor-pointer"
                  >
                    Conversar com {barber.name}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenDetails}
                className="h-10 px-4 rounded-xl bg-[#1E5AF2] text-white text-xs font-semibold hover:bg-[#194ED6] cursor-pointer"
              >
                Ver Barbearia &amp; Agendar
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
