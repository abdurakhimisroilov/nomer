"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-5 pt-[72px] text-center">
      <div>
        <p className="font-display text-2xl">Что-то пошло не так · Nimadir xato ketdi</p>
        <button onClick={reset} className="btn btn-gold mt-8 h-11 px-6 text-sm">Попробовать снова · Qayta urinish</button>
      </div>
    </div>
  );
}
