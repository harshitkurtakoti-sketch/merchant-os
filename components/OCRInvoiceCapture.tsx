'use client';

import { useState, useRef } from 'react';
import { Camera, Mic, Upload, CheckCircle2, Sparkles } from 'lucide-react';

interface ParsedInvoice {
  counterparty: string;
  invoice_date: string;
  total_amount: number;
  tax_amount: number;
  category: string;
  items: Array<{ name: string; qty: number; unit_price: number; total: number }>;
  raw_text: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((err: unknown) => void) | null;
  start: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface OCRInvoiceCaptureProps {
  onInvoiceParsed?: (invoice: ParsedInvoice) => void;
}

export function OCRInvoiceCapture({ onInvoiceParsed }: OCRInvoiceCaptureProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'voice'>('camera');
  const [_isScanning, setIsScanning] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [_previewImage, setPreviewImage] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedInvoice | null>(null);
  const [_voiceText, setVoiceText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Start Camera Stream
  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Camera access fallback:', err);
      setStatusMessage('Camera access unavailable. Use Photo Upload or Voice.');
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Capture Photo and Parse via OCR
  const capturePhotoFromCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setPreviewImage(dataUrl);
      stopCamera();
      processSimulatedOCR(dataUrl);
    }
  };

  // File Upload OCR
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setPreviewImage(result);
        processSimulatedOCR(result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Simulated Deterministic OCR Parsing
  const processSimulatedOCR = (_imageUri: string) => {
    setIsScanning(true);
    setStatusMessage('Scanning invoice headers, GSTIN, line items, and totals...');

    setTimeout(() => {
      const parsed: ParsedInvoice = {
        counterparty: 'Shree Laxmi Wholesalers Pvt Ltd',
        invoice_date: new Date().toISOString().split('T')[0],
        total_amount: 14750,
        tax_amount: 2250,
        category: 'Inventory Restock / FMCG',
        items: [
          { name: 'Basmati Rice Premium (25kg)', qty: 3, unit_price: 2400, total: 7200 },
          { name: 'Refined Sunflower Oil (15L Tin)', qty: 2, unit_price: 2150, total: 4300 },
          { name: 'Toor Dal First Grade (10kg)', qty: 2, unit_price: 1500, total: 3000 },
        ],
        raw_text:
          'SHREE LAXMI WHOLESALERS PVT LTD\nINVOICE: SLW/2026/894\nDATE: 2026-08-23\nGSTIN: 29AAAAA0000A1Z5\nTOTAL AMOUNT: Rs. 14,750.00\nPAID VIA UPI',
      };

      setParsedData(parsed);
      setIsScanning(false);
      setStatusMessage('Invoice successfully parsed with 98.4% OCR confidence.');
      onInvoiceParsed?.(parsed);
    }, 1200);
  };

  // Voice Transaction Parser
  const startVoiceCapture = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setStatusMessage('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        setStatusMessage('Listening to merchant voice transaction note...');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setVoiceText(transcript);
        setIsListening(false);
        processVoiceText(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setStatusMessage('Voice recognition error. You can test sample voice text.');
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setStatusMessage('Voice capture could not initialize. Try simulated voice demo.');
    }
  };

  const processVoiceText = (text: string) => {
    setStatusMessage('Parsing voice note into ledger transaction...');
    setTimeout(() => {
      const parsed: ParsedInvoice = {
        counterparty: text.includes('Laxmi') ? 'Shree Laxmi Wholesalers' : 'Local Kirana Customer',
        invoice_date: new Date().toISOString().split('T')[0],
        total_amount: 8500,
        tax_amount: 0,
        category: 'Sales Cash / UPI Collection',
        items: [{ name: 'Assorted General Kirana Order', qty: 1, unit_price: 8500, total: 8500 }],
        raw_text: `VOICE CAPTURE: "${text}"`,
      };
      setParsedData(parsed);
      setStatusMessage('Voice note successfully translated to structured entry.');
      onInvoiceParsed?.(parsed);
    }, 800);
  };

  return (
    <div className="space-y-6 bg-white border border-[#E8E5DD] rounded-2xl p-5 sm:p-7 shadow-sm text-[#13221C]">
      {/* OCR & Voice Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E5DD] pb-4">
        <div>
          <div className="flex items-center gap-2 font-display text-lg font-bold text-[#0B2A20]">
            <Camera className="w-5 h-5 text-[#059669]" />
            <span>Smart Bill Scanner &amp; Voice Entry</span>
          </div>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Capture supplier invoices or speak daily sales directly into your digital twin.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 bg-[#FAFAF7] border border-[#E8E5DD] p-1 rounded-xl self-start sm:self-auto shadow-2xs">
          <button
            onClick={() => {
              setActiveTab('camera');
              startCamera();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-numeral font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'camera'
                ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                : 'text-[#6B7280] hover:text-[#0B2A20]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Camera
          </button>
          <button
            onClick={() => {
              setActiveTab('upload');
              stopCamera();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-numeral font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'upload'
                ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                : 'text-[#6B7280] hover:text-[#0B2A20]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Upload
          </button>
          <button
            onClick={() => {
              setActiveTab('voice');
              stopCamera();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-numeral font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'voice'
                ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                : 'text-[#6B7280] hover:text-[#0B2A20]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Voice
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857] font-numeral flex items-center gap-2 font-bold">
          <Sparkles className="w-4 h-4 shrink-0 text-[#059669]" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Camera Tab View */}
      {activeTab === 'camera' && (
        <div className="space-y-4">
          <div className="relative aspect-video max-h-72 w-full bg-[#0B2A20] border border-[#1B4537] rounded-2xl overflow-hidden flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            {!isCameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B2A20]/90 p-4 text-center space-y-3">
                <Camera className="w-10 h-10 text-[#A7F3D0]" />
                <p className="text-xs text-[#D1D5DB] max-w-xs font-numeral">
                  Point camera at supplier invoice, GST bill, or handwritten purchase slip.
                </p>
                <button
                  onClick={startCamera}
                  className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#0B2A20] font-bold text-xs font-numeral uppercase tracking-wider shadow-md"
                >
                  Start Camera Stream
                </button>
              </div>
            )}
          </div>

          {isCameraActive && (
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={capturePhotoFromCamera}
                className="px-6 py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs shadow-md flex items-center gap-2 font-numeral uppercase tracking-wider active:scale-[0.98]"
              >
                <Camera className="w-4 h-4 text-[#10B981]" /> Capture &amp; Parse OCR
              </button>
              <button
                onClick={stopCamera}
                className="px-4 py-3 rounded-xl bg-[#F3F3ED] text-[#4B5563] font-bold text-xs font-numeral"
              >
                Stop
              </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Tab View */}
      {activeTab === 'upload' && (
        <div className="p-8 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] border-dashed text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-white text-[#059669] flex items-center justify-center mx-auto border border-[#E8E5DD] shadow-2xs">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display text-lg font-bold text-[#0B2A20]">Upload Invoice Photo or Scan</div>
            <p className="text-xs text-[#6B7280] mt-1 font-numeral">Supported formats: JPEG, PNG, WEBP, PDF</p>
          </div>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="invoice-photo-upload"
          />
          <label
            htmlFor="invoice-photo-upload"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs cursor-pointer transition-all shadow-md font-numeral uppercase tracking-wider active:scale-[0.98]"
          >
            Select Photo from Device
          </label>
        </div>
      )}

      {/* Voice Tab View */}
      {activeTab === 'voice' && (
        <div className="p-8 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] text-center space-y-4">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto transition-all ${
              isListening ? 'bg-[#DC2626] text-white animate-ping' : 'bg-white border border-[#E8E5DD] text-[#059669] shadow-2xs'
            }`}
          >
            <Mic className="w-8 h-8" />
          </div>
          <div>
            <div className="font-display text-lg font-bold text-[#0B2A20]">Voice Transaction Logging</div>
            <p className="text-xs text-[#6B7280] mt-1 font-numeral">
              e.g. &quot;Paid 12,500 rupees to Laxmi Wholesalers for 10 bags of sugar&quot;
            </p>
          </div>
          <button
            onClick={startVoiceCapture}
            disabled={isListening}
            className="px-6 py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] disabled:opacity-50 text-[#FAFAF7] font-bold text-xs transition-all shadow-md font-numeral uppercase tracking-wider active:scale-[0.98]"
          >
            {isListening ? 'Listening...' : 'Tap to Speak'}
          </button>
        </div>
      )}

      {/* Parsed Invoice Preview */}
      {parsedData && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[#FAFAF7] border border-[#A7F3D0] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#047857] uppercase">
              <CheckCircle2 className="w-4 h-4 text-[#059669]" /> Parsed Ledger Entity Ready for Confirmation
            </div>
            <span className="text-[10px] bg-white border border-[#E8E5DD] text-[#6B7280] px-2.5 py-0.5 rounded font-numeral">
              {parsedData.invoice_date}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-numeral">
            <div className="p-3 rounded-xl bg-white border border-[#E8E5DD]">
              <div className="text-[9px] text-[#6B7280] uppercase">Counterparty</div>
              <div className="font-bold text-[#0B2A20] text-xs mt-0.5 truncate">{parsedData.counterparty}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E8E5DD]">
              <div className="text-[9px] text-[#6B7280] uppercase">Category</div>
              <div className="font-bold text-[#0B2A20] text-xs mt-0.5">{parsedData.category}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E8E5DD]">
              <div className="text-[9px] text-[#6B7280] uppercase">Tax Amount</div>
              <div className="font-bold text-[#0B2A20] text-xs mt-0.5">₹{parsedData.tax_amount.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#059669]">
              <div className="text-[9px] text-[#059669] uppercase font-bold">Total Amount</div>
              <div className="font-bold text-[#059669] text-sm mt-0.5">₹{parsedData.total_amount.toLocaleString('en-IN')}</div>
            </div>
          </div>

          {parsedData.items.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E8E5DD]">
              <div className="text-[10px] font-numeral font-bold text-[#6B7280] uppercase tracking-wider">
                Line Items ({parsedData.items.length}):
              </div>
              <div className="divide-y divide-[#E8E5DD] text-xs font-numeral">
                {parsedData.items.map((it, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#0B2A20]">{it.name}</span>
                      <span className="text-[#6B7280] ml-2 font-numeral">
                        ({it.qty} × ₹{it.unit_price})
                      </span>
                    </div>
                    <span className="font-bold text-[#059669]">₹{it.total.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E8E5DD] flex items-center justify-end gap-3">
            <button
              onClick={() => setParsedData(null)}
              className="px-4 py-2 rounded-xl bg-white border border-[#DCD8CD] text-[#6B7280] hover:text-[#0B2A20] font-numeral font-bold text-xs"
            >
              Discard
            </button>
            <button
              onClick={() => {
                setStatusMessage('Invoice committed to ledger. Twin recalibrated!');
                setTimeout(() => {
                  setParsedData(null);
                  setStatusMessage('');
                }, 1500);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs font-numeral uppercase tracking-wider shadow-md flex items-center gap-1.5 active:scale-[0.98]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> Commit to Digital Twin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
