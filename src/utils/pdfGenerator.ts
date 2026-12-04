import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import type { ReportCardSnapshot } from '../types/academic';
import { formatReportPdfFilename } from './academicRules';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

const imageCache = new Map<string, LoadedImage>();

async function loadImageForPdf(src: string): Promise<LoadedImage | null> {
  if (!src) return null;
  if (imageCache.has(src)) return imageCache.get(src)!;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 400;
        canvas.height = img.naturalHeight || 400;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const loaded = { dataUrl, width: canvas.width, height: canvas.height };
        imageCache.set(src, loaded);
        resolve(loaded);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return '19 Desember 2026';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export async function generateStudentReportPdfBlob(
  snapshot: ReportCardSnapshot,
  options?: { blackAndWhite?: boolean }
): Promise<{ blob: Blob; filename: string }> {
  const bw = Boolean(options?.blackAndWhite);
  const accentColor: [number, number, number] = bw ? [0, 0, 0] : [17, 75, 50];
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const logo = await loadImageForPdf(snapshot.institution.logoPath);

  const drawOfficialHeader = (isFirstPage: boolean) => {
    if (logo) {
      const maxH = isFirstPage ? 22 : 14;
      const maxW = isFirstPage ? 22 : 14;
      const ratio = Math.min(maxW / logo.width, maxH / logo.height);
      const drawW = logo.width * ratio;
      const drawH = logo.height * ratio;
      doc.addImage(
        logo.dataUrl,
        'JPEG',
        marginX,
        isFirstPage ? 12 : 10,
        drawW,
        drawH
      );
    }

    const textStartX = marginX + (isFirstPage ? 26 : 18);
    const textCenterX = textStartX + (contentWidth - (isFirstPage ? 26 : 18)) / 2;

    doc.setFont('times', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(isFirstPage ? 11 : 9.5);
    doc.text('PUSAT KEGIATAN BELAJAR MASYARAKAT', textCenterX, isFirstPage ? 15 : 13, {
      align: 'center',
    });

    doc.setFontSize(isFirstPage ? 13 : 10.5);
    doc.setTextColor(...accentColor);
    doc.text(snapshot.institution.displayName, textCenterX, isFirstPage ? 20.5 : 17.5, {
      align: 'center',
    });

    doc.setFont('times', 'normal');
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(isFirstPage ? 8.5 : 7.5);
    const addrLines = doc.splitTextToSize(
      snapshot.institution.address,
      contentWidth - (isFirstPage ? 28 : 20)
    );
    doc.text(addrLines, textCenterX, isFirstPage ? 25 : 21.5, { align: 'center' });

    const contactLineParts = [`HP. ${snapshot.institution.phone}`];
    if (snapshot.institution.npsn) contactLineParts.push(`NPSN: ${snapshot.institution.npsn}`);
    if (snapshot.institution.email) contactLineParts.push(`Email: ${snapshot.institution.email}`);
    const afterAddrY = (isFirstPage ? 25 : 21.5) + addrLines.length * 3.5;
    doc.text(contactLineParts.join('  |  '), textCenterX, afterAddrY, { align: 'center' });

    const ruleY = Math.max(isFirstPage ? 36 : 27, afterAddrY + 2.5);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.7);
    doc.line(marginX, ruleY, pageWidth - marginX, ruleY);
    doc.setLineWidth(0.2);
    doc.line(marginX, ruleY + 1, pageWidth - marginX, ruleY + 1);
    return ruleY + 5;
  };

  // HALAMAN 1: IDENTITAS PESERTA DIDIK
  let y = drawOfficialHeader(true);
  y += 4;

  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('RAPOR PESERTA DIDIK', pageWidth / 2, y, { align: 'center' });
  y += 5.5;
  doc.setFontSize(11);
  doc.text(
    `PROGRAM PENDIDIKAN KESETARAAN ${snapshot.program.name.toUpperCase()} (${snapshot.program.equivalentLevel.toUpperCase()})`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 6;

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Tahun Pelajaran: ${snapshot.academicYear.label}   |   Semester: ${snapshot.academicYear.semester}`,
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 10;

  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...accentColor);
  doc.text('IDENTITAS PESERTA DIDIK', marginX, y);
  y += 4;

  const identityRows: Array<[string, string, string]> = [
    ['1.', 'Nama Lengkap Peserta Didik', snapshot.student.fullName],
    ['2.', 'Nomor Induk Siswa (NIS)', snapshot.student.nis],
    ['3.', 'Nomor Induk Siswa Nasional (NISN)', snapshot.student.nisn],
    [
      '4.',
      'Tempat, Tanggal Lahir',
      `${snapshot.student.birthPlace || '-'}, ${
        snapshot.student.birthDate ? formatTanggalIndonesia(snapshot.student.birthDate) : '-'
      }`,
    ],
    ['5.', 'Jenis Kelamin', snapshot.student.gender === 'L' ? 'Laki-laki' : 'Perempuan'],
    ['6.', 'Agama', snapshot.student.religion || '-'],
    ['7.', 'Alamat Peserta Didik', snapshot.student.address || '-'],
    ['8.', 'Program Pendidikan', `${snapshot.program.name} (${snapshot.program.equivalentLevel})`],
    ['9.', 'Kelas / Tingkatan', snapshot.schoolClass.name],
  ];

  if (snapshot.institution.showPhaseOnReport) {
    identityRows.push(['10.', 'Fase Pembelajaran', snapshot.student.phase || snapshot.schoolClass.phase]);
    identityRows.push(['11.', 'Tahun Pelajaran', snapshot.academicYear.label]);
    identityRows.push(['12.', 'Semester', snapshot.academicYear.semester]);
  } else {
    identityRows.push(['10.', 'Tahun Pelajaran', snapshot.academicYear.label]);
    identityRows.push(['11.', 'Semester', snapshot.academicYear.semester]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    styles: {
      font: 'times',
      fontSize: 10.5,
      cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 },
      textColor: [0, 0, 0],
    },
    columnStyles: {
      0: { cellWidth: 9 },
      1: { cellWidth: 66, fontStyle: 'bold' },
      2: { cellWidth: contentWidth - 75 },
    },
    body: identityRows.map(([no, label, val]) => [no, label, `:  ${val}`]),
  });

  // Signature box at bottom of Page 1 for parent/principal verification
  const p1BottomY = 235;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.text('Mengetahui,', marginX, p1BottomY);
  doc.text('Orang Tua / Wali Peserta Didik', marginX, p1BottomY + 5);
  doc.text('( ........................................... )', marginX, p1BottomY + 26);

  const rightSigX = pageWidth - marginX - 65;
  doc.text(
    `${snapshot.institution.reportPlace}, ${formatTanggalIndonesia(snapshot.institution.reportIssueDate)}`,
    rightSigX,
    p1BottomY
  );
  doc.text('Kepala PKBM,', rightSigX, p1BottomY + 5);
  doc.setFont('times', 'bold');
  doc.text(snapshot.institution.principalName, rightSigX, p1BottomY + 26);

  // HALAMAN 2 DAN SETERUSNYA: CAPAIAN HASIL BELAJAR
  doc.addPage();
  y = drawOfficialHeader(false);

  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text(
    `Nama: ${snapshot.student.fullName}   |   NIS/NISN: ${snapshot.student.nis} / ${snapshot.student.nisn}`,
    marginX,
    y
  );
  doc.text(
    `${snapshot.program.name} - ${snapshot.schoolClass.name}   |   ${snapshot.academicYear.semester} ${snapshot.academicYear.label}`,
    pageWidth - marginX,
    y,
    { align: 'right' }
  );
  y += 6;

  // A. CAPAIAN HASIL BELAJAR AKADEMIK
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('A. CAPAIAN HASIL BELAJAR', marginX, y);
  y += 3;

  const gradeHead = ['No', 'Mata Pelajaran'];
  if (snapshot.useNumericScore) gradeHead.push('Nilai');
  if (snapshot.usePredicate) gradeHead.push('Predikat');
  gradeHead.push('Deskripsi Capaian Pembelajaran');

  const gradeBody = snapshot.grades.map((g, idx) => {
    const row: Array<string | number> = [
      idx + 1,
      snapshot.institution.showSkkOnReport
        ? `${g.subjectName}\n(${g.skk} SKK)`
        : g.subjectName,
    ];
    if (snapshot.useNumericScore) row.push(g.finalScore > 0 ? g.finalScore : '-');
    if (snapshot.usePredicate) row.push(g.predicate || '-');
    row.push(g.competencyDescription);
    return row;
  });

  const gradeColStyles: Record<number, { cellWidth?: number; halign?: 'left' | 'center' | 'right' }> = {
    0: { cellWidth: 10, halign: 'center' },
    1: { cellWidth: 46, halign: 'left' },
  };
  let nextCol = 2;
  if (snapshot.useNumericScore) {
    gradeColStyles[nextCol++] = { cellWidth: 15, halign: 'center' };
  }
  if (snapshot.usePredicate) {
    gradeColStyles[nextCol++] = { cellWidth: 17, halign: 'center' };
  }
  gradeColStyles[nextCol] = { halign: 'left' };

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: 34, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: bw ? [235, 235, 235] : [236, 244, 240],
      textColor: [0, 0, 0],
      font: 'times',
      fontStyle: 'bold',
      fontSize: 9.5,
      lineWidth: 0.2,
      lineColor: [90, 90, 90],
      halign: 'center',
    },
    styles: {
      font: 'times',
      fontSize: 9,
      cellPadding: 2.4,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
      valign: 'top',
    },
    columnStyles: gradeColStyles,
    rowPageBreak: 'avoid',
    head: [gradeHead],
    body: gradeBody.length > 0 ? gradeBody : [['-', 'Belum ada mata pelajaran terdaftar', '-', '-', '-']],
  });

  const getLastY = () => (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;

  const ensureSpace = (neededMm: number) => {
    const cur = getLastY();
    if (cur + neededMm > pageHeight - 22) {
      doc.addPage();
      y = drawOfficialHeader(false) + 2;
      return y;
    }
    return cur + 7;
  };

  // B. PEMBERDAYAAN
  y = ensureSpace(38);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('B. PEMBERDAYAAN', marginX, y);

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: bw ? [235, 235, 235] : [236, 244, 240],
      textColor: [0, 0, 0],
      font: 'times',
      fontStyle: 'bold',
      fontSize: 9.5,
      lineWidth: 0.2,
      lineColor: [90, 90, 90],
    },
    styles: {
      font: 'times',
      fontSize: 9,
      cellPadding: 2.3,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
    },
    rowPageBreak: 'avoid',
    head: [['No', 'Nama Kegiatan', 'Aspek Penilaian', 'Hasil', 'Deskripsi Perkembangan']],
    body:
      snapshot.empowerments.length > 0
        ? snapshot.empowerments.map((item, idx) => [
            idx + 1,
            item.activityName,
            item.aspect,
            item.scoreOrPredicate,
            item.developmentDescription,
          ])
        : [['-', 'Belum ada catatan pemberdayaan pada semester ini', '-', '-', '-']],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 42 },
      2: { cellWidth: 34 },
      3: { cellWidth: 20, halign: 'center' },
    },
  });

  // C. KETERAMPILAN
  y = ensureSpace(38);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('C. KETERAMPILAN', marginX, y);

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: bw ? [235, 235, 235] : [236, 244, 240],
      textColor: [0, 0, 0],
      font: 'times',
      fontStyle: 'bold',
      fontSize: 9.5,
      lineWidth: 0.2,
      lineColor: [90, 90, 90],
    },
    styles: {
      font: 'times',
      fontSize: 9,
      cellPadding: 2.3,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
    },
    rowPageBreak: 'avoid',
    head: [['No', 'Jenis Keterampilan', 'Hasil Praktik / Proyek', 'Predikat', 'Deskripsi Kompetensi']],
    body:
      snapshot.skills.length > 0
        ? snapshot.skills.map((item, idx) => [
            idx + 1,
            `${item.skillName}\n(${item.material})`,
            `Praktik: ${item.practiceScore} / Proyek: ${item.projectScore}`,
            item.predicate,
            item.competencyDescription,
          ])
        : [['-', 'Belum ada penilaian keterampilan pada semester ini', '-', '-', '-']],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 44 },
      2: { cellWidth: 34 },
      3: { cellWidth: 20, halign: 'center' },
    },
  });

  // D. KEGIATAN KOKURIKULER
  y = ensureSpace(36);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('D. KEGIATAN KOKURIKULER', marginX, y);

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: bw ? [235, 235, 235] : [236, 244, 240],
      textColor: [0, 0, 0],
      font: 'times',
      fontStyle: 'bold',
      fontSize: 9.5,
      lineWidth: 0.2,
      lineColor: [90, 90, 90],
    },
    styles: {
      font: 'times',
      fontSize: 9,
      cellPadding: 2.3,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
    },
    rowPageBreak: 'avoid',
    head: [['No', 'Tema / Kegiatan Kokurikuler', 'Tujuan & Pengalaman Belajar', 'Capaian Peserta Didik']],
    body:
      snapshot.cocurriculars.length > 0
        ? snapshot.cocurriculars.map((item, idx) => [
            idx + 1,
            `${item.activityName}\n(${item.period})`,
            `${item.themeOrObjective}. ${item.description}`,
            item.outcome,
          ])
        : [['-', 'Belum ada kegiatan kokurikuler tercatat', '-', '-']],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 46 },
    },
  });

  // E. EKSTRAKURIKULER (opsional sesuai kebijakan lembaga)
  if (snapshot.institution.showExtracurricularOnReport && snapshot.extracurriculars.length > 0) {
    y = ensureSpace(32);
    doc.setFont('times', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...accentColor);
    doc.text('E. EKSTRAKURIKULER', marginX, y);

    autoTable(doc, {
      startY: y + 2.5,
      margin: { left: marginX, right: marginX, bottom: 18 },
      theme: 'grid',
      headStyles: {
        fillColor: bw ? [235, 235, 235] : [236, 244, 240],
        textColor: [0, 0, 0],
        font: 'times',
        fontStyle: 'bold',
        fontSize: 9.5,
        lineWidth: 0.2,
        lineColor: [90, 90, 90],
      },
      styles: {
        font: 'times',
        fontSize: 9,
        cellPadding: 2.3,
        textColor: [0, 0, 0],
        lineWidth: 0.2,
        lineColor: [120, 120, 120],
      },
      rowPageBreak: 'avoid',
      head: [['No', 'Nama Kegiatan Ekstrakurikuler', 'Predikat', 'Keterangan']],
      body: snapshot.extracurriculars.map((ex, idx) => [
        idx + 1,
        ex.activityName,
        ex.predicate,
        ex.notes,
      ]),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        2: { cellWidth: 26, halign: 'center' },
      },
    });
  }

  // REKAP KEHADIRAN & CATATAN WALI KELAS
  y = ensureSpace(56);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('REKAPITULASI KEHADIRAN', marginX, y);

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: marginX, right: marginX + 88, bottom: 18 },
    theme: 'grid',
    headStyles: {
      fillColor: bw ? [235, 235, 235] : [236, 244, 240],
      textColor: [0, 0, 0],
      font: 'times',
      fontStyle: 'bold',
      fontSize: 9.5,
      lineWidth: 0.2,
      lineColor: [90, 90, 90],
    },
    styles: {
      font: 'times',
      fontSize: 9.5,
      cellPadding: 2.2,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
    },
    head: [['Keterangan Ketidakhadiran', 'Jumlah']],
    body: [
      ['Sakit', `${snapshot.attendance.sickDays} hari`],
      ['Izin', `${snapshot.attendance.excusedDays} hari`],
      ['Tanpa Keterangan', `${snapshot.attendance.unexcusedDays} hari`],
    ],
    columnStyles: {
      1: { cellWidth: 28, halign: 'center' },
    },
  });

  y = ensureSpace(38);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentColor);
  doc.text('CATATAN WALI KELAS', marginX, y);

  const noteText = snapshot.homeroomNote
    ? `${snapshot.homeroomNote.developmentSummary}\nKelebihan: ${snapshot.homeroomNote.strengths || '-'}\nHal yang perlu ditingkatkan: ${snapshot.homeroomNote.improvementsNeeded || '-'}\nSaran semester berikutnya: ${snapshot.homeroomNote.nextSemesterAdvice || '-'}`
    : 'Belum ada catatan wali kelas pada semester ini.';

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 9.5,
      cellPadding: 3,
      textColor: [0, 0, 0],
      lineWidth: 0.2,
      lineColor: [120, 120, 120],
    },
    body: [[noteText]],
  });

  // KEPUTUSAN KENAIKAN KELAS (Hanya untuk Semester Genap dan sudah disahkan)
  if (
    snapshot.academicYear.semester === 'Genap' &&
    snapshot.promotionDecision &&
    snapshot.promotionDecision.approvedByPrincipal
  ) {
    y = ensureSpace(28);
    doc.setFont('times', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...accentColor);
    doc.text('KEPUTUSAN KENAIKAN KELAS / KELULUSAN', marginX, y);

    autoTable(doc, {
      startY: y + 2.5,
      margin: { left: marginX, right: marginX, bottom: 18 },
      theme: 'grid',
      styles: {
        font: 'times',
        fontSize: 9.5,
        cellPadding: 3,
        textColor: [0, 0, 0],
        lineWidth: 0.2,
        lineColor: [120, 120, 120],
      },
      body: [
        [
          `Berdasarkan hasil capaian pembelajaran dan pertimbangan dewan tutor PKBM Muzakki Kotabaru, peserta didik dinyatakan: ${snapshot.promotionDecision.decision.toUpperCase()} (${snapshot.promotionDecision.targetClassLabel || '-'})`,
        ],
      ],
    });
  }

  // PENGESAHAN
  y = ensureSpace(46);
  const sigTop = y + 3;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);

  doc.text('Wali Kelas,', marginX + 10, sigTop + 5);
  doc.setFont('times', 'bold');
  doc.text(snapshot.homeroomTeacherName, marginX + 10, sigTop + 28);

  const principalSigX = pageWidth - marginX - 68;
  doc.setFont('times', 'normal');
  doc.text(
    `${snapshot.institution.reportPlace}, ${formatTanggalIndonesia(snapshot.institution.reportIssueDate)}`,
    principalSigX,
    sigTop
  );
  doc.text('Kepala PKBM Muzakki Kotabaru,', principalSigX, sigTop + 5);

  if (snapshot.institution.stampDataUrl) {
    const stampImg = await loadImageForPdf(snapshot.institution.stampDataUrl);
    if (stampImg) {
      doc.addImage(stampImg.dataUrl, 'JPEG', principalSigX - 8, sigTop + 7, 18, 18);
    }
  }
  if (snapshot.institution.principalSignatureDataUrl) {
    const sigImg = await loadImageForPdf(snapshot.institution.principalSignatureDataUrl);
    if (sigImg) {
      doc.addImage(sigImg.dataUrl, 'JPEG', principalSigX + 4, sigTop + 8, 28, 14);
    }
  }

  doc.setFont('times', 'bold');
  doc.text(snapshot.institution.principalName, principalSigX, sigTop + 28);

  // Add consistent page footer with page numbers on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `Rapor Peserta Didik — ${snapshot.institution.displayName} | ${snapshot.student.fullName}`,
      marginX,
      pageHeight - 9
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
      align: 'right',
    });
  }

  const filename = formatReportPdfFilename({
    studentName: snapshot.student.fullName,
    programName: snapshot.program.name,
    className: snapshot.schoolClass.name,
    semester: snapshot.academicYear.semester,
    academicYearLabel: snapshot.academicYear.label,
  });

  return {
    blob: doc.output('blob'),
    filename,
  };
}

export async function generateBatchReportZip(
  snapshots: ReportCardSnapshot[],
  zipFilename: string,
  options?: { blackAndWhite?: boolean }
): Promise<{ blob: Blob; filename: string; count: number }> {
  const zip = new JSZip();
  for (const snap of snapshots) {
    const { blob, filename } = await generateStudentReportPdfBlob(snap, options);
    zip.file(filename, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { blob: zipBlob, filename: zipFilename, count: snapshots.length };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
