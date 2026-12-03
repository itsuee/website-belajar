export async function postStudyApi<T>(
  url: string,
  payload: unknown
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawText = await res.text();
  let parsed: (T & { error?: string }) | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (parsed?.error) {
      throw new Error(parsed.error);
    }
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        'Server AI sedang sibuk atau masih bersiap sebentar. Tunggu beberapa detik lalu klik "Coba Lagi" ya.'
      );
    }
    throw new Error(
      'Maaf, server belum merespons dalam format yang diharapkan. Coba ulangi sebentar lagi ya.'
    );
  }

  if (!parsed) {
    throw new Error(
      'Layanan AI belum aktif di pratinjau ini atau sedang mengalami gangguan sementara.'
    );
  }

  return parsed;
}
