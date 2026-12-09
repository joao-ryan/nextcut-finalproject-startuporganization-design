import {
  type AppointmentStatus,
  toggleAppointmentReminder,
  updateAppointmentStatus,
} from '@/lib/booking';
import {
  NEXTCUT_STATE_VERSION,
  clearNotificationsInState,
  createDemoSeedState,
  createInitialSeedState,
  createUnifiedBookingInState,
  deleteAppointmentInState,
  deleteBarberInState,
  deleteClientInState,
  deleteCouponInState,
  deleteServiceInState,
  deleteTransactionInState,
  promoteAppointmentToChairInState,
  sendMessageInThreadInState,
  setReservationStageInState,
  startBarberThreadInState,
  submitReviewInState,
  toggleBlockedSlotInState,
  updateBarberStatusInState,
  updateShopSettingsInState,
  upsertBarberInState,
  upsertClientInState,
  upsertCouponInState,
  upsertServiceInState,
} from '@/lib/saas';
import type {
  BarberShiftStatus,
  CreateUnifiedBookingInput,
  NextCutDatabaseState,
  ReservationStage,
  ShopSettingsInput,
  TransactionStatus,
  UpsertBarberInput,
  UpsertClientInput,
  UpsertCouponInput,
  UpsertServiceInput,
} from '@/types/domain';

export const STORAGE_KEY = 'nextcut_saas_db_v2';

export interface INextCutRepository {
  readonly mode: 'local' | 'api';
  loadState(): Promise<NextCutDatabaseState>;
  saveState(state: NextCutDatabaseState): Promise<NextCutDatabaseState>;
  resetState(): Promise<NextCutDatabaseState>;
  loadDemoSeed(): Promise<NextCutDatabaseState>;
  updateShopSettings(input: ShopSettingsInput): Promise<NextCutDatabaseState>;
  createBooking(input: CreateUnifiedBookingInput): Promise<NextCutDatabaseState>;
  updateReservationStage(nextStage?: ReservationStage): Promise<NextCutDatabaseState>;
  cancelActiveReservation(): Promise<NextCutDatabaseState>;
  promoteAppointmentToChair(appointmentId: string): Promise<NextCutDatabaseState>;
  deleteAppointment(appointmentId: string): Promise<NextCutDatabaseState>;
  submitReview(
    reservationId: string,
    rating: number,
    tags: readonly string[],
    comment: string
  ): Promise<NextCutDatabaseState>;
  toggleAppointmentReminder(appointmentId: string): Promise<NextCutDatabaseState>;
  updateAppointmentStatus(
    appointmentId: string,
    status: AppointmentStatus
  ): Promise<NextCutDatabaseState>;
  upsertService(input: UpsertServiceInput): Promise<NextCutDatabaseState>;
  toggleServiceActive(serviceId: string): Promise<NextCutDatabaseState>;
  deleteService(serviceId: string): Promise<NextCutDatabaseState>;
  upsertCoupon(input: UpsertCouponInput): Promise<NextCutDatabaseState>;
  toggleCouponActive(couponId: string): Promise<NextCutDatabaseState>;
  deleteCoupon(couponId: string): Promise<NextCutDatabaseState>;
  upsertClient(input: UpsertClientInput): Promise<NextCutDatabaseState>;
  deleteClient(clientId: string): Promise<NextCutDatabaseState>;
  upsertBarber(input: UpsertBarberInput): Promise<NextCutDatabaseState>;
  updateBarberStatus(
    barberId: string,
    status: BarberShiftStatus
  ): Promise<NextCutDatabaseState>;
  deleteBarber(barberId: string): Promise<NextCutDatabaseState>;
  toggleTimeSlotLock(time: string): Promise<NextCutDatabaseState>;
  updateTransactionStatus(
    transactionId: string,
    status: TransactionStatus
  ): Promise<NextCutDatabaseState>;
  deleteTransaction(transactionId: string): Promise<NextCutDatabaseState>;
  startBarberThread(
    barberId: string,
    contextLabel?: string
  ): Promise<{ state: NextCutDatabaseState; threadId: string }>;
  sendChatMessage(
    threadId: string,
    text: string,
    sender?: 'user' | 'shop'
  ): Promise<NextCutDatabaseState>;
  markThreadRead(threadId: string): Promise<NextCutDatabaseState>;
  markAllNotificationsRead(): Promise<NextCutDatabaseState>;
  clearNotifications(): Promise<NextCutDatabaseState>;
}

/**
 * Local persistent repository backed by browser localStorage.
 * Starts 100% zeroed out in v2 until you plug a backend database.
 */
export class LocalStorageNextCutRepository implements INextCutRepository {
  readonly mode = 'local' as const;

