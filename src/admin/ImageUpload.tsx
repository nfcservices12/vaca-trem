import { useRef, useState } from 'react';
import { LuImagePlus, LuTrash2 } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { cx, Spinner } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { uploadImage } from '../services/admin';

/** Envia a foto na hora (comprimida) e devolve a URL pública. */
export function ImageUpload({ value, onChange, folder, aspect = 'aspect-[4/3]', label = 'Adicionar foto' }: { value: string | null; onChange: (url: string | null) => void; folder: 'produtos' | 'loja'; aspect?: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return toast('Foto muito grande (máx. 15 MB).', 'error');
    setUploading(true);
    try {
      onChange(await uploadImage(file, folder));
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className={cx('relative overflow-hidden rounded-2xl bg-bone ring-1 ring-inset ring-ink/10', aspect)}>
      {value ? (
        <>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex gap-2 bg-gradient-to-t from-ink/70 to-transparent p-3">
            <button type="button" onClick={() => input.current?.click()} className="h-9 rounded-full bg-cream px-3.5 text-sm font-semibold text-ink">Trocar</button>
            <button type="button" onClick={() => onChange(null)} className="flex h-9 items-center gap-1.5 rounded-full bg-ink/70 px-3.5 text-sm font-semibold text-white"><LuTrash2 className="size-4" /> Remover</button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-2 text-ash hover:text-ink">
          <LuImagePlus className="size-8" />
          <span className="text-sm font-semibold">{label}</span>
          <span className="text-[12px]">JPG, PNG ou WEBP · tire na hora ou escolha da galeria</span>
        </button>
      )}
      {uploading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-cream/80">
          <Spinner />
          <span className="text-sm font-semibold">Enviando foto…</span>
        </div>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
