'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Calendar, MoreVertical, Search, X } from 'lucide-react';
import {
  AppointmentItem,
  AppointmentStatus,
  filterAppointmentsByStatus,
} from '@/lib/booking';

interface AppointmentsViewProps {
  appointments: readonly AppointmentItem[];
  onUpdateStatus: (id: string, nextStatus: AppointmentStatus) => void;
  onOpenDetails: () => void;
}

const STATUS_TABS: readonly { id: AppointmentStatus; label: string }[] = [
  { id: 'waiting', label: 'Espera' },
  { id: 'scheduled', label: 'Agendados' },
  { id: 'canceled', label: 'Cancelados' },
];

export default function AppointmentsView({
  appointments,
  onUpdateStatus,
  onOpenDetails,
}: AppointmentsViewProps) {
  const [activeTab, setActiveTab] = useState<AppointmentStatus>('scheduled');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<AppointmentItem | null>(
    null
  );

  const filtered = filterAppointmentsByStatus(
    appointments,
    activeTab,
    searchQuery
  );

  const getStatusBadge = (status: AppointmentStatus) => {
    if (status === 'waiting') {
      return {
        label: 'Em Espera',
        classes: 'bg-[#FEF3C7] text-[#B45309]',
      };
    }
    if (status === 'canceled') {
      return {
        label: 'Cancelado',
        classes: 'bg-[#FEE2E2] text-[#B91C1C]',
      };
    }
    return {
      label: 'Agendado',
      classes: 'bg-[#E7F8F0] text-[#057A55]',
    };
  };

  return (
    <div className="w-full pb-24 lg:pb-10">
      {/* Header */}
      <div className="bg-white lg:rounded-[24px] lg:border lg:border-[#E5E7EB] overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-6 pb-3">
          <h1 className="font-display text-[22px] sm:text-[26px] font-bold text-[#111827]">
            Agendados
          </h1>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSearch((prev) => !prev)}
              aria-label="Pesquisar agendamentos"
              aria-expanded={showSearch}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label="Novo agendamento"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="px-5 pb-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 h-11">
              <Search className="w-4 h-4 text-[#6B7280]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por serviço, especialista ou endereço"
                aria-label="Filtrar agendamentos"
                className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none"
              />
            </div>
          </div>
        )}

        {/* 3-Tab Bar: Espera | Agendados | Cancelados */}
        <div
          role="tablist"
          aria-label="Status dos agendamentos"
          className="grid grid-cols-3 border-b border-[#E5E7EB]"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[46px] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E5AF2] ${
                  isActive
                    ? 'text-[#1E5AF2]'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-4 right-4 h-[2.5px] rounded-full bg-[#1E5AF2]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Appointments Grid */}
      <div className="px-4 sm:px-5 lg:px-0 mt-5">
        {filtered.length === 0 ? (
          <div className="rounded-[18px] bg-white border border-[#E5E7EB] p-8 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF4FF] text-[#1E5AF2] flex items-center justify-center mx-auto">
              <Calendar className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold text-[#111827]">
              Nenhum item nesta aba
            </h2>
            <p className="mt-1 text-xs text-[#6B7280] max-w-xs mx-auto">
              Agende um novo corte ou tratamento para acompanhar seus horários
              por aqui.
            </p>
            <button
              type="button"
              onClick={onOpenDetails}
              className="mt-4 h-11 px-5 rounded-xl bg-[#1E5AF2] text-sm font-semibold text-white hover:bg-[#194ED6] transition-colors cursor-pointer"
            >
              Agendar Novo Corte
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const badge = getStatusBadge(item.status);
              return (
                <div key={item.id} className="flex flex-col gap-3">
                  <article className="rounded-[18px] bg-white border border-[#E5E7EB] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs tabular-nums">
                        <span className="font-medium text-[#374151]">
                          {item.dateLabel}
                        </span>
                        <span className="text-[#9CA3AF]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#9CA3AF]">{item.timeLabel}</span>
                      </div>

                      <span
                        className={`rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <h2 className="mt-3 text-sm font-semibold text-[#1E5AF2]">
                      Informações do Agendamento
                    </h2>

                    <div className="mt-3 flex items-start gap-3.5">
                      <div className="w-20 h-24 rounded-[14px] overflow-hidden shrink-0 bg-[#E5E7EB]">
                        <Image
                          src={item.imageSrc}
                          alt={item.title}
                          width={96}
                          height={112}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-[15px] font-bold text-[#111827] truncate">
                          {item.clientName}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6B7280] leading-snug">
                          {item.address}
                        </p>
                        <span className="mt-2 block text-xs font-semibold text-[#1E5AF2]">
                          Serviços:
                        </span>
                        <p className="mt-0.5 text-xs text-[#4B5563] leading-snug">
                          {item.servicesLabel}
                        </p>
                      </div>
                    </div>
                  </article>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="w-full h-11 rounded-[12px] border border-[#1E5AF2] bg-white text-[#1E5AF2] text-sm font-semibold hover:bg-[#EEF4FF] active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5AF2]"
                  >
                    Detalhes do Agendamento
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Appointment Action Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apt-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#E5E7EB]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="apt-modal-title"
                  className="font-display text-lg font-bold text-[#111827]"
                >
                  {selectedItem.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
                  {selectedItem.dateLabel} · {selectedItem.timeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Fechar detalhes do agendamento"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-sm text-[#374151]">
              <p>
                <strong className="text-[#111827]">Cliente:</strong>{' '}
                {selectedItem.clientName}
              </p>
              <p>
                <strong className="text-[#111827]">Especialista:</strong>{' '}
                {selectedItem.specialistName}
              </p>
              <p>
                <strong className="text-[#111827]">Serviços:</strong>{' '}
                {selectedItem.servicesLabel}
              </p>
              <p>
                <strong className="text-[#111827]">Local:</strong>{' '}
                {selectedItem.address}
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  onOpenDetails();
                }}
                className="flex-1 h-11 rounded-xl bg-[#1E5AF2] text-sm font-semibold text-white hover:bg-[#194ED6] cursor-pointer"
              >
                Reagendar
              </button>

              {selectedItem.status !== 'canceled' ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(selectedItem.id, 'canceled');
                    setSelectedItem(null);
                  }}
                  className="flex-1 h-11 rounded-xl border border-[#DC2626] text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  Cancelar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(selectedItem.id, 'scheduled');
                    setSelectedItem(null);
                  }}
                  className="flex-1 h-11 rounded-xl border border-[#057A55] text-sm font-semibold text-[#057A55] hover:bg-[#ECFDF5] cursor-pointer"
                >
                  Reativar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