  private readFromStorage(): NextCutDatabaseState {
    if (typeof window === 'undefined') {
      return createInitialSeedState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as NextCutDatabaseState;
      if (
        !parsed ||
        parsed.version !== NEXTCUT_STATE_VERSION ||
        !Array.isArray(parsed.services)
      ) {
        const seed = createInitialSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch {
      return createInitialSeedState();
    }
  }

  private writeToStorage(state: NextCutDatabaseState): NextCutDatabaseState {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors cleanly
      }
    }
    return state;
  }

  async loadState(): Promise<NextCutDatabaseState> {
    return this.readFromStorage();
  }

  async saveState(state: NextCutDatabaseState): Promise<NextCutDatabaseState> {
    return this.writeToStorage({
      ...state,
      version: NEXTCUT_STATE_VERSION,
      lastUpdatedIso: new Date().toISOString(),
    });
  }

  async resetState(): Promise<NextCutDatabaseState> {
    const zero = createInitialSeedState();
    return this.writeToStorage(zero);
  }

  async loadDemoSeed(): Promise<NextCutDatabaseState> {
    const demo = createDemoSeedState();
    return this.writeToStorage(demo);
  }

  async updateShopSettings(
    input: ShopSettingsInput
  ): Promise<NextCutDatabaseState> {
    const next = updateShopSettingsInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async createBooking(
    input: CreateUnifiedBookingInput
  ): Promise<NextCutDatabaseState> {
    const next = createUnifiedBookingInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async updateReservationStage(
    nextStage?: ReservationStage
  ): Promise<NextCutDatabaseState> {
    const next = setReservationStageInState(this.readFromStorage(), nextStage);
    return this.writeToStorage(next);
  }

  async cancelActiveReservation(): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    if (!current.activeReservation) return current;
    const canceledRecord = {
      ...current.activeReservation,
      attendance: 'cancelado' as const,
      stage: 'finalizado' as const,
    };
    const next: NextCutDatabaseState = {
      ...current,
      activeReservation: canceledRecord,
      reservationsHistory: [canceledRecord, ...current.reservationsHistory],
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async promoteAppointmentToChair(
    appointmentId: string
  ): Promise<NextCutDatabaseState> {
    const next = promoteAppointmentToChairInState(
      this.readFromStorage(),
      appointmentId
    );
    return this.writeToStorage(next);
  }

  async deleteAppointment(
    appointmentId: string
  ): Promise<NextCutDatabaseState> {
    const next = deleteAppointmentInState(
      this.readFromStorage(),
      appointmentId
    );
    return this.writeToStorage(next);
  }

  async submitReview(
    reservationId: string,
    rating: number,
    tags: readonly string[],
    comment: string
  ): Promise<NextCutDatabaseState> {
    const next = submitReviewInState(
      this.readFromStorage(),
      reservationId,
      rating,
      tags,
      comment
    );
    return this.writeToStorage(next);
  }

  async toggleAppointmentReminder(
    appointmentId: string
  ): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      appointments: toggleAppointmentReminder(
        current.appointments,
        appointmentId
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async updateAppointmentStatus(
    appointmentId: string,
    status: AppointmentStatus
  ): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      appointments: updateAppointmentStatus(
        current.appointments,
        appointmentId,
        status
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async upsertService(
    input: UpsertServiceInput
  ): Promise<NextCutDatabaseState> {
    const next = upsertServiceInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async toggleServiceActive(
    serviceId: string
  ): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      services: current.services.map((s) =>
        s.id === serviceId ? { ...s, active: !s.active } : s
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async deleteService(serviceId: string): Promise<NextCutDatabaseState> {
    const next = deleteServiceInState(this.readFromStorage(), serviceId);
    return this.writeToStorage(next);
  }

  async upsertCoupon(input: UpsertCouponInput): Promise<NextCutDatabaseState> {
    const next = upsertCouponInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async toggleCouponActive(couponId: string): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      coupons: current.coupons.map((c) =>
        c.id === couponId ? { ...c, active: !c.active } : c
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async deleteCoupon(couponId: string): Promise<NextCutDatabaseState> {
    const next = deleteCouponInState(this.readFromStorage(), couponId);
    return this.writeToStorage(next);
  }

  async upsertClient(input: UpsertClientInput): Promise<NextCutDatabaseState> {
    const next = upsertClientInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async deleteClient(clientId: string): Promise<NextCutDatabaseState> {
    const next = deleteClientInState(this.readFromStorage(), clientId);
    return this.writeToStorage(next);
  }

  async upsertBarber(input: UpsertBarberInput): Promise<NextCutDatabaseState> {
    const next = upsertBarberInState(this.readFromStorage(), input);
    return this.writeToStorage(next);
  }

  async updateBarberStatus(
    barberId: string,
    status: BarberShiftStatus
  ): Promise<NextCutDatabaseState> {
    const next = updateBarberStatusInState(
      this.readFromStorage(),
      barberId,
      status
    );
    return this.writeToStorage(next);
  }

  async deleteBarber(barberId: string): Promise<NextCutDatabaseState> {
    const next = deleteBarberInState(this.readFromStorage(), barberId);
    return this.writeToStorage(next);
  }

  async toggleTimeSlotLock(time: string): Promise<NextCutDatabaseState> {
    const next = toggleBlockedSlotInState(this.readFromStorage(), time);
    return this.writeToStorage(next);
  }

  async updateTransactionStatus(
    transactionId: string,
    status: TransactionStatus
  ): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      transactions: current.transactions.map((t) =>
        t.id === transactionId ? { ...t, status } : t
      ),
      lastUpdatedIso: new Date().toISOString(),
    };
    return this.writeToStorage(next);
  }

  async deleteTransaction(
    transactionId: string
  ): Promise<NextCutDatabaseState> {
    const next = deleteTransactionInState(
      this.readFromStorage(),
      transactionId
    );
    return this.writeToStorage(next);
  }

  async startBarberThread(
    barberId: string,
    contextLabel?: string
  ): Promise<{ state: NextCutDatabaseState; threadId: string }> {
    const result = startBarberThreadInState(
      this.readFromStorage(),
      barberId,
      contextLabel
    );
    this.writeToStorage(result.state);
    return result;
  }

  async sendChatMessage(
    threadId: string,
    text: string,
    sender: 'user' | 'shop' = 'user'
  ): Promise<NextCutDatabaseState> {
    const next = sendMessageInThreadInState(
      this.readFromStorage(),
      threadId,
      text,
      sender
    );
    return this.writeToStorage(next);
  }

  async markThreadRead(threadId: string): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      chatThreads: current.chatThreads.map((th) =>
        th.id === threadId ? { ...th, unreadCount: 0 } : th
      ),
    };
    return this.writeToStorage(next);
  }

  async markAllNotificationsRead(): Promise<NextCutDatabaseState> {
    const current = this.readFromStorage();
    const next: NextCutDatabaseState = {
      ...current,
      notifications: current.notifications.map((n) => ({ ...n, read: true })),
    };
    return this.writeToStorage(next);
  }

  async clearNotifications(): Promise<NextCutDatabaseState> {
    const next = clearNotificationsInState(this.readFromStorage());
    return this.writeToStorage(next);
  }
}

/**
 * Drop-in HTTP REST API repository ready for custom Backend / Database integration.
 * Switch NEXT_PUBLIC_DATA_SOURCE=api once your backend endpoints are online.
 */
export class RestApiNextCutRepository implements INextCutRepository {
  readonly mode = 'api' as const;
  private readonly baseUrl: string;

  constructor(baseUrl = '/api/v1') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const token =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('nextcut_access_token')
        : null;
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
      ...init,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `Erro na API (${res.status}): ${errText || res.statusText}`
      );
    }
    return (await res.json()) as T;
  }

  loadState() {
    return this.request<NextCutDatabaseState>('/bootstrap');
  }
  saveState(state: NextCutDatabaseState) {
    return this.request<NextCutDatabaseState>('/bootstrap', {
      method: 'PUT',
      body: JSON.stringify(state),
    });
  }
  resetState() {
    return this.request<NextCutDatabaseState>('/bootstrap/reset', {
      method: 'POST',
    });
  }
  loadDemoSeed() {
    return this.request<NextCutDatabaseState>('/bootstrap/demo', {
      method: 'POST',
    });
  }
  updateShopSettings(input: ShopSettingsInput) {
    return this.request<NextCutDatabaseState>('/shop', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }
  createBooking(input: CreateUnifiedBookingInput) {
    return this.request<NextCutDatabaseState>('/bookings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
  updateReservationStage(nextStage?: ReservationStage) {
    return this.request<NextCutDatabaseState>('/reservations/active/stage', {
      method: 'PATCH',
      body: JSON.stringify({ nextStage }),
    });
  }
  cancelActiveReservation() {
    return this.request<NextCutDatabaseState>('/reservations/active/cancel', {
      method: 'POST',
    });
  }
  promoteAppointmentToChair(appointmentId: string) {
    return this.request<NextCutDatabaseState>(
      `/appointments/${encodeURIComponent(appointmentId)}/promote`,
      { method: 'POST' }
    );
  }
  deleteAppointment(appointmentId: string) {
    return this.request<NextCutDatabaseState>(
      `/appointments/${encodeURIComponent(appointmentId)}`,
      { method: 'DELETE' }
    );
  }
  submitReview(
    reservationId: string,
    rating: number,
    tags: readonly string[],
    comment: string
  ) {
    return this.request<NextCutDatabaseState>(
      `/reservations/${encodeURIComponent(reservationId)}/review`,
      {
        method: 'POST',
        body: JSON.stringify({ rating, tags, comment }),
      }
    );
  }
  toggleAppointmentReminder(appointmentId: string) {
    return this.request<NextCutDatabaseState>(
      `/appointments/${encodeURIComponent(appointmentId)}/reminder`,
      { method: 'PATCH' }
    );
  }
  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus) {
    return this.request<NextCutDatabaseState>(
      `/appointments/${encodeURIComponent(appointmentId)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
  }
  upsertService(input: UpsertServiceInput) {
    return this.request<NextCutDatabaseState>('/services', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
  toggleServiceActive(serviceId: string) {
    return this.request<NextCutDatabaseState>(
      `/services/${encodeURIComponent(serviceId)}/toggle`,
      { method: 'PATCH' }
    );
  }
  deleteService(serviceId: string) {
    return this.request<NextCutDatabaseState>(
      `/services/${encodeURIComponent(serviceId)}`,
      { method: 'DELETE' }
    );
  }
  upsertCoupon(input: UpsertCouponInput) {
    return this.request<NextCutDatabaseState>('/coupons', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
  toggleCouponActive(couponId: string) {
    return this.request<NextCutDatabaseState>(
      `/coupons/${encodeURIComponent(couponId)}/toggle`,
      { method: 'PATCH' }
    );
  }
  deleteCoupon(couponId: string) {
    return this.request<NextCutDatabaseState>(
      `/coupons/${encodeURIComponent(couponId)}`,
      { method: 'DELETE' }
    );
  }
  upsertClient(input: UpsertClientInput) {
    return this.request<NextCutDatabaseState>('/clients', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
  deleteClient(clientId: string) {
    return this.request<NextCutDatabaseState>(
      `/clients/${encodeURIComponent(clientId)}`,
      { method: 'DELETE' }
    );
  }
  upsertBarber(input: UpsertBarberInput) {
    return this.request<NextCutDatabaseState>('/barbers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
  updateBarberStatus(barberId: string, status: BarberShiftStatus) {
    return this.request<NextCutDatabaseState>(
      `/barbers/${encodeURIComponent(barberId)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
  }
  deleteBarber(barberId: string) {
    return this.request<NextCutDatabaseState>(
      `/barbers/${encodeURIComponent(barberId)}`,
      { method: 'DELETE' }
    );
  }
  toggleTimeSlotLock(time: string) {
    return this.request<NextCutDatabaseState>('/schedule/slots/toggle', {
      method: 'POST',
      body: JSON.stringify({ time }),
    });
  }
  updateTransactionStatus(transactionId: string, status: TransactionStatus) {
    return this.request<NextCutDatabaseState>(
      `/finance/transactions/${encodeURIComponent(transactionId)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
  }
  deleteTransaction(transactionId: string) {
    return this.request<NextCutDatabaseState>(
      `/finance/transactions/${encodeURIComponent(transactionId)}`,
      { method: 'DELETE' }
    );
  }
  startBarberThread(barberId: string, contextLabel?: string) {
    return this.request<{ state: NextCutDatabaseState; threadId: string }>(
      '/messages/threads',
      {
        method: 'POST',
        body: JSON.stringify({ barberId, contextLabel }),
      }
    );
  }
  sendChatMessage(
    threadId: string,
    text: string,
    sender: 'user' | 'shop' = 'user'
  ) {
    return this.request<NextCutDatabaseState>(
      `/messages/threads/${encodeURIComponent(threadId)}`,
      { method: 'POST', body: JSON.stringify({ text, sender }) }
    );
  }
  markThreadRead(threadId: string) {
    return this.request<NextCutDatabaseState>(
      `/messages/threads/${encodeURIComponent(threadId)}/read`,
      { method: 'PATCH' }
    );
  }
  markAllNotificationsRead() {
    return this.request<NextCutDatabaseState>('/notifications/read-all', {
      method: 'POST',
    });
  }
  clearNotifications() {
    return this.request<NextCutDatabaseState>('/notifications', {
      method: 'DELETE',
    });
  }
}

let cachedRepo: INextCutRepository | null = null;

export function getNextCutRepository(): INextCutRepository {
  if (cachedRepo) return cachedRepo;
  const source = process.env.NEXT_PUBLIC_DATA_SOURCE;
  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (source === 'api' && apiUrl) {
    cachedRepo = new RestApiNextCutRepository(apiUrl);
  } else {
    cachedRepo = new LocalStorageNextCutRepository();
  }
  return cachedRepo;
}
