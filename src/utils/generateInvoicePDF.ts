
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Invoice } from '../App';

function generateInvoicePDF(invoice: Invoice) {
  const doc = new jsPDF();

  const payments = invoice.payments || [];
  const totalPaid = payments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );
  const balance = invoice.amount - totalPaid;

  // Header
  doc.setFontSize(24);
  doc.setTextColor(22, 78, 80);
  doc.text('BILLWISE', 14, 20);

  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  doc.text('INVOICE', 150, 20);

  doc.setFontSize(10);
  doc.text(`Invoice Number: ${invoice.id}`, 14, 35);
  doc.text(`Invoice Date: ${invoice.date}`, 14, 42);
  doc.text(`Due Date: ${invoice.dueDate || '—'}`, 14, 49);

  // Customer
  doc.setFontSize(12);
  doc.setTextColor(22, 78, 80);
  doc.text('BILL TO', 14, 65);

  doc.setFontSize(10);
  doc.setTextColor(50, 50, 50);
  doc.text(invoice.customer, 14, 73);

  // Products and services
  autoTable(doc, {
    startY: 85,
    head: [['Description', 'Quantity', 'Unit Price (ETB)', 'Subtotal (ETB)']],
    body: (invoice.items || []).map((item) => [
      item.description,
      item.quantity.toString(),
      item.price.toFixed(2),
      (item.quantity * item.price).toFixed(2),
    ]),
    headStyles: {
      fillColor: [22, 78, 80],
    },
    styles: {
      fontSize: 9,
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 12;

  // Payment summary
  doc.setFontSize(11);
  doc.setTextColor(22, 78, 80);
  doc.text('PAYMENT SUMMARY', 14, finalY);

  doc.setFontSize(10);
  doc.setTextColor(50, 50, 50);
  doc.text(`Invoice Total: ETB ${invoice.amount.toFixed(2)}`, 14, finalY + 10);
  doc.text(`Amount Paid: ETB ${totalPaid.toFixed(2)}`, 14, finalY + 18);
  doc.text(`Outstanding: ETB ${balance.toFixed(2)}`, 14, finalY + 26);
  doc.text(`Status: ${invoice.status}`, 14, finalY + 34);

  // Payment history
  if (payments.length > 0) {
    autoTable(doc, {
      startY: finalY + 44,
      head: [['Payment Date', 'Method', 'Amount (ETB)']],
      body: payments.map((payment) => [
        payment.date,
        payment.method,
        payment.amount.toFixed(2),
      ]),
      headStyles: {
        fillColor: [36, 123, 120],
      },
      styles: {
        fontSize: 9,
      },
    });
  }

  // Footer
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(
    'Generated with Billwise',
    105,
    285,
    { align: 'center' }
  );

  // Download
  doc.save(`${invoice.id}.pdf`);
}

export default generateInvoicePDF;
