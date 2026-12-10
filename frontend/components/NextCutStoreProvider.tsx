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
  updateShopSettings: (input: ShopSettingsInput) => Promise<void>;
  createBooking: (input: CreateUnifiedBookingInput) => Promise<void>;
  updateReservationStage: (nextStage?: ReservationStage) => Promise<void>;
  cancelActiveReservation: () => Promise<void>;
  promoteAppointmentToChair: (appointmentId: string) => Promise<void>;
  deleteAppointment: (appointmentId: string) => Promise<void>;
  submitReview: (
    reservationId: string,
    rating: number,
    tags: readonly string[],
    comment: string
  ) => Promise<void>;
  toggleAppointmentReminder: (appointmentId: string) => Promise<void>;
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus
  ) => Promise<void>;
  upsertService: (input: UpsertServiceInput) => Promise<void>;
  toggleServiceActive: (serviceId: string) => Promise<void>;
  deleteService: (serviceId: string) => Promise<void>;
  upsertCoupon: (input: UpsertCouponInput) => Promise<void>;
  toggleCouponActive: (couponId: string) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  upsertClient: (input: UpsertClientInput) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  upsertBarber: (input: UpsertBarberInput) => Promise<void>;
  updateBarberStatus: (
    barberId: string,
    status: BarberShiftStatus
  ) => Promise<void>;
  deleteBarber: (barberId: string) => Promise<void>;
  toggleTimeSlotLock: (time: string) => Promise<void>;
  updateTransactionStatus: (
    transactionId: string,
    status: TransactionStatus
  ) => Promise<void>;
  deleteTransaction: (transactionId: string) => Promise<void>;
  startBarberThread: (
    barberId: string,
    contextLabel?: string
  ) => Promise<string>;
  sendChatMessage: (
    threadId: string,
    text: string,
    sender?: 'user' | 'shop'
  ) => Promise<void>;
  markThreadRead: (threadId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
  resetDemoState: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  importDatabaseState: (state: NextCutDatabaseState) => Promise<void>;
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
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Falha ao carregar os dados.'
        );
        setIsHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [repo, isAuthenticated]);

  const runMutation = useCallback(
    async (task: () => Promise<NextCutDatabaseState>) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const next = await task();
        setDb(next);
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar a alteração.'
        );
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const updateShopSettings = useCallback(
    async (input: ShopSettingsInput) => {
      await runMutation(() => repo.updateShopSettings(input));
    },
    [repo, runMutation]
  );

  const createBooking = useCallback(
    async (input: CreateUnifiedBookingInput) => {
      await runMutation(() => repo.createBooking(input));
    },
    [repo, runMutation]
  );

  const updateReservationStage = useCallback(
    async (nextStage?: ReservationStage) => {
      await runMutation(() => repo.updateReservationStage(nextStage));
    },
    [repo, runMutation]
  );

  const cancelActiveReservation = useCallback(async () => {
    await runMutation(() => repo.cancelActiveReservation());
  }, [repo, runMutation]);

  const promoteAppointmentToChair = useCallback(
    async (appointmentId: string) => {
      await runMutation(() => repo.promoteAppointmentToChair(appointmentId));
    },
    [repo, runMutation]
  );

  const deleteAppointment = useCallback(
    async (appointmentId: string) => {
      await runMutation(() => repo.deleteAppointment(appointmentId));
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
      await runMutation(() =>
        repo.submitReview(reservationId, rating, tags, comment)
      );
    },
    [repo, runMutation]
  );

  const toggleAppointmentReminder = useCallback(
    async (appointmentId: string) => {
      await runMutation(() => repo.toggleAppointmentReminder(appointmentId));
    },
    [repo, runMutation]
  );

  const updateAppointmentStatus = useCallback(
    async (appointmentId: string, status: AppointmentStatus) => {
      await runMutation(() =>
        repo.updateAppointmentStatus(appointmentId, status)
      );
    },
    [repo, runMutation]
  );

  const upsertService = useCallback(
    async (input: UpsertServiceInput) => {
      await runMutation(() => repo.upsertService(input));
    },
    [repo, runMutation]
  );

  const toggleServiceActive = useCallback(
    async (serviceId: string) => {
      await runMutation(() => repo.toggleServiceActive(serviceId));
    },
    [repo, runMutation]
  );

  const deleteService = useCallback(
    async (serviceId: string) => {
      await runMutation(() => repo.deleteService(serviceId));
    },
    [repo, runMutation]
  );

  const upsertCoupon = useCallback(
    async (input: UpsertCouponInput) => {
      await runMutation(() => repo.upsertCoupon(input));
    },
    [repo, runMutation]
  );

  const toggleCouponActive = useCallback(
    async (couponId: string) => {
      await runMutation(() => repo.toggleCouponActive(couponId));
    },
    [repo, runMutation]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      await runMutation(() => repo.deleteCoupon(couponId));
    },
    [repo, runMutation]
  );

  const upsertClient = useCallback(
    async (input: UpsertClientInput) => {
      await runMutation(() => repo.upsertClient(input));
    },
    [repo, runMutation]
  );

  const deleteClient = useCallback(
    async (clientId: string) => {
      await runMutation(() => repo.deleteClient(clientId));
    },
    [repo, runMutation]
  );

  const upsertBarber = useCallback(
    async (input: UpsertBarberInput) => {
      await runMutation(() => repo.upsertBarber(input));
    },
    [repo, runMutation]
  );

  const updateBarberStatus = useCallback(
    async (barberId: string, status: BarberShiftStatus) => {
      await runMutation(() => repo.updateBarberStatus(barberId, status));
    },
    [repo, runMutation]
  );

  const deleteBarber = useCallback(
    async (barberId: string) => {
      await runMutation(() => repo.deleteBarber(barberId));
    },
    [repo, runMutation]
  );

  const toggleTimeSlotLock = useCallback(
    async (time: string) => {
      await runMutation(() => repo.toggleTimeSlotLock(time));
    },
    [repo, runMutation]
  );

  const updateTransactionStatus = useCallback(
    async (transactionId: string, status: TransactionStatus) => {
      await runMutation(() =>
        repo.updateTransactionStatus(transactionId, status)
      );
    },
    [repo, runMutation]
  );

  const deleteTransaction = useCallback(
    async (transactionId: string) => {
      await runMutation(() => repo.deleteTransaction(transactionId));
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
      await runMutation(() => repo.sendChatMessage(threadId, text, sender));
    },
    [repo, runMutation]
  );

  const markThreadRead = useCallback(
    async (threadId: string) => {
      await runMutation(() => repo.markThreadRead(threadId));
    },
    [repo, runMutation]
  );

  const markAllNotificationsRead = useCallback(async () => {
    await runMutation(() => repo.markAllNotificationsRead());
  }, [repo, runMutation]);

  const clearNotifications = useCallback(async () => {
    await runMutation(() => repo.clearNotifications());
  }, [repo, runMutation]);

  const resetDemoState = useCallback(async () => {
    setActiveThreadId(null);
    await runMutation(() => repo.resetState());
  }, [repo, runMutation]);

  const loadDemoData = useCallback(async () => {
    await runMutation(() => repo.loadDemoSeed());
  }, [repo, runMutation]);

  const importDatabaseState = useCallback(
    async (state: NextCutDatabaseState) => {
      await runMutation(() => repo.saveState(state));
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
