import { NextRequest, NextResponse } from 'next/server';
import { jsPDF } from 'jspdf';
import { DESTINATIONS } from '@/data/destinations';
import { generateTripPlan, getWeekdayFromIsoDate } from '@/lib/planner';
import { DEFAULT_START_DATE, DEFAULT_TRIP_INPUT } from '@/lib/urlState';
import { DestinationId } from '@/types/planner';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const destId = (searchParams.get('dest') ?? 'rajshahi') as DestinationId;
  const destination = DESTINATIONS[destId] ?? DESTINATIONS.rajshahi;

  const days = Math.min(7, Math.max(1, Number(searchParams.get('days')) || 2));
  const nights = Math.min(6, Math.max(0, Number(searchParams.get('nights')) || 1));
  const startDate = searchParams.get('startDate') || DEFAULT_START_DATE;
  const trimDistant = searchParams.get('trimDistant') === '1';

  const plan = generateTripPlan(
    {
      ...DEFAULT_TRIP_INPUT,
      destinationId: destination.id,
      days,
      nights,
      startDate,
      startWeekday: getWeekdayFromIsoDate(startDate),
      lang: 'en',
    },
    { trimDistant },
  );

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const addLine = (
    text: string,
    fontSize: number,
    bold = false,
    gapAfter = 6,
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      if (y > pageHeight - 48) {
        doc.addPage();
        y = 48;
      }
      doc.text(line, margin, y);
      y += fontSize * 1.35;
    }
    y += gapAfter;
  };

  addLine(`GhureBerai - ${destination.name}`, 18, true, 4);
  addLine(
    `${plan.days.length} ${plan.days.length === 1 ? 'Day' : 'Days'} - ${destination.region}`,
    11,
    false,
    14,
  );

  for (const day of plan.days) {
    addLine(`Day ${day.dayNumber} - ${day.title}`, 13, true, 4);
    day.stops.forEach((s, idx) => {
      addLine(`${idx + 1}. ${s.title} (${s.timeRange})`, 11, true, 2);
      if (s.description) {
        addLine(s.description, 10, false, 6);
      }
    });
    y += 6;
  }

  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="ghureberai-${destination.id}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
