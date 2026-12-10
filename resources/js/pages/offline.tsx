import { Head } from '@inertiajs/react';

export default function Offline() {
    return (
        <main className="flex min-h-svh items-center justify-center bg-[#faf8f5] px-6 text-[#34483c]">
            <div className="max-w-sm">
                <Head title="Strona niedostępna offline" />
                <h1 className="text-2xl font-semibold">
                    Ta strona nie jest zapisana
                </h1>
                <p className="mt-3">
                    Połącz się z internetem i otwórz ją raz w Homind. Potem
                    będzie dostępna offline.
                </p>
                <a
                    className="mt-4 inline-block font-semibold underline"
                    href="/dashboard"
                >
                    Wróć do pulpitu
                </a>
            </div>
        </main>
    );
}
