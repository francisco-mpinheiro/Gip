import React from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateLocal } from '../utils/dateUtils';

const STATUS_LABEL = {
  a_fazer: 'A Fazer',
  em_andamento: 'Em Andamento',
  concluido: 'Concluída',
};

function isTaskOverdue(task) {
  return Boolean(
    task.dueDate &&
      new Date(task.dueDate) < new Date() &&
      task.status !== 'concluido'
  );
}

export function buildProjectDiagnostics(project) {
  const tasks = project?.tasks || [];
  const members = project?.members || [];

  const todoTasks = tasks.filter((t) => t.status === 'a_fazer');
  const inProgressTasks = tasks.filter((t) => t.status === 'em_andamento');
  const doneTasks = tasks.filter((t) => t.status === 'concluido');
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));
  const unassignedTasks = tasks.filter(
    (t) => !t.assigneeId && t.status !== 'concluido'
  );
  const allUnassignedTasks = tasks.filter((t) => !t.assigneeId);

  const completionRate =
    tasks.length > 0
      ? Math.round((doneTasks.length / tasks.length) * 100)
      : project?.progress || 0;

  // Mapear membros do projeto + membros que possuem tarefas no projeto
  const memberMap = new Map();
  members.forEach((m) => {
    memberMap.set(m.id, {
      id: m.id,
      name: m.name,
      department: m.department || '—',
      avatar: m.avatar,
      todo: 0,
      inProgress: 0,
      done: 0,
      overdue: 0,
      total: 0,
    });
  });

  tasks.forEach((t) => {
    if (t.assigneeId && !memberMap.has(t.assigneeId)) {
      memberMap.set(t.assigneeId, {
        id: t.assigneeId,
        name: t.assignee?.name || 'Membro',
        department: t.assignee?.department || '—',
        avatar: t.assignee?.avatar,
        todo: 0,
        inProgress: 0,
        done: 0,
        overdue: 0,
        total: 0,
      });
    }
    if (t.assigneeId && memberMap.has(t.assigneeId)) {
      const entry = memberMap.get(t.assigneeId);
      entry.total += 1;
      if (t.status === 'a_fazer') entry.todo += 1;
      else if (t.status === 'em_andamento') entry.inProgress += 1;
      else if (t.status === 'concluido') entry.done += 1;
      if (isTaskOverdue(t)) entry.overdue += 1;
    }
  });

  const memberDistribution = Array.from(memberMap.values()).map((m) => ({
    ...m,
    active: m.todo + m.inProgress,
    rate: m.total > 0 ? Math.round((m.done / m.total) * 100) : 0,
  }));

  // Ordenar por maior número de tarefas ativas/atrasadas
  memberDistribution.sort((a, b) => b.total - a.total || b.overdue - a.overdue);

  // Identificar gargalos automaticamente
  const bottlenecks = [];

  const overdueTodo = todoTasks.filter((t) => isTaskOverdue(t));
  if (overdueTodo.length > 0) {
    bottlenecks.push({
      severity: 'critico',
      label: 'Crítico',
      icon: 'error',
      title: `${overdueTodo.length} tarefa(s) parada(s) em "A Fazer" fora do prazo`,
      detail: overdueTodo
        .map(
          (t) =>
            `${t.title} (vencida em ${formatDateLocal(t.dueDate)}${
              !t.assigneeId ? ' • sem responsável' : ''
            })`
        )
        .join('; '),
    });
  }

  const overdueInProgress = inProgressTasks.filter((t) => isTaskOverdue(t));
  if (overdueInProgress.length > 0) {
    bottlenecks.push({
      severity: 'critico',
      label: 'Crítico',
      icon: 'running_with_errors',
      title: `${overdueInProgress.length} tarefa(s) "Em Andamento" com prazo vencido`,
      detail: overdueInProgress
        .map((t) => {
          const assigneeName =
            t.assignee?.name ||
            members.find((m) => m.id === t.assigneeId)?.name ||
            'Sem responsável';
          return `${t.title} (${assigneeName} • prazo ${formatDateLocal(t.dueDate)})`;
        })
        .join('; '),
    });
  }

  if (unassignedTasks.length > 0) {
    bottlenecks.push({
      severity: 'atencao',
      label: 'Atenção',
      icon: 'person_off',
      title: `${unassignedTasks.length} tarefa(s) pendente(s) sem responsável atribuído`,
      detail: unassignedTasks.map((t) => t.title).join(', '),
    });
  }

  const overloadedMembers = memberDistribution.filter(
    (m) => m.active >= 3 || m.overdue >= 2
  );
  if (overloadedMembers.length > 0) {
    bottlenecks.push({
      severity: 'atencao',
      label: 'Atenção',
      icon: 'group',
      title: `Concentração de carga ou atrasos em ${overloadedMembers.length} membro(s)`,
      detail: overloadedMembers
        .map(
          (m) =>
            `${m.name} (${m.active} ativa(s)${
              m.overdue > 0 ? `, ${m.overdue} atrasada(s)` : ''
            })`
        )
        .join('; '),
    });
  }

  const highPriorityPending = tasks.filter(
    (t) => t.priority === 'alta' && t.status !== 'concluido'
  );
  if (highPriorityPending.length > 0) {
    bottlenecks.push({
      severity: 'atencao',
      label: 'Prioridade',
      icon: 'priority_high',
      title: `${highPriorityPending.length} tarefa(s) de alta prioridade pendente(s)`,
      detail: highPriorityPending
        .map((t) => `${t.title} (${STATUS_LABEL[t.status] || t.status})`)
        .join(', '),
    });
  }

  return {
    totalTasks: tasks.length,
    todoCount: todoTasks.length,
    inProgressCount: inProgressTasks.length,
    doneCount: doneTasks.length,
    overdueCount: overdueTasks.length,
    unassignedCount: unassignedTasks.length,
    allUnassignedCount: allUnassignedTasks.length,
    unassignedTodoCount: allUnassignedTasks.filter((t) => t.status === 'a_fazer').length,
    unassignedInProgressCount: allUnassignedTasks.filter((t) => t.status === 'em_andamento').length,
    unassignedDoneCount: allUnassignedTasks.filter((t) => t.status === 'concluido').length,
    unassignedOverdueCount: allUnassignedTasks.filter((t) => isTaskOverdue(t)).length,
    completionRate,
    bottlenecks,
    memberDistribution,
    tasks,
  };
}

