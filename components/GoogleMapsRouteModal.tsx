'use client';

import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  InfoWindow,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Bike,
  Car,
  Clock,
  Footprints,
  LocateFixed,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Star,
  X,
} from 'lucide-react';
import { DEFAULT_USER_ORIGIN } from '@/lib/reservations';

export interface RouteModalDestination {
  name: string;
  address: string;
  rating: number;
  reviewCount: number;
  coordinates: { lat: number; lng: number };
}

interface GoogleMapsRouteModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleMapsApiKey: string;
  destination: RouteModalDestination;
}

type UIMode = 'DRIVE' | 'TWO_WHEELER' | 'WALK';

interface RouteStepSummary {
  id: string;
  instruction: string;
  maneuver: string;
  distanceMeters: number;
  durationSeconds: number;
}

interface RouteSummaryState {
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStepSummary[];
}

function formatDistanceLabel(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

function formatDurationLabel(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}min` : `${hrs}h`;
}

function toJsSdkTravelMode(mode: UIMode): google.maps.TravelModeString {
  if (mode === 'WALK') return 'WALKING' as google.maps.TravelModeString;
  if (mode === 'TWO_WHEELER') {
    return 'TWO_WHEELER' as google.maps.TravelModeString;
  }
  return 'DRIVING' as google.maps.TravelModeString;
}

function triggerQuotaExceededBanner() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

interface RouteOverlayProps {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  travelMode: UIMode;
  onSummaryChange: (summary: RouteSummaryState | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
}

function RouteComputeOverlay({
  origin,
  destination,
  travelMode,
  onSummaryChange,
  onLoadingChange,
  onErrorChange,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onSummaryRef = useRef(onSummaryChange);
  const onLoadingRef = useRef(onLoadingChange);
  const onErrorRef = useRef(onErrorChange);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onSummaryRef.current = onSummaryChange;
    onLoadingRef.current = onLoadingChange;
    onErrorRef.current = onErrorChange;
  });

  const originKey = `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`;
  const destKey = `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`;

  useEffect(() => {
    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    lastFetchedKeyRef.current = null;

    onLoadingRef.current(true);
    onErrorRef.current(null);

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin: originRef.current,
      destination: destinationRef.current,
      travelMode: toJsSdkTravelMode(travelMode),
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    routesLib.Route.computeRoutes(request)
      .then(async ({ routes }) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onLoadingRef.current(false);
          onSummaryRef.current(null);
          onErrorRef.current('Nenhuma rota encontrada entre esses pontos.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#1E5AF2',
            strokeWeight: 6,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const sdkSteps: RouteStepSummary[] = [];
        const firstLeg = primaryRoute.legs?.[0] as
          | {
              steps?: Array<{
                instructions?: string;
                distanceMeters?: number;
                staticDurationMillis?: number;
                localizedValues?: { distance?: { text?: string } };
              }>;
            }
          | undefined;

        if (firstLeg?.steps && Array.isArray(firstLeg.steps)) {
          firstLeg.steps.forEach((st, idx) => {
            if (st.instructions) {
              sdkSteps.push({
                id: `sdk-step-${idx + 1}`,
                instruction: st.instructions,
                maneuver: 'TURN',
                distanceMeters: st.distanceMeters ?? 0,
                durationSeconds: Math.round(
                  (st.staticDurationMillis ?? 0) / 1000
                ),
              });
            }
          });
        }

        // Enrich turn-by-turn steps via server proxy if SDK legs omitted instructions
        let resolvedSteps = sdkSteps;
        let resolvedDistance = primaryRoute.distanceMeters ?? 0;
        let resolvedDuration = Math.round(
          (primaryRoute.durationMillis ?? 0) / 1000
        );

        if (resolvedSteps.length === 0) {
          try {
            const proxyRes = await fetch('/api/maps/route', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                origin: originRef.current,
                destination: destinationRef.current,
                travelMode,
              }),
            });
            const proxyData = (await proxyRes.json().catch(() => ({}))) as {
              quotaExceeded?: boolean;
              distanceMeters?: number;
              durationSeconds?: number;
              steps?: RouteStepSummary[];
            };
            if (proxyRes.status === 429 || proxyData.quotaExceeded) {
              triggerQuotaExceededBanner();
            } else if (proxyRes.ok && Array.isArray(proxyData.steps)) {
              resolvedSteps = proxyData.steps;
              if (proxyData.distanceMeters) {
                resolvedDistance = proxyData.distanceMeters;
              }
              if (proxyData.durationSeconds) {
                resolvedDuration = proxyData.durationSeconds;
              }
            }
          } catch {
            // Keep SDK summary even if optional server enrichment fails
          }
        }

        if (cancelled) return;
        onLoadingRef.current(false);
        onSummaryRef.current({
          distanceMeters: resolvedDistance,
          durationSeconds: resolvedDuration,
          steps: resolvedSteps,
        });
      })
      .catch(async (err: unknown) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('QuotaExceededError')
        ) {
          triggerQuotaExceededBanner();
        }

        // Fallback to server-side Routes API proxy when browser SDK routes call cannot execute
        try {
          const proxyRes = await fetch('/api/maps/route', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              origin: originRef.current,
              destination: destinationRef.current,
              travelMode,
            }),
          });
          const proxyData = (await proxyRes.json().catch(() => ({}))) as {
            quotaExceeded?: boolean;
            error?: string;
            distanceMeters?: number;
            durationSeconds?: number;
            steps?: RouteStepSummary[];
          };
          if (proxyRes.status === 429 || proxyData.quotaExceeded) {
            triggerQuotaExceededBanner();
          }
          if (proxyRes.ok && typeof proxyData.distanceMeters === 'number') {
            if (cancelled) return;
            onLoadingRef.current(false);
            onSummaryRef.current({
              distanceMeters: proxyData.distanceMeters,
              durationSeconds: proxyData.durationSeconds ?? 0,
              steps: proxyData.steps ?? [],
            });
            return;
          }
          if (!cancelled) {
            onLoadingRef.current(false);
            onErrorRef.current(
              proxyData.error ||
                'Não foi possível traçar o percurso no momento.'
            );
          }
        } catch {
          if (!cancelled) {
            onLoadingRef.current(false);
            onErrorRef.current(
              'Não foi possível carregar o percurso no momento.'
            );
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function RouteMarkers({
  origin,
  originLabel,
  destination,
}: {
  origin: { lat: number; lng: number };
  originLabel: string;
  destination: RouteModalDestination;
}) {
  const [destMarkerRef, destMarker] = useAdvancedMarkerRef();
  const [originMarkerRef, originMarker] = useAdvancedMarkerRef();
  const [openWindow, setOpenWindow] = useState<'origin' | 'dest' | null>('dest');

  return (
    <>
      <AdvancedMarker
        ref={originMarkerRef}
        position={origin}
        title="Sua localização"
        onClick={() => setOpenWindow('origin')}
      >
        <Pin
          background="#10B981"
          borderColor="#047857"
          glyphColor="#FFFFFF"
          scale={1.05}
        />
      </AdvancedMarker>

      <AdvancedMarker
        ref={destMarkerRef}
        position={destination.coordinates}
        title={destination.name}
        onClick={() => setOpenWindow('dest')}
      >
        <Pin
          background="#1E5AF2"
          borderColor="#141E6B"
          glyphColor="#FFFFFF"
          scale={1.25}
        />
      </AdvancedMarker>

      {openWindow === 'dest' && destMarker && (
        <InfoWindow
          anchor={destMarker}
          maxWidth={240}
          onCloseClick={() => setOpenWindow(null)}
        >
          <div className="text-xs text-[#111827] space-y-1 p-0.5">
            <p className="font-bold text-[#141E6B]">{destination.name}</p>
            <p className="text-[#4B5563]">{destination.address}</p>
            <p className="font-semibold text-[#1E5AF2]">
              ★ {destination.rating.toFixed(1)} ({destination.reviewCount}{' '}
              avaliações)
            </p>
          </div>
        </InfoWindow>
      )}

      {openWindow === 'origin' && originMarker && (
        <InfoWindow
          anchor={originMarker}
          maxWidth={220}
          onCloseClick={() => setOpenWindow(null)}
        >
          <div className="text-xs text-[#111827] p-0.5">
            <p className="font-bold text-[#047857]">Ponto de Partida</p>
            <p className="text-[#4B5563] mt-0.5">{originLabel}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function GoogleMapsRouteModal({
  isOpen,
  onClose,
  googleMapsApiKey,
  destination,
}: GoogleMapsRouteModalProps) {
  const [travelMode, setTravelMode] = useState<UIMode>('DRIVE');
  const [origin, setOrigin] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_USER_ORIGIN.lat,
    lng: DEFAULT_USER_ORIGIN.lng,
  });
  const [originLabel, setOriginLabel] = useState(DEFAULT_USER_ORIGIN.label);
  const [locating, setLocating] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummaryState | null>(
    null
  );
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setRouteError('Geolocalização não disponível neste navegador.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setOriginLabel('Sua localização GPS atual');
        setLocating(false);
      },
      () => {
        setLocating(false);
        setRouteError(
          'Permissão de localização recusada. Usando ponto de partida em Aldeota/Centro.'
        );
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const modes: readonly { id: UIMode; label: string; icon: typeof Car }[] = [
    { id: 'DRIVE', label: 'Carro', icon: Car },
    { id: 'TWO_WHEELER', label: 'Moto', icon: Bike },
    { id: 'WALK', label: 'A pé', icon: Footprints },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="maps-route-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full max-w-4xl bg-white rounded-t-[26px] sm:rounded-[26px] border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="bg-[#141E6B] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5 text-[#60A5FA]" />
            </div>
            <div className="min-w-0">
              <h2
                id="maps-route-modal-title"
                className="font-display text-base sm:text-lg font-bold truncate"
              >
                Google Maps · Detalhes do Percurso
              </h2>
              <p className="text-xs text-white/80 truncate">
                Destino: {destination.name} — {destination.address}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mapa do percurso"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map Column */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Mode & Geolocation Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-xl bg-[#F1F5F9] p-1"
                role="group"
                aria-label="Modo de transporte"
              >
                {modes.map((m) => {
                  const Icon = m.icon;
                  const active = travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTravelMode(m.id)}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1E5AF2] text-white shadow-xs'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#1E5AF2] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>{locating ? 'Localizando...' : 'Usar meu GPS'}</span>
              </button>
            </div>

            {/* Interactive Map Surface */}
            <div className="relative w-full h-[300px] sm:h-[360px] lg:h-[400px] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#E5E7EB]">
              {googleMapsApiKey ? (
                <APIProvider
                  apiKey={googleMapsApiKey}
                  libraries={['marker', 'routes']}
                  language="pt-BR"
                  region="BR"
                >
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={destination.coordinates}
                    defaultZoom={14}
                    gestureHandling="greedy"
                    disableDefaultUI={false}
                    streetViewControl={false}
                    mapTypeControl={false}
                    internalUsageAttributionIds={[
                      'gmp_mcp_codeassist_v1_aistudio',
                    ]}
                    className="w-full h-full"
                  >
                    <RouteMarkers
                      origin={origin}
                      originLabel={originLabel}
                      destination={destination}
                    />
                    <RouteComputeOverlay
                      origin={origin}
                      destination={destination.coordinates}
                      travelMode={travelMode}
                      onSummaryChange={setRouteSummary}
                      onLoadingChange={setRouteLoading}
                      onErrorChange={setRouteError}
                    />
                  </GoogleMap>
                </APIProvider>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC]">
                  <MapPin className="w-8 h-8 text-[#1E5AF2] mb-2" />
                  <p className="font-display text-sm font-bold text-[#111827]">
                    Chave Google Maps não detectada no runtime
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1 max-w-xs">
                    Verifique as configurações de API do Google Maps Platform no
                    painel de segredos.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Route Summary & Turn-by-Turn Directions */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Destination Summary Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#111827]">
                    {destination.name}
                  </h3>
                  <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1E5AF2] shrink-0" />
                    <span>{destination.address}</span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF4FF] px-2 py-1 text-xs font-bold text-[#1E5AF2] tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {destination.rating.toFixed(1)}
                </span>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white border border-[#E5E7EB] p-2.5">
                  <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#1E5AF2]" />
                    Tempo estimado
                  </span>
                  <p className="font-display text-base font-bold text-[#111827] tabular-nums mt-0.5">
                    {routeLoading
                      ? 'Calculando...'
                      : routeSummary
                        ? formatDurationLabel(routeSummary.durationSeconds)
                        : '—'}
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#E5E7EB] p-2.5">
                  <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                    <RouteIcon className="w-3 h-3 text-[#1E5AF2]" />
                    Distância
                  </span>
                  <p className="font-display text-base font-bold text-[#111827] tabular-nums mt-0.5">
                    {routeLoading
                      ? '...'
                      : routeSummary
                        ? formatDistanceLabel(routeSummary.distanceMeters)
                        : '—'}
                  </p>
                </div>
              </div>
            </div>

            {routeError && (
              <div
                role="status"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
              >
                {routeError}
              </div>
            )}

            {/* Turn-by-Turn Steps */}
            <div className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white p-4 flex flex-col min-h-[200px]">
              <h3 className="font-display text-sm font-bold text-[#111827] mb-3 flex items-center justify-between">
                <span>Instruções do Percurso</span>
                <span className="text-[11px] font-semibold text-[#1E5AF2]">
                  {originLabel.split('·')[0].trim()}
                </span>
              </h3>

              {routeLoading ? (
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-9 rounded-xl bg-[#F1F5F9]" />
                  <div className="h-9 rounded-xl bg-[#F1F5F9]" />
                  <div className="h-9 rounded-xl bg-[#F1F5F9]" />
                </div>
              ) : routeSummary && routeSummary.steps.length > 0 ? (
                <ol className="space-y-2.5 overflow-y-auto max-h-[250px] pr-1">
                  {routeSummary.steps.map((step, idx) => (
                    <li
                      key={step.id}
                      className="flex items-start gap-2.5 text-xs border-b border-[#F1F5F9] pb-2 last:border-b-0"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#EEF4FF] text-[#1E5AF2] font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[#111827] font-medium leading-snug">
                          {step.instruction}
                        </p>
                        <p className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
                          {formatDistanceLabel(step.distanceMeters)}
                          {step.durationSeconds > 0
                            ? ` · ${formatDurationLabel(step.durationSeconds)}`
                            : ''}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Trajeto direto exibido no mapa entre o seu ponto de partida e{' '}
                  <strong className="text-[#111827]">{destination.name}</strong>.
                  Selecione outro modo de transporte ou ative o GPS para
                  recalcular o percurso.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
