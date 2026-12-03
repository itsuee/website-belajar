import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mail, Pencil, X } from 'lucide-react';

interface EncouragementModalProps {
  isOpen: boolean;
  recipientName: string;
  noteText: string;
  onSaveNote: (newNote: string) => void;
  onClose: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function EncouragementModal({
  isOpen,
  recipientName,
  noteText,
  onSaveNote,
  onClose,
}: EncouragementModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(noteText);

  useEffect(() => {
    setDraft(noteText);
  }, [noteText, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSaveNote(trimmed);
    setIsEditing(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catatan-kecil-title"
        >
          {/* Backdrop Dim Fade */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2E2327]/35"
          />

          {/* Unhurried Paper-Rise Letter Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.58, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-lg bg-[#FDF7F8] border border-[#EAD8DD] rounded-xl p-6 sm:p-9"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EAD8DD]">
              <div className="flex items-center gap-2.5">
                <Mail
                  className="w-4 h-4 text-[#B85D74]"
                  aria-hidden="true"
                />
                <h2
                  id="catatan-kecil-title"
                  className="font-serif text-xl sm:text-2xl font-medium text-[#2E2327]"
                >
                  Catatan Kecil Untuk {recipientName}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup surat penyemangat"
                className="btn-editorial inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#6E5B61] hover:text-[#2E2327] hover:bg-[#F8ECEF] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="edit-catatan-textarea"
                    className="block text-xs font-medium text-[#6E5B61] mb-2"
                  >
                    Tulis pesan pribadi untuk menyemangati {recipientName}:
                  </label>
                  <textarea
                    id="edit-catatan-textarea"
                    rows={6}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="w-full bg-[#F8ECEF] border border-[#EAD8DD] rounded-lg px-4 py-3 font-serif text-base leading-relaxed text-[#2E2327] focus:border-[#B85D74] transition-colors duration-250"
                    autoFocus
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(noteText);
                      setIsEditing(false);
                    }}
                    className="btn-editorial text-sm font-medium text-[#6E5B61] hover:text-[#2E2327] min-h-[44px] px-4 py-2 rounded-lg cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-editorial bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer"
                  >
                    Simpan Catatan
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6">
                  <p className="font-serif text-[17px] sm:text-lg leading-[1.8] text-[#2E2327] whitespace-pre-line">
                    {noteText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="btn-editorial inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5B61] hover:text-[#2E2327] min-h-[44px] px-2 rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit pesan ini</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-editorial bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer"
                  >
                    Kembali Belajar
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