export function exportProjectReportPDF(project) {
  const diag = buildProjectDiagnostics(project);
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const paintBackground = () => {
    doc.setFillColor(18, 20, 25); // --bg-primary (#121419)
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  paintBackground();

  // Cabeçalho
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(240, 242, 247); // --text-primary
  doc.text(`Relatório Executivo: ${project.name}`, 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(183, 192, 207); // --text-secondary
  const dateStr = `${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`;
  const endStr = project.endDate ? ` • Prazo final: ${formatDateLocal(project.endDate)}` : '';
  doc.text(`Gerado em: ${dateStr}${endStr}`, 14, 27);

  // 1. Cards de Resumo Executivo
  const cardY = 34;
  const cardW = (pageWidth - 28 - 12) / 4;
  const cardH = 22;
  const summaryCards = [
    {
      label: 'Taxa de Conclusão',
      value: `${diag.completionRate}% (${diag.doneCount}/${diag.totalTasks})`,
      accent: [108, 218, 165],
    },
    {
      label: 'Em Andamento / A Fazer',
      value: `${diag.inProgressCount} / ${diag.todoCount}`,
      accent: [139, 181, 255],
    },
    {
      label: 'Tarefas Atrasadas',
      value: `${diag.overdueCount}`,
      accent: diag.overdueCount > 0 ? [255, 146, 156] : [108, 218, 165],
    },
    {
      label: 'Sem Responsável',
      value: `${diag.unassignedCount}`,
      accent: diag.unassignedCount > 0 ? [237, 193, 120] : [108, 218, 165],
    },
  ];

  summaryCards.forEach((c, idx) => {
    const x = 14 + idx * (cardW + 4);
    doc.setFillColor(28, 31, 38); // --bg-card
    doc.setDrawColor(52, 59, 71); // --border
    doc.roundedRect(x, cardY, cardW, cardH, 2, 2, 'FD');

    // Linha superior de destaque
    doc.setFillColor(...c.accent);
    doc.rect(x, cardY, cardW, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...c.accent);
    doc.text(c.value, x + 4, cardY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(183, 192, 207);
    doc.text(c.label, x + 4, cardY + 18);
  });

  // 2. Diagnóstico Automático de Gargalos
  let currentY = cardY + cardH + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(240, 242, 247);
  doc.text('1. Diagnóstico Automático de Gargalos', 14, currentY);

  const bottleneckRows =
    diag.bottlenecks.length > 0
      ? diag.bottlenecks.map((b) => [b.label.toUpperCase(), b.title, b.detail])
      : [['OK', 'Sem gargalos críticos', 'Todas as tarefas estão no prazo e com responsáveis definidos.']];

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Nível', 'Gargalo Identificado', 'Tarefas / Membros Afetados']],
    body: bottleneckRows,
    theme: 'grid',
    headStyles: {
      fillColor: [28, 31, 38],
      textColor: [240, 242, 247],
      fontStyle: 'bold',
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    bodyStyles: {
      fillColor: [18, 20, 25],
      textColor: [183, 192, 207],
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    alternateRowStyles: { fillColor: [23, 26, 32] },
    styles: { fontSize: 9, cellPadding: 4 },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold' },
      1: { cellWidth: 68, fontStyle: 'bold' },
      2: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        const val = String(data.cell.raw);
        if (val === 'CRÍTICO') data.cell.styles.textColor = [255, 146, 156];
        else if (val === 'OK') data.cell.styles.textColor = [108, 218, 165];
        else data.cell.styles.textColor = [237, 193, 120];
      }
    },
  });

  // 3. Distribuição de Carga por Membro
  currentY = doc.lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(240, 242, 247);
  doc.text('2. Distribuição de Tarefas por Membro', 14, currentY);

  const memberRows = diag.memberDistribution.map((m) => [
    m.name,
    m.department,
    String(m.todo),
    String(m.inProgress),
    String(m.done),
    String(m.overdue),
    String(m.total),
    `${m.rate}%`,
  ]);

  if (diag.allUnassignedCount > 0) {
    memberRows.push([
      'Sem responsável atribuído',
      '—',
      String(diag.unassignedTodoCount),
      String(diag.unassignedInProgressCount),
      String(diag.unassignedDoneCount),
      String(diag.unassignedOverdueCount),
      String(diag.allUnassignedCount),
      '—',
    ]);
  }

  if (memberRows.length === 0) {
    memberRows.push(['Nenhum membro ou tarefa vinculada', '—', '0', '0', '0', '0', '0', '0%']);
  }

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Membro', 'Depto', 'A Fazer', 'Andamento', 'Concluídas', 'Atrasadas', 'Total', 'Taxa']],
    body: memberRows,
    theme: 'grid',
    headStyles: {
      fillColor: [28, 31, 38],
      textColor: [240, 242, 247],
      fontStyle: 'bold',
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    bodyStyles: {
      fillColor: [18, 20, 25],
      textColor: [183, 192, 207],
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    alternateRowStyles: { fillColor: [23, 26, 32] },
    styles: { fontSize: 9, cellPadding: 4 },
    didParseCell: (data) => {
      if (data.section === 'body') {
        if (data.column.index === 5 && Number(data.cell.raw) > 0) {
          data.cell.styles.textColor = [255, 146, 156];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 0 && String(data.cell.raw).startsWith('Sem responsável')) {
          data.cell.styles.textColor = [237, 193, 120];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // 4. Detalhamento de Tarefas do Projeto
  currentY = doc.lastAutoTable.finalY + 10;
  if (currentY > pageHeight - 40) {
    doc.addPage();
    paintBackground();
    currentY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(240, 242, 247);
  doc.text('3. Quadro Detalhado de Tarefas', 14, currentY);

  const members = project?.members || [];
  const taskRows =
    diag.tasks.length > 0
      ? diag.tasks.map((t) => {
          const assigneeName =
            t.assignee?.name ||
            members.find((m) => m.id === t.assigneeId)?.name ||
            'Sem responsável';
          const overdue = isTaskOverdue(t);
          const situation =
            t.status === 'concluido'
              ? 'Concluída'
              : overdue
              ? 'Atrasada'
              : 'No prazo';
          return [
            t.title,
            assigneeName,
            (t.priority || 'media').toUpperCase(),
            STATUS_LABEL[t.status] || t.status,
            t.dueDate ? formatDateLocal(t.dueDate) : 'Sem prazo',
            situation,
          ];
        })
      : [['Nenhuma tarefa cadastrada', '—', '—', '—', '—', '—']];

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Tarefa', 'Responsável', 'Prioridade', 'Status', 'Prazo', 'Situação']],
    body: taskRows,
    theme: 'grid',
    headStyles: {
      fillColor: [28, 31, 38],
      textColor: [240, 242, 247],
      fontStyle: 'bold',
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    bodyStyles: {
      fillColor: [18, 20, 25],
      textColor: [183, 192, 207],
      lineColor: [52, 59, 71],
      lineWidth: 0.1,
    },
    alternateRowStyles: { fillColor: [23, 26, 32] },
    styles: { fontSize: 8.5, cellPadding: 4 },
    didParseCell: (data) => {
      if (data.section === 'body') {
        if (data.column.index === 5) {
          if (data.cell.raw === 'Atrasada') {
            data.cell.styles.textColor = [255, 146, 156];
            data.cell.styles.fontStyle = 'bold';
          } else if (data.cell.raw === 'Concluída') {
            data.cell.styles.textColor = [108, 218, 165];
          }
        }
        if (data.column.index === 1 && data.cell.raw === 'Sem responsável') {
          data.cell.styles.textColor = [237, 193, 120];
        }
      }
    },
  });

  doc.save(`Relatorio_${project.name.replace(/\s+/g, '_')}.pdf`);
}

export default function ProjectReportModal({ project, isOpen, onClose }) {
  if (!isOpen || !project) return null;

  const diag = buildProjectDiagnostics(project);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        style={{ maxWidth: 780, width: '95%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--accent-blue)' }}>
                analytics
              </span>
              Relatório & Diagnóstico Executivo
            </h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {project.name} • Diagnóstico automático de gargalos e carga da equipe
            </p>
          </div>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1. RESUMO EXECUTIVO */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
              gap: 12,
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderTop: '3px solid var(--accent-green)',
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-green)' }}>
                {diag.completionRate}%
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Taxa de Conclusão ({diag.doneCount}/{diag.totalTasks})
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderTop: '3px solid var(--accent-blue)',
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-blue)' }}>
                {diag.inProgressCount} / {diag.todoCount}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Em Andamento / A Fazer
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderTop: `3px solid ${
                  diag.overdueCount > 0 ? 'var(--accent-red)' : 'var(--accent-green)'
                }`,
                borderRadius: 10,
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: diag.overdueCount > 0 ? 'var(--accent-red)' : 'var(--accent-green)',
                }}
              >
                {diag.overdueCount}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Tarefas Atrasadas
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderTop: `3px solid ${
                  diag.unassignedCount > 0 ? 'var(--accent-amber)' : 'var(--accent-green)'
                }`,
                borderRadius: 10,
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: diag.unassignedCount > 0 ? 'var(--accent-amber)' : 'var(--accent-green)',
                }}
              >
                {diag.unassignedCount}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Sem Responsável Atribuído
              </div>
            </div>
          </div>

          {/* 2. PRINCIPAIS GARGALOS DO PROJETO */}
          <div>
            <h4
              style={{
                fontSize: 14,
                fontWeight: 700,
                marginBottom: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--text-primary)',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--accent-amber)' }}>
                troubleshoot
              </span>
              Diagnóstico de Gargalos
            </h4>

            {diag.bottlenecks.length === 0 ? (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: 'var(--status-green-bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--accent-green)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  check_circle
                </span>
                <span>
                  Nenhum gargalo crítico identificado. Todas as tarefas estão no prazo e com
                  responsáveis atribuídos.
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {diag.bottlenecks.map((b, idx) => {
                  const isCritical = b.severity === 'critico';
                  const accentColor = isCritical ? 'var(--accent-red)' : 'var(--accent-amber)';
                  const bgColor = isCritical ? 'var(--status-red-bg)' : 'var(--status-amber-bg)';

                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderLeft: `3px solid ${accentColor}`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                      }}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 19, color: accentColor, marginTop: 1 }}
                      >
                        {b.icon}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '1px 7px',
                              borderRadius: 4,
                              background: bgColor,
                              color: accentColor,
                            }}
                          >
                            {b.label}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                            {b.title}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            marginTop: 4,
                            lineHeight: 1.45,
                          }}
                        >
                          {b.detail}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. DISTRIBUIÇÃO DE TAREFAS POR MEMBRO */}
          <div>
            <h4
              style={{
                fontSize: 14,
                fontWeight: 700,
                marginBottom: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--text-primary)',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--accent-blue)' }}>
                groups
              </span>
              Distribuição de Tarefas por Membro
            </h4>

            <div className="table-container" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
              <table style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th>Membro</th>
                    <th>Depto</th>
                    <th>A Fazer</th>
                    <th>Andamento</th>
                    <th>Concluídas</th>
                    <th>Atrasadas</th>
                    <th>Total</th>
                    <th>Conclusão</th>
                  </tr>
                </thead>
                <tbody>
                  {diag.memberDistribution.map((m) => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 600 }}>{m.name}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{m.department}</td>
                      <td>{m.todo}</td>
                      <td style={{ color: 'var(--accent-blue)' }}>{m.inProgress}</td>
                      <td style={{ color: 'var(--accent-green)' }}>{m.done}</td>
                      <td
                        style={{
                          color: m.overdue > 0 ? 'var(--accent-red)' : 'var(--text-muted)',
                          fontWeight: m.overdue > 0 ? 700 : 400,
                        }}
                      >
                        {m.overdue}
                      </td>
                      <td style={{ fontWeight: 600 }}>{m.total}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="progress-bar" style={{ width: 50, height: 5 }}>
                            <div
                              className="progress-bar-fill progress-blue"
                              style={{ width: `${m.rate}%` }}
                            />
                          </div>
                          <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{m.rate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {diag.allUnassignedCount > 0 && (
                    <tr style={{ background: 'var(--status-amber-bg)' }}>
                      <td style={{ fontWeight: 700, color: 'var(--accent-amber)' }}>
                        Sem responsável atribuído
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>—</td>
                      <td>{diag.unassignedTodoCount}</td>
                      <td>{diag.unassignedInProgressCount}</td>
                      <td>{diag.unassignedDoneCount}</td>
                      <td
                        style={{
                          color:
                            diag.unassignedOverdueCount > 0
                              ? 'var(--accent-red)'
                              : 'var(--text-muted)',
                          fontWeight: diag.unassignedOverdueCount > 0 ? 700 : 400,
                        }}
                      >
                        {diag.unassignedOverdueCount}
                      </td>
                      <td style={{ fontWeight: 700 }}>{diag.allUnassignedCount}</td>
                      <td style={{ color: 'var(--text-muted)' }}>—</td>
                    </tr>
                  )}

                  {diag.memberDistribution.length === 0 && diag.allUnassignedCount === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16 }}>
                        Nenhum membro ou tarefa vinculada a este projeto.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="modal-footer" style={{ marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Fechar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => exportProjectReportPDF(project)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                download
              </span>
              Baixar PDF Completo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

