import { useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Clock, Video, XCircle } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Select } from '../ui';

export default function CalendarAppointmentsModule({
  appointments = [],
  patients = [],
  initialView = 'list',
  onCreate,
  onUpdate,
}) {
  const [viewMode, setViewMode] = useState(initialView); // list | month | week | day
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleAt, setRescheduleAt] = useState('');
  const [form, setForm] = useState({
    patient_id: patients[0]?.id || '',
    scheduled_at: '',
    duration_minutes: 30,
    visit_type: 'teleconsultation',
    meeting_url: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());
  const upcoming = appointments.filter((a) => new Date(a.scheduled_at).getTime() >= now && a.status === 'scheduled');
  const past = appointments.filter((a) => new Date(a.scheduled_at).getTime() < now || a.status !== 'scheduled');

  const today = new Date();
  const monthDays = Array.from({ length: new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() }, (_, i) => i + 1);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + i);
    return d;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onCreate?.({
        ...form,
        patient_id: Number(form.patient_id),
        duration_minutes: Number(form.duration_minutes),
      });
      setForm({ ...form, scheduled_at: '', meeting_url: '', notes: '' });
    } catch (err) {
      setError(err.message || 'Could not schedule visit.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Manrope','Inter',sans-serif]">
            Appointments & Calendar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Schedule visits with automatic double-booking conflict detection and teleconsultation links.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-900">
          {['list', 'day', 'week', 'month'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                viewMode === mode ? 'bg-sky-700 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {patients.length > 0 && (
        <Card>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Book New Appointment</h3>
          {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2 mb-3">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select label="Patient" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} options={patients.map((p) => ({ value: p.id, label: p.name }))} />
            <Input label="Date & Time" type="datetime-local" required value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
            <Select
              label="Visit Type"
              value={form.visit_type}
              onChange={(e) => setForm({ ...form, visit_type: e.target.value })}
              options={[
                { value: 'teleconsultation', label: 'Teleconsultation' },
                { value: 'in_clinic', label: 'In-Clinic' },
                { value: 'follow_up', label: 'Follow-Up' },
              ]}
            />
            <Input label="Duration (min)" type="number" min="15" step="15" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
            <Input label="Teleconsultation URL" placeholder="https://meet.example/..." value={form.meeting_url} onChange={(e) => setForm({ ...form, meeting_url: e.target.value })} />
            <div className="flex items-end">
              <Button type="submit" className="w-full">Schedule Appointment</Button>
            </div>
          </form>
        </Card>
      )}

      {viewMode === 'month' && (
        <Card>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {today.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
          </h4>
          <div className="grid grid-cols-7 gap-2">
            {monthDays.map((day) => {
              const items = appointments.filter((a) => {
                const d = new Date(a.scheduled_at);
                return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear() && d.getDate() === day;
              });
              return (
                <div key={day} className="min-h-20 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40">
                  <span className={`text-xs font-semibold ${day === today.getDate() ? 'text-sky-700 dark:text-sky-400' : 'text-slate-500'}`}>{day}</span>
                  <div className="mt-1 space-y-1">
                    {items.map((a) => (
                      <div key={a.id} className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/50 text-teal-900 dark:text-teal-200 truncate">
                        {a.patient_name}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
          {weekDays.map((wd) => {
            const items = appointments.filter((a) => new Date(a.scheduled_at).toDateString() === wd.toDateString());
            return (
              <Card key={wd.toDateString()} padding="p-3" className="min-h-32 space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {wd.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                </p>
                {items.length === 0 ? (
                  <p className="text-[11px] text-slate-400">Open</p>
                ) : (
                  items.map((a) => (
                    <div key={a.id} className="p-2 rounded-lg bg-sky-50 dark:bg-sky-900/30 text-[11px] border border-sky-200 dark:border-sky-800">
                      <p className="font-semibold text-sky-900 dark:text-sky-200 truncate">{a.patient_name}</p>
                      <p className="text-slate-500">{new Date(a.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  ))
                )}
              </Card>
            );
          })}
        </div>
      )}

      {viewMode === 'day' && (
        <Card className="space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Today — {today.toLocaleDateString()}</h4>
          {appointments.filter((a) => new Date(a.scheduled_at).toDateString() === today.toDateString()).length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No appointments scheduled for today.</p>
          ) : (
            appointments
              .filter((a) => new Date(a.scheduled_at).toDateString() === today.toDateString())
              .map((a) => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{a.patient_name}</p>
                    <p className="text-xs text-slate-500">{new Date(a.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {a.duration_minutes} min</p>
                  </div>
                  <Badge variant="blue">{a.visit_type}</Badge>
                </div>
              ))
          )}
        </Card>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Upcoming ({upcoming.length})</h3>
        {upcoming.length === 0 ? (
          <EmptyState icon={CalendarIcon} title="No upcoming appointments" description="Schedule a consultation or follow-up above." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcoming.map((a) => (
              <Card key={a.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{a.patient_name}</span>
                  <Badge variant={a.visit_type === 'teleconsultation' ? 'blue' : 'teal'}>
                    {a.visit_type === 'teleconsultation' && <Video className="h-3 w-3" />}
                    {a.visit_type.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> {new Date(a.scheduled_at).toLocaleString()} • {a.duration_minutes} min
                </p>
                {a.meeting_url && (
                  <a href={a.meeting_url} target="_blank" rel="noreferrer" className="text-xs text-sky-700 dark:text-sky-400 underline">
                    Open Teleconsultation Link
                  </a>
                )}
                {onUpdate && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button size="sm" variant="secondary" onClick={() => { setRescheduleTarget(a); setRescheduleAt(''); }}>
                      Reschedule
                    </Button>
                    <Button size="sm" variant="teal" onClick={() => onUpdate(a.id, { status: 'completed' })}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onUpdate(a.id, { status: 'cancelled' })}>
                      <XCircle className="h-3.5 w-3.5 text-rose-500" /> Cancel
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {past.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Past / Closed ({past.length})</h3>
          <Card padding="p-0" className="divide-y divide-slate-200 dark:divide-slate-700">
            {past.slice(0, 10).map((a) => (
              <div key={a.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-slate-800 dark:text-slate-100">{a.patient_name}</span>
                  <span className="text-xs text-slate-500 ml-2">{new Date(a.scheduled_at).toLocaleString()}</span>
                </div>
                <Badge variant={a.status === 'completed' ? 'teal' : 'neutral'} className="capitalize">{a.status}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Modal open={Boolean(rescheduleTarget)} onClose={() => setRescheduleTarget(null)} title={`Reschedule — ${rescheduleTarget?.patient_name}`} maxWidth="max-w-md">
        <div className="space-y-4">
          <Input label="New Date & Time" type="datetime-local" value={rescheduleAt} onChange={(e) => setRescheduleAt(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button
              variant="teal"
              disabled={!rescheduleAt}
              onClick={async () => {
                await onUpdate?.(rescheduleTarget.id, { scheduled_at: rescheduleAt, status: 'scheduled' });
                setRescheduleTarget(null);
              }}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
