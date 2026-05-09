const APP_STATE_KEYS = ['rules', 'deals', 'centers', 'targets'];

export async function loadAppState(defaults) {
  const response = await fetch('/api/state/bootstrap', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ defaults }),
  });

  const payload = await response.json();

  if (response.status === 503) {
    return {
      configured: false,
      data: defaults,
      errorMessage:
        payload?.errorMessage ||
        'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    };
  }

  if (!response.ok) {
    throw new Error(payload?.error || 'Failed to load app state from Supabase.');
  }

  const data = payload?.data || {};
  const merged = { ...defaults };

  APP_STATE_KEYS.forEach((key) => {
    if (data[key] != null) {
      merged[key] = data[key];
    }
  });

  return { configured: true, data: merged };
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
