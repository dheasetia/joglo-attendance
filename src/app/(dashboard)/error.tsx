'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-red-100 bg-red-50 p-8 text-center dark:border-red-900/30 dark:bg-red-900/10">
      <div className="mb-4 rounded-full bg-red-100 p-3 dark:bg-red-900/20">
        <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
      </div>
      <h2 className="mb-2 text-xl font-semibold text-slate-900 dark:text-slate-100">
        Terjadi kesalahan saat memuat dashboard
      </h2>
      <p className="mb-6 max-w-md text-sm text-slate-600 dark:text-slate-400">
        Kami mohon maaf atas ketidaknyamanan ini. Silakan coba segarkan halaman atau hubungi administrator jika masalah berlanjut.
      </p>
      <div className="flex gap-4">
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          className="border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
        >
          Segarkan Halaman
        </Button>
        <Button
          onClick={() => reset()}
          className="bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-600"
        >
          Coba Lagi
        </Button>
      </div>
      {process.env.NODE_ENV === 'development' && (
        <pre className="mt-8 overflow-auto rounded bg-slate-100 p-4 text-left text-xs text-red-600 dark:bg-slate-900">
          {error.message}
          {error.stack}
        </pre>
      )}
    </div>
  );
}
