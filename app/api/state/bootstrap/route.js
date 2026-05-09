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

export async function POST(request) {
  if (!isSupabaseServerConfigured) {
    return notConfiguredResponse();
  }

  try {
    const body = await request.json();
    const defaults = body?.defaults || {};
    const keys = Object.keys(defaults);

    if (!keys.length) {
      return NextResponse.json({ error: 'Missing defaults payload.' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();

    const { data, error } = await supabase
      .from(APP_STATE_TABLE)
      .select('key,value')
      .in('key', keys);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const byKey = (data || []).reduce((acc, row) => {
      acc[row.key] = row.value;
      return acc;
    }, {});

    const missingRows = keys
      .filter((key) => byKey[key] == null)
      .map((key) => ({ key, value: defaults[key] }));

    if (missingRows.length) {
      const { error: upsertError } = await supabase
        .from(APP_STATE_TABLE)
        .upsert(missingRows, { onConflict: 'key' });

      if (upsertError) {
        return NextResponse.json({ error: upsertError.message }, { status: 500 });
      }

      missingRows.forEach((row) => {
        byKey[row.key] = row.value;
      });
    }

    const merged = { ...defaults };
    keys.forEach((key) => {
      if (byKey[key] != null) {
        merged[key] = byKey[key];
      }
    });

    return NextResponse.json({ configured: true, data: merged });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
