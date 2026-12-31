import { useState } from 'react';
import { BookOpen, Camera, Plus, Search, ShieldCheck, AlertTriangle } from 'lucide-react';
import { EXERCISE_CATEGORIES } from '../../shared/exerciseCatalog';
import { Badge, Button, Card, EmptyState, Input, Select } from '../ui';
import { useLanguage } from '../../context/LanguageContext';

export default function ExerciseLibraryPanel({ exercises = [], canManage = false, onCreateExercise }) {
  const { language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category_slug: 'knee',
    difficulty: 'beginner',
    description: '',
    instructionsText: '',
    default_sets: 2,
    default_reps: 10,
    default_rest_seconds: 45,
    camera_position: 'Full body visible facing camera',
    precautions: '',
    clinician_validated: false,
  });

  const filtered = exercises.filter((ex) => {
    const catMatch = selectedCategory === 'all' || ex.category_slug === selectedCategory;
    const q = search.trim().toLowerCase();
    const searchMatch = !q || ex.name.toLowerCase().includes(q) || (ex.description || '').toLowerCase().includes(q);
    return catMatch && searchMatch;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.description.trim()) return;
    await onCreateExercise?.({
      name: form.name.trim(),
      category_slug: form.category_slug,
      difficulty: form.difficulty,
      description: form.description.trim(),
      instructions: form.instructionsText.split('\n').map((s) => s.trim()).filter(Boolean),
      default_sets: Number(form.default_sets) || 2,
      default_reps: Number(form.default_reps) || 10,
      default_rest_seconds: Number(form.default_rest_seconds) || 45,
      camera_position: form.camera_position,
      precautions: form.precautions,
      ai_tracking_compatible: false,
      clinician_validated: Boolean(form.clinician_validated),
    });
    setForm({ ...form, name: '', description: '', instructionsText: '', precautions: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Clinician Exercise Library</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organized across 10 anatomical and mobility regions. AI rules require clinician validation before clinical reliance.
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="h-4 w-4" /> {showForm ? 'Close Form' : 'Add Exercise'}
          </Button>
        )}
      </div>

      {showForm && canManage && (
        <Card>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Exercise Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Select
              label="Body Region"
              value={form.category_slug}
              onChange={(e) => setForm({ ...form, category_slug: e.target.value })}
              options={EXERCISE_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))}
            />
            <Select
              label="Difficulty"
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
            <Input label="Camera Positioning" value={form.camera_position} onChange={(e) => setForm({ ...form, camera_position: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              <Input label="Sets" type="number" min="1" value={form.default_sets} onChange={(e) => setForm({ ...form, default_sets: e.target.value })} />
              <Input label="Reps" type="number" min="1" value={form.default_reps} onChange={(e) => setForm({ ...form, default_reps: e.target.value })} />
              <Input label="Rest (s)" type="number" min="10" value={form.default_rest_seconds} onChange={(e) => setForm({ ...form, default_rest_seconds: e.target.value })} />
            </div>
            <Input label="Precautions" value={form.precautions} onChange={(e) => setForm({ ...form, precautions: e.target.value })} placeholder="Pain thresholds or contraindications" />
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Clinical Description</label>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">Step-by-step Instructions (one per line)</label>
              <textarea
                rows={3}
                value={form.instructionsText}
                onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2 flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={form.clinician_validated}
                  onChange={(e) => setForm({ ...form, clinician_validated: e.target.checked })}
                />
                Mark as clinician-validated protocol
              </label>
              <Button type="submit" variant="teal">Save Exercise</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer border ${
              selectedCategory === 'all'
                ? 'bg-sky-700 text-white border-sky-700'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            All ({exercises.length})
          </button>
          {EXERCISE_CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer border ${
                selectedCategory === cat.slug
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {language === 'ta' ? cat.name_ta : cat.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={BookOpen} title="No matching exercises" description="Try another body region or search term." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((ex) => {
            const cat = EXERCISE_CATEGORIES.find((c) => c.slug === ex.category_slug);
            return (
              <Card key={ex.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {language === 'ta' && ex.name_ta ? ex.name_ta : ex.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat ? (language === 'ta' ? cat.name_ta : cat.name) : ex.category_slug} • {ex.difficulty}
                    </p>
                  </div>
                  <Badge variant={ex.ai_tracking_compatible ? 'teal' : 'neutral'}>
                    <Camera className="h-3 w-3" /> {ex.ai_tracking_compatible ? 'AI Ready' : 'Guided'}
                  </Badge>
                </div>

                {ex.media_url && (
                  <img
                    src={ex.media_url}
                    alt={`${ex.name} demonstration`}
                    className="w-full h-36 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                    loading="lazy"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}

                <p className="text-sm text-slate-600 dark:text-slate-300 flex-1">{ex.description}</p>

                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="blue">{ex.default_sets} sets × {ex.default_reps} reps</Badge>
                  <Badge variant="neutral">Rest {ex.default_rest_seconds}s</Badge>
                  {ex.clinician_validated ? (
                    <Badge variant="teal"><ShieldCheck className="h-3 w-3" /> Validated</Badge>
                  ) : (
                    <Badge variant="amber"><AlertTriangle className="h-3 w-3" /> Needs Validation</Badge>
                  )}
                </div>

                {ex.precautions && (
                  <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-2">
                    <strong>Precaution:</strong> {ex.precautions}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
