'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { AppointmentStatus } from '@/lib/booking';
import { getNextCutRepository } from '@/lib/nextcut-repository';
import { createInitialSeedState } from '@/lib/saas';
import type {
  BarberShiftStatus,
  BookingDraftPreselection,
  CreateUnifiedBookingInput,
  NextCutDatabaseState,
  ReservationStage,
  SaasSectionId,
  ShopSettingsInput,
  TransactionStatus,
  UpsertBarberInput,
  UpsertClientInput,
  UpsertCouponInput,
  UpsertServiceInput,
  WorkspaceMode,
} from '@/types/domain';

interface NextCutStoreContextValue {
  db: NextCutDatabaseState;
  isHydrated: boolean;
  isSyncing: boolean;
  syncError: string | null;
  dataSourceMode: 'local' | 'api';
  workspaceMode: WorkspaceMode;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  saasSection: SaasSectionId;
  setSaasSection: (section: SaasSectionId) => void;
  bookingDraft: BookingDraftPreselection;
  setBookingDraft: (draft: BookingDraftPreselection) => void;
  activeThreadId: string | null;
  setActiveThreadId: (threadId: string | null) => void;
  clearSyncError: () => void;
  updateShopSettings: (input: ShopSettingsInput) => Promise<boolean>;
  createBooking: (input: CreateUnifiedBookingInput) => Promise<boolean>;
  updateReservationStage: (nextStage?: ReservationStage) => Promise<boolean>;
  cancelActiveReservation: () => Promise<boolean>;
  promoteAppointmentToChair: (appointmentId: string) => Promise<boolean>;
  deleteAppointment: (appointmentId: string) => Promise<boolean>;
  submitReview: (
    reservationId: string,
    rating: number,
    tags: readonly string[],
    comment: string
  ) => Promise<boolean>;
  toggleAppointmentReminder: (appointmentId: string) => Promise<boolean>;
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus
  ) => Promise<boolean>;
  upsertService: (input: UpsertServiceInput) => Promise<boolean>;
  toggleServiceActive: (serviceId: string) => Promise<boolean>;
  deleteService: (serviceId: string) => Promise<boolean>;
  upsertCoupon: (input: UpsertCouponInput) => Promise<boolean>;
  toggleCouponActive: (couponId: string) => Promise<boolean>;
  deleteCoupon: (couponId: string) => Promise<boolean>;
  upsertClient: (input: UpsertClientInput) => Promise<boolean>;
  deleteClient: (clientId: string) => Promise<boolean>;
  upsertBarber: (input: UpsertBarberInput) => Promise<boolean>;
  updateBarberStatus: (
    barberId: string,
    status: BarberShiftStatus
  ) => Promise<boolean>;
  deleteBarber: (barberId: string) => Promise<boolean>;
  toggleTimeSlotLock: (time: string) => Promise<boolean>;
  updateTransactionStatus: (
    transactionId: string,
    status: TransactionStatus
  ) => Promise<boolean>;
  deleteTransaction: (transactionId: string) => Promise<boolean>;
  startBarberThread: (
    barberId: string,
    contextLabel?: string
  ) => Promise<string>;
  sendChatMessage: (
    threadId: string,
    text: string,
    sender?: 'user' | 'shop'
  ) => Promise<boolean>;
  markThreadRead: (threadId: string) => Promise<boolean>;
  markAllNotificationsRead: () => Promise<boolean>;
  clearNotifications: () => Promise<boolean>;
  resetDemoState: () => Promise<boolean>;
  loadDemoData: () => Promise<boolean>;
  importDatabaseState: (state: NextCutDatabaseState) => Promise<boolean>;
}

const NextCutStoreContext = createContext<NextCutStoreContextValue | null>(
  null
);

