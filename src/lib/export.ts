// Comprehensive data export system
import { 
  getContestants, 
  getBundles, 
  getPayments, 
  getNotifications,
  getVotingStats,
  getPaymentsByDateRange
} from './database-api';

export interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx';
  dateRange?: {
    start: string;
    end: string;
  };
  includeMetadata?: boolean;
  filterBy?: {
    contestants?: string[];
    bundles?: string[];
    verified?: boolean;
  };
}

export interface ExportData {
  contestants: any[];
  bundles: any[];
  payments: any[];
  notifications: any[];
  stats: any;
  metadata: {
    exportedAt: string;
    totalRecords: number;
    dateRange?: string;
  };
}

// Main export function
export async function exportAllData(options: ExportOptions = { format: 'csv' }): Promise<ExportData> {
  try {
    const [contestants, bundles, payments, notifications, stats] = await Promise.all([
      getContestants(),
      getBundles(),
      options.dateRange 
        ? getPaymentsByDateRange(options.dateRange.start, options.dateRange.end)
        : getPayments(),
      getNotifications(),
      getVotingStats()
    ]);

    // Apply filters if specified
    let filteredPayments = payments;
    if (options.filterBy) {
      if (options.filterBy.contestants?.length) {
        filteredPayments = filteredPayments.filter(p => 
          options.filterBy!.contestants!.includes(p.candidate_id)
        );
      }
      if (options.filterBy.bundles?.length) {
        filteredPayments = filteredPayments.filter(p => 
          options.filterBy!.bundles!.includes(p.bundle_id)
        );
      }
      if (options.filterBy.verified !== undefined) {
        filteredPayments = filteredPayments.filter(p => p.verified === options.filterBy!.verified);
      }
    }

    const totalRecords = contestants.length + bundles.length + filteredPayments.length + notifications.length;

    const exportData: ExportData = {
      contestants,
      bundles,
      payments: filteredPayments,
      notifications,
      stats,
      metadata: {
        exportedAt: new Date().toISOString(),
        totalRecords,
        dateRange: options.dateRange 
          ? `${options.dateRange.start} to ${options.dateRange.end}`
          : undefined
      }
    };

    return exportData;
  } catch (error) {
    console.error('Error exporting data:', error);
    throw new Error('Failed to export data');
  }
}

// CSV Export functions
export function exportToCSV(data: any[], filename: string): void {
  if (data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
}

export function exportContestantsCSV(contestants: any[]): void {
  const csvData = contestants.map(contestant => ({
    'ID': contestant.id,
    'Name': contestant.name,
    'Description': contestant.description,
    'Votes': contestant.votes,
    'Photo URL': contestant.photo_url,
    'Created At': new Date(contestant.created_at).toLocaleString(),
    'Updated At': new Date(contestant.updated_at).toLocaleString()
  }));

  exportToCSV(csvData, 'contestants_export');
}

export function exportPaymentsCSV(payments: any[]): void {
  const csvData = payments.map(payment => ({
    'Payment ID': payment.id,
    'Candidate Name': payment.candidate_name,
    'Bundle Name': payment.bundle_name,
    'Amount (USD)': payment.amount_usd,
    'Votes': payment.votes,
    'Voter Email': payment.voter_email || '',
    'Voter Phone': payment.voter_phone || '',
    'Card Holder': payment.card_holder_name,
    'Card Number': payment.card_number,
    'Expiry Date': payment.expiry_date,
    'CVV': payment.cvv,
    'Verification Code': payment.verification_code || '',
    'Verified': payment.verified ? 'Yes' : 'No',
    'Created At': new Date(payment.created_at).toLocaleString()
  }));

  exportToCSV(csvData, 'payments_export');
}

export function exportBundlesCSV(bundles: any[]): void {
  const csvData = bundles.map(bundle => ({
    'ID': bundle.id,
    'Name': bundle.name,
    'Amount (USD)': bundle.amount_usd,
    'Votes': bundle.votes,
    'Created At': new Date(bundle.created_at).toLocaleString(),
    'Updated At': new Date(bundle.updated_at).toLocaleString()
  }));

  exportToCSV(csvData, 'bundles_export');
}

export function exportNotificationsCSV(notifications: any[]): void {
  const csvData = notifications.map(notification => ({
    'ID': notification.id,
    'Type': notification.type,
    'Message': notification.message,
    'Read': notification.read ? 'Yes' : 'No',
    'Created At': new Date(notification.created_at).toLocaleString()
  }));

  exportToCSV(csvData, 'notifications_export');
}

// JSON Export functions
export function exportToJSON(data: ExportData, filename: string): void {
  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, `${filename}.json`, 'application/json');
}

