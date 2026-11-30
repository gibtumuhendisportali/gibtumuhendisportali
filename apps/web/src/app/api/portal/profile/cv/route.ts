import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
}

async function getAccessToken(): Promise<string | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || !user.email_confirmed_at) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export async function POST(request: NextRequest) {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Oturum gerekli." } },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_FORM_DATA", message: "Geçersiz dosya isteği." } },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(`${getApiBaseUrl()}/v1/profile/cv`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: formData,
      signal: AbortSignal.timeout(15000),
    });

    const data = (await upstream.json().catch(() => null)) as Record<string, unknown> | null;
    return NextResponse.json(data ?? { error: { code: "UPSTREAM_ERROR", message: "Hata." } }, {
      status: upstream.status,
    });
  } catch {
    return NextResponse.json(
      { error: { code: "API_UNREACHABLE", message: "API sunucusuna ulaşılamadı." } },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Oturum gerekli." } },
      { status: 401 },
    );
  }

  try {
    const upstream = await fetch(`${getApiBaseUrl()}/v1/profile/cv`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(8000),
    });

    const data = (await upstream.json().catch(() => null)) as Record<string, unknown> | null;
    return NextResponse.json(data ?? { cvKey: null }, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { error: { code: "API_UNREACHABLE", message: "API sunucusuna ulaşılamadı." } },
      { status: 503 },
    );
  }
}