export function NextCutStoreProvider({
  children,
  initialWorkspaceMode = 'client',
  isAuthenticated = false,
}: {
  children: React.ReactNode;
  initialWorkspaceMode?: WorkspaceMode;
  isAuthenticated?: boolean;
}) {
  const repo = useMemo(() => getNextCutRepository(), []);
  const [db, setDb] = useState<NextCutDatabaseState>(() =>
    createInitialSeedState()
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [workspaceMode, setWorkspaceMode] =
    useState<WorkspaceMode>(initialWorkspaceMode);
  const [saasSection, setSaasSection] = useState<SaasSectionId>('overview');
  const [bookingDraft, setBookingDraft] = useState<BookingDraftPreselection>({
    serviceIds: [],
    specialistId: undefined,
    step: 'book',
  });
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    // In API mode the backend requires auth; skip bootstrap until logged in.
    if (repo.mode === 'api' && !isAuthenticated) {
      setDb(createInitialSeedState());
      setSyncError(null);
      setIsHydrated(true);
      return () => {
        active = false;
      };
    }

    setIsHydrated(false);
    repo
      .loadState()
      .then((loaded) => {
        if (!active) return;
        setDb(loaded);
        setIsHydrated(true);
      })
      .catch((err) => {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : 'Falha ao carregar os dados.';
        // Ignore auth bootstrap errors when session is missing/expired.
        if (repo.mode === 'api' && /\(401\)|UNAUTHORIZED|Missing Bearer token/i.test(message)) {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('nextcut_access_token');
            window.dispatchEvent(new Event('nextcut:unauthorized'));
          }
          setSyncError(isAuthenticated ? 'Sua sess?o expirou. Fa?a login novamente.' : null);
          setIsHydrated(true);
          return;
        }
        setSyncError(message);
        setIsHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [repo, isAuthenticated]);

  const runMutation = useCallback(
    async (task: () => Promise<NextCutDatabaseState>): Promise<boolean> => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const next = await task();
        setDb(next);
        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'N?o foi poss?vel salvar a altera??o.';
        if (repo.mode === 'api' && /(401|UNAUTHORIZED|Missing Bearer token)/i.test(message)) {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('nextcut_access_token');
            window.dispatchEvent(new Event('nextcut:unauthorized'));
          }
          setSyncError('Sua sess?o expirou. Fa?a login novamente.');
        } else {
          setSyncError(message);
        }
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [repo.mode]
  );

  const updateShopSettings = useCallback(
    async (input: ShopSettingsInput) => {
      return runMutation(() => repo.updateShopSettings(input));
    },
    [repo, runMutation]
  );

  const createBooking = useCallback(
    async (input: CreateUnifiedBookingInput) => {
      return runMutation(() => repo.createBooking(input));
    },
    [repo, runMutation]
  );

  const updateReservationStage = useCallback(
    async (nextStage?: ReservationStage) => {
      return runMutation(() => repo.updateReservationStage(nextStage));
    },
    [repo, runMutation]
  );

  const cancelActiveReservation = useCallback(async () => {
    return runMutation(() => repo.cancelActiveReservation());
  }, [repo, runMutation]);

  const promoteAppointmentToChair = useCallback(
    async (appointmentId: string) => {
      return runMutation(() => repo.promoteAppointmentToChair(appointmentId));
    },
    [repo, runMutation]
  );

  const deleteAppointment = useCallback(
    async (appointmentId: string) => {
      return runMutation(() => repo.deleteAppointment(appointmentId));
    },
    [repo, runMutation]
  );

  const submitReview = useCallback(
    async (
      reservationId: string,
      rating: number,
      tags: readonly string[],
      comment: string
    ) => {
      return runMutation(() =>
        repo.submitReview(reservationId, rating, tags, comment)
      );
    },
    [repo, runMutation]
  );

  const toggleAppointmentReminder = useCallback(
    async (appointmentId: string) => {
      return runMutation(() => repo.toggleAppointmentReminder(appointmentId));
    },
    [repo, runMutation]
  );

  const updateAppointmentStatus = useCallback(
    async (appointmentId: string, status: AppointmentStatus) => {
      return runMutation(() =>
        repo.updateAppointmentStatus(appointmentId, status)
      );
    },
    [repo, runMutation]
  );

  const upsertService = useCallback(
    async (input: UpsertServiceInput) => {
      return runMutation(() => repo.upsertService(input));
    },
    [repo, runMutation]
  );

  const toggleServiceActive = useCallback(
    async (serviceId: string) => {
      return runMutation(() => repo.toggleServiceActive(serviceId));
    },
    [repo, runMutation]
  );

  const deleteService = useCallback(
    async (serviceId: string) => {
      return runMutation(() => repo.deleteService(serviceId));
    },
    [repo, runMutation]
  );

  const upsertCoupon = useCallback(
    async (input: UpsertCouponInput) => {
      return runMutation(() => repo.upsertCoupon(input));
    },
    [repo, runMutation]
  );

  const toggleCouponActive = useCallback(
    async (couponId: string) => {
      return runMutation(() => repo.toggleCouponActive(couponId));
    },
    [repo, runMutation]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      return runMutation(() => repo.deleteCoupon(couponId));
    },
    [repo, runMutation]
  );

  const upsertClient = useCallback(
    async (input: UpsertClientInput) => {
      return runMutation(() => repo.upsertClient(input));
    },
    [repo, runMutation]
  );

  const deleteClient = useCallback(
    async (clientId: string) => {
      return runMutation(() => repo.deleteClient(clientId));
    },
    [repo, runMutation]
  );

  const upsertBarber = useCallback(
    async (input: UpsertBarberInput) => {
      return runMutation(() => repo.upsertBarber(input));
    },
    [repo, runMutation]
  );

  const updateBarberStatus = useCallback(
    async (barberId: string, status: BarberShiftStatus) => {
      return runMutation(() => repo.updateBarberStatus(barberId, status));
    },
    [repo, runMutation]
  );

  const deleteBarber = useCallback(
    async (barberId: string) => {
      return runMutation(() => repo.deleteBarber(barberId));
    },
    [repo, runMutation]
  );

  const toggleTimeSlotLock = useCallback(
    async (time: string) => {
      return runMutation(() => repo.toggleTimeSlotLock(time));
    },
    [repo, runMutation]
  );

  const updateTransactionStatus = useCallback(
    async (transactionId: string, status: TransactionStatus) => {
      return runMutation(() =>
        repo.updateTransactionStatus(transactionId, status)
      );
    },
    [repo, runMutation]
  );

  const deleteTransaction = useCallback(
    async (transactionId: string) => {
      return runMutation(() => repo.deleteTransaction(transactionId));
    },
    [repo, runMutation]
  );

  const startBarberThread = useCallback(
    async (barberId: string, contextLabel?: string) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const res = await repo.startBarberThread(barberId, contextLabel);
        setDb(res.state);
        if (res.threadId) {
          setActiveThreadId(res.threadId);
        }
        return res.threadId;
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Não foi possível iniciar conversa.'
        );
        return '';
      } finally {
        setIsSyncing(false);
      }
    },
    [repo]
  );

  const sendChatMessage = useCallback(
    async (
      threadId: string,
      text: string,
      sender: 'user' | 'shop' = 'user'
    ) => {
      return runMutation(() => repo.sendChatMessage(threadId, text, sender));
    },
    [repo, runMutation]
  );

  const markThreadRead = useCallback(
    async (threadId: string) => {
      return runMutation(() => repo.markThreadRead(threadId));
    },
    [repo, runMutation]
  );

  const markAllNotificationsRead = useCallback(async () => {
    return runMutation(() => repo.markAllNotificationsRead());
  }, [repo, runMutation]);

  const clearNotifications = useCallback(async () => {
    return runMutation(() => repo.clearNotifications());
  }, [repo, runMutation]);

  const resetDemoState = useCallback(async () => {
    setActiveThreadId(null);
    return runMutation(() => repo.resetState());
  }, [repo, runMutation]);

  const loadDemoData = useCallback(async () => {
    return runMutation(() => repo.loadDemoSeed());
  }, [repo, runMutation]);

  const importDatabaseState = useCallback(
    async (state: NextCutDatabaseState) => {
      return runMutation(() => repo.saveState(state));
    },
    [repo, runMutation]
  );

  const value: NextCutStoreContextValue = {
    db,
    isHydrated,
    isSyncing,
    syncError,
    dataSourceMode: repo.mode,
    workspaceMode,
    setWorkspaceMode,
    saasSection,
    setSaasSection,
    bookingDraft,
    setBookingDraft,
    activeThreadId,
    setActiveThreadId,
    clearSyncError: () => setSyncError(null),
    updateShopSettings,
    createBooking,
    updateReservationStage,
    cancelActiveReservation,
    promoteAppointmentToChair,
    deleteAppointment,
    submitReview,
    toggleAppointmentReminder,
    updateAppointmentStatus,
    upsertService,
    toggleServiceActive,
    deleteService,
    upsertCoupon,
    toggleCouponActive,
    deleteCoupon,
    upsertClient,
    deleteClient,
    upsertBarber,
    updateBarberStatus,
    deleteBarber,
    toggleTimeSlotLock,
    updateTransactionStatus,
    deleteTransaction,
    startBarberThread,
    sendChatMessage,
    markThreadRead,
    markAllNotificationsRead,
    clearNotifications,
    resetDemoState,
    loadDemoData,
    importDatabaseState,
  };

  return (
    <NextCutStoreContext.Provider value={value}>
      {children}
    </NextCutStoreContext.Provider>
  );
}

export function useNextCutStore(): NextCutStoreContextValue {
  const ctx = useContext(NextCutStoreContext);
  if (!ctx) {
    throw new Error(
      'useNextCutStore must be used inside <NextCutStoreProvider>.'
    );
  }
  return ctx;
}