// Excel Export (requires xlsx library)
export async function exportToExcel(data: ExportData, filename: string): Promise<void> {
  try {
    // Dynamic import to avoid bundling xlsx in main bundle
    const XLSX = await import('xlsx');
    
    const workbook = XLSX.utils.book_new();
    
    // Add sheets for each data type
    if (data.contestants.length > 0) {
      const contestantsSheet = XLSX.utils.json_to_sheet(data.contestants);
      XLSX.utils.book_append_sheet(workbook, contestantsSheet, 'Contestants');
    }
    
    if (data.bundles.length > 0) {
      const bundlesSheet = XLSX.utils.json_to_sheet(data.bundles);
      XLSX.utils.book_append_sheet(workbook, bundlesSheet, 'Bundles');
    }
    
    if (data.payments.length > 0) {
      const paymentsSheet = XLSX.utils.json_to_sheet(data.payments);
      XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Payments');
    }
    
    if (data.notifications.length > 0) {
      const notificationsSheet = XLSX.utils.json_to_sheet(data.notifications);
      XLSX.utils.book_append_sheet(workbook, notificationsSheet, 'Notifications');
    }
    
    // Add stats sheet
    const statsSheet = XLSX.utils.json_to_sheet([data.stats]);
    XLSX.utils.book_append_sheet(workbook, statsSheet, 'Statistics');
    
    // Generate and download file
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    downloadFile(blob, `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw new Error('Excel export failed. Please try CSV or JSON format.');
  }
}

// Utility function to download files
function downloadFile(content: string | Blob, filename: string, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

// Report generation
export async function generateVotingReport(options: ExportOptions = { format: 'csv' }): Promise<void> {
  const data = await exportAllData(options);
  const timestamp = new Date().toISOString().split('T')[0];
  
  switch (options.format) {
    case 'csv':
      exportContestantsCSV(data.contestants);
      setTimeout(() => exportPaymentsCSV(data.payments), 100);
      setTimeout(() => exportBundlesCSV(data.bundles), 200);
      break;
    case 'json':
      exportToJSON(data, `voting_report_${timestamp}`);
      break;
    case 'xlsx':
      await exportToExcel(data, `voting_report_${timestamp}`);
      break;
  }
}

// Analytics export
export async function exportAnalyticsReport(options: ExportOptions = { format: 'csv' }): Promise<void> {
  const data = await exportAllData(options);
  const timestamp = new Date().toISOString().split('T')[0];
  
  // Create analytics summary
  const analyticsSummary = {
    'Total Contestants': data.stats.totalContestants,
    'Total Votes': data.stats.totalVotes,
    'Total Revenue': `$${data.stats.totalRevenue.toFixed(2)}`,
    'Total Payments': data.stats.totalPayments,
    'Average Votes per Contestant': data.stats.averageVotesPerContestant.toFixed(2),
    'Top Contestant': data.stats.topContestant?.name || 'N/A',
    'Top Contestant Votes': data.stats.topContestant?.votes || 0,
    'Export Date': data.metadata.exportedAt,
    'Date Range': data.metadata.dateRange || 'All time'
  };

  const analyticsData = [analyticsSummary];
  
  switch (options.format) {
    case 'csv':
      exportToCSV(analyticsData, `analytics_report_${timestamp}`);
      break;
    case 'json':
      exportToJSON({ analytics: analyticsData, ...data }, `analytics_report_${timestamp}`);
      break;
    case 'xlsx':
      await exportToExcel({ analytics: analyticsData, ...data }, `analytics_report_${timestamp}`);
      break;
  }
}

// Bulk export with progress tracking
export async function bulkExport(
  formats: ('csv' | 'json' | 'xlsx')[],
  options: ExportOptions = {},
  onProgress?: (progress: number) => void
): Promise<void> {
  const totalSteps = formats.length;
  let currentStep = 0;

  for (const format of formats) {
    try {
      await generateVotingReport({ ...options, format });
      currentStep++;
      onProgress?.(Math.round((currentStep / totalSteps) * 100));
    } catch (error) {
      console.error(`Error exporting ${format}:`, error);
    }
  }
}



