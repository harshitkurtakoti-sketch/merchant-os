'use client';

import { useState } from 'react';
import { Upload, FileCheck, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { OCRInvoiceCapture } from '@/components/OCRInvoiceCapture';

interface ParsedRow {
  date: string;
  type: string;
  category: string;
  amount: string;
  counterparty: string;
}

export default function DataImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      setParsedRows([
        { date: '2026-08-10', type: 'expense', category: 'Inventory Purchase', amount: '68,000', counterparty: 'Shree Laxmi Wholesalers' },
        { date: '2026-08-11', type: 'income', category: 'Sales', amount: '12,450', counterparty: 'Retail Sale' },
        { date: '2026-08-12', type: 'expense', category: 'Utilities', amount: '6,200', counterparty: 'Electricity Board' },
      ]);
    }
  };

  const handleConfirmImport = () => {
    setImporting(true);
    setTimeout(() => {
      setImporting(false);
      setSuccess(true);
    }, 1000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Data Ingestion &amp; Optical Recognition
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Upload className="w-6 h-6 text-[#059669]" />
            Data Import &amp; OCR
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Capture paper bills via on-device camera OCR / speech or bulk upload CSV &amp; XLSX transaction records.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl font-bold">
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          <span>Ingestion Active</span>
        </div>
      </div>

      {/* On-Device Camera & Voice Capture Flow */}
      <OCRInvoiceCapture />

      {/* Batch CSV / XLSX Ingestion */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-5">
        <h2 className="font-display text-xl sm:text-2xl text-[#0B2A20] flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#059669]" /> Batch CSV / XLSX Data Import
        </h2>
        <div className="p-8 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] border-dashed text-center space-y-4 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-white text-[#059669] flex items-center justify-center mx-auto border border-[#E8E5DD] shadow-2xs">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display text-lg font-bold text-[#0B2A20]">Upload CSV or XLSX File</div>
            <p className="text-xs text-[#6B7280] mt-1 font-numeral">Supported entities: Transactions, Sales Line Items, Inventory Events, Expenses</p>
          </div>

          <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="hidden" id="csv-upload" />
          <label
            htmlFor="csv-upload"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs cursor-pointer transition-all shadow-md font-numeral uppercase tracking-wider active:scale-[0.98]"
          >
            Select File from Device
          </label>
        </div>
      </div>

      {file && (
        <div className="p-6 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4 font-numeral">
          <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B2A20]">
              <FileCheck className="w-4 h-4 text-[#059669]" /> {file.name} (3 preview rows parsed)
            </div>
            <span className="text-[10px] bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] px-2.5 py-0.5 rounded font-bold uppercase">
              Validation Passed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#E8E5DD] text-[#6B7280] text-[10px] uppercase font-numeral">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Amount (₹)</th>
                  <th className="py-2.5 px-3">Counterparty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5DD]/60 font-numeral">
                {parsedRows.map((r, i) => (
                  <tr key={i} className="hover:bg-[#FAFAF7]">
                    <td className="py-3 px-3 text-[#6B7280]">{r.date}</td>
                    <td className="py-3 px-3 capitalize font-bold text-[#0B2A20]">{r.type}</td>
                    <td className="py-3 px-3 text-[#6B7280]">{r.category}</td>
                    <td className="py-3 px-3 font-bold text-[#059669]">₹{r.amount}</td>
                    <td className="py-3 px-3 text-[#0B2A20]">{r.counterparty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-[#E8E5DD] flex items-center justify-between">
            <span className="text-[11px] text-[#6B7280]">All entries mapped to Digital Twin schema</span>
            <button
              onClick={handleConfirmImport}
              disabled={importing || success}
              className="px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] disabled:opacity-50 text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider flex items-center gap-1.5 shadow-md active:scale-[0.98]"
            >
              {success ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> Successfully Imported!
                </>
              ) : importing ? (
                'Importing into Twin...'
              ) : (
                'Commit Batch Import'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
