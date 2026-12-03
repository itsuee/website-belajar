import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  ChevronDown,
  FileText,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type { NoteAttachment } from '../types/study';
import { validateAttachmentFile } from '../utils/studyLogic';

interface StudyInputPanelProps {
  isLoading: boolean;
  initialTopic?: string;
  initialFocus?: string;
  onGenerate: (payload: {
    topic: string;
    focus?: string;
    notesText?: string;
    attachment?: NoteAttachment | null;
  }) => void;
  onLoadSamplePreview: () => void;
  hasActiveLesson: boolean;
}

const SUGGESTED_TOPICS = [
  'Biologi Campbell Bab Sel',
  'Pengantar Akuntansi: Persamaan Dasar',
  'Hukum Perdata: Perikatan & Kontrak',
  'Mikroekonomi: Permintaan & Penawaran',
];

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function StudyInputPanel({
  isLoading,
  initialTopic = '',
  initialFocus = '',
  onGenerate,
  onLoadSamplePreview,
  hasActiveLesson,
}: StudyInputPanelProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [focus, setFocus] = useState(initialFocus);
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [notesText, setNotesText] = useState('');
  const [attachment, setAttachment] = useState<NoteAttachment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateAttachmentFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.ok) {
      setFormError(validation.error ?? 'File belum bisa dibaca.');
      e.target.value = '';
      return;
    }

    setFormError(null);

    if (validation.kind === 'txt') {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setAttachment({
          fileName: file.name,
          mimeType: 'text/plain',
          textContent: text,
        });
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        setAttachment({
          fileName: file.name,
          mimeType: 'application/pdf',
          base64Data: base64,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    const combinedText = [notesText.trim(), attachment?.textContent?.trim()]
      .filter(Boolean)
      .join('\n\n');

    if (!cleanTopic && !combinedText && !attachment?.base64Data) {
      setFormError(
        'Ketik judul buku, bab materi, atau topik ujian dulu ya supaya aku bisa merangkumkannya.'
      );
      return;
    }

    setFormError(null);
    onGenerate({
      topic: cleanTopic,
      focus: focus.trim() || undefined,
      notesText: combinedText || undefined,
      attachment: attachment?.base64Data ? attachment : null,
    });
  };

  return (
    <section
      aria-labelledby="study-input-heading"
      className="bg-[#F3EFEA] border border-[#E5DFD5] rounded-xl p-5 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
        <div>
          <h2
            id="study-input-heading"
            className="font-serif text-2xl sm:text-[26px] font-medium text-[#2C2A29]"
          >
            Mau Belajar Apa Hari Ini?
          </h2>
          <p className="mt-1 text-sm text-[#6E6A63]">
            Tulis judul buku referensi, nama bab, atau topik ujian apa saja—tanpa
            harus unggah file.
          </p>
        </div>
        {!hasActiveLesson && (
          <button
            type="button"
            onClick={onLoadSamplePreview}
            disabled={isLoading}
            className="self-start sm:self-auto text-xs font-medium text-[#4A6B5D] hover:text-[#3A564A] underline underline-offset-4 decoration-[#4A6B5D]/40 transition-colors duration-200 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            Lihat contoh rangkuman
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Primary Book or Topic Input */}
          <div className="md:col-span-7">
            <label
              htmlFor="topic-input"
              className="block text-xs font-medium text-[#6E6A63] mb-1.5"
            >
              Judul buku, bab, atau topik ujian
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#6E6A63] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="topic-input"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  if (formError) setFormError(null);
                }}
                disabled={isLoading}
                placeholder="Ketik judul buku, bab materi, atau topik ujian..."
                className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg pl-10 pr-4 py-3 text-[15px] text-[#2C2A29] placeholder:text-[#6E6A63]/70 focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Optional Focus Filter */}
          <div className="md:col-span-5">
            <label
              htmlFor="focus-input"
              className="block text-xs font-medium text-[#6E6A63] mb-1.5"
            >
              Fokus Pembahasan (opsional)
            </label>
            <input
              id="focus-input"
              type="text"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              disabled={isLoading}
              placeholder="Misal: rumus penting, perbedaan konsep..."
              className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg px-4 py-3 text-[15px] text-[#2C2A29] placeholder:text-[#6E6A63]/70 focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200 disabled:opacity-60"
            />
          </div>
        </div>

        {/* Starter suggestions as quiet inline clickable text links */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#6E6A63]">
          <span className="inline-flex items-center gap-1.5 text-[#6E6A63]">
            <BookOpen className="w-3.5 h-3.5 text-[#4A6B5D]" aria-hidden="true" />
            <span>Contoh topik:</span>
          </span>
          {SUGGESTED_TOPICS.map((item, index) => (
            <span key={item} className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTopic(item);
                  if (formError) setFormError(null);
                }}
                disabled={isLoading}
                className="text-[#2C2A29]/85 hover:text-[#4A6B5D] underline underline-offset-4 decoration-[#E5DFD5] hover:decoration-[#4A6B5D] transition-colors duration-200 cursor-pointer text-left"
              >
                {item}
              </button>
              {index < SUGGESTED_TOPICS.length - 1 && (
                <span aria-hidden="true" className="hidden sm:inline text-[#E5DFD5]">
                  /
                </span>
              )}
            </span>
          ))}
        </div>

        {/* Quiet Optional Notes Toggle */}
        <div className="pt-1 border-t border-[#E5DFD5]/80">
          <button
            type="button"
            onClick={() => setShowNotesPanel((prev) => !prev)}
            aria-expanded={showNotesPanel}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#6E6A63] hover:text-[#2C2A29] py-1.5 transition-colors duration-200 cursor-pointer"
          >
            <span>Punya catatan sendiri? Tempel atau unggah di sini</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ${
                showNotesPanel ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {showNotesPanel && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                className="overflow-hidden"
              >
                <div className="pt-3 space-y-3">
                  <div>
                    <label
                      htmlFor="personal-notes-textarea"
                      className="block text-xs font-medium text-[#6E6A63] mb-1.5"
                    >
                      Tempel catatan kuliah atau ringkasanmu (akan digabung
                      dengan referensi buku)
                    </label>
                    <textarea
                      id="personal-notes-textarea"
                      rows={4}
                      value={notesText}
                      onChange={(e) => {
                        setNotesText(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      disabled={isLoading}
                      placeholder="Tempel poin-poin catatan dosen atau bagian yang masih bikin bingung di sini..."
                      className="w-full bg-[#FAF8F5] border border-[#E5DFD5] rounded-lg px-4 py-3 text-sm text-[#2C2A29] placeholder:text-[#6E6A63]/70 focus:outline-none focus:border-[#4A6B5D] transition-colors duration-200"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        ref={fileInputRef}
                        id="notes-file-upload"
                        type="file"
                        accept=".txt,.pdf,text/plain,application/pdf"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <label
                        htmlFor="notes-file-upload"
                        className="inline-flex items-center gap-2 bg-[#FAF8F5] hover:bg-[#FAF8F5]/70 border border-[#E5DFD5] text-xs font-medium text-[#2C2A29] px-3.5 py-2 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#4A6B5D]" aria-hidden="true" />
                        <span>Unggah file .txt atau .pdf</span>
                      </label>

                      {attachment && (
                        <div className="inline-flex items-center gap-2 bg-[#FAF8F5] border border-[#4A6B5D]/40 text-xs text-[#2C2A29] px-3 py-1.5 rounded-lg">
                          <FileText
                            className="w-3.5 h-3.5 text-[#4A6B5D]"
                            aria-hidden="true"
                          />
                          <span className="max-w-[200px] truncate">
                            {attachment.fileName}
                          </span>
                          <button
                            type="button"
                            onClick={handleClearAttachment}
                            aria-label={`Hapus file ${attachment.fileName}`}
                            className="text-[#6E6A63] hover:text-[#C86D51] transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-[#6E6A63]">
                      Maksimal 8 MB · .txt atau .pdf
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {formError && (
          <p
            role="alert"
            className="text-sm text-[#C86D51] bg-[#FAF8F5] border border-[#C86D51]/40 rounded-lg px-4 py-2.5"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 bg-[#4A6B5D] hover:bg-[#3F5C50] disabled:opacity-60 text-[#FAF8F5] text-sm font-medium px-6 py-3 rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap"
          >
            <span>
              {isLoading ? 'Lagi Menyiapkan Materi...' : 'Mulai Rangkum Materi'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
