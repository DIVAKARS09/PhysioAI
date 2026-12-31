import jsPDF from 'jspdf/dist/jspdf.es.min.js';

export function exportPatientPdf({ patient, medicalProfile, healthLogs = [], sessions = [], isDemo = false }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 40;
  const pageWidth = 595.28;
  let y = 50;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('PhysioAI — Patient Rehabilitation Report', margin, y);
  y += 22;

  if (isDemo) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(180, 83, 9);
    doc.text('DEMONSTRATION DATA ONLY — NOT FOR CLINICAL USE', margin, y);
    doc.setTextColor(0, 0, 0);
    y += 18;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Patient: ${patient?.name || 'N/A'} (${patient?.email || 'N/A'})`, margin, y);
  y += 16;
  doc.text(`Primary Condition: ${patient?.primary_condition || 'Unspecified'}`, margin, y);
  y += 16;
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 26;

  if (medicalProfile?.baseline_assessment) {
    doc.setFont('helvetica', 'bold');
    doc.text('Clinician Baseline Assessment (Clinician-Assessed)', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.text(medicalProfile.baseline_assessment, margin, y, { maxWidth: pageWidth - margin * 2 });
    y += 32;
  }

  doc.setFont('helvetica', 'bold');
  doc.text(`Recorded Sessions (${sessions.length}) — Measured / Manual`, margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  if (!sessions.length) {
    doc.text('No sessions recorded.', margin, y);
    y += 16;
  } else {
    sessions.slice(0, 10).forEach((s) => {
      if (y > 760) { doc.addPage(); y = 50; }
      const line = `${new Date(s.started_at).toLocaleDateString()} — ${s.total_reps_completed} reps / ${s.total_sets_completed} sets — ${Math.round((s.duration_seconds || 0) / 60)} min — Status: ${s.status}`;
      doc.text(line, margin, y, { maxWidth: pageWidth - margin * 2 });
      y += 15;
    });
  }

  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.text(`Daily Health Logs (${healthLogs.length}) — Patient-Reported`, margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  if (!healthLogs.length) {
    doc.text('No health logs recorded.', margin, y);
  } else {
    healthLogs.slice(0, 10).forEach((l) => {
      if (y > 760) { doc.addPage(); y = 50; }
      const line = `${new Date(l.logged_at).toLocaleDateString()} — Pain: ${l.pain_score}/10 — Fatigue: ${l.fatigue_score}/10 — Swelling: ${l.swelling}`;
      doc.text(line, margin, y, { maxWidth: pageWidth - margin * 2 });
      y += 15;
    });
  }

  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text('Disclaimer: AI tracking metrics are assistive only and require physiotherapist validation.', margin, 810);

  const safeName = (patient?.name || 'patient').replace(/[^a-z0-9]+/gi, '_');
  doc.save(`PhysioAI_${safeName}_report.pdf`);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function exportExcelCsv({ filename = 'PhysioAI_Report', headers = [], rows = [] }) {
  // UTF-8 BOM ensures Excel opens English + Tamil cleanly
  const csvLines = [headers.map(escapeCsvCell).join(',')];
  rows.forEach((row) => csvLines.push(row.map(escapeCsvCell).join(',')));
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
