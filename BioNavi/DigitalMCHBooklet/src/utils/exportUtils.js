// Utility function to export data as PDF using browser print functionality
export const exportToPDF = (title, content) => {
  const printWindow = window.open('', '_blank')
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body {
            font-family: 'Inter', Arial, sans-serif;
            padding: 40px;
            color: #1F2937;
          }
          h1 {
            color: #3FBBC0;
            border-bottom: 3px solid #FF7B9C;
            padding-bottom: 10px;
            margin-bottom: 30px;
          }
          h2 {
            color: #3FBBC0;
            margin-top: 30px;
            margin-bottom: 15px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          th, td {
            border: 1px solid #E5E7EB;
            padding: 12px;
            text-align: left;
          }
          th {
            background-color: #F3F4F6;
            font-weight: 600;
          }
          .info-card {
            background: #F9FAFB;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
          }
          .timestamp {
            text-align: right;
            color: #6B7280;
            font-size: 12px;
            margin-top: 30px;
          }
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        ${content}
        <div class="timestamp">Generated on: ${new Date().toLocaleString()}</div>
      </body>
    </html>
  `
  
  printWindow.document.write(htmlContent)
  printWindow.document.close()
  
  // Wait for content to load, then trigger print
  setTimeout(() => {
    printWindow.print()
    // Optionally close after printing
    // printWindow.close()
  }, 250)
}

// Format medical record data for export
export const formatMedicalRecordForExport = (type, data) => {
  if (type === 'mother') {
    return `
      <div class="info-card">
        <h2>Patient Information</h2>
        <p><strong>Name:</strong> ${data.profile?.name || 'N/A'}</p>
        <p><strong>EDD:</strong> ${data.profile?.edd || 'N/A'}</p>
        <p><strong>Blood Type:</strong> ${data.profile?.bloodType || 'N/A'}</p>
      </div>
      
      <h2>Vital Signs</h2>
      <table>
        <tr>
          <th>Blood Pressure</th>
          <th>Weight (kg)</th>
        </tr>
        <tr>
          <td>${data.vitals?.bp || 'N/A'}</td>
          <td>${data.vitals?.weightKg || 'N/A'}</td>
        </tr>
      </table>
      
      <h2>ANC Visits</h2>
      <table>
        <tr>
          <th>Date</th>
          <th>Notes</th>
        </tr>
        ${(data.ancVisits || []).map(visit => `
          <tr>
            <td>${visit.date}</td>
            <td>${visit.notes}</td>
          </tr>
        `).join('')}
      </table>
    `
  } else {
    return `
      <div class="info-card">
        <h2>Child Information</h2>
        <p><strong>Name:</strong> ${data.profile?.name || 'N/A'}</p>
        <p><strong>Child ID:</strong> ${data.profile?.childId || 'N/A'}</p>
        <p><strong>Date of Birth:</strong> ${data.profile?.dob || 'N/A'}</p>
      </div>
      
      <h2>Growth Data</h2>
      <table>
        <tr>
          <th>Age</th>
          <th>Weight (kg)</th>
          <th>Length (cm)</th>
        </tr>
        ${(data.growth?.months || []).map((month, idx) => `
          <tr>
            <td>${month}</td>
            <td>${data.growth?.weightKg?.[idx] || 'N/A'}</td>
            <td>${data.growth?.lengthCm?.[idx] || 'N/A'}</td>
          </tr>
        `).join('')}
      </table>
      
      <h2>Immunization Records</h2>
      <table>
        <tr>
          <th>Vaccine</th>
          <th>Date</th>
          <th>Status</th>
        </tr>
        ${(data.immunizations || []).map(imm => `
          <tr>
            <td>${imm.vaccine}</td>
            <td>${imm.date}</td>
            <td>${imm.status}</td>
          </tr>
        `).join('')}
      </table>
    `
  }
}

