import { useEffect, useState } from 'react';
import { Bell, Calendar, Check, MessageSquare, Send, Video } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Select } from '../ui';

export function AppointmentsPanel({ appointments = [], patients = [], canCreate = false, onCreate }) {
  const [form, setForm] = useState({
    patient_id: patients[0]?.id || '',
    scheduled_at: '',
    duration_minutes: 30,
    visit_type: 'teleconsultation',
    meeting_url: '',
    notes: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient_id || !form.scheduled_at) return;
    await onCreate?.({ ...form, patient_id: Number(form.patient_id), duration_minutes: Number(form.duration_minutes) });
    setForm({ ...form, scheduled_at: '', meeting_url: '', notes: '' });
  };

  return (
    <div className="space-y-6">
      {canCreate && patients.length > 0 && (
        <Card>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Schedule Appointment / Teleconsultation</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="Patient"
              value={form.patient_id}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
              options={patients.map((p) => ({ value: p.id, label: p.name }))}
            />
            <Input
              label="Date & Time"
              type="datetime-local"
              required
              value={form.scheduled_at}
              onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
            />
            <Select
              label="Visit Type"
              value={form.visit_type}
              onChange={(e) => setForm({ ...form, visit_type: e.target.value })}
              options={[
                { value: 'teleconsultation', label: 'Teleconsultation (Video)' },
                { value: 'in_clinic', label: 'In-Clinic Visit' },
                { value: 'follow_up', label: 'Follow-Up' },
              ]}
            />
            <Input
              label="Meeting URL (Optional)"
              placeholder="https://meet.example/..."
              value={form.meeting_url}
              onChange={(e) => setForm({ ...form, meeting_url: e.target.value })}
            />
            <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <div className="flex items-end">
              <Button type="submit" className="w-full">Schedule Visit</Button>
            </div>
          </form>
        </Card>
      )}

      {appointments.length === 0 ? (
        <EmptyState icon={Calendar} title="No appointments scheduled" description="Upcoming clinic visits and teleconsultations will appear here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {appointments.map((a) => (
            <Card key={a.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {a.patient_name || 'Patient'} — {a.doctor_name || 'Doctor'}
                </span>
                <Badge variant={a.visit_type === 'teleconsultation' ? 'blue' : 'teal'}>
                  {a.visit_type === 'teleconsultation' && <Video className="h-3 w-3" />}
                  {a.visit_type.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {new Date(a.scheduled_at).toLocaleString()} • {a.duration_minutes} min
              </p>
              {a.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{a.notes}</p>}
              {a.meeting_url && (
                <a href={a.meeting_url} target="_blank" rel="noreferrer" className="text-xs font-medium text-sky-700 dark:text-sky-400 underline">
                  Join Teleconsultation Link
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MessagingPanel({ currentUser, peers = [], loadMessages, onSend }) {
  const [peerId, setPeerId] = useState(peers[0]?.id || '');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!peerId) return;
    loadMessages(peerId).then((res) => setMessages(res.messages || [])).catch(() => setMessages([]));
  }, [peerId, loadMessages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !peerId) return;
    const msg = await onSend(peerId, text.trim());
    setMessages((prev) => [...prev, msg]);
    setText('');
  };

  if (!peers.length) {
    return <EmptyState icon={MessageSquare} title="No contacts available" description="Assigned clinicians or patients will appear here for secure messaging." />;
  }

  return (
    <Card className="flex flex-col h-[520px]">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <Select
          value={peerId}
          onChange={(e) => setPeerId(e.target.value)}
          options={peers.map((p) => ({ value: p.id, label: p.name }))}
          className="max-w-xs"
        />
      </div>
      <div className="flex-1 overflow-y-auto py-4 space-y-3">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">No messages yet. Start the conversation.</p>
        ) : (
          messages.map((m) => {
            const mine = Number(m.sender_id) === Number(currentUser.id);
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm ${
                    mine
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <p>{m.body}</p>
                  <p className={`text-[10px] mt-1 ${mine ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {new Date(m.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
      <form onSubmit={handleSend} className="pt-3 border-t border-slate-200 dark:border-slate-700 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a clinical follow-up message..."
          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        />
        <Button type="submit">
          <Send className="h-4 w-4" /> Send
        </Button>
      </form>
    </Card>
  );
}

export function NotificationsPanel({ notifications = [], onMarkRead }) {
  if (!notifications.length) {
    return <EmptyState icon={Bell} title="No notifications" description="Reminders, plan updates, and alerts will appear here." />;
  }
  return (
    <div className="space-y-3">
      {notifications.map((n) => (
        <Card key={n.id} className={`flex items-start justify-between gap-4 ${n.is_read ? 'opacity-70' : ''}`}>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</h4>
              {!n.is_read && <Badge variant="teal">New</Badge>}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{n.body}</p>
            <p className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
          </div>
          {!n.is_read && (
            <Button size="sm" variant="secondary" onClick={() => onMarkRead?.(n.id)}>
              <Check className="h-3.5 w-3.5" /> Mark Read
            </Button>
          )}
        </Card>
      ))}
    </div>
  );
}
