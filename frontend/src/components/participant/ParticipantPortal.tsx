import React, { useEffect, useMemo, useState } from 'react';
import type { AuthResult, UserAccount } from '../../auth/types';
import { toAttendeeProfile } from '../../auth/attendee';
import { useEnrollments } from '../../data/enrollmentStorage';
import { useWaitlist } from '../../data/waitlistStorage';
import { cancelEnrollment, leaveWaitlist } from '../../data/participantActions';
import { toParticipantReservations } from '../../utils/participantReservations';
import { ParticipantHeader, type ParticipantTab } from './ParticipantHeader';
import { SessionCatalog } from './SessionCatalog';
import { ReservationsView } from './ReservationsView';
import { QRCredentialView } from './QRCredentialView';
import { SatisfactionSurvey } from './SatisfactionSurvey';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';

type Feedback = { tone: 'success' | 'error'; message: string };

interface ParticipantPortalProps {
  user: UserAccount;
  onLogout: () => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
}

export const ParticipantPortal: React.FC<ParticipantPortalProps> = ({
  user,
  onLogout,
  onChangePassword,
}) => {
  const [activeTab, setActiveTab] = useState<ParticipantTab>('catalog');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const attendee = useMemo(() => toAttendeeProfile(user), [user]);
  const enrollments = useEnrollments(user.id);
  const waitlist = useWaitlist(user.id);

  const reservations = useMemo(
    () => toParticipantReservations(enrollments, waitlist),
    [enrollments, waitlist]
  );

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 8000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleCancelReservation = (reservationId: string) => {
    const isEnrollment = enrollments.some((enrollment) => enrollment.id === reservationId);
    const result = isEnrollment
      ? cancelEnrollment(reservationId)
      : leaveWaitlist(reservationId);
    setFeedback({ tone: result.success ? 'success' : 'error', message: result.message });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <ParticipantHeader
        attendee={attendee}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={onLogout}
        onChangePassword={() => setPasswordOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5 sm:px-6 sm:py-6">
        {feedback && (
          <div
            role={feedback.tone === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-2xl border p-3 text-xs shadow-xs ${
              feedback.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <div className="flex items-start gap-2 font-medium">
              {feedback.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="cursor-pointer px-1 font-bold opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'catalog' && (
          <SessionCatalog attendeeId={user.id} showPersonalPanels={false} />
        )}

        {activeTab === 'reservations' && (
          <ReservationsView
            reservations={reservations}
            onCancelReservation={handleCancelReservation}
            onViewQR={() => setActiveTab('credential')}
          />
        )}

        {activeTab === 'credential' && (
          <QRCredentialView attendee={attendee} reservations={reservations} />
        )}

        {activeTab === 'survey' && (
          <SatisfactionSurvey attendeeId={user.id} attendeeName={attendee.fullName} />
        )}
      </main>

      <ChangePasswordModal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onSubmit={onChangePassword}
      />
    </div>
  );
};
