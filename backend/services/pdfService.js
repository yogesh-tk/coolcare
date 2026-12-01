const PDFDocument = require('pdfkit');

const formatCurrency = (val) => `INR ${Number(val || 0).toFixed(2)}`;

const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const generateBillPDFBuffer = (bill) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 45, size: 'A4' });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const customer = bill.customerId || {};
      const complaint = bill.complaintId || {};
      const worker = bill.workerId || {};

      // Header Banner
      doc.rect(0, 0, doc.page.width, 96).fill('#0b1730');
      // Snowflake / AC emblem circle
      doc.circle(68, 48, 20).fill('#2563eb');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(16).text('CC', 56, 41);

      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text(process.env.BUSINESS_LEGAL_NAME || 'CoolCare', 100, 28, { width: 280 });
      doc.fillColor('#bae6fd').font('Helvetica').fontSize(10).text('AC Service Management System', 100, 54);
      doc.fontSize(8).text(`${process.env.BUSINESS_ADDRESS || 'Madurai, Tamil Nadu'} | ${process.env.BUSINESS_CONTACT || '+91 98765 43210'} | ${process.env.BUSINESS_EMAIL || 'support@coolcare.com'}`, 100, 68, { width: 285 });

      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(13).text(bill.supplierGstin ? 'TAX INVOICE' : 'SERVICE INVOICE', 390, 32, { align: 'right', width: 160 });
      doc.fillColor('#38bdf8').font('Helvetica').fontSize(10).text(`#${bill.billNumber}`, 400, 54, { align: 'right', width: 150 });

      doc.moveDown(3);
      let y = 115;

      // Meta & Customer Details Box
      doc.fillColor('#0f1b33').font('Helvetica-Bold').fontSize(11).text('Bill To:', 45, y);
      doc.font('Helvetica').fontSize(10).fillColor('#334155')
        .text(customer.fullName || 'Customer', 45, y + 16)
        .text(`Mobile: ${customer.mobile || '-'}`, 45, y + 31)
        .text(`Address: ${complaint.serviceAddress || customer.address || '-'}`, 45, y + 46, { width: 250 })
        .text(`Customer GSTIN: ${bill.customerGstin || 'Unregistered'}`, 45, y + 64, { width: 250 });

      doc.fillColor('#0f1b33').font('Helvetica-Bold').fontSize(11).text('Invoice & Service Info:', 320, y);
      doc.font('Helvetica').fontSize(10).fillColor('#334155')
        .text(`Complaint ID: ${complaint.complaintId || '-'}`, 320, y + 16)
        .text(`Invoice Date: ${formatDate(bill.createdAt)}`, 320, y + 31)
        .text(`AC Unit: ${complaint.acBrandName || '-'} ${complaint.acModelName || ''} (${complaint.acCapacity || '-'})`, 320, y + 46, { width: 230 })
        .text(`Technician: ${worker.fullName || 'Admin Direct'}`, 320, y + 61)
        .text(`Approval Status: ${bill.approvalStatus}`, 320, y + 76)
        .text(`Supplier GSTIN: ${bill.supplierGstin || 'Not configured'}`, 320, y + 91, { width: 230 });

      y += 122;

      // Service Description
      doc.rect(45, y, 505, 42).fill('#eef6ff');
      doc.fillColor('#1d4ed8').font('Helvetica-Bold').fontSize(10).text('Service Description', 55, y + 8);
      doc.fillColor('#0f1b33').font('Helvetica').fontSize(9.5).text(
        `${complaint.title || complaint.problemCategory || 'AC Service'} — ${complaint.description || ''}`,
        55,
        y + 22,
        { width: 485, ellipsis: true }
      );

      y += 58;

      // Table Header
      doc.rect(45, y, 505, 24).fill('#1d4ed8');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9.5)
        .text('Description', 55, y + 7, { width: 220 })
        .text('Category', 280, y + 7, { width: 85 })
        .text('Qty', 370, y + 7, { width: 35, align: 'right' })
        .text('Unit Price', 415, y + 7, { width: 65, align: 'right' })
        .text('Total', 485, y + 7, { width: 55, align: 'right' });

      y += 28;

      const rows = (bill.items && bill.items.length > 0)
        ? bill.items
        : [
            { description: 'Labour Charges', category: 'Labour', quantity: 1, unitPrice: bill.labourCharges, totalPrice: bill.labourCharges },
            { description: 'Equipment Charges', category: 'Equipment', quantity: 1, unitPrice: bill.equipmentCharges, totalPrice: bill.equipmentCharges },
            { description: 'Spare Parts Charges', category: 'Spare Parts', quantity: 1, unitPrice: bill.sparePartsCharges, totalPrice: bill.sparePartsCharges },
            { description: 'Gas Refilling Charges', category: 'Gas Refilling', quantity: 1, unitPrice: bill.gasRefillingCharges, totalPrice: bill.gasRefillingCharges },
            { description: 'Additional Service Charges', category: 'Additional', quantity: 1, unitPrice: bill.additionalCharges, totalPrice: bill.additionalCharges }
          ].filter((r) => Number(r.totalPrice) > 0);

      rows.forEach((item, idx) => {
        if (idx % 2 === 1) {
          doc.rect(45, y - 3, 505, 22).fill('#f8fafc');
        }
        doc.fillColor('#0f1b33').font('Helvetica').fontSize(9.5)
          .text(item.description, 55, y + 2, { width: 220 })
          .text(item.category || '-', 280, y + 2, { width: 85 })
          .text(String(item.quantity), 370, y + 2, { width: 35, align: 'right' })
          .text(Number(item.unitPrice).toFixed(2), 415, y + 2, { width: 65, align: 'right' })
          .text(Number(item.totalPrice).toFixed(2), 485, y + 2, { width: 55, align: 'right' });
        y += 22;
      });

      y += 12;

      // Charge Category Breakdown + Totals
      doc.moveTo(45, y).lineTo(550, y).stroke('#cbd5e1');
      y += 14;

      const summaryLeftX = 45;
      doc.fillColor('#475569').font('Helvetica-Bold').fontSize(9.5).text('Charge Summary', summaryLeftX, y);
      doc.font('Helvetica').fontSize(9).fillColor('#334155')
        .text(`Labour Charges: ${formatCurrency(bill.labourCharges)}`, summaryLeftX, y + 16)
        .text(`Equipment Charges: ${formatCurrency(bill.equipmentCharges)}`, summaryLeftX, y + 30)
        .text(`Spare Parts: ${formatCurrency(bill.sparePartsCharges)}`, summaryLeftX, y + 44)
        .text(`Gas Refilling: ${formatCurrency(bill.gasRefillingCharges)}`, summaryLeftX, y + 58)
        .text(`Additional Charges: ${formatCurrency(bill.additionalCharges)}`, summaryLeftX, y + 72);

      const totX = 340;
      doc.font('Helvetica').fontSize(10).fillColor('#334155')
        .text('Subtotal:', totX, y)
        .text(formatCurrency(bill.subtotal), 440, y, { align: 'right', width: 105 })
        .text(`CGST (${bill.taxType === 'INTRA_STATE' ? bill.gstPercent / 2 : 0}%):`, totX, y + 18)
        .text(formatCurrency(bill.cgstAmount), 440, y + 18, { align: 'right', width: 105 })
        .text(`SGST (${bill.taxType === 'INTRA_STATE' ? bill.gstPercent / 2 : 0}%):`, totX, y + 34)
        .text(formatCurrency(bill.sgstAmount), 440, y + 34, { align: 'right', width: 105 })
        .text(`IGST (${bill.taxType === 'INTER_STATE' ? bill.gstPercent : 0}%):`, totX, y + 50)
        .text(formatCurrency(bill.igstAmount), 440, y + 50, { align: 'right', width: 105 })
        .text('Discount:', totX, y + 36)
        .text(`- ${formatCurrency(bill.discount)}`, 440, y + 36, { align: 'right', width: 105 });

      doc.rect(totX - 10, y + 70, 220, 28).fill('#eef6ff');
      doc.fillColor('#1d4ed8').font('Helvetica-Bold').fontSize(12)
        .text('Total Amount:', totX, y + 77)
        .text(formatCurrency(bill.totalAmount), 435, y + 77, { align: 'right', width: 110 });

      y += 124;
      if (bill.notes) {
        doc.fillColor('#475569').font('Helvetica-Bold').fontSize(9.5).text('Notes:', 45, y);
        doc.font('Helvetica').fontSize(9).text(bill.notes, 45, y + 14, { width: 500 });
      }

      doc.fillColor('#94a3b8').fontSize(8.5).text(
        `Place of Supply: ${bill.placeOfSupply || 'Tamil Nadu'} | HSN/SAC: ${bill.hsnSac || '9987'} | This is a computer-generated tax invoice.`,
        45,
        doc.page.height - 50,
        { align: 'center', width: 505 }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = { generateBillPDFBuffer };
