import {
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  ScanLine,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  NoteAttachment,
} from '../types/study';
import { validateAttachmentFile } from '../utils/studyLogic';
import {
  prepareLensImageFromFile,
  validateLensImageFile,
} from '../utils/imagePrep';
import { CameraCaptureModal } from './CameraCaptureModal';

interface StudyInputPanelProps {
  mode: InputWorkspaceMode;
  onModeChange: (mode: InputWorkspaceMode) => void;
  isLoading: boolean;
  initialTopic?: string;
  initialFocus?: string;
  onGenerate: (payload: {
    topic: string;
    focus?: string;
    notesText?: string;
    attachment?: NoteAttachment | null;
  }) => void;
  onSolveLens: (payload: {
    image: LensImageAttachment;
    extraQuestion?: string;
  }) => void;
  onLoadSamplePreview: () => void;
  onLoadSampleLens: () => void;
  hasActiveLesson: boolean;
  hasActiveLens: boolean;
}

const SUGGESTED_TOPICS = [
  'Biologi Campbell Bab Sel',
  'Fisika Dasar: Hukum Newton & Gaya Gesek',
  'Pengantar Akuntansi: Persamaan Dasar',
  'Hukum Perdata: Perikatan & Kontrak',
];

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function StudyInputPanel({
  mode,
  onModeChange,
  isLoading,
  initialTopic = '',
  initialFocus = '',
  onGenerate,
  onSolveLens,
  onLoadSamplePreview,
  onLoadSampleLens,
  hasActiveLesson,
  hasActiveLens,
}: StudyInputPanelProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [focus, setFocus] = useState(initialFocus);
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [notesText, setNotesText] = useState('');
  const [attachment, setAttachment] = useState<NoteAttachment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Lensa Soal states
  const [lensImage, setLensImage] = useState<LensImageAttachment | null>(null);
  const [lensExtraQuestion, setLensExtraQuestion] = useState('');
  const [lensError, setLensError] = useState<string | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lensFileInputRef = useRef<HTMLInputElement | null>(null);
  const topicInputRef = useRef<HTMLInputElement | null>(null);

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

  const processLensFile = async (file: File) => {
    const check = validateLensImageFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.ok) {
      setLensError(check.error ?? 'Foto belum bisa dibaca.');
      return;
    }

    setIsPreparingImage(true);
    setLensError(null);
    try {
      const prepared = await prepareLensImageFromFile(file);
      setLensImage(prepared);
    } catch (err) {
      setLensError(
        err instanceof Error ? err.message : 'Gagal memproses foto soal.'
      );
    } finally {
      setIsPreparingImage(false);
    }
  };

  const handleLensFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void processLensFile(file);
    e.target.value = '';
  };

  const handleLensDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingImage(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processLensFile(file);
    }
  };

  const handleLensPaste = (e: ClipboardEvent<HTMLElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processLensFile(file);
          break;
        }
      }
    }
  };

  const handleSubmitMateri = (e: FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    const combinedText = [notesText.trim(), attachment?.textContent?.trim()]
      .filter(Boolean)
      .join('\n\n');

    if (!cleanTopic && !combinedText && !attachment?.base64Data) {
      setFormError(
        'Ketik judul buku, bab materi, atau topik ujian dulu ya supaya aku bisa merangkumkannya.'
      );
      topicInputRef.current?.focus();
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

  const handleSubmitLens = (e: FormEvent) => {
    e.preventDefault();
    if (!lensImage) {
      setLensError(
        'Ambil atau unggah foto soal dulu ya supaya aku bisa membacanya dan menjelaskan logikanya.'
      );
      return;
    }

    setLensError(null);
    onSolveLens({
      image: lensImage,
      extraQuestion: lensExtraQuestion.trim() || undefined,
    });
  };

  return (
    <section
      aria-labelledby="study-input-heading"
      className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 sm:p-7 space-y-5"
    >
      {/* Mode Switcher + Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Pilih cara belajar"
            className="inline-flex items-center bg-[#FDF7F8] border border-[#EAD8DD] rounded-lg p-1 gap-1"
          >
            <button
              type="button"
              onClick={() => {
                onModeChange('materi');
                setLensError(null);
              }}
              aria-pressed={mode === 'materi'}
              disabled={isLoading}
              className={`btn-editorial inline-flex items-center gap-2 text-xs sm:text-sm font-medium min-h-[40px] px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap ${
                mode === 'materi'
                  ? 'bg-[#B85D74] text-[#FDF7F8]'
                  : 'text-[#6E5B61] hover:text-[#2E2327]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rangkum Materi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onModeChange('lensa');
                setFormError(null);
              }}
              aria-pressed={mode === 'lensa'}
              disabled={isLoading}
              className={`btn-editorial inline-flex items-center gap-2 text-xs sm:text-sm font-medium min-h-[40px] px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap ${
                mode === 'lensa'
                  ? 'bg-[#B85D74] text-[#FDF7F8]'
                  : 'text-[#6E5B61] hover:text-[#2E2327]'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lensa Soal (Foto)</span>
            </button>
          </div>

          {mode === 'materi' && !hasActiveLesson && (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                onLoadSamplePreview();
              }}
              disabled={isLoading}
              className="text-xs font-medium text-[#B85D74] hover:text-[#A14D63] underline underline-offset-4 decoration-[#B85D74]/45 transition-colors duration-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              Lihat contoh rangkuman
            </button>
          )}

          {mode === 'lensa' && !hasActiveLens && (
            <button
              type="button"
              onClick={() => {
                setLensError(null);
                onLoadSampleLens();
              }}
              disabled={isLoading}
              className="text-xs font-medium text-[#B85D74] hover:text-[#A14D63] underline underline-offset-4 decoration-[#B85D74]/45 transition-colors duration-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              Lihat contoh hasil Lensa Soal
            </button>
          )}
        </div>

        <div>
          <h2
            id="study-input-heading"
            className="font-serif text-2xl sm:text-[26px] font-medium text-[#2E2327]"
          >
            {mode === 'lensa'
              ? 'Foto Soal & Pahami Logikanya'
              : 'Mau Belajar Apa Hari Ini?'}
          </h2>
          <p className="mt-1 text-sm text-[#6E5B61]">
            {mode === 'lensa'
              ? 'Foto soal Matematika, Fisika, Kimia, atau materi kuliah apa saja—aku jawab sekaligus jelaskan alur pikirnya supaya langsung nyambung.'
              : 'Tulis judul buku referensi, nama bab, atau topik ujian apa saja—tanpa harus unggah file.'}
          </p>
        </div>
      </div>

      {mode === 'materi' ? (
        <form onSubmit={handleSubmitMateri} noValidate className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            {/* Primary Book or Topic Input */}
            <div className="md:col-span-7">
              <label
                htmlFor="topic-input"
                className="block text-xs font-medium text-[#6E5B61] mb-1.5"
              >
                Judul buku, bab, atau topik ujian
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#6E5B61] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={topicInputRef}
                  id="topic-input"
                  type="text"
                  value={topic}
                  aria-invalid={Boolean(formError)}
                  aria-describedby={formError ? 'study-topic-error' : undefined}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  disabled={isLoading}
                  placeholder="Ketik judul buku, bab materi, atau topik ujian..."
                  className={`w-full bg-[#FFFBFB] border rounded-lg pl-10 pr-4 py-3 text-[15px] text-[#2E2327] placeholder:text-[#6E5B61]/70 focus:border-[#B85D74] transition-colors duration-300 disabled:opacity-60 ${
                    formError ? 'border-[#C97A7E]' : 'border-[#EAD8DD]'
                  }`}
                />
              </div>
            </div>

            {/* Optional Focus Filter */}
            <div className="md:col-span-5">
              <label
                htmlFor="focus-input"
                className="block text-xs font-medium text-[#6E5B61] mb-1.5"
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
                className="w-full bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg px-4 py-3 text-[15px] text-[#2E2327] placeholder:text-[#6E5B61]/70 focus:border-[#B85D74] transition-colors duration-300 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Starter suggestions as quiet inline clickable text links */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#6E5B61]">
            <span className="inline-flex items-center gap-1.5 text-[#6E5B61]">
              <BookOpen className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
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
                  className="text-[#2E2327]/85 hover:text-[#B85D74] underline underline-offset-4 decoration-[#EAD8DD] hover:decoration-[#B85D74] transition-colors duration-300 cursor-pointer text-left"
                >
                  {item}
                </button>
                {index < SUGGESTED_TOPICS.length - 1 && (
                  <span aria-hidden="true" className="hidden sm:inline text-[#EAD8DD]">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>

          {/* Quiet Optional Notes Toggle */}
          <div className="pt-1 border-t border-[#EAD8DD]/80">
            <button
              type="button"
              onClick={() => setShowNotesPanel((prev) => !prev)}
              aria-expanded={showNotesPanel}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#6E5B61] hover:text-[#2E2327] py-1.5 transition-colors duration-300 cursor-pointer"
            >
              <span>Punya catatan sendiri? Tempel atau unggah di sini</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-500 ${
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
                  transition={{ duration: 0.52, ease: EASE_CALM }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 space-y-3">
                    <div>
                      <label
                        htmlFor="personal-notes-textarea"
                        className="block text-xs font-medium text-[#6E5B61] mb-1.5"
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
                        className="w-full bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg px-4 py-3 text-sm text-[#2E2327] placeholder:text-[#6E5B61]/70 focus:border-[#B85D74] transition-colors duration-300"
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
                          className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFBFB] hover:bg-[#FDF7F8] border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                          <span>Unggah file .txt atau .pdf</span>
                        </label>

                        {attachment && (
                          <div className="inline-flex items-center gap-2 bg-[#FFFBFB] border border-[#B85D74]/40 text-xs text-[#2E2327] min-h-[44px] pl-3 pr-1.5 rounded-lg">
                            <FileText
                              className="w-3.5 h-3.5 text-[#B85D74] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="max-w-[180px] truncate">
                              {attachment.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={handleClearAttachment}
                              aria-label={`Hapus file ${attachment.fileName}`}
                              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-[#6E5B61] hover:text-[#A14D63] rounded-md transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-[#6E5B61]">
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
              id="study-topic-error"
              role="alert"
              className="text-sm text-[#A14D63] bg-[#FFFBFB] border border-[#C97A7E]/50 rounded-lg px-4 py-2.5"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] disabled:opacity-60 text-[#FDF7F8] text-sm font-medium min-h-[44px] px-6 py-3 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <span>
                {isLoading ? 'Lagi Menyiapkan Materi...' : 'Mulai Rangkum Materi'}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleSubmitLens}
          noValidate
          onPaste={handleLensPaste}
          className="space-y-4"
        >
          <input
            ref={lensFileInputRef}
            id="lens-file-upload"
            type="file"
            accept="image/*"
            onChange={handleLensFileChange}
            className="sr-only"
          />

          {/* Photo Capture / Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingImage(true);
            }}
            onDragLeave={() => setIsDraggingImage(false)}
            onDrop={handleLensDrop}
            className={`rounded-xl border transition-colors duration-300 p-5 sm:p-6 ${
              isDraggingImage
                ? 'border-[#B85D74] bg-[#FDF7F8]'
                : lensError && !lensImage
                ? 'border-[#C97A7E] bg-[#FFFBFB]'
                : 'border-dashed border-[#DFC4CB] bg-[#FFFBFB]'
            }`}
          >
            {lensImage ? (
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="w-full sm:w-44 h-36 bg-[#FDF7F8] border border-[#EAD8DD] rounded-lg p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src={lensImage.previewDataUrl}
                    alt={`Pratinjau ${lensImage.fileName}`}
                    className="max-w-full max-h-full object-contain rounded"
                  />
                </div>
                <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                  <div>
                    <p className="text-xs font-medium text-[#B85D74]">
                      Foto soal siap dibaca
                    </p>
                    <p className="text-sm text-[#2E2327] font-medium truncate max-w-xs mx-auto sm:mx-0">
                      {lensImage.fileName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      disabled={isLoading || isPreparingImage}
                      className="btn-editorial inline-flex items-center gap-1.5 bg-[#F8ECEF] hover:bg-[#EAD8DD]/60 border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[40px] px-3.5 py-2 rounded-lg cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                      <span>Foto Ulang</span>
                    </button>
                    <label
                      htmlFor="lens-file-upload"
                      className="btn-editorial inline-flex items-center gap-1.5 bg-[#F8ECEF] hover:bg-[#EAD8DD]/60 border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[40px] px-3.5 py-2 rounded-lg cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                      <span>Ganti File</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setLensImage(null)}
                      disabled={isLoading}
                      className="btn-editorial inline-flex items-center gap-1 text-xs font-medium text-[#A14D63] hover:bg-[#F8ECEF] min-h-[40px] px-3 py-2 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4 py-2">
                <div className="mx-auto w-11 h-11 rounded-full bg-[#F8ECEF] border border-[#EAD8DD] flex items-center justify-center text-[#B85D74]">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#2E2327]">
                    {isPreparingImage
                      ? 'Menyiapkan foto soal...'
                      : 'Ambil foto soal atau pilih tangkapan layar'}
                  </p>
                  <p className="text-xs text-[#6E5B61]">
                    Bisa foto tulisan tangan, buku cetak, atau langsung tekan{' '}
                    <span className="font-medium text-[#2E2327]">Ctrl+V</span>{' '}
                    untuk menempel screenshot di sini.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCameraOpen(true)}
                    disabled={isLoading || isPreparingImage}
                    className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#F8ECEF] hover:bg-[#EAD8DD]/60 border border-[#EAD8DD] text-xs sm:text-sm font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 text-[#B85D74]" aria-hidden="true" />
                    <span>Buka Kamera</span>
                  </button>

                  <label
                    htmlFor="lens-file-upload"
                    className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFBFB] hover:bg-[#FDF7F8] border border-[#EAD8DD] text-xs sm:text-sm font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4 text-[#B85D74]" aria-hidden="true" />
                    <span>Pilih Foto dari Galeri</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Optional Specific Question about the Photo */}
          <div>
            <label
              htmlFor="lens-extra-input"
              className="block text-xs font-medium text-[#6E5B61] mb-1.5"
            >
              Bagian mana yang bikin bingung? (opsional)
            </label>
            <input
              id="lens-extra-input"
              type="text"
              value={lensExtraQuestion}
              onChange={(e) => setLensExtraQuestion(e.target.value)}
              disabled={isLoading}
              placeholder="Misal: kenapa angkanya dipindah ruas, atau fokus kerjakan nomor 2..."
              className="w-full bg-[#FFFBFB] border border-[#EAD8DD] rounded-lg px-4 py-3 text-sm text-[#2E2327] placeholder:text-[#6E5B61]/70 focus:border-[#B85D74] transition-colors duration-300 disabled:opacity-60"
            />
          </div>

          {lensError && (
            <p
              role="alert"
              className="text-sm text-[#A14D63] bg-[#FFFBFB] border border-[#C97A7E]/50 rounded-lg px-4 py-2.5"
            >
              {lensError}
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={isLoading || isPreparingImage}
              className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] disabled:opacity-60 text-[#FDF7F8] text-sm font-medium min-h-[44px] px-6 py-3 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <ScanLine className="w-4 h-4" aria-hidden="true" />
              <span>
                {isLoading ? 'Lagi Membaca Foto...' : 'Baca & Jelaskan Soal Ini'}
              </span>
            </button>
          </div>
        </form>
      )}

      <CameraCaptureModal
        isOpen={isCameraOpen}
        onCapture={(captured) => {
          setLensImage(captured);
          setLensError(null);
        }}
        onPickFromFile={() => lensFileInputRef.current?.click()}
        onClose={() => setIsCameraOpen(false)}
      />
    </section>
  );
}

