import { NextRequest, NextResponse } from 'next/server';

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface RouteProxyBody {
  origin?: LatLngPoint;
  destination?: LatLngPoint;
  travelMode?: 'DRIVE' | 'WALK' | 'TWO_WHEELER';
}

interface GoogleStepPayload {
  distanceMeters?: number;
  staticDuration?: string;
  navigationInstruction?: {
    instructions?: string;
    maneuver?: string;
  };
}

interface GoogleRoutePayload {
  distanceMeters?: number;
  duration?: string;
  polyline?: { encodedPolyline?: string };
  legs?: Array<{
    distanceMeters?: number;
    duration?: string;
    steps?: GoogleStepPayload[];
  }>;
}

function isValidLatLng(point: unknown): point is LatLngPoint {
  if (!point || typeof point !== 'object') return false;
  const candidate = point as Record<string, unknown>;
  return (
    typeof candidate.lat === 'number' &&
    Number.isFinite(candidate.lat) &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lng === 'number' &&
    Number.isFinite(candidate.lng) &&
    candidate.lng >= -180 &&
    candidate.lng <= 180
  );
}

function parseDurationSeconds(duration?: string): number {
  if (!duration) return 0;
  const match = duration.match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Math.round(Number(match[1])) : 0;
}

export async function POST(req: NextRequest) {
  let body: RouteProxyBody;
  try {
    body = (await req.json()) as RouteProxyBody;
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido.' },
      { status: 400 }
    );
  }

  if (!isValidLatLng(body.origin) || !isValidLatLng(body.destination)) {
    return NextResponse.json(
      { error: 'Coordenadas de origem ou destino inválidas.' },
      { status: 400 }
    );
  }

  const travelMode =
    body.travelMode === 'WALK' || body.travelMode === 'TWO_WHEELER'
      ? body.travelMode
      : 'DRIVE';

  const apiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    '';

  if (!apiKey) {
    return NextResponse.json(
      {
        error: 'Chave Google Maps Platform não configurada no servidor.',
        missingKey: true,
      },
      { status: 503 }
    );
  }

  const requestPayload = {
    origin: {
      location: {
        latLng: {
          latitude: body.origin.lat,
          longitude: body.origin.lng,
        },
      },
    },
    destination: {
      location: {
        latLng: {
          latitude: body.destination.lat,
          longitude: body.destination.lng,
        },
      },
    },
    travelMode,
    routingPreference:
      travelMode === 'DRIVE' || travelMode === 'TWO_WHEELER'
        ? 'TRAFFIC_AWARE'
        : undefined,
    languageCode: 'pt-BR',
    units: 'METRIC',
  };

  try {
    const response = await fetch(
      'https://routes.googleapis.com/directions/v2:computeRoutes',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.distanceMeters,routes.legs.duration,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration',
        },
        body: JSON.stringify(requestPayload),
        cache: 'no-store',
      }
    );

    const data = (await response.json().catch(() => ({}))) as {
      routes?: GoogleRoutePayload[];
      error?: { status?: string; message?: string; code?: number };
    };

    if (
      response.status === 429 ||
      data?.error?.status === 'RESOURCE_EXHAUSTED'
    ) {
      return NextResponse.json(
        {
          error: 'Limite de cota da Google Maps Platform atingido.',
          quotaExceeded: true,
        },
        { status: 429 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data?.error?.message ||
            'Não foi possível calcular o percurso no momento.',
        },
        { status: response.status >= 400 ? response.status : 502 }
      );
    }

    const primaryRoute = data.routes?.[0];
    if (!primaryRoute) {
      return NextResponse.json(
        { error: 'Nenhuma rota encontrada para estes pontos.' },
        { status: 404 }
      );
    }

    const leg = primaryRoute.legs?.[0];
    const steps = (leg?.steps ?? []).map((step, idx) => ({
      id: `step-${idx + 1}`,
      instruction:
        step.navigationInstruction?.instructions || 'Siga pela via indicada',
      maneuver: step.navigationInstruction?.maneuver || 'STRAIGHT',
      distanceMeters: step.distanceMeters ?? 0,
      durationSeconds: parseDurationSeconds(step.staticDuration),
    }));

    return NextResponse.json({
      distanceMeters: primaryRoute.distanceMeters ?? leg?.distanceMeters ?? 0,
      durationSeconds: parseDurationSeconds(
        primaryRoute.duration ?? leg?.duration
      ),
      encodedPolyline: primaryRoute.polyline?.encodedPolyline ?? '',
      steps,
    });
  } catch {
    return NextResponse.json(
      { error: 'Erro de conexão ao calcular rota com Google Maps.' },
      { status: 502 }
    );
  }
}
