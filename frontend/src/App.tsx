import { useState } from 'react';
import { OrganizerDashboard } from './components/organizer/OrganizerDashboard';
import { SessionCatalog } from './components/participant/SessionCatalog';
import { SatisfactionSurvey } from './components/participant/SatisfactionSurvey';

type View = 'agenda' | 'encuesta' | 'organizador';

export function App() {
  const [view, setView] = useState<View>('agenda');

  return (
    <div className="min-h-screen">
      {view === 'agenda' && (
        <main className="mx-auto w-full max-w-7xl p-5">
          <SessionCatalog />
        </main>
      )}
      {view === 'encuesta' && (
        <main className="mx-auto w-full max-w-7xl p-5">
          <SatisfactionSurvey />
        </main>
      )}
      {view === 'organizador' && <OrganizerDashboard />}

      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-lg backdrop-blur">
        <button
          onClick={() => setView('agenda')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            view === 'agenda'
              ? 'bg-[#0c1e38] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Agenda
        </button>
        <button
          onClick={() => setView('encuesta')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            view === 'encuesta'
              ? 'bg-[#0c1e38] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Encuesta
        </button>
        <button
          onClick={() => setView('organizador')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            view === 'organizador'
              ? 'bg-[#0c1e38] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Organizador
        </button>
      </div>
    </div>
  );
}

export default App;
