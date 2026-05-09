import { NextResponse } from 'next/server';
import { getSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabaseServer';

const APP_STATE_TABLE = 'app_state';

function notConfiguredResponse() {
  return NextResponse.json(
    {
      configured: false,
      errorMessage:
        'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    },
    { status: 503 }
  );
}

export async function GET(request) {
  if (!isSupabaseServerConfigured) {
    return notConfiguredResponse();
  }

  const keyList = request.nextUrl.searchParams
    .get('keys')
    ?.split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  try {
    const supabase = getSupabaseServerClient();

    let query = supabase.from(APP_STATE_TABLE).select('key,value');
    if (keyList?.length) {
      query = query.in('key', keyList);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ configured: true, data: data || [] });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request) {
  if (!isSupabaseServerConfigured) {
    return notConfiguredResponse();
  }

  try {
    const body = await request.json();
    const { key, value } = body || {};

    if (!key) {
      return NextResponse.json({ error: 'Missing key.' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { error } = await supabase
      .from(APP_STATE_TABLE)
      .upsert([{ key, value }], { onConflict: 'key' });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, configured: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
