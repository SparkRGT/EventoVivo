import React, { useState } from 'react';
import type { Session } from '../../types';
import type { SatisfactionResponse } from '../../data/satisfaction';
import { averageRating, saveSatisfaction, useSatisfaction } from '../../data/satisfaction';
import { readCheckIns } from '../../data/checkIn';
import { useAgendaSessions } from '../../data/agendaStorage';
import {
  Star,
  MessageSquare,
  CheckCircle2,
  ShieldAlert,
  Send,
  Pencil,
  MapPin,
  Clock,
  ListChecks,
} from 'lucide-react';

type Feedback = { tone: 'success' | 'error'; message: string };

function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return year && month && day ? `${day}/${month}/${year}` : date;
}

function formatTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

const SurveyCard: React.FC<{
  session: Session;
  attendeeId: string;
  existing: SatisfactionResponse | null;
}> = ({ session, attendeeId, existing }) => {
  const [rating, setRating] = useState<number>(existing?.rating ?? 0);
  const [comment, setComment] = useState<string>(existing?.comment ?? '');
  const [editingOverride, setEditingOverride] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const hasResponse = Boolean(existing);
  const editing = editingOverride ?? !existing;
  const showEditor = editing || !hasResponse;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = saveSatisfaction(
      {
        sessionId: session.id,
        attendeeId,
        rating,
        comment,
      },
      localStorage
    );

    if (!result.success) {
      setFeedback({ tone: 'error', message: result.message });
      return;
    }

    setFeedback({ tone: 'success', message: result.message });
    setEditingOverride(false);
  };

  const handleCancelEdit = () => {
    setRating(existing?.rating ?? 0);
    setComment(existing?.comment ?? '');
    setEditingOverride(false);
    setFeedback(null);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-semibold text-slate-900 text-sm leading-snug">
            {session.title}
          </h4>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(session.date)} · {session.startTime} - {session.endTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {session.room}
            </span>
          </div>
        </div>
        {hasResponse && !showEditor && (
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Calificada
          </span>
        )}
      </div>

      {showEditor ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <span className="text-xs font-medium text-slate-700 flex items-center gap-1.5 mb-1">
              <Star className="w-3.5 h-3.5 text-amber-500" />
              Tu calificación (1 a 5)
            </span>
            <div
              className="flex items-center gap-1"
              role="radiogroup"
              aria-label={`Calificación para ${session.title}`}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} estrella${value === 1 ? '' : 's'}`}
                  onClick={() => setRating(value)}
                  className="p-0.5 rounded transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      value <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor={`comment-${session.id}`}
              className="text-xs font-medium text-slate-700 flex items-center gap-1.5 mb-1"
            >
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              Comentario (opcional)
            </label>
            <textarea
              id={`comment-${session.id}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={280}
              rows={2}
              placeholder="¿Qué te pareció la sesión?"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {feedback && (
            <p
              role={feedback.tone === 'error' ? 'alert' : 'status'}
              className={`text-[11px] font-medium flex items-center gap-1.5 ${
                feedback.tone === 'error' ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {feedback.tone === 'error' ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {feedback.message}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-400">
              Solo habilitado para asistentes con QR validado en puerta.
            </span>
            <div className="flex items-center gap-2">
              {hasResponse && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={rating === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {hasResponse ? 'Actualizar encuesta' : 'Enviar encuesta'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          <div
            className="flex items-center gap-1"
            aria-label={`Calificación: ${existing?.rating} de 5`}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <Star
                key={value}
                className={`w-5 h-5 ${
                  existing && value <= existing.rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300'
                }`}
              />
            ))}
          </div>

          {existing?.comment && (
            <p className="text-xs text-slate-600">{existing.comment}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-[11px] text-slate-400">
              Enviada: {formatTimestamp(existing?.submittedAt)}
              {existing?.updatedAt
                ? ` · Actualizada: ${formatTimestamp(existing.updatedAt)}`
                : ''}
            </p>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setEditingOverride(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar encuesta
            </button>
          </div>

          {feedback?.tone === 'success' && (
            <p role="status" className="text-[11px] font-medium text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {feedback.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface SatisfactionSurveyProps {
  attendeeId: string;
  attendeeName: string;
}

export const SatisfactionSurvey: React.FC<SatisfactionSurveyProps> = ({
  attendeeId,
  attendeeName,
}) => {
  const sessions = useAgendaSessions();
  const responses = useSatisfaction();

  const attendedSessionIds = new Set(
    readCheckIns(localStorage)
      .filter((checkIn) => checkIn.attendeeId === attendeeId)
      .map((checkIn) => checkIn.sessionId)
  );

  const attendedSessions = sessions.filter((session) => attendedSessionIds.has(session.id));
  const myResponses = responses.filter((response) => response.attendeeId === attendeeId);
  const globalAverage = averageRating(myResponses);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-50 to-sky-50 border border-indigo-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-100 text-indigo-800">
              US-09 · Encuesta de satisfacción
            </span>
            <h3 className="font-semibold text-slate-800 text-sm">
              Califica las sesiones a las que asististe
            </h3>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            Hola {attendeeName}. Solo puedes calificar sesiones donde tu QR fue
            validado en puerta. La calificación va del 1 al 5 y puedes editar tu respuesta cuando
            quieras.
          </p>
        </div>
        <div className="text-xs font-mono text-indigo-700 bg-white/80 px-3 py-1.5 rounded-lg border border-indigo-200">
          Promedio: {globalAverage.toFixed(1)} ★ · {myResponses.length} respuestas
        </div>
      </div>

      {attendedSessions.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <ListChecks className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            Aún no tienes asistencias validadas
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            La encuesta se habilita cuando el organizador valida tu credencial QR en la puerta de
            una sesión. Pide que escaneen tu código y vuelve a esta pestaña.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {attendedSessions.map((session) => (
            <SurveyCard
              key={session.id}
              session={session}
              attendeeId={attendeeId}
              existing={
                myResponses.find((response) => response.sessionId === session.id) ?? null
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
