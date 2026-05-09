const APP_STATE_KEYS = ['rules', 'deals', 'centers', 'targets', 'users'];

export async function loadAppState() {
  const response = await fetch(`/api/state?keys=${APP_STATE_KEYS.join(',')}`, {
    method: 'GET',
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 503) {
    return {
      configured: false,
      data: null,
      missingKeys: [],
      errorMessage:
        payload?.errorMessage ||
        'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    };
  }

  if (!response.ok) {
    throw new Error(payload?.error || 'Failed to load app state from Supabase.');
  }

  const rows = payload?.data || [];
  const data = rows.reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});

  const missingKeys = APP_STATE_KEYS.filter((key) => data[key] == null);

  return { configured: true, data, missingKeys };
}

export async function saveAppState(key, value) {
  const response = await fetch('/api/state', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ key, value }),
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 503) {
    return false;
  }

  if (!response.ok) {
    throw new Error(payload?.error || 'Failed to save app state to Supabase.');
  }

  return true;
}
